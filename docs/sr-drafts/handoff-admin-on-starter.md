# 交接：後台換共用底座（2026-11-01）

> 給新對話：先讀本檔，再讀 `line-ai-saas-notes.md` 最後一節「後台換共用底座」與 `CONTEXT.md`。

## 老魚已定

- 卡點在帳號、登入、後台、多帳號綁定（`acceptance-backlog.md` C18、C19）。
- 帳號／登入／店家後台／平台中台 → 換成共用底座。
- LINE 機器人核心（`src/webhook.js`、`src/reply.js`、知識庫、則數上限、速率限制）→ 維持現有 Worker，不動。

## 共用底座

- Repo：`fishtvlvoe/opcos-cf-starter`（私有，分支 `main`）；本機：`/Users/fishtv/Development/E-共用工具與開發底座/supastarter-cf-spike`。
- 內容：Cloudflare 版 supastarter（Next.js on Workers＋D1＋Better Auth），有多組織、成員、邀請、總管理後台；Email、Google、Magic Link 登入。
- 線上：`https://opcos-cf-starter.fishandy1213.workers.dev`（測試站 `opcos-cf-starter-preview`）。
- 每週自動同步官方上游。**禁止 push 到 `origin` 以外的上游、禁止 force push**；合併到 `main` 要老魚核准。
- 底座只放通用功能；配色、行業用字留在各專案。

## 底座進度（寫本檔時）

| 項目 | 狀態 |
|---|---|
| 繁體中文（通用用字，設為預設） | 製作中，分支 `base-zh-tw`，待 PR＋老魚核准 |
| LINE 登入 | 已合併（PR #5，`41ebc788`）。`packages/auth/config.ts` 設 `enableLine: true`，填 `LINE_CLIENT_ID`、`LINE_CLIENT_SECRET`；LIFF 端點 `POST /api/auth/line-liff/sign-in`（body：idToken、nonce、to）。未做真實 LINE 端到端測試 |
| passkey | 需綁正式網域後另開 SR |

## LIFF 登入代碼評估（2026-11-01）

- 本專案 `src/api/auth.js` 是自建 session（KV），不是 Better Auth，**後端不直接搬**進底座。
- 底座 LINE/LIFF 登入改以 opcosv2 `packages/auth/plugins/line-liff`（Better Auth 外掛、有測試）移植，Prisma 換 Drizzle；驗證方式與本專案相同（POST `oauth2/v2.1/verify`）。
- 本專案可沿用：前端 `web/app.js` 的 `loginWithLiff` 流程（換呼叫端點即可）、「沒綁定回 403」改為「LINE 帳號屬於哪個組織」。

## 新對話第一步

走 `/dev-flow`，寫「後台換底座」SR。需先對焦的題目（一次問一題）：

1. 底座「組織」與現有 `tenants` 資料表怎麼對應（一店家＝一組織？`tenant_slug`＝組織 slug？）。
2. LIFF 進後台怎麼自動登入（依賴底座 LINE 登入完成）。
3. 底座部署在哪個網址，與 `app.aiver.me`（Pages）及 Worker 的路由怎麼分。
4. 現有 `web/*.html` 後台哪些頁面淘汰、哪些搬。
5. 平台中台（老魚管全部）對應底座總管理後台是否足夠。

## 相關檔案

- 決策：`docs/sr-drafts/line-ai-saas-notes.md`
- 待修：`docs/sr-drafts/acceptance-backlog.md`
- 設計：`docs/DESIGN.md`
- 參考實作（Demo 專案改底座）：`/Users/fishtv/Development/C-客戶專案/bni/agent-saas-demo/openspec/changes/rebuild-batch1/`

## 2026-11-01 補充限制與查證（老魚轉達）
- 不部署到預覽站 `opcos-cf-starter-preview`（老魚正用它放 Demo）；要測試就另開自己的 Worker。
- 不動 `cf-wt-demo` 資料夾；要改共用底座，從 `ours/main` 開自己的工作樹。
- 登入網址查證（讀 `ours/main` 原始碼，未實測）：Better Auth 外掛 `packages/auth/plugins/line-liff/index.ts:170` 註冊 `POST /line-liff/sign-in`，掛在 auth basePath 下，路徑應為 `/api/auth/line-liff/sign-in`，與交接檔一致，但需實呼叫確認。
- 不一致：交接檔寫 `enableLine: true`，但 `ours/main` 的 `packages/auth/config.ts:7` 仍是 `enableLine: false`（PR #5 標明「預設關閉」）。要用 LINE 登入須先開啟並填 `LINE_CLIENT_ID`、`LINE_CLIENT_SECRET`。

## 對焦進度
- 第 1 題（組織與 tenants 對應）：已定，一店一組織，slug 當組織代號（見 acceptance-backlog.md）。
- 第 2 題（LIFF 登入）：已定，自動登入。
- 第 3 題（網址）：已定，先用底座自己的 Worker 網址，穩了再綁 app.aiver.me/admin。
- 第 4 題（舊頁面）：已定，登入、成員用底座，其餘五頁重做搬過去，舊登入頁淘汰。
- 第 5 題（中台）：已定，先用底座總管理，不夠再補。五題對焦完成，下一步寫「後台換底座」SR。

## 底座修正已併回 main（2026-11-02）

- 底座 PR #6 已合併，`main` 合併點 `d5096ce0`。內容：LINE 網頁登入 scope 加 `email`，有綁信箱者存真實 Email（`emailVerified` 一律 false），沒綁者用 `line-user-<sub>@line.invalid`。
- `trustedProviders` 不含 `line`：LINE Email 未驗證，撞號時不自動連結既有帳號（防接管）。
- 側欄長 Email 單行截斷；只有一顆社群按鈕時佔滿整列。
- LINE 頻道 Email 權限需在 LINE Developers 後台先申請（Demo 頻道已通過）。
- Cloudflare 帳號已升 Workers Paid（CPU 30 秒），預覽站 Error 1102 已解。
- 不要部署到 `opcos-cf-starter-preview`（Demo 在用），不要動 `cf-wt-demo`。
- LIFF 端點 `POST /api/auth/line-liff/sign-in` 仍未做真實端到端驗證。
