// 建置：①（問題 5）從 src/lib/format.js 抽出 fmt 三函數產生 web/fmt.js（單一來源）
//        ② 把 web/ 靜態檔複製到 dist/（供 Cloudflare Pages 或 wrangler assets 使用）
//        ③ dist/ 內 app.css、app.js、fmt.js 的引用加內容雜湊 ?v=（避免 LINE WebView 快取舊檔）
import { cpSync, rmSync, mkdirSync, readdirSync, statSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "web");
const dist = join(root, "dist");

// --- 步驟 ①：產生 web/fmt.js ---
const formatSrc = readFileSync(join(root, "src/lib/format.js"), "utf8");
const FNS = ["fmtMoney", "fmtDate", "fmtTime"];
let out = "// 本檔由 scripts/build.js 自動產生（來源 src/lib/format.js），請勿手改；問題 5 單一來源\n";
for (const name of FNS) {
  const re = new RegExp(`export function ${name}[\\s\\S]*?\\n}`, "m");
  const m = formatSrc.match(re);
  if (!m) throw new Error(`src/lib/format.js 找不到 ${name}，無法產生 web/fmt.js`);
  out += m[0].replace(/^export function/, "export function") + "\n\n";
}
writeFileSync(join(src, "fmt.js"), out);
console.log("web/fmt.js 已從 src/lib/format.js 產生");

// --- 步驟 ②：複製 web/ → dist/ ---
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(src, dist, { recursive: true });

// --- 步驟 ③：靜態資源內容雜湊版本號 ---
// Android LINE WebView 會快取 app.css（max-age=4h），改版後吃到舊樣式；HTML 本身 must-revalidate 不需處理。
// 順序：fmt.js 先算雜湊 → 改寫 app.js 的 import → 再算 app.js 雜湊（以改寫後內容為準）→ 改寫 HTML。
const hashOf = (p) => createHash("sha1").update(readFileSync(p)).digest("hex").slice(0, 8);
const stamp = (text, name, hash) =>
  text.replaceAll(`"${name}"`, `"${name}?v=${hash}"`).replaceAll(`"./${name}"`, `"./${name}?v=${hash}"`);

const fmtHash = hashOf(join(dist, "fmt.js"));
const appJsPath = join(dist, "app.js");
writeFileSync(appJsPath, stamp(readFileSync(appJsPath, "utf8"), "fmt.js", fmtHash));
const appJsHash = hashOf(appJsPath);
const appCssHash = hashOf(join(dist, "app.css"));
for (const name of readdirSync(dist).filter((f) => f.endsWith(".html"))) {
  const p = join(dist, name);
  let html = readFileSync(p, "utf8");
  html = stamp(html, "app.css", appCssHash);
  html = stamp(html, "app.js", appJsHash);
  writeFileSync(p, html);
}
console.log(`靜態資源版本號：app.css=${appCssHash} app.js=${appJsHash} fmt.js=${fmtHash}`);

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(p.slice(dist.length + 1));
  }
})(dist);

console.log(`build ok: ${files.length} 個檔案輸出到 dist/`);
for (const f of files) console.log(` - ${f}`);
