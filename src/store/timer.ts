import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useApp } from './app';
import { useUI } from './ui';
import { audio } from '../lib/audio';
import { notify } from '../lib/desktop';

export type TimerMode = 'pomodoro' | 'stopwatch' | 'countdown';
export type Phase = 'focus' | 'short' | 'long';
export type Status = 'idle' | 'running' | 'paused';

interface TimerState {
  mode: TimerMode;
  phase: Phase;
  status: Status;
  taskId: string | null;
  intention: string;
  durationMs: number;
  endAt: number | null;
  remainingMs: number;
  phaseStart: number | null;
  accumMs: number;
  resumeAt: number | null;
  round: number;
  distractions: string[];
  warned: boolean;

  setMode: (m: TimerMode) => void;
  setTask: (id: string | null) => void;
  setIntention: (s: string) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  toggle: () => void;
  stop: () => void;
  reset: () => void;
  skip: () => void;
  tick: () => void;
  logDistraction: (d: string) => void;
  syncIdle: () => void;
}

const settings = () => useApp.getState().settings;

export function phaseMinutes(mode: TimerMode, phase: Phase) {
  const s = settings();
  if (mode === 'stopwatch') return 0;
  if (mode === 'countdown') return s.countdownMin;
  return phase === 'focus' ? s.focusMin : phase === 'short' ? s.shortMin : s.longMin;
}

export const elapsedMs = (t: Pick<TimerState, 'status' | 'accumMs' | 'resumeAt'>, now = Date.now()) =>
  t.accumMs + (t.status === 'running' && t.resumeAt ? now - t.resumeAt : 0);

export const remainingMs = (t: Pick<TimerState, 'status' | 'endAt' | 'remainingMs'>, now = Date.now()) =>
  t.status === 'running' && t.endAt ? Math.max(0, t.endAt - now) : t.remainingMs;

function bell(kind: 'end' | 'break' | 'warn') {
  const s = settings();
  if (s.alarmSound) {
    try { audio.bell(s.alarmVolume, kind); } catch { /* ignore */ }
  }
}

function sysNotify(title: string, body: string) {
  if (settings().notifications) notify(title, body);
}

export const useTimer = create<TimerState>()(
  persist(
    (set, get) => {
      const idleFor = (mode: TimerMode, phase: Phase): Partial<TimerState> => {
        const ms = phaseMinutes(mode, phase) * 60000;
        return {
          mode, phase, status: 'idle', durationMs: ms, remainingMs: ms, endAt: null, phaseStart: null,
          accumMs: 0, resumeAt: null, warned: false, ...(phase === 'focus' ? { distractions: [] } : {}),
        };
      };

      const record = (status: 'completed' | 'abandoned', focusMs: number) => {
        const t = get();
        const app = useApp.getState();
        const task = app.tasks.find((x) => x.id === t.taskId);
        const now = Date.now();
        const focusMin = focusMs / 60000;
        if (focusMin < 1) return null;
        const session = app.addSession({
          taskId: task?.id || null,
          projectId: task?.projectId || null,
          start: t.phaseStart || now - focusMs,
          end: now,
          plannedMin: t.mode === 'stopwatch' ? 0 : t.durationMs / 60000,
          focusMin,
          kind: t.mode,
          status,
          intention: t.intention || undefined,
          distractions: t.distractions,
        });
        if (settings().askReflection && focusMin >= 5) useUI.getState().setReflection(session.id);
        // extra-time feedback
        if (task) {
          const sessions = useApp.getState().sessions.filter((s) => s.taskId === task.id);
          const actual = sessions.reduce((a, s) => a + s.focusMin, 0);
          const planned = task.estPomos * settings().focusMin;
          if (actual > planned && actual - focusMin <= planned) {
            useUI.getState().toast({
              text: 'Planned time reached',
              sub: `"${task.title}" is now ${Math.round(actual - planned)} min over its ${task.estPomos}-Pomodoro estimate`,
              tone: 'warn',
            });
          }
        }
        return session;
      };

      const complete = () => {
        const t = get();
        if (t.phase === 'focus') {
          record('completed', t.durationMs);
          const task = useApp.getState().tasks.find((x) => x.id === t.taskId);
          if (t.mode === 'countdown') {
            bell('end');
            sysNotify('Countdown finished', task ? `Great work on "${task.title}"` : 'Time is up!');
            set(idleFor('countdown', 'focus'));
            return;
          }
          const round = t.round + 1;
          const next: Phase = round % settings().longEvery === 0 ? 'long' : 'short';
          bell('end');
          sysNotify('Focus session complete', `${next === 'long' ? 'Long' : 'Short'} break: ${phaseMinutes('pomodoro', next)} min. Stand up, stretch, hydrate.`);
          set({ ...idleFor('pomodoro', next), round });
          if (settings().autoStartBreaks) get().start();
        } else {
          bell('break');
          sysNotify('Break is over', 'Ready for the next focus session?');
          const round = t.phase === 'long' ? 0 : t.round;
          set({ ...idleFor('pomodoro', 'focus'), round });
          if (settings().autoStartFocus) get().start();
        }
      };

      return {
        mode: 'pomodoro',
        phase: 'focus',
        status: 'idle',
        taskId: null,
        intention: '',
        durationMs: 25 * 60000,
        endAt: null,
        remainingMs: 25 * 60000,
        phaseStart: null,
        accumMs: 0,
        resumeAt: null,
        round: 0,
        distractions: [],
        warned: false,

        setMode: (mode) => {
          // Changing modes must never discard an active or paused session. The
          // Focus view disables this control while active and explains why.
          if (get().status !== 'idle') return;
          set({ ...idleFor(mode, 'focus'), round: 0 });
        },
        setTask: (taskId) => set({ taskId }),
        setIntention: (intention) => set({ intention }),
        start: () => {
          const t = get();
          if (t.status === 'running') return;
          if (t.status === 'paused') return get().resume();
          const now = Date.now();
          const ms = phaseMinutes(t.mode, t.phase) * 60000;
          set({
            status: 'running', phaseStart: now, accumMs: 0, resumeAt: now, durationMs: ms, remainingMs: ms,
            endAt: t.mode === 'stopwatch' ? null : now + ms, warned: false,
          });
        },
        pause: () => {
          const t = get();
          if (t.status !== 'running') return;
          const now = Date.now();
          set({
            status: 'paused', accumMs: elapsedMs(t, now), resumeAt: null,
            remainingMs: t.endAt ? Math.max(0, t.endAt - now) : t.remainingMs, endAt: null,
          });
        },
        resume: () => {
          const t = get();
          if (t.status !== 'paused') return;
          const now = Date.now();
          set({ status: 'running', resumeAt: now, endAt: t.mode === 'stopwatch' ? null : now + t.remainingMs });
        },
        toggle: () => {
          const s = get().status;
          if (s === 'running') get().pause();
          else get().start();
        },
        stop: () => {
          const t = get();
          if (t.status !== 'idle' && t.phase === 'focus') {
            record(t.mode === 'stopwatch' ? 'completed' : 'abandoned', elapsedMs(t));
          }
          set({ ...idleFor(t.mode, 'focus'), intention: '' });
        },
        reset: () => {
          // Intentionally does not call stop()/record(): app reset owns this
          // hook and a full reset must not create an abandoned session.
          set({ ...idleFor('pomodoro', 'focus'), taskId: null, intention: '', round: 0, distractions: [] });
        },
        skip: () => {
          const t = get();
          if (t.phase === 'focus') {
            if (t.mode === 'stopwatch') return get().stop();
            if (t.status === 'idle') {
              // jump straight to a break
              set(idleFor('pomodoro', 'short'));
              return;
            }
            record('completed', elapsedMs(t));
            const round = t.round + 1;
            const next: Phase = round % settings().longEvery === 0 ? 'long' : 'short';
            set({ ...idleFor('pomodoro', next), round });
            if (settings().autoStartBreaks) get().start();
          } else {
            const round = t.phase === 'long' ? 0 : t.round;
            set({ ...idleFor('pomodoro', 'focus'), round });
            get().start();
          }
        },
        tick: () => {
          const t = get();
          if (t.status !== 'running' || t.mode === 'stopwatch' || !t.endAt) return;
          const rem = t.endAt - Date.now();
          if (rem <= 0) return complete();
          if (settings().warnBeforeEnd && !t.warned && t.phase === 'focus' && rem <= 60000 && t.durationMs > 3 * 60000) {
            set({ warned: true });
            bell('warn');
            sysNotify('1 minute left', 'Wrap up your current thought.');
          }
        },
        logDistraction: (d) => set({ distractions: [...get().distractions, d] }),
        syncIdle: () => {
          const t = get();
          if (t.status !== 'idle') return;
          const next = idleFor(t.mode, t.phase);
          // Avoid persistence churn and, more importantly, avoid making a
          // settings subscription look like a timer reset when nothing changed.
          if (
            t.durationMs === next.durationMs && t.remainingMs === next.remainingMs &&
            t.endAt === null && t.phaseStart === null && t.accumMs === 0 &&
            t.resumeAt === null && t.warned === false
          ) return;
          set(next);
        },
      };
    },
    { name: 'studyflow-timer', version: 1 },
  ),
);

// Settings are persisted independently from the timer. A React effect can
// miss the startup window between those two hydrations (and cloud/import code
// can update settings without the Focus view being mounted), so keep this
// invariant at the store boundary: only idle phases follow preferences.
const syncIdleFromSettings = () => useTimer.getState().syncIdle();

useApp.subscribe((state, previous) => {
  const next = state.settings;
  const before = previous.settings;
  if (
    next.focusMin !== before.focusMin || next.shortMin !== before.shortMin ||
    next.longMin !== before.longMin || next.countdownMin !== before.countdownMin
  ) syncIdleFromSettings();
});

const syncAfterHydration = () => syncIdleFromSettings();
if (useApp.persist.hasHydrated()) syncAfterHydration();
else useApp.persist.onFinishHydration(syncAfterHydration);
if (useTimer.persist.hasHydrated()) syncAfterHydration();
else useTimer.persist.onFinishHydration(syncAfterHydration);
