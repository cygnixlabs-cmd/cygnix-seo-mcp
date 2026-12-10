// Optional "Deeper check": one MCP tools/call to the hosted Cygnix SEO MCP
// with the user's own API key. Free plan: 50 calls a week. Each deeper check uses 1 call.
// Docs: POST https://mcp.cygnixlabs.com/mcp (MCP Streamable HTTP, stateless, JSON responses).

export const API_BASE = "https://mcp.cygnixlabs.com";
export const MCP_ENDPOINT = API_BASE + "/mcp";
export const MCP_PROTOCOL_VERSION = "2025-06-18";

const UTM = "utm_source=chrome_extension&utm_medium=extension";
export const LINKS = Object.freeze({
  freeKey: `${API_BASE}/?${UTM}&utm_content=free_key#signup`,
  pricing: `${API_BASE}/?${UTM}&utm_content=pricing#pricing`,
  upgrade: `${API_BASE}/checkout?${UTM}&utm_content=upgrade`,
  account: `${API_BASE}/account?${UTM}&utm_content=account`,
  home: `${API_BASE}/?${UTM}&utm_content=home`,
  skills: `https://skills.cygnixlabs.com/?${UTM}&utm_content=skills`,
  audit: `https://skills.cygnixlabs.com/pricing.html?${UTM}&utm_content=audit_99#oneoff`,
  privacy: `${API_BASE}/privacy`,
});

/** Tools the extension may call. Both are available on every plan and cost 1 call. */
export const DEEPER_TOOLS = Object.freeze({
  check_ai_search_readiness: "AI-search readiness (AEO score, crawler access, llms.txt)",
  audit_page_seo: "On-page SEO audit",
});

export function isValidKey(key) {
  return /^cyg_live_[A-Za-z0-9]{8,128}$/.test(String(key || "").trim());
}

export function isCheckableUrl(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return false;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return false;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || h.startsWith("[")) return false;
    return h.includes(".");
  } catch {
    return false;
  }
}

/** Build the fetch() init for one tools/call. */
export function buildDeeperRequest(pageUrl, apiKey, tool = "check_ai_search_readiness") {
  if (!(tool in DEEPER_TOOLS)) throw new Error("Unsupported tool: " + tool);
  return {
    method: "POST",
    credentials: "omit",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": MCP_PROTOCOL_VERSION,
      Authorization: "Bearer " + String(apiKey).trim(),
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: tool, arguments: { url: pageUrl } },
    }),
  };
}

/** If the server answered as an SSE stream, pull the JSON out of the data: line(s). */
export function parseBody(text) {
  const t = String(text || "").trim();
  if (!t) return null;
  if (t.startsWith("{") || t.startsWith("[")) return JSON.parse(t);
  const data = t.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
  return data ? JSON.parse(data) : null;
}

/**
 * Turn an HTTP response into { kind, text, quota, upsell }.
 * kind: ok | quota | auth | rate_limited | error
 */
export function interpretDeeperResponse(status, headers, body) {
  const get = (k) => (headers && typeof headers.get === "function" ? headers.get(k) : headers && headers[k.toLowerCase()]) || null;
  const quota = {
    limit: get("X-Cygnix-Quota-Limit"),
    remaining: get("X-Cygnix-Quota-Remaining"),
    window: get("X-Cygnix-Quota-Window"),
    resets: get("X-Cygnix-Quota-Reset"),
  };
  if (status === 401 || status === 403) {
    return { kind: "auth", text: "The key was not accepted. Check it on your account page, or get a free key.", quota, upsell: false };
  }
  if (status === 429) {
    const ra = get("Retry-After");
    return { kind: "rate_limited", text: `Too many requests. Try again${ra ? ` in ${ra} seconds` : " in a minute"}.`, quota, upsell: false };
  }
  const msg = Array.isArray(body) ? body[0] : body;
  if (!msg || typeof msg !== "object") {
    return { kind: "error", text: `Unexpected response (HTTP ${status}).`, quota, upsell: false };
  }
  // Non-JSON-RPC error body used by the server for HTTP errors, e.g.
  // { "error": { "code": "unauthorized", "message": "..." } } with HTTP 401.
  if (msg.error && typeof msg.error === "object" && typeof msg.error.code === "string") {
    if (msg.error.code === "unauthorized") return { kind: "auth", text: "The key was not accepted. Check it on your account page, or get a free key.", quota, upsell: false };
    return { kind: "error", text: String(msg.error.message || msg.error.code), quota, upsell: false };
  }
  if (msg.error) {
    const code = msg.error.code;
    if (code === -32029) {
      const d = msg.error.data || {};
      return { kind: "quota", text: String(msg.error.message || "Monthly plan calls are used up."), quota: { ...quota, resets: d.resets_at || quota.resets }, upsell: true };
    }
    if (code === -32028) return { kind: "rate_limited", text: String(msg.error.message || "Too many requests per minute."), quota, upsell: false };
    return { kind: "error", text: String(msg.error.message || `Error ${code}`), quota, upsell: false };
  }
  const result = msg.result || {};
  const text = (Array.isArray(result.content) ? result.content : [])
    .filter((c) => c && c.type === "text" && typeof c.text === "string")
    .map((c) => c.text)
    .join("\n\n");
  const metaQuota = result._meta && result._meta["cygnix/quota"];
  if (result.isError && metaQuota) {
    return { kind: "quota", text: text || "Your free calls for this week are used up.", quota: { ...quota, limit: metaQuota.limit ?? quota.limit, remaining: "0", resets: metaQuota.resets_at || quota.resets }, upsell: true };
  }
  if (result.isError) return { kind: "error", text: text || "The check could not run on this page.", quota, upsell: false };
  return { kind: "ok", text, quota, upsell: quota.remaining !== null && Number(quota.remaining) <= 5 };
}

/** Run one deeper check. fetchImpl is injectable for tests. */
export async function runDeeperCheck(pageUrl, apiKey, tool, fetchImpl = fetch) {
  if (!isValidKey(apiKey)) return { kind: "auth", text: "Add a valid Cygnix API key first (it starts with cyg_live_).", quota: {}, upsell: false };
  if (!isCheckableUrl(pageUrl)) return { kind: "error", text: "Deeper checks need a public http(s) page.", quota: {}, upsell: false };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45000);
  try {
    const res = await fetchImpl(MCP_ENDPOINT, { ...buildDeeperRequest(pageUrl, apiKey, tool), signal: ctrl.signal });
    let body = null;
    try { body = parseBody(await res.text()); } catch { body = null; }
    return interpretDeeperResponse(res.status, res.headers, body);
  } catch (e) {
    return { kind: "error", text: e && e.name === "AbortError" ? "The deeper check timed out." : "Could not reach mcp.cygnixlabs.com.", quota: {}, upsell: false };
  } finally {
    clearTimeout(timer);
  }
}
