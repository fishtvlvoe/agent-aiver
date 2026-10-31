# 新店家管理員如何開通

> 對應 `line-ai-saas-liff-debug` 問題 3、B4。這裡只寫步驟，不代表已開通任何帳號。

## 步驟

1. **對方開 LIFF，取得 userId**
   - 對方用自己的 LINE 開 `https://liff.line.me/2011708268-mYfaLqBv`（店家後台）。
   - 帳號還沒開通時，登入會被擋，畫面會顯示「帳號未開通」與該帳號的 userId（以 `U` 開頭，共 33 碼）。
   - 請對方把這串 userId 傳給平台管理員。

2. **平台管理員在中台開通**
   - 開 `https://app.aiver.me/console.html`，切到「店家」分頁。
   - 找到該店家那一列，按「開通管理員」。
   - 在 dialog 的「管理員 LINE userId」欄位貼上 userId，按「開通」。
   - 後端會把該 userId 寫入該店家的 `tenants.admin_line_user_id`（對應 `src/api/console.js` 的 `PATCH /api/console/tenants/:slug/admin`）。

3. **對方重新開 LIFF**
   - 對方再開一次店家後台 LIFF 網址，用 LINE 登入。
   - 登入後會依身分進入該店家的後台，不再被擋。

## 注意

- 開通的是「店家管理員」，只能看到自己那家店的資料。平台管理員要另外加進 `platform_admins`，不走這個流程。
- 同一個 LINE 帳號只能指派給一家店（`admin_line_user_id` 是單一欄位，改派會覆蓋舊值）。
