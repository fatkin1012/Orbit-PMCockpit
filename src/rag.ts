import type { Cell, Gate, ProjectState, Rag, Status } from './types';

export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toUtcMs(date: string): number {
  const [year, month, day] = date.split('-').map((part) => Number(part));
  return Date.UTC(year || 1970, (month || 1) - 1, day || 1);
}

/** Number of days from `from` to `to` (positive when `to` is later). */
export function diffDays(from: string, to: string): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / 86400000);
}

export function ragFor(status: Status, date: string, today: string, thresholdDays = 7): Rag {
  if (status === 'done') return 'green';
  if (status === 'blocked') return 'red';
  if (status === 'at_risk') return 'amber';

  if (date) {
    const overdueDays = diffDays(date, today);
    if (overdueDays > 0) {
      return overdueDays > thresholdDays ? 'red' : 'amber';
    }
  }

  return 'green';
}

export function cellRag(cell: Cell, today: string, thresholdDays = 7): Rag {
  return ragFor(cell.status, cell.date, today, thresholdDays);
}

export function gateRag(gate: Gate, today: string, thresholdDays = 7): Rag {
  return ragFor(gate.status, gate.date, today, thresholdDays);
}

const RAG_RANK: Record<Rag, number> = { green: 1, amber: 2, red: 3 };

export function worstRag(rags: Rag[]): Rag {
  if (rags.length === 0) return 'green';
  return rags.reduce<Rag>((worst, current) => (RAG_RANK[current] > RAG_RANK[worst] ? current : worst), 'green');
}

export function overallRag(state: ProjectState, today: string, thresholdDays = state.ragThresholdDays): Rag {
  if (state.gates.length > 0) {
    return worstRag(state.gates.map((gate) => gateRag(gate, today, thresholdDays)));
  }
  return worstRag(state.cells.map((cell) => cellRag(cell, today, thresholdDays)));
}
