export const PLUGIN_ID = 'pm-cockpit';
export const PLUGIN_ROOT_ID = `plugin-${PLUGIN_ID}`;
export const STORAGE_KEY = 'state';
export const STORAGE_VERSION = '1.0.0';
export const UI_STORAGE_KEY = 'ui';

export type Status = 'not_started' | 'on_track' | 'at_risk' | 'blocked' | 'done';
export type Rag = 'green' | 'amber' | 'red';

export interface Flow {
  id: string;
  name: string;
}

export interface Stage {
  id: string;
  name: string;
}

export interface Cell {
  flowId: string;
  stageId: string;
  status: Status;
  owner: string;
  date: string;
  note: string;
  completedAt: string | null;
  updatedAt: string;
}

export interface GateChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Gate {
  id: string;
  name: string;
  date: string;
  status: Status;
  items: GateChecklistItem[];
  updatedAt: string;
}

export type RaidType = 'risk' | 'assumption' | 'issue' | 'dependency';
export type RaidStatus = 'open' | 'in_progress' | 'mitigated' | 'closed';

export interface RaidItem {
  id: string;
  type: RaidType;
  title: string;
  description: string;
  impact: number;
  probability: number;
  response: string;
  owner: string;
  status: RaidStatus;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
}

export interface DecisionItem {
  id: string;
  text: string;
  owner: string;
  dueDate: string;
}

export interface ProjectState {
  schemaVersion: 1;
  projectName: string;
  flows: Flow[];
  stages: Stage[];
  cells: Cell[];
  gates: Gate[];
  raids: RaidItem[];
  decisions: DecisionItem[];
  ragThresholdDays: number;
  updatedAt: string;
}

export const STATUS_LABELS: Record<Status, string> = {
  not_started: '未開始',
  on_track: '進行中',
  at_risk: '有風險',
  blocked: '阻塞',
  done: '完成'
};

export const RAG_EMOJI: Record<Rag, string> = {
  green: '🟢',
  amber: '🟡',
  red: '🔴'
};

export const RAG_LABELS: Record<Rag, string> = {
  green: 'Green',
  amber: 'Amber',
  red: 'Red'
};

export const RAID_TYPE_LABELS: Record<RaidType, string> = {
  risk: '風險',
  assumption: '假設',
  issue: '問題',
  dependency: '依賴'
};

export const RAID_STATUS_LABELS: Record<RaidStatus, string> = {
  open: '開放',
  in_progress: '處理中',
  mitigated: '已緩解',
  closed: '已關閉'
};

export const STATUS_ORDER: Status[] = ['not_started', 'on_track', 'at_risk', 'blocked', 'done'];
export const RAID_TYPE_ORDER: RaidType[] = ['risk', 'assumption', 'issue', 'dependency'];
export const RAID_STATUS_ORDER: RaidStatus[] = ['open', 'in_progress', 'mitigated', 'closed'];
