import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate, parseJsonLd, countLinks, isQuestionHeading } from "../src/checks.js";

const good = () => ({
  url: "https://example.com/guide/seo",
  lang: "en",
  title: "How to write a page that ranks and gets quoted by AI",
  metaDescription: "A practical guide to on-page SEO and answer engine optimisation: titles, headings, schema, and concise answers that search and AI tools can quote.",
  canonical: "https://example.com/guide/seo",
  canonicalCount: 1,
  robots: "index, follow",
  googlebot: null,
  author: "Jane Doe",
  authorMarkup: true,
  publishedTime: "2026-11-01T10:00:00Z",
  modifiedTime: null,
  timeElements: 1,
  headings: [
    { level: 1, text: "On-page SEO guide", nextWords: 40 },
    { level: 2, text: "What is AEO?", nextWords: 45 },
    { level: 2, text: "How long should a title be?", nextWords: 30 },
    { level: 3, text: "Examples", nextWords: 100 },
  ],
  images: [{ hasAlt: true, alt: "chart" }, { hasAlt: true, alt: "" }],
  links: [
    { href: "/pricing", rel: "" },
    { href: "https://www.example.com/about", rel: "" },
    { href: "https://other.org/x", rel: "nofollow" },
    { href: "mailto:a@b.c", rel: "" },
    { href: "#top", rel: "" },
  ],
  jsonLd: [JSON.stringify({ "@context": "https://schema.org", "@graph": [
    { "@type": "Article", author: { "@type": "Person", name: "Jane" }, datePublished: "2026-11-01" },
    { "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: "What is AEO?" }] },
    { "@type": "Organization", name: "Example" },
  ] })],
  og: { "og:title": "t", "og:description": "d", "og:image": "https://example.com/i.png", "twitter:card": "summary_large_image" },
  wordCount: 1200,
  llmsTxt: { status: "found", bytes: 300, firstLine: "# Example" },
});

const byId = (r, id) => r.items.find((i) => i.id === id);

test("a well-optimised page passes every check", () => {
  const r = evaluate(good());
  const notPass = r.items.filter((i) => i.status !== "pass").map((i) => `${i.id}:${i.status}`);
  assert.deepEqual(notPass, []);
  assert.equal(r.score, 100);
  assert.deepEqual(r.facts.schemaTypes, ["Article", "FAQPage", "Organization", "Person", "Question"]);
  assert.equal(r.facts.articleSchema, true);
});

test("title and description length bounds", () => {
  const s = good();
  s.title = "Short";
  s.metaDescription = "x".repeat(200);
  const r = evaluate(s);
  assert.equal(byId(r, "title").status, "warn");
  assert.match(byId(r, "title").detail, /5 characters/);
  assert.equal(byId(r, "meta_description").status, "warn");
  s.title = "";
  s.metaDescription = null;
  const r2 = evaluate(s);
  assert.equal(byId(r2, "title").status, "fail");
  assert.equal(byId(r2, "meta_description").status, "warn");
});

test("noindex fails, nofollow and nosnippet warn", () => {
  const s = good();
  s.robots = "noindex, follow";
  assert.equal(byId(evaluate(s), "robots").status, "fail");
  s.robots = null; s.googlebot = "none";
  assert.equal(byId(evaluate(s), "robots").status, "fail");
  s.googlebot = null; s.robots = "index, nofollow";
  assert.equal(byId(evaluate(s), "robots").status, "warn");
  s.robots = "max-snippet:0";
  assert.equal(byId(evaluate(s), "robots").status, "warn");
});

test("canonical: missing, other URL, invalid count", () => {
  const s = good();
  s.canonical = null;
  assert.equal(byId(evaluate(s), "canonical").status, "warn");
  s.canonical = "https://example.com/other";
  assert.equal(byId(evaluate(s), "canonical").status, "info");
  s.canonical = "/guide/seo/";
  assert.equal(byId(evaluate(s), "canonical").status, "pass");
  s.canonicalCount = 2;
  assert.equal(byId(evaluate(s), "canonical").status, "warn");
});

test("H1 and heading structure", () => {
  const s = good();
  s.headings = [{ level: 2, text: "Intro", nextWords: 10 }];
  const r = evaluate(s);
  assert.equal(byId(r, "h1").status, "fail");
  s.headings = [{ level: 1, text: "A" }, { level: 1, text: "B" }, { level: 3, text: "C" }];
  const r2 = evaluate(s);
  assert.equal(byId(r2, "h1").status, "warn");
  assert.equal(byId(r2, "headings").status, "warn");
  s.headings = [{ level: 1, text: "A" }, { level: 2, text: "B" }, { level: 4, text: "C" }];
  assert.match(byId(evaluate(s), "headings").detail, /1 skipped/);
});

test("image alt coverage thresholds", () => {
  const s = good();
  s.images = [];
  assert.equal(byId(evaluate(s), "img_alt").status, "info");
  s.images = Array.from({ length: 10 }, (_, i) => ({ hasAlt: i < 9 }));
  assert.equal(byId(evaluate(s), "img_alt").status, "warn");
  s.images = Array.from({ length: 10 }, (_, i) => ({ hasAlt: i < 5 }));
  const d = byId(evaluate(s), "img_alt");
  assert.equal(d.status, "fail");
  assert.match(d.detail, /5 of 10 .*50%/);
});

test("JSON-LD parsing: arrays, @graph, type arrays, invalid blocks", () => {
  const r = parseJsonLd([
    '[{"@type":["Product","Thing"]},{"@type":"https://schema.org/BreadcrumbList"}]',
    "{not json",
    "",
  ]);
  assert.deepEqual(r.types, ["BreadcrumbList", "Product", "Thing"]);
  assert.equal(r.invalid, 1);
  const s = good();
  s.jsonLd = ["{bad"];
  const item = evaluate(s).items.find((i) => i.id === "schema");
  assert.equal(item.status, "warn");
  s.jsonLd = [];
  assert.equal(evaluate(s).items.find((i) => i.id === "schema").status, "warn");
});

test("Open Graph completeness", () => {
  const s = good();
  s.og = { "og:title": "t" };
  const d = byId(evaluate(s), "open_graph");
  assert.equal(d.status, "warn");
  assert.match(d.detail, /og:description, og:image/);
  s.og = {};
  assert.equal(byId(evaluate(s), "open_graph").status, "fail");
});

test("word count bands", () => {
  const s = good();
  s.wordCount = 150;
  assert.equal(byId(evaluate(s), "word_count").status, "warn");
  s.wordCount = 40;
  assert.equal(byId(evaluate(s), "word_count").status, "fail");
});

test("link counting treats www as same host and skips non-http links", () => {
  const c = countLinks(good().links, "https://example.com/guide/seo");
  assert.deepEqual(c, { internal: 2, external: 1, nofollow: 1, ignored: 2 });
  assert.equal(countLinks([{ href: "/x" }], "not a url").ignored, 1);
});

test("question heading detection", () => {
  assert.equal(isQuestionHeading("What is AEO"), true);
  assert.equal(isQuestionHeading("Pricing?"), true);
  assert.equal(isQuestionHeading("Is it free"), true);
  assert.equal(isQuestionHeading("Island travel"), false);
  assert.equal(isQuestionHeading("Pricing"), false);
  assert.equal(isQuestionHeading(""), false);
});

test("AEO: concise answers, FAQ schema, author and date signals", () => {
  const s = good();
  s.headings = [
    { level: 1, text: "Guide" },
    { level: 2, text: "What is AEO?", nextWords: 150 },
    { level: 2, text: "Why does it matter?", nextWords: 30 },
  ];
  s.jsonLd = [];
  s.author = null; s.authorMarkup = false;
  s.publishedTime = null; s.timeElements = 0;
  const r = evaluate(s);
  assert.equal(byId(r, "question_headings").status, "pass");
  assert.equal(byId(r, "concise_answers").status, "warn");
  assert.match(byId(r, "concise_answers").detail, /1 of 2/);
  assert.equal(byId(r, "faq_schema").status, "warn");
  assert.equal(byId(r, "author").status, "warn");
  assert.equal(byId(r, "date").status, "warn");
  s.jsonLd = ['{"@type":"BlogPosting","author":"Ann","dateModified":"2026-11-20"}'];
  const r2 = evaluate(s);
  assert.equal(byId(r2, "author").status, "pass");
  assert.match(byId(r2, "date").detail, /2026-11-20/);
});

test("no question headings: AEO structure fails, FAQ is info", () => {
  const s = good();
  s.headings = [{ level: 1, text: "Home" }, { level: 2, text: "Features" }];
  s.jsonLd = [];
  const r = evaluate(s);
  assert.equal(byId(r, "question_headings").status, "fail");
  assert.equal(byId(r, "concise_answers").status, "fail");
  assert.equal(byId(r, "faq_schema").status, "info");
});

test("llms.txt states", () => {
  const s = good();
  s.llmsTxt = { status: "missing", httpStatus: 404 };
  assert.equal(byId(evaluate(s), "llms_txt").status, "warn");
  s.llmsTxt = { status: "skipped", reason: "blocked by the page" };
  const d = byId(evaluate(s), "llms_txt");
  assert.equal(d.status, "info");
  assert.match(d.detail, /blocked/);
  s.llmsTxt = undefined;
  assert.equal(byId(evaluate(s), "llms_txt").status, "info");
});

test("info items do not affect the score; empty snapshot is safe", () => {
  const r = evaluate({});
  assert.ok(r.score >= 0 && r.score <= 100);
  assert.equal(typeof r.counts.fail, "number");
  assert.ok(r.items.length >= 18);
});
