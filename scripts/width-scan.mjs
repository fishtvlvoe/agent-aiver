// 寬度掃描：逐頁×逐寬度檢查橫向溢出（scrollWidth > innerWidth）與超出視窗的元素，並存截圖。
// 需要瀏覽器，不屬於 `npm test` 預設流程。用法：
//   WIDTH_SCAN_STORE_TOKEN=<店家 session> WIDTH_SCAN_ADMIN_TOKEN=<管理員 session> node scripts/width-scan.mjs
// 環境變數：
//   WIDTH_SCAN_API    API 後端（預設 http://127.0.0.1:8787，本機 wrangler dev）
//   WIDTH_SCAN_OUT    截圖與結果輸出（預設 /tmp/walk）
//   WIDTH_SCAN_PORT   本機靜態伺服器埠（預設 4173）
//   CHROME_BIN        Chrome 執行檔（預設系統 Google Chrome，其次 ms-playwright 快取）
// 沒給 token 的角色頁面會標「略過」並寫明原因，不會嘗試繞過登入。
// 結果有溢出或錯誤時 exit 1。

import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir, tmpdir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const WEB = join(ROOT, "web");
const API = process.env.WIDTH_SCAN_API || "http://127.0.0.1:8787";
const OUT = process.env.WIDTH_SCAN_OUT || "/tmp/walk";
const PORT = Number(process.env.WIDTH_SCAN_PORT || 4173);
const WIDTHS = [390, 768, 1024, 1440];

// role: none=不需登入；store=店家後台 admin.html；admin=中台 console.html
const PAGES = [
  { role: "none", file: "index.html", hash: "", label: "首頁 index" },
  { role: "store", file: "admin.html", hash: "knowledge", label: "店家-知識庫" },
  { role: "store", file: "admin.html", hash: "conversations", label: "店家-對話", shot: false },
  { role: "store", file: "admin.html", hash: "usage", label: "店家-用量" },
  { role: "store", file: "admin.html", hash: "model", label: "店家-模型" },
  { role: "store", file: "admin.html", hash: "line", label: "店家-LINE設定" },
  { role: "admin", file: "console.html", hash: "overview", label: "中台-總覽" },
  { role: "admin", file: "console.html", hash: "stores", label: "中台-店家" },
  { role: "admin", file: "console.html", hash: "model", label: "中台-模型" },
  { role: "admin", file: "console.html", hash: "usage", label: "中台-用量" },
];
const TOKENS = {
  store: process.env.WIDTH_SCAN_STORE_TOKEN || "",
  admin: process.env.WIDTH_SCAN_ADMIN_TOKEN || "",
};

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };

// 靜態伺服器：web/ 直出，/api 轉發到本機 API（與 web/app.js 的 localhost 相對路徑設定配合）
function startServer() {
  return new Promise((resolve) => {
    const srv = createServer(async (req, res) => {
      try {
        if (req.url.startsWith("/api/")) {
          const body = ["GET", "HEAD"].includes(req.method) ? undefined : await readBody(req);
          const up = await fetch(API + req.url, { method: req.method, headers: { authorization: req.headers.authorization || "", "content-type": req.headers["content-type"] || "" }, body });
          res.writeHead(up.status, { "content-type": up.headers.get("content-type") || "application/json" });
          res.end(Buffer.from(await up.arrayBuffer()));
          return;
        }
        const p = req.url.split("?")[0];
        const file = normalize(join(WEB, p === "/" ? "index.html" : p));
        if (!file.startsWith(WEB) || !existsSync(file)) { res.writeHead(404); res.end("not found"); return; }
        res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
        res.end(readFileSync(file));
      } catch (e) { res.writeHead(502); res.end(String(e)); }
    });
    srv.listen(PORT, "127.0.0.1", () => resolve(srv));
  });
}
function readBody(req) {
  return new Promise((resolve) => { const chunks = []; req.on("data", (c) => chunks.push(c)); req.on("end", () => resolve(Buffer.concat(chunks))); });
}

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    join(homedir(), "Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"),
  ].filter(Boolean);
  const bin = candidates.find((c) => existsSync(c));
  if (!bin) throw new Error("找不到 Chrome，請設 CHROME_BIN");
  return bin;
}

function launchChrome(bin) {
  const dir = mkdtempSync(join(tmpdir(), "width-scan-"));
  const proc = spawn(bin, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  return new Promise((resolve, reject) => {
    let buf = "";
    const timer = setTimeout(() => reject(new Error("Chrome 啟動逾時")), 20000);
    proc.stderr.on("data", (d) => {
      buf += d;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(timer); resolve({ proc, url: m[1] }); }
    });
    proc.on("exit", (code) => reject(new Error(`Chrome 提早結束 code=${code}`)));
  });
}

// 極簡 CDP 客戶端（Node 內建 WebSocket，無 npm 依賴）
function connect(url) {
  const ws = new WebSocket(url);
  const pending = new Map();
  const listeners = [];
  let id = 0;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    } else if (m.method) listeners.forEach((f) => f(m));
  };
  const send = (method, params = {}, sessionId) => {
    const msg = { id: ++id, method, params };
    if (sessionId) msg.sessionId = sessionId;
    ws.send(JSON.stringify(msg));
    return new Promise((res, rej) => pending.set(id, { res, rej }));
  };
  const waitEvent = (sessionId, method, ms) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error(`逾時 ${method}`)), ms);
    const f = (m) => { if (m.sessionId === sessionId && m.method === method) { clearTimeout(t); listeners.splice(listeners.indexOf(f), 1); res(m.params); } };
    listeners.push(f);
  });
  return new Promise((res) => ws.onopen = () => res({ send, waitEvent }));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 量測：不記錄元素文字內容（中台與對話頁含客戶資料），只記 tag 與 class
const MEASURE = `(() => {
  const iw = window.innerWidth, sw = document.documentElement.scrollWidth;
  const offenders = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > iw + 1) offenders.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : ''));
  }
  return { iw, sw, sh: document.documentElement.scrollHeight, overflow: sw > iw, offenders: [...new Set(offenders)].slice(0, 8), count: offenders.length };
})()`;

async function main() {
  mkdirSync(OUT, { recursive: true });
  const server = await startServer();
  const chrome = await launchChrome(findChrome());
  const cdp = await connect(chrome.url);
  const results = [];
  try {
    for (const role of ["none", "store", "admin"]) {
      const pages = PAGES.filter((p) => p.role === role);
      if (role !== "none" && !TOKENS[role]) {
        for (const p of pages) results.push({ page: p.label, skipped: `略過：未提供 ${role} session（WIDTH_SCAN_${role.toUpperCase()}_TOKEN）` });
        continue;
      }
      const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
      await cdp.send("Page.enable", {}, sessionId);
      await cdp.send("Runtime.enable", {}, sessionId);
      if (role !== "none") {
        // 與 web/app.js 相同：登入狀態存 sessionStorage.sess_token，loginWithLiff 會先驗證既有 token
        await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: `if (location.origin === ${JSON.stringify(`http://127.0.0.1:${PORT}`)}) sessionStorage.setItem("sess_token", ${JSON.stringify(TOKENS[role])});` }, sessionId);
      }
      for (const p of pages) {
        for (const w of WIDTHS) {
          const name = `${p.file.replace(".html", "")}${p.hash ? "-" + p.hash : ""}-${w}`;
          await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 1024 }, sessionId);
          const url = `http://127.0.0.1:${PORT}/${p.file}${p.hash ? "#" + p.hash : ""}`;
          try {
            await cdp.send("Page.navigate", { url: url }, sessionId);
            await sleep(2500);
            const { result } = await cdp.send("Runtime.evaluate", { expression: MEASURE, returnByValue: true }, sessionId);
            const m = result.value;
            // 對話頁含客戶訊息，不存截圖（shot: false）
            let shotPath = null;
            if (p.shot !== false) {
              const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: m.iw, height: Math.min(4000, m.sh || 2000), scale: 1 } }, sessionId).catch(() => null);
              if (shot) { shotPath = join(OUT, `${name}.png`); writeFileSync(shotPath, Buffer.from(shot.data, "base64")); }
            }
            results.push({ page: p.label, width: w, overflow: m.overflow, sw: m.sw, iw: m.iw, offenders: m.offenders, count: m.count, shot: shotPath });
          } catch (e) {
            results.push({ page: p.label, width: w, error: e.message });
          }
        }
      }
      await cdp.send("Target.closeTarget", { targetId });
    }
  } finally {
    chrome.proc.kill();
    server.close();
  }
  printTable(results);
  writeFileSync(join(OUT, "width-scan.json"), JSON.stringify(results, null, 2));
  const bad = results.some((r) => r.overflow || r.error);
  console.log(`\n結果 JSON：${join(OUT, "width-scan.json")}`);
  process.exit(bad ? 1 : 0);
}

function printTable(results) {
  const pages = [...new Set(results.map((r) => r.page))];
  console.log(["頁面", ...WIDTHS.map((w) => `${w}px`)].join(" | "));
  for (const page of pages) {
    const row = results.filter((r) => r.page === page);
    if (row[0].skipped) { console.log(`${page} | ${row[0].skipped}`); continue; }
    const cells = WIDTHS.map((w) => {
      const r = row.find((x) => x.width === w);
      if (!r) return "-";
      if (r.error) return `ERR ${r.error}`;
      if (!r.overflow) return "通過";
      return `溢出 sw=${r.sw}>${r.iw} [${r.offenders.join(", ")}]`;
    });
    console.log([page, ...cells].join(" | "));
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
