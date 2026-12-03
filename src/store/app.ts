import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addDays, addMonths, addWeeks, differenceInCalendarDays, isWeekend, parseISO } from 'date-fns';
import type {
  Exam, Flashcard, Garden, Habit, Mistake, Priority, Project, Session, Settings, SoundPreset, SubTask, Task,
} from '../lib/types';
import { dayKey, todayKey, tomorrowKey, uid } from '../lib/utils';
import {
  GARDEN_CATALOG, MAX_LAND, dropsForSession, gardenSize, landPrice, levelInfo, xpForSession, xpForTask,
} from '../lib/gamification';
import { useUI } from './ui';

export const DEFAULT_SETTINGS: Settings = {
  name: 'Student',
  focusMin: 25,
  shortMin: 5,
  longMin: 15,
  longEvery: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  notifications: true,
  alarmSound: true,
  alarmVolume: 0.6,
  warnBeforeEnd: true,
  askIntention: true,
  askReflection: true,
  openFocusOnStart: true,
  miniTimer: true,
  dailyGoalMin: 180,
  theme: 'light',
  accent: 'tomato',
  focusBg: 'fern',
  superBgOpacity: 0.75,
  reducedMotion: false,
  soundsOnlyDuringFocus: false,
  weekStartsOn: 1,
  mix: { rain: 0.5 },
  masterVolume: 0.8,
  soundPresets: [
    { name: 'Rainy Study', mix: { rain: 0.6, brown: 0.2 } },
    { name: 'Deep Maths Practice', mix: { brown: 0.45, rain: 0.25 } },
    { name: 'Late Night Revision', mix: { crickets: 0.35, fire: 0.4, wind: 0.15 } },
    { name: 'Library Mode', mix: { library: 0.6, pink: 0.1 } },
    { name: 'Exam Sprint', mix: { binaural: 0.25, brown: 0.3 } },
    { name: 'Cafe Corner', mix: { cafe: 0.55, lofi: 0.3 } },
    { name: 'Forest Morning', mix: { forest: 0.5, birds: 0.4 } },
  ],
  season: 'auto',
  countdownMin: 45,
  tagColors: {},
};

function seed() {
  const projects: Project[] = [
    { id: 'inbox', name: 'Inbox', color: '#8D8F94', kind: 'project' },
    { id: 'maths', name: 'Maths', color: '#2F8FE0', kind: 'subject' },
    { id: 'physics', name: 'Physics', color: '#E5534B', kind: 'subject' },
    { id: 'chem', name: 'Chemistry', color: '#22A6A0', kind: 'subject' },
    { id: 'cs', name: 'Computer Science', color: '#8E5BE8', kind: 'subject' },
    { id: 'college', name: 'College Project', color: '#F08C3A', kind: 'project' },
    { id: 'personal', name: 'Personal', color: '#3BA55C', kind: 'project' },
  ];
  const t = todayKey();
  const mk = (p: Partial<Task>): Task => ({
    id: uid(), title: '', note: '', projectId: 'inbox', tags: [], priority: 'none', dueDate: t, estPomos: 1,
    status: 'todo', subtasks: [], repeat: 'none', reminder: null, links: [], createdAt: Date.now(), ...p,
  });
  const tasks: Task[] = [
    mk({ title: 'Kinematics numericals', projectId: 'physics', priority: 'red', estPomos: 3, tags: ['exam', 'practice'],
      subtasks: [{ id: uid(), title: 'Chapter 2 exercises', done: false }, { id: uid(), title: 'Past paper Q4–Q8', done: false }] }),
    mk({ title: 'Solve 20 integration problems', projectId: 'maths', priority: 'yellow', estPomos: 4, tags: ['practice'] }),
    mk({ title: 'Write project report — section 3', projectId: 'college', priority: 'red', estPomos: 2, tags: ['assignment'], dueDate: tomorrowKey() }),
    mk({ title: 'Read Chapter 4 — Thermodynamics', projectId: 'chem', priority: 'green', estPomos: 2, tags: ['reading'] }),
    mk({ title: 'Revise sorting algorithms', projectId: 'cs', priority: 'green', estPomos: 1, tags: ['revision'], dueDate: dayKey(addDays(new Date(), 3)) }),
  ];
  const cards: Flashcard[] = [
    { q: "Newton's second law", a: 'F = m·a — net force equals mass times acceleration.', p: 'physics' },
    { q: 'Derivative of sin(x)', a: 'cos(x)', p: 'maths' },
    { q: 'Time complexity of merge sort', a: 'O(n log n) in all cases', p: 'cs' },
    { q: 'Avogadro constant', a: '6.022 × 10²³ per mole', p: 'chem' },
  ].map((c) => ({ id: uid(), projectId: c.p, question: c.q, answer: c.a, interval: 0, due: t, reps: 0, lapses: 0, createdAt: Date.now() }));
  return { projects, tasks, cards };
}

interface AppState {
  settings: Settings;
  projects: Project[];
  tasks: Task[];
  sessions: Session[];
  cards: Flashcard[];
  mistakes: Mistake[];
  exams: Exam[];
  habits: Habit[];
  garden: Garden;
  xp: number;
  reviews: number;
  restDays: Record<string, boolean>;
  seenBadges: string[];
  onboarded: boolean;

  updateSettings: (p: Partial<Settings>) => void;
  addXP: (n: number, reason?: string) => void;

  addTask: (p: Partial<Task> & { title: string }) => Task;
  updateTask: (id: string, p: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subId: string) => void;
  updateSubtask: (taskId: string, subId: string, p: Partial<SubTask>) => void;
  deleteSubtask: (taskId: string, subId: string) => void;

  addProject: (name: string, color: string, kind: Project['kind']) => Project;
  updateProject: (id: string, p: Partial<Project>) => void;
  deleteProject: (id: string) => void;

  addSession: (s: Omit<Session, 'id'>) => Session;
  updateSession: (id: string, p: Partial<Session>) => void;
  deleteSession: (id: string) => void;

  addCard: (c: Pick<Flashcard, 'question' | 'answer' | 'projectId'>) => void;
  updateCard: (id: string, p: Partial<Flashcard>) => void;
  deleteCard: (id: string) => void;
  reviewCard: (id: string, rating: 'again' | 'hard' | 'good' | 'easy') => void;

  addMistake: (m: Omit<Mistake, 'id' | 'createdAt' | 'resolved'>) => void;
  updateMistake: (id: string, p: Partial<Mistake>) => void;
  deleteMistake: (id: string) => void;

  addExam: (e: Omit<Exam, 'id' | 'createdAt'>) => Exam;
  updateExam: (id: string, p: Partial<Exam>) => void;
  deleteExam: (id: string) => void;
  generateExamPlan: (id: string) => number;

  addHabit: (name: string, color: string) => void;
  toggleHabit: (id: string, day: string) => void;
  deleteHabit: (id: string) => void;

  buyItem: (type: string) => boolean;
  buyLand: () => boolean;
  placeItem: (type: string, x: number, y: number) => boolean;
  moveItem: (id: string, x: number, y: number) => void;
  storeItem: (id: string) => void;

  toggleRestDay: (day: string) => void;
  markBadgesSeen: (ids: string[]) => void;
  importData: (data: any) => void;
  resetExperience: () => void;
  resetAll: () => void;
  loadDemo: () => void;
}

/** Progress that is safe to move between StudyFlow devices. Active timer state,
 * audio blobs and import metadata deliberately do not belong here. */
export interface StudySnapshot {
  settings: Settings;
  projects: Project[];
  tasks: Task[];
  sessions: Session[];
  cards: Flashcard[];
  mistakes: Mistake[];
  exams: Exam[];
  habits: Habit[];
  garden: Garden;
  xp: number;
  reviews: number;
  restDays: Record<string, boolean>;
  seenBadges: string[];
}

const NEXT_INTERVALS = [1, 3, 7, 14, 30, 60, 120];

function nextDue(task: Task): string | null {
  const base = task.dueDate ? parseISO(task.dueDate) : new Date();
  switch (task.repeat) {
    case 'daily': return dayKey(addDays(base, 1));
    case 'weekdays': {
      let d = addDays(base, 1);
      while (isWeekend(d)) d = addDays(d, 1);
      return dayKey(d);
    }
    case 'weekly': return dayKey(addWeeks(base, 1));
    case 'monthly': return dayKey(addMonths(base, 1));
    default: return null;
  }
}

const s0 = seed();

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      projects: s0.projects,
      tasks: s0.tasks,
      sessions: [],
      cards: s0.cards,
      mistakes: [],
      exams: [],
      habits: [
        { id: uid(), name: 'Study every day', color: '#3BA55C', days: {}, createdAt: Date.now() },
        { id: uid(), name: 'Sleep before midnight', color: '#5B6CE8', days: {}, createdAt: Date.now() },
        { id: uid(), name: 'Read 20 pages', color: '#F08C3A', days: {}, createdAt: Date.now() },
      ],
      garden: { drops: 10, totalDrops: 10, land: 0, inventory: { flower: 2, tree: 1 }, items: [] },
      xp: 0,
      reviews: 0,
      restDays: {},
      seenBadges: [],
      onboarded: false,

      updateSettings: (p) => set({ settings: { ...get().settings, ...p } }),

      addXP: (n, reason) => {
        if (n <= 0) return;
        const before = levelInfo(get().xp);
        const xp = get().xp + n;
        set({ xp });
        const after = levelInfo(xp);
        if (after.level > before.level) {
          useUI.getState().toast({ text: `Level up! You are now a ${after.rank}`, sub: `Level ${after.level} — new garden items unlocked`, tone: 'badge' });
        } else if (reason) {
          useUI.getState().toast({ text: `+${n} XP`, sub: reason, tone: 'xp' });
        }
      },

      addTask: (p) => {
        const task: Task = {
          id: uid(), note: '', projectId: 'inbox', tags: [], priority: 'none', dueDate: null, estPomos: 1,
          status: 'todo', subtasks: [], repeat: 'none', reminder: null, links: [], createdAt: Date.now(), ...p,
        };
        set({ tasks: [task, ...get().tasks] });
        return task;
      },
      updateTask: (id, p) => set({ tasks: get().tasks.map((t) => (t.id === id ? { ...t, ...p } : t)) }),
      deleteTask: (id) => set({ tasks: get().tasks.filter((t) => t.id !== id) }),
      toggleTask: (id) => {
        const t = get().tasks.find((x) => x.id === id);
        if (!t) return;
        if (t.status === 'done') {
          get().updateTask(id, { status: 'todo', completedAt: undefined });
          return;
        }
        const tasks = get().tasks.map((x) => (x.id === id ? { ...x, status: 'done' as const, completedAt: Date.now() } : x));
        const nd = nextDue(t);
        if (nd) {
          tasks.unshift({
            ...t, id: uid(), status: 'todo', completedAt: undefined, dueDate: nd, createdAt: Date.now(), reminded: false,
            subtasks: t.subtasks.map((s) => ({ ...s, id: uid(), done: false })),
          });
        }
        set({ tasks });
        get().addXP(xpForTask(t.estPomos), `Task completed: ${t.title}`);
      },
      addSubtask: (taskId, title) => {
        const t = get().tasks.find((x) => x.id === taskId);
        if (!t || !title.trim()) return;
        get().updateTask(taskId, { subtasks: [...t.subtasks, { id: uid(), title: title.trim(), done: false }] });
      },
      toggleSubtask: (taskId, subId) => {
        const t = get().tasks.find((x) => x.id === taskId);
        if (!t) return;
        const sub = t.subtasks.find((s) => s.id === subId);
        get().updateTask(taskId, { subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)) });
        if (sub && !sub.done) get().addXP(5, 'Sub-task finished');
      },
      updateSubtask: (taskId, subId, p) => {
        const t = get().tasks.find((x) => x.id === taskId);
        if (!t) return;
        get().updateTask(taskId, { subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, ...p } : s)) });
      },
      deleteSubtask: (taskId, subId) => {
        const t = get().tasks.find((x) => x.id === taskId);
        if (!t) return;
        get().updateTask(taskId, { subtasks: t.subtasks.filter((s) => s.id !== subId) });
      },

      addProject: (name, color, kind) => {
        const p: Project = { id: uid(), name, color, kind };
        set({ projects: [...get().projects, p] });
        return p;
      },
      updateProject: (id, p) => set({ projects: get().projects.map((x) => (x.id === id ? { ...x, ...p } : x)) }),
      deleteProject: (id) => {
        if (id === 'inbox') return;
        set({
          projects: get().projects.filter((p) => p.id !== id),
          tasks: get().tasks.map((t) => (t.projectId === id ? { ...t, projectId: 'inbox' } : t)),
        });
      },

      addSession: (s) => {
        const session: Session = { ...s, id: uid() };
        set({ sessions: [...get().sessions, session] });
        const drops = s.kind === 'manual' ? 0 : dropsForSession(s.focusMin);
        if (drops) {
          const g = get().garden;
          set({ garden: { ...g, drops: g.drops + drops, totalDrops: g.totalDrops + drops } });
          useUI.getState().toast({ text: `+${drops} focus credit${drops === 1 ? '' : 's'} earned`, sub: `Balance: ${g.drops + drops} water drops · spend them in your garden`, tone: 'xp' });
        }
        const xp = xpForSession(s.focusMin);
        get().addXP(xp, `${Math.round(s.focusMin)} min focused${drops ? ` · +${drops} water drop${drops > 1 ? 's' : ''}` : ''}`);
        return session;
      },
      updateSession: (id, p) => set({ sessions: get().sessions.map((s) => (s.id === id ? { ...s, ...p } : s)) }),
      deleteSession: (id) => set({ sessions: get().sessions.filter((s) => s.id !== id) }),

      addCard: (c) =>
        set({
          cards: [
            ...get().cards,
            { ...c, id: uid(), interval: 0, due: todayKey(), reps: 0, lapses: 0, createdAt: Date.now() },
          ],
        }),
      updateCard: (id, p) => set({ cards: get().cards.map((c) => (c.id === id ? { ...c, ...p } : c)) }),
      deleteCard: (id) => set({ cards: get().cards.filter((c) => c.id !== id) }),
      reviewCard: (id, rating) => {
        const c = get().cards.find((x) => x.id === id);
        if (!c) return;
        let interval: number;
        let lapses = c.lapses;
        const idx = NEXT_INTERVALS.findIndex((i) => i > c.interval);
        const nextStep = NEXT_INTERVALS[idx === -1 ? NEXT_INTERVALS.length - 1 : idx];
        if (rating === 'again') { interval = 0; lapses++; }
        else if (rating === 'hard') interval = Math.max(1, Math.round(c.interval * 1.2));
        else if (rating === 'good') interval = c.interval === 0 ? 1 : Math.max(nextStep, Math.round(c.interval * 2));
        else interval = c.interval === 0 ? 3 : Math.max(NEXT_INTERVALS[Math.min(NEXT_INTERVALS.length - 1, idx + 1)] || nextStep, Math.round(c.interval * 3));
        get().updateCard(id, { interval, lapses, reps: c.reps + 1, due: dayKey(addDays(new Date(), interval)) });
        set({ reviews: get().reviews + 1 });
        if (rating !== 'again') get().addXP(1);
      },

      addMistake: (m) => set({ mistakes: [{ ...m, id: uid(), createdAt: Date.now(), resolved: false }, ...get().mistakes] }),
      updateMistake: (id, p) => set({ mistakes: get().mistakes.map((m) => (m.id === id ? { ...m, ...p } : m)) }),
      deleteMistake: (id) => set({ mistakes: get().mistakes.filter((m) => m.id !== id) }),

      addExam: (e) => {
        const exam: Exam = { ...e, id: uid(), createdAt: Date.now() };
        set({ exams: [...get().exams, exam] });
        return exam;
      },
      updateExam: (id, p) => set({ exams: get().exams.map((e) => (e.id === id ? { ...e, ...p } : e)) }),
      deleteExam: (id) =>
        set({ exams: get().exams.filter((e) => e.id !== id), tasks: get().tasks.map((t) => (t.examId === id ? { ...t, examId: undefined } : t)) }),
      generateExamPlan: (id) => {
        const exam = get().exams.find((e) => e.id === id);
        if (!exam) return 0;
        const examDate = parseISO(exam.date);
        const daysLeft = Math.max(1, differenceInCalendarDays(examDate, new Date()));
        const topics = exam.topics.length ? exam.topics : ['Syllabus review'];
        const plan: { title: string; tags: string[]; est: number }[] = [
          ...topics.map((tp) => ({ title: `${tp} — revision`, tags: ['exam', 'revision'], est: 2 })),
        ];
        if (daysLeft >= topics.length + 1) plan.push({ title: 'Mixed practice test', tags: ['exam', 'practice'], est: 3 });
        if (daysLeft >= topics.length + 2) plan.push({ title: 'Weak-topic review', tags: ['exam', 'revision'], est: 2 });
        if (daysLeft >= topics.length + 3) plan.push({ title: 'Full mock test', tags: ['exam', 'practice'], est: 4 });
        const slots = Math.min(daysLeft, plan.length);
        const start = addDays(examDate, -slots);
        const created = plan.map((p, i) => {
          const dayOffset = Math.min(slots - 1, Math.floor((i * slots) / plan.length));
          const due = addDays(start, dayOffset);
          const diff = differenceInCalendarDays(due, new Date());
          const priority: Priority = diff <= 2 ? 'red' : diff <= 5 ? 'yellow' : 'green';
          return {
            id: uid(), title: p.title, note: `Auto-planned for ${exam.title}`, projectId: exam.projectId || 'inbox',
            tags: p.tags, priority, dueDate: dayKey(due), estPomos: p.est, status: 'todo' as const, subtasks: [],
            repeat: 'none' as const, reminder: null, links: [], createdAt: Date.now(), examId: exam.id,
          };
        });
        set({ tasks: [...created, ...get().tasks] });
        return created.length;
      },

      addHabit: (name, color) => set({ habits: [...get().habits, { id: uid(), name, color, days: {}, createdAt: Date.now() }] }),
      toggleHabit: (id, day) =>
        set({
          habits: get().habits.map((h) => (h.id === id ? { ...h, days: { ...h.days, [day]: !h.days[day] } } : h)),
        }),
      deleteHabit: (id) => set({ habits: get().habits.filter((h) => h.id !== id) }),

      buyItem: (type) => {
        const item = GARDEN_CATALOG.find((i) => i.type === type);
        const g = get().garden;
        if (!item || g.drops < item.price) return false;
        if (levelInfo(get().xp).level < item.level) return false;
        set({ garden: { ...g, drops: g.drops - item.price, inventory: { ...g.inventory, [type]: (g.inventory[type] || 0) + 1 } } });
        return true;
      },
      buyLand: () => {
        const g = get().garden;
        const price = landPrice(g.land);
        if (g.land >= MAX_LAND || g.drops < price) return false;
        set({ garden: { ...g, drops: g.drops - price, land: g.land + 1 } });
        return true;
      },
      placeItem: (type, x, y) => {
        const g = get().garden;
        if (!g.inventory[type]) return false;
        const { cols, rows } = gardenSize(g.land);
        if (x >= cols || y >= rows) return false;
        if (g.items.some((i) => i.x === x && i.y === y)) return false;
        const pomos = get().sessions.filter((s) => s.status === 'completed').length;
        set({
          garden: {
            ...g,
            inventory: { ...g.inventory, [type]: g.inventory[type] - 1 },
            items: [...g.items, { id: uid(), type, x, y, placedAtPomos: pomos }],
          },
        });
        return true;
      },
      moveItem: (id, x, y) => {
        const g = get().garden;
        if (g.items.some((i) => i.x === x && i.y === y)) return;
        set({ garden: { ...g, items: g.items.map((i) => (i.id === id ? { ...i, x, y } : i)) } });
      },
      storeItem: (id) => {
        const g = get().garden;
        const it = g.items.find((i) => i.id === id);
        if (!it) return;
        set({
          garden: {
            ...g,
            items: g.items.filter((i) => i.id !== id),
            inventory: { ...g.inventory, [it.type]: (g.inventory[it.type] || 0) + 1 },
          },
        });
      },

      toggleRestDay: (day) => set({ restDays: { ...get().restDays, [day]: !get().restDays[day] } }),
      markBadgesSeen: (ids) => set({ seenBadges: Array.from(new Set([...get().seenBadges, ...ids])) }),
      importData: (data) => {
        const keys = ['settings', 'projects', 'tasks', 'sessions', 'cards', 'mistakes', 'exams', 'habits', 'garden', 'xp', 'reviews', 'restDays', 'seenBadges'] as const;
        const patch: any = {};
        for (const k of keys) if (data[k] !== undefined) patch[k] = data[k];
        if (patch.settings) patch.settings = { ...DEFAULT_SETTINGS, ...patch.settings };
        set(patch);
      },
      resetExperience: () => set({ xp: 0 }),
      resetAll: () => {
        set({
          settings: structuredClone(DEFAULT_SETTINGS),
          projects: [{ id: 'inbox', name: 'Inbox', color: '#8D8F94', kind: 'project' }],
          tasks: [], sessions: [], cards: [], mistakes: [], exams: [], habits: [],
          garden: { drops: 10, totalDrops: 10, land: 0, inventory: { flower: 2, tree: 1 }, items: [] },
          xp: 0, reviews: 0, restDays: {}, seenBadges: [], onboarded: false,
        });
      },
      loadDemo: () => {
        const st = get();
        const projs = st.projects.filter((p) => p.id !== 'inbox');
        if (!projs.length) projs.push(st.projects.find(p => p.id === 'inbox') || { id: 'inbox', name: 'Inbox', color: '#8D8F94', kind: 'project' });
        const sessions: Session[] = [];
        const now = new Date();
        for (let d = 45; d >= 0; d--) {
          if (Math.random() < 0.15 && d > 0) continue;
          const day = addDays(now, -d);
          const count = 2 + Math.floor(Math.random() * 6);
          let hour = 7 + Math.floor(Math.random() * 6);
          let minute = Math.floor(Math.random() * 30);
          for (let i = 0; i < count; i++) {
            const p = projs[Math.floor(Math.random() * projs.length)];
            const task = st.tasks.find((t) => t.projectId === p.id);
            const start = new Date(day);
            start.setHours(hour, minute, 0, 0);
            if (start.getTime() > Date.now() - 30 * 60000) break;
            const len = Math.random() < 0.2 ? 50 : 25;
            sessions.push({
              id: uid(), taskId: task?.id || null, projectId: p.id, start: start.getTime(), end: start.getTime() + len * 60000,
              plannedMin: len, focusMin: len, kind: 'pomodoro', status: 'completed', distractions: Math.random() < 0.3 ? [['Phone', 'Social media', 'Noise', 'Sleepiness'][Math.floor(Math.random() * 4)]] : [],
              reflection: { quality: (1 + Math.floor(Math.random() * 4)) as 1 | 2 | 3 | 4, energy: (['low', 'medium', 'high'] as const)[Math.floor(Math.random() * 3)] },
            });
            minute += len + 5 + Math.floor(Math.random() * 25);
            hour += Math.floor(minute / 60);
            minute %= 60;
            if (Math.random() < 0.25) hour += 2 + Math.floor(Math.random() * 3);
            if (hour > 22) break;
          }
        }
        const drops = sessions.reduce((a, s) => a + dropsForSession(s.focusMin), 0);
        const xp = sessions.reduce((a, s) => a + xpForSession(s.focusMin), 0);
        set({
          sessions: [...st.sessions, ...sessions].sort((a, b) => a.start - b.start),
          garden: { ...st.garden, drops: st.garden.drops + drops, totalDrops: st.garden.totalDrops + drops },
          xp: st.xp + xp,
        });
      },
    }),
    {
      name: 'studyflow-data',
      version: 1,
      merge: (persisted: any, current) => ({
        ...current,
        ...persisted,
        settings: {
          ...DEFAULT_SETTINGS,
          ...(persisted?.settings || {}),
          // Lift only the previous release's exact default; keep user-adjusted values.
          superBgOpacity: persisted?.settings?.superBgOpacity === 0.16
            ? DEFAULT_SETTINGS.superBgOpacity
            : persisted?.settings?.superBgOpacity ?? DEFAULT_SETTINGS.superBgOpacity,
        },
      }),
    },
  ),
);

export function exportJSON() {
  const snapshot = getStudySnapshot();
  return JSON.stringify(
    { app: 'StudyFlow', version: 1, exportedAt: new Date().toISOString(), ...snapshot },
    null, 2,
  );
}

export function getStudySnapshot(): StudySnapshot {
  const s = useApp.getState();
  return {
    settings: s.settings,
    projects: s.projects,
    tasks: s.tasks,
    sessions: s.sessions,
    cards: s.cards,
    mistakes: s.mistakes,
    exams: s.exams,
    habits: s.habits,
    garden: s.garden,
    xp: s.xp,
    reviews: s.reviews,
    restDays: s.restDays,
    seenBadges: s.seenBadges,
  };
}

export function exportSessionsCSV() {
  const s = useApp.getState();
  const proj = (id: string | null) => s.projects.find((p) => p.id === id)?.name || '';
  const task = (id: string | null) => s.tasks.find((t) => t.id === id)?.title || '';
  const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [
    ['start', 'end', 'task', 'subject/project', 'kind', 'status', 'planned_min', 'focus_min', 'intention', 'distractions', 'quality', 'energy', 'note'],
    ...s.sessions.map((x) => [
      new Date(x.start).toISOString(), new Date(x.end).toISOString(), task(x.taskId), proj(x.projectId), x.kind, x.status,
      x.plannedMin, x.focusMin.toFixed(1), x.intention, x.distractions.join('; '), x.reflection?.quality, x.reflection?.energy, x.reflection?.note,
    ]),
  ];
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}

export function exportTasksCSV() {
  const s = useApp.getState();
  const proj = (id: string | null) => s.projects.find((p) => p.id === id)?.name || '';
  const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [
    ['title', 'project', 'priority', 'due', 'status', 'est_pomodoros', 'actual_min', 'tags', 'subtasks', 'note'],
    ...s.tasks.map((t) => {
      const actual = s.sessions.filter((x) => x.taskId === t.id).reduce((a, x) => a + x.focusMin, 0);
      return [t.title, proj(t.projectId), t.priority, t.dueDate, t.status, t.estPomos, actual.toFixed(1), t.tags.join(' '),
        t.subtasks.map((x) => (x.done ? '[x] ' : '[ ] ') + x.title).join('; '), t.note];
    }),
  ];
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}

/** Per-task focus statistics with extra-time tracking. */
export function taskStats(task: Task, sessions: Session[], focusMin: number) {
  const ss = sessions.filter((s) => s.taskId === task.id);
  const actualMin = ss.reduce((a, s) => a + s.focusMin, 0);
  const completedPomos = ss.filter((s) => s.status === 'completed' && s.kind !== 'stopwatch').length +
    Math.floor(ss.filter((s) => s.kind === 'stopwatch' || s.status === 'abandoned').reduce((a, s) => a + s.focusMin, 0) / focusMin);
  const plannedMin = task.estPomos * focusMin;
  const extraMin = Math.max(0, actualMin - plannedMin);
  const last = ss.length ? Math.max(...ss.map((s) => s.end)) : null;
  const avg = ss.length ? actualMin / ss.length : 0;
  const distractions = ss.reduce((a, s) => a + s.distractions.length, 0);
  return { sessions: ss, actualMin, completedPomos, plannedMin, extraMin, last, avg, distractions };
}
