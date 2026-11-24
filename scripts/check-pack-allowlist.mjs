#!/usr/bin/env node
// Compare `npm pack --dry-run --json` paths against .github/pack-allowlist.txt.
// Fails on any extra tarball path; also fails if an allowlisted path is missing.
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const allowPath = join(root, ".github/pack-allowlist.txt");
const allowed = new Set(
  readFileSync(allowPath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, "").trim())
    .filter(Boolean),
);

const packJson = execSync("npm pack --dry-run --json", {
  cwd: root,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "inherit"],
});
const report = JSON.parse(packJson);
if (!Array.isArray(report) || !report[0] || !Array.isArray(report[0].files)) {
  console.error("::error::npm pack --dry-run --json returned an unexpected shape");
  process.exit(1);
}
const packed = report[0].files.map((f) => f.path);

const extra = packed.filter((p) => !allowed.has(p)).sort();
const missing = [...allowed].filter((p) => !packed.includes(p)).sort();

console.log("tarball files:", packed.join(", "));
console.log("allowlist:    ", [...allowed].sort().join(", "));

let fail = false;
if (extra.length) {
  console.error(`::error::npm tarball has files not on the allowlist: ${extra.join(", ")}`);
  fail = true;
}
if (missing.length) {
  console.error(`::error::npm tarball is missing allowlisted files: ${missing.join(", ")}`);
  fail = true;
}
if (fail) process.exit(1);
console.log("pack-allowlist: OK");
