import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// 頁面的 <script type="module"> 內 import／定義的函式不在全域，inline onclick 呼叫它會 ReferenceError
// （2026-11-01 Android ☰ 選單與返回中台失效）。所以 web/*.html 一律不准用 inline on* 屬性，改用 addEventListener。
const WEB = join(dirname(fileURLToPath(import.meta.url)), "..", "web");
const INLINE_HANDLER = /\son[a-z]+\s*=\s*["']/gi;

test("web/*.html 不含 inline on* 事件屬性（模組函式不在全域）", () => {
  const htmlFiles = readdirSync(WEB).filter((f) => f.endsWith(".html"));
  assert.ok(htmlFiles.length > 0, "web/ 下應有 html 檔");
  const hits = [];
  for (const file of htmlFiles) {
    const lines = readFileSync(join(WEB, file), "utf8").split("\n");
    lines.forEach((line, i) => {
      for (const m of line.matchAll(INLINE_HANDLER)) hits.push(`${file}:${i + 1} ${m[0].trim()}`);
    });
  }
  assert.deepEqual(hits, [], `發現 inline 事件屬性，請改用 addEventListener：\n${hits.join("\n")}`);
});
