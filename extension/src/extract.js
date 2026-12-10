// Runs inside the inspected tab via chrome.scripting.executeScript({ func }).
// It must stay self-contained: no imports and no references to module scope,
// because Chrome serializes only this function's source into the page.
// It reads the DOM and returns a plain, JSON-serializable snapshot.
// The only network request is an optional same-origin GET of /llms.txt.
export async function extractPageSnapshot(options) {
  const opts = options || {};
  const doc = document;
  const clean = (s) => (s == null ? "" : String(s).replace(/\s+/g, " ").trim());
  const meta = (sel) => {
    const el = doc.querySelector(sel);
    return el ? clean(el.getAttribute("content")) : null;
  };
  const wordsIn = (s) => (clean(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;

  const headings = [];
  doc.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
    if (headings.length >= 300) return;
    let next = h.nextElementSibling;
    let hops = 0;
    while (next && hops < 4 && !/^(P|DIV|SECTION|UL|OL|DL|TABLE)$/.test(next.tagName)) {
      if (/^H[1-6]$/.test(next.tagName)) { next = null; break; }
      next = next.nextElementSibling;
      hops++;
    }
    const nextText = next && !/^H[1-6]$/.test(next.tagName) ? clean(next.textContent) : "";
    headings.push({
      level: Number(h.tagName.slice(1)),
      text: clean(h.textContent).slice(0, 200),
      nextWords: nextText ? wordsIn(nextText) : 0,
    });
  });

  const images = [];
  doc.querySelectorAll("img").forEach((img) => {
    if (images.length >= 2000) return;
    images.push({ hasAlt: img.hasAttribute("alt"), alt: clean(img.getAttribute("alt")).slice(0, 120) });
  });

  const links = [];
  doc.querySelectorAll("a[href]").forEach((a) => {
    if (links.length >= 5000) return;
    links.push({ href: a.getAttribute("href") || "", rel: clean(a.getAttribute("rel")).toLowerCase() });
  });

  const jsonLd = [];
  doc.querySelectorAll('script[type="application/ld+json" i]').forEach((s) => {
    if (jsonLd.length < 50) jsonLd.push((s.textContent || "").slice(0, 200000));
  });

  const og = {};
  doc.querySelectorAll('meta[property^="og:" i], meta[name^="twitter:" i]').forEach((m) => {
    const k = (m.getAttribute("property") || m.getAttribute("name") || "").toLowerCase();
    if (k && !(k in og)) og[k] = clean(m.getAttribute("content")).slice(0, 300);
  });

  const main = doc.querySelector("main, article, [role=main]") || doc.body;
  let text = "";
  if (main) {
    const clone = main.cloneNode(true);
    clone.querySelectorAll("script, style, noscript, template, svg, nav, footer, header, aside").forEach((n) => n.remove());
    text = clone.textContent || "";
  }

  const canonicalEl = doc.querySelector('link[rel~="canonical" i]');
  const snapshot = {
    url: location.href,
    contentType: clean(doc.contentType || ""),
    lang: clean(doc.documentElement.getAttribute("lang")),
    title: clean(doc.title),
    metaDescription: meta('meta[name="description" i]'),
    canonical: canonicalEl ? clean(canonicalEl.getAttribute("href")) : null,
    canonicalCount: doc.querySelectorAll('link[rel~="canonical" i]').length,
    robots: meta('meta[name="robots" i]'),
    googlebot: meta('meta[name="googlebot" i]'),
    viewport: meta('meta[name="viewport" i]'),
    author: meta('meta[name="author" i]') || meta('meta[property="article:author" i]'),
    authorMarkup: !!doc.querySelector('[rel~="author" i], [itemprop="author" i], .author, .byline'),
    publishedTime: meta('meta[property="article:published_time" i]') || meta('meta[itemprop="datePublished" i]'),
    modifiedTime: meta('meta[property="article:modified_time" i]') || meta('meta[itemprop="dateModified" i]'),
    timeElements: doc.querySelectorAll("time[datetime]").length,
    headings,
    images,
    links,
    jsonLd,
    og,
    wordCount: wordsIn(text),
    llmsTxt: { status: "skipped", reason: "not checked" },
  };

  if (opts.checkLlmsTxt && /^https?:$/.test(location.protocol)) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4000);
      const res = await fetch(location.origin + "/llms.txt", {
        method: "GET", credentials: "omit", redirect: "follow", cache: "no-store", signal: ctrl.signal,
      });
      clearTimeout(timer);
      const type = (res.headers.get("content-type") || "").toLowerCase();
      const body = res.ok ? (await res.text()).slice(0, 2000) : "";
      const looksHtml = /text\/html/.test(type) || /^\s*<(!doctype|html)/i.test(body);
      snapshot.llmsTxt = res.ok && !looksHtml && body.trim().length > 0
        ? { status: "found", bytes: body.length, firstLine: clean(body.split("\n")[0]).slice(0, 120) }
        : { status: "missing", httpStatus: res.status, reason: res.ok && looksHtml ? "the server returned an HTML page instead of a text file" : "" };
    } catch (e) {
      snapshot.llmsTxt = { status: "skipped", reason: e && e.name === "AbortError" ? "the request took longer than 4 seconds" : "blocked by the page or network (" + clean(e && e.name) + ")" };
    }
  }
  return snapshot;
}
