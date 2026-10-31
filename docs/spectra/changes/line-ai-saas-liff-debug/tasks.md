# tasks — line-ai-saas-liff-debug

> 問題編號對應 proposal.md。勾選只由 PM 在主資料夾打，附證據。

## 已完成（回填證據）

- [x] 1 LIFF endpoint 改 `https://app.aiver.me/admin`（proposal 問題 1）
- [x] 2 gate 依原因顯示訊息（問題 2，commit 4c7cc74）
- [x] 7 管理員自動導向中台（問題 7，commit 153429c）
- [x] 8 LINE idToken 驗證改 POST（問題 8，commit 28fc859）
- [x] 9 console.html 引號修復＋build 語法檢查（問題 9，commit b073ae8）
- [x] 10 首頁統一登入入口（問題 10，commit b073ae8）
- [x] 11 中台補齊店家／模型／用量三頁＋開通管理員（問題 11，commit 3f0ab54）
- [x] 12 店家後台 LINE 設定頁，第一版唯讀（問題 12，commit 0538dd9）
- [x] 13 模型供應商選單＋平台多組 failover（問題 13，commit 6031f2c）

## 待做

- [ ] 14 線上模型呼叫失敗：查出根因並修復（證據：供應商 curl 狀態碼＋線上 log）
- [ ] 15 測試回到全綠（`node --test test/` 0 fail，附 `ℹ tests/pass/fail` 原文）
- [ ] 16 移除診斷 log 中的 API key 末碼與長度，再 commit
- [ ] 17 `format.js` 單一來源（問題 5）：確認 build 產生的前端複本與 `src/lib/format.js` 一致，補一題比對測試
- [ ] 18 加好友與 LIFF 關係（問題 4）：實測「不加好友開 LIFF 能否登入」，結論寫進本資料夾 proposal.md
- [ ] 19 測試手機帳號開通（問題 3）：用中台「開通管理員」操作一次，步驟寫進文件
- [ ] 20 關 3 走查補完（問題 6）：知識庫、對話、用量、模型、中台各跑一輪，附截圖路徑
