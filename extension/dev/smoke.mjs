// Dev-only smoke test + screenshot renderer. Not shipped. See dev/README.md.
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, mkdtempSync } from "node:fs";
import { join, dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(process.argv[2] || join(root, "dev-out"));
mkdirSync(out, { recursive: true });
const exe = process.env.CHROMIUM_PATH || undefined;

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".txt": "text/plain" };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/llms.txt") p = "/test/fixtures/llms.txt";
  const f = join(root, p);
  if (!f.startsWith(root) || !existsSync(f)) { res.writeHead(404); res.end("nf"); return; }
  res.writeHead(200, { "content-type": types[extname(f)] || "application/octet-stream" });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(18947, "127.0.0.1", r));
const BASE = "http://127.0.0.1:18947";
const problems = [];

// 1) Load the real unpacked extension and open its popup page.
const extId = [...createHash("sha256").update(root).digest("hex").slice(0, 32)].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join("");
const launchOpts = { executablePath: exe, headless: true };
let ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "cext-")),
  { ...launchOpts, args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`] });
let p1 = await ctx.newPage();
const logs = [];
p1.on("response", (r) => { if (r.status() >= 400) logs.push(r.status() + " " + r.url()); });
p1.on("pageerror", (e) => logs.push(String(e)));
try {
  await p1.goto(`chrome-extension://${extId}/popup.html`);
} catch (e) {
  // Branded Google Chrome blocks --load-extension; fall back to a plain context and
  // load the popup over the local http server (same files, chrome object stubbed below).
  console.log("extension page blocked by the browser (" + String(e.message).split("\n")[0] + "); using local http fallback");
  await ctx.close();
  ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "cext-")), launchOpts);
  p1 = await ctx.newPage();
  p1.on("response", (r) => { if (r.status() >= 400) logs.push(r.status() + " " + r.url()); });
  p1.on("pageerror", (e) => logs.push(String(e)));
  await p1.addInitScript(() => {
    const stub = { tabs: { query: async () => [{ id: 1, url: "chrome://extensions" }] },
      scripting: { executeScript: async () => [] },
      storage: { local: { get: async () => ({}), set: async () => {}, remove: async () => {} } } };
    Object.defineProperty(window, "chrome", { value: stub, configurable: true, writable: true });
  });
  await p1.goto(`${BASE}/popup.html`);
}
await p1.waitForTimeout(800);
const status = await p1.textContent("#status");
console.log("extension popup loaded, status:", JSON.stringify(status), "errors:", logs);
if (logs.length) problems.push("popup console errors: " + logs.join(" | "));
if (!/normal web page/.test(status || "")) problems.push("unexpected popup status: " + status);

// 2) Run extractPageSnapshot in a real DOM.
const extractSrc = readFileSync(join(root, "src/extract.js"), "utf8").replace(/^export /m, "");
const p2 = await ctx.newPage();
await p2.goto(`${BASE}/test/fixtures/sample-article.html`);
const snap = await p2.evaluate(`(${extractSrc.slice(extractSrc.indexOf("async function"))})({ checkLlmsTxt: true })`);
const { evaluate } = await import(join(root, "src/checks.js"));
const report = evaluate(snap);
console.log("sample snapshot:", JSON.stringify({ title: snap.title, words: snap.wordCount, headings: snap.headings.length, images: snap.images.length, llms: snap.llmsTxt.status }));
console.log("sample report:", report.score, JSON.stringify(report.counts));
console.log(report.items.map((i) => `  [${i.status}] ${i.id}: ${i.detail}`).join("\n"));
if (snap.llmsTxt.status !== "found") problems.push("llms.txt not found on fixture");
if (snap.headings.length !== 4 || snap.images.length !== 2) problems.push("snapshot counts off");
await ctx.close();

// 3) Screenshots: popup.html rendered with a stubbed chrome object that returns the measured snapshot.
const browser = await chromium.launch({ executablePath: exe, headless: true });
async function shot(name, { withKey = false, scroll = 0 } = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.addInitScript(({ snap, withKey }) => {
    const store = withKey ? { cygnixApiKey: "cyg_live_placeholderkey" } : {};
    const stub = {
      tabs: { query: async () => [{ id: 1, url: snap.url }] },
      scripting: { executeScript: async () => [{ result: snap }] },
      storage: { local: { get: async (k) => ({ [k]: store[k] }), set: async (o) => Object.assign(store, o), remove: async (k) => { delete store[k]; } } },
    };
    Object.defineProperty(window, "chrome", { value: stub, configurable: true, writable: true });
  }, { snap: { ...snap, url: "https://sample-bakery.example/how-long-does-sourdough-take-to-rise" }, withKey });
  await page.goto(`${BASE}/dev/screenshot.html`);
  await page.waitForTimeout(800);
  if (scroll) await page.frameLocator("#popup").locator("body").evaluate((b, y) => b.ownerDocument.defaultView.scrollTo(0, y), scroll);
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(out, name) });
  await page.close();
}
await shot("screenshot-1-results.png");
await shot("screenshot-2-aeo-deeper.png", { withKey: true, scroll: 2000 });
const tile = await browser.newPage({ viewport: { width: 440, height: 280 } });
await tile.goto(`${BASE}/dev/promo.html`);
await tile.waitForTimeout(300);
await tile.screenshot({ path: join(out, "promo-small-440x280.png") });
await tile.close();
await browser.close();
server.close();
if (problems.length) { console.error("SMOKE FAILED:\n- " + problems.join("\n- ")); process.exit(1); }
console.log("smoke OK; screenshots in", out);
