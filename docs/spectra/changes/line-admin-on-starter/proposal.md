## Why

LINE AI 店家機器人的舊後台(`web/`)自己做登入與權限,且 `POST /api/bind/:slug` 沒有任何登入檢查(知道 slug 與有效 LINE token 就能覆寫該店金鑰)。所有新 SaaS 要共用同一個底座(`fishtvlvoe/opcos-cf-starter`),所以把帳號、登入、店家後台、平台中台換到底座,機器人核心只換資料來源。

## What Changes

- 底座新增機器人五張表、API、五個店家頁與平台中台頁,登入與註冊只顯示 LINE 登入。
- 機器人核心(`line-ai-saas` Worker)改讀底座 D1 的新表,對客人的回覆邏輯不變。
- AI 供應商:Gemini(預設)、Cloudflare AI、自訂 OpenAI 相容。
- 每店每月訊息上限可設定,設定介面在平台中台。
- 店家一般成員看不到任何機器人後台頁與讀取 API,只有管理員可用(Q167)。
- 舊 `web/` 登入頁與 `/api/bind` 下線並留轉址。
- 不在本 change:一店多個 LINE 帳號、金流、線上遷移與部署(需老魚批准)。

## Capabilities

### New Capabilities
- `line-admin`: 店家機器人後台(知識庫、對話、用量、LINE 設定、模型設定)與平台中台,及其權限規則

### Modified Capabilities

## Impact

- 底座 repo `opcos-cf-starter`(分支 `product/line-ai-admin`,僅本機):`packages/database`、`packages/api/modules/bot`、`apps/saas`、`packages/auth`。
- 機器人 repo `Cloudflare-Worker-LINE`:`src/lib/store.js`、`src/webhook.js`、`src/reply.js`、`src/lib/guard.js`、`test/`、`web/`、`src/api/`。
- 線上資源(D1 遷移、Worker 部署、綁定、金鑰)全部尚未動,需老魚批准。
