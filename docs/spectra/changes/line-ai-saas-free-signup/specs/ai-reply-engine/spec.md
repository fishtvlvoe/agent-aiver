# ai-reply-engine Specification

## Purpose

免費版回覆引擎只使用店家自己的 Gemini 金鑰，不退回平台金鑰。

## ADDED Requirements

### Requirement: 免費模型白名單

貼 Gemini 金鑰後，模型下拉 SHALL 只列設定檔白名單內的模型：`gemini-3.8-flash`、`gemini-3.6-flash`、`gemini-3.5-flash-lite`、`gemini-3.1-flash-lite`。其他模型 SHALL 收在「進階顯示全部模型（可能收費）」。

#### Scenario: 預設只列白名單

- **WHEN** 供應商 /models 回傳白名單與非白名單模型
- **THEN** 預設下拉只含白名單模型，其餘於進階展開後出現並標示可能收費

##### Example:
- /models 回 `gemini-3.5-flash-lite`、`gemini-3.1-pro-preview` → 預設只見前者；進階展開後兩者皆見

### Requirement: 不退回平台金鑰

店家未綁定 Gemini 金鑰時，系統 SHALL NOT 使用平台金鑰回覆，且後台 SHALL 顯示「請先貼上 Gemini 金鑰，機器人才會回覆」。

#### Scenario: 無金鑰不回覆

- **WHEN** 客人傳訊給未綁 Gemini 金鑰的店
- **THEN** 系統不呼叫任何模型、不回覆客人

##### Example:
- 店 A 無金鑰、客人傳「營業時間？」→ 無模型呼叫，無回覆；後台顯示提示
