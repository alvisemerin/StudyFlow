import { Maximize2, Pause, Play, Square, SkipForward } from 'lucide-react';
import { useApp } from '../store/app';
import { useTimer, remainingMs, elapsedMs } from '../store/timer';
import { useUI } from '../store/ui';
import { beginFocus } from '../lib/actions';
import { fmtClock } from '../lib/utils';
import { useNow } from './useNow';

export default function BottomTimerBar() {
  const t = useTimer();
  const tasks = useApp((s) => s.tasks);
  const { setFocusOpen, selectedTaskId } = useUI();
  useNow(t.status === 'running' ? 250 : 0);
  const task = tasks.find((x) => x.id === (t.taskId || selectedTaskId));
  const isBreak = t.phase !== 'focus';
  const ms = t.mode === 'stopwatch' ? elapsedMs(t) : remainingMs(t);
  const prog = t.mode === 'stopwatch' ? (elapsedMs(t) % 3600000) / 3600000 : t.durationMs ? 1 - remainingMs(t) / t.durationMs : 0;
  const color = isBreak ? '#22A06B' : 'rgb(var(--accent))';
  const label = isBreak ? (t.phase === 'long' ? 'Long break' : 'Short break') : task?.title || (t.status !== 'idle' ? (t.intention || 'Free focus') : 'Pick a task and focus');
  const r = 15, c = 2 * Math.PI * r;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-30 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-[#1f2023]/95 py-1.5 pl-1.5 pr-2 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur animate-slideUp">
        <button onClick={() => setFocusOpen(true)} className="relative flex h-10 w-10 items-center justify-center" title="Open focus mode">
          <svg width="40" height="40" className="absolute -rotate-90">
            <circle cx="20" cy="20" r={r} stroke="rgba(255,255,255,.15)" strokeWidth="3" fill="none" />
            <circle cx="20" cy="20" r={r} stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - prog)} />
          </svg>
          <span className="text-[10.5px] font-semibold tabular-nums">{t.status === 'idle' && t.mode !== 'stopwatch' ? Math.round(t.durationMs / 60000) : ''}</span>
        </button>
        <button onClick={() => setFocusOpen(true)} className="min-w-0 max-w-[260px] text-left">
          <div className="truncate text-[12.5px] font-medium">{label}</div>
          <div className="text-[11px] tabular-nums text-white/55">
            {t.status === 'idle' ? (t.mode === 'pomodoro' ? 'Pomodoro' : t.mode === 'countdown' ? 'Countdown' : 'Stopwatch') + ' · ready' : `${fmtClock(ms)} · ${t.status === 'paused' ? 'paused' : isBreak ? 'relax' : 'focusing'}`}
          </div>
        </button>
        <div className="flex items-center gap-1 pl-1">
          {t.status === 'idle' ? (
            <button className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black transition hover:scale-105" title="Start (Space)"
              onClick={() => (isBreak ? t.start() : beginFocus(t.taskId || selectedTaskId))}>
              <Play size={13} fill="currentColor" className="ml-0.5" />
            </button>
          ) : (
            <>
              <button className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black transition hover:scale-105" title="Pause / resume (Space)" onClick={() => t.toggle()}>
                {t.status === 'running' ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="ml-0.5" />}
              </button>
              {t.mode === 'pomodoro' && <button className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:bg-white/10" title={isBreak ? 'Skip break (S)' : 'Finish early (S)'} onClick={() => t.skip()}><SkipForward size={14} /></button>}
              <button className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:bg-white/10" title="Stop (X)" onClick={() => t.stop()}><Square size={12} fill="currentColor" /></button>
            </>
          )}
          <button className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:bg-white/10" title="Focus mode (F)" onClick={() => setFocusOpen(true)}><Maximize2 size={13} /></button>
        </div>
      </div>
    </div>
  );
}
