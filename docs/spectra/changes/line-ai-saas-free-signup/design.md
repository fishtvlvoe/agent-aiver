## Context

免費版延伸 line-ai-saas-mvp。方向與決定來源：`docs/sr-drafts/acceptance-backlog.md`（2026-11-01）、驗收卡 `~/Downloads/free-signup-acceptance-card.html`。視覺沿用 MVP 設計（olive 色票、Lucide 風 SVG、按鈕 44px、斷點 1024／768）。

## Goals / Non-Goals

**Goals:**
- 新用戶 LINE 登入後自助建店，一頁完成綁定
- 免費版只用店家自己的 Gemini 金鑰
- 390／1440 寬皆不破版

**Non-Goals:**
- 付費方案、多帳號、額度、金流（見 `docs/sr-drafts/paid-plan-parked.md`）
- 圖片與卡片訊息（見 `docs/line-message-types.md`）

## Decisions

- 建店走新 API，限制每個 LINE 帳號一間店（tenants.admin_line_user_id 查重）。
- 白名單放設定檔自行維護：Google `/models` 不標免費與否。
- 移除 `src/providers/official.js` 與 `src/reply.js` 的平台退回邏輯。
- 不設則數上限；額度由 Google 決定，後台只提示去 AI Studio 查看。
- 綁卡說明用保守版（老魚 2026-11-01 決定）：Google 官方未證實需綁卡；老魚實測不綁卡失敗、綁卡後未扣款（未設額度），但綁帳單後金鑰可能轉為付費層，故不寫「不會扣款」。

## Risks / Trade-offs

- 開放註冊可能被濫用：一帳號一店，中台可停用。
- 免費層 Google 可能使用對話內容：以提醒文字告知。
