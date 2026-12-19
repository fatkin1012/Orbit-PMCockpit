import type { Cell, DecisionItem, Flow, Gate, ProjectState, RaidItem, Stage, Status } from './types';

const FLOWS: Flow[] = [
  { id: 'outbound', name: 'Outbound' },
  { id: 'inbound', name: 'Inbound' },
  { id: 'refund', name: 'Refund / Return' },
  { id: 'inventory', name: 'Inventory Migration' },
  { id: 'erp', name: 'ERP Interface' },
  { id: 'rf', name: 'RF / Label' },
  { id: 'training', name: 'Training' },
  { id: 'cutover', name: 'Cutover' }
];

const STAGES: Stage[] = [
  { id: 'design', name: 'Design' },
  { id: 'config', name: 'Config' },
  { id: 'sit', name: 'SIT' },
  { id: 'uat', name: 'UAT' },
  { id: 'signoff', name: 'Sign-off' }
];

function checklist(prefix: string, lines: string[]) {
  return lines.map((text, index) => ({ id: `${prefix}-${index + 1}`, text, done: false }));
}

const GATES: Gate[] = [
  {
    id: 'g1',
    name: 'G1 Design freeze',
    date: '2026-12-31',
    status: 'on_track',
    updatedAt: '',
    items: checklist('g1', [
      'Outbound design signed off',
      'Inbound design signed off',
      'Refund / Return design signed off',
      'ERP interface spec agreed',
      'Open design decisions closed',
      'Inventory migration approach agreed'
    ])
  },
  {
    id: 'g2',
    name: 'G2 UAT env ready',
    date: '2027-01-10',
    status: 'not_started',
    updatedAt: '',
    items: checklist('g2', [
      'UAT environment configured & smoke tested',
      'Test data loaded',
      'UAT test cases / scripts reviewed',
      'RF devices & label templates ready',
      'Training materials drafted'
    ])
  },
  {
    id: 'g3',
    name: 'G3 UAT exit',
    date: '2027-01-31',
    status: 'not_started',
    updatedAt: '',
    items: checklist('g3', [
      'All UAT test cases executed',
      'Critical / High defects closed or accepted',
      'Business sign-off obtained',
      'End-user training completed'
    ])
  },
  {
    id: 'g4',
    name: 'G4 Go / No-Go',
    date: '2027-02-02',
    status: 'not_started',
    updatedAt: '',
    items: checklist('g4', [
      'Cutover plan approved',
      'Rollback plan tested',
      'Data migration rehearsal passed',
      'Support / hypercare rota confirmed',
      'Go / No-Go meeting held'
    ])
  },
  {
    id: 'g5',
    name: 'G5 Go-live',
    date: '2027-02-15',
    status: 'not_started',
    updatedAt: '',
    items: checklist('g5', [
      'Production cutover completed',
      'Post-go-live verification passed',
      'Hypercare started',
      'Handover to support completed'
    ])
  }
];

function seedStatus(flowId: string, stageId: string): Status {
  if (flowId === 'outbound') {
    return ['design', 'config', 'sit', 'uat'].includes(stageId) ? 'done' : 'not_started';
  }
  if ((flowId === 'inbound' || flowId === 'refund') && stageId === 'design') {
    return 'on_track';
  }
  return 'not_started';
}

export function createSeedState(nowIso = new Date().toISOString()): ProjectState {
  const cells: Cell[] = [];
  for (const flow of FLOWS) {
    for (const stage of STAGES) {
      const status = seedStatus(flow.id, stage.id);
      cells.push({
        flowId: flow.id,
        stageId: stage.id,
        status,
        owner: '',
        date: '',
        note: '',
        completedAt: status === 'done' ? nowIso : null,
        updatedAt: nowIso
      });
    }
  }

  const raids: RaidItem[] = [];
  const decisions: DecisionItem[] = [];

  return {
    schemaVersion: 1,
    projectName: 'EWM Upgrade — MARC → SAP EWM',
    flows: FLOWS.map((flow) => ({ ...flow })),
    stages: STAGES.map((stage) => ({ ...stage })),
    cells,
    gates: GATES.map((gate) => ({
      ...gate,
      updatedAt: nowIso,
      items: gate.items.map((item) => ({ ...item }))
    })),
    raids,
    decisions,
    ragThresholdDays: 7,
    updatedAt: nowIso
  };
}
