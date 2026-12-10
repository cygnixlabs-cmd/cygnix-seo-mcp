import { extractPageSnapshot } from "./src/extract.js";
import { evaluate } from "./src/checks.js";
import { LINKS, DEEPER_TOOLS, isValidKey, isCheckableUrl, runDeeperCheck } from "./src/deeper.js";

const $ = (id) => document.getElementById(id);
const KEY_NAME = "cygnixApiKey";
let currentTab = null;
let lastReport = null;

function setStatus(el, text, isError = false) {
  el.hidden = false;
  el.textContent = text;
  el.classList.toggle("error", isError);
  el.classList.remove("notice");
}

function renderList(listEl, items) {
  listEl.replaceChildren();
  for (const it of items) {
    const li = document.createElement("li");
    const badge = document.createElement("span");
    badge.className = "badge " + it.status;
    badge.textContent = it.status;
    const body = document.createElement("div");
    const label = document.createElement("div");
    label.className = "label";
    label.textContent = it.label;
    const detail = document.createElement("div");
    detail.className = "detail";
    detail.textContent = it.detail;
    body.append(label, detail);
    li.append(badge, body);
    listEl.append(li);
  }
}

function renderReport(url, report) {
  $("status").hidden = true;
  $("summary").hidden = false;
  $("results").hidden = false;
  $("score").textContent = String(report.score);
  $("page-url").textContent = url;
  const c = report.counts;
  $("counts").replaceChildren(
    ...[["pass", c.pass], ["warn", c.warn], ["fail", c.fail]].map(([k, n]) => {
      const s = document.createElement("span");
      s.textContent = `${n} ${k}`;
      return s;
    }),
  );
  renderList($("seo-list"), report.items.filter((i) => i.group === "seo"));
  renderList($("aeo-list"), report.items.filter((i) => i.group === "aeo"));
}

function reportAsText(url, report) {
  const lines = [`Cygnix SEO + AEO check: ${url}`, `Score: ${report.score}/100`, ""];
  for (const g of ["seo", "aeo"]) {
    lines.push(g.toUpperCase());
    report.items.filter((i) => i.group === g).forEach((i) => lines.push(`[${i.status}] ${i.label}: ${i.detail}`));
    lines.push("");
  }
  return lines.join("\n");
}

async function getKey() {
  const got = await chrome.storage.local.get(KEY_NAME);
  return got[KEY_NAME] || "";
}

async function showKeyState() {
  const key = await getKey();
  $("key-form").hidden = !!key;
  $("key-set").hidden = !key;
}

async function runLocalCheck() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTab = tab;
  if (!tab || !tab.id || !/^https?:/i.test(tab.url || "")) {
    setStatus($("status"), "Open a normal web page (http or https) and click the icon again.", true);
    return;
  }
  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractPageSnapshot,
      args: [{ checkLlmsTxt: true }],
    });
    const snap = injection && injection.result;
    if (!snap) throw new Error("no result");
    if (snap.contentType && !/html/i.test(snap.contentType)) {
      setStatus($("status"), `This tab isn't an HTML web page (it's ${snap.contentType.split(";")[0]}), so there's nothing to check. Open a normal web page and click the icon again.`, true);
      return;
    }
    lastReport = evaluate(snap);
    renderReport(snap.url || tab.url, lastReport);
    if (!snap.title && snap.wordCount < 20 && !snap.headings.length) {
      setStatus($("status"), "Heads-up: this page has almost no content in the browser yet. It may still be loading, need a login, or be showing a bot check. Reload it and check again.");
      $("status").classList.add("notice");
    }
  } catch (e) {
    setStatus($("status"), "This page can't be checked (browser pages, the Chrome Web Store and some built-in viewers are off-limits to extensions).", true);
    return;
  }
  $("deeper").hidden = !isCheckableUrl(tab.url);
}

function wireLinks() {
  $("free-key").href = LINKS.freeKey;
  $("pricing").href = LINKS.pricing;
  $("account").href = LINKS.account;
  $("privacy").href = LINKS.privacy;
  $("home").href = LINKS.home;
  $("skills").href = LINKS.skills;
  $("audit").href = LINKS.audit;
  const sel = $("tool");
  for (const [name, label] of Object.entries(DEEPER_TOOLS)) {
    const o = document.createElement("option");
    o.value = name;
    o.textContent = label;
    sel.append(o);
  }
}

function wireActions() {
  $("copy").addEventListener("click", async () => {
    if (!lastReport || !currentTab) return;
    try {
      await navigator.clipboard.writeText(reportAsText(currentTab.url, lastReport));
      $("copy").textContent = "Copied";
    } catch {
      $("copy").textContent = "Copy failed";
    }
  });

  $("save-key").addEventListener("click", async () => {
    const key = $("api-key").value.trim();
    const st = $("deeper-status");
    if (!isValidKey(key)) {
      setStatus(st, "That doesn't look like a Cygnix key (it starts with cyg_live_).", true);
      return;
    }
    await chrome.storage.local.set({ [KEY_NAME]: key });
    $("api-key").value = "";
    st.hidden = true;
    await showKeyState();
  });

  $("forget-key").addEventListener("click", async () => {
    await chrome.storage.local.remove(KEY_NAME);
    $("deeper-status").hidden = true;
    $("deeper-output").hidden = true;
    $("upsell").hidden = true;
    await showKeyState();
  });

  $("run-deeper").addEventListener("click", async () => {
    const btn = $("run-deeper");
    const st = $("deeper-status");
    const out = $("deeper-output");
    btn.disabled = true;
    out.hidden = true;
    setStatus(st, "Running on mcp.cygnixlabs.com…");
    const res = await runDeeperCheck(currentTab.url, await getKey(), $("tool").value);
    btn.disabled = false;
    const q = res.quota || {};
    const quotaNote = q.remaining != null && q.limit != null ? ` ${q.remaining} of ${q.limit} calls left this ${q.window || "period"}.` : "";
    if (res.kind === "ok") {
      setStatus(st, "Done." + quotaNote);
    } else {
      setStatus(st, res.text + (res.kind === "quota" && q.resets ? ` Resets ${q.resets}.` : ""), true);
    }
    if (res.kind === "ok" && res.text) {
      out.textContent = res.text;
      out.hidden = false;
    }
    if (res.kind === "auth") $("key-form").hidden = false;
    $("upsell").hidden = !res.upsell;
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  wireLinks();
  wireActions();
  await showKeyState();
  await runLocalCheck();
});
