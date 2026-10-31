import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// C14：dist/ 的 app.css、app.js、fmt.js 必須帶內容雜湊 ?v=，否則 LINE WebView 會吃到舊檔
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

execFileSync(process.execPath, [join(root, "scripts/build.js")], { stdio: "pipe" });

const hashOf = (name) =>
  createHash("sha1").update(readFileSync(join(dist, name))).digest("hex").slice(0, 8);
const htmlFiles = readdirSync(dist).filter((f) => f.endsWith(".html"));
const read = (name) => readFileSync(join(dist, name), "utf8");

test("每個 HTML 的 app.css 引用都帶與 dist/app.css 一致的 ?v=", () => {
  assert.ok(htmlFiles.length > 0);
  for (const name of htmlFiles) {
    const m = read(name).match(/href="app\.css\?v=([0-9a-f]{8})"/);
    assert.ok(m, `${name} 的 app.css 缺少 ?v=`);
    assert.equal(m[1], hashOf("app.css"), `${name} 的 app.css 雜湊與 dist 不符`);
  }
});

test("每個 HTML 的 app.js import 都帶與 dist/app.js 一致的 ?v=，且沒有殘留裸路徑", () => {
  for (const name of htmlFiles) {
    const html = read(name);
    if (!html.includes("./app.js")) continue;
    const m = html.match(/from "\.\/app\.js\?v=([0-9a-f]{8})"/g);
    assert.ok(m, `${name} 的 app.js import 缺少 ?v=`);
    for (const s of m) assert.equal(s.match(/v=([0-9a-f]{8})/)[1], hashOf("app.js"), `${name} 的 app.js 雜湊與 dist 不符`);
    assert.doesNotMatch(html, /"\.\/app\.js"/, `${name} 仍有未加版本號的 ./app.js`);
  }
});

test("dist/app.js 對 ./fmt.js 的 import 帶與 dist/fmt.js 一致的 ?v=", () => {
  const m = read("app.js").match(/from "\.\/fmt\.js\?v=([0-9a-f]{8})"/);
  assert.ok(m, "dist/app.js 的 fmt.js import 缺少 ?v=");
  assert.equal(m[1], hashOf("fmt.js"));
  assert.doesNotMatch(read("app.js"), /"\.\/fmt\.js"/);
});
