import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { IAppContext } from '@toolbox/sdk';
import { cellRag, diffDays, gateRag, overallRag, todayIso } from './rag';
import { addDays, buildWeeklyReport, mondayOf, raidScore, topRisks, weekRangeFor } from './report';
import { createSeedState } from './seed';
import { emptyCell, normalizeState } from './storage';
import {
  RAG_EMOJI,
  RAID_STATUS_LABELS,
  RAID_STATUS_ORDER,
  RAID_TYPE_LABELS,
  RAID_TYPE_ORDER,
  STATUS_LABELS,
  STATUS_ORDER,
  STORAGE_KEY,
  STORAGE_VERSION,
  UI_STORAGE_KEY,
  type Cell,
  type Gate,
  type ProjectState,
  type Rag,
  type RaidItem,
  type RaidStatus,
  type RaidType,
  type Status
} from './types';

type TabKey = 'board' | 'gates' | 'raid' | 'report';

const TAB_HINTS: Record<TabKey, string> = {
  board: '點擊格仔更新進度；hover flow／stage 名先見到 ✎ 改名同 ✕ 刪除。',
  gates: '每個 gate 有倒數同 exit criteria checklist；右邊「⋯」可以調過期 threshold。',
  raid: '記錄風險／假設／問題／依賴；score = impact × probability；Top 5 risks 自動計算。',
  report: '揀任何一日，自動對齊到該週（Mon–Sun）並生成英文 status report。'
};

const GUIDE_STEPS: { title: string; body: string }[] = [
  {
    title: '歡迎使用 PM Cockpit',
    body: '一個地方睇晒 EWM 升級項目嘅 readiness：Flow Board、Gates、RAID Log、Weekly Report。\n\n所有資料只存喺呢部機（IndexedDB），可隨時用「⋯」匯出 JSON 備份。'
  },
  {
    title: 'RAG 點睇',
    body: '🟢 按計劃：done / on track，或者未到期。\n🟡 需注意：at risk，或者過咗期但 ≤ threshold 日。\n🔴 有風險：blocked，或者過期超過 threshold 日（預設 7 日）。'
  },
  {
    title: 'Flow Readiness Board',
    body: '8 個 flow × 5 個 stage 嘅矩陣。點擊任何一格可以改 status / owner / 日期 / 備註。\n\n將滑鼠移到 flow 或 stage 名上面，先會出現 ✎（改名）同 ✕（刪除）。'
  },
  {
    title: 'Gates / RAID',
    body: 'Gates：每個 milestone 有倒數同 exit criteria checklist。\nRAID：記錄風險、假設、問題、依賴；score = impact × probability；Top 5 risks 自動計算。'
  },
  {
    title: 'Weekly Report',
    body: '揀任何一日，系統自動對齊到該週（Mon–Sun），生成英文 Markdown status report，可以複製、列印或下載。'
  }
];

type Updater = (updater: (prev: ProjectState) => ProjectState) => void;

interface AppProps {
  context: IAppContext;
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function newRaid(): RaidItem {
  const now = new Date().toISOString();
  return {
    id: newId('raid'),
    type: 'risk',
    title: '',
    description: '',
    impact: 3,
    probability: 3,
    response: '',
    owner: '',
    status: 'open',
    dueDate: '',
    createdAt: now,
    updatedAt: now,
    closedAt: null
  };
}

function newDecision() {
  return { id: newId('decision'), text: '', owner: '', dueDate: '' };
}

export default function App({ context }: AppProps) {
  const [state, setState] = useState<ProjectState | null>(null);
  const [tab, setTab] = useState<TabKey>('board');
  const hydratedRef = useRef(false);
  const skipSaveRef = useRef(true);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const raw = await context.storage.get<unknown>(STORAGE_KEY);
        if (cancelled) return;

        const normalized = normalizeState(raw);
        if (normalized) {
          setState(normalized);
        } else {
          const seeded = createSeedState();
          setState(seeded);
          await context.storage.save(STORAGE_KEY, seeded, STORAGE_VERSION);
        }

        const ui = await context.storage.get<{ onboardingDone?: boolean }>(UI_STORAGE_KEY);
        if (!cancelled && !ui?.onboardingDone) {
          setShowGuide(true);
        }
      } catch (error) {
        console.error('[pm-cockpit] restore failed', error);
        if (!cancelled) setState(createSeedState());
      } finally {
        if (!cancelled) {
          hydratedRef.current = true;
          skipSaveRef.current = true;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [context]);

  useEffect(() => {
    if (!hydratedRef.current || !state) return;
    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void context.storage.save(STORAGE_KEY, state, STORAGE_VERSION).catch((error) => {
        console.error('[pm-cockpit] save failed', error);
      });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [state, context]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !event.composedPath().includes(menuRef.current)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  const update: Updater = (updater) => {
    setState((prev) => (prev ? { ...updater(prev), updatedAt: new Date().toISOString() } : prev));
  };

  if (!state) {
    return (
      <div className="pm-app">
        <div className="pm-loading">載入中…</div>
      </div>
    );
  }

  const today = todayIso();
  const threshold = state.ragThresholdDays;
  const overall = overallRag(state, today, threshold);
  const nextGate = state.gates
    .filter((gate) => gate.date >= today)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  function exportJson() {
    if (!state) return;
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `pm-cockpit-backup-${today}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function importJson(file: File) {
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const next = normalizeState(parsed);
      if (!next) {
        window.alert('匯入失敗：檔案格式不正確。');
        return;
      }
      if (!window.confirm('匯入會取代現有所有資料，確定？')) return;
      setState(next);
      setNotice('已匯入備份。');
    } catch {
      window.alert('匯入失敗：不是有效的 JSON。');
    }
  }

  async function closeGuide() {
    setShowGuide(false);
    try {
      await context.storage.save(UI_STORAGE_KEY, { onboardingDone: true }, STORAGE_VERSION);
    } catch (error) {
      console.error('[pm-cockpit] failed to save guide state', error);
    }
  }

  return (
    <div className="pm-app">
      <header className="pm-header">
        <div className="pm-header-main">
          {editingTitle ? (
            <input
              className="pm-title-input"
              aria-label="Project name"
              autoFocus
              value={state.projectName}
              onChange={(event) =>
                update((prev) => ({ ...prev, projectName: event.target.value }))
              }
              onBlur={() => setEditingTitle(false)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') setEditingTitle(false);
              }}
            />
          ) : (
            <h1 className="pm-title" title="點擊改名" onClick={() => setEditingTitle(true)}>
              {state.projectName}
            </h1>
          )}
          <div className="pm-sub">
            {nextGate ? (
              <>
                下一個 gate：<strong>{nextGate.name}</strong> · {nextGate.date} ·{' '}
                {diffDays(today, nextGate.date)} 日後
              </>
            ) : (
              '未有即將到期嘅 gate'
            )}
          </div>
        </div>

        <div className="pm-header-side">
          <span className={`pm-rag-badge pm-rag-${overall}`} title="Overall RAG">
            {RAG_EMOJI[overall]} {overall.toUpperCase()}
          </span>
          <div className="pm-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="pm-btn pm-btn-icon"
              aria-label="更多選項"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              ⋯
            </button>
            {menuOpen && (
              <div className="pm-menu-pop" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className="pm-menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowGuide(true);
                  }}
                >
                  使用指南
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pm-menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    exportJson();
                  }}
                >
                  匯出 JSON
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pm-menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    importInputRef.current?.click();
                  }}
                >
                  匯入 JSON
                </button>
              </div>
            )}
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importJson(file);
                event.target.value = '';
              }}
            />
          </div>
        </div>
      </header>

      <nav className="pm-tabs" role="tablist">
        {(
          [
            ['board', 'Flow Board'],
            ['gates', 'Gates'],
            ['raid', 'RAID Log'],
            ['report', 'Weekly Report']
          ] as [TabKey, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`pm-tab ${tab === key ? 'is-active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="pm-tab-hint">{TAB_HINTS[tab]}</div>
      <RagLegend />

      {notice && (
        <div className="pm-notice" onClick={() => setNotice('')}>
          {notice}
        </div>
      )}

      <main className="pm-body">
        {tab === 'board' && <FlowBoard state={state} today={today} update={update} />}
        {tab === 'gates' && <GatesTab state={state} today={today} update={update} />}
        {tab === 'raid' && <RaidTab state={state} update={update} />}
        {tab === 'report' && <ReportTab state={state} update={update} today={today} />}
      </main>

      {showGuide && <OnboardingGuide onClose={() => void closeGuide()} />}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Flow Board                                                                  */
/* -------------------------------------------------------------------------- */

function FlowBoard({
  state,
  today,
  update
}: {
  state: ProjectState;
  today: string;
  update: Updater;
}) {
  const [editing, setEditing] = useState<{ flowId: string; stageId: string } | null>(null);
  const cellMap = useMemo(
    () => new Map(state.cells.map((cell) => [`${cell.flowId}::${cell.stageId}`, cell])),
    [state.cells]
  );
  const threshold = state.ragThresholdDays;

  function addFlow() {
    const name = window.prompt('新 Flow 名稱');
    if (!name || !name.trim()) return;
    const id = newId('flow');
    update((prev) => ({
      ...prev,
      flows: [...prev.flows, { id, name: name.trim() }],
      cells: [...prev.cells, ...prev.stages.map((stage) => emptyCell(id, stage.id))]
    }));
  }

  function renameFlow(flowId: string, current: string) {
    const name = window.prompt('Flow 名稱', current);
    if (!name || !name.trim()) return;
    update((prev) => ({
      ...prev,
      flows: prev.flows.map((flow) => (flow.id === flowId ? { ...flow, name: name.trim() } : flow))
    }));
  }

  function removeFlow(flowId: string, current: string) {
    if (!window.confirm(`刪除 flow「${current}」及其所有 cell？`)) return;
    update((prev) => ({
      ...prev,
      flows: prev.flows.filter((flow) => flow.id !== flowId),
      cells: prev.cells.filter((cell) => cell.flowId !== flowId)
    }));
  }

  function addStage() {
    const name = window.prompt('新 Stage 名稱');
    if (!name || !name.trim()) return;
    const id = newId('stage');
    update((prev) => ({
      ...prev,
      stages: [...prev.stages, { id, name: name.trim() }],
      cells: [...prev.cells, ...prev.flows.map((flow) => emptyCell(flow.id, id))]
    }));
  }

  function renameStage(stageId: string, current: string) {
    const name = window.prompt('Stage 名稱', current);
    if (!name || !name.trim()) return;
    update((prev) => ({
      ...prev,
      stages: prev.stages.map((stage) =>
        stage.id === stageId ? { ...stage, name: name.trim() } : stage
      )
    }));
  }

  function removeStage(stageId: string, current: string) {
    if (!window.confirm(`刪除 stage「${current}」及其所有 cell？`)) return;
    update((prev) => ({
      ...prev,
      stages: prev.stages.filter((stage) => stage.id !== stageId),
      cells: prev.cells.filter((cell) => cell.stageId !== stageId)
    }));
  }

  function saveCell(next: Cell) {
    update((prev) => {
      const now = new Date().toISOString();
      return {
        ...prev,
        cells: prev.cells.map((cell) => {
          if (cell.flowId !== next.flowId || cell.stageId !== next.stageId) return cell;
          const updated: Cell = { ...next, updatedAt: now };
          if (next.status === 'done' && cell.status !== 'done') updated.completedAt = now;
          if (next.status !== 'done') updated.completedAt = null;
          return updated;
        })
      };
    });
    setEditing(null);
  }

  const editingCell = editing
    ? cellMap.get(`${editing.flowId}::${editing.stageId}`) ?? null
    : null;

  return (
    <section>
      <div className="pm-section-head">
        <h2>Flow Readiness Board</h2>
        <div className="pm-toolbar">
          <button type="button" className="pm-btn" onClick={addFlow}>
            + Flow
          </button>
          <button type="button" className="pm-btn" onClick={addStage}>
            + Stage
          </button>
        </div>
      </div>

      <div className="pm-matrix-wrap">
        <table className="pm-matrix">
          <thead>
            <tr>
              <th className="pm-matrix-corner">Flow</th>
              {state.stages.map((stage) => (
                <th key={stage.id}>
                  <span>{stage.name}</span>
                  <span className="pm-th-actions">
                    <button
                      type="button"
                      className="pm-icon-btn"
                      title="改名"
                      onClick={() => renameStage(stage.id, stage.name)}
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      className="pm-icon-btn"
                      title="刪除"
                      onClick={() => removeStage(stage.id, stage.name)}
                    >
                      ✕
                    </button>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {state.flows.map((flow) => (
              <tr key={flow.id}>
                <th className="pm-flow-cell">
                  <span>{flow.name}</span>
                  <span className="pm-th-actions">
                    <button
                      type="button"
                      className="pm-icon-btn"
                      title="改名"
                      onClick={() => renameFlow(flow.id, flow.name)}
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      className="pm-icon-btn"
                      title="刪除"
                      onClick={() => removeFlow(flow.id, flow.name)}
                    >
                      ✕
                    </button>
                  </span>
                </th>
                {state.stages.map((stage) => {
                  const cell =
                    cellMap.get(`${flow.id}::${stage.id}`) ?? emptyCell(flow.id, stage.id);
                  const rag = cellRag(cell, today, threshold);
                  return (
                    <td key={stage.id} className="pm-matrix-cell">
                      <button
                        type="button"
                        className={`pm-cell-btn pm-rag-${rag}`}
                        onClick={() => setEditing({ flowId: flow.id, stageId: stage.id })}
                        title={cell.note || undefined}
                      >
                        <span className="pm-cell-rag">{RAG_EMOJI[rag]}</span>
                        <span className="pm-cell-status">{STATUS_LABELS[cell.status]}</span>
                        {cell.owner && <span className="pm-cell-owner">{cell.owner}</span>}
                        {cell.date && <span className="pm-cell-date">{cell.date}</span>}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && editingCell && (
        <CellEditor
          cell={editingCell}
          title={`${state.flows.find((f) => f.id === editing.flowId)?.name ?? editing.flowId} / ${
            state.stages.find((s) => s.id === editing.stageId)?.name ?? editing.stageId
          }`}
          onSave={saveCell}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

function CellEditor({
  cell,
  title,
  onSave,
  onClose
}: {
  cell: Cell;
  title: string;
  onSave: (cell: Cell) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Cell>(cell);

  return (
    <Modal title={title} onClose={onClose}>
      <label className="pm-field">
        <span>狀態</span>
        <select
          value={draft.status}
          onChange={(event) => setDraft({ ...draft, status: event.target.value as Status })}
        >
          {STATUS_ORDER.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>

      <label className="pm-field">
        <span>Owner</span>
        <input
          value={draft.owner}
          onChange={(event) => setDraft({ ...draft, owner: event.target.value })}
          placeholder="例如：Kay"
        />
      </label>

      <label className="pm-field">
        <span>目標日期</span>
        <input
          type="date"
          value={draft.date}
          onChange={(event) => setDraft({ ...draft, date: event.target.value })}
        />
      </label>

      <label className="pm-field">
        <span>備註</span>
        <textarea
          rows={3}
          value={draft.note}
          onChange={(event) => setDraft({ ...draft, note: event.target.value })}
        />
      </label>

      <div className="pm-modal-actions">
        <button type="button" className="pm-btn" onClick={onClose}>
          取消
        </button>
        <button type="button" className="pm-btn pm-btn-primary" onClick={() => onSave(draft)}>
          儲存
        </button>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Gates                                                                       */
/* -------------------------------------------------------------------------- */

function GatesTab({
  state,
  today,
  update
}: {
  state: ProjectState;
  today: string;
  update: Updater;
}) {
  const threshold = state.ragThresholdDays;

  function updateGate(gateId: string, patch: Partial<Gate>) {
    update((prev) => ({
      ...prev,
      gates: prev.gates.map((gate) =>
        gate.id === gateId
          ? { ...gate, ...patch, updatedAt: new Date().toISOString() }
          : gate
      )
    }));
  }

  function toggleItem(gate: Gate, itemId: string, done: boolean) {
    updateGate(gate.id, {
      items: gate.items.map((item) => (item.id === itemId ? { ...item, done } : item))
    });
  }

  function editItemText(gate: Gate, itemId: string, text: string) {
    updateGate(gate.id, {
      items: gate.items.map((item) => (item.id === itemId ? { ...item, text } : item))
    });
  }

  function removeItem(gate: Gate, itemId: string) {
    updateGate(gate.id, { items: gate.items.filter((item) => item.id !== itemId) });
  }

  function addItem(gate: Gate) {
    const text = window.prompt('新 checklist 項目');
    if (!text || !text.trim()) return;
    updateGate(gate.id, {
      items: [...gate.items, { id: newId('item'), text: text.trim(), done: false }]
    });
  }

  return (
    <section>
      <div className="pm-section-head">
        <h2>Gates / Milestones</h2>
        <details className="pm-disclosure">
          <summary className="pm-btn pm-btn-icon" title="設定" aria-label="設定">
            ⋯
          </summary>
          <div className="pm-disclosure-body">
            <label className="pm-inline-field">
              <span>過期 threshold（日）</span>
              <input
                type="number"
                min={1}
                max={60}
                value={threshold}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isFinite(value) && value > 0) {
                    update((prev) => ({ ...prev, ragThresholdDays: Math.round(value) }));
                  }
                }}
              />
            </label>
          </div>
        </details>
      </div>

      <div className="pm-gates">
        {state.gates.map((gate) => {
          const rag = gateRag(gate, today, threshold);
          const days = diffDays(today, gate.date);
          const doneCount = gate.items.filter((item) => item.done).length;

          return (
            <article key={gate.id} className={`pm-gate-card pm-rag-border-${rag}`}>
              <div className="pm-gate-head">
                <input
                  className="pm-gate-name"
                  value={gate.name}
                  aria-label="Gate name"
                  onChange={(event) => updateGate(gate.id, { name: event.target.value })}
                />
                <span className={`pm-rag-badge pm-rag-${rag}`}>{RAG_EMOJI[rag]}</span>
              </div>

              <div className="pm-gate-meta">
                <label className="pm-inline-field">
                  <span>日期</span>
                  <input
                    type="date"
                    value={gate.date}
                    onChange={(event) => updateGate(gate.id, { date: event.target.value })}
                  />
                </label>

                <label className="pm-inline-field">
                  <span>狀態</span>
                  <select
                    value={gate.status}
                    onChange={(event) =>
                      updateGate(gate.id, { status: event.target.value as Status })
                    }
                  >
                    {STATUS_ORDER.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </label>

                <span className="pm-countdown">
                  {days >= 0 ? `${days} 日後` : `已過期 ${Math.abs(days)} 日`}
                </span>
                <span className="pm-checklist-count">
                  {doneCount}/{gate.items.length}
                </span>
              </div>

              <div className="pm-checklist">
                {gate.items.map((item) => (
                  <div key={item.id} className="pm-check-row">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={(event) => toggleItem(gate, item.id, event.target.checked)}
                    />
                    <input
                      className="pm-check-text"
                      value={item.text}
                      onChange={(event) => editItemText(gate, item.id, event.target.value)}
                    />
                    <button
                      type="button"
                      className="pm-icon-btn"
                      title="刪除"
                      onClick={() => removeItem(gate, item.id)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button type="button" className="pm-btn pm-btn-small" onClick={() => addItem(gate)}>
                  + 新增項目
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* RAID                                                                        */
/* -------------------------------------------------------------------------- */

function scoreClass(score: number): string {
  if (score <= 6) return 'pm-score-low';
  if (score <= 12) return 'pm-score-med';
  return 'pm-score-high';
}

function RaidTab({
  state,
  update
}: {
  state: ProjectState;
  update: Updater;
}) {
  const [typeFilter, setTypeFilter] = useState<'all' | RaidType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RaidStatus>('all');
  const [editing, setEditing] = useState<RaidItem | null>(null);

  const risks = topRisks(state.raids, 5);
  const filtered = state.raids.filter(
    (item) =>
      (typeFilter === 'all' || item.type === typeFilter) &&
      (statusFilter === 'all' || item.status === statusFilter)
  );

  function saveRaid(draft: RaidItem) {
    update((prev) => {
      const now = new Date().toISOString();
      const next: RaidItem = {
        ...draft,
        updatedAt: now,
        closedAt: draft.status === 'closed' ? (draft.closedAt ?? now) : null
      };
      const exists = prev.raids.some((item) => item.id === draft.id);
      return {
        ...prev,
        raids: exists
          ? prev.raids.map((item) => (item.id === draft.id ? next : item))
          : [...prev.raids, next]
      };
    });
    setEditing(null);
  }

  function removeRaid(id: string) {
    if (!window.confirm('刪除此 RAID 項目？')) return;
    update((prev) => ({ ...prev, raids: prev.raids.filter((item) => item.id !== id) }));
  }

  return (
    <section>
      <div className="pm-section-head">
        <h2>RAID Log</h2>
        <button
          type="button"
          className="pm-btn pm-btn-primary"
          onClick={() => setEditing(newRaid())}
        >
          + 新增
        </button>
      </div>

      <h3>Top 5 risks</h3>
      {risks.length === 0 ? (
        <p className="pm-muted">未有 open Risk。</p>
      ) : (
        <table className="pm-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Risk</th>
              <th>Score</th>
              <th>Owner</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {risks.map((risk, index) => {
              const score = raidScore(risk);
              return (
                <tr key={risk.id}>
                  <td>{index + 1}</td>
                  <td>{risk.title || '(untitled)'}</td>
                  <td>
                    <span className={`pm-score ${scoreClass(score)}`}>{score}</span>
                  </td>
                  <td>{risk.owner || '—'}</td>
                  <td>{RAID_STATUS_LABELS[risk.status]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <div className="pm-filters">
        <label className="pm-inline-field">
          <span>類型</span>
          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as 'all' | RaidType)}
          >
            <option value="all">全部</option>
            {RAID_TYPE_ORDER.map((type) => (
              <option key={type} value={type}>
                {RAID_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="pm-inline-field">
          <span>狀態</span>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'all' | RaidStatus)}
          >
            <option value="all">全部</option>
            {RAID_STATUS_ORDER.map((status) => (
              <option key={status} value={status}>
                {RAID_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {filtered.length === 0 ? (
        <p className="pm-muted">未有項目。</p>
      ) : (
        <table className="pm-table">
          <thead>
            <tr>
              <th>類型</th>
              <th>標題</th>
              <th>Score</th>
              <th>Owner</th>
              <th>狀態</th>
              <th>Due</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const score = raidScore(item);
              return (
                <tr key={item.id}>
                  <td>{RAID_TYPE_LABELS[item.type]}</td>
                  <td>{item.title || '(untitled)'}</td>
                  <td>
                    <span className={`pm-score ${scoreClass(score)}`}>{score}</span>
                  </td>
                  <td>{item.owner || '—'}</td>
                  <td>{RAID_STATUS_LABELS[item.status]}</td>
                  <td>{item.dueDate || '—'}</td>
                  <td className="pm-row-actions">
                    <button
                      type="button"
                      className="pm-icon-btn"
                      title="編輯"
                      onClick={() => setEditing(item)}
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      className="pm-icon-btn"
                      title="刪除"
                      onClick={() => removeRaid(item.id)}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {editing && (
        <RaidEditor
          item={editing}
          onSave={saveRaid}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

function RaidEditor({
  item,
  onSave,
  onClose
}: {
  item: RaidItem;
  onSave: (item: RaidItem) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<RaidItem>(item);
  const score = raidScore(draft);

  return (
    <Modal title="RAID 項目" onClose={onClose}>
      <label className="pm-field">
        <span>類型</span>
        <select
          value={draft.type}
          onChange={(event) => setDraft({ ...draft, type: event.target.value as RaidType })}
        >
          {RAID_TYPE_ORDER.map((type) => (
            <option key={type} value={type}>
              {RAID_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </label>

      <label className="pm-field">
        <span>標題</span>
        <input
          value={draft.title}
          onChange={(event) => setDraft({ ...draft, title: event.target.value })}
        />
      </label>

      <label className="pm-field">
        <span>描述</span>
        <textarea
          rows={3}
          value={draft.description}
          onChange={(event) => setDraft({ ...draft, description: event.target.value })}
        />
      </label>

      <div className="pm-field-row">
        <label className="pm-field">
          <span>Impact (1–5)</span>
          <input
            type="number"
            min={1}
            max={5}
            value={draft.impact}
            onChange={(event) =>
              setDraft({ ...draft, impact: Number(event.target.value) || 1 })
            }
          />
        </label>
        <label className="pm-field">
          <span>Probability (1–5)</span>
          <input
            type="number"
            min={1}
            max={5}
            value={draft.probability}
            onChange={(event) =>
              setDraft({ ...draft, probability: Number(event.target.value) || 1 })
            }
          />
        </label>
        <div className="pm-field">
          <span>Score</span>
          <span className={`pm-score ${scoreClass(score)}`}>{score}</span>
        </div>
      </div>

      <label className="pm-field">
        <span>對策 / Response</span>
        <textarea
          rows={2}
          value={draft.response}
          onChange={(event) => setDraft({ ...draft, response: event.target.value })}
        />
      </label>

      <div className="pm-field-row">
        <label className="pm-field">
          <span>Owner</span>
          <input
            value={draft.owner}
            onChange={(event) => setDraft({ ...draft, owner: event.target.value })}
          />
        </label>
        <label className="pm-field">
          <span>狀態</span>
          <select
            value={draft.status}
            onChange={(event) =>
              setDraft({ ...draft, status: event.target.value as RaidStatus })
            }
          >
            {RAID_STATUS_ORDER.map((status) => (
              <option key={status} value={status}>
                {RAID_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>
        <label className="pm-field">
          <span>Due date</span>
          <input
            type="date"
            value={draft.dueDate}
            onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })}
          />
        </label>
      </div>

      <div className="pm-modal-actions">
        <button type="button" className="pm-btn" onClick={onClose}>
          取消
        </button>
        <button type="button" className="pm-btn pm-btn-primary" onClick={() => onSave(draft)}>
          儲存
        </button>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Weekly Report                                                               */
/* -------------------------------------------------------------------------- */

function ReportTab({
  state,
  update,
  today
}: {
  state: ProjectState;
  update: Updater;
  today: string;
}) {
  const [weekStart, setWeekStart] = useState(() => mondayOf(today));
  const [copied, setCopied] = useState('');
  const weekRange = weekRangeFor(weekStart);
  const markdown = useMemo(
    () => buildWeeklyReport(state, weekStart, new Date().toISOString()),
    [state, weekStart]
  );

  function updateDecision(id: string, patch: Partial<{ text: string; owner: string; dueDate: string }>) {
    update((prev) => ({
      ...prev,
      decisions: prev.decisions.map((decision) =>
        decision.id === id ? { ...decision, ...patch } : decision
      )
    }));
  }

  function addDecision() {
    update((prev) => ({ ...prev, decisions: [...prev.decisions, newDecision()] }));
  }

  function removeDecision(id: string) {
    update((prev) => ({
      ...prev,
      decisions: prev.decisions.filter((decision) => decision.id !== id)
    }));
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied('已複製到剪貼簿');
      window.setTimeout(() => setCopied(''), 2000);
    } catch {
      setCopied('複製失敗');
    }
  }

  function downloadMarkdown() {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `weekly-report-${weekRange.start}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section>
      <div className="pm-section-head">
        <h2>Weekly Report</h2>
        <label className="pm-inline-field">
          <span>星期（任何一日）</span>
          <input
            type="date"
            value={weekStart}
            onChange={(event) => {
              if (event.target.value) setWeekStart(mondayOf(event.target.value));
            }}
          />
        </label>
      </div>
      <p className="pm-muted">
        報告範圍：{weekRange.start} – {weekRange.end}（Mon–Sun）
      </p>

      <h3>Decisions needed</h3>
      <div className="pm-decisions">
        {state.decisions.length === 0 && <p className="pm-muted">未有項目。</p>}
        {state.decisions.map((decision) => (
          <div key={decision.id} className="pm-decision-row">
            <input
              className="pm-decision-text"
              placeholder="需要的決定"
              value={decision.text}
              onChange={(event) => updateDecision(decision.id, { text: event.target.value })}
            />
            <input
              placeholder="Owner"
              value={decision.owner}
              onChange={(event) => updateDecision(decision.id, { owner: event.target.value })}
            />
            <input
              type="date"
              value={decision.dueDate}
              onChange={(event) => updateDecision(decision.id, { dueDate: event.target.value })}
            />
            <button
              type="button"
              className="pm-icon-btn"
              title="刪除"
              onClick={() => removeDecision(decision.id)}
            >
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="pm-btn pm-btn-small" onClick={addDecision}>
          + 新增決定
        </button>
      </div>

      <div className="pm-report-actions">
        <button type="button" className="pm-btn" onClick={() => void copyMarkdown()}>
          複製 Markdown
        </button>
        <button type="button" className="pm-btn" onClick={() => window.print()}>
          列印
        </button>
        <button type="button" className="pm-btn" onClick={downloadMarkdown}>
          下載 .md
        </button>
        {copied && <span className="pm-muted">{copied}</span>}
      </div>

      <pre className="pm-report-preview">{markdown}</pre>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared                                                                      */
/* -------------------------------------------------------------------------- */

function RagLegend() {
  return (
    <div className="pm-legend" aria-label="RAG legend">
      <span>
        <span className="pm-rag-green">🟢</span> 按計劃
      </span>
      <span>
        <span className="pm-rag-amber">🟡</span> 需注意（at risk / 過期 ≤ threshold）
      </span>
      <span>
        <span className="pm-rag-red">🔴</span> 有風險（blocked / 過期 &gt; threshold）
      </span>
    </div>
  );
}

function OnboardingGuide({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const last = step === GUIDE_STEPS.length - 1;
  const current = GUIDE_STEPS[step];

  return (
    <div className="pm-modal-backdrop">
      <div
        className="pm-modal pm-guide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pm-guide-title"
      >
        <div className="pm-guide-steps" aria-hidden="true">
          {GUIDE_STEPS.map((_, index) => (
            <span key={index} className={`pm-guide-dot ${index === step ? 'is-active' : ''}`} />
          ))}
        </div>
        <h3 id="pm-guide-title">{current.title}</h3>
        <p className="pm-guide-body">{current.body}</p>
        <div className="pm-modal-actions">
          <button type="button" className="pm-btn" onClick={onClose}>
            跳過
          </button>
          {step > 0 && (
            <button type="button" className="pm-btn" onClick={() => setStep((s) => s - 1)}>
              上一步
            </button>
          )}
          {last ? (
            <button type="button" className="pm-btn pm-btn-primary" onClick={onClose}>
              開始使用
            </button>
          ) : (
            <button
              type="button"
              className="pm-btn pm-btn-primary"
              onClick={() => setStep((s) => s + 1)}
            >
              下一步
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Modal({
  title,
  onClose,
  children
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="pm-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="pm-modal" role="dialog" aria-modal="true">
        <div className="pm-modal-head">
          <h3>{title}</h3>
          <button type="button" className="pm-icon-btn" onClick={onClose} aria-label="關閉">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export type { Rag };
