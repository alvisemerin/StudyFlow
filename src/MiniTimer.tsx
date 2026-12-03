import { useEffect, useState } from 'react';
import { Play, Pause, SkipForward, Square, Maximize2 } from 'lucide-react';
import type { MiniState } from './lib/desktop';

const PHASE: Record<string, string> = { focus: 'Focus', short: 'Short break', long: 'Long break' };

export default function MiniTimer() {
  const [s, setS] = useState<MiniState>({ time: '25:00', label: 'StudyFlow', phase: 'focus', mode: 'pomodoro', status: 'idle', progress: 0, accent: '#E5534B' });
  useEffect(() => {
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    const api = window.studyflow;
    if (!api) return;
    return api.onMiniState(setS);
  }, []);
  const cmd = (c: string) => window.studyflow?.miniCommand(c);
  const color = s.phase === 'focus' ? s.accent : '#22A06B';
  const running = s.status === 'running';
  return (
    <div className="drag flex h-screen w-screen items-center p-1.5">
      <div className="relative flex h-full w-full items-center gap-2 overflow-hidden rounded-full bg-[#1d1f22]/95 pl-2 pr-1.5 text-white shadow-[0_6px_20px_rgba(0,0,0,0.35)] ring-1 ring-white/10" onDoubleClick={() => window.studyflow?.showMain()}>
        <div className="absolute bottom-0 left-0 h-[2px] transition-all" style={{ width: `${s.progress * 100}%`, background: color }} />
        <button className="no-drag flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition hover:scale-105" style={{ background: color }} onClick={() => cmd(s.status === 'idle' ? 'start' : 'toggle')} title={running ? 'Pause' : 'Start'}>
          {running ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
        </button>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[17px] font-semibold tabular-nums">{s.time}</div>
          <div className="truncate text-[10.5px] text-white/60">{s.mode === 'pomodoro' ? PHASE[s.phase] : s.mode === 'stopwatch' ? 'Stopwatch' : 'Countdown'} · {s.label}</div>
        </div>
        {s.status !== 'idle' && (
          <>
            {s.mode === 'pomodoro' && <button className="no-drag flex h-7 w-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white" onClick={() => cmd('skip')} title="Skip"><SkipForward size={13} /></button>}
            <button className="no-drag flex h-7 w-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white" onClick={() => cmd('stop')} title="Stop"><Square size={12} fill="currentColor" /></button>
          </>
        )}
        <button className="no-drag flex h-7 w-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white" onClick={() => window.studyflow?.showMain()} title="Open StudyFlow"><Maximize2 size={13} /></button>
      </div>
    </div>
  );
}
