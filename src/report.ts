import { diffDays, gateRag, overallRag, toUtcMs } from './rag';
import type { ProjectState, Rag, RaidItem } from './types';
import { RAG_EMOJI, RAG_LABELS } from './types';

export function isoFromUtcMs(ms: number): string {
  const date = new Date(ms);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(date: string, days: number): string {
  return isoFromUtcMs(toUtcMs(date) + days * 86400000);
}

/** Monday of the ISO week containing `date`. */
export function mondayOf(date: string): string {
  const day = new Date(toUtcMs(date)).getUTCDay(); // 0 = Sunday
  const offset = (day + 6) % 7;
  return addDays(date, -offset);
}

export function weekRangeFor(date: string): { start: string; end: string } {
  const start = mondayOf(date);
  return { start, end: addDays(start, 6) };
}

export function raidScore(item: Pick<RaidItem, 'impact' | 'probability'>): number {
  return Math.max(1, Math.min(5, item.impact)) * Math.max(1, Math.min(5, item.probability));
}

export function topRisks(raids: RaidItem[], limit = 5): RaidItem[] {
  return raids
    .filter((item) => item.type === 'risk' && (item.status === 'open' || item.status === 'in_progress'))
    .slice()
    .sort((a, b) => raidScore(b) - raidScore(a))
    .slice(0, limit);
}

function datePart(value: string | null): string {
  return value ? value.slice(0, 10) : '';
}

function inRange(value: string | null, start: string, end: string): boolean {
  const date = datePart(value);
  return date !== '' && date >= start && date <= end;
}

function ragBadge(rag: Rag): string {
  return `${RAG_EMOJI[rag]} ${RAG_LABELS[rag]}`;
}

export function buildWeeklyReport(state: ProjectState, weekInput: string, generatedAt = new Date().toISOString()): string {
  const { start, end } = weekRangeFor(weekInput);
  const nextStart = addDays(end, 1);
  const nextEnd = addDays(nextStart, 6);
  const referenceDate = end;

  const overall = overallRag(state, referenceDate, state.ragThresholdDays);
  const flowName = new Map(state.flows.map((flow) => [flow.id, flow.name]));
  const stageName = new Map(state.stages.map((stage) => [stage.id, stage.name]));

  const lines: string[] = [];
  lines.push('# PM Cockpit — Weekly Status');
  lines.push('');
  lines.push(`**Project:** ${state.projectName}`);
  lines.push(`**Week:** ${start} – ${end}`);
  lines.push(`**Generated:** ${generatedAt.slice(0, 10)}`);
  lines.push('');
  lines.push(`## Overall RAG: ${ragBadge(overall)}`);
  lines.push('');

  lines.push('## Milestones');
  lines.push('');
  lines.push('| Gate | Planned | Days | RAG | Checklist |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const gate of state.gates) {
    const daysLeft = diffDays(referenceDate, gate.date);
    const daysText = daysLeft >= 0 ? `+${daysLeft}` : `${daysLeft} (overdue)`;
    const doneCount = gate.items.filter((item) => item.done).length;
    lines.push(
      `| ${gate.name} | ${gate.date || '—'} | ${daysText} | ${ragBadge(
        gateRag(gate, referenceDate, state.ragThresholdDays)
      )} | ${doneCount}/${gate.items.length} |`
    );
  }
  if (state.gates.length === 0) lines.push('| — | — | — | — | — |');
  lines.push('');

  const doneCells = state.cells.filter((cell) => inRange(cell.completedAt, start, end));
  lines.push('## Done this week');
  lines.push('');
  if (doneCells.length === 0 && !state.raids.some((raid) => inRange(raid.closedAt, start, end))) {
    lines.push('- (none)');
  } else {
    for (const cell of doneCells) {
      const owner = cell.owner ? ` — ${cell.owner}` : '';
      lines.push(`- ${flowName.get(cell.flowId) ?? cell.flowId} / ${stageName.get(cell.stageId) ?? cell.stageId}${owner}`);
    }
    for (const raid of state.raids.filter((item) => inRange(item.closedAt, start, end))) {
      lines.push(`- RAID closed: ${raid.title}`);
    }
  }
  lines.push('');

  lines.push('## Next week');
  lines.push('');
  const nextCells = state.cells.filter(
    (cell) => cell.status !== 'done' && cell.date && cell.date >= nextStart && cell.date <= nextEnd
  );
  const nextGates = state.gates.filter((gate) => gate.date >= nextStart && gate.date <= nextEnd);
  if (nextCells.length === 0 && nextGates.length === 0) {
    lines.push('- (none)');
  } else {
    for (const cell of nextCells) {
      const owner = cell.owner ? ` — ${cell.owner}` : '';
      lines.push(
        `- ${flowName.get(cell.flowId) ?? cell.flowId} / ${stageName.get(cell.stageId) ?? cell.stageId} (due ${cell.date})${owner}`
      );
    }
    for (const gate of nextGates) {
      lines.push(`- Gate: ${gate.name} (${gate.date})`);
    }
  }
  lines.push('');

  lines.push('## Decisions needed');
  lines.push('');
  if (state.decisions.length === 0) {
    lines.push('- (none)');
  } else {
    for (const decision of state.decisions) {
      const meta = [decision.owner, decision.dueDate ? `due ${decision.dueDate}` : ''].filter(Boolean).join(', ');
      lines.push(`- [ ] ${decision.text}${meta ? ` (${meta})` : ''}`);
    }
  }
  lines.push('');

  const risks = topRisks(state.raids, 5);
  lines.push('## Top 5 risks');
  lines.push('');
  if (risks.length === 0) {
    lines.push('(none)');
  } else {
    lines.push('#'.length > 0 ? '| # | Risk | Score | Owner | Response |' : '');
    lines.push('| --- | --- | --- | --- | --- |');
    risks.forEach((risk, index) => {
      lines.push(
        `| ${index + 1} | ${risk.title || '(untitled)'} | ${raidScore(risk)} | ${risk.owner || '—'} | ${
          risk.response || '—'
        } |`
      );
    });
  }
  lines.push('');

  return lines.join('\n');
}
