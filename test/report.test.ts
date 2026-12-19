import { describe, expect, it } from 'vitest';
import { addDays, buildWeeklyReport, mondayOf, raidScore, topRisks, weekRangeFor } from '../src/report';
import { createSeedState } from '../src/seed';
import type { ProjectState, RaidItem } from '../src/types';

function raid(overrides: Partial<RaidItem>): RaidItem {
  return {
    id: 'r1',
    type: 'risk',
    title: 'Risk',
    description: '',
    impact: 3,
    probability: 3,
    response: '',
    owner: '',
    status: 'open',
    dueDate: '',
    createdAt: '',
    updatedAt: '',
    closedAt: null,
    ...overrides
  };
}

function stateWith(overrides: Partial<ProjectState>): ProjectState {
  return { ...createSeedState('2026-12-10T00:00:00.000Z'), ...overrides };
}

describe('week helpers', () => {
  it('finds the Monday of a week', () => {
    expect(mondayOf('2026-12-19')).toBe('2026-12-14');
    expect(mondayOf('2026-12-14')).toBe('2026-12-14');
    expect(mondayOf('2026-12-20')).toBe('2026-12-14');
  });

  it('builds a Monday–Sunday range', () => {
    expect(weekRangeFor('2026-12-19')).toEqual({ start: '2026-12-14', end: '2026-12-20' });
  });

  it('adds days across month boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('raidScore and topRisks', () => {
  it('multiplies impact by probability', () => {
    expect(raidScore({ impact: 4, probability: 5 })).toBe(20);
  });

  it('keeps only open risks and sorts by score', () => {
    const items = [
      raid({ id: 'a', title: 'Low', impact: 2, probability: 2 }),
      raid({ id: 'b', title: 'High', impact: 5, probability: 5 }),
      raid({ id: 'c', title: 'Closed', impact: 5, probability: 5, status: 'closed' }),
      raid({ id: 'd', title: 'Issue', type: 'issue', impact: 5, probability: 5 }),
      raid({ id: 'e', title: 'Mid', impact: 3, probability: 4, status: 'in_progress' })
    ];
    const top = topRisks(items, 5);
    expect(top.map((item) => item.id)).toEqual(['b', 'e', 'a']);
  });
});

describe('buildWeeklyReport', () => {
  it('includes the project header, overall RAG and sections', () => {
    const state = stateWith({});
    const md = buildWeeklyReport(state, '2026-12-14', '2026-12-19T10:00:00.000Z');

    expect(md).toContain('# PM Cockpit — Weekly Status');
    expect(md).toContain('**Project:** EWM Upgrade — MARC → SAP EWM');
    expect(md).toContain('**Week:** 2026-12-14 – 2026-12-20');
    expect(md).toContain('**Generated:** 2026-12-19');
    expect(md).toContain('## Overall RAG:');
    expect(md).toContain('## Milestones');
    expect(md).toContain('## Done this week');
    expect(md).toContain('## Next week');
    expect(md).toContain('## Decisions needed');
    expect(md).toContain('## Top 5 risks');
  });

  it('lists cells completed in the selected week', () => {
    const state = stateWith({
      cells: [
        {
          flowId: 'outbound',
          stageId: 'uat',
          status: 'done',
          owner: 'Kay',
          date: '',
          note: '',
          completedAt: '2026-12-16T09:00:00.000Z',
          updatedAt: ''
        }
      ]
    });
    const md = buildWeeklyReport(state, '2026-12-14', '2026-12-19T10:00:00.000Z');
    expect(md).toContain('- Outbound / UAT — Kay');
  });

  it('lists next-week due cells and gates', () => {
    const state = stateWith({
      gates: [
        {
          id: 'g1',
          name: 'G1 Design freeze',
          date: '2026-12-24',
          status: 'on_track',
          items: [],
          updatedAt: ''
        }
      ],
      cells: [
        {
          flowId: 'inbound',
          stageId: 'design',
          status: 'on_track',
          owner: '',
          date: '2026-12-22',
          note: '',
          completedAt: null,
          updatedAt: ''
        }
      ]
    });
    const md = buildWeeklyReport(state, '2026-12-14', '2026-12-19T10:00:00.000Z');
    expect(md).toContain('- Inbound / Design (due 2026-12-22)');
    expect(md).toContain('- Gate: G1 Design freeze (2026-12-24)');
  });

  it('renders decisions and top risks', () => {
    const state = stateWith({
      decisions: [{ id: 'd1', text: 'Approve cutover window', owner: 'Boss', dueDate: '2026-12-20' }],
      raids: [
        raid({ id: 'r1', title: 'RF device shortage', impact: 5, probability: 4, owner: 'Kay', response: 'Order early' }),
        raid({ id: 'r2', title: 'Minor', impact: 1, probability: 1 })
      ]
    });
    const md = buildWeeklyReport(state, '2026-12-14', '2026-12-19T10:00:00.000Z');
    expect(md).toContain('- [ ] Approve cutover window (Boss, due 2026-12-20)');
    expect(md).toContain('| 1 | RF device shortage | 20 | Kay | Order early |');
  });
});
