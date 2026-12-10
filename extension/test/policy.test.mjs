// Chrome Web Store policy guard: minimal permissions, no remote code, strict CSP.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
const SHIP = ["manifest.json", "popup.html", "popup.css", "popup.js", "src", "icons"];

function walk(p) {
  const full = join(root, p);
  if (statSync(full).isDirectory()) return readdirSync(full).flatMap((f) => walk(join(p, f)));
  return [p];
}
const shipped = SHIP.flatMap(walk);

test("manifest v3 with exactly the reviewed permissions", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual([...manifest.permissions].sort(), ["activeTab", "scripting", "storage"]);
  assert.deepEqual(manifest.host_permissions, ["https://mcp.cygnixlabs.com/*"]);
  assert.equal(manifest.optional_permissions, undefined);
  assert.equal(manifest.optional_host_permissions, undefined);
  assert.equal(manifest.content_scripts, undefined, "no always-on content scripts");
  assert.equal(manifest.background, undefined, "no background worker needed");
  assert.equal(manifest.externally_connectable, undefined);
  assert.equal(manifest.web_accessible_resources, undefined);
  const text = JSON.stringify(manifest);
  for (const bad of ["<all_urls>", "*://*/*", "http://*/*", "https://*/*", "tabs", "webRequest", "cookies", "history"]) {
    assert.ok(!text.includes(`"${bad}"`), `manifest must not request ${bad}`);
  }
});

test("store limits: name <= 75, description <= 132, version format", () => {
  assert.ok(manifest.name.length <= 75, manifest.name);
  assert.ok(manifest.description.length <= 132, `${manifest.description.length} chars`);
  assert.match(manifest.version, /^\d+(\.\d+){0,3}$/);
});

test("strict extension CSP", () => {
  const csp = manifest.content_security_policy.extension_pages;
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.match(csp, /object-src 'none'/);
  assert.ok(!/unsafe-eval|unsafe-inline|wasm-unsafe-eval|https?:/.test(csp));
});

test("all icons exist and are PNGs", () => {
  for (const sz of ["16", "32", "48", "128"]) {
    const p = join(root, manifest.icons[sz]);
    assert.ok(existsSync(p), p);
    assert.equal(readFileSync(p).subarray(1, 4).toString(), "PNG");
  }
});

test("no remote code, eval or inline script in shipped files", () => {
  for (const f of shipped) {
    const ext = extname(f);
    if (![".js", ".html", ".css", ".json"].includes(ext)) continue;
    const src = readFileSync(join(root, f), "utf8");
    assert.ok(!/\beval\s*\(/.test(src), `${f}: eval`);
    assert.ok(!/new\s+Function\s*\(/.test(src), `${f}: new Function`);
    assert.ok(!/setTimeout\s*\(\s*["'`]/.test(src), `${f}: string setTimeout`);
    assert.ok(!/\bimport\s*\(\s*["'`]https?:/.test(src), `${f}: remote import`);
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(src), `${f}: HTML injection sink`);
    if (ext === ".html") {
      assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(src), `${f}: inline script`);
      assert.ok(!/<script[^>]*src=["']https?:/i.test(src), `${f}: remote script`);
      assert.ok(!/\son[a-z]+\s*=/i.test(src), `${f}: inline event handler`);
    }
    if (ext === ".js") {
      for (const m of src.matchAll(/https?:\/\/[^\s"'`)]+/g)) {
        const host = new URL(m[0]).hostname;
        assert.ok(["mcp.cygnixlabs.com", "skills.cygnixlabs.com", "schema.org", "platform.openai.com"].includes(host) || /^https?:\/\/\$\{/.test(m[0]),
          `${f}: unexpected URL ${m[0]}`);
      }
    }
  }
});

test("the only network target with host permission is the Cygnix API", () => {
  const src = readFileSync(join(root, "src/deeper.js"), "utf8");
  assert.match(src, /https:\/\/mcp\.cygnixlabs\.com/);
  const popup = readFileSync(join(root, "popup.js"), "utf8");
  assert.ok(!/fetch\(/.test(popup), "popup.js makes no direct fetch calls");
  assert.ok(!/storage\.sync/.test(shipped.map((f) => (/\.js$/.test(f) ? readFileSync(join(root, f), "utf8") : "")).join("\n")), "never chrome.storage.sync");
});
