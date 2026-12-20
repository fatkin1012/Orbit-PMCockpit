import e, { useState as N, useRef as G, useEffect as W, useMemo as se } from "react";
import { createRoot as Se } from "react-dom/client";
function Ae(t = /* @__PURE__ */ new Date()) {
  const n = t.getFullYear(), a = String(t.getMonth() + 1).padStart(2, "0"), r = String(t.getDate()).padStart(2, "0");
  return `${n}-${a}-${r}`;
}
function F(t) {
  const [n, a, r] = t.split("-").map((l) => Number(l));
  return Date.UTC(n || 1970, (a || 1) - 1, r || 1);
}
function P(t, n) {
  return Math.round((F(n) - F(t)) / 864e5);
}
function me(t, n, a, r = 7) {
  if (t === "done") return "green";
  if (t === "blocked") return "red";
  if (t === "at_risk") return "amber";
  if (n) {
    const l = P(n, a);
    if (l > 0)
      return l > r ? "red" : "amber";
  }
  return "green";
}
function de(t, n, a = 7) {
  return me(t.status, t.date, n, a);
}
function X(t, n, a = 7) {
  return me(t.status, t.date, n, a);
}
const te = { green: 1, amber: 2, red: 3 };
function ne(t) {
  return t.length === 0 ? "green" : t.reduce((n, a) => te[a] > te[n] ? a : n, "green");
}
function ue(t, n, a = t.ragThresholdDays) {
  return t.gates.length > 0 ? ne(t.gates.map((r) => X(r, n, a))) : ne(t.cells.map((r) => de(r, n, a)));
}
const ge = "pm-cockpit", L = `plugin-${ge}`, J = "state", Y = "1.0.0", ae = "ui", Z = {
  not_started: "未開始",
  on_track: "進行中",
  at_risk: "有風險",
  blocked: "阻塞",
  done: "完成"
}, B = {
  green: "🟢",
  amber: "🟡",
  red: "🔴"
}, Re = {
  green: "Green",
  amber: "Amber",
  red: "Red"
}, V = {
  risk: "風險",
  assumption: "假設",
  issue: "問題",
  dependency: "依賴"
}, O = {
  open: "開放",
  in_progress: "處理中",
  mitigated: "已緩解",
  closed: "已關閉"
}, fe = ["not_started", "on_track", "at_risk", "blocked", "done"], be = ["risk", "assumption", "issue", "dependency"], xe = ["open", "in_progress", "mitigated", "closed"];
function Ce(t) {
  const n = new Date(t), a = n.getUTCFullYear(), r = String(n.getUTCMonth() + 1).padStart(2, "0"), l = String(n.getUTCDate()).padStart(2, "0");
  return `${a}-${r}-${l}`;
}
function j(t, n) {
  return Ce(F(t) + n * 864e5);
}
function q(t) {
  const a = (new Date(F(t)).getUTCDay() + 6) % 7;
  return j(t, -a);
}
function he(t) {
  const n = q(t);
  return { start: n, end: j(n, 6) };
}
function $(t) {
  return Math.max(1, Math.min(5, t.impact)) * Math.max(1, Math.min(5, t.probability));
}
function ke(t, n = 5) {
  return t.filter((a) => a.type === "risk" && (a.status === "open" || a.status === "in_progress")).slice().sort((a, r) => $(r) - $(a)).slice(0, n);
}
function $e(t) {
  return t ? t.slice(0, 10) : "";
}
function H(t, n, a) {
  const r = $e(t);
  return r !== "" && r >= n && r <= a;
}
function re(t) {
  return `${B[t]} ${Re[t]}`;
}
function De(t, n, a = (/* @__PURE__ */ new Date()).toISOString()) {
  const { start: r, end: l } = he(n), b = j(l, 1), c = j(b, 6), E = l, y = ue(t, E, t.ragThresholdDays), d = new Map(t.flows.map((o) => [o.id, o.name])), k = new Map(t.stages.map((o) => [o.id, o.name])), s = [];
  s.push("# PM Cockpit — Weekly Status"), s.push(""), s.push(`**Project:** ${t.projectName}`), s.push(`**Week:** ${r} – ${l}`), s.push(`**Generated:** ${a.slice(0, 10)}`), s.push(""), s.push(`## Overall RAG: ${re(y)}`), s.push(""), s.push("## Milestones"), s.push(""), s.push("| Gate | Planned | Days | RAG | Checklist |"), s.push("| --- | --- | --- | --- | --- |");
  for (const o of t.gates) {
    const i = P(E, o.date), u = i >= 0 ? `+${i}` : `${i} (overdue)`, v = o.items.filter((D) => D.done).length;
    s.push(
      `| ${o.name} | ${o.date || "—"} | ${u} | ${re(
        X(o, E, t.ragThresholdDays)
      )} | ${v}/${o.items.length} |`
    );
  }
  t.gates.length === 0 && s.push("| — | — | — | — | — |"), s.push("");
  const m = t.cells.filter((o) => H(o.completedAt, r, l));
  if (s.push("## Done this week"), s.push(""), m.length === 0 && !t.raids.some((o) => H(o.closedAt, r, l)))
    s.push("- (none)");
  else {
    for (const o of m) {
      const i = o.owner ? ` — ${o.owner}` : "";
      s.push(`- ${d.get(o.flowId) ?? o.flowId} / ${k.get(o.stageId) ?? o.stageId}${i}`);
    }
    for (const o of t.raids.filter((i) => H(i.closedAt, r, l)))
      s.push(`- RAID closed: ${o.title}`);
  }
  s.push(""), s.push("## Next week"), s.push("");
  const g = t.cells.filter(
    (o) => o.status !== "done" && o.date && o.date >= b && o.date <= c
  ), f = t.gates.filter((o) => o.date >= b && o.date <= c);
  if (g.length === 0 && f.length === 0)
    s.push("- (none)");
  else {
    for (const o of g) {
      const i = o.owner ? ` — ${o.owner}` : "";
      s.push(
        `- ${d.get(o.flowId) ?? o.flowId} / ${k.get(o.stageId) ?? o.stageId} (due ${o.date})${i}`
      );
    }
    for (const o of f)
      s.push(`- Gate: ${o.name} (${o.date})`);
  }
  if (s.push(""), s.push("## Decisions needed"), s.push(""), t.decisions.length === 0)
    s.push("- (none)");
  else
    for (const o of t.decisions) {
      const i = [o.owner, o.dueDate ? `due ${o.dueDate}` : ""].filter(Boolean).join(", ");
      s.push(`- [ ] ${o.text}${i ? ` (${i})` : ""}`);
    }
  s.push("");
  const p = ke(t.raids, 5);
  return s.push("## Top 5 risks"), s.push(""), p.length === 0 ? s.push("(none)") : (s.push("| # | Risk | Score | Owner | Response |"), s.push("| --- | --- | --- | --- | --- |"), p.forEach((o, i) => {
    s.push(
      `| ${i + 1} | ${o.title || "(untitled)"} | ${$(o)} | ${o.owner || "—"} | ${o.response || "—"} |`
    );
  })), s.push(""), s.join(`
`);
}
const oe = [
  { id: "outbound", name: "Outbound" },
  { id: "inbound", name: "Inbound" },
  { id: "refund", name: "Refund / Return" },
  { id: "inventory", name: "Inventory Migration" },
  { id: "erp", name: "ERP Interface" },
  { id: "rf", name: "RF / Label" },
  { id: "training", name: "Training" },
  { id: "cutover", name: "Cutover" }
], ie = [
  { id: "design", name: "Design" },
  { id: "config", name: "Config" },
  { id: "sit", name: "SIT" },
  { id: "uat", name: "UAT" },
  { id: "signoff", name: "Sign-off" }
];
function I(t, n) {
  return n.map((a, r) => ({ id: `${t}-${r + 1}`, text: a, done: !1 }));
}
const Ie = [
  {
    id: "g1",
    name: "G1 Design freeze",
    date: "2026-12-31",
    status: "on_track",
    updatedAt: "",
    items: I("g1", [
      "Outbound design signed off",
      "Inbound design signed off",
      "Refund / Return design signed off",
      "ERP interface spec agreed",
      "Open design decisions closed",
      "Inventory migration approach agreed"
    ])
  },
  {
    id: "g2",
    name: "G2 UAT env ready",
    date: "2027-01-10",
    status: "not_started",
    updatedAt: "",
    items: I("g2", [
      "UAT environment configured & smoke tested",
      "Test data loaded",
      "UAT test cases / scripts reviewed",
      "RF devices & label templates ready",
      "Training materials drafted"
    ])
  },
  {
    id: "g3",
    name: "G3 UAT exit",
    date: "2027-01-31",
    status: "not_started",
    updatedAt: "",
    items: I("g3", [
      "All UAT test cases executed",
      "Critical / High defects closed or accepted",
      "Business sign-off obtained",
      "End-user training completed"
    ])
  },
  {
    id: "g4",
    name: "G4 Go / No-Go",
    date: "2027-02-02",
    status: "not_started",
    updatedAt: "",
    items: I("g4", [
      "Cutover plan approved",
      "Rollback plan tested",
      "Data migration rehearsal passed",
      "Support / hypercare rota confirmed",
      "Go / No-Go meeting held"
    ])
  },
  {
    id: "g5",
    name: "G5 Go-live",
    date: "2027-02-15",
    status: "not_started",
    updatedAt: "",
    items: I("g5", [
      "Production cutover completed",
      "Post-go-live verification passed",
      "Hypercare started",
      "Handover to support completed"
    ])
  }
];
function Te(t, n) {
  return t === "outbound" ? ["design", "config", "sit", "uat"].includes(n) ? "done" : "not_started" : (t === "inbound" || t === "refund") && n === "design" ? "on_track" : "not_started";
}
function le(t = (/* @__PURE__ */ new Date()).toISOString()) {
  const n = [];
  for (const l of oe)
    for (const b of ie) {
      const c = Te(l.id, b.id);
      n.push({
        flowId: l.id,
        stageId: b.id,
        status: c,
        owner: "",
        date: "",
        note: "",
        completedAt: c === "done" ? t : null,
        updatedAt: t
      });
    }
  const a = [], r = [];
  return {
    schemaVersion: 1,
    projectName: "EWM Upgrade — MARC → SAP EWM",
    flows: oe.map((l) => ({ ...l })),
    stages: ie.map((l) => ({ ...l })),
    cells: n,
    gates: Ie.map((l) => ({
      ...l,
      updatedAt: t,
      items: l.items.map((b) => ({ ...b }))
    })),
    raids: a,
    decisions: r,
    ragThresholdDays: 7,
    updatedAt: t
  };
}
const ze = ["not_started", "on_track", "at_risk", "blocked", "done"], _e = ["risk", "assumption", "issue", "dependency"], Ge = ["open", "in_progress", "mitigated", "closed"];
function S(t) {
  return typeof t == "object" && t !== null && !Array.isArray(t);
}
function h(t, n = "") {
  return typeof t == "string" ? t : n;
}
function Ee(t) {
  return ze.includes(t) ? t : "not_started";
}
function Me(t) {
  return _e.includes(t) ? t : "risk";
}
function Oe(t) {
  return Ge.includes(t) ? t : "open";
}
function pe(t, n) {
  const a = Number(t);
  return Number.isFinite(a) ? Math.min(5, Math.max(1, Math.round(a))) : n;
}
function Ue(t) {
  let n = t;
  for (let a = 0; a < 5; a += 1) {
    if (!S(n)) return n;
    if ("payload" in n) {
      n = n.payload;
      continue;
    }
    if ("state" in n) {
      n = n.state;
      continue;
    }
    return n;
  }
  return n;
}
function U(t, n, a = (/* @__PURE__ */ new Date()).toISOString()) {
  return {
    flowId: t,
    stageId: n,
    status: "not_started",
    owner: "",
    date: "",
    note: "",
    completedAt: null,
    updatedAt: a
  };
}
function Fe(t, n, a, r) {
  const l = /* @__PURE__ */ new Map();
  for (const c of a)
    l.set(`${c.flowId}::${c.stageId}`, c);
  const b = [];
  for (const c of t)
    for (const E of n) {
      const y = `${c.id}::${E.id}`;
      b.push(l.get(y) ?? U(c.id, E.id, r));
    }
  return b;
}
function Le(t, n) {
  if (!S(t)) return null;
  const a = h(t.id).trim() || `flow-${n + 1}`, r = h(t.name).trim() || `Flow ${n + 1}`;
  return { id: a, name: r };
}
function je(t, n) {
  if (!S(t)) return null;
  const a = h(t.id).trim() || `stage-${n + 1}`, r = h(t.name).trim() || `Stage ${n + 1}`;
  return { id: a, name: r };
}
function Pe(t, n) {
  if (!S(t)) return null;
  const a = h(t.flowId), r = h(t.stageId);
  if (!a || !r) return null;
  const l = Ee(t.status), b = l === "done" ? h(t.completedAt) || n : null;
  return {
    flowId: a,
    stageId: r,
    status: l,
    owner: h(t.owner),
    date: h(t.date),
    note: h(t.note),
    completedAt: b,
    updatedAt: h(t.updatedAt, n)
  };
}
function Be(t, n) {
  return S(t) ? {
    id: h(t.id).trim() || `item-${n + 1}`,
    text: h(t.text),
    done: !!t.done
  } : null;
}
function We(t, n, a) {
  if (!S(t)) return null;
  const r = Array.isArray(t.items) ? t.items.map((l, b) => Be(l, b)).filter(Boolean) : [];
  return {
    id: h(t.id).trim() || `gate-${n + 1}`,
    name: h(t.name).trim() || `Gate ${n + 1}`,
    date: h(t.date),
    status: Ee(t.status),
    items: r,
    updatedAt: h(t.updatedAt, a)
  };
}
function Je(t, n, a) {
  if (!S(t)) return null;
  const r = Oe(t.status);
  return {
    id: h(t.id).trim() || `raid-${n + 1}`,
    type: Me(t.type),
    title: h(t.title),
    description: h(t.description),
    impact: pe(t.impact, 3),
    probability: pe(t.probability, 3),
    response: h(t.response),
    owner: h(t.owner),
    status: r,
    dueDate: h(t.dueDate),
    createdAt: h(t.createdAt, a),
    updatedAt: h(t.updatedAt, a),
    closedAt: r === "closed" ? h(t.closedAt) || a : null
  };
}
function Ye(t, n) {
  return S(t) ? {
    id: h(t.id).trim() || `decision-${n + 1}`,
    text: h(t.text),
    owner: h(t.owner),
    dueDate: h(t.dueDate)
  } : null;
}
function ce(t) {
  const n = Ue(t);
  if (!S(n)) return null;
  const a = n.flows, r = n.stages;
  if (!Array.isArray(a) || !Array.isArray(r)) return null;
  const l = (/* @__PURE__ */ new Date()).toISOString(), b = h(n.updatedAt, l), c = a.map((i, u) => Le(i, u)).filter((i) => i !== null), E = r.map((i, u) => je(i, u)).filter((i) => i !== null);
  if (c.length === 0 || E.length === 0) return null;
  const d = (Array.isArray(n.cells) ? n.cells : []).map((i) => Pe(i, l)).filter((i) => i !== null), s = (Array.isArray(n.gates) ? n.gates : []).map((i, u) => We(i, u, l)).filter((i) => i !== null), g = (Array.isArray(n.raids) ? n.raids : []).map((i, u) => Je(i, u, l)).filter((i) => i !== null), p = (Array.isArray(n.decisions) ? n.decisions : []).map((i, u) => Ye(i, u)).filter((i) => i !== null), o = Number(n.ragThresholdDays);
  return {
    schemaVersion: 1,
    projectName: h(n.projectName).trim() || "EWM Upgrade",
    flows: c,
    stages: E,
    cells: Fe(c, E, d, l),
    gates: s,
    raids: g,
    decisions: p,
    ragThresholdDays: Number.isFinite(o) && o > 0 ? o : 7,
    updatedAt: b
  };
}
const He = {
  board: "點擊格仔更新進度；hover flow／stage 名先見到 ✎ 改名同 ✕ 刪除。",
  gates: "每個 gate 有倒數同 exit criteria checklist；右邊「⋯」可以調過期 threshold。",
  raid: "記錄風險／假設／問題／依賴；score = impact × probability；Top 5 risks 自動計算。",
  report: "揀任何一日，自動對齊到該週（Mon–Sun）並生成英文 status report。"
}, K = [
  {
    title: "歡迎使用 PM Cockpit",
    body: `一個地方睇晒 EWM 升級項目嘅 readiness：Flow Board、Gates、RAID Log、Weekly Report。

所有資料只存喺呢部機（IndexedDB），可隨時用「⋯」匯出 JSON 備份。`
  },
  {
    title: "RAG 點睇",
    body: `🟢 按計劃：done / on track，或者未到期。
🟡 需注意：at risk，或者過咗期但 ≤ threshold 日。
🔴 有風險：blocked，或者過期超過 threshold 日（預設 7 日）。`
  },
  {
    title: "Flow Readiness Board",
    body: `8 個 flow × 5 個 stage 嘅矩陣。點擊任何一格可以改 status / owner / 日期 / 備註。

將滑鼠移到 flow 或 stage 名上面，先會出現 ✎（改名）同 ✕（刪除）。`
  },
  {
    title: "Gates / RAID",
    body: `Gates：每個 milestone 有倒數同 exit criteria checklist。
RAID：記錄風險、假設、問題、依賴；score = impact × probability；Top 5 risks 自動計算。`
  },
  {
    title: "Weekly Report",
    body: "揀任何一日，系統自動對齊到該週（Mon–Sun），生成英文 Markdown status report，可以複製、列印或下載。"
  }
];
function T(t) {
  return `${t}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
function Ke() {
  const t = (/* @__PURE__ */ new Date()).toISOString();
  return {
    id: T("raid"),
    type: "risk",
    title: "",
    description: "",
    impact: 3,
    probability: 3,
    response: "",
    owner: "",
    status: "open",
    dueDate: "",
    createdAt: t,
    updatedAt: t,
    closedAt: null
  };
}
function Ve() {
  return { id: T("decision"), text: "", owner: "", dueDate: "" };
}
function qe({ context: t }) {
  const [n, a] = N(null), [r, l] = N("board"), b = G(!1), c = G(!0), E = G(null), [y, d] = N(""), [k, s] = N(!1), [m, g] = N(!1), [f, p] = N(!1), o = G(null);
  W(() => {
    let x = !1;
    return (async () => {
      try {
        const w = await t.storage.get(J);
        if (x) return;
        const A = ce(w);
        if (A)
          a(A);
        else {
          const ee = le();
          a(ee), await t.storage.save(J, ee, Y);
        }
        const _ = await t.storage.get(ae);
        !x && !_?.onboardingDone && s(!0);
      } catch (w) {
        console.error("[pm-cockpit] restore failed", w), x || a(le());
      } finally {
        x || (b.current = !0, c.current = !0);
      }
    })(), () => {
      x = !0;
    };
  }, [t]), W(() => {
    if (!b.current || !n) return;
    if (c.current) {
      c.current = !1;
      return;
    }
    const x = window.setTimeout(() => {
      t.storage.save(J, n, Y).catch((w) => {
        console.error("[pm-cockpit] save failed", w);
      });
    }, 300);
    return () => window.clearTimeout(x);
  }, [n, t]), W(() => {
    if (!f) return;
    const x = (w) => {
      o.current && !w.composedPath().includes(o.current) && p(!1);
    };
    return document.addEventListener("pointerdown", x), () => document.removeEventListener("pointerdown", x);
  }, [f]);
  const i = (x) => {
    a((w) => w && { ...x(w), updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
  };
  if (!n)
    return /* @__PURE__ */ e.createElement("div", { className: "pm-app" }, /* @__PURE__ */ e.createElement("div", { className: "pm-loading" }, "載入中…"));
  const u = Ae(), v = n.ragThresholdDays, D = ue(n, u, v), z = n.gates.filter((x) => x.date >= u).slice().sort((x, w) => x.date.localeCompare(w.date))[0];
  function ye() {
    if (!n) return;
    const x = new Blob([JSON.stringify(n, null, 2)], { type: "application/json" }), w = URL.createObjectURL(x), A = document.createElement("a");
    A.href = w, A.download = `pm-cockpit-backup-${u}.json`, A.click(), URL.revokeObjectURL(w);
  }
  async function ve(x) {
    try {
      const w = await x.text(), A = JSON.parse(w), _ = ce(A);
      if (!_) {
        window.alert("匯入失敗：檔案格式不正確。");
        return;
      }
      if (!window.confirm("匯入會取代現有所有資料，確定？")) return;
      a(_), d("已匯入備份。");
    } catch {
      window.alert("匯入失敗：不是有效的 JSON。");
    }
  }
  async function Ne() {
    s(!1);
    try {
      await t.storage.save(ae, { onboardingDone: !0 }, Y);
    } catch (x) {
      console.error("[pm-cockpit] failed to save guide state", x);
    }
  }
  return /* @__PURE__ */ e.createElement("div", { className: "pm-app" }, /* @__PURE__ */ e.createElement("header", { className: "pm-header" }, /* @__PURE__ */ e.createElement("div", { className: "pm-header-main" }, m ? /* @__PURE__ */ e.createElement(
    "input",
    {
      className: "pm-title-input",
      "aria-label": "Project name",
      autoFocus: !0,
      value: n.projectName,
      onChange: (x) => i((w) => ({ ...w, projectName: x.target.value })),
      onBlur: () => g(!1),
      onKeyDown: (x) => {
        x.key === "Enter" && g(!1);
      }
    }
  ) : /* @__PURE__ */ e.createElement("h1", { className: "pm-title", title: "點擊改名", onClick: () => g(!0) }, n.projectName), /* @__PURE__ */ e.createElement("div", { className: "pm-sub" }, z ? /* @__PURE__ */ e.createElement(e.Fragment, null, "下一個 gate：", /* @__PURE__ */ e.createElement("strong", null, z.name), " · ", z.date, " ·", " ", P(u, z.date), " 日後") : "未有即將到期嘅 gate")), /* @__PURE__ */ e.createElement("div", { className: "pm-header-side" }, /* @__PURE__ */ e.createElement("span", { className: `pm-rag-badge pm-rag-${D}`, title: "Overall RAG" }, B[D], " ", D.toUpperCase()), /* @__PURE__ */ e.createElement("div", { className: "pm-menu-wrap", ref: o }, /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-btn pm-btn-icon",
      "aria-label": "更多選項",
      "aria-haspopup": "menu",
      "aria-expanded": f,
      onClick: () => p((x) => !x)
    },
    "⋯"
  ), f && /* @__PURE__ */ e.createElement("div", { className: "pm-menu-pop", role: "menu" }, /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      role: "menuitem",
      className: "pm-menu-item",
      onClick: () => {
        p(!1), s(!0);
      }
    },
    "使用指南"
  ), /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      role: "menuitem",
      className: "pm-menu-item",
      onClick: () => {
        p(!1), ye();
      }
    },
    "匯出 JSON"
  ), /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      role: "menuitem",
      className: "pm-menu-item",
      onClick: () => {
        p(!1), E.current?.click();
      }
    },
    "匯入 JSON"
  )), /* @__PURE__ */ e.createElement(
    "input",
    {
      ref: E,
      type: "file",
      accept: "application/json,.json",
      hidden: !0,
      onChange: (x) => {
        const w = x.target.files?.[0];
        w && ve(w), x.target.value = "";
      }
    }
  )))), /* @__PURE__ */ e.createElement("nav", { className: "pm-tabs", role: "tablist" }, [
    ["board", "Flow Board"],
    ["gates", "Gates"],
    ["raid", "RAID Log"],
    ["report", "Weekly Report"]
  ].map(([x, w]) => /* @__PURE__ */ e.createElement(
    "button",
    {
      key: x,
      type: "button",
      role: "tab",
      "aria-selected": r === x,
      className: `pm-tab ${r === x ? "is-active" : ""}`,
      onClick: () => l(x)
    },
    w
  ))), /* @__PURE__ */ e.createElement("div", { className: "pm-tab-hint" }, He[r]), /* @__PURE__ */ e.createElement(at, null), y && /* @__PURE__ */ e.createElement("div", { className: "pm-notice", onClick: () => d("") }, y), /* @__PURE__ */ e.createElement("main", { className: "pm-body" }, r === "board" && /* @__PURE__ */ e.createElement(Qe, { state: n, today: u, update: i }), r === "gates" && /* @__PURE__ */ e.createElement(Ze, { state: n, today: u, update: i }), r === "raid" && /* @__PURE__ */ e.createElement(et, { state: n, update: i }), r === "report" && /* @__PURE__ */ e.createElement(nt, { state: n, update: i, today: u })), k && /* @__PURE__ */ e.createElement(rt, { onClose: () => void Ne() }));
}
function Qe({
  state: t,
  today: n,
  update: a
}) {
  const [r, l] = N(null), b = se(
    () => new Map(t.cells.map((p) => [`${p.flowId}::${p.stageId}`, p])),
    [t.cells]
  ), c = t.ragThresholdDays;
  function E() {
    const p = window.prompt("新 Flow 名稱");
    if (!p || !p.trim()) return;
    const o = T("flow");
    a((i) => ({
      ...i,
      flows: [...i.flows, { id: o, name: p.trim() }],
      cells: [...i.cells, ...i.stages.map((u) => U(o, u.id))]
    }));
  }
  function y(p, o) {
    const i = window.prompt("Flow 名稱", o);
    !i || !i.trim() || a((u) => ({
      ...u,
      flows: u.flows.map((v) => v.id === p ? { ...v, name: i.trim() } : v)
    }));
  }
  function d(p, o) {
    window.confirm(`刪除 flow「${o}」及其所有 cell？`) && a((i) => ({
      ...i,
      flows: i.flows.filter((u) => u.id !== p),
      cells: i.cells.filter((u) => u.flowId !== p)
    }));
  }
  function k() {
    const p = window.prompt("新 Stage 名稱");
    if (!p || !p.trim()) return;
    const o = T("stage");
    a((i) => ({
      ...i,
      stages: [...i.stages, { id: o, name: p.trim() }],
      cells: [...i.cells, ...i.flows.map((u) => U(u.id, o))]
    }));
  }
  function s(p, o) {
    const i = window.prompt("Stage 名稱", o);
    !i || !i.trim() || a((u) => ({
      ...u,
      stages: u.stages.map(
        (v) => v.id === p ? { ...v, name: i.trim() } : v
      )
    }));
  }
  function m(p, o) {
    window.confirm(`刪除 stage「${o}」及其所有 cell？`) && a((i) => ({
      ...i,
      stages: i.stages.filter((u) => u.id !== p),
      cells: i.cells.filter((u) => u.stageId !== p)
    }));
  }
  function g(p) {
    a((o) => {
      const i = (/* @__PURE__ */ new Date()).toISOString();
      return {
        ...o,
        cells: o.cells.map((u) => {
          if (u.flowId !== p.flowId || u.stageId !== p.stageId) return u;
          const v = { ...p, updatedAt: i };
          return p.status === "done" && u.status !== "done" && (v.completedAt = i), p.status !== "done" && (v.completedAt = null), v;
        })
      };
    }), l(null);
  }
  const f = r ? b.get(`${r.flowId}::${r.stageId}`) ?? null : null;
  return /* @__PURE__ */ e.createElement("section", null, /* @__PURE__ */ e.createElement("div", { className: "pm-section-head" }, /* @__PURE__ */ e.createElement("h2", null, "Flow Readiness Board"), /* @__PURE__ */ e.createElement("div", { className: "pm-toolbar" }, /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: E }, "+ Flow"), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: k }, "+ Stage"))), /* @__PURE__ */ e.createElement("div", { className: "pm-matrix-wrap" }, /* @__PURE__ */ e.createElement("table", { className: "pm-matrix" }, /* @__PURE__ */ e.createElement("thead", null, /* @__PURE__ */ e.createElement("tr", null, /* @__PURE__ */ e.createElement("th", { className: "pm-matrix-corner" }, "Flow"), t.stages.map((p) => /* @__PURE__ */ e.createElement("th", { key: p.id }, /* @__PURE__ */ e.createElement("span", null, p.name), /* @__PURE__ */ e.createElement("span", { className: "pm-th-actions" }, /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-icon-btn",
      title: "改名",
      onClick: () => s(p.id, p.name)
    },
    "✎"
  ), /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-icon-btn",
      title: "刪除",
      onClick: () => m(p.id, p.name)
    },
    "✕"
  )))))), /* @__PURE__ */ e.createElement("tbody", null, t.flows.map((p) => /* @__PURE__ */ e.createElement("tr", { key: p.id }, /* @__PURE__ */ e.createElement("th", { className: "pm-flow-cell" }, /* @__PURE__ */ e.createElement("span", null, p.name), /* @__PURE__ */ e.createElement("span", { className: "pm-th-actions" }, /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-icon-btn",
      title: "改名",
      onClick: () => y(p.id, p.name)
    },
    "✎"
  ), /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-icon-btn",
      title: "刪除",
      onClick: () => d(p.id, p.name)
    },
    "✕"
  ))), t.stages.map((o) => {
    const i = b.get(`${p.id}::${o.id}`) ?? U(p.id, o.id), u = de(i, n, c);
    return /* @__PURE__ */ e.createElement("td", { key: o.id, className: "pm-matrix-cell" }, /* @__PURE__ */ e.createElement(
      "button",
      {
        type: "button",
        className: `pm-cell-btn pm-rag-${u}`,
        onClick: () => l({ flowId: p.id, stageId: o.id }),
        title: i.note || void 0
      },
      /* @__PURE__ */ e.createElement("span", { className: "pm-cell-rag" }, B[u]),
      /* @__PURE__ */ e.createElement("span", { className: "pm-cell-status" }, Z[i.status]),
      i.owner && /* @__PURE__ */ e.createElement("span", { className: "pm-cell-owner" }, i.owner),
      i.date && /* @__PURE__ */ e.createElement("span", { className: "pm-cell-date" }, i.date)
    ));
  })))))), r && f && /* @__PURE__ */ e.createElement(
    Xe,
    {
      cell: f,
      title: `${t.flows.find((p) => p.id === r.flowId)?.name ?? r.flowId} / ${t.stages.find((p) => p.id === r.stageId)?.name ?? r.stageId}`,
      onSave: g,
      onClose: () => l(null)
    }
  ));
}
function Xe({
  cell: t,
  title: n,
  onSave: a,
  onClose: r
}) {
  const [l, b] = N(t);
  return /* @__PURE__ */ e.createElement(we, { title: n, onClose: r }, /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "狀態"), /* @__PURE__ */ e.createElement(
    "select",
    {
      value: l.status,
      onChange: (c) => b({ ...l, status: c.target.value })
    },
    fe.map((c) => /* @__PURE__ */ e.createElement("option", { key: c, value: c }, Z[c]))
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Owner"), /* @__PURE__ */ e.createElement(
    "input",
    {
      value: l.owner,
      onChange: (c) => b({ ...l, owner: c.target.value }),
      placeholder: "例如：Kay"
    }
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "目標日期"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "date",
      value: l.date,
      onChange: (c) => b({ ...l, date: c.target.value })
    }
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "備註"), /* @__PURE__ */ e.createElement(
    "textarea",
    {
      rows: 3,
      value: l.note,
      onChange: (c) => b({ ...l, note: c.target.value })
    }
  )), /* @__PURE__ */ e.createElement("div", { className: "pm-modal-actions" }, /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: r }, "取消"), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn pm-btn-primary", onClick: () => a(l) }, "儲存")));
}
function Ze({
  state: t,
  today: n,
  update: a
}) {
  const r = t.ragThresholdDays;
  function l(d, k) {
    a((s) => ({
      ...s,
      gates: s.gates.map(
        (m) => m.id === d ? { ...m, ...k, updatedAt: (/* @__PURE__ */ new Date()).toISOString() } : m
      )
    }));
  }
  function b(d, k, s) {
    l(d.id, {
      items: d.items.map((m) => m.id === k ? { ...m, done: s } : m)
    });
  }
  function c(d, k, s) {
    l(d.id, {
      items: d.items.map((m) => m.id === k ? { ...m, text: s } : m)
    });
  }
  function E(d, k) {
    l(d.id, { items: d.items.filter((s) => s.id !== k) });
  }
  function y(d) {
    const k = window.prompt("新 checklist 項目");
    !k || !k.trim() || l(d.id, {
      items: [...d.items, { id: T("item"), text: k.trim(), done: !1 }]
    });
  }
  return /* @__PURE__ */ e.createElement("section", null, /* @__PURE__ */ e.createElement("div", { className: "pm-section-head" }, /* @__PURE__ */ e.createElement("h2", null, "Gates / Milestones"), /* @__PURE__ */ e.createElement("details", { className: "pm-disclosure" }, /* @__PURE__ */ e.createElement("summary", { className: "pm-btn pm-btn-icon", title: "設定", "aria-label": "設定" }, "⋯"), /* @__PURE__ */ e.createElement("div", { className: "pm-disclosure-body" }, /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "過期 threshold（日）"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "number",
      min: 1,
      max: 60,
      value: r,
      onChange: (d) => {
        const k = Number(d.target.value);
        Number.isFinite(k) && k > 0 && a((s) => ({ ...s, ragThresholdDays: Math.round(k) }));
      }
    }
  ))))), /* @__PURE__ */ e.createElement("div", { className: "pm-gates" }, t.gates.map((d) => {
    const k = X(d, n, r), s = P(n, d.date), m = d.items.filter((g) => g.done).length;
    return /* @__PURE__ */ e.createElement("article", { key: d.id, className: `pm-gate-card pm-rag-border-${k}` }, /* @__PURE__ */ e.createElement("div", { className: "pm-gate-head" }, /* @__PURE__ */ e.createElement(
      "input",
      {
        className: "pm-gate-name",
        value: d.name,
        "aria-label": "Gate name",
        onChange: (g) => l(d.id, { name: g.target.value })
      }
    ), /* @__PURE__ */ e.createElement("span", { className: `pm-rag-badge pm-rag-${k}` }, B[k])), /* @__PURE__ */ e.createElement("div", { className: "pm-gate-meta" }, /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "日期"), /* @__PURE__ */ e.createElement(
      "input",
      {
        type: "date",
        value: d.date,
        onChange: (g) => l(d.id, { date: g.target.value })
      }
    )), /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "狀態"), /* @__PURE__ */ e.createElement(
      "select",
      {
        value: d.status,
        onChange: (g) => l(d.id, { status: g.target.value })
      },
      fe.map((g) => /* @__PURE__ */ e.createElement("option", { key: g, value: g }, Z[g]))
    )), /* @__PURE__ */ e.createElement("span", { className: "pm-countdown" }, s >= 0 ? `${s} 日後` : `已過期 ${Math.abs(s)} 日`), /* @__PURE__ */ e.createElement("span", { className: "pm-checklist-count" }, m, "/", d.items.length)), /* @__PURE__ */ e.createElement("div", { className: "pm-checklist" }, d.items.map((g) => /* @__PURE__ */ e.createElement("div", { key: g.id, className: "pm-check-row" }, /* @__PURE__ */ e.createElement(
      "input",
      {
        type: "checkbox",
        checked: g.done,
        onChange: (f) => b(d, g.id, f.target.checked)
      }
    ), /* @__PURE__ */ e.createElement(
      "input",
      {
        className: "pm-check-text",
        value: g.text,
        onChange: (f) => c(d, g.id, f.target.value)
      }
    ), /* @__PURE__ */ e.createElement(
      "button",
      {
        type: "button",
        className: "pm-icon-btn",
        title: "刪除",
        onClick: () => E(d, g.id)
      },
      "✕"
    ))), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn pm-btn-small", onClick: () => y(d) }, "+ 新增項目")));
  })));
}
function Q(t) {
  return t <= 6 ? "pm-score-low" : t <= 12 ? "pm-score-med" : "pm-score-high";
}
function et({
  state: t,
  update: n
}) {
  const [a, r] = N("all"), [l, b] = N("all"), [c, E] = N(null), y = ke(t.raids, 5), d = t.raids.filter(
    (m) => (a === "all" || m.type === a) && (l === "all" || m.status === l)
  );
  function k(m) {
    n((g) => {
      const f = (/* @__PURE__ */ new Date()).toISOString(), p = {
        ...m,
        updatedAt: f,
        closedAt: m.status === "closed" ? m.closedAt ?? f : null
      }, o = g.raids.some((i) => i.id === m.id);
      return {
        ...g,
        raids: o ? g.raids.map((i) => i.id === m.id ? p : i) : [...g.raids, p]
      };
    }), E(null);
  }
  function s(m) {
    window.confirm("刪除此 RAID 項目？") && n((g) => ({ ...g, raids: g.raids.filter((f) => f.id !== m) }));
  }
  return /* @__PURE__ */ e.createElement("section", null, /* @__PURE__ */ e.createElement("div", { className: "pm-section-head" }, /* @__PURE__ */ e.createElement("h2", null, "RAID Log"), /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-btn pm-btn-primary",
      onClick: () => E(Ke())
    },
    "+ 新增"
  )), /* @__PURE__ */ e.createElement("h3", null, "Top 5 risks"), y.length === 0 ? /* @__PURE__ */ e.createElement("p", { className: "pm-muted" }, "未有 open Risk。") : /* @__PURE__ */ e.createElement("table", { className: "pm-table" }, /* @__PURE__ */ e.createElement("thead", null, /* @__PURE__ */ e.createElement("tr", null, /* @__PURE__ */ e.createElement("th", null, "#"), /* @__PURE__ */ e.createElement("th", null, "Risk"), /* @__PURE__ */ e.createElement("th", null, "Score"), /* @__PURE__ */ e.createElement("th", null, "Owner"), /* @__PURE__ */ e.createElement("th", null, "Status"))), /* @__PURE__ */ e.createElement("tbody", null, y.map((m, g) => {
    const f = $(m);
    return /* @__PURE__ */ e.createElement("tr", { key: m.id }, /* @__PURE__ */ e.createElement("td", null, g + 1), /* @__PURE__ */ e.createElement("td", null, m.title || "(untitled)"), /* @__PURE__ */ e.createElement("td", null, /* @__PURE__ */ e.createElement("span", { className: `pm-score ${Q(f)}` }, f)), /* @__PURE__ */ e.createElement("td", null, m.owner || "—"), /* @__PURE__ */ e.createElement("td", null, O[m.status]));
  }))), /* @__PURE__ */ e.createElement("div", { className: "pm-filters" }, /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "類型"), /* @__PURE__ */ e.createElement(
    "select",
    {
      value: a,
      onChange: (m) => r(m.target.value)
    },
    /* @__PURE__ */ e.createElement("option", { value: "all" }, "全部"),
    be.map((m) => /* @__PURE__ */ e.createElement("option", { key: m, value: m }, V[m]))
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "狀態"), /* @__PURE__ */ e.createElement(
    "select",
    {
      value: l,
      onChange: (m) => b(m.target.value)
    },
    /* @__PURE__ */ e.createElement("option", { value: "all" }, "全部"),
    xe.map((m) => /* @__PURE__ */ e.createElement("option", { key: m, value: m }, O[m]))
  ))), d.length === 0 ? /* @__PURE__ */ e.createElement("p", { className: "pm-muted" }, "未有項目。") : /* @__PURE__ */ e.createElement("table", { className: "pm-table" }, /* @__PURE__ */ e.createElement("thead", null, /* @__PURE__ */ e.createElement("tr", null, /* @__PURE__ */ e.createElement("th", null, "類型"), /* @__PURE__ */ e.createElement("th", null, "標題"), /* @__PURE__ */ e.createElement("th", null, "Score"), /* @__PURE__ */ e.createElement("th", null, "Owner"), /* @__PURE__ */ e.createElement("th", null, "狀態"), /* @__PURE__ */ e.createElement("th", null, "Due"), /* @__PURE__ */ e.createElement("th", null))), /* @__PURE__ */ e.createElement("tbody", null, d.map((m) => {
    const g = $(m);
    return /* @__PURE__ */ e.createElement("tr", { key: m.id }, /* @__PURE__ */ e.createElement("td", null, V[m.type]), /* @__PURE__ */ e.createElement("td", null, m.title || "(untitled)"), /* @__PURE__ */ e.createElement("td", null, /* @__PURE__ */ e.createElement("span", { className: `pm-score ${Q(g)}` }, g)), /* @__PURE__ */ e.createElement("td", null, m.owner || "—"), /* @__PURE__ */ e.createElement("td", null, O[m.status]), /* @__PURE__ */ e.createElement("td", null, m.dueDate || "—"), /* @__PURE__ */ e.createElement("td", { className: "pm-row-actions" }, /* @__PURE__ */ e.createElement(
      "button",
      {
        type: "button",
        className: "pm-icon-btn",
        title: "編輯",
        onClick: () => E(m)
      },
      "✎"
    ), /* @__PURE__ */ e.createElement(
      "button",
      {
        type: "button",
        className: "pm-icon-btn",
        title: "刪除",
        onClick: () => s(m.id)
      },
      "✕"
    )));
  }))), c && /* @__PURE__ */ e.createElement(
    tt,
    {
      item: c,
      onSave: k,
      onClose: () => E(null)
    }
  ));
}
function tt({
  item: t,
  onSave: n,
  onClose: a
}) {
  const [r, l] = N(t), b = $(r);
  return /* @__PURE__ */ e.createElement(we, { title: "RAID 項目", onClose: a }, /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "類型"), /* @__PURE__ */ e.createElement(
    "select",
    {
      value: r.type,
      onChange: (c) => l({ ...r, type: c.target.value })
    },
    be.map((c) => /* @__PURE__ */ e.createElement("option", { key: c, value: c }, V[c]))
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "標題"), /* @__PURE__ */ e.createElement(
    "input",
    {
      value: r.title,
      onChange: (c) => l({ ...r, title: c.target.value })
    }
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "描述"), /* @__PURE__ */ e.createElement(
    "textarea",
    {
      rows: 3,
      value: r.description,
      onChange: (c) => l({ ...r, description: c.target.value })
    }
  )), /* @__PURE__ */ e.createElement("div", { className: "pm-field-row" }, /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Impact (1–5)"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "number",
      min: 1,
      max: 5,
      value: r.impact,
      onChange: (c) => l({ ...r, impact: Number(c.target.value) || 1 })
    }
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Probability (1–5)"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "number",
      min: 1,
      max: 5,
      value: r.probability,
      onChange: (c) => l({ ...r, probability: Number(c.target.value) || 1 })
    }
  )), /* @__PURE__ */ e.createElement("div", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Score"), /* @__PURE__ */ e.createElement("span", { className: `pm-score ${Q(b)}` }, b))), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "對策 / Response"), /* @__PURE__ */ e.createElement(
    "textarea",
    {
      rows: 2,
      value: r.response,
      onChange: (c) => l({ ...r, response: c.target.value })
    }
  )), /* @__PURE__ */ e.createElement("div", { className: "pm-field-row" }, /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Owner"), /* @__PURE__ */ e.createElement(
    "input",
    {
      value: r.owner,
      onChange: (c) => l({ ...r, owner: c.target.value })
    }
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "狀態"), /* @__PURE__ */ e.createElement(
    "select",
    {
      value: r.status,
      onChange: (c) => l({ ...r, status: c.target.value })
    },
    xe.map((c) => /* @__PURE__ */ e.createElement("option", { key: c, value: c }, O[c]))
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Due date"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "date",
      value: r.dueDate,
      onChange: (c) => l({ ...r, dueDate: c.target.value })
    }
  ))), /* @__PURE__ */ e.createElement("div", { className: "pm-modal-actions" }, /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: a }, "取消"), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn pm-btn-primary", onClick: () => n(r) }, "儲存")));
}
function nt({
  state: t,
  update: n,
  today: a
}) {
  const [r, l] = N(() => q(a)), [b, c] = N(""), E = he(r), y = se(
    () => De(t, r, (/* @__PURE__ */ new Date()).toISOString()),
    [t, r]
  );
  function d(f, p) {
    n((o) => ({
      ...o,
      decisions: o.decisions.map(
        (i) => i.id === f ? { ...i, ...p } : i
      )
    }));
  }
  function k() {
    n((f) => ({ ...f, decisions: [...f.decisions, Ve()] }));
  }
  function s(f) {
    n((p) => ({
      ...p,
      decisions: p.decisions.filter((o) => o.id !== f)
    }));
  }
  async function m() {
    try {
      await navigator.clipboard.writeText(y), c("已複製到剪貼簿"), window.setTimeout(() => c(""), 2e3);
    } catch {
      c("複製失敗");
    }
  }
  function g() {
    const f = new Blob([y], { type: "text/markdown;charset=utf-8" }), p = URL.createObjectURL(f), o = document.createElement("a");
    o.href = p, o.download = `weekly-report-${E.start}.md`, o.click(), URL.revokeObjectURL(p);
  }
  return /* @__PURE__ */ e.createElement("section", null, /* @__PURE__ */ e.createElement("div", { className: "pm-section-head" }, /* @__PURE__ */ e.createElement("h2", null, "Weekly Report"), /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "星期（任何一日）"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "date",
      value: r,
      onChange: (f) => {
        f.target.value && l(q(f.target.value));
      }
    }
  ))), /* @__PURE__ */ e.createElement("p", { className: "pm-muted" }, "報告範圍：", E.start, " – ", E.end, "（Mon–Sun）"), /* @__PURE__ */ e.createElement("h3", null, "Decisions needed"), /* @__PURE__ */ e.createElement("div", { className: "pm-decisions" }, t.decisions.length === 0 && /* @__PURE__ */ e.createElement("p", { className: "pm-muted" }, "未有項目。"), t.decisions.map((f) => /* @__PURE__ */ e.createElement("div", { key: f.id, className: "pm-decision-row" }, /* @__PURE__ */ e.createElement(
    "input",
    {
      className: "pm-decision-text",
      placeholder: "需要的決定",
      value: f.text,
      onChange: (p) => d(f.id, { text: p.target.value })
    }
  ), /* @__PURE__ */ e.createElement(
    "input",
    {
      placeholder: "Owner",
      value: f.owner,
      onChange: (p) => d(f.id, { owner: p.target.value })
    }
  ), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "date",
      value: f.dueDate,
      onChange: (p) => d(f.id, { dueDate: p.target.value })
    }
  ), /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-icon-btn",
      title: "刪除",
      onClick: () => s(f.id)
    },
    "✕"
  ))), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn pm-btn-small", onClick: k }, "+ 新增決定")), /* @__PURE__ */ e.createElement("div", { className: "pm-report-actions" }, /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: () => void m() }, "複製 Markdown"), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: () => window.print() }, "列印"), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: g }, "下載 .md"), b && /* @__PURE__ */ e.createElement("span", { className: "pm-muted" }, b)), /* @__PURE__ */ e.createElement("pre", { className: "pm-report-preview" }, y));
}
function at() {
  return /* @__PURE__ */ e.createElement("div", { className: "pm-legend", "aria-label": "RAG legend" }, /* @__PURE__ */ e.createElement("span", null, /* @__PURE__ */ e.createElement("span", { className: "pm-rag-green" }, "🟢"), " 按計劃"), /* @__PURE__ */ e.createElement("span", null, /* @__PURE__ */ e.createElement("span", { className: "pm-rag-amber" }, "🟡"), " 需注意（at risk / 過期 ≤ threshold）"), /* @__PURE__ */ e.createElement("span", null, /* @__PURE__ */ e.createElement("span", { className: "pm-rag-red" }, "🔴"), " 有風險（blocked / 過期 > threshold）"));
}
function rt({ onClose: t }) {
  const [n, a] = N(0), r = n === K.length - 1, l = K[n];
  return /* @__PURE__ */ e.createElement("div", { className: "pm-modal-backdrop" }, /* @__PURE__ */ e.createElement(
    "div",
    {
      className: "pm-modal pm-guide",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "pm-guide-title"
    },
    /* @__PURE__ */ e.createElement("div", { className: "pm-guide-steps", "aria-hidden": "true" }, K.map((b, c) => /* @__PURE__ */ e.createElement("span", { key: c, className: `pm-guide-dot ${c === n ? "is-active" : ""}` }))),
    /* @__PURE__ */ e.createElement("h3", { id: "pm-guide-title" }, l.title),
    /* @__PURE__ */ e.createElement("p", { className: "pm-guide-body" }, l.body),
    /* @__PURE__ */ e.createElement("div", { className: "pm-modal-actions" }, /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: t }, "跳過"), n > 0 && /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: () => a((b) => b - 1) }, "上一步"), r ? /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn pm-btn-primary", onClick: t }, "開始使用") : /* @__PURE__ */ e.createElement(
      "button",
      {
        type: "button",
        className: "pm-btn pm-btn-primary",
        onClick: () => a((b) => b + 1)
      },
      "下一步"
    ))
  ));
}
function we({
  title: t,
  onClose: n,
  children: a
}) {
  return /* @__PURE__ */ e.createElement(
    "div",
    {
      className: "pm-modal-backdrop",
      onMouseDown: (r) => {
        r.target === r.currentTarget && n();
      }
    },
    /* @__PURE__ */ e.createElement("div", { className: "pm-modal", role: "dialog", "aria-modal": "true" }, /* @__PURE__ */ e.createElement("div", { className: "pm-modal-head" }, /* @__PURE__ */ e.createElement("h3", null, t), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-icon-btn", onClick: n, "aria-label": "關閉" }, "✕")), a)
  );
}
const ot = "#plugin-pm-cockpit .pm-app{--pm-bg: #f6f7f9;--pm-card: #ffffff;--pm-border: #e2e5ea;--pm-text: #1f2937;--pm-muted: #6b7280;--pm-primary: #1f4d3a;--pm-primary-strong: #163a2b;--pm-green: #16a34a;--pm-amber: #d97706;--pm-red: #dc2626;font-family:Segoe UI,PingFang TC,Microsoft JhengHei,system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.45;color:var(--pm-text);background:var(--pm-bg);min-height:100vh;padding:16px 20px 32px;box-sizing:border-box}#plugin-pm-cockpit .pm-app *{box-sizing:border-box}#plugin-pm-cockpit .pm-loading{padding:40px;text-align:center;color:var(--pm-muted)}#plugin-pm-cockpit .pm-header{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:12px}#plugin-pm-cockpit .pm-header-main{flex:1 1 360px}#plugin-pm-cockpit .pm-title-input{width:100%;max-width:560px;font-size:22px;font-weight:700;color:var(--pm-text);background:transparent;border:1px solid transparent;border-radius:6px;padding:4px 6px;margin-left:-6px}#plugin-pm-cockpit .pm-title-input:hover,#plugin-pm-cockpit .pm-title-input:focus{border-color:var(--pm-border);background:var(--pm-card);outline:none}#plugin-pm-cockpit .pm-sub{margin-top:4px;color:var(--pm-muted);font-size:13px}#plugin-pm-cockpit .pm-header-side{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap}#plugin-pm-cockpit .pm-toolbar{display:flex;gap:8px;flex-wrap:wrap}#plugin-pm-cockpit .pm-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;font-size:13px;font-weight:600;color:var(--pm-text);background:var(--pm-card);border:1px solid var(--pm-border);border-radius:7px;cursor:pointer}#plugin-pm-cockpit .pm-btn:hover{background:#eef1f4}#plugin-pm-cockpit .pm-btn-primary{background:var(--pm-primary);border-color:var(--pm-primary);color:#fff}#plugin-pm-cockpit .pm-btn-primary:hover{background:var(--pm-primary-strong)}#plugin-pm-cockpit .pm-btn-small{padding:5px 10px;font-size:12px}#plugin-pm-cockpit .pm-icon-btn{border:0;background:transparent;color:var(--pm-muted);cursor:pointer;padding:2px 4px;border-radius:4px;font-size:13px;line-height:1}#plugin-pm-cockpit .pm-icon-btn:hover{background:#e8ebef;color:var(--pm-text)}#plugin-pm-cockpit .pm-tabs{display:flex;gap:4px;border-bottom:1px solid var(--pm-border);margin-bottom:16px;flex-wrap:wrap}#plugin-pm-cockpit .pm-tab{border:0;background:transparent;padding:9px 14px;font-size:14px;font-weight:600;color:var(--pm-muted);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}#plugin-pm-cockpit .pm-tab:hover{color:var(--pm-text)}#plugin-pm-cockpit .pm-tab.is-active{color:var(--pm-primary);border-bottom-color:var(--pm-primary)}#plugin-pm-cockpit .pm-body{background:var(--pm-card);border:1px solid var(--pm-border);border-radius:10px;padding:16px}#plugin-pm-cockpit .pm-section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}#plugin-pm-cockpit .pm-section-head h2{margin:0;font-size:17px}#plugin-pm-cockpit .pm-app h3{margin:18px 0 8px;font-size:14px;color:var(--pm-text)}#plugin-pm-cockpit .pm-muted{color:var(--pm-muted);font-size:13px;margin:6px 0}#plugin-pm-cockpit .pm-rag-badge{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;font-size:12px;font-weight:700;background:#eef1f4}#plugin-pm-cockpit .pm-rag-green{color:var(--pm-green)}#plugin-pm-cockpit .pm-rag-amber{color:var(--pm-amber)}#plugin-pm-cockpit .pm-rag-red{color:var(--pm-red)}#plugin-pm-cockpit .pm-rag-badge.pm-rag-green{background:#e7f6ea}#plugin-pm-cockpit .pm-rag-badge.pm-rag-amber{background:#fdf1e0}#plugin-pm-cockpit .pm-rag-badge.pm-rag-red{background:#fde9e9}#plugin-pm-cockpit .pm-matrix-wrap{overflow-x:auto}#plugin-pm-cockpit .pm-matrix{width:100%;border-collapse:collapse;min-width:720px}#plugin-pm-cockpit .pm-matrix th,#plugin-pm-cockpit .pm-matrix td{border:1px solid var(--pm-border);padding:6px;text-align:left;vertical-align:top}#plugin-pm-cockpit .pm-matrix thead th{background:#f1f4f7;font-size:12px;text-transform:uppercase;letter-spacing:.02em;color:#4b5563}#plugin-pm-cockpit .pm-matrix-corner{width:150px}#plugin-pm-cockpit .pm-flow-cell{width:150px;background:#fafbfc;font-weight:600;font-size:13px}#plugin-pm-cockpit .pm-th-actions{display:inline-flex;gap:2px;margin-left:6px;float:right}#plugin-pm-cockpit .pm-matrix-cell{padding:4px!important}#plugin-pm-cockpit .pm-cell-btn{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;min-height:54px;padding:6px 7px;border:1px solid var(--pm-border);border-left-width:4px;border-radius:6px;background:#fff;cursor:pointer;text-align:left;font-size:12px;color:var(--pm-text)}#plugin-pm-cockpit .pm-cell-btn:hover{background:#f4f7f9}#plugin-pm-cockpit .pm-cell-btn.pm-rag-green{border-left-color:var(--pm-green)}#plugin-pm-cockpit .pm-cell-btn.pm-rag-amber{border-left-color:var(--pm-amber)}#plugin-pm-cockpit .pm-cell-btn.pm-rag-red{border-left-color:var(--pm-red)}#plugin-pm-cockpit .pm-cell-rag{font-size:12px}#plugin-pm-cockpit .pm-cell-status{font-weight:600}#plugin-pm-cockpit .pm-cell-owner,#plugin-pm-cockpit .pm-cell-date{color:var(--pm-muted);font-size:11px}#plugin-pm-cockpit .pm-gates{display:grid;gap:12px}#plugin-pm-cockpit .pm-gate-card{border:1px solid var(--pm-border);border-left-width:4px;border-radius:8px;padding:12px}#plugin-pm-cockpit .pm-gate-card.pm-rag-border-green{border-left-color:var(--pm-green)}#plugin-pm-cockpit .pm-gate-card.pm-rag-border-amber{border-left-color:var(--pm-amber)}#plugin-pm-cockpit .pm-gate-card.pm-rag-border-red{border-left-color:var(--pm-red)}#plugin-pm-cockpit .pm-gate-head{display:flex;align-items:center;gap:8px;margin-bottom:8px}#plugin-pm-cockpit .pm-gate-name{flex:1;font-size:15px;font-weight:700;border:1px solid transparent;background:transparent;padding:4px 6px;border-radius:5px;color:var(--pm-text)}#plugin-pm-cockpit .pm-gate-name:hover,#plugin-pm-cockpit .pm-gate-name:focus{border-color:var(--pm-border);outline:none}#plugin-pm-cockpit .pm-gate-meta{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:8px;font-size:12px;color:var(--pm-muted)}#plugin-pm-cockpit .pm-countdown{font-weight:600;color:var(--pm-text)}#plugin-pm-cockpit .pm-checklist-count{margin-left:auto;font-weight:600;color:var(--pm-text)}#plugin-pm-cockpit .pm-checklist{display:flex;flex-direction:column;gap:4px}#plugin-pm-cockpit .pm-check-row{display:flex;align-items:center;gap:6px}#plugin-pm-cockpit .pm-check-row input[type=checkbox]{width:16px;height:16px;flex:0 0 auto}#plugin-pm-cockpit .pm-check-text{flex:1;border:1px solid transparent;background:transparent;padding:4px 6px;border-radius:5px;font-size:13px;color:var(--pm-text)}#plugin-pm-cockpit .pm-check-text:hover,#plugin-pm-cockpit .pm-check-text:focus{border-color:var(--pm-border);background:#fff;outline:none}#plugin-pm-cockpit .pm-table{width:100%;border-collapse:collapse;font-size:13px}#plugin-pm-cockpit .pm-table th,#plugin-pm-cockpit .pm-table td{border-bottom:1px solid var(--pm-border);padding:7px 8px;text-align:left}#plugin-pm-cockpit .pm-table th{font-size:12px;color:var(--pm-muted);font-weight:600}#plugin-pm-cockpit .pm-row-actions{white-space:nowrap}#plugin-pm-cockpit .pm-score{display:inline-block;min-width:26px;text-align:center;padding:2px 6px;border-radius:999px;font-size:12px;font-weight:700}#plugin-pm-cockpit .pm-score-low{background:#e7f6ea;color:var(--pm-green)}#plugin-pm-cockpit .pm-score-med{background:#fdf1e0;color:var(--pm-amber)}#plugin-pm-cockpit .pm-score-high{background:#fde9e9;color:var(--pm-red)}#plugin-pm-cockpit .pm-filters{display:flex;gap:14px;flex-wrap:wrap;margin:14px 0 8px}#plugin-pm-cockpit .pm-inline-field{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--pm-muted)}#plugin-pm-cockpit .pm-inline-field input,#plugin-pm-cockpit .pm-inline-field select{font-size:13px;padding:4px 6px;border:1px solid var(--pm-border);border-radius:5px;color:var(--pm-text);background:#fff}#plugin-pm-cockpit .pm-decisions{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}#plugin-pm-cockpit .pm-decision-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#plugin-pm-cockpit .pm-decision-text{flex:1 1 260px}#plugin-pm-cockpit .pm-decision-row input{font-size:13px;padding:6px 8px;border:1px solid var(--pm-border);border-radius:6px;color:var(--pm-text)}#plugin-pm-cockpit .pm-report-actions{display:flex;gap:8px;align-items:center;margin:12px 0;flex-wrap:wrap}#plugin-pm-cockpit .pm-report-preview{background:#0f172a;color:#e5e7eb;padding:14px 16px;border-radius:8px;font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-x:auto;font-family:SF Mono,Menlo,Consolas,monospace}#plugin-pm-cockpit .pm-notice{background:#e7f6ea;color:#14532d;border:1px solid #b7e0c0;padding:8px 12px;border-radius:8px;margin-bottom:12px;font-size:13px;cursor:pointer}#plugin-pm-cockpit .pm-modal-backdrop{position:fixed;inset:0;z-index:1000;background:#0f172a73;display:flex;align-items:center;justify-content:center;padding:20px}#plugin-pm-cockpit .pm-modal{width:100%;max-width:560px;max-height:calc(100vh - 40px);overflow:auto;background:#fff;border-radius:12px;padding:18px 20px;box-shadow:0 24px 64px #00000040}#plugin-pm-cockpit .pm-modal-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}#plugin-pm-cockpit .pm-modal-head h3{margin:0;font-size:16px}#plugin-pm-cockpit .pm-field{display:flex;flex-direction:column;gap:4px;margin-bottom:10px;font-size:12px;color:var(--pm-muted)}#plugin-pm-cockpit .pm-field input,#plugin-pm-cockpit .pm-field select,#plugin-pm-cockpit .pm-field textarea{font-size:14px;padding:7px 9px;border:1px solid var(--pm-border);border-radius:6px;color:var(--pm-text);font-family:inherit}#plugin-pm-cockpit .pm-field-row{display:flex;gap:10px;flex-wrap:wrap}#plugin-pm-cockpit .pm-field-row .pm-field{flex:1 1 120px}#plugin-pm-cockpit .pm-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}@media print{#plugin-pm-cockpit .pm-header-side,#plugin-pm-cockpit .pm-tabs,#plugin-pm-cockpit .pm-decisions,#plugin-pm-cockpit .pm-report-actions,#plugin-pm-cockpit .pm-section-head,#plugin-pm-cockpit .pm-notice{display:none!important}#plugin-pm-cockpit .pm-app{background:#fff;padding:0}#plugin-pm-cockpit .pm-body{border:0;padding:0}#plugin-pm-cockpit .pm-report-preview{background:#fff;color:#111;padding:0;font-size:12px}}#plugin-pm-cockpit .pm-title{font-size:22px;font-weight:700;cursor:text;display:inline-block;padding:4px 6px;margin:0 0 0 -6px;border:1px solid transparent;border-radius:6px}#plugin-pm-cockpit .pm-title:hover{border-color:var(--pm-border);background:var(--pm-card)}#plugin-pm-cockpit .pm-tab-hint{color:var(--pm-muted);font-size:12.5px;margin:-8px 0 8px}#plugin-pm-cockpit .pm-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--pm-muted);margin:0 0 12px}#plugin-pm-cockpit .pm-menu-wrap{position:relative}#plugin-pm-cockpit .pm-btn-icon{font-size:18px;line-height:1;padding:6px 10px}#plugin-pm-cockpit .pm-menu-pop{position:absolute;right:0;top:calc(100% + 6px);background:#fff;border:1px solid var(--pm-border);border-radius:8px;box-shadow:0 8px 24px #0000001f;min-width:160px;padding:4px;z-index:50;display:flex;flex-direction:column}#plugin-pm-cockpit .pm-menu-item{text-align:left;border:0;background:transparent;padding:8px 10px;font-size:13px;color:var(--pm-text);cursor:pointer;border-radius:6px}#plugin-pm-cockpit .pm-menu-item:hover{background:#eef1f4}#plugin-pm-cockpit .pm-disclosure{position:relative}#plugin-pm-cockpit .pm-disclosure summary{list-style:none}#plugin-pm-cockpit .pm-disclosure summary::-webkit-details-marker{display:none}#plugin-pm-cockpit .pm-disclosure-body{position:absolute;right:0;top:calc(100% + 6px);background:#fff;border:1px solid var(--pm-border);border-radius:8px;padding:10px 12px;box-shadow:0 8px 24px #0000001f;z-index:50;white-space:nowrap}#plugin-pm-cockpit .pm-guide h3{margin:6px 0 8px;font-size:17px}#plugin-pm-cockpit .pm-guide-steps{display:flex;gap:5px;margin-bottom:10px}#plugin-pm-cockpit .pm-guide-dot{width:6px;height:6px;border-radius:999px;background:#d1d5db}#plugin-pm-cockpit .pm-guide-dot.is-active{background:var(--pm-primary)}#plugin-pm-cockpit .pm-guide-body{white-space:pre-line;color:#374151;font-size:14px;line-height:1.55;min-height:110px;margin:0}@media (hover: hover){#plugin-pm-cockpit .pm-th-actions,#plugin-pm-cockpit .pm-row-actions{opacity:0;transition:opacity .12s ease}#plugin-pm-cockpit th:hover>.pm-th-actions,#plugin-pm-cockpit tr:hover>.pm-row-actions,#plugin-pm-cockpit .pm-th-actions:focus-within,#plugin-pm-cockpit .pm-row-actions:focus-within{opacity:1}}", it = "1.1.0", lt = {
  version: it
};
let C = null, M = null, R = null;
const pt = (t) => {
  const n = t.querySelector(`#${L}`);
  if (n) return n;
  const a = document.createElement("div");
  return a.id = L, t.appendChild(a), a;
}, ct = (t) => {
  if (R) return;
  R = document.createElement("style"), R.id = `${L}-style`, R.textContent = ot;
  const n = t.getRootNode();
  (n instanceof ShadowRoot ? n : document.head).appendChild(R);
}, dt = {
  id: ge,
  name: "PM Cockpit",
  version: lt.version,
  mount(t, n) {
    ct(t);
    const a = pt(t);
    M = a, C && C.unmount(), C = Se(a), C.render(
      /* @__PURE__ */ e.createElement(e.StrictMode, null, /* @__PURE__ */ e.createElement(qe, { context: n }))
    );
  },
  unmount(t) {
    C && (C.unmount(), C = null), M && (M.replaceChildren(), M = null);
    const n = t.querySelector(`#${L}`);
    n && n.replaceChildren(), R && (R.remove(), R = null);
  }
};
export {
  dt as default
};
//# sourceMappingURL=plugin.js.map
