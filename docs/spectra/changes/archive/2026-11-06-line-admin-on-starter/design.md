## Context

底座為 supastarter on Cloudflare(Drizzle sqlite + oRPC + better-auth)。機器人核心是獨立 Worker `line-ai-saas`,綁 D1 `DB`。決策紀錄見 `C-客戶專案/bni/agent-saas-demo/docs/sr-drafts/rebuild-on-starter-notes.md`(Q135–Q167)與 `docs/sr-drafts/admin-on-starter-sr.md`。

## Goals / Non-Goals

**Goals:** 一店一組織(組織 slug = tenant_slug);機器人資料以組織 id 關聯;LINE 金鑰以 AES-GCM 加密;店家只見自己的組織;一般成員無權限。

**Non-Goals:** 一店多 LINE 帳號、金流、線上部署與遷移(需批准)、多語系(只做 zh-TW)。

## Decisions

- 資料搬進底座 D1,新表 `bot_store`(PK organizationId)、`bot_faq`、`bot_conversation`、`bot_usage_counter`、`bot_audit_event`。放棄「兩邊各一份 D1」,因為會造成雙寫與不一致。
- 核心留在 `line-ai-saas` Worker,只換資料來源(走法 A)。放棄「核心併進底座 Worker」,因為會動 webhook 核心邏輯。
- webhook 網址 = `BOT_WEBHOOK_BASE_URL/webhook/:slug`,未設時回 500(刻意,不回 undefined)。
- 讀取與寫入 API 一律需 `organization.manage`(Q167),放棄「成員可讀」以免客人對話外露。
- 組織建立時不加掛點:`bindLine`、模型設定、月上限三個寫入皆 upsert,第一次儲存即建店家設定,避免改底座登入核心。
- 每月上限 `bot_store.monthlyLimit`,空值用平台預設 5000。

## Risks / Trade-offs

- `bindLine` 只驗 access token,不驗 Channel secret → 以首則 webhook 簽章驗證補確認。
- 遷移 0004 必須先於核心部署,否則 `getTenantBySlug` 會壞。
- 底座本機預覽須用 `opennextjs-cloudflare preview` + 本機 D1,`next dev` 不行。
