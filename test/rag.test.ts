import { describe, expect, it } from 'vitest';
import { cellRag, diffDays, gateRag, overallRag, ragFor, todayIso, worstRag } from '../src/rag';
import type { Cell, Gate, ProjectState } from '../src/types';
import { createSeedState } from '../src/seed';

const TODAY = '2026-12-19';

function cell(overrides: Partial<Cell> = {}): Cell {
  return {
    flowId: 'outbound',
    stageId: 'design',
    status: 'on_track',
    owner: '',
    date: '',
    note: '',
    completedAt: null,
    updatedAt: '',
    ...overrides
  };
}

function gate(overrides: Partial<Gate> = {}): Gate {
  return {
    id: 'g1',
    name: 'G1',
    date: '2026-12-31',
    status: 'on_track',
    items: [],
    updatedAt: '',
    ...overrides
  };
}

describe('ragFor', () => {
  it('maps done to green', () => {
    expect(ragFor('done', '2020-01-01', TODAY)).toBe('green');
  });

  it('maps blocked to red', () => {
    expect(ragFor('blocked', '', TODAY)).toBe('red');
  });

  it('maps at_risk to amber', () => {
    expect(ragFor('at_risk', '', TODAY)).toBe('amber');
  });

  it('keeps on_track with a future date green', () => {
    expect(ragFor('on_track', '2026-12-31', TODAY)).toBe('green');
  });

  it('turns overdue into amber within the threshold', () => {
    expect(ragFor('not_started', '2026-12-16', TODAY)).toBe('amber');
  });

  it('turns overdue beyond the threshold into red', () => {
    expect(ragFor('on_track', '2026-12-01', TODAY)).toBe('red');
  });

  it('honours a custom threshold', () => {
    expect(ragFor('on_track', '2026-12-16', TODAY, 2)).toBe('red');
  });
});

describe('cellRag and gateRag', () => {
  it('apply the same rules', () => {
    expect(cellRag(cell({ status: 'done' }), TODAY)).toBe('green');
    expect(gateRag(gate({ status: 'blocked' }), TODAY)).toBe('red');
  });
});

describe('worstRag', () => {
  it('returns green for an empty list', () => {
    expect(worstRag([])).toBe('green');
  });

  it('picks the worst of the list', () => {
    expect(worstRag(['green', 'amber', 'green'])).toBe('amber');
    expect(worstRag(['amber', 'red', 'green'])).toBe('red');
  });
});

describe('overallRag', () => {
  it('uses the worst gate', () => {
    const state = { ...createSeedState(), gates: [gate({ status: 'on_track' }), gate({ status: 'at_risk' })] };
    expect(overallRag(state, TODAY)).toBe('amber');
  });

  it('falls back to cells when there are no gates', () => {
    const state = { ...createSeedState(), gates: [] } as ProjectState;
    expect(overallRag(state, TODAY)).toBe('green');
  });
});

describe('date helpers', () => {
  it('computes differences in UTC days', () => {
    expect(diffDays('2026-12-19', '2026-12-31')).toBe(12);
    expect(diffDays('2026-12-31', '2026-12-19')).toBe(-12);
  });

  it('formats a local date as YYYY-MM-DD', () => {
    expect(todayIso(new Date(2026, 11, 19))).toBe('2026-12-19');
  });
});
