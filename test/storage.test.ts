import { describe, expect, it } from 'vitest';
import { ensureCells, normalizeState, emptyCell } from '../src/storage';
import { createSeedState } from '../src/seed';

describe('normalizeState', () => {
  it('returns null for invalid input', () => {
    expect(normalizeState(null)).toBeNull();
    expect(normalizeState('nope')).toBeNull();
    expect(normalizeState({})).toBeNull();
    expect(normalizeState({ flows: [], stages: [] })).toBeNull();
  });

  it('accepts a seeded state round-trip', () => {
    const seeded = createSeedState('2026-12-19T00:00:00.000Z');
    const normalized = normalizeState(seeded);
    expect(normalized).not.toBeNull();
    expect(normalized?.flows.length).toBe(8);
    expect(normalized?.cells.length).toBe(40);
    expect(normalized?.gates.length).toBe(5);
  });

  it('unwraps payload and state envelopes', () => {
    const seeded = createSeedState('2026-12-19T00:00:00.000Z');
    expect(normalizeState({ payload: seeded })?.flows.length).toBe(8);
    expect(normalizeState({ state: seeded })?.flows.length).toBe(8);
  });

  it('fills missing cells for new flows/stages', () => {
    const seeded = createSeedState('2026-12-19T00:00:00.000Z');
    const partial = { ...seeded, cells: seeded.cells.slice(0, 3) };
    const normalized = normalizeState(partial);
    expect(normalized?.cells.length).toBe(40);
  });

  it('clamps raid impact/probability and defaults threshold', () => {
    const seeded = createSeedState('2026-12-19T00:00:00.000Z');
    const normalized = normalizeState({
      ...seeded,
      ragThresholdDays: 'oops',
      raids: [
        {
          id: 'r1',
          type: 'risk',
          title: 'x',
          impact: 99,
          probability: -4,
          status: 'unknown'
        }
      ]
    });
    expect(normalized?.ragThresholdDays).toBe(7);
    expect(normalized?.raids[0].impact).toBe(5);
    expect(normalized?.raids[0].probability).toBe(1);
    expect(normalized?.raids[0].status).toBe('open');
  });
});

describe('ensureCells', () => {
  it('creates a full grid when empty', () => {
    const flows = [
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' }
    ];
    const stages = [
      { id: 'x', name: 'X' },
      { id: 'y', name: 'Y' }
    ];
    const cells = ensureCells(flows, stages, [], 'now');
    expect(cells.length).toBe(4);
    expect(cells[0]).toEqual(emptyCell('a', 'x', 'now'));
  });
});
