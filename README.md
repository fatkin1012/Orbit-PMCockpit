# PM Cockpit — Project Orbit plugin

本地優先嘅 project management cockpit，為 EWM 升級項目而設。

- **Flow Readiness Board** — Flow × Stage 矩陣，自動 RAG
- **Gates / Milestones** — 倒數、exit criteria checklist、gate status
- **RAID Log** — Risk / Assumption / Issue / Dependency，impact × probability，Top 5 risks
- **Weekly Report** — 英文 Markdown 週報（Mon–Sun），複製／列印／下載

資料只存喺 Project Orbit Host 嘅 IndexedDB（`ctx.storage`，key `state`）。

---

## Build

```bash
npm install
npm test
npm run build
```

產出：

```
dist/plugin.js          單檔 ESM
dist/orbit.plugin.json  manifest
```

Dev preview：

```bash
npm run dev
```

## 喺 Project Orbit 安裝

Host 版本需要 **v0.4.0+**。

1. 將 `dist/` 推上 GitHub（repo: `fatkin1012/Orbit-PMCockpit`）
2. 喺 Orbit Host 貼 URL：

```
https://raw.githubusercontent.com/fatkin1012/Orbit-PMCockpit/main/dist/plugin.js
```

3. 確認 manifest 權限（storage）→ 安裝

或者用 jsDelivr：

```
https://cdn.jsdelivr.net/gh/fatkin1012/Orbit-PMCockpit@main/dist/plugin.js
```

## v1.1 UI 更新

- **首次使用引導**：第一次開啟有 5 步 guide（可隨時喺「⋯」→ 使用指南重看）
- **每個 tab 一句說明** + **RAG legend**（🟢 按計劃 / 🟡 需注意 / 🔴 有風險）
- **簡化介面**：
  - ✎ / ✕ 平時收埋，hover（或 focus）才顯示
  - 匯出／匯入 JSON 同使用指南收埋入 header「⋯」menu
  - Gate 過期 threshold 收埋入 Gates tab「⋯」
  - Project 名平時係標題，click 才改名

## 首次啟動

會自動預載：

- 8 flows × 5 stages
- Outbound：Design / Config / SIT / UAT = Done，Sign-off = Not started
- Inbound、Refund / Return：Design = On track
- 5 gates（2026-12-31 / 2027-01-10 / 2027-01-31 / 2027-02-02 / 2027-02-15）連預設 exit criteria checklist
- RAID / Decisions 空白

## 測試

```bash
npm test
```

涵蓋：RAG 規則、週報生成、storage normalize、seed。

## 文件

- [docs/SPEC.md](docs/SPEC.md)
- [docs/TICKETS.md](docs/TICKETS.md)
