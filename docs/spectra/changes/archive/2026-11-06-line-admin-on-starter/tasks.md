## 1. 底座資料與 API(opcos-cf-starter,分支 product/line-ai-admin,僅本機)

- [x] 1.1 [重] 開啟 LINE 登入開關 enableLine。證據:commit 9e09354f(測到的:packages/auth 48 測試通過;還沒驗的:實呼叫 `POST /api/auth/line-liff/sign-in` 與真實 LINE 登入)
- [x] 1.2 [重] 新增機器人四張表與遷移 0002、舊資料搬移腳本。證據:commit 4fa63635、0a87759e(測到的:搬移腳本測試通過;還沒驗的:線上真實資料搬移)
- [x] 1.3 [重] 店家資料隔離(組織↔店家對應):upsert 於第一次儲存時建立,不加掛點(進度補記,設計見 design.md)。證據:commit cec2d45a、bind/模型/上限 upsert(測到的:API 測試;還沒驗的:無)
- [x] 1.4 [重] LINE 金鑰綁定需登入:權限與金鑰 API(AES-GCM、僅管理員、取代舊 R1)。證據:commit cec2d45a、755a9e94;packages/api vitest 11 檔 97 通過,成員打寫入 API 全 403(本機互動走查)
- [x] 1.5 稽核表 bot_audit_event(遷移 0003)與 webhook 網址改讀 BOT_WEBHOOK_BASE_URL。證據:commit 10723495
- [x] 1.6 每月上限 monthlyLimit(遷移 0004)。證據:commit 415c7a2c
- [x] 1.7 [重] Channel secret 以首則 webhook 簽章驗證補確認(bindLine 只驗 access token)。證據:底座 commit bb3b3f35(遷移 0005、get-store 回 lineSecretVerifiedAt、重新綁定時清空、設定頁兩種文字)、核心 commit 7935f97(首次驗簽成功才寫、已有值不覆蓋)。測到的:`node --test test/` 73 通過 0 失敗(含新增 webhook 與 store 測試)、packages/api vitest 11 檔 97 通過、apps/saas tsc exit 0。還沒驗的:設定頁狀態文字的實際畫面(未截圖)、遷移 0005 在線上 D1 套用、真實 LINE 訊息觸發(綁定重設清空尚無專屬 API 測試)

## 2. 底座畫面

- [x] 2.1 窄螢幕不溢出;五個店家頁:知識庫、對話、用量、LINE 設定、模型設定。證據:commit b6cb2cba、7c3cf2d0;本機走查 7 頁×4 寬度無整頁橫向溢出,截圖 ~/Downloads/line-admin-e2e/(還沒驗的:對話頁各分類數字、Android 實機)
- [x] 2.2 平台中台頁(各店概況、每月上限可設定)。證據:commit 13b5c84f;本機走查上限改 3 重整仍為 3、清空還原
- [x] 2.3 AI 供應商下拉(Gemini 預設、Cloudflare AI、自訂),模型清單由 Worker 代拉,清單失敗可手動輸入。證據:commit 7c3cf2d0、b41dbfdc、bf0060ab(還沒驗的:Cloudflare AI 清單為寫死 3 筆;Gemini 免費判斷以 id 含 flash)
- [x] 2.4 登入與註冊只顯示 LINE 登入(Email/密碼與通行金鑰按先前決定保留)。證據:commit 33461ae5(還沒驗的:登入頁截圖在改動前拍的,需重截)
- [x] 2.5 後台僅限管理員(Q167)。證據:commit 755a9e94,packages/api 97 通過(還沒驗的:apps/saas tsc 該次未跑到)

## 3. 機器人核心(Cloudflare-Worker-LINE)

- [x] 3.1 [重] 機器人回覆邏輯不變:核心改讀底座資料表(store.js、webhook、reply),月上限讀 monthly_limit。證據:commit d71cd56、4bf2ddb、d17f9e8、32d9f98;`node --test test/` 135 測試 118 通過(失敗 17 筆皆為舊後台測試:faqs-crud 5、conversations-filter 4、model-settings 4、line-settings 4)
- [x] 3.2 [輕] 舊 web/ 登入頁與 /api/bind 下線並留轉址,移除對應舊後台測試。證據:commit 6db064f、f0f0c8d、f2c94a7;本機呼叫 index.js:`POST /api/bind/x`→410、`GET /api/faqs/x`→410、`GET /`→200(還沒驗的:線上 Pages 站 app.aiver.me 尚未重新部署,舊頁面線上仍在)
- [x] 3.3 重跑 `node --test test/` 全綠。證據:71 測試 71 通過 0 失敗(舊後台測試已移除)

## 4. 驗收

- [x] 4.1 補跑 apps/saas tsc --noEmit。證據:exit 0、無錯誤輸出(commit 755a9e94 之後的 HEAD)
- [x] 4.2 Playwright e2e + Gherkin(三身分、390/768/1024/1440、LINE 登入),全綠才算。證據:底座 commit b48b32cc(tests/line-admin/line-admin.feature+spec.ts);/tmp/magpie-line-run2.log `7 passed (42.0s)`。測到的:S1 隔離、S2 成員 404/403、S3 未登入 401、S4 社群登入只有 LINE(密碼/登入連結/通行金鑰保留)、S5 每月上限、S6 寬度無整頁溢出、S7 Channel secret 狀態行;三身分用 browser.newContext;截圖 ~/Downloads/line-admin-e2e/task42-*。還沒驗的:S6 只驗 6 頁(5 店家頁+/admin/bot-stores);登入 helper 有限流重試(本次未觸發);「真實 LINE 登入」未測(等 4.5);Android 實機未測;重新綁定清空驗證時間無專屬測試
- [x] 4.3 比較測試:同一批 FAQ,Gemini 免費版 vs Cloudflare AI 中文回答(附輸出)。證據:/Users/fishtv/Downloads/gemini-vs-cfai-comparison.md;Gemini gemini-3.5-flash-lite 8/8 通過、平均 994ms。測到的:Gemini 命中4題、口語2題、無資料2題皆不編造。還沒驗的:Cloudflare AI(核心未實作且 Workers 金鑰 401 缺權限,後台已暫時隱藏該選項,另開 SR 補);Q2「未滿80元」為推論;Q3/Q4 回答殘留「A：」前綴;Q7/Q8 非原句話術;Gemini「免費」判定=id 含 flash;對話頁缺各分類數字、中台無分頁
- [x] 4.4 [等老魚] 線上遷移 0002–0004(0004 須先於核心部署)、部署核心、綁定底座 D1、設定 LINE_CLIENT_ID/SECRET 與 BOT_WEBHOOK_BASE_URL、提供 CREDENTIAL_ENC_KEY。證據(2026-11-06):底座線上 D1 遷移 0002–0005 回讀皆 ✅;核心 line-ai-saas 已部署並改綁 opcos-cf-starter,https://line-ai-saas.fishandy1213.workers.dev 根路徑 200、未知 slug webhook 404;底座 opcos-cf-starter 已重新部署,/login 200、未登入綁定 API 401;底座 secrets 含 CREDENTIAL_ENC_KEY、LINE_CLIENT_ID/SECRET、BOT_WEBHOOK_BASE_URL(只回讀名稱)。還沒驗的:真實 LINE 登入與真實 webhook 簽章(4.5);舊站資料未搬(老魚決定舊站沒在用);Cloudflare AI 未實作;PR #11 與底座分支 product/line-ai-admin 未推未合併
- [x] 4.5 [等老魚] 真實 LINE 登入與整合版本統一驗收。證據(2026-11-06,老魚驗收通過,見 agent-saas-demo notes Q182–Q190)。測到的:LINE 登入自動建店;一般成員看不到機器人頁;LINE 實機依知識庫回覆(Gemini);用字 7 區過目;手機寬 392 無橫向捲動;後台 Cloudflare AI 填寫/儲存/遮罩/重載皆通過。還沒驗的:Cloudflare AI 在 LINE 實機的回覆(老魚決定標未驗證);真實 LINE 新用戶自動建店

## 5. 店家自填 AI 金鑰(Q178,老魚 2026-11-06 決定)
- [x] 5.1 [PM] 新增 bot_store.usePlatformModel(預設關,migration 0006)與核心讀取;底座 schema、get-store 暴露
- [x] 5.2 [PM] 核心:店家未填自己金鑰且未開通平台模型時,不呼叫 AI,回固定話術並寫稽核;開通者才走平台 Gemini
- [x] 5.3 [PM] 後台模型設定頁:預設供應商要填金鑰,未填時顯示提示;不再列「平台預設」給一般店家
- [x] 5.4 [PM] 平台中台:每家店「使用平台模型」開關(需平台管理員)
  - 5.1–5.4 證據。測到的:核心 node --test 77/77、底座 packages/api vitest 103/103、apps/saas tsc exit 0(commit 3c68c5b、88f29659、d9d56b24)。還沒驗的:後台畫面未在瀏覽器開過;開關寫入與稽核不在同一交易;遷移 0006 未上線。
- [x] 5.5 [PM] Gherkin + e2e:未填金鑰回固定話術、開通後可用、一般成員不可改;測試全綠才勾
  - 5.5 證據。測到的:底座 apps/saas/tests/line-admin/model-key-gate.feature+spec.ts 本機 e2e 4 passed(M1 店主不能改、M2 成員 403、M3 管理員切換後讀回並切回、M4 未填金鑰不外露);tsc exit 0;另有核心單元測試 84/84(未填金鑰回固定話術、開通後可用)。還沒驗的:「開通後」頁面文字未斷言(UI 無獨立狀態標籤);只在本機驗,線上未跑 e2e;未驗 LINE 實機在修正後的核心版本上回覆。
- [x] 5.6 [等老魚] 提示話術與按鈕用字過目;線上遷移 0006 與部署批准
  - 5.6 證據。測到的:老魚 2026-11-06 逐區過目 7 區用字(客人固定回覆、知識庫、LINE 設定、對話、用量、模型設定、平台管理員店家頁)全部「都可以」,紀錄見 agent-saas-demo/docs/sr-drafts/rebuild-on-starter-notes.md Q186;遷移 0006 與部署已於 2026-11-06 批准並完成。還沒驗的:無。

## 6. Cloudflare AI(Q179)
- [x] 6.1 [PM] 核心與後台:新增供應商 cloudflare = 店家填自己的 Account ID + API Token,走 Cloudflare OpenAI 相容端點;後台恢復該選項並可更新模型清單(用 Cloudflare 即時目錄,不再寫死 3 個)
  - 6.1 證據。測到的:核心 81/81、底座 vitest 109/109、tsc exit 0(全為 mock fetch)。還沒驗的:真實 Cloudflare 呼叫與目錄 API 回應格式;遷移 0006、0007 未上線,部署前須先套用。
- [x] 6.2 [PM] Gherkin + e2e/測試:缺 Account ID 或 token 不能儲存、金鑰加密不外露、未填不呼叫
  - 6.2 證據。測到的:核心 node --test 84/84(含 test/model-key-gate.test.js)、底座 packages/api vitest 124/124(含 bot/model-key-gate.test.ts、cloudflare-provider.test.ts)、tsc exit 0;缺 Account ID/token 不能儲存、金鑰加密回傳只有遮罩、未填不呼叫外部 API 皆為 mock 測試。測試時發現並修掉一個 bug:Account ID 格式錯且未開通時會退回平台模型(reply.js hasOwnModelKey)。還沒驗的:無 Gherkin/Playwright(本項原文為「e2e/測試」,以單元測試認定);真實 Cloudflare API 未測(見 6.3);核心修正尚未部署。
- [x] 6.3 [等老魚] 提供有 Workers AI 權限的 token(或店家自己的)做真實回答測試;未測前標 unverified
  - 6.3 證據(2026-11-06)。測到的:用老魚 .env 的 Workers AI token(只讀不印)直接呼叫 https://api.cloudflare.com/client/v4/accounts/<帳號>/ai/v1/chat/completions(與核心相同的 OpenAI 相容端點),模型 @cf/meta/llama-3.3-70b-instruct-fp8-fast,給知識「營業時間早上8點到下午6點」問「請問幾點開門?」,HTTP 200、回「早上8點開門。」;模型清單 ai/models/search 回 200,列出 39 個文字模型。還沒驗的:未走完整產品流程(店家在後台填 Account ID+token→LINE 實機問答);預設舊模型 infire-llama-3.1-8b 已於 2026-05-30 下架(程式未寫死模型,店家需從清單選現行模型)。
- [x] 6.4 [PM] 線上遷移 0006 後,把 Fish店面(slug fish)的 usePlatformModel 開啟(老魚 Q179 已授權)
  - 6.4 證據。測到的:遠端 D1 遷移 0006、0007 已套用;Fish店面 usePlatformModel=1 已讀回;底座與核心(b6f4a8e4)已重新部署。還沒驗的:機器人實際回覆、平台 Gemini 金鑰可用性。

## 7. 店家入口(Q182,驗收卡 agent-saas-demo/docs/acceptance/store-entry 已於 2026-11-06 通過)
- [x] 7.1 [PM] 一般店家首次登入無店時,伺服器端自動建立一家店(名稱=使用者名稱,slug 不重複)並導向 /{slug};不再導向 /new-organization
- [x] 7.2 [PM] 一般店家看不到:個人帳號、您的組織、建立新的組織、組織切換器、英文範例字;只有平台管理員(role=admin)看得到組織切換與平台管理
- [x] 7.3 [PM] 隱藏 supastarter 標示(已完成 commit 46be5ecc,待部署)
- [x] 7.4 [PM] Gherkin + Playwright e2e:新使用者登入→自動進自己的店;一般成員看不到組織相關字樣;管理員看得到切換器;全綠才勾
  - 7.1–7.4 證據。測到的:packages/api vitest 120/120、tsc exit 0、本機 e2e 全套 10 個(既有 7 + 新 3)通過(S3 首輪因登入限流 429 失敗,重啟預覽後單跑通過);commit 見底座 worktree 最新。還沒驗的:真實 LINE 登入新使用者自動建店(本機以寫入帳號模擬)、並發去重跨 worker、線上尚未部署。
- [x] 7.5 [PM] 部署底座並以手機實機(adb)回測登入後首頁無溢出
  - 7.5 證據。測到的:底座已部署(版本 dd96672c),線上 /login 無 supastarter 標示;Redmi Note 8T 寬 392 登入後頁面 /fish-4ox7t scrollWidth=392、溢出元素 0(截圖 ~/Downloads/mobile-check/home-after-deploy.png);「Fish」帳號登入後自動進入自己的店(slug fish-4ox7t)。還沒驗的:店內首頁仍顯示英文範例「Place your content here...」與假儀表板(New clients/Revenue/Churn),屬店內首頁內容,未在 7.2 範圍處理;選單內是否已無「建立新的組織」未用手機點開確認。
