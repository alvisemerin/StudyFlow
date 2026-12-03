import { addDays, endOfWeek } from 'date-fns';
import type { Session, Task } from './types';
import { dayKey, todayKey, tomorrowKey, PRIORITY_META } from './utils';

export const FILTERS: { id: string; name: string; color: string }[] = [
  { id: 'today', name: 'Today', color: '#3BA55C' },
  { id: 'tomorrow', name: 'Tomorrow', color: '#F08C3A' },
  { id: 'week', name: 'This Week', color: '#8E5BE8' },
  { id: 'high', name: 'High Priority', color: '#E5534B' },
  { id: 'planned', name: 'Planned', color: '#2F8FE0' },
  { id: 'all', name: 'All Tasks', color: '#E8A23A' },
  { id: 'completed', name: 'Completed', color: '#8D8F94' },
];

export function matchFilter(t: Task, filter: string, weekStartsOn: 0 | 1 = 1): boolean {
  const today = todayKey();
  if (filter === 'completed') return t.status === 'done';
  if (t.status === 'done') return false;
  switch (filter) {
    case 'today': return !!t.dueDate && t.dueDate <= today;
    case 'tomorrow': return t.dueDate === tomorrowKey();
    case 'week': return !!t.dueDate && t.dueDate <= dayKey(endOfWeek(new Date(), { weekStartsOn }));
    case 'planned': return !!t.dueDate;
    case 'high': return t.priority === 'red';
    case 'all': return true;
  }
  if (filter.startsWith('project:')) return t.projectId === filter.slice(8);
  if (filter.startsWith('tag:')) return t.tags.includes(filter.slice(4));
  return true;
}

/** Smart sort: overdue first, then priority, then deadline, then newest. */
export function smartSort(a: Task, b: Task) {
  const today = todayKey();
  const ao = a.dueDate && a.dueDate < today ? 0 : 1;
  const bo = b.dueDate && b.dueDate < today ? 0 : 1;
  if (ao !== bo) return ao - bo;
  const ap = PRIORITY_META[a.priority].rank, bp = PRIORITY_META[b.priority].rank;
  if (ap !== bp) return ap - bp;
  const ad = a.dueDate || '9999', bd = b.dueDate || '9999';
  if (ad !== bd) return ad < bd ? -1 : 1;
  return b.createdAt - a.createdAt;
}

export function doneMinFor(taskId: string, sessions: Session[]) {
  let m = 0;
  for (const s of sessions) if (s.taskId === taskId) m += s.focusMin;
  return m;
}

/** Remaining estimated minutes for a set of tasks (estimate minus time already focused). */
export function remainingEstimate(tasks: Task[], sessions: Session[], focusMin: number) {
  let total = 0;
  for (const t of tasks) {
    if (t.status === 'done') continue;
    total += Math.max(0, t.estPomos * focusMin - doneMinFor(t.id, sessions));
  }
  return total;
}

export function defaultDueFor(filter: string): string | null {
  if (filter === 'today' || filter === 'week') return todayKey();
  if (filter === 'tomorrow') return tomorrowKey();
  if (filter === 'planned') return todayKey();
  return null;
}

export function filterTitle(filter: string, projects: { id: string; name: string }[]) {
  const f = FILTERS.find((x) => x.id === filter);
  if (f) return f.name;
  if (filter.startsWith('project:')) return projects.find((p) => p.id === filter.slice(8))?.name || 'Project';
  if (filter.startsWith('tag:')) return '#' + filter.slice(4);
  return 'Tasks';
}

export { addDays };
