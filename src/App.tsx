import { useEffect, useMemo } from 'react';
import { useApp } from './store/app';
import { useTimer, remainingMs, elapsedMs } from './store/timer';
import { useUI } from './store/ui';
import { audio } from './lib/audio';
import { desktop, notify } from './lib/desktop';
import { fmtClock, isTyping } from './lib/utils';
import { computeBadges, computeStreak } from './lib/gamification';
import { ACCENT_HEX, beginFocus } from './lib/actions';
import Sidebar from './components/Sidebar';
import TaskList from './components/TaskList';
import TaskDetail from './components/TaskDetail';
import BottomTimerBar from './components/BottomTimerBar';
import Toasts from './components/Toasts';
import { IntentionModal, ReflectionModal, ManualEntryModal, ShortcutsModal } from './components/Modals';
import SoundMixer from './components/SoundMixer';
import MusicEngine from './components/MusicEngine';
import FocusView from './views/FocusView';
import HomeView from './views/HomeView';
import ReportView from './views/ReportView';
import GardenView from './views/GardenView';
import RevisionView from './views/RevisionView';
import ExamsView from './views/ExamsView';
import HabitsView from './views/HabitsView';
import SettingsView from './views/SettingsView';
import { initializeCloudSync } from './lib/cloud';
import { APP_VERSION } from './lib/version';

function useEngine() {
  useEffect(() => {
    const iv = window.setInterval(() => {
      useTimer.getState().tick();
      // mini window + tray sync
      const d = desktop();
      const t = useTimer.getState();
      const app = useApp.getState();
      const task = app.tasks.find((x) => x.id === t.taskId);
      const time = t.mode === 'stopwatch' ? fmtClock(elapsedMs(t)) : fmtClock(remainingMs(t));
      const progress = t.mode === 'stopwatch' ? 0 : t.durationMs ? 1 - remainingMs(t) / t.durationMs : 0;
      const label = t.phase === 'focus' ? task?.title || (t.mode === 'stopwatch' ? 'Stopwatch' : 'Focus') : t.phase === 'short' ? 'Short break' : 'Long break';
      document.title = t.status === 'running' ? `${time} · ${label} — StudyFlow ${APP_VERSION}` : `StudyFlow ${APP_VERSION}`;
      d?.sendTimerState({ time, label, phase: t.phase, mode: t.mode, status: t.status, progress, accent: t.phase === 'focus' ? ACCENT_HEX[app.settings.accent] : '#22A06B' });
    }, 250);
    return () => clearInterval(iv);
  }, []);

  // mini window visibility
  const status = useTimer((s) => s.status);
  const miniEnabled = useApp((s) => s.settings.miniTimer);
  const focusOpen = useUI((s) => s.focusOpen);
  useEffect(() => {
    desktop()?.setMiniVisible(miniEnabled && status !== 'idle');
  }, [status, miniEnabled, focusOpen]);

  // commands from the mini window / tray
  useEffect(() => {
    const d = desktop();
    if (!d) return;
    return d.onCommand((cmd) => {
      if (useUI.getState().resetDialogOpen) return;
      const t = useTimer.getState();
      if (cmd === 'toggle') t.status === 'idle' ? beginFocus(t.taskId) : t.toggle();
      if (cmd === 'stop') t.stop();
      if (cmd === 'skip') t.skip();
      if (cmd === 'focus-view') useUI.getState().setFocusOpen(true);
      if (cmd === 'start') beginFocus(t.taskId);
    });
  }, []);

  // reminders
  useEffect(() => {
    const iv = window.setInterval(() => {
      const app = useApp.getState();
      const now = Date.now();
      for (const t of app.tasks) {
        if (t.status === 'done' || !t.reminder || t.reminded) continue;
        if (new Date(t.reminder).getTime() <= now) {
          app.updateTask(t.id, { reminded: true });
          if (app.settings.notifications) notify('Reminder: ' + t.title, t.dueDate ? `Due ${t.dueDate}` : 'Time to work on this task');
          useUI.getState().toast({ text: 'Reminder', sub: t.title, tone: 'info' });
        }
      }
    }, 15000);
    return () => clearInterval(iv);
  }, []);

  // ambient sound application
  const mix = useApp((s) => s.settings.mix);
  const master = useApp((s) => s.settings.masterVolume);
  const onlyFocus = useApp((s) => s.settings.soundsOnlyDuringFocus);
  const playing = useUI((s) => s.soundPlaying);
  const phase = useTimer((s) => s.phase);
  useEffect(() => {
    const active = playing && (!onlyFocus || (phase === 'focus' && status === 'running'));
    audio.apply(mix, master, active);
  }, [mix, master, playing, onlyFocus, phase, status]);

  // settings → idle timer durations
  const s = useApp((st) => st.settings);
  useEffect(() => {
    useTimer.getState().syncIdle();
  }, [s.focusMin, s.shortMin, s.longMin, s.countdownMin]);

  // theme
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = s.theme === 'dark' || (s.theme === 'system' && mq.matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    root.dataset.accent = s.accent;
    root.classList.toggle('reduce-motion', s.reducedMotion);
    return () => mq.removeEventListener('change', apply);
  }, [s.theme, s.accent, s.reducedMotion]);

  // badge unlock toasts
  const sessions = useApp((st) => st.sessions);
  const tasks = useApp((st) => st.tasks);
  useEffect(() => {
    const app = useApp.getState();
    const { best } = computeStreak(app.sessions, app.restDays);
    const badges = computeBadges(app.sessions, app.tasks, app.cards, app.reviews, best, app.projects);
    const fresh = badges.filter((b) => b.earned && !app.seenBadges.includes(b.id));
    if (fresh.length) {
      fresh.slice(0, 2).forEach((b) => useUI.getState().toast({ text: `Badge unlocked: ${b.name}`, sub: b.desc, tone: 'badge' }));
      app.markBadgesSeen(fresh.map((b) => b.id));
    }
  }, [sessions.length, tasks]);
}

function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ui = useUI.getState();
      const t = useTimer.getState();
      const mod = e.ctrlKey || e.metaKey;
      if (ui.resetDialogOpen) return;
      if (e.key === 'Escape') {
        if (ui.intentionFor) return ui.closeIntention();
        if (ui.soundOpen) return ui.setSoundOpen(false);
        if (ui.shortcutsOpen) return ui.setShortcutsOpen(false);
        if (ui.focusOpen) {
          if (document.fullscreenElement) document.exitFullscreen();
          return ui.setFocusOpen(false);
        }
        if (ui.selectedTaskId) return ui.selectTask(null);
      }
      if (isTyping(e) || ui.intentionFor || ui.reflectionSessionId) return;
      if (e.code === 'Space' && !mod) {
        e.preventDefault();
        if (t.status === 'idle') beginFocus(t.taskId || ui.selectedTaskId);
        else t.toggle();
      } else if (e.key.toLowerCase() === 'f' && !mod) {
        ui.setFocusOpen(!ui.focusOpen);
      } else if (e.key.toLowerCase() === 'n' && !mod) {
        e.preventDefault();
        ui.setFocusOpen(false);
        if (ui.view.kind !== 'list') ui.setView({ kind: 'list', filter: 'today' });
        setTimeout(() => document.getElementById('add-task-input')?.focus(), 50);
      } else if (e.key.toLowerCase() === 's' && !mod && t.status !== 'idle') {
        t.skip();
      } else if (e.key.toLowerCase() === 'x' && !mod && t.status !== 'idle') {
        t.stop();
      } else if (e.key.toLowerCase() === 'm' && !mod) {
        ui.setSoundPlaying(!ui.soundPlaying);
      } else if (e.key === '?') {
        ui.setShortcutsOpen(true);
      } else if (mod && /^[1-8]$/.test(e.key)) {
        e.preventDefault();
        const views = [
          { kind: 'home' }, { kind: 'list', filter: 'today' }, { kind: 'report' }, { kind: 'garden' },
          { kind: 'revision' }, { kind: 'exams' }, { kind: 'habits' }, { kind: 'settings' },
        ] as const;
        ui.setFocusOpen(false);
        ui.setView(views[Number(e.key) - 1] as any);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export default function App() {
  useEffect(() => initializeCloudSync(), []);
  useEngine();
  useShortcuts();
  const view = useUI((s) => s.view);
  const focusOpen = useUI((s) => s.focusOpen);
  const selected = useUI((s) => s.selectedTaskId);
  const taskExists = useApp((s) => s.tasks.some((t) => t.id === selected));

  const main = useMemo(() => {
    switch (view.kind) {
      case 'home': return <HomeView />;
      case 'list': return <TaskList filter={view.filter} />;
      case 'report': return <ReportView />;
      case 'garden': return <GardenView />;
      case 'revision': return <RevisionView />;
      case 'exams': return <ExamsView />;
      case 'habits': return <HabitsView />;
      case 'settings': return <SettingsView />;
    }
  }, [view]);

  return (
    <div className="flex h-full">
      <Sidebar />
      <main className="relative flex min-w-0 flex-1">
        <div className="min-w-0 flex-1 overflow-hidden">{main}</div>
        {view.kind === 'list' && selected && taskExists && <TaskDetail id={selected} />}
        {!focusOpen && <BottomTimerBar />}
      </main>
      {focusOpen && <FocusView />}
      <IntentionModal />
      <ReflectionModal />
      <ManualEntryModal />
      <ShortcutsModal />
      <MusicEngine />
      <SoundMixer />
      <Toasts />
    </div>
  );
}
