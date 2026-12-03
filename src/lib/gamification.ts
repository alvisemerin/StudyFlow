import { addDays, getHours } from 'date-fns';
import type { Session, Task, Flashcard } from './types';
import { dayKey } from './utils';

export const LEVELS = [
  { level: 1, rank: 'Seedling', xp: 0 },
  { level: 2, rank: 'Sprout', xp: 100 },
  { level: 3, rank: 'Sapling', xp: 300 },
  { level: 4, rank: 'Young Tree', xp: 700 },
  { level: 5, rank: 'Forest Keeper', xp: 1500 },
  { level: 6, rank: 'Garden Architect', xp: 3000 },
  { level: 7, rank: 'Study Sage', xp: 6000 },
  { level: 8, rank: 'Ancient Oak', xp: 10000 },
];

export function levelInfo(xp: number) {
  let cur = LEVELS[0];
  for (const l of LEVELS) if (xp >= l.xp) cur = l;
  const next = LEVELS.find((l) => l.xp > xp);
  const progress = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { ...cur, next, progress };
}

export function focusDays(sessions: Session[]) {
  const map: Record<string, number> = {};
  for (const s of sessions) {
    const k = dayKey(s.start);
    map[k] = (map[k] || 0) + s.focusMin;
  }
  return map;
}

/** Streak counts consecutive days with focus or a rest day. Today without focus doesn't break the streak. */
export function computeStreak(sessions: Session[], restDays: Record<string, boolean>) {
  const days = focusDays(sessions);
  const has = (k: string) => (days[k] || 0) > 0 || !!restDays[k];
  let d = new Date();
  if (!has(dayKey(d))) d = addDays(d, -1);
  let streak = 0;
  while (has(dayKey(d))) {
    streak++;
    d = addDays(d, -1);
  }
  // best streak
  const keys = Object.keys({ ...days, ...restDays }).filter(has).sort();
  let best = 0, run = 0, prev: string | null = null;
  for (const k of keys) {
    if (prev && dayKey(addDays(new Date(prev + 'T12:00:00'), 1)) === k) run++;
    else run = 1;
    best = Math.max(best, run);
    prev = k;
  }
  return { streak, best: Math.max(best, streak) };
}

export interface Badge {
  id: string;
  name: string;
  desc: string;
  icon: string; // lucide icon name key
  earned: boolean;
  progress?: number; // 0..1
}

export function computeBadges(
  sessions: Session[],
  tasks: Task[],
  cards: Flashcard[],
  reviews: number,
  streakBest: number,
  projects: { id: string; name: string }[],
): Badge[] {
  const focus = sessions.filter((s) => s.status === 'completed' || s.focusMin >= 10);
  const pomos = sessions.filter((s) => s.status === 'completed' && s.kind !== 'manual').length;
  const totalMin = sessions.reduce((a, s) => a + s.focusMin, 0);
  const early = sessions.some((s) => getHours(s.start) < 8);
  const night = sessions.some((s) => getHours(s.start) >= 22);
  const bySubject: Record<string, number> = {};
  for (const s of sessions) if (s.projectId) bySubject[s.projectId] = (bySubject[s.projectId] || 0) + s.focusMin;
  const maxSubject = Math.max(0, ...Object.values(bySubject));
  const doneOnTime = tasks.some(
    (t) => t.status === 'done' && t.dueDate && t.completedAt && dayKey(t.completedAt) <= t.dueDate,
  );
  // comeback: a gap of 3+ days between focus days
  const keys = Object.keys(focusDays(sessions)).sort();
  let comeback = false;
  for (let i = 1; i < keys.length; i++) {
    const gap = (new Date(keys[i]).getTime() - new Date(keys[i - 1]).getTime()) / 86400000;
    if (gap >= 4) comeback = true;
  }
  const projectFinisher = projects.some((p) => {
    const ts = tasks.filter((t) => t.projectId === p.id);
    return ts.length >= 3 && ts.every((t) => t.status === 'done');
  });
  const tasksDone = tasks.filter((t) => t.status === 'done').length;

  const b = (id: string, name: string, desc: string, icon: string, value: number, target: number): Badge => ({
    id, name, desc, icon, earned: value >= target, progress: Math.min(1, value / target),
  });
  return [
    b('first', 'First Focus', 'Complete your first focus session', 'sprout', focus.length, 1),
    b('pomo10', '10 Pomodoros', 'Complete 10 Pomodoros', 'timer', pomos, 10),
    b('pomo100', '100 Pomodoros', 'Complete 100 Pomodoros', 'flame', pomos, 100),
    b('hours10', '10 Hours', 'Study for 10 hours in total', 'clock', totalMin, 600),
    b('hours100', '100 Hours Studied', 'Study for 100 hours in total', 'mountain', totalMin, 6000),
    b('streak7', '7-Day Streak', 'Study 7 days in a row', 'calendar-check', streakBest, 7),
    b('streak30', '30-Day Streak', 'Study 30 days in a row', 'crown', streakBest, 30),
    b('early', 'Early Bird', 'Focus before 8 AM', 'sunrise', early ? 1 : 0, 1),
    b('night', 'Night Owl', 'Focus after 10 PM', 'moon', night ? 1 : 0, 1),
    b('subject', 'Subject Master', '50 hours in one subject', 'graduation-cap', maxSubject, 3000),
    b('comeback', 'Comeback', 'Return after missing several days', 'rotate-ccw', comeback ? 1 : 0, 1),
    b('deadline', 'Deadline Hero', 'Complete a task before its deadline', 'shield-check', doneOnTime ? 1 : 0, 1),
    b('tasks50', 'Task Crusher', 'Complete 50 tasks', 'check-check', tasksDone, 50),
    b('revision', 'Revision Champion', 'Complete 100 flashcard reviews', 'layers', reviews, 100),
    b('cards', 'Card Maker', 'Create 25 flashcards', 'book-open', cards.length, 25),
    b('project', 'Project Finisher', 'Complete every task in a project', 'trophy', projectFinisher ? 1 : 0, 1),
  ];
}

export interface GardenCatalogItem {
  type: string;
  name: string;
  price: number;
  level: number;
  grows?: boolean;
  desc: string;
}

export const GARDEN_CATALOG: GardenCatalogItem[] = [
  { type: 'path', name: 'Stone Path', price: 2, level: 1, desc: 'A little stepping stone.' },
  { type: 'plank', name: 'Wooden Planks', price: 3, level: 1, desc: 'Warm wooden decking.' },
  { type: 'fence', name: 'Fence', price: 4, level: 1, desc: 'Keeps the bunnies out.' },
  { type: 'flower', name: 'Wildflowers', price: 5, level: 1, desc: 'A burst of colour.' },
  { type: 'bush', name: 'Bush', price: 8, level: 1, desc: 'Round and leafy.' },
  { type: 'tree', name: 'Oak Tree', price: 25, level: 1, grows: true, desc: 'Grows as you keep focusing.' },
  { type: 'tulip', name: 'Tulips', price: 6, level: 2, desc: 'Spring favourites.' },
  { type: 'lantern', name: 'Lantern', price: 15, level: 2, desc: 'Glows in the evening.' },
  { type: 'bench', name: 'Bench', price: 20, level: 2, desc: 'A place to rest on breaks.' },
  { type: 'pine', name: 'Pine Tree', price: 25, level: 2, grows: true, desc: 'Evergreen and tall.' },
  { type: 'pond', name: 'Pond', price: 45, level: 3, desc: 'Calm still water.' },
  { type: 'cherry', name: 'Cherry Blossom', price: 40, level: 3, grows: true, desc: 'Blooms with patience.' },
  { type: 'fountain', name: 'Fountain', price: 80, level: 4, desc: 'The sound of flowing water.' },
  { type: 'house', name: 'Cottage', price: 200, level: 4, desc: 'A cosy study cottage.' },
  { type: 'tower', name: 'Study Tower', price: 300, level: 5, desc: 'For the dedicated scholar.' },
];

export const landPrice = (land: number) => 100 * (land + 1);
export const gardenSize = (land: number) => ({ cols: 8 + land, rows: 5 + land });
export const MAX_LAND = 5;

export function dropsForSession(focusMin: number) {
  if (focusMin < 10) return 0;
  return Math.max(1, Math.round(focusMin / 25));
}

export function xpForSession(focusMin: number) {
  if (focusMin < 5) return 0;
  return Math.round((focusMin / 25) * 10);
}

export function xpForTask(estPomos: number) {
  return Math.min(50, 15 + Math.max(0, estPomos - 1) * 7);
}

export function currentSeason(setting: string): 'spring' | 'summer' | 'monsoon' | 'autumn' | 'winter' {
  if (setting !== 'auto') return setting as any;
  const m = new Date().getMonth();
  if (m <= 1 || m === 11) return 'winter';
  if (m <= 4) return 'spring';
  if (m === 5) return 'summer';
  if (m <= 8) return 'monsoon';
  return 'autumn';
}
