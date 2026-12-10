import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MCP_ENDPOINT, LINKS, isValidKey, isCheckableUrl, buildDeeperRequest, parseBody,
  interpretDeeperResponse, runDeeperCheck,
} from "../src/deeper.js";

// Placeholder only (allowlisted by .gitleaks.toml); never a real key.
const KEY = "cyg_live_testtest";
const headers = (o = {}) => new Map(Object.entries(o).map(([k, v]) => [k, v]));
const H = (o) => ({ get: (k) => headers(o).get(k) ?? null });

test("endpoint and links point only at Cygnix hosts", () => {
  assert.equal(MCP_ENDPOINT, "https://mcp.cygnixlabs.com/mcp");
  for (const [k, url] of Object.entries(LINKS)) assert.ok(["https://mcp.cygnixlabs.com", "https://skills.cygnixlabs.com"].includes(new URL(url).origin), k);
  assert.equal(LINKS.privacy, "https://mcp.cygnixlabs.com/privacy");
  assert.equal(new URL(LINKS.home).searchParams.get("utm_content"), "home");
});

test("skills and $99 audit links point at skills.cygnixlabs.com", () => {
  assert.equal(new URL(LINKS.skills).origin, "https://skills.cygnixlabs.com");
  assert.equal(new URL(LINKS.audit).origin + new URL(LINKS.audit).pathname, "https://skills.cygnixlabs.com/pricing.html");
  assert.equal(new URL(LINKS.audit).hash, "#oneoff");
});

test("live v1.4.3 HTTP 401 body (string error code, not JSON-RPC)", () => {
  const r = interpretDeeperResponse(401, H({}), { error: { code: "unauthorized", message: "Missing or invalid API key." } });
  assert.equal(r.kind, "auth");
  const r2 = interpretDeeperResponse(503, H({}), { error: { code: "unavailable", message: "Try later" } });
  assert.equal(r2.kind, "error");
  assert.equal(r2.text, "Try later");
});

test("key format validation", () => {
  assert.equal(isValidKey(KEY), true);
  assert.equal(isValidKey("cyg_live_short"), false);
  assert.equal(isValidKey(" " + KEY + " "), true);
  assert.equal(isValidKey("cyg_at_abcdefgh"), false);
  assert.equal(isValidKey("sk-123"), false);
  assert.equal(isValidKey(""), false);
});

test("only public http(s) URLs are sent for a deeper check", () => {
  assert.equal(isCheckableUrl("https://example.com/a"), true);
  for (const u of ["chrome://extensions", "file:///etc/passwd", "http://localhost:3000", "http://192.168.1.2/", "http://10.0.0.1",
    "http://172.20.0.1", "http://intranet", "https://[::1]/", "not a url"]) {
    assert.equal(isCheckableUrl(u), false, u);
  }
});

test("request is a stateless MCP tools/call with bearer auth and no cookies", () => {
  const r = buildDeeperRequest("https://example.com/", KEY);
  assert.equal(r.method, "POST");
  assert.equal(r.credentials, "omit");
  assert.equal(r.headers.Authorization, "Bearer " + KEY);
  assert.match(r.headers.Accept, /application\/json/);
  const body = JSON.parse(r.body);
  assert.deepEqual(body, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "check_ai_search_readiness", arguments: { url: "https://example.com/" } } });
  assert.equal(JSON.parse(buildDeeperRequest("https://e.com/", KEY, "audit_page_seo").body).params.name, "audit_page_seo");
  assert.throws(() => buildDeeperRequest("https://e.com/", KEY, "create_white_label_report"));
});

test("parseBody handles JSON and SSE", () => {
  assert.deepEqual(parseBody('{"a":1}'), { a: 1 });
  assert.deepEqual(parseBody('event: message\ndata: {"b":2}\n\n'), { b: 2 });
  assert.equal(parseBody(""), null);
});

test("ok result with quota headers", () => {
  const r = interpretDeeperResponse(200, H({ "X-Cygnix-Quota-Limit": "50", "X-Cygnix-Quota-Remaining": "41", "X-Cygnix-Quota-Window": "week" }),
    { jsonrpc: "2.0", id: 1, result: { content: [{ type: "text", text: "# Score 72/100" }] } });
  assert.equal(r.kind, "ok");
  assert.equal(r.text, "# Score 72/100");
  assert.equal(r.quota.remaining, "41");
  assert.equal(r.upsell, false);
  const low = interpretDeeperResponse(200, H({ "X-Cygnix-Quota-Limit": "50", "X-Cygnix-Quota-Remaining": "3" }), { result: { content: [] } });
  assert.equal(low.upsell, true);
});

test("free weekly quota used up -> quota + upsell", () => {
  const r = interpretDeeperResponse(200, H({}), { result: { isError: true, content: [{ type: "text", text: "Free calls used." }],
    _meta: { "cygnix/quota": { tier: "free", window: "week", limit: 50, used: 50, resets_at: "2026-12-07T00:00:00Z" } } } });
  assert.equal(r.kind, "quota");
  assert.equal(r.upsell, true);
  assert.equal(r.quota.resets, "2026-12-07T00:00:00Z");
});

test("paid monthly quota error -32029, rate limits, auth and tool errors", () => {
  assert.equal(interpretDeeperResponse(200, H({}), { error: { code: -32029, message: "Limit reached", data: { resets_at: "x" } } }).kind, "quota");
  assert.equal(interpretDeeperResponse(429, H({ "Retry-After": "20" }), null).text.includes("20 seconds"), true);
  assert.equal(interpretDeeperResponse(200, H({}), { error: { code: -32028, message: "slow" } }).kind, "rate_limited");
  assert.equal(interpretDeeperResponse(401, H({}), null).kind, "auth");
  assert.equal(interpretDeeperResponse(200, H({}), { result: { isError: true, content: [{ type: "text", text: "Could not fetch" }] } }).kind, "error");
  assert.equal(interpretDeeperResponse(500, H({}), null).kind, "error");
});

test("runDeeperCheck validates before any network call", async () => {
  let calls = 0;
  const f = async () => { calls++; return { status: 200, headers: H({}), text: async () => "{}" }; };
  assert.equal((await runDeeperCheck("https://e.com/", "bad", "audit_page_seo", f)).kind, "auth");
  assert.equal((await runDeeperCheck("chrome://x", KEY, "audit_page_seo", f)).kind, "error");
  assert.equal(calls, 0);
});

test("runDeeperCheck posts once to the MCP endpoint", async () => {
  const seen = [];
  const f = async (url, init) => {
    seen.push({ url, init });
    return { status: 200, headers: H({ "X-Cygnix-Quota-Remaining": "49", "X-Cygnix-Quota-Limit": "50" }),
      text: async () => JSON.stringify({ result: { content: [{ type: "text", text: "ok" }] } }) };
  };
  const r = await runDeeperCheck("https://example.com/p", KEY, "check_ai_search_readiness", f);
  assert.equal(r.kind, "ok");
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, "https://mcp.cygnixlabs.com/mcp");
  const f2 = async () => { throw new TypeError("network"); };
  assert.equal((await runDeeperCheck("https://example.com/p", KEY, "audit_page_seo", f2)).kind, "error");
});
