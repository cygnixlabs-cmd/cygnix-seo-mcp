// Pure check logic: takes the snapshot from extract.js and returns results.
// No DOM, no network, no chrome.* APIs, so it runs the same in the popup and in Node tests.

export const LIMITS = Object.freeze({
  titleMin: 30, titleMax: 60,
  descMin: 70, descMax: 160,
  thinWords: 300,
  answerMinWords: 20, answerMaxWords: 80,
});

const QUESTION_START = /^(what|why|how|when|where|who|which|whose|whom|can|could|should|would|will|is|are|was|were|do|does|did|has|have|may|might)\b/i;
const FAQ_TYPES = new Set(["FAQPage", "QAPage"]);
const ARTICLE_TYPES = new Set(["Article", "NewsArticle", "BlogPosting", "TechArticle", "Report", "ScholarlyArticle"]);

export function isQuestionHeading(text) {
  const t = String(text || "").trim();
  if (!t) return false;
  return /\?\s*$/.test(t) || QUESTION_START.test(t);
}

/** Parse JSON-LD blocks. Returns { types: string[], invalid: number, nodes: object[] }. */
export function parseJsonLd(blocks) {
  const types = new Set();
  const nodes = [];
  let invalid = 0;
  const visit = (v, depth) => {
    if (depth > 12 || v == null) return;
    if (Array.isArray(v)) { v.forEach((x) => visit(x, depth + 1)); return; }
    if (typeof v !== "object") return;
    const t = v["@type"];
    if (t) {
      (Array.isArray(t) ? t : [t]).forEach((x) => {
        if (typeof x === "string" && x) types.add(x.replace(/^https?:\/\/schema\.org\//i, ""));
      });
      nodes.push(v);
    }
    for (const k of Object.keys(v)) {
      if (k === "@context") continue;
      const child = v[k];
      if (child && typeof child === "object") visit(child, depth + 1);
    }
  };
  for (const raw of blocks || []) {
    const src = String(raw || "").trim();
    if (!src) continue;
    try {
      visit(JSON.parse(src), 0);
    } catch {
      invalid++;
    }
  }
  return { types: [...types].sort(), invalid, nodes };
}

/** Count internal and external links relative to pageUrl. */
export function countLinks(links, pageUrl) {
  let base;
  try { base = new URL(pageUrl); } catch { return { internal: 0, external: 0, nofollow: 0, ignored: (links || []).length }; }
  const host = base.hostname.replace(/^www\./i, "").toLowerCase();
  let internal = 0, external = 0, nofollow = 0, ignored = 0;
  for (const l of links || []) {
    const href = String(l && l.href || "").trim();
    if (!href || href.startsWith("#") || /^(javascript|mailto|tel|sms|data):/i.test(href)) { ignored++; continue; }
    let u;
    try { u = new URL(href, base); } catch { ignored++; continue; }
    if (!/^https?:$/.test(u.protocol)) { ignored++; continue; }
    const h = u.hostname.replace(/^www\./i, "").toLowerCase();
    if (h === host) internal++; else external++;
    if (/\bnofollow\b|\bsponsored\b|\bugc\b/.test(String(l.rel || ""))) nofollow++;
  }
  return { internal, external, nofollow, ignored };
}

const item = (id, group, label, status, detail) => ({ id, group, label, status, detail });

function lengthCheck(id, label, value, min, max, missingStatus) {
  if (!value) return item(id, "seo", label, missingStatus, `No ${label.toLowerCase()} found.`);
  const n = [...value].length;
  if (n < min) return item(id, "seo", label, "warn", `${n} characters (aim for ${min}–${max}). Short: "${value}"`);
  if (n > max) return item(id, "seo", label, "warn", `${n} characters (aim for ${min}–${max}); may be cut off in results.`);
  return item(id, "seo", label, "pass", `${n} characters: "${value}"`);
}

function sameUrl(a, b) {
  try {
    const x = new URL(a), y = new URL(b);
    const norm = (u) => (u.origin + u.pathname.replace(/\/+$/, "") + u.search).toLowerCase();
    return norm(x) === norm(y);
  } catch { return false; }
}

/** Run every check. Returns { score, counts, items, facts }. */
export function evaluate(snap) {
  const s = snap || {};
  const items = [];
  const headings = Array.isArray(s.headings) ? s.headings : [];
  const images = Array.isArray(s.images) ? s.images : [];
  const ld = parseJsonLd(s.jsonLd);
  const linkCounts = countLinks(s.links, s.url);
  const og = s.og || {};

  // ---- SEO ----
  items.push(lengthCheck("title", "Title", s.title, LIMITS.titleMin, LIMITS.titleMax, "fail"));
  items.push(lengthCheck("meta_description", "Meta description", s.metaDescription, LIMITS.descMin, LIMITS.descMax, "warn"));

  if (!s.canonical) {
    items.push(item("canonical", "seo", "Canonical", "warn", "No canonical link. Add <link rel=\"canonical\"> pointing to the preferred URL."));
  } else {
    let abs = null;
    try { abs = new URL(s.canonical, s.url).href; } catch { /* invalid */ }
    if (!abs) items.push(item("canonical", "seo", "Canonical", "fail", `Canonical is not a valid URL: ${s.canonical}`));
    else if ((s.canonicalCount || 1) > 1) items.push(item("canonical", "seo", "Canonical", "warn", `${s.canonicalCount} canonical tags; keep exactly one.`));
    else if (sameUrl(abs, s.url)) items.push(item("canonical", "seo", "Canonical", "pass", `Self-referencing: ${abs}`));
    else items.push(item("canonical", "seo", "Canonical", "info", `Points to another URL: ${abs}. Fine if intentional.`));
  }

  const robotsAll = [s.robots, s.googlebot].filter(Boolean).join(", ").toLowerCase();
  if (/\b(noindex|none)\b/.test(robotsAll)) items.push(item("robots", "seo", "Robots meta", "fail", `Page is set to noindex (${robotsAll}). It will not appear in search.`));
  else if (/\bnofollow\b/.test(robotsAll)) items.push(item("robots", "seo", "Robots meta", "warn", `nofollow is set (${robotsAll}).`));
  else if (/\bnosnippet\b|max-snippet:\s*0\b/.test(robotsAll)) items.push(item("robots", "seo", "Robots meta", "warn", `Snippets are blocked (${robotsAll}); search and AI answers cannot quote this page.`));
  else items.push(item("robots", "seo", "Robots meta", "pass", robotsAll ? `Indexable (${robotsAll}).` : "No robots meta: indexable by default."));

  const h1s = headings.filter((h) => h.level === 1);
  const h2s = headings.filter((h) => h.level === 2);
  if (h1s.length === 0) items.push(item("h1", "seo", "H1", "fail", "No H1 heading."));
  else if (h1s.length > 1) items.push(item("h1", "seo", "H1", "warn", `${h1s.length} H1 headings; one is clearer.`));
  else items.push(item("h1", "seo", "H1", h1s[0].text ? "pass" : "warn", h1s[0].text ? `"${h1s[0].text}"` : "H1 is empty."));

  let skips = 0;
  for (let i = 1; i < headings.length; i++) if (headings[i].level - headings[i - 1].level > 1) skips++;
  if (h2s.length === 0) items.push(item("headings", "seo", "H2 structure", "warn", "No H2 subheadings."));
  else items.push(item("headings", "seo", "H2 structure", skips ? "warn" : "pass",
    `${h2s.length} H2, ${headings.filter((h) => h.level === 3).length} H3` + (skips ? `; ${skips} skipped heading level(s).` : ".")));

  if (images.length === 0) items.push(item("img_alt", "seo", "Image alt text", "info", "No images on the page."));
  else {
    const withAlt = images.filter((i) => i.hasAlt).length;
    const pct = Math.round((withAlt / images.length) * 100);
    items.push(item("img_alt", "seo", "Image alt text", pct === 100 ? "pass" : pct >= 80 ? "warn" : "fail",
      `${withAlt} of ${images.length} images have an alt attribute (${pct}%).`));
  }

  if (ld.types.length === 0 && ld.invalid === 0) items.push(item("schema", "seo", "Structured data (JSON-LD)", "warn", "No JSON-LD found."));
  else items.push(item("schema", "seo", "Structured data (JSON-LD)", ld.invalid ? "warn" : "pass",
    (ld.types.length ? `Types: ${ld.types.join(", ")}` : "No @type found") + (ld.invalid ? `; ${ld.invalid} block(s) are not valid JSON.` : ".")));

  const ogNeed = ["og:title", "og:description", "og:image"];
  const ogMissing = ogNeed.filter((k) => !og[k]);
  items.push(item("open_graph", "seo", "Open Graph", ogMissing.length === 0 ? "pass" : ogMissing.length === ogNeed.length ? "fail" : "warn",
    ogMissing.length ? `Missing: ${ogMissing.join(", ")}.` : `og:title, og:description and og:image set${og["twitter:card"] ? `; twitter:card ${og["twitter:card"]}` : ""}.`));

  const wc = Number(s.wordCount) || 0;
  items.push(item("word_count", "seo", "Word count", wc >= LIMITS.thinWords ? "pass" : wc >= 100 ? "warn" : "fail",
    `${wc} words in the main content` + (wc < LIMITS.thinWords ? " (thin; many pages that rank have more)." : ".")));

  items.push(item("links", "seo", "Links", linkCounts.internal > 0 ? "pass" : "warn",
    `${linkCounts.internal} internal, ${linkCounts.external} external` + (linkCounts.nofollow ? `, ${linkCounts.nofollow} nofollow/sponsored/ugc.` : ".")));

  items.push(item("lang", "seo", "Language", s.lang ? "pass" : "warn", s.lang ? `lang="${s.lang}"` : "No lang attribute on <html>."));

  // ---- AEO ----
  const qHeads = headings.filter((h) => h.level >= 2 && isQuestionHeading(h.text));
  items.push(item("question_headings", "aeo", "Question headings", qHeads.length >= 2 ? "pass" : qHeads.length === 1 ? "warn" : "fail",
    qHeads.length ? `${qHeads.length} heading(s) phrased as questions, e.g. "${qHeads[0].text}"` : "No H2–H6 headings phrased as questions."));

  const answered = qHeads.filter((h) => h.nextWords >= LIMITS.answerMinWords && h.nextWords <= LIMITS.answerMaxWords).length;
  if (!qHeads.length) items.push(item("concise_answers", "aeo", "Concise answers", "fail", "No question headings to answer."));
  else items.push(item("concise_answers", "aeo", "Concise answers", answered === qHeads.length ? "pass" : answered ? "warn" : "fail",
    `${answered} of ${qHeads.length} question headings are followed by a ${LIMITS.answerMinWords}–${LIMITS.answerMaxWords} word answer paragraph.`));

  const faqTypes = ld.types.filter((t) => FAQ_TYPES.has(t));
  items.push(item("faq_schema", "aeo", "FAQ schema", faqTypes.length ? "pass" : qHeads.length >= 2 ? "warn" : "info",
    faqTypes.length ? `${faqTypes.join(", ")} found.` : "No FAQPage or QAPage JSON-LD."));

  const ldAuthor = ld.nodes.some((n) => n.author);
  const hasAuthor = !!(s.author || ldAuthor || s.authorMarkup);
  items.push(item("author", "aeo", "Author", hasAuthor ? "pass" : "warn",
    hasAuthor ? `Author signal found${s.author ? `: ${s.author}` : ldAuthor ? " in JSON-LD" : " in page markup"}.` : "No author meta, JSON-LD author or byline."));

  const ldDate = ld.nodes.find((n) => n.dateModified || n.datePublished);
  const dateVal = s.modifiedTime || s.publishedTime || (ldDate && (ldDate.dateModified || ldDate.datePublished)) || null;
  const hasDate = !!(dateVal || s.timeElements > 0);
  items.push(item("date", "aeo", "Published / updated date", hasDate ? "pass" : "warn",
    hasDate ? (dateVal ? `Date: ${String(dateVal).slice(0, 40)}` : "<time datetime> element found.") : "No published or modified date found."));

  const llms = s.llmsTxt || { status: "skipped" };
  if (llms.status === "found") items.push(item("llms_txt", "aeo", "llms.txt", "pass", `Found at /llms.txt${llms.firstLine ? `: "${llms.firstLine}"` : ""}.`));
  else if (llms.status === "missing") items.push(item("llms_txt", "aeo", "llms.txt", "warn", `No /llms.txt on this site${llms.httpStatus ? ` (HTTP ${llms.httpStatus})` : ""}${llms.reason ? `, ${llms.reason}` : ""}.`));
  else items.push(item("llms_txt", "aeo", "llms.txt", "info", `Skipped: ${llms.reason || "not checked"}.`));

  // ---- score ----
  const weight = { pass: 1, warn: 0.5, fail: 0 };
  const scored = items.filter((i) => i.status in weight);
  const score = scored.length ? Math.round((scored.reduce((a, i) => a + weight[i.status], 0) / scored.length) * 100) : 0;
  const counts = { pass: 0, warn: 0, fail: 0, info: 0 };
  items.forEach((i) => { counts[i.status]++; });

  return {
    score, counts, items,
    facts: {
      schemaTypes: ld.types,
      articleSchema: ld.types.some((t) => ARTICLE_TYPES.has(t)),
      links: linkCounts,
      wordCount: wc,
      questionHeadings: qHeads.length,
    },
  };
}
