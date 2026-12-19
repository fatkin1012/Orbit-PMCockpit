# PM Cockpit — Spec

> Project Orbit 插件（id: `pm-cockpit`）
> 對象：EWM 升級項目（MARC → SAP EWM），outbound UAT 已完成，inbound + refund 仍在設計，目標 2027-02-15 go-live。
> 來源：2026-12-19 Phase 0 訪談（兩輪，Boss 確認「全部跟建議」）

---

## Problem Statement

項目經理（Boss）需要喺一個地方掌握 EWM 升級項目嘅 readiness：

- 邊個 flow 去到邊個階段、邊個負責、幾時完成
- 距離下一個 gate（design freeze / UAT / go-live）仲有幾日、exit criteria 完成幾多
- 有咩風險／假設／問題／依賴（RAID）需要跟進
- 每星期要交一份 status report 俾管理層

現時資料散落喺 Excel / 電郵 / 腦入面，冇單一真實來源，亦冇自動計 RAG 同週報。

## Solution

一個 Project Orbit 本地插件 **PM Cockpit**，4 個 tab：

1. **Flow Readiness Board** — Flow × Stage 矩陣，每格 status / owner / date / note，自動 RAG
2. **Gates / Milestones** — 5 個 gate 倒數、exit criteria checklist、gate status / RAG
3. **RAID Log** — Risk / Assumption / Issue / Dependency，impact × probability 評分，Top 5 risks
4. **Weekly Report** — 由上面資料即時生成英文 Markdown 週報（Mon–Sun）

所有資料存喺 Host 嘅 IndexedDB（`ctx.storage`，key `state`），可匯出／匯入 JSON。

---

## 資料模型

```ts
ProjectState {
  schemaVersion: 1
  projectName: string
  flows: Flow[]            // { id, name }
  stages: Stage[]          // { id, name }
  cells: Cell[]            // 每個 flow × stage 一格
  gates: Gate[]
  raids: RaidItem[]
  decisions: DecisionItem[]
  ragThresholdDays: number // default 7
  updatedAt: string        // ISO
}

Cell {
  flowId, stageId
  status: 'not_started' | 'on_track' | 'at_risk' | 'blocked' | 'done'
  owner: string            // free text
  date: string             // YYYY-MM-DD（目標日期，可空）
  note: string
  completedAt: string | null
  updatedAt: string
}

Gate {
  id, name, date: string   // YYYY-MM-DD
  status: Status
  items: { id, text, done }[]
  updatedAt: string
}

RaidItem {
  id
  type: 'risk' | 'assumption' | 'issue' | 'dependency'
  title, description
  impact: 1..5
  probability: 1..5
  response, owner
  status: 'open' | 'in_progress' | 'mitigated' | 'closed'
  dueDate: string
  createdAt, updatedAt, closedAt: string | null
}

DecisionItem { id, text, owner, dueDate }
```

---

## 規則

### RAG（flow cell 同 gate 共用）

| 條件 | RAG |
|---|---|
| status = done | 🟢 green |
| status = blocked | 🔴 red |
| status = at_risk | 🟡 amber |
| status = on_track / not_started 且有 date，未過期 | 🟢 green |
| 已過 date 未 done，過期 ≤ threshold（default 7 日） | 🟡 amber |
| 已過 date 未 done，過期 > threshold | 🔴 red |

- `ragThresholdDays` 可喺 Gates tab 調校（1–60）
- **Overall RAG** = 所有 gate 入面最差嗰個；冇 gate 就用 cells 最差。冇手動 override。

### RAID

- `score = impact × probability`（1–25）
- 分級：≤6 Low 🟢 / 7–12 Medium 🟡 / ≥15 High 🔴
- **Top 5 risks** = `type = risk` 且 `status ∈ {open, in_progress}`，按 score 由高至低，最多 5 條

### Weekly Report

- 週界：**Mon–Sun**（ISO week）；輸入任何一日，自動對齊到該週星期一
- `Done this week`：`completedAt` 落喺該週嘅 cells + 該週 `closedAt` 嘅 RAID
- `Next week`：due date 落喺下一週而未 done 嘅 cells + 下一週到期嘅 gates
- `Decisions needed`：手動清單（text / owner / dueDate），喺 Weekly Report tab 編輯
- `Milestone variance`：每個 gate 顯示 planned date、days（relative to week end）、RAG、checklist x/y
- 報告語言：**英文**；UI 語言：**繁體中文**（SAP/EWM 術語保留英文）
- 輸出：Markdown preview、複製、列印、下載 `.md`

### Seed（首次啟動）

- 8 flows：Outbound / Inbound / Refund / Return / Inventory Migration / ERP Interface / RF / Label / Training / Cutover
- 5 stages：Design / Config / SIT / UAT / Sign-off
- 狀態：Outbound 嘅 Design/Config/SIT/UAT = done，Sign-off = not_started；Inbound 同 Refund 嘅 Design = on_track；其餘 not_started
- 5 gates（2026-12-31 / 2027-01-10 / 2027-01-31 / 2027-02-02 / 2027-02-15），各有預設 exit criteria checklist
- RAID 同 Decisions 空白

---

## User Stories

1. As a PM, I want to 一眼睇到每個 flow 喺每個階段嘅狀態同負責人, so that 我知邊度落後
2. As a PM, I want to 自動計 RAG（按 status + 過期日）, so that 我唔使手動對顏色
3. As a PM, I want to 新增／改名／刪除 flow 同 stage, so that 設計改動時個 board 跟得上
4. As a PM, I want to 每格記錄 owner / date / note, so that 跟進有依據
5. As a PM, I want to 睇到每個 gate 倒數同 exit criteria, so that 我知道仲差咩先過到 gate
6. As a PM, I want gate 有自己 status 同 checklist, so that gate readiness 清楚
7. As a PM, I want RAID log 有 impact × probability 評分, so that 我優先處理高風險
8. As a PM, I want Top 5 risks 自動排列, so that 週報可以用
9. As a PM, I want 每週自動生成英文 status report, so that 我準時交報告
10. As a PM, I want 喺報告加 Decisions needed, so that 管理層知要拍板咩
11. As a PM, I want 複製／列印／下載 Markdown, so that 我可以貼去電郵或文件
12. As a PM, I want 匯出／匯入 JSON backup, so that 資料有備份、可搬機

---

## Implementation Decisions

- 單一插件，唔用跨插件 event bus
- Host：Project Orbit v0.4.3；manifest `minHostVersion: 0.4.0`、`styleMode: shadow`、`permissions.storage: true`
- 單檔 ESM `dist/plugin.js` + `dist/orbit.plugin.json`；Vite library mode、JSX classic runtime、external `react` / `react-dom/client` / `@toolbox/sdk`
- CSS 用 `postcss-prefix-selector` 前綴 `#plugin-pm-cockpit`；樣式注入 shadow root
- 儲存：`ctx.storage.save('state', state, '1.0.0')`；restore 先、hydrated 後才 save；first-persist guard
- 防禦性 restore：接受 envelope `payload` / `state`、自動補 cell、clamp 數值

## Testing Decisions

- Vitest（node environment）測純邏輯：
  - `rag.ts`（RAG 規則、threshold、worst/overall）
  - `report.ts`（week 計算、週報內容、Top 5）
  - `storage.ts`（normalize、unwrap、ensureCells）
  - `seed.ts`（40 cells、狀態、gates）
- 唔測 React 元件（v1）；build 成功 + 手動 smoke test

## Out of Scope（P2，日後）

- UAT Defect Tracker
- Cutover Runbook
- Decision Log（獨立 tab）
- 多 project 切換
- print 專用排版（先用瀏覽器列印）
