# SR:後台換共用底座(草稿,待示範頁定案)

來源:handoff-admin-on-starter.md 對焦 5 題 + Q160(2026-11-06)+ 現況盤點 `~/Downloads/line-ai-admin-inventory.md`。
底座:`fishtvlvoe/opcos-cf-starter`(從 `ours/main` 開自己的工作樹;不動 `cf-wt-demo`;不部署到 `opcos-cf-starter-preview`)。

## 範圍
- 換:帳號、登入、店家後台、平台中台(成員、邀請、總管理)。
- 不動:`src/webhook.js`、`src/reply.js`、知識庫查詢、則數上限、速率限制(機器人核心)。

## 已定(對焦 + 本輪)
1. 一店一組織,組織 slug = `tenant_slug`。
2. LIFF 進後台自動登入(用底座 LINE 登入外掛)。
3. 先用底座自己的 Worker 網址,穩了再綁 `app.aiver.me/admin`。
4. 舊登入頁淘汰;登入、成員用底座;其餘五頁(知識庫、對話、用量、LINE 設定、模型)重做搬到底座。
5. 平台中台先用底座總管理,不夠再補。
6. AI 供應商:預設 Gemini 免費模型;供應商下拉加入 Cloudflare AI 為第二選項;店家仍可自訂 OpenAI 相容供應商。

## 風險(盤點證實)
- R1 `POST /api/bind/:slug` 無任何登入檢查,知道 slug + 有效 LINE token 即可覆寫該店金鑰。**換底座後必須由組織權限取代,舊路由下線。**
- R2 前端在瀏覽器直接帶使用者 apiKey 呼叫供應商 `/models`;新後台改由 Worker 代呼叫。
- R6 `tenants.llm_key_mask` 無讀寫,評估移除。

## 任務(未標=中)
1. [重] 底座開工作樹;確認 LINE 登入開關(`enableLine`)與 `LINE_CLIENT_ID/SECRET` 設定;實呼叫 `POST /api/auth/line-liff/sign-in` 驗證。
2. [重] 組織 ↔ tenants 對應:底座組織建立時產生/綁定 tenant;資料表遷移用 migration 腳本。
3. [重] 權限:店家只見自己的組織;LINE 金鑰綁定改為組織管理者專用 API(取代 R1)。
4. 搬五頁(知識庫 CRUD、對話與待真人/未命中、用量、LINE 設定、模型設定),各頁沿用底座元件與 DESIGN.md;只做 zh-TW。
5. [重] 機器人核心改讀底座的組織/金鑰(只換資料來源,不改邏輯);核心既有 29 個測試檔全綠。
6. AI 供應商下拉:Gemini(預設)、Cloudflare AI、自訂;模型清單由 Worker 代拉。
7. [輕] 舊 `web/` 登入頁與 `/api/bind` 下線,留轉址。
8. Playwright e2e + Gherkin:三身分(平台管理員、店家、不同店家互相看不到)、390/768/1024/1440 寬度、LINE 登入。全綠才打勾。
9. 比較測試:同一批 FAQ,Gemini 免費版 vs Cloudflare AI 的中文回答(實測,附輸出)。

## Gherkin(繁中,摘要)
- S1 假設 店家 A 已登入,當 開知識庫,那麼 只看到 A 的 FAQ。
- S2 假設 店家 A 已登入,當 直接打 B 的組織 API,那麼 回 403。
- S3 假設 未登入的人,當 呼叫金鑰綁定 API,那麼 回 401,金鑰不變。
- S4 假設 在 LINE 內開 LIFF,當 已有帳號,那麼 自動進後台不需再登入。
- S5 假設 機器人收到客人訊息,當 該店已綁定,那麼 照原邏輯回覆,則數與速率限制不變。
- S6 假設 390px 寬,當 開任一頁,那麼 無橫向溢出。

## 下一步指標
- [PM] 出示範長頁面(五頁畫面、側欄、供應商下拉、按鈕→API 對照),老魚定案才派工
- [PM] 用字表給老魚確認
- [x] 示範頁定案(Q162);LINE 登入值已在本專案 .env(LINE_LOGIN_CHANNEL_ID/SECRET),不需再設定

## 示範頁簽收決定(Q162,2026-11-06)
1. LINE 金鑰綁定併入「LINE 設定」頁。
2. 中台數字卡可點,跳對應頁。
3. 模型名稱改下拉,由 Worker 向供應商拉清單。
4. 下拉只列免費可用模型。
5. 一店多個 LINE 帳號:不在本 SR,下一張。

## 資料庫接法(Q164)
機器人資料搬進底座 D1,以組織 id 關聯(取代 tenants.id)。任務 2 = 遷移腳本(新表 + 資料搬移,不直接改結構);任務 5 = 核心讀新位置。注意:機器人 Worker 與底座 Worker 是兩個,Worker 必須綁到底座 D1(綁定設定屬新增資源/部署,動手前須老魚批准)。

## 核心接法(Q165)
走法 A:核心留 `line-ai-saas` Worker,只換資料來源到底座 D1。任務 5 拆為:5a 補 `bot_audit_event` 表遷移;5b 核心 SQL 改讀新表(webhook.js 查店家改 JOIN organization+bot_store;reply.js 的 audit/conversations/usage/faqs 換表名與欄位;tenant.id = organizationId);5c `bot.getWebhookUrl` 改讀 BOT_WEBHOOK_BASE_URL;5d 核心 29 個測試檔全綠。追加:Channel secret 以首則訊息簽章驗證補確認。

## 每月上限可設定(Q166)
bot_store 加 monthlyLimit(空值=平台預設 5000);核心月上限判斷與用量頁都讀它;設定介面放中台頁。

## 進度補記(2026-11-06)
- 任務 2「組織建立自動建店家」:底座無 org-created 掛點;bindLine/模型設定/上限三個寫入都是 upsert,第一次儲存即建立,不另加掛點(避免動底座登入核心)。
- 任務 5 追加:Channel secret 以首則 webhook 簽章驗證確認(bindLine 只驗 access token)。
- 底座本機預覽須用 opennextjs-cloudflare preview + 本機 D1,next dev 不行。
- e2e 第一輪:7 頁×4 寬度無整頁溢出,表格皆 overflow-x-auto;互動走查進行中。
- 待問老魚:一般成員可否看對話/用量頁(目前僅管理者,成員見 404)。

## 已轉正式(2026-11-06)
本草稿已轉為 Spectra change:`docs/spectra/changes/line-admin-on-starter/`(proposal、design、specs、tasks)。打勾與證據以該 tasks.md 為準,本檔不再更新進度。
