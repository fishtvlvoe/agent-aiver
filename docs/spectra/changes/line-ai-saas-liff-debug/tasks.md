# tasks — line-ai-saas-liff-debug

> 問題編號對應 proposal.md。勾選只由 PM 在主資料夾打，附證據；子代理只交證據。
> 角色：`[PM]` 主對話核對與勾選、`[Haiku]` 子代理實作／查證、`[等老魚]` 只有老魚能做。
> 2026-11-01 老魚睡前授權：以下標 `[PM]`／`[Haiku]` 的項目自行做完，中午只做「關 4 驗收」。

## A. 已完成（回填證據）

- [x] A1 LIFF endpoint 改 `https://app.aiver.me/admin`（問題 1）
- [x] A2 gate 依原因顯示訊息（問題 2，commit 4c7cc74）
- [x] A3 管理員自動導向中台（問題 7，commit 153429c）
- [x] A4 LINE idToken 驗證改 POST（問題 8，commit 28fc859）
- [x] A5 console.html 引號修復＋build 語法檢查（問題 9，commit b073ae8）
- [x] A6 首頁統一登入入口（問題 10，commit b073ae8）
- [x] A7 中台補齊店家／模型／用量三頁＋開通管理員（問題 11，commit 3f0ab54）
- [x] A8 店家後台 LINE 設定頁，第一版唯讀（問題 12，commit 0538dd9）
- [x] A9 模型供應商選單＋平台多組 failover（問題 13，commit 6031f2c；後端），**前端尚未上線，見 C1**
- [x] A10 線上模型呼叫失敗根因修復（問題 14）：OpenAI 額度用完＋Gemini 誤用 OpenAI 模型名。Gemini 改用 `GEMINI_MODEL`（預設 `gemini-3.5-flash-lite`）並排第一；診斷 log 移除 key 末碼；header 統一 `Authorization`。證據：commit 542938a、b6784fb；`node --test test/` 113 pass / 0 fail；線上 webhook 實測 200，tail 見 `[provider] attempt name=gemini`，D1 該筆 `resolved`

## B. 情境（Gherkin，繁中）

**情境 B1：供應商下拉**
- 假設 管理員開中台「模型」頁
- 當 點供應商欄位
- 那麼 看到下拉選單（OpenAI、DeepSeek、Gemini、Groq、OpenRouter、mirasim、自訂），選非「自訂」時 Base URL 唯讀自動帶出，不需手打

**情境 B2：只填 key 就能用**
- 假設 選了 Gemini
- 當 只貼 API key 並按「從供應商拉取」
- 那麼 模型欄位變成可選清單；儲存成功顯示「已儲存」綠色 1.5 秒；key 填錯則紅字且不寫入

**情境 B3：平台多組 failover**
- 假設 平台設了兩組（Gemini 在前、OpenAI 在後）
- 當 第一組失敗
- 那麼 自動改用第二組回覆，客人不會看到「目前忙碌」

**情境 B4：登入與開通**
- 假設 一個尚未開通的 LINE 帳號開 LIFF
- 當 登入被擋
- 那麼 畫面顯示「帳號未開通」與該帳號的 userId；管理員在中台貼上 userId 開通後，重新開 LIFF 可進後台

**情境 B5：不加好友開 LIFF**
- 假設 LINE 帳號尚未加官方帳號為好友
- 當 開 LIFF 後台
- 那麼 結論寫入 proposal 問題 4（能否登入、是否仍出現加入好友提示）

**情境 B6：手機不破版**
- 假設 Android 實機（Redmi Note 8T，adb 序號 14b4c2f8）與桌面 1440／1024／768／390 寬
- 當 逐頁開知識庫、對話、用量、模型、LINE 設定、中台各頁
- 那麼 沒有橫向溢出、文字沒被切掉、按鈕點得到

## C. 待做

- [x] C1 `[Haiku]` 前端（Cloudflare Pages `agent-aiver`）部署新版，線上 console／admin／app.js 都含 `PROVIDERS`。驗收：B1；證據：curl 計數＋部署時間＋截圖路徑（證據：Pages 部署 commit b6784fb；PM 實測 app.aiver.me/console、/admin 皆 200 且含 PROVIDERS 與 select；模型頁截圖因 LIFF 登入閘門未取得，改由 C6 處理）
- [x] C2 `[PM]` 看過新版模型頁長相，老魚說「看起來怪」的點逐項記入 `docs/sr-drafts/acceptance-backlog.md`，能改的派 Haiku 改。驗收：B1、B2
- [x] C3 `[Haiku]` `format.js` 單一來源（問題 5）：確認 build 由 `src/lib/format.js` 產生 `web/fmt.js`，`web/app.js` 無本地複本，補一題比對測試。證據：測試輸出、`grep fmtMoney web/app.js` 無函式定義 **證據：commit 2932700，test/fmt-sync.test.js，PM 重跑 117 pass / 0 fail；web/app.js 僅 re-export 自 ./fmt.js**
- [x] C4（部分完成：步驟文件已寫 `docs/sr-drafts/onboarding-steps.md`，commit bc07a89；userId 沒取得，因為 Android 測試手機的 LINE 帳號已經是登入狀態、直接進後台，與問題 3 前提不符。待老魚確認該帳號是誰）`[Haiku]` 測試手機取得 userId（問題 3）：用 adb 手機開 LIFF，在登入閘門畫面讀出 userId（只看畫面、不輸入任何密碼），把「如何開通」的步驟寫成 `docs/sr-drafts/onboarding-steps.md`。**實際把該帳號設為管理員屬授予權限，不在無人值守範圍，留給老魚在 C9 決定**。驗收：B4 前半；證據：閘門截圖路徑
- [ ] C5（部分完成：老魚確認手機帳號＝自己的店家管理員帳號；2026-11-01 已刪官方帳號好友後實測，授權後直接進店家後台、不要求加好友，證據 commit bc02b07。「陌生人被閘門擋住」仍未測，需資料庫未綁定的帳號，留 C9）`[Haiku]` 不加好友開 LIFF 的實測（問題 4）：驗收 B5，結論寫回 proposal 問題 4
- [x] C6（部分）`[Haiku]` 關 3 走查。證據：scripts/width-scan.mjs（commit 7cd7cc1、b01b933），PM 重跑 117 pass，/tmp/walk/width-scan.json 40 筆 0 溢出（桌面 390/768/1024/1440 × 店家 5 頁＋中台 4 頁＋首頁）；Android 實機只走到知識庫、對話、用量、設定四頁，模型頁與 LINE 設定頁因 ☰ 選單打不開未看到，轉 C11；未測管理員導向中台：B6 在 Android 實機＋桌面四個寬度逐頁跑，產出截圖與問題清單。寬度掃描做成可重跑的腳本放進 repo
- [x] C10 `[Haiku]` 修模型頁（依 acceptance-backlog 編號 2～5）：①店家後台手機單選列排版 ②供應商預設選第一個內建供應商（不預設「自訂」），選了只剩 API key＋模型 ③模型名稱在拉取後變成可見下拉 ④中台側欄全高。驗收：B1、B2、B6；證據：commit fbfb9e2；PM 重跑 119 pass／0 fail、build 通過；/tmp/walk/after-*.png 四張（單選同列、模型下拉、側欄全高）；width-scan 40 筆全通過；Pages 已部署 38e1a4e0，線上 curl 確認。遺留：390 寬模型下拉偏窄、長名稱截斷（小問題，記入 backlog）
- [x] C11（查證完成，根因＝inline onclick 呼叫模組內函式，PM 已 grep 核對 admin.html:26/63、console.html:32/57；模型頁與 LINE 設定頁手機走查轉 C13）`[Haiku]` Android 實機 ☰ 選單打不開（C6 發現）：用 `adb shell uiautomator dump` 查 ☰ 實際座標與事件，判斷是頁面 bug 還是點擊座標問題，修好後補走模型頁與 LINE 設定頁。排在 C10 之後（同動 web/admin.html）
- [x] C12 `[Haiku]` 修 ☰ 選單／遮罩／返回中台改 addEventListener＋補防漂移測試。驗收：B6；證據：commit d58af25；PM 重跑 120 pass／0 fail；/tmp/walk/c12-drawer-open-390.png（admin）、c12-console-drawer-open-390.png；width-scan 40 筆 0 溢出；Pages 已部署 1a79a878，線上 admin／console inline onclick=0
- [x] C13（實機走查完成：☰ 開關正常；單選仍是舊排版＝實機吃到快取的舊 CSS，轉 C14；「LINE 連線異常」＝該店家 LINE 金鑰尚為空，為真實狀態；證據 commit ed19d43、/tmp/walk/c13-*.png）`[Haiku]` C12 部署後，Android 實機補走模型頁與 LINE 設定頁（只讀）
- [x] C14 `[Haiku]` 靜態資源加內容雜湊版本號（app.css 線上快取 4 小時，WebView 吃舊版）。驗收：B6；證據：commit 04af5a4；PM 重跑 123 pass／0 fail、build 通過；/tmp/walk/c14-admin-model-390.png；Pages 已部署，線上 css／js 帶 ?v=；實機重看模型頁待做
- [x] C7 `[PM]` 逐項核對 C1～C6 證據，重跑 `node --test test/`、`npm run build`，主資料夾勾選（證據：123 pass／0 fail、build 通過；C10–C15 另有逐項核對；C4 部分完成留 C9）
- [x] C8 `[PM]` `spectra analyze`、`spectra validate` 全 Clean，更新 `flow-status.md`（證據：兩個 change analyze 無問題、validate valid；mvp flow-status 2467007）
- [ ] C9 `[等老魚]` 中午關 4 驗收，並回答兩件事：Android 測試手機的 LINE 帳號是誰（為何已能進後台，C4）、要不要提供另一個未登入帳號給 C5：只看一次整合版（見下方清單），意見記進 `acceptance-backlog.md`

## D. 中午給老魚的驗收清單（PM 備妥，不放未開工項）

1. 開 `app.aiver.me/console.html` →「模型」頁：看到供應商下拉，選 Gemini 只貼 key 即可（B1、B2）
2. 手機 LIFF 開店家後台：知識庫、對話、用量、模型、LINE 設定五頁不破版（B6）
3. 在 LINE 對機器人傳一句問題：收到 AI 回覆而非「目前忙碌」（A10）
4. 用你的 LINE 開中台：管理員自動進中台（A3）

## E. 邊界（無人值守時不跨越）

- 不新增或修改線上 secret；只用既有的。OpenAI 額度不足是已知限制，不處理。
- 不碰 LINE 後台設定、不送真實群發、不用真實客戶資料。
- 手機操作不輸入任何密碼；進不去就記錄原因，不繞過登入。
- 測試殘留 `Utest0000000000000000000000000001` 對話不清，留給老魚決定。
- 遇到需要老魚的決定（產品取捨、授權）就停在 C9 清單，不自行決定。
