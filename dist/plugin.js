import e, { useState as y, useRef as U, useEffect as Y, useMemo as ne } from "react";
import { createRoot as ge } from "react-dom/client";
function fe(t = /* @__PURE__ */ new Date()) {
  const n = t.getFullYear(), r = String(t.getMonth() + 1).padStart(2, "0"), o = String(t.getDate()).padStart(2, "0");
  return `${n}-${r}-${o}`;
}
function z(t) {
  const [n, r, o] = t.split("-").map((i) => Number(i));
  return Date.UTC(n || 1970, (r || 1) - 1, o || 1);
}
function O(t, n) {
  return Math.round((z(n) - z(t)) / 864e5);
}
function ae(t, n, r, o = 7) {
  if (t === "done") return "green";
  if (t === "blocked") return "red";
  if (t === "at_risk") return "amber";
  if (n) {
    const i = O(n, r);
    if (i > 0)
      return i > o ? "red" : "amber";
  }
  return "green";
}
function re(t, n, r = 7) {
  return ae(t.status, t.date, n, r);
}
function W(t, n, r = 7) {
  return ae(t.status, t.date, n, r);
}
const H = { green: 1, amber: 2, red: 3 };
function K(t) {
  return t.length === 0 ? "green" : t.reduce((n, r) => H[r] > H[n] ? r : n, "green");
}
function oe(t, n, r = t.ragThresholdDays) {
  return t.gates.length > 0 ? K(t.gates.map((o) => W(o, n, r))) : K(t.cells.map((o) => re(o, n, r)));
}
const le = "pm-cockpit", _ = `plugin-${le}`, F = "state", V = "1.0.0", J = {
  not_started: "未開始",
  on_track: "進行中",
  at_risk: "有風險",
  blocked: "阻塞",
  done: "完成"
}, G = {
  green: "🟢",
  amber: "🟡",
  red: "🔴"
}, be = {
  green: "Green",
  amber: "Amber",
  red: "Red"
}, L = {
  risk: "風險",
  assumption: "假設",
  issue: "問題",
  dependency: "依賴"
}, I = {
  open: "開放",
  in_progress: "處理中",
  mitigated: "已緩解",
  closed: "已關閉"
}, ie = ["not_started", "on_track", "at_risk", "blocked", "done"], pe = ["risk", "assumption", "issue", "dependency"], ce = ["open", "in_progress", "mitigated", "closed"];
function he(t) {
  const n = new Date(t), r = n.getUTCFullYear(), o = String(n.getUTCMonth() + 1).padStart(2, "0"), i = String(n.getUTCDate()).padStart(2, "0");
  return `${r}-${o}-${i}`;
}
function M(t, n) {
  return he(z(t) + n * 864e5);
}
function P(t) {
  const r = (new Date(z(t)).getUTCDay() + 6) % 7;
  return M(t, -r);
}
function se(t) {
  const n = P(t);
  return { start: n, end: M(n, 6) };
}
function R(t) {
  return Math.max(1, Math.min(5, t.impact)) * Math.max(1, Math.min(5, t.probability));
}
function me(t, n = 5) {
  return t.filter((r) => r.type === "risk" && (r.status === "open" || r.status === "in_progress")).slice().sort((r, o) => R(o) - R(r)).slice(0, n);
}
function xe(t) {
  return t ? t.slice(0, 10) : "";
}
function j(t, n, r) {
  const o = xe(t);
  return o !== "" && o >= n && o <= r;
}
function q(t) {
  return `${G[t]} ${be[t]}`;
}
function Ee(t, n, r = (/* @__PURE__ */ new Date()).toISOString()) {
  const { start: o, end: i } = se(n), b = M(i, 1), s = M(b, 6), E = i, w = oe(t, E, t.ragThresholdDays), u = new Map(t.flows.map((l) => [l.id, l.name])), h = new Map(t.stages.map((l) => [l.id, l.name])), c = [];
  c.push("# PM Cockpit — Weekly Status"), c.push(""), c.push(`**Project:** ${t.projectName}`), c.push(`**Week:** ${o} – ${i}`), c.push(`**Generated:** ${r.slice(0, 10)}`), c.push(""), c.push(`## Overall RAG: ${q(w)}`), c.push(""), c.push("## Milestones"), c.push(""), c.push("| Gate | Planned | Days | RAG | Checklist |"), c.push("| --- | --- | --- | --- | --- |");
  for (const l of t.gates) {
    const a = O(E, l.date), d = a >= 0 ? `+${a}` : `${a} (overdue)`, k = l.items.filter((S) => S.done).length;
    c.push(
      `| ${l.name} | ${l.date || "—"} | ${d} | ${q(
        W(l, E, t.ragThresholdDays)
      )} | ${k}/${l.items.length} |`
    );
  }
  t.gates.length === 0 && c.push("| — | — | — | — | — |"), c.push("");
  const m = t.cells.filter((l) => j(l.completedAt, o, i));
  if (c.push("## Done this week"), c.push(""), m.length === 0 && !t.raids.some((l) => j(l.closedAt, o, i)))
    c.push("- (none)");
  else {
    for (const l of m) {
      const a = l.owner ? ` — ${l.owner}` : "";
      c.push(`- ${u.get(l.flowId) ?? l.flowId} / ${h.get(l.stageId) ?? l.stageId}${a}`);
    }
    for (const l of t.raids.filter((a) => j(a.closedAt, o, i)))
      c.push(`- RAID closed: ${l.title}`);
  }
  c.push(""), c.push("## Next week"), c.push("");
  const g = t.cells.filter(
    (l) => l.status !== "done" && l.date && l.date >= b && l.date <= s
  ), f = t.gates.filter((l) => l.date >= b && l.date <= s);
  if (g.length === 0 && f.length === 0)
    c.push("- (none)");
  else {
    for (const l of g) {
      const a = l.owner ? ` — ${l.owner}` : "";
      c.push(
        `- ${u.get(l.flowId) ?? l.flowId} / ${h.get(l.stageId) ?? l.stageId} (due ${l.date})${a}`
      );
    }
    for (const l of f)
      c.push(`- Gate: ${l.name} (${l.date})`);
  }
  if (c.push(""), c.push("## Decisions needed"), c.push(""), t.decisions.length === 0)
    c.push("- (none)");
  else
    for (const l of t.decisions) {
      const a = [l.owner, l.dueDate ? `due ${l.dueDate}` : ""].filter(Boolean).join(", ");
      c.push(`- [ ] ${l.text}${a ? ` (${a})` : ""}`);
    }
  c.push("");
  const p = me(t.raids, 5);
  return c.push("## Top 5 risks"), c.push(""), p.length === 0 ? c.push("(none)") : (c.push("| # | Risk | Score | Owner | Response |"), c.push("| --- | --- | --- | --- | --- |"), p.forEach((l, a) => {
    c.push(
      `| ${a + 1} | ${l.title || "(untitled)"} | ${R(l)} | ${l.owner || "—"} | ${l.response || "—"} |`
    );
  })), c.push(""), c.join(`
`);
}
const Q = [
  { id: "outbound", name: "Outbound" },
  { id: "inbound", name: "Inbound" },
  { id: "refund", name: "Refund / Return" },
  { id: "inventory", name: "Inventory Migration" },
  { id: "erp", name: "ERP Interface" },
  { id: "rf", name: "RF / Label" },
  { id: "training", name: "Training" },
  { id: "cutover", name: "Cutover" }
], X = [
  { id: "design", name: "Design" },
  { id: "config", name: "Config" },
  { id: "sit", name: "SIT" },
  { id: "uat", name: "UAT" },
  { id: "signoff", name: "Sign-off" }
];
function C(t, n) {
  return n.map((r, o) => ({ id: `${t}-${o + 1}`, text: r, done: !1 }));
}
const ke = [
  {
    id: "g1",
    name: "G1 Design freeze",
    date: "2026-12-31",
    status: "on_track",
    updatedAt: "",
    items: C("g1", [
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
    items: C("g2", [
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
    items: C("g3", [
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
    items: C("g4", [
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
    items: C("g5", [
      "Production cutover completed",
      "Post-go-live verification passed",
      "Hypercare started",
      "Handover to support completed"
    ])
  }
];
function we(t, n) {
  return t === "outbound" ? ["design", "config", "sit", "uat"].includes(n) ? "done" : "not_started" : (t === "inbound" || t === "refund") && n === "design" ? "on_track" : "not_started";
}
function Z(t = (/* @__PURE__ */ new Date()).toISOString()) {
  const n = [];
  for (const i of Q)
    for (const b of X) {
      const s = we(i.id, b.id);
      n.push({
        flowId: i.id,
        stageId: b.id,
        status: s,
        owner: "",
        date: "",
        note: "",
        completedAt: s === "done" ? t : null,
        updatedAt: t
      });
    }
  const r = [], o = [];
  return {
    schemaVersion: 1,
    projectName: "EWM Upgrade — MARC → SAP EWM",
    flows: Q.map((i) => ({ ...i })),
    stages: X.map((i) => ({ ...i })),
    cells: n,
    gates: ke.map((i) => ({
      ...i,
      updatedAt: t,
      items: i.items.map((b) => ({ ...b }))
    })),
    raids: r,
    decisions: o,
    ragThresholdDays: 7,
    updatedAt: t
  };
}
const ye = ["not_started", "on_track", "at_risk", "blocked", "done"], ve = ["risk", "assumption", "issue", "dependency"], Ne = ["open", "in_progress", "mitigated", "closed"];
function v(t) {
  return typeof t == "object" && t !== null && !Array.isArray(t);
}
function x(t, n = "") {
  return typeof t == "string" ? t : n;
}
function de(t) {
  return ye.includes(t) ? t : "not_started";
}
function Se(t) {
  return ve.includes(t) ? t : "risk";
}
function Ae(t) {
  return Ne.includes(t) ? t : "open";
}
function ee(t, n) {
  const r = Number(t);
  return Number.isFinite(r) ? Math.min(5, Math.max(1, Math.round(r))) : n;
}
function Re(t) {
  let n = t;
  for (let r = 0; r < 5; r += 1) {
    if (!v(n)) return n;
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
function T(t, n, r = (/* @__PURE__ */ new Date()).toISOString()) {
  return {
    flowId: t,
    stageId: n,
    status: "not_started",
    owner: "",
    date: "",
    note: "",
    completedAt: null,
    updatedAt: r
  };
}
function Ce(t, n, r, o) {
  const i = /* @__PURE__ */ new Map();
  for (const s of r)
    i.set(`${s.flowId}::${s.stageId}`, s);
  const b = [];
  for (const s of t)
    for (const E of n) {
      const w = `${s.id}::${E.id}`;
      b.push(i.get(w) ?? T(s.id, E.id, o));
    }
  return b;
}
function $e(t, n) {
  if (!v(t)) return null;
  const r = x(t.id).trim() || `flow-${n + 1}`, o = x(t.name).trim() || `Flow ${n + 1}`;
  return { id: r, name: o };
}
function De(t, n) {
  if (!v(t)) return null;
  const r = x(t.id).trim() || `stage-${n + 1}`, o = x(t.name).trim() || `Stage ${n + 1}`;
  return { id: r, name: o };
}
function Ie(t, n) {
  if (!v(t)) return null;
  const r = x(t.flowId), o = x(t.stageId);
  if (!r || !o) return null;
  const i = de(t.status), b = i === "done" ? x(t.completedAt) || n : null;
  return {
    flowId: r,
    stageId: o,
    status: i,
    owner: x(t.owner),
    date: x(t.date),
    note: x(t.note),
    completedAt: b,
    updatedAt: x(t.updatedAt, n)
  };
}
function Te(t, n) {
  return v(t) ? {
    id: x(t.id).trim() || `item-${n + 1}`,
    text: x(t.text),
    done: !!t.done
  } : null;
}
function ze(t, n, r) {
  if (!v(t)) return null;
  const o = Array.isArray(t.items) ? t.items.map((i, b) => Te(i, b)).filter(Boolean) : [];
  return {
    id: x(t.id).trim() || `gate-${n + 1}`,
    name: x(t.name).trim() || `Gate ${n + 1}`,
    date: x(t.date),
    status: de(t.status),
    items: o,
    updatedAt: x(t.updatedAt, r)
  };
}
function _e(t, n, r) {
  if (!v(t)) return null;
  const o = Ae(t.status);
  return {
    id: x(t.id).trim() || `raid-${n + 1}`,
    type: Se(t.type),
    title: x(t.title),
    description: x(t.description),
    impact: ee(t.impact, 3),
    probability: ee(t.probability, 3),
    response: x(t.response),
    owner: x(t.owner),
    status: o,
    dueDate: x(t.dueDate),
    createdAt: x(t.createdAt, r),
    updatedAt: x(t.updatedAt, r),
    closedAt: o === "closed" ? x(t.closedAt) || r : null
  };
}
function Me(t, n) {
  return v(t) ? {
    id: x(t.id).trim() || `decision-${n + 1}`,
    text: x(t.text),
    owner: x(t.owner),
    dueDate: x(t.dueDate)
  } : null;
}
function te(t) {
  const n = Re(t);
  if (!v(n)) return null;
  const r = n.flows, o = n.stages;
  if (!Array.isArray(r) || !Array.isArray(o)) return null;
  const i = (/* @__PURE__ */ new Date()).toISOString(), b = x(n.updatedAt, i), s = r.map((a, d) => $e(a, d)).filter((a) => a !== null), E = o.map((a, d) => De(a, d)).filter((a) => a !== null);
  if (s.length === 0 || E.length === 0) return null;
  const u = (Array.isArray(n.cells) ? n.cells : []).map((a) => Ie(a, i)).filter((a) => a !== null), c = (Array.isArray(n.gates) ? n.gates : []).map((a, d) => ze(a, d, i)).filter((a) => a !== null), g = (Array.isArray(n.raids) ? n.raids : []).map((a, d) => _e(a, d, i)).filter((a) => a !== null), p = (Array.isArray(n.decisions) ? n.decisions : []).map((a, d) => Me(a, d)).filter((a) => a !== null), l = Number(n.ragThresholdDays);
  return {
    schemaVersion: 1,
    projectName: x(n.projectName).trim() || "EWM Upgrade",
    flows: s,
    stages: E,
    cells: Ce(s, E, u, i),
    gates: c,
    raids: g,
    decisions: p,
    ragThresholdDays: Number.isFinite(l) && l > 0 ? l : 7,
    updatedAt: b
  };
}
function $(t) {
  return `${t}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
function Oe() {
  const t = (/* @__PURE__ */ new Date()).toISOString();
  return {
    id: $("raid"),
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
function Ge() {
  return { id: $("decision"), text: "", owner: "", dueDate: "" };
}
function Ue({ context: t }) {
  const [n, r] = y(null), [o, i] = y("board"), b = U(!1), s = U(!0), E = U(null), [w, u] = y("");
  Y(() => {
    let a = !1;
    return (async () => {
      try {
        const d = await t.storage.get(F);
        if (a) return;
        const k = te(d);
        if (k)
          r(k);
        else {
          const S = Z();
          r(S), await t.storage.save(F, S, V);
        }
      } catch (d) {
        console.error("[pm-cockpit] restore failed", d), a || r(Z());
      } finally {
        a || (b.current = !0, s.current = !0);
      }
    })(), () => {
      a = !0;
    };
  }, [t]), Y(() => {
    if (!b.current || !n) return;
    if (s.current) {
      s.current = !1;
      return;
    }
    const a = window.setTimeout(() => {
      t.storage.save(F, n, V).catch((d) => {
        console.error("[pm-cockpit] save failed", d);
      });
    }, 300);
    return () => window.clearTimeout(a);
  }, [n, t]);
  const h = (a) => {
    r((d) => d && { ...a(d), updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
  };
  if (!n)
    return /* @__PURE__ */ e.createElement("div", { className: "pm-app" }, /* @__PURE__ */ e.createElement("div", { className: "pm-loading" }, "載入中…"));
  const c = fe(), m = n.ragThresholdDays, g = oe(n, c, m), f = n.gates.filter((a) => a.date >= c).slice().sort((a, d) => a.date.localeCompare(d.date))[0];
  function p() {
    if (!n) return;
    const a = new Blob([JSON.stringify(n, null, 2)], { type: "application/json" }), d = URL.createObjectURL(a), k = document.createElement("a");
    k.href = d, k.download = `pm-cockpit-backup-${c}.json`, k.click(), URL.revokeObjectURL(d);
  }
  async function l(a) {
    try {
      const d = await a.text(), k = JSON.parse(d), S = te(k);
      if (!S) {
        window.alert("匯入失敗：檔案格式不正確。");
        return;
      }
      if (!window.confirm("匯入會取代現有所有資料，確定？")) return;
      r(S), u("已匯入備份。");
    } catch {
      window.alert("匯入失敗：不是有效的 JSON。");
    }
  }
  return /* @__PURE__ */ e.createElement("div", { className: "pm-app" }, /* @__PURE__ */ e.createElement("header", { className: "pm-header" }, /* @__PURE__ */ e.createElement("div", { className: "pm-header-main" }, /* @__PURE__ */ e.createElement(
    "input",
    {
      className: "pm-title-input",
      "aria-label": "Project name",
      value: n.projectName,
      onChange: (a) => h((d) => ({ ...d, projectName: a.target.value }))
    }
  ), /* @__PURE__ */ e.createElement("div", { className: "pm-sub" }, f ? /* @__PURE__ */ e.createElement(e.Fragment, null, "下一個 gate：", /* @__PURE__ */ e.createElement("strong", null, f.name), " · ", f.date, " ·", " ", O(c, f.date), " 日後") : "未有即將到期嘅 gate")), /* @__PURE__ */ e.createElement("div", { className: "pm-header-side" }, /* @__PURE__ */ e.createElement("span", { className: `pm-rag-badge pm-rag-${g}`, title: "Overall RAG" }, G[g], " ", g.toUpperCase()), /* @__PURE__ */ e.createElement("div", { className: "pm-toolbar" }, /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: p }, "匯出 JSON"), /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-btn",
      onClick: () => E.current?.click()
    },
    "匯入 JSON"
  ), /* @__PURE__ */ e.createElement(
    "input",
    {
      ref: E,
      type: "file",
      accept: "application/json,.json",
      hidden: !0,
      onChange: (a) => {
        const d = a.target.files?.[0];
        d && l(d), a.target.value = "";
      }
    }
  )))), /* @__PURE__ */ e.createElement("nav", { className: "pm-tabs", role: "tablist" }, [
    ["board", "Flow Board"],
    ["gates", "Gates"],
    ["raid", "RAID Log"],
    ["report", "Weekly Report"]
  ].map(([a, d]) => /* @__PURE__ */ e.createElement(
    "button",
    {
      key: a,
      type: "button",
      role: "tab",
      "aria-selected": o === a,
      className: `pm-tab ${o === a ? "is-active" : ""}`,
      onClick: () => i(a)
    },
    d
  ))), w && /* @__PURE__ */ e.createElement("div", { className: "pm-notice", onClick: () => u("") }, w), /* @__PURE__ */ e.createElement("main", { className: "pm-body" }, o === "board" && /* @__PURE__ */ e.createElement(Fe, { state: n, today: c, update: h }), o === "gates" && /* @__PURE__ */ e.createElement(Le, { state: n, today: c, update: h }), o === "raid" && /* @__PURE__ */ e.createElement(Pe, { state: n, update: h }), o === "report" && /* @__PURE__ */ e.createElement(We, { state: n, update: h, today: c })));
}
function Fe({
  state: t,
  today: n,
  update: r
}) {
  const [o, i] = y(null), b = ne(
    () => new Map(t.cells.map((p) => [`${p.flowId}::${p.stageId}`, p])),
    [t.cells]
  ), s = t.ragThresholdDays;
  function E() {
    const p = window.prompt("新 Flow 名稱");
    if (!p || !p.trim()) return;
    const l = $("flow");
    r((a) => ({
      ...a,
      flows: [...a.flows, { id: l, name: p.trim() }],
      cells: [...a.cells, ...a.stages.map((d) => T(l, d.id))]
    }));
  }
  function w(p, l) {
    const a = window.prompt("Flow 名稱", l);
    !a || !a.trim() || r((d) => ({
      ...d,
      flows: d.flows.map((k) => k.id === p ? { ...k, name: a.trim() } : k)
    }));
  }
  function u(p, l) {
    window.confirm(`刪除 flow「${l}」及其所有 cell？`) && r((a) => ({
      ...a,
      flows: a.flows.filter((d) => d.id !== p),
      cells: a.cells.filter((d) => d.flowId !== p)
    }));
  }
  function h() {
    const p = window.prompt("新 Stage 名稱");
    if (!p || !p.trim()) return;
    const l = $("stage");
    r((a) => ({
      ...a,
      stages: [...a.stages, { id: l, name: p.trim() }],
      cells: [...a.cells, ...a.flows.map((d) => T(d.id, l))]
    }));
  }
  function c(p, l) {
    const a = window.prompt("Stage 名稱", l);
    !a || !a.trim() || r((d) => ({
      ...d,
      stages: d.stages.map(
        (k) => k.id === p ? { ...k, name: a.trim() } : k
      )
    }));
  }
  function m(p, l) {
    window.confirm(`刪除 stage「${l}」及其所有 cell？`) && r((a) => ({
      ...a,
      stages: a.stages.filter((d) => d.id !== p),
      cells: a.cells.filter((d) => d.stageId !== p)
    }));
  }
  function g(p) {
    r((l) => {
      const a = (/* @__PURE__ */ new Date()).toISOString();
      return {
        ...l,
        cells: l.cells.map((d) => {
          if (d.flowId !== p.flowId || d.stageId !== p.stageId) return d;
          const k = { ...p, updatedAt: a };
          return p.status === "done" && d.status !== "done" && (k.completedAt = a), p.status !== "done" && (k.completedAt = null), k;
        })
      };
    }), i(null);
  }
  const f = o ? b.get(`${o.flowId}::${o.stageId}`) ?? null : null;
  return /* @__PURE__ */ e.createElement("section", null, /* @__PURE__ */ e.createElement("div", { className: "pm-section-head" }, /* @__PURE__ */ e.createElement("h2", null, "Flow Readiness Board"), /* @__PURE__ */ e.createElement("div", { className: "pm-toolbar" }, /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: E }, "+ Flow"), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: h }, "+ Stage"))), /* @__PURE__ */ e.createElement("div", { className: "pm-matrix-wrap" }, /* @__PURE__ */ e.createElement("table", { className: "pm-matrix" }, /* @__PURE__ */ e.createElement("thead", null, /* @__PURE__ */ e.createElement("tr", null, /* @__PURE__ */ e.createElement("th", { className: "pm-matrix-corner" }, "Flow"), t.stages.map((p) => /* @__PURE__ */ e.createElement("th", { key: p.id }, /* @__PURE__ */ e.createElement("span", null, p.name), /* @__PURE__ */ e.createElement("span", { className: "pm-th-actions" }, /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-icon-btn",
      title: "改名",
      onClick: () => c(p.id, p.name)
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
      onClick: () => w(p.id, p.name)
    },
    "✎"
  ), /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-icon-btn",
      title: "刪除",
      onClick: () => u(p.id, p.name)
    },
    "✕"
  ))), t.stages.map((l) => {
    const a = b.get(`${p.id}::${l.id}`) ?? T(p.id, l.id), d = re(a, n, s);
    return /* @__PURE__ */ e.createElement("td", { key: l.id, className: "pm-matrix-cell" }, /* @__PURE__ */ e.createElement(
      "button",
      {
        type: "button",
        className: `pm-cell-btn pm-rag-${d}`,
        onClick: () => i({ flowId: p.id, stageId: l.id }),
        title: a.note || void 0
      },
      /* @__PURE__ */ e.createElement("span", { className: "pm-cell-rag" }, G[d]),
      /* @__PURE__ */ e.createElement("span", { className: "pm-cell-status" }, J[a.status]),
      a.owner && /* @__PURE__ */ e.createElement("span", { className: "pm-cell-owner" }, a.owner),
      a.date && /* @__PURE__ */ e.createElement("span", { className: "pm-cell-date" }, a.date)
    ));
  })))))), o && f && /* @__PURE__ */ e.createElement(
    je,
    {
      cell: f,
      title: `${t.flows.find((p) => p.id === o.flowId)?.name ?? o.flowId} / ${t.stages.find((p) => p.id === o.stageId)?.name ?? o.stageId}`,
      onSave: g,
      onClose: () => i(null)
    }
  ));
}
function je({
  cell: t,
  title: n,
  onSave: r,
  onClose: o
}) {
  const [i, b] = y(t);
  return /* @__PURE__ */ e.createElement(ue, { title: n, onClose: o }, /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "狀態"), /* @__PURE__ */ e.createElement(
    "select",
    {
      value: i.status,
      onChange: (s) => b({ ...i, status: s.target.value })
    },
    ie.map((s) => /* @__PURE__ */ e.createElement("option", { key: s, value: s }, J[s]))
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Owner"), /* @__PURE__ */ e.createElement(
    "input",
    {
      value: i.owner,
      onChange: (s) => b({ ...i, owner: s.target.value }),
      placeholder: "例如：Kay"
    }
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "目標日期"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "date",
      value: i.date,
      onChange: (s) => b({ ...i, date: s.target.value })
    }
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "備註"), /* @__PURE__ */ e.createElement(
    "textarea",
    {
      rows: 3,
      value: i.note,
      onChange: (s) => b({ ...i, note: s.target.value })
    }
  )), /* @__PURE__ */ e.createElement("div", { className: "pm-modal-actions" }, /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: o }, "取消"), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn pm-btn-primary", onClick: () => r(i) }, "儲存")));
}
function Le({
  state: t,
  today: n,
  update: r
}) {
  const o = t.ragThresholdDays;
  function i(u, h) {
    r((c) => ({
      ...c,
      gates: c.gates.map(
        (m) => m.id === u ? { ...m, ...h, updatedAt: (/* @__PURE__ */ new Date()).toISOString() } : m
      )
    }));
  }
  function b(u, h, c) {
    i(u.id, {
      items: u.items.map((m) => m.id === h ? { ...m, done: c } : m)
    });
  }
  function s(u, h, c) {
    i(u.id, {
      items: u.items.map((m) => m.id === h ? { ...m, text: c } : m)
    });
  }
  function E(u, h) {
    i(u.id, { items: u.items.filter((c) => c.id !== h) });
  }
  function w(u) {
    const h = window.prompt("新 checklist 項目");
    !h || !h.trim() || i(u.id, {
      items: [...u.items, { id: $("item"), text: h.trim(), done: !1 }]
    });
  }
  return /* @__PURE__ */ e.createElement("section", null, /* @__PURE__ */ e.createElement("div", { className: "pm-section-head" }, /* @__PURE__ */ e.createElement("h2", null, "Gates / Milestones"), /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "過期 threshold（日）"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "number",
      min: 1,
      max: 60,
      value: o,
      onChange: (u) => {
        const h = Number(u.target.value);
        Number.isFinite(h) && h > 0 && r((c) => ({ ...c, ragThresholdDays: Math.round(h) }));
      }
    }
  ))), /* @__PURE__ */ e.createElement("div", { className: "pm-gates" }, t.gates.map((u) => {
    const h = W(u, n, o), c = O(n, u.date), m = u.items.filter((g) => g.done).length;
    return /* @__PURE__ */ e.createElement("article", { key: u.id, className: `pm-gate-card pm-rag-border-${h}` }, /* @__PURE__ */ e.createElement("div", { className: "pm-gate-head" }, /* @__PURE__ */ e.createElement(
      "input",
      {
        className: "pm-gate-name",
        value: u.name,
        "aria-label": "Gate name",
        onChange: (g) => i(u.id, { name: g.target.value })
      }
    ), /* @__PURE__ */ e.createElement("span", { className: `pm-rag-badge pm-rag-${h}` }, G[h])), /* @__PURE__ */ e.createElement("div", { className: "pm-gate-meta" }, /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "日期"), /* @__PURE__ */ e.createElement(
      "input",
      {
        type: "date",
        value: u.date,
        onChange: (g) => i(u.id, { date: g.target.value })
      }
    )), /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "狀態"), /* @__PURE__ */ e.createElement(
      "select",
      {
        value: u.status,
        onChange: (g) => i(u.id, { status: g.target.value })
      },
      ie.map((g) => /* @__PURE__ */ e.createElement("option", { key: g, value: g }, J[g]))
    )), /* @__PURE__ */ e.createElement("span", { className: "pm-countdown" }, c >= 0 ? `${c} 日後` : `已過期 ${Math.abs(c)} 日`), /* @__PURE__ */ e.createElement("span", { className: "pm-checklist-count" }, m, "/", u.items.length)), /* @__PURE__ */ e.createElement("div", { className: "pm-checklist" }, u.items.map((g) => /* @__PURE__ */ e.createElement("div", { key: g.id, className: "pm-check-row" }, /* @__PURE__ */ e.createElement(
      "input",
      {
        type: "checkbox",
        checked: g.done,
        onChange: (f) => b(u, g.id, f.target.checked)
      }
    ), /* @__PURE__ */ e.createElement(
      "input",
      {
        className: "pm-check-text",
        value: g.text,
        onChange: (f) => s(u, g.id, f.target.value)
      }
    ), /* @__PURE__ */ e.createElement(
      "button",
      {
        type: "button",
        className: "pm-icon-btn",
        title: "刪除",
        onClick: () => E(u, g.id)
      },
      "✕"
    ))), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn pm-btn-small", onClick: () => w(u) }, "+ 新增項目")));
  })));
}
function B(t) {
  return t <= 6 ? "pm-score-low" : t <= 12 ? "pm-score-med" : "pm-score-high";
}
function Pe({
  state: t,
  update: n
}) {
  const [r, o] = y("all"), [i, b] = y("all"), [s, E] = y(null), w = me(t.raids, 5), u = t.raids.filter(
    (m) => (r === "all" || m.type === r) && (i === "all" || m.status === i)
  );
  function h(m) {
    n((g) => {
      const f = (/* @__PURE__ */ new Date()).toISOString(), p = {
        ...m,
        updatedAt: f,
        closedAt: m.status === "closed" ? m.closedAt ?? f : null
      }, l = g.raids.some((a) => a.id === m.id);
      return {
        ...g,
        raids: l ? g.raids.map((a) => a.id === m.id ? p : a) : [...g.raids, p]
      };
    }), E(null);
  }
  function c(m) {
    window.confirm("刪除此 RAID 項目？") && n((g) => ({ ...g, raids: g.raids.filter((f) => f.id !== m) }));
  }
  return /* @__PURE__ */ e.createElement("section", null, /* @__PURE__ */ e.createElement("div", { className: "pm-section-head" }, /* @__PURE__ */ e.createElement("h2", null, "RAID Log"), /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-btn pm-btn-primary",
      onClick: () => E(Oe())
    },
    "+ 新增"
  )), /* @__PURE__ */ e.createElement("h3", null, "Top 5 risks"), w.length === 0 ? /* @__PURE__ */ e.createElement("p", { className: "pm-muted" }, "未有 open Risk。") : /* @__PURE__ */ e.createElement("table", { className: "pm-table" }, /* @__PURE__ */ e.createElement("thead", null, /* @__PURE__ */ e.createElement("tr", null, /* @__PURE__ */ e.createElement("th", null, "#"), /* @__PURE__ */ e.createElement("th", null, "Risk"), /* @__PURE__ */ e.createElement("th", null, "Score"), /* @__PURE__ */ e.createElement("th", null, "Owner"), /* @__PURE__ */ e.createElement("th", null, "Status"))), /* @__PURE__ */ e.createElement("tbody", null, w.map((m, g) => {
    const f = R(m);
    return /* @__PURE__ */ e.createElement("tr", { key: m.id }, /* @__PURE__ */ e.createElement("td", null, g + 1), /* @__PURE__ */ e.createElement("td", null, m.title || "(untitled)"), /* @__PURE__ */ e.createElement("td", null, /* @__PURE__ */ e.createElement("span", { className: `pm-score ${B(f)}` }, f)), /* @__PURE__ */ e.createElement("td", null, m.owner || "—"), /* @__PURE__ */ e.createElement("td", null, I[m.status]));
  }))), /* @__PURE__ */ e.createElement("div", { className: "pm-filters" }, /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "類型"), /* @__PURE__ */ e.createElement(
    "select",
    {
      value: r,
      onChange: (m) => o(m.target.value)
    },
    /* @__PURE__ */ e.createElement("option", { value: "all" }, "全部"),
    pe.map((m) => /* @__PURE__ */ e.createElement("option", { key: m, value: m }, L[m]))
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "狀態"), /* @__PURE__ */ e.createElement(
    "select",
    {
      value: i,
      onChange: (m) => b(m.target.value)
    },
    /* @__PURE__ */ e.createElement("option", { value: "all" }, "全部"),
    ce.map((m) => /* @__PURE__ */ e.createElement("option", { key: m, value: m }, I[m]))
  ))), u.length === 0 ? /* @__PURE__ */ e.createElement("p", { className: "pm-muted" }, "未有項目。") : /* @__PURE__ */ e.createElement("table", { className: "pm-table" }, /* @__PURE__ */ e.createElement("thead", null, /* @__PURE__ */ e.createElement("tr", null, /* @__PURE__ */ e.createElement("th", null, "類型"), /* @__PURE__ */ e.createElement("th", null, "標題"), /* @__PURE__ */ e.createElement("th", null, "Score"), /* @__PURE__ */ e.createElement("th", null, "Owner"), /* @__PURE__ */ e.createElement("th", null, "狀態"), /* @__PURE__ */ e.createElement("th", null, "Due"), /* @__PURE__ */ e.createElement("th", null))), /* @__PURE__ */ e.createElement("tbody", null, u.map((m) => {
    const g = R(m);
    return /* @__PURE__ */ e.createElement("tr", { key: m.id }, /* @__PURE__ */ e.createElement("td", null, L[m.type]), /* @__PURE__ */ e.createElement("td", null, m.title || "(untitled)"), /* @__PURE__ */ e.createElement("td", null, /* @__PURE__ */ e.createElement("span", { className: `pm-score ${B(g)}` }, g)), /* @__PURE__ */ e.createElement("td", null, m.owner || "—"), /* @__PURE__ */ e.createElement("td", null, I[m.status]), /* @__PURE__ */ e.createElement("td", null, m.dueDate || "—"), /* @__PURE__ */ e.createElement("td", { className: "pm-row-actions" }, /* @__PURE__ */ e.createElement(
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
        onClick: () => c(m.id)
      },
      "✕"
    )));
  }))), s && /* @__PURE__ */ e.createElement(
    Be,
    {
      item: s,
      onSave: h,
      onClose: () => E(null)
    }
  ));
}
function Be({
  item: t,
  onSave: n,
  onClose: r
}) {
  const [o, i] = y(t), b = R(o);
  return /* @__PURE__ */ e.createElement(ue, { title: "RAID 項目", onClose: r }, /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "類型"), /* @__PURE__ */ e.createElement(
    "select",
    {
      value: o.type,
      onChange: (s) => i({ ...o, type: s.target.value })
    },
    pe.map((s) => /* @__PURE__ */ e.createElement("option", { key: s, value: s }, L[s]))
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "標題"), /* @__PURE__ */ e.createElement(
    "input",
    {
      value: o.title,
      onChange: (s) => i({ ...o, title: s.target.value })
    }
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "描述"), /* @__PURE__ */ e.createElement(
    "textarea",
    {
      rows: 3,
      value: o.description,
      onChange: (s) => i({ ...o, description: s.target.value })
    }
  )), /* @__PURE__ */ e.createElement("div", { className: "pm-field-row" }, /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Impact (1–5)"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "number",
      min: 1,
      max: 5,
      value: o.impact,
      onChange: (s) => i({ ...o, impact: Number(s.target.value) || 1 })
    }
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Probability (1–5)"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "number",
      min: 1,
      max: 5,
      value: o.probability,
      onChange: (s) => i({ ...o, probability: Number(s.target.value) || 1 })
    }
  )), /* @__PURE__ */ e.createElement("div", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Score"), /* @__PURE__ */ e.createElement("span", { className: `pm-score ${B(b)}` }, b))), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "對策 / Response"), /* @__PURE__ */ e.createElement(
    "textarea",
    {
      rows: 2,
      value: o.response,
      onChange: (s) => i({ ...o, response: s.target.value })
    }
  )), /* @__PURE__ */ e.createElement("div", { className: "pm-field-row" }, /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Owner"), /* @__PURE__ */ e.createElement(
    "input",
    {
      value: o.owner,
      onChange: (s) => i({ ...o, owner: s.target.value })
    }
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "狀態"), /* @__PURE__ */ e.createElement(
    "select",
    {
      value: o.status,
      onChange: (s) => i({ ...o, status: s.target.value })
    },
    ce.map((s) => /* @__PURE__ */ e.createElement("option", { key: s, value: s }, I[s]))
  )), /* @__PURE__ */ e.createElement("label", { className: "pm-field" }, /* @__PURE__ */ e.createElement("span", null, "Due date"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "date",
      value: o.dueDate,
      onChange: (s) => i({ ...o, dueDate: s.target.value })
    }
  ))), /* @__PURE__ */ e.createElement("div", { className: "pm-modal-actions" }, /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: r }, "取消"), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn pm-btn-primary", onClick: () => n(o) }, "儲存")));
}
function We({
  state: t,
  update: n,
  today: r
}) {
  const [o, i] = y(() => P(r)), [b, s] = y(""), E = se(o), w = ne(
    () => Ee(t, o, (/* @__PURE__ */ new Date()).toISOString()),
    [t, o]
  );
  function u(f, p) {
    n((l) => ({
      ...l,
      decisions: l.decisions.map(
        (a) => a.id === f ? { ...a, ...p } : a
      )
    }));
  }
  function h() {
    n((f) => ({ ...f, decisions: [...f.decisions, Ge()] }));
  }
  function c(f) {
    n((p) => ({
      ...p,
      decisions: p.decisions.filter((l) => l.id !== f)
    }));
  }
  async function m() {
    try {
      await navigator.clipboard.writeText(w), s("已複製到剪貼簿"), window.setTimeout(() => s(""), 2e3);
    } catch {
      s("複製失敗");
    }
  }
  function g() {
    const f = new Blob([w], { type: "text/markdown;charset=utf-8" }), p = URL.createObjectURL(f), l = document.createElement("a");
    l.href = p, l.download = `weekly-report-${E.start}.md`, l.click(), URL.revokeObjectURL(p);
  }
  return /* @__PURE__ */ e.createElement("section", null, /* @__PURE__ */ e.createElement("div", { className: "pm-section-head" }, /* @__PURE__ */ e.createElement("h2", null, "Weekly Report"), /* @__PURE__ */ e.createElement("label", { className: "pm-inline-field" }, /* @__PURE__ */ e.createElement("span", null, "星期（任何一日）"), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "date",
      value: o,
      onChange: (f) => {
        f.target.value && i(P(f.target.value));
      }
    }
  ))), /* @__PURE__ */ e.createElement("p", { className: "pm-muted" }, "報告範圍：", E.start, " – ", E.end, "（Mon–Sun）"), /* @__PURE__ */ e.createElement("h3", null, "Decisions needed"), /* @__PURE__ */ e.createElement("div", { className: "pm-decisions" }, t.decisions.length === 0 && /* @__PURE__ */ e.createElement("p", { className: "pm-muted" }, "未有項目。"), t.decisions.map((f) => /* @__PURE__ */ e.createElement("div", { key: f.id, className: "pm-decision-row" }, /* @__PURE__ */ e.createElement(
    "input",
    {
      className: "pm-decision-text",
      placeholder: "需要的決定",
      value: f.text,
      onChange: (p) => u(f.id, { text: p.target.value })
    }
  ), /* @__PURE__ */ e.createElement(
    "input",
    {
      placeholder: "Owner",
      value: f.owner,
      onChange: (p) => u(f.id, { owner: p.target.value })
    }
  ), /* @__PURE__ */ e.createElement(
    "input",
    {
      type: "date",
      value: f.dueDate,
      onChange: (p) => u(f.id, { dueDate: p.target.value })
    }
  ), /* @__PURE__ */ e.createElement(
    "button",
    {
      type: "button",
      className: "pm-icon-btn",
      title: "刪除",
      onClick: () => c(f.id)
    },
    "✕"
  ))), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn pm-btn-small", onClick: h }, "+ 新增決定")), /* @__PURE__ */ e.createElement("div", { className: "pm-report-actions" }, /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: () => void m() }, "複製 Markdown"), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: () => window.print() }, "列印"), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-btn", onClick: g }, "下載 .md"), b && /* @__PURE__ */ e.createElement("span", { className: "pm-muted" }, b)), /* @__PURE__ */ e.createElement("pre", { className: "pm-report-preview" }, w));
}
function ue({
  title: t,
  onClose: n,
  children: r
}) {
  return /* @__PURE__ */ e.createElement(
    "div",
    {
      className: "pm-modal-backdrop",
      onMouseDown: (o) => {
        o.target === o.currentTarget && n();
      }
    },
    /* @__PURE__ */ e.createElement("div", { className: "pm-modal", role: "dialog", "aria-modal": "true" }, /* @__PURE__ */ e.createElement("div", { className: "pm-modal-head" }, /* @__PURE__ */ e.createElement("h3", null, t), /* @__PURE__ */ e.createElement("button", { type: "button", className: "pm-icon-btn", onClick: n, "aria-label": "關閉" }, "✕")), r)
  );
}
const Je = "#plugin-pm-cockpit .pm-app{--pm-bg: #f6f7f9;--pm-card: #ffffff;--pm-border: #e2e5ea;--pm-text: #1f2937;--pm-muted: #6b7280;--pm-primary: #1f4d3a;--pm-primary-strong: #163a2b;--pm-green: #16a34a;--pm-amber: #d97706;--pm-red: #dc2626;font-family:Segoe UI,PingFang TC,Microsoft JhengHei,system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.45;color:var(--pm-text);background:var(--pm-bg);min-height:100vh;padding:16px 20px 32px;box-sizing:border-box}#plugin-pm-cockpit .pm-app *{box-sizing:border-box}#plugin-pm-cockpit .pm-loading{padding:40px;text-align:center;color:var(--pm-muted)}#plugin-pm-cockpit .pm-header{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:12px}#plugin-pm-cockpit .pm-header-main{flex:1 1 360px}#plugin-pm-cockpit .pm-title-input{width:100%;max-width:560px;font-size:22px;font-weight:700;color:var(--pm-text);background:transparent;border:1px solid transparent;border-radius:6px;padding:4px 6px;margin-left:-6px}#plugin-pm-cockpit .pm-title-input:hover,#plugin-pm-cockpit .pm-title-input:focus{border-color:var(--pm-border);background:var(--pm-card);outline:none}#plugin-pm-cockpit .pm-sub{margin-top:4px;color:var(--pm-muted);font-size:13px}#plugin-pm-cockpit .pm-header-side{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap}#plugin-pm-cockpit .pm-toolbar{display:flex;gap:8px;flex-wrap:wrap}#plugin-pm-cockpit .pm-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;font-size:13px;font-weight:600;color:var(--pm-text);background:var(--pm-card);border:1px solid var(--pm-border);border-radius:7px;cursor:pointer}#plugin-pm-cockpit .pm-btn:hover{background:#eef1f4}#plugin-pm-cockpit .pm-btn-primary{background:var(--pm-primary);border-color:var(--pm-primary);color:#fff}#plugin-pm-cockpit .pm-btn-primary:hover{background:var(--pm-primary-strong)}#plugin-pm-cockpit .pm-btn-small{padding:5px 10px;font-size:12px}#plugin-pm-cockpit .pm-icon-btn{border:0;background:transparent;color:var(--pm-muted);cursor:pointer;padding:2px 4px;border-radius:4px;font-size:13px;line-height:1}#plugin-pm-cockpit .pm-icon-btn:hover{background:#e8ebef;color:var(--pm-text)}#plugin-pm-cockpit .pm-tabs{display:flex;gap:4px;border-bottom:1px solid var(--pm-border);margin-bottom:16px;flex-wrap:wrap}#plugin-pm-cockpit .pm-tab{border:0;background:transparent;padding:9px 14px;font-size:14px;font-weight:600;color:var(--pm-muted);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}#plugin-pm-cockpit .pm-tab:hover{color:var(--pm-text)}#plugin-pm-cockpit .pm-tab.is-active{color:var(--pm-primary);border-bottom-color:var(--pm-primary)}#plugin-pm-cockpit .pm-body{background:var(--pm-card);border:1px solid var(--pm-border);border-radius:10px;padding:16px}#plugin-pm-cockpit .pm-section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}#plugin-pm-cockpit .pm-section-head h2{margin:0;font-size:17px}#plugin-pm-cockpit .pm-app h3{margin:18px 0 8px;font-size:14px;color:var(--pm-text)}#plugin-pm-cockpit .pm-muted{color:var(--pm-muted);font-size:13px;margin:6px 0}#plugin-pm-cockpit .pm-rag-badge{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;font-size:12px;font-weight:700;background:#eef1f4}#plugin-pm-cockpit .pm-rag-green{color:var(--pm-green)}#plugin-pm-cockpit .pm-rag-amber{color:var(--pm-amber)}#plugin-pm-cockpit .pm-rag-red{color:var(--pm-red)}#plugin-pm-cockpit .pm-rag-badge.pm-rag-green{background:#e7f6ea}#plugin-pm-cockpit .pm-rag-badge.pm-rag-amber{background:#fdf1e0}#plugin-pm-cockpit .pm-rag-badge.pm-rag-red{background:#fde9e9}#plugin-pm-cockpit .pm-matrix-wrap{overflow-x:auto}#plugin-pm-cockpit .pm-matrix{width:100%;border-collapse:collapse;min-width:720px}#plugin-pm-cockpit .pm-matrix th,#plugin-pm-cockpit .pm-matrix td{border:1px solid var(--pm-border);padding:6px;text-align:left;vertical-align:top}#plugin-pm-cockpit .pm-matrix thead th{background:#f1f4f7;font-size:12px;text-transform:uppercase;letter-spacing:.02em;color:#4b5563}#plugin-pm-cockpit .pm-matrix-corner{width:150px}#plugin-pm-cockpit .pm-flow-cell{width:150px;background:#fafbfc;font-weight:600;font-size:13px}#plugin-pm-cockpit .pm-th-actions{display:inline-flex;gap:2px;margin-left:6px;float:right}#plugin-pm-cockpit .pm-matrix-cell{padding:4px!important}#plugin-pm-cockpit .pm-cell-btn{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;min-height:54px;padding:6px 7px;border:1px solid var(--pm-border);border-left-width:4px;border-radius:6px;background:#fff;cursor:pointer;text-align:left;font-size:12px;color:var(--pm-text)}#plugin-pm-cockpit .pm-cell-btn:hover{background:#f4f7f9}#plugin-pm-cockpit .pm-cell-btn.pm-rag-green{border-left-color:var(--pm-green)}#plugin-pm-cockpit .pm-cell-btn.pm-rag-amber{border-left-color:var(--pm-amber)}#plugin-pm-cockpit .pm-cell-btn.pm-rag-red{border-left-color:var(--pm-red)}#plugin-pm-cockpit .pm-cell-rag{font-size:12px}#plugin-pm-cockpit .pm-cell-status{font-weight:600}#plugin-pm-cockpit .pm-cell-owner,#plugin-pm-cockpit .pm-cell-date{color:var(--pm-muted);font-size:11px}#plugin-pm-cockpit .pm-gates{display:grid;gap:12px}#plugin-pm-cockpit .pm-gate-card{border:1px solid var(--pm-border);border-left-width:4px;border-radius:8px;padding:12px}#plugin-pm-cockpit .pm-gate-card.pm-rag-border-green{border-left-color:var(--pm-green)}#plugin-pm-cockpit .pm-gate-card.pm-rag-border-amber{border-left-color:var(--pm-amber)}#plugin-pm-cockpit .pm-gate-card.pm-rag-border-red{border-left-color:var(--pm-red)}#plugin-pm-cockpit .pm-gate-head{display:flex;align-items:center;gap:8px;margin-bottom:8px}#plugin-pm-cockpit .pm-gate-name{flex:1;font-size:15px;font-weight:700;border:1px solid transparent;background:transparent;padding:4px 6px;border-radius:5px;color:var(--pm-text)}#plugin-pm-cockpit .pm-gate-name:hover,#plugin-pm-cockpit .pm-gate-name:focus{border-color:var(--pm-border);outline:none}#plugin-pm-cockpit .pm-gate-meta{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:8px;font-size:12px;color:var(--pm-muted)}#plugin-pm-cockpit .pm-countdown{font-weight:600;color:var(--pm-text)}#plugin-pm-cockpit .pm-checklist-count{margin-left:auto;font-weight:600;color:var(--pm-text)}#plugin-pm-cockpit .pm-checklist{display:flex;flex-direction:column;gap:4px}#plugin-pm-cockpit .pm-check-row{display:flex;align-items:center;gap:6px}#plugin-pm-cockpit .pm-check-row input[type=checkbox]{width:16px;height:16px;flex:0 0 auto}#plugin-pm-cockpit .pm-check-text{flex:1;border:1px solid transparent;background:transparent;padding:4px 6px;border-radius:5px;font-size:13px;color:var(--pm-text)}#plugin-pm-cockpit .pm-check-text:hover,#plugin-pm-cockpit .pm-check-text:focus{border-color:var(--pm-border);background:#fff;outline:none}#plugin-pm-cockpit .pm-table{width:100%;border-collapse:collapse;font-size:13px}#plugin-pm-cockpit .pm-table th,#plugin-pm-cockpit .pm-table td{border-bottom:1px solid var(--pm-border);padding:7px 8px;text-align:left}#plugin-pm-cockpit .pm-table th{font-size:12px;color:var(--pm-muted);font-weight:600}#plugin-pm-cockpit .pm-row-actions{white-space:nowrap}#plugin-pm-cockpit .pm-score{display:inline-block;min-width:26px;text-align:center;padding:2px 6px;border-radius:999px;font-size:12px;font-weight:700}#plugin-pm-cockpit .pm-score-low{background:#e7f6ea;color:var(--pm-green)}#plugin-pm-cockpit .pm-score-med{background:#fdf1e0;color:var(--pm-amber)}#plugin-pm-cockpit .pm-score-high{background:#fde9e9;color:var(--pm-red)}#plugin-pm-cockpit .pm-filters{display:flex;gap:14px;flex-wrap:wrap;margin:14px 0 8px}#plugin-pm-cockpit .pm-inline-field{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--pm-muted)}#plugin-pm-cockpit .pm-inline-field input,#plugin-pm-cockpit .pm-inline-field select{font-size:13px;padding:4px 6px;border:1px solid var(--pm-border);border-radius:5px;color:var(--pm-text);background:#fff}#plugin-pm-cockpit .pm-decisions{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}#plugin-pm-cockpit .pm-decision-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#plugin-pm-cockpit .pm-decision-text{flex:1 1 260px}#plugin-pm-cockpit .pm-decision-row input{font-size:13px;padding:6px 8px;border:1px solid var(--pm-border);border-radius:6px;color:var(--pm-text)}#plugin-pm-cockpit .pm-report-actions{display:flex;gap:8px;align-items:center;margin:12px 0;flex-wrap:wrap}#plugin-pm-cockpit .pm-report-preview{background:#0f172a;color:#e5e7eb;padding:14px 16px;border-radius:8px;font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-x:auto;font-family:SF Mono,Menlo,Consolas,monospace}#plugin-pm-cockpit .pm-notice{background:#e7f6ea;color:#14532d;border:1px solid #b7e0c0;padding:8px 12px;border-radius:8px;margin-bottom:12px;font-size:13px;cursor:pointer}#plugin-pm-cockpit .pm-modal-backdrop{position:fixed;inset:0;z-index:1000;background:#0f172a73;display:flex;align-items:center;justify-content:center;padding:20px}#plugin-pm-cockpit .pm-modal{width:100%;max-width:560px;max-height:calc(100vh - 40px);overflow:auto;background:#fff;border-radius:12px;padding:18px 20px;box-shadow:0 24px 64px #00000040}#plugin-pm-cockpit .pm-modal-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}#plugin-pm-cockpit .pm-modal-head h3{margin:0;font-size:16px}#plugin-pm-cockpit .pm-field{display:flex;flex-direction:column;gap:4px;margin-bottom:10px;font-size:12px;color:var(--pm-muted)}#plugin-pm-cockpit .pm-field input,#plugin-pm-cockpit .pm-field select,#plugin-pm-cockpit .pm-field textarea{font-size:14px;padding:7px 9px;border:1px solid var(--pm-border);border-radius:6px;color:var(--pm-text);font-family:inherit}#plugin-pm-cockpit .pm-field-row{display:flex;gap:10px;flex-wrap:wrap}#plugin-pm-cockpit .pm-field-row .pm-field{flex:1 1 120px}#plugin-pm-cockpit .pm-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}@media print{#plugin-pm-cockpit .pm-header-side,#plugin-pm-cockpit .pm-tabs,#plugin-pm-cockpit .pm-decisions,#plugin-pm-cockpit .pm-report-actions,#plugin-pm-cockpit .pm-section-head,#plugin-pm-cockpit .pm-notice{display:none!important}#plugin-pm-cockpit .pm-app{background:#fff;padding:0}#plugin-pm-cockpit .pm-body{border:0;padding:0}#plugin-pm-cockpit .pm-report-preview{background:#fff;color:#111;padding:0;font-size:12px}}", Ye = "1.0.0", He = {
  version: Ye
};
let A = null, D = null, N = null;
const Ke = (t) => {
  const n = t.querySelector(`#${_}`);
  if (n) return n;
  const r = document.createElement("div");
  return r.id = _, t.appendChild(r), r;
}, Ve = (t) => {
  if (N) return;
  N = document.createElement("style"), N.id = `${_}-style`, N.textContent = Je;
  const n = t.getRootNode();
  (n instanceof ShadowRoot ? n : document.head).appendChild(N);
}, Xe = {
  id: le,
  name: "PM Cockpit",
  version: He.version,
  mount(t, n) {
    Ve(t);
    const r = Ke(t);
    D = r, A && A.unmount(), A = ge(r), A.render(
      /* @__PURE__ */ e.createElement(e.StrictMode, null, /* @__PURE__ */ e.createElement(Ue, { context: n }))
    );
  },
  unmount(t) {
    A && (A.unmount(), A = null), D && (D.replaceChildren(), D = null);
    const n = t.querySelector(`#${_}`);
    n && n.replaceChildren(), N && (N.remove(), N = null);
  }
};
export {
  Xe as default
};
//# sourceMappingURL=plugin.js.map
