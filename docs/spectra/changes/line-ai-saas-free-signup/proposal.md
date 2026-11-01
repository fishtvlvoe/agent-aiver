# line-ai-saas-free-signup — 免費版：店家自助註冊與一頁式綁定

日期：2026-11-01｜決定人：老魚｜狀態：草稿，待老魚確認驗收卡與用字表後才派工

## 目標
店家免費註冊後，在同一頁完成：貼 LINE 金鑰 → 取得專屬 Webhook → 貼 Gemini 免費金鑰 → 開始 AI 回覆。店家不需要老魚手動開通。

## 老魚已定的方向（來源：docs/sr-drafts/acceptance-backlog.md「方向決定」）
- 所有店家共用登入頁 app.aiver.me/admin，登入後只看到自己的店；不做每店子網域。
- 每店一條專屬 Webhook：/webhook/<店家代號>，由我們產生，店家貼回 LINE 後台。
- 預設模型只給 Gemini 免費金鑰；OpenAI 沒有免費額度，只放在進階選項。
- 客人端不用 LIFF，只在 LINE 聊天室收發訊息；LIFF 只給店家老闆登入。
- 付費版（多官方帳號、多管理員、額度）不在本張，見 docs/sr-drafts/paid-plan-parked.md。
- 訊息類型維持純文字；圖片、卡片等見 docs/line-message-types.md 分階段計畫，不在本張。

## 現況（實查程式）
- 店家只能由總管理員建立：POST /api/tenants（src/index.js:47），沒有自助註冊。
- 「綁定設定」（貼 Channel secret／token，POST /api/bind/:slug）與「LINE 設定」（apply-webhook）是兩個分開的頁（web/admin.html:279）。
- 一店一組 LINE 金鑰、一位管理員（tenants.admin_line_user_id）。

## 範圍
1. 自助註冊：新用戶用 LINE 登入（LIFF）後，若不是任何店的管理員，可建立自己的店（輸入店名，系統產生店家代號），自動成為該店管理員。
2. 一頁式「開始使用」流程（取代分開的綁定設定／LINE 設定）：步驟 1 申請 LINE 官方帳號並啟用 Messaging API（附連結說明）→ 步驟 2 貼三個金鑰（Channel ID、secret、access token）→ 步驟 3 複製專屬 Webhook 貼回 LINE，或按「一鍵設定」→ 步驟 4 貼 Gemini 免費金鑰（附申請連結）→ 步驟 5 狀態檢查（綠燈）。
3. 預設模型選單只列免費可直接用的（含 C17）。
4. 併入小項：C18 儀表板數字卡可點、C13-3 Webhook 網址框被截斷、390 寬模型下拉偏窄。

## 不做
付費方案、多帳號／多管理員、額度、金流、卡片與圖片訊息、每店子網域。

## 風險與待確認
- 開放註冊會被濫用：先限制每個 LINE 帳號只能建一間店；店家上限與停用由中台控管。
- 免費版是否有每月則數上限：待老魚決定（因為用店家自己的 Gemini 金鑰，成本在店家身上）。
- 驗收卡（現況截圖、改後示意、必備清單）與用字表尚未做，老魚確認前不派工。
