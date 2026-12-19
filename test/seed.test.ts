import { describe, expect, it } from 'vitest';
import { createSeedState } from '../src/seed';

describe('createSeedState', () => {
  const state = createSeedState('2026-12-19T00:00:00.000Z');

  it('seeds eight flows and five stages', () => {
    expect(state.flows.map((flow) => flow.name)).toEqual([
      'Outbound',
      'Inbound',
      'Refund / Return',
      'Inventory Migration',
      'ERP Interface',
      'RF / Label',
      'Training',
      'Cutover'
    ]);
    expect(state.stages.map((stage) => stage.name)).toEqual([
      'Design',
      'Config',
      'SIT',
      'UAT',
      'Sign-off'
    ]);
    expect(state.cells.length).toBe(40);
  });

  it('marks outbound through UAT as done', () => {
    const statusOf = (flowId: string, stageId: string) =>
      state.cells.find((cell) => cell.flowId === flowId && cell.stageId === stageId)?.status;
    expect(statusOf('outbound', 'design')).toBe('done');
    expect(statusOf('outbound', 'uat')).toBe('done');
    expect(statusOf('outbound', 'signoff')).toBe('not_started');
  });

  it('marks inbound and refund design as on track', () => {
    const statusOf = (flowId: string, stageId: string) =>
      state.cells.find((cell) => cell.flowId === flowId && cell.stageId === stageId)?.status;
    expect(statusOf('inbound', 'design')).toBe('on_track');
    expect(statusOf('refund', 'design')).toBe('on_track');
    expect(statusOf('inbound', 'config')).toBe('not_started');
  });

  it('seeds five gates with checklists and the confirmed dates', () => {
    expect(state.gates.map((gate) => gate.date)).toEqual([
      '2026-12-31',
      '2027-01-10',
      '2027-01-31',
      '2027-02-02',
      '2027-02-15'
    ]);
    expect(state.gates.every((gate) => gate.items.length > 0)).toBe(true);
    expect(state.gates[0].items.length).toBe(6);
  });

  it('starts with empty RAID and decisions', () => {
    expect(state.raids).toEqual([]);
    expect(state.decisions).toEqual([]);
  });
});
