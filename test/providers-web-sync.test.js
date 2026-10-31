import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PROVIDERS } from "../src/lib/providers-catalog.js";

// 店家後台與中台各內嵌一份 PROVIDERS（瀏覽器端不能 import），這裡比對是否與後端一致
const WEB = join(dirname(fileURLToPath(import.meta.url)), "..", "web");

function parseWebProviders(file) {
  const html = readFileSync(join(WEB, file), "utf8");
  const block = html.match(/const PROVIDERS = \{([\s\S]*?)\n\};/);
  assert.ok(block, `${file} 找不到 const PROVIDERS`);
  const entries = {};
  const re = /^\s*(\w+):\s*\{\s*label:\s*"([^"]*)",\s*baseUrl:\s*(null|"[^"]*")/gm;
  for (const m of block[1].matchAll(re)) {
    entries[m[1]] = { label: m[2], baseUrl: m[3] === "null" ? null : JSON.parse(m[3]) };
  }
  return entries;
}

const expected = Object.fromEntries(Object.entries(PROVIDERS).map(([k, p]) => [k, { label: p.label, baseUrl: p.baseUrl }]));

for (const file of ["admin.html", "console.html"]) {
  test(`${file} 內嵌的 PROVIDERS 與 providers-catalog.js 一致（key 順序、label、baseUrl）`, () => {
    const web = parseWebProviders(file);
    assert.deepEqual(Object.keys(web), Object.keys(PROVIDERS));
    assert.deepEqual(web, expected);
  });
}
