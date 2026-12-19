import type {
  Cell,
  DecisionItem,
  Flow,
  Gate,
  GateChecklistItem,
  ProjectState,
  RaidItem,
  RaidStatus,
  RaidType,
  Stage,
  Status
} from './types';

const STATUSES: Status[] = ['not_started', 'on_track', 'at_risk', 'blocked', 'done'];
const RAID_TYPES: RaidType[] = ['risk', 'assumption', 'issue', 'dependency'];
const RAID_STATUSES: RaidStatus[] = ['open', 'in_progress', 'mitigated', 'closed'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function toStatus(value: unknown): Status {
  return STATUSES.includes(value as Status) ? (value as Status) : 'not_started';
}

function toRaidType(value: unknown): RaidType {
  return RAID_TYPES.includes(value as RaidType) ? (value as RaidType) : 'risk';
}

function toRaidStatus(value: unknown): RaidStatus {
  return RAID_STATUSES.includes(value as RaidStatus) ? (value as RaidStatus) : 'open';
}

function clampScale(value: unknown, fallback: number): number {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(5, Math.max(1, Math.round(number)));
}

function unwrap(raw: unknown): unknown {
  let current = raw;
  for (let depth = 0; depth < 5; depth += 1) {
    if (!isRecord(current)) return current;
    if ('payload' in current) {
      current = current.payload;
      continue;
    }
    if ('state' in current) {
      current = current.state;
      continue;
    }
    return current;
  }
  return current;
}

export function emptyCell(flowId: string, stageId: string, now = new Date().toISOString()): Cell {
  return {
    flowId,
    stageId,
    status: 'not_started',
    owner: '',
    date: '',
    note: '',
    completedAt: null,
    updatedAt: now
  };
}

export function ensureCells(flows: Flow[], stages: Stage[], cells: Cell[], now: string): Cell[] {
  const map = new Map<string, Cell>();
  for (const cell of cells) {
    map.set(`${cell.flowId}::${cell.stageId}`, cell);
  }
  const result: Cell[] = [];
  for (const flow of flows) {
    for (const stage of stages) {
      const key = `${flow.id}::${stage.id}`;
      result.push(map.get(key) ?? emptyCell(flow.id, stage.id, now));
    }
  }
  return result;
}

function normalizeFlow(value: unknown, index: number): Flow | null {
  if (!isRecord(value)) return null;
  const id = str(value.id).trim() || `flow-${index + 1}`;
  const name = str(value.name).trim() || `Flow ${index + 1}`;
  return { id, name };
}

function normalizeStage(value: unknown, index: number): Stage | null {
  if (!isRecord(value)) return null;
  const id = str(value.id).trim() || `stage-${index + 1}`;
  const name = str(value.name).trim() || `Stage ${index + 1}`;
  return { id, name };
}

function normalizeCell(value: unknown, now: string): Cell | null {
  if (!isRecord(value)) return null;
  const flowId = str(value.flowId);
  const stageId = str(value.stageId);
  if (!flowId || !stageId) return null;
  const status = toStatus(value.status);
  const completedAt = status === 'done' ? (str(value.completedAt) || now) : null;
  return {
    flowId,
    stageId,
    status,
    owner: str(value.owner),
    date: str(value.date),
    note: str(value.note),
    completedAt,
    updatedAt: str(value.updatedAt, now)
  };
}

function normalizeGateItem(value: unknown, index: number): GateChecklistItem | null {
  if (!isRecord(value)) return null;
  return {
    id: str(value.id).trim() || `item-${index + 1}`,
    text: str(value.text),
    done: Boolean(value.done)
  };
}

function normalizeGate(value: unknown, index: number, now: string): Gate | null {
  if (!isRecord(value)) return null;
  const items = Array.isArray(value.items)
    ? value.items.map((item, itemIndex) => normalizeGateItem(item, itemIndex)).filter(Boolean as unknown as (item: GateChecklistItem | null) => item is GateChecklistItem)
    : [];
  return {
    id: str(value.id).trim() || `gate-${index + 1}`,
    name: str(value.name).trim() || `Gate ${index + 1}`,
    date: str(value.date),
    status: toStatus(value.status),
    items,
    updatedAt: str(value.updatedAt, now)
  };
}

function normalizeRaid(value: unknown, index: number, now: string): RaidItem | null {
  if (!isRecord(value)) return null;
  const status = toRaidStatus(value.status);
  return {
    id: str(value.id).trim() || `raid-${index + 1}`,
    type: toRaidType(value.type),
    title: str(value.title),
    description: str(value.description),
    impact: clampScale(value.impact, 3),
    probability: clampScale(value.probability, 3),
    response: str(value.response),
    owner: str(value.owner),
    status,
    dueDate: str(value.dueDate),
    createdAt: str(value.createdAt, now),
    updatedAt: str(value.updatedAt, now),
    closedAt: status === 'closed' ? (str(value.closedAt) || now) : null
  };
}

function normalizeDecision(value: unknown, index: number): DecisionItem | null {
  if (!isRecord(value)) return null;
  return {
    id: str(value.id).trim() || `decision-${index + 1}`,
    text: str(value.text),
    owner: str(value.owner),
    dueDate: str(value.dueDate)
  };
}

export function normalizeState(raw: unknown): ProjectState | null {
  const candidate = unwrap(raw);
  if (!isRecord(candidate)) return null;

  const flowsRaw = candidate.flows;
  const stagesRaw = candidate.stages;
  if (!Array.isArray(flowsRaw) || !Array.isArray(stagesRaw)) return null;

  const now = new Date().toISOString();
  const updatedAt = str(candidate.updatedAt, now);

  const flows = flowsRaw
    .map((flow, index) => normalizeFlow(flow, index))
    .filter((flow): flow is Flow => flow !== null);
  const stages = stagesRaw
    .map((stage, index) => normalizeStage(stage, index))
    .filter((stage): stage is Stage => stage !== null);

  if (flows.length === 0 || stages.length === 0) return null;

  const cellsRaw = Array.isArray(candidate.cells) ? candidate.cells : [];
  const cells = cellsRaw
    .map((cell) => normalizeCell(cell, now))
    .filter((cell): cell is Cell => cell !== null);

  const gatesRaw = Array.isArray(candidate.gates) ? candidate.gates : [];
  const gates = gatesRaw
    .map((gate, index) => normalizeGate(gate, index, now))
    .filter((gate): gate is Gate => gate !== null);

  const raidsRaw = Array.isArray(candidate.raids) ? candidate.raids : [];
  const raids = raidsRaw
    .map((raid, index) => normalizeRaid(raid, index, now))
    .filter((raid): raid is RaidItem => raid !== null);

  const decisionsRaw = Array.isArray(candidate.decisions) ? candidate.decisions : [];
  const decisions = decisionsRaw
    .map((decision, index) => normalizeDecision(decision, index))
    .filter((decision): decision is DecisionItem => decision !== null);

  const threshold = Number(candidate.ragThresholdDays);

  return {
    schemaVersion: 1,
    projectName: str(candidate.projectName).trim() || 'EWM Upgrade',
    flows,
    stages,
    cells: ensureCells(flows, stages, cells, now),
    gates,
    raids,
    decisions,
    ragThresholdDays: Number.isFinite(threshold) && threshold > 0 ? threshold : 7,
    updatedAt
  };
}
