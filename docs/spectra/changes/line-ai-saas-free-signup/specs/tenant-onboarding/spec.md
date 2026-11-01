# tenant-onboarding Specification

## Purpose

免費版店家自助註冊與一頁式綁定：新用戶用 LINE 登入後自己建店，在同一頁完成 LINE 金鑰、Webhook、Gemini 金鑰設定。

## ADDED Requirements

### Requirement: 店家自助建立自己的店

系統 SHALL 允許尚未擔任任何店管理員的 LINE 登入用戶，輸入店名建立一間店，系統產生唯一店家代號並讓該用戶成為該店管理員。

#### Scenario: 新用戶建店

- **WHEN** 一個不是任何店管理員的 LINE 用戶送出店名
- **THEN** 系統建立 tenants 記錄，產生唯一 slug，狀態為未連線，並把該用戶設為管理員

##### Example:
- 店名「小美花店」、用戶 U1 無任何店 → 回傳 `{slug: "<系統產生>", status: "unbound"}`，U1 成為該店管理員

#### Scenario: 同一 LINE 帳號重複建店

- **WHEN** 已是某店管理員的用戶再次送出建店
- **THEN** 系統不建立新店，回明確錯誤

##### Example:
- U1 已有「小美花店」，再送「小美二店」→ 回 `{error: "already_has_store"}`，tenants 筆數不變

### Requirement: 一頁式開始使用

後台 SHALL 以單一頁面呈現步驟：申請 LINE 官方帳號、貼 Channel ID／secret／token、複製專屬 Webhook（`/webhook/<店家代號>`）或一鍵設定、貼 Gemini 金鑰、狀態檢查。Webhook 網址 SHALL 完整顯示且可複製。

#### Scenario: 全部完成顯示綠燈

- **WHEN** LINE 金鑰已驗證、Webhook 已設、Gemini 金鑰可用
- **THEN** 狀態檢查三項皆為綠燈

##### Example:
- 三項皆通過 → 狀態檢查顯示「LINE 已連線」「Webhook 已設」「模型金鑰可用」各一個綠燈
- 未貼 Gemini 金鑰 → 「模型金鑰可用」為未完成，其餘依實際狀態

### Requirement: 金鑰步驟的說明文字

Gemini 金鑰步驟 SHALL 顯示：免費額度由 Google 決定請到 AI Studio 查看；使用 Google 免費金鑰時 Google 可能把對話內容用於改進產品；於「進階顯示全部模型（可能收費）」下方顯示綁卡保守說明。

#### Scenario: 顯示說明

- **WHEN** 店家進入貼 Gemini 金鑰步驟
- **THEN** 頁面顯示上述三段說明

##### Example:
- 進入金鑰步驟 → 見「免費額度由 Google 決定，請到 AI Studio 查看」「Google 可能會把對話內容用於改進它的產品」「若 Google 要求綁定信用卡才能申請金鑰，請先確認該金鑰仍是免費層（AI Studio 會顯示）；請勿自行開啟付費額度，以免計費。」
