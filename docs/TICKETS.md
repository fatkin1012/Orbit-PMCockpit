# PM Cockpit — Tickets

> 狀態：全部 `ready-for-agent`；按順序實作。

---

## 01 — 插件骨架 + build + manifest

**What**：新 Vite + React + TS 插件專案，build 出 `dist/plugin.js` + `dist/orbit.plugin.json`，postcss 前綴 `#plugin-pm-cockpit`，SDK 子模組。
**Blocked by**：None
**Acceptance**
- [ ] `npm run build` 產出 `dist/plugin.js`（ESM）同 `dist/orbit.plugin.json`
- [ ] manifest 通過 Host v0.4 manifest 驗證（id `pm-cockpit`、minHostVersion 0.4.0、storage true、shadow）
- [ ] `npm test` 可執行
- [ ] 插件 mount/unmount 清理 root、container、style tag

## 02 — 資料模型 + 儲存 + seed

**What**：types、seed（8 flows × 5 stages、5 gates + checklist、現況 status）、storage normalize（envelope unwrap、補 cell、clamp）、RAG 計算。
**Blocked by**：01
**Acceptance**
- [ ] 首次啟動 seed 出 40 cells、5 gates、RAID 空白
- [ ] normalize 接受 payload/state envelope，拒絕無效資料
- [ ] RAG 規則（done/blocked/at_risk/過期 amber/過期 > threshold red）有測試
- [ ] overall RAG = gates 最差

## 03 — Flow Readiness Board

**What**：Flow × Stage 矩陣；cell 顯示 RAG + status + owner + date；cell editor modal（status/owner/date/note）；flow/stage 加、改名、刪除。
**Blocked by**：02
**Acceptance**
- [ ] 每格自動顯示正確 RAG
- [ ] 編輯 cell 後立即反映，`completedAt` 正確設定／清除
- [ ] 新增 flow/stage 自動補齊 cells
- [ ] 刪除 flow/stage 連 cells 一齊移除

## 04 — Gates / Milestones

**What**：5 個 gate card；名稱/日期/status 可編輯；倒數；checklist tick、改文字、加、刪；過期 threshold 可調。
**Blocked by**：02
**Acceptance**
- [ ] 倒數顯示「X 日後」或「已過期 X 日」
- [ ] checklist 進度 x/y 即時更新
- [ ] threshold 改動即時影響 RAG
- [ ] gate RAG 與 cell 同一套規則

## 05 — RAID Log

**What**：RAID 表格 + filter（type/status）+ 新增/編輯/刪除 modal；score 自動計；Top 5 risks。
**Blocked by**：02
**Acceptance**
- [ ] score = impact × probability，分級顏色正確
- [ ] Top 5 只含 type=risk 且 open/in_progress
- [ ] closed 時設 `closedAt`；重開時清空
- [ ] 刪除有確認

## 06 — Weekly Report

**What**：Mon–Sun 週選擇器；Decisions needed 編輯器；英文 Markdown 生成；複製／列印／下載。
**Blocked by**：02, 03, 04, 05
**Acceptance**
- [ ] 週界正確（任何一日 → 該週星期一至日）
- [ ] Done this week / Next week / Milestone variance / Top 5 risks / Decisions needed 全部有
- [ ] 複製、下載 `.md`、列印可用
- [ ] 報告頂部有 project name / week range / generated date

## 08 — Onboarding guide + RAG legend + tab hints

**What**：首次開啟 5 步 guide（存在 `ui` key）、每個 tab 一句說明、RAG legend。
**Blocked by**：07
**Acceptance**
- [ ] 第一次開自動彈 guide；跳過或完成後不再自動彈
- [ ] 「⋯」→ 使用指南可以重看
- [ ] 每個 tab 有 hint；RAG legend 顯示 🟢🟡🔴 定義

## 09 — UI 簡化（hover actions + ⋯ menu + title edit）

**What**：✎/✕ hover 才見；匯出／匯入／threshold 收埋入「⋯」；project 名 click 才改。
**Blocked by**：08
**Acceptance**
- [ ] hover flow/stage 名或 RAID row 才出現操作按鈕（touch 裝置保持可見）
- [ ] header「⋯」有使用指南／匯出 JSON／匯入 JSON
- [ ] Gates「⋯」有 threshold 設定
- [ ] project 名平時係標題，click 變 input，blur/Enter 完成

## 07 — JSON Export/Import + Docs

**What**：Header 匯出／匯入 JSON；匯入 replace + 確認；README、SPEC、TICKETS。
**Blocked by**：02
**Acceptance**
- [ ] 匯出檔可再匯入，資料一致
- [ ] 無效 JSON / 無效 schema 顯示錯誤
- [ ] 匯入前有確認提示
- [ ] README 有安裝、build、Host 載入 URL 說明
