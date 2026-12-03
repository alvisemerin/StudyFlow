import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown, Maximize, Minimize, Hourglass, Music, Image as ImageIcon, Play, Pause, Square, SkipForward, X, ChevronRight, ChevronLeft,
  Timer as TimerIcon, Watch, AlarmClock, Zap, Check, Droplets, Coffee,
} from 'lucide-react';
import { useApp } from '../store/app';
import { useTimer, remainingMs, elapsedMs, type TimerMode } from '../store/timer';
import { useUI } from '../store/ui';
import { beginFocus } from '../lib/actions';
import { cx, fmtClock, fmtDuration, todayKey } from '../lib/utils';
import { matchFilter, doneMinFor } from '../lib/filters';
import { PomoDots, HM } from '../components/ui';
import { DISTRACTIONS } from '../components/Modals';
import DayTimeline from '../components/DayTimeline';
import { useNow } from '../components/useNow';
import { GardenScene } from './GardenView';
import { BACKGROUNDS, type FocusWallpaper } from '../lib/backgrounds';
import FocusBackground from '../components/FocusBackground';
import FlipClock from '../components/FlipClock';
export { BACKGROUNDS } from '../lib/backgrounds';

const BREAK_TIPS = [
  'Stand up and stretch your back and shoulders.',
  'Drink a glass of water.',
  'Look at something 20 feet away for 20 seconds.',
  'Take five slow, deep breaths.',
  'Take a short walk around the room.',
  'Roll your neck and relax your jaw.',
  'Step outside for some fresh air.',
];

const POMODORO_PRESETS = [15, 25, 45] as const;
const BREAK_PRESETS = [5, 10, 15, 20] as const;

function MinuteControl({
  label,
  value,
  presets,
  onChange,
  max = 180,
}: {
  label: string;
  value: number;
  presets: readonly number[];
  onChange: (value: number) => void;
  max?: number;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const uniquePresets = Array.from(new Set(presets));
  const commit = () => {
    const next = Number(draft);
    if (Number.isInteger(next) && next >= 1 && next <= max) onChange(next);
    else setDraft(String(value));
  };
  return (
    <div className="flex items-center gap-2 py-1">
      <span className="w-[68px] shrink-0 text-[11px] text-white/60">{label}</span>
      <div className="flex min-w-0 flex-1 items-center gap-1">
        {uniquePresets.map((minutes) => (
          <button key={minutes} aria-pressed={value === minutes} onClick={() => { setDraft(String(minutes)); onChange(minutes); }} className={cx('rounded-md px-1.5 py-1 text-[10px] tabular-nums', value === minutes ? 'bg-white text-black' : 'bg-white/10 hover:bg-white/20')}>
            {minutes}
          </button>
        ))}
        <input
          aria-label={`${label} minutes`}
          type="number"
          min={1}
          max={max}
          step={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); e.currentTarget.blur(); } }}
          className="ml-auto w-[56px] rounded-md bg-white/10 px-1 py-1 text-center text-[11px] tabular-nums outline-none ring-0 focus:bg-white/20"
        />
      </div>
    </div>
  );
}

function TickRing({ progress, size, color, lit }: { progress: number; size: number; color: string; lit?: number }) {
  const ticks = 72;
  const r = size / 2 - 4;
  const litCount = lit ?? Math.round(progress * ticks);
  return (
    <svg width={size} height={size} className="absolute inset-0">
      {Array.from({ length: ticks }).map((_, i) => {
        const a = (i / ticks) * Math.PI * 2 - Math.PI / 2;
        const long = i % 6 === 0;
        const r1 = r - (long ? 16 : 11);
        const on = i < litCount;
        return (
          <line key={i} x1={size / 2 + Math.cos(a) * r1} y1={size / 2 + Math.sin(a) * r1} x2={size / 2 + Math.cos(a) * r} y2={size / 2 + Math.sin(a) * r}
            stroke={on ? color : 'rgba(255,255,255,0.28)'} strokeWidth={long ? 2.6 : 2} strokeLinecap="round" style={{ transition: 'stroke .4s' }} />
        );
      })}
    </svg>
  );
}

function Pop({ open, onClose, children, className = '' }: any) {
  if (!open) return null;
  return (
    <>
      <div className="fixed inset-0 z-40" onMouseDown={onClose} />
      <div className={cx('absolute z-50 rounded-xl bg-[#1d1e21]/95 p-1.5 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-xl animate-pop', className)}>{children}</div>
    </>
  );
}

function WallpaperPicker({
  selected,
  filter,
  onFilterChange,
  onSelect,
  reducedMotion,
  onReducedMotionChange,
}: {
  selected: string;
  filter: 'all' | 'live' | 'still';
  onFilterChange: (filter: 'all' | 'live' | 'still') => void;
  onSelect: (wallpaper: FocusWallpaper) => void;
  reducedMotion: boolean;
  onReducedMotionChange: (value: boolean) => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-2 px-2 pb-2 pt-1">
        <div className="text-[12px] font-semibold">Your focus space</div>
        <div className="flex gap-1">
          {(['all', 'live', 'still'] as const).map((filterOption) => (
            <button key={filterOption} onClick={() => onFilterChange(filterOption)} className={cx('rounded-full px-2 py-1 text-[10px] capitalize', filter === filterOption ? 'bg-white/20' : 'text-white/40 hover:bg-white/10')}>
              {filterOption}
            </button>
          ))}
        </div>
      </div>
      <div className="grid max-h-[48vh] grid-cols-3 gap-1.5 overflow-y-auto p-1">
        {BACKGROUNDS.filter((b) => filter === 'all' || (filter === 'live' ? (b.live || b.videoSrc) : (!b.live && !b.videoSrc))).map((b) => (
          <button key={b.id} onClick={() => onSelect(b)} className={cx('overflow-hidden rounded-lg ring-2 transition', selected === b.id ? 'ring-white' : 'ring-transparent hover:ring-white/40')}>
            <div className="relative h-16 w-full" title={b.description}>
              {b.src ? <img src={b.src} className="h-full w-full object-cover" alt="" /> : b.id === 'paper' ? <div className="paper-bg h-full w-full" /> : <div className="h-full w-full" style={{ background: 'linear-gradient(135deg,#1f6f5c,#3b3f8f)' }} />}
              <div className="absolute left-1 top-1 flex gap-1">
                {b.videoSrc && <span className="rounded bg-black/75 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-sky-100">Video</span>}
                {!b.videoSrc && b.live && <span className="rounded bg-black/75 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-emerald-100">Animated</span>}
                {b.quality && <span className="rounded bg-black/75 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-amber-100">{b.quality}</span>}
              </div>
            </div>
            <div className="bg-black/40 py-1 text-[10.5px]">{b.name}</div>
          </button>
        ))}
      </div>
      <label className="mt-2 flex items-center justify-between border-t border-white/10 px-2 py-2 text-[11px] text-white/60">
        Pause live animations
        <input type="checkbox" checked={reducedMotion} onChange={(e) => onReducedMotionChange(e.target.checked)} />
      </label>
    </>
  );
}

export default function FocusView() {
  const app = useApp();
  const t = useTimer();
  const { setFocusOpen, setSoundOpen, soundOpen, soundPlaying, setSoundPlaying, toast } = useUI();
  useNow(t.status === 'running' ? 200 : 1000);
  const [panel, setPanel] = useState(true);
  const [taskPick, setTaskPick] = useState(false);
  const [modeOpen, setModeOpen] = useState(false);
  const [bgOpen, setBgOpen] = useState(false);
  const [distractOpen, setDistractOpen] = useState(false);
  const [durationOpen, setDurationOpen] = useState(false);
  const durationTriggerRef = useRef<HTMLButtonElement>(null);
  const durationPanelRef = useRef<HTMLDivElement>(null);
  const [superFocus, setSuperFocus] = useState(false);
  const [bgFilter, setBgFilter] = useState<'all' | 'live' | 'still'>('all');
  const superHadFullscreen = useRef(false);
  const [fs, setFs] = useState(!!document.fullscreenElement);
  const [away, setAway] = useState<string | null>(null);
  const blurAt = useRef<number | null>(null);
  const tipIdx = useMemo(() => Math.floor(Math.random() * BREAK_TIPS.length), [t.phase]);

  const s = app.settings;
  const task = app.tasks.find((x) => x.id === t.taskId);
  const isBreak = t.phase !== 'focus';
  const paper = s.focusBg === 'paper' && !superFocus;
  const deep = t.status === 'running' && !isBreak; // hide non-essential UI while deep focusing
  const ms = t.mode === 'stopwatch' ? elapsedMs(t) : remainingMs(t);
  const progress = t.mode === 'stopwatch' ? 0 : t.durationMs ? 1 - remainingMs(t) / t.durationMs : 0;
  const color = isBreak ? '#5EE0A0' : '#ffffff';
  const bg = BACKGROUNDS.find((b) => b.id === s.focusBg) || BACKGROUNDS[0];

  const todaySessions = app.sessions.filter((x) => new Date(x.start).toDateString() === new Date().toDateString());
  const todayMin = todaySessions.reduce((a, x) => a + x.focusMin, 0) + (t.phase === 'focus' && t.status !== 'idle' ? elapsedMs(t) / 60000 : 0);
  const todayTasks = app.tasks.filter((x) => matchFilter(x, 'today')).slice(0, 8);
  const updatePomodoroMinutes = (key: 'focusMin' | 'shortMin' | 'longMin', raw: number) => {
    const value = Math.max(1, Math.min(180, Number.isFinite(raw) ? Math.trunc(raw) : 1));
    if (key === 'focusMin') app.updateSettings({ focusMin: value });
    else if (key === 'shortMin') app.updateSettings({ shortMin: value });
    else app.updateSettings({ longMin: value });
  };
  const updateCountdownMinutes = (raw: number) => {
    const value = Math.max(1, Math.min(600, Number.isFinite(raw) ? Math.trunc(raw) : 1));
    app.updateSettings({ countdownMin: value });
  };

  useEffect(() => {
    const onFs = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    const onBlur = () => { if (useTimer.getState().status === 'running' && useTimer.getState().phase === 'focus') blurAt.current = Date.now(); };
    const onFocus = () => {
      if (blurAt.current && Date.now() - blurAt.current > 15000) {
        setAway(`Welcome back! You stepped away for ${fmtDuration((Date.now() - blurAt.current) / 60000) || 'a moment'}. Your timer kept running. Let's continue.`);
        setTimeout(() => setAway(null), 6000);
      }
      blurAt.current = null;
    };
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => { document.removeEventListener('fullscreenchange', onFs); window.removeEventListener('blur', onBlur); window.removeEventListener('focus', onFocus); };
  }, []);

  useEffect(() => {
    if (!durationOpen) return;
    // Click runs after input blur, so an outside click still commits valid minutes.
    const onOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!durationPanelRef.current?.contains(target) && !durationTriggerRef.current?.contains(target)) setDurationOpen(false);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setDurationOpen(false);
      durationTriggerRef.current?.focus();
    };
    document.addEventListener('click', onOutside);
    window.addEventListener('keydown', onEscape, true);
    return () => { document.removeEventListener('click', onOutside); window.removeEventListener('keydown', onEscape, true); };
  }, [durationOpen]);
  useEffect(() => { if (isBreak) setDurationOpen(false); }, [isBreak]);

  const toggleFs = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}));
  const leaveSuper = () => {
    setSuperFocus(false);
    setDurationOpen(false);
    superHadFullscreen.current = false;
    if (document.fullscreenElement) void document.exitFullscreen();
  };
  const toggleSuper = async () => {
    if (superFocus) { leaveSuper(); return; }
    setSuperFocus(true); setModeOpen(false); setBgOpen(false); setTaskPick(false); setDurationOpen(false);
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      superHadFullscreen.current = true;
    } catch {
      toast({ text: 'Super Focus is ready', sub: 'Fullscreen was unavailable; the flip clock works in this window.', tone: 'info' });
    }
  };
  useEffect(() => {
    if (!superFocus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !durationOpen) { e.preventDefault(); e.stopImmediatePropagation(); leaveSuper(); }
    };
    const onFullscreen = () => {
      if (document.fullscreenElement) superHadFullscreen.current = true;
      else if (superHadFullscreen.current) { superHadFullscreen.current = false; setSuperFocus(false); }
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => { window.removeEventListener('keydown', onKey, true); document.removeEventListener('fullscreenchange', onFullscreen); };
  }, [superFocus, durationOpen]);
  const close = () => { if (document.fullscreenElement) void document.exitFullscreen(); setFocusOpen(false); };

  const ringSize = 400;
  const stopwatchLit = t.mode === 'stopwatch' ? Math.round(((ms / 1000) % 60) / 60 * 72) : undefined;
  const modeLabel: Record<TimerMode, string> = { pomodoro: 'Pomodoro', stopwatch: 'Stopwatch', countdown: 'Countdown' };
  const capturedMinutes = t.status === 'idle' ? null : t.mode === 'stopwatch' ? Math.floor(elapsedMs(t) / 60000) : Math.max(1, Math.round(t.durationMs / 60000));
  const savedDuration = t.mode === 'pomodoro' ? s.focusMin : t.mode === 'countdown' ? s.countdownMin : null;

  const phaseText = isBreak
    ? t.phase === 'long' ? 'Long break' : 'Short break'
    : t.mode === 'pomodoro' ? `Focus · round ${(t.round % s.longEvery) + 1} of ${s.longEvery}` : modeLabel[t.mode];

  const timerButtonProps = {
    ref: durationTriggerRef,
    type: 'button' as const,
    disabled: isBreak,
    'aria-label': 'Change timer duration',
    'aria-expanded': durationOpen,
    'aria-controls': 'focus-duration-editor',
    title: 'Click to change timer duration',
    onClick: () => setDurationOpen((open) => !open),
  };
  const durationEditor = (
    <div ref={durationPanelRef} id="focus-duration-editor" role="region" aria-label="Timer duration" onKeyDown={(event) => event.stopPropagation()} className={cx('absolute left-1/2 z-30 mt-2 max-h-[min(320px,calc(100dvh-10rem))] w-[430px] max-w-[calc(100vw-2rem)] -translate-x-1/2 overflow-y-auto rounded-2xl bg-black/75 px-4 py-3 text-left text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-md', superFocus ? 'top-full' : 'top-[calc(50%+4rem)]')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-white/90"><span className="h-2 w-2 rounded-full bg-accent" /> Timer duration</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-white/60"><span className="rounded-full bg-white/10 px-2 py-0.5 font-medium text-white/85">{modeLabel[t.mode]}</span>{t.mode === 'countdown' && <span>independent of Pomodoro</span>}</div>
        </div>
        <button type="button" onClick={() => { setDurationOpen(false); durationTriggerRef.current?.focus(); }} aria-label="Close timer duration" className="order-last rounded-lg p-1.5 text-white/65 hover:bg-white/10 hover:text-white"><X size={15} /></button>
        <button onClick={() => setModeOpen(!modeOpen)} aria-expanded={modeOpen} aria-label="Change timer mode" className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1.5 text-[10.5px] font-medium text-white/75 hover:bg-white/20 hover:text-white">Change mode</button>
      </div>
      <div className="mt-2 text-[11px] leading-snug text-white/55">
        {t.status !== 'idle' && capturedMinutes !== null ? <><span>Captured duration: <strong className="font-semibold text-white/80">{capturedMinutes} min</strong></span>{savedDuration !== null && <span> · Saved next {t.mode === 'pomodoro' ? 'Pomodoro' : 'Countdown'}: <strong className="font-semibold text-white/80">{savedDuration} min</strong></span>}</> : t.mode === 'pomodoro' ? <span>Saved next Pomodoro: <strong className="font-semibold text-white/80">{s.focusMin} min</strong></span> : t.mode === 'countdown' ? <span>Countdown: <strong className="font-semibold text-white/80">{s.countdownMin} min</strong> · no breaks</span> : <span>Counts up until you stop.</span>}
      </div>
      {t.mode === 'pomodoro' && <MinuteControl label="Focus" value={s.focusMin} presets={POMODORO_PRESETS} onChange={(value) => updatePomodoroMinutes('focusMin', value)} />}
      {t.mode === 'pomodoro' && <><div className="mt-1 border-t border-white/10 pt-2 text-[10px] font-semibold uppercase tracking-[.12em] text-white/40">Break lengths</div><MinuteControl label="Short break" value={s.shortMin} presets={BREAK_PRESETS} onChange={(value) => updatePomodoroMinutes('shortMin', value)} /><MinuteControl label="Long break" value={s.longMin} presets={BREAK_PRESETS} onChange={(value) => updatePomodoroMinutes('longMin', value)} /></>}
      {t.mode === 'countdown' && <MinuteControl label="Countdown" value={s.countdownMin} presets={[15, 25, 45]} max={600} onChange={updateCountdownMinutes} />}
      {t.mode === 'stopwatch' && <div className="pt-2 text-[11px] text-white/45">Stopwatch has no preset duration.</div>}
    </div>
  );

  return (
    <div className={cx('fixed inset-0 z-[60] flex overflow-hidden text-white animate-fade', superFocus ? 'super-focus-shell' : 'bg-black')}>
      {/* background */}
      <FocusBackground wallpaper={bg} reducedMotion={s.reducedMotion} onEnableMotion={() => app.updateSettings({ reducedMotion: false })} opacity={superFocus ? s.superBgOpacity : 1} />

      {/* main column */}
      <div className={cx('relative flex min-w-0 flex-1 flex-col items-center', paper && 'text-[#3b3226]')}>
        <div className="drag flex h-14 w-full items-center px-4">
          <button className="no-drag flex h-9 w-9 items-center justify-center rounded-full text-white/80 hover:bg-white/10" style={paper ? { color: '#3b3226' } : {}} onClick={close} title="Exit focus mode (Esc)"><ChevronDown size={20} /></button>
          {superFocus && <span className="ml-2 text-[10px] font-medium uppercase tracking-[.3em] text-white/40">Super Focus</span>}
          <div className="flex-1" />
          <button className={cx('no-drag mr-2 flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition', superFocus ? 'border-white/15 bg-white/5 text-white/60 hover:text-white' : 'border-emerald-300/25 bg-emerald-300/10 text-emerald-200 hover:bg-emerald-300/20')} onClick={toggleSuper} aria-pressed={superFocus} title="Fullscreen flip clock with a dimmed wallpaper"><Zap size={13} />{superFocus ? 'Exit Super Focus' : 'Super Focus'}</button>
          {!superFocus && <button className="no-drag flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10" onClick={() => setPanel(!panel)} title="Toggle side panel">
            {panel ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>}
        </div>

        {away && (
          <div className="absolute top-16 z-20 max-w-md rounded-xl bg-white/90 px-4 py-2.5 text-center text-[12.5px] text-black shadow-xl animate-slideUp">{away}</div>
        )}

        <div className={cx('flex min-h-0 flex-1 flex-col items-center justify-center pb-6', superFocus && 'super-focus-content w-full')}>
          {/* task chip */}
          <div className={cx('relative mb-7', superFocus && 'hidden')}>
            <button onClick={() => setTaskPick(!taskPick)} className="flex min-w-[300px] max-w-[440px] items-center gap-3 rounded-lg bg-white px-3.5 py-2 text-left text-black shadow-lg transition hover:shadow-xl">
              <span className="h-4 w-4 shrink-0 rounded-full border-[1.6px] border-black/30" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium">{isBreak ? 'Break time' : task?.title || 'Select a task to focus on'}</div>
                {task && !isBreak && <PomoDots est={task.estPomos} done={Math.floor(doneMinFor(task.id, app.sessions) / s.focusMin)} size={9} />}
              </div>
              {task && !isBreak && <span className="text-black/30 hover:text-black/70" onClick={(e) => { e.stopPropagation(); t.setTask(null); }}><X size={14} /></span>}
            </button>
            <Pop open={taskPick} onClose={() => setTaskPick(false)} className="left-0 top-12 max-h-72 w-[380px] overflow-y-auto">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/40">Choose a task</div>
              {app.tasks.filter((x) => x.status !== 'done').sort((a, b) => (matchFilter(b, 'today') ? 1 : 0) - (matchFilter(a, 'today') ? 1 : 0)).map((x) => (
                <button key={x.id} onClick={() => { t.setTask(x.id); setTaskPick(false); }} className={cx('flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] hover:bg-white/10', x.id === t.taskId && 'bg-white/10')}>
                  <span className="h-2 w-2 rounded-full" style={{ background: app.projects.find((p) => p.id === x.projectId)?.color }} />
                  <span className="min-w-0 flex-1 truncate">{x.title}</span>
                  {x.id === t.taskId && <Check size={13} />}
                </button>
              ))}
            </Pop>
          </div>

          {t.intention && !isBreak && !superFocus && <div className="-mt-4 mb-5 max-w-md text-center text-[13px] text-white/75" style={paper ? { color: '#5a4d3b' } : {}}>Goal: {t.intention}</div>}

          {/* ring */}
          {superFocus ? <>
            <div className="mb-8 text-center"><div className="text-[11px] font-medium uppercase tracking-[.3em] text-white/45">{phaseText} {t.status === 'paused' ? '· paused' : ''}</div><div className="mt-2 max-w-2xl truncate px-6 text-[15px] text-white/70">{task?.title || t.intention || 'One thing at a time.'}</div></div>
            <div className="super-focus-clock-backdrop">
              <button {...timerButtonProps} onKeyDown={(event) => { if (event.key === ' ' || event.key === 'Enter') event.stopPropagation(); }} className="block rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-white/60">
                <FlipClock ms={ms} reducedMotion={s.reducedMotion} countingUp={t.mode === 'stopwatch'} />
              </button>
              {durationOpen && !isBreak && durationEditor}
            </div>
          </> : <div className="relative flex items-center justify-center" style={{ width: ringSize, height: ringSize }}>
            <TickRing progress={progress} size={ringSize} color={paper ? '#3b3226' : color} lit={stopwatchLit} />
            <div className="flex flex-col items-center">
              <div className="text-[13px] font-medium uppercase tracking-[0.18em] text-white/60" style={paper ? { color: '#7a6a52' } : {}}>{phaseText}</div>
              <button {...timerButtonProps} onKeyDown={(event) => { if (event.key === ' ' || event.key === 'Enter') event.stopPropagation(); }} className="relative my-1 rounded-xl text-[88px] font-extralight leading-none tabular-nums tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-white/60" style={paper ? { color: '#3b3226' } : { textShadow: '0 2px 24px rgba(0,0,0,.35)' }}>{fmtClock(ms)}</button>
              <div className="h-5 text-[12.5px] text-white/55" style={paper ? { color: '#7a6a52' } : {}}>
                {t.status === 'paused' ? 'Paused' : isBreak ? BREAK_TIPS[tipIdx] : t.status === 'running' && t.distractions.length ? `${t.distractions.length} distraction${t.distractions.length > 1 ? 's' : ''} logged` : ''}
              </div>
            </div>
            {durationOpen && !isBreak && durationEditor}
          </div>}

          {/* controls */}
          <div className={cx('flex items-center gap-3', superFocus ? 'mt-12 opacity-45 transition-opacity hover:opacity-100 focus-within:opacity-100' : 'mt-8')}>
            {t.status === 'idle' ? (
              <button onClick={() => (isBreak ? t.start() : beginFocus(t.taskId))} className="flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-[14px] font-semibold text-black shadow-lg transition hover:scale-[1.03]">
                <Play size={14} fill="currentColor" /> {isBreak ? 'Start break' : t.mode === 'stopwatch' ? 'Start stopwatch' : 'Start to Focus'}
              </button>
            ) : (
              <>
                <button onClick={() => t.toggle()} className="flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-[14px] font-semibold text-black shadow-lg transition hover:scale-[1.03]">
                  {t.status === 'running' ? <><Pause size={14} fill="currentColor" /> Pause</> : <><Play size={14} fill="currentColor" /> Resume</>}
                </button>
                {(t.mode === 'pomodoro' || isBreak) && (
                  <button onClick={() => t.skip()} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur transition hover:bg-white/25" title={isBreak ? 'Skip break' : 'Finish early & take a break'}><SkipForward size={16} /></button>
                )}
                <button onClick={() => t.stop()} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur transition hover:bg-white/25" title="Stop"><Square size={14} fill="currentColor" /></button>
              </>
            )}
            {isBreak && t.status === 'idle' && (
              <button onClick={() => t.skip()} className="rounded-full bg-white/15 px-4 py-2.5 text-[13px] font-medium backdrop-blur hover:bg-white/25">Skip break</button>
            )}
          </div>

          {t.status === 'running' && !isBreak && !superFocus && (
            <div className="relative mt-4">
              <button onClick={() => setDistractOpen(!distractOpen)} className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] text-white/55 hover:bg-white/10 hover:text-white/85"><Zap size={12} /> Got distracted? Log it</button>
              <Pop open={distractOpen} onClose={() => setDistractOpen(false)} className="left-1/2 top-9 w-[300px] -translate-x-1/2">
                <div className="flex flex-wrap gap-1.5 p-1.5">
                  {DISTRACTIONS.map((d) => (
                    <button key={d} className="chip bg-white/10 py-1 text-white/85 hover:bg-white/20" onClick={() => { t.logDistraction(d); setDistractOpen(false); toast({ text: 'Distraction noted', sub: `${d}. Gently bring your attention back.`, tone: 'info' }); }}>{d}</button>
                  ))}
                </div>
              </Pop>
            </div>
          )}

          {isBreak && !superFocus && (
            <div className="mt-8 w-[520px] max-w-[90%] overflow-hidden rounded-2xl bg-black/30 p-3 ring-1 ring-white/10 backdrop-blur-md animate-slideUp">
              <div className="mb-2 flex items-center justify-between px-1 text-[12px] text-white/70">
                <span className="flex items-center gap-1.5"><Coffee size={13} /> Your garden is growing</span>
                <span className="flex items-center gap-1"><Droplets size={12} className="text-sky-300" /> {app.garden.drops} drops</span>
              </div>
              <div className="flex justify-center"><GardenScene tile={30} interactive={false} /></div>
            </div>
          )}
        </div>

        {/* bottom toolbar */}
        {superFocus && <div className="mb-6 flex flex-wrap items-center justify-center gap-5 text-[11px] text-white/40">
          <label className="flex items-center gap-3">Wallpaper opacity<input aria-label="Super Focus wallpaper opacity" type="range" min="0" max="1" step="0.01" value={s.superBgOpacity} onChange={(e) => app.updateSettings({ superBgOpacity: Number(e.target.value) })} className="w-24 accent-emerald-300" /><span className="w-7 tabular-nums">{Math.round(s.superBgOpacity * 100)}%</span></label>
          <div className="relative">
            <button onClick={() => setBgOpen(!bgOpen)} className="flex items-center gap-2 hover:text-white/80"><ImageIcon size={13} /> Wallpaper</button>
            <Pop open={bgOpen} onClose={() => setBgOpen(false)} className="bottom-8 right-0 w-[410px]">
              <WallpaperPicker selected={s.focusBg} filter={bgFilter} onFilterChange={setBgFilter} onSelect={(wallpaper) => app.updateSettings({ focusBg: wallpaper.id })} reducedMotion={s.reducedMotion} onReducedMotionChange={(value) => app.updateSettings({ reducedMotion: value })} />
            </Pop>
          </div>
          <button onClick={() => setSoundOpen(!soundOpen)} className="flex items-center gap-2 hover:text-white/80"><Music size={13} /> Music & sounds</button><span>Esc to return · Space to pause</span>
        </div>}
        {!superFocus && <>
        <div className={cx('relative mb-5 flex items-center gap-8 transition-opacity', deep ? 'opacity-40 hover:opacity-100' : 'opacity-100')}>
          {[
            { icon: fs ? Minimize : Maximize, label: fs ? 'Exit Fullscreen' : 'Fullscreen', on: toggleFs },
            { icon: Hourglass, label: t.mode === 'pomodoro' ? 'Focus length' : 'Timer Mode', on: () => setModeOpen(!modeOpen) },
            { icon: Music, label: soundPlaying ? 'Sound On' : 'Music & Sound', on: () => setSoundOpen(!soundOpen), active: soundPlaying },
            { icon: ImageIcon, label: 'Background', on: () => setBgOpen(!bgOpen) },
          ].map((b) => (
            <button key={b.label} onClick={b.on} className={cx('flex w-16 flex-col items-center gap-1 text-[11px] transition hover:text-white', b.active ? 'text-[#5EE0A0]' : 'text-white/70')}>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 backdrop-blur"><b.icon size={15} /></span>
              {b.label}
            </button>
          ))}
          <Pop open={modeOpen} onClose={() => setModeOpen(false)} className="bottom-16 left-0 w-[290px]">
            <div className="border-b border-white/10 px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[.16em] text-white/40">Timer mode</div>
            {t.status !== 'idle' && (
              <div className="mx-2 mt-2 rounded-lg bg-amber-300/10 px-2.5 py-2 text-[11px] leading-snug text-amber-100/85">
                Current {t.mode === 'stopwatch' ? 'stopwatch' : `${Math.round(t.durationMs / 60000)}-minute ${isBreak ? 'break' : 'focus'}`} is preserved. Length and mode changes apply next session.
              </div>
            )}
            {([
              { id: 'pomodoro', icon: TimerIcon, name: 'Pomodoro', desc: `${s.focusMin} min focus · ${s.shortMin}/${s.longMin} min breaks` },
              { id: 'countdown', icon: AlarmClock, name: 'Countdown', desc: 'One custom-length session, no breaks' },
              { id: 'stopwatch', icon: Watch, name: 'Stopwatch', desc: 'Count up, stop whenever you are done' },
            ] as const).map((m) => (
              <button key={m.id} disabled={t.status !== 'idle'} title={t.status !== 'idle' ? 'Stop the current timer before changing mode' : undefined} onClick={() => { t.setMode(m.id); if (m.id !== 'countdown') setModeOpen(false); }} className={cx('flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50', t.mode === m.id && 'bg-white/10')}>
                <m.icon size={16} className="mt-0.5 text-white/70" />
                <div className="flex-1"><div className="text-[13px] font-medium">{m.name}</div><div className="text-[11px] text-white/50">{m.desc}</div></div>
                {t.mode === m.id && <Check size={14} className="mt-1" />}
              </button>
            ))}
            {t.mode === 'pomodoro' && (
              <div className="mt-1 border-t border-white/10 px-3 pb-2 pt-2">
                <div className="mb-1 text-[11px] font-semibold text-white/80">Pomodoro lengths</div>
                <div className="mb-1 text-[10px] leading-snug text-white/45">Choose a preset or enter any whole number from 1–180 minutes. Idle phases update now; active sessions stay unchanged.</div>
                <MinuteControl label="Focus" value={s.focusMin} presets={POMODORO_PRESETS} onChange={(value) => updatePomodoroMinutes('focusMin', value)} />
                <MinuteControl label="Short break" value={s.shortMin} presets={BREAK_PRESETS} onChange={(value) => updatePomodoroMinutes('shortMin', value)} />
                <MinuteControl label="Long break" value={s.longMin} presets={BREAK_PRESETS} onChange={(value) => updatePomodoroMinutes('longMin', value)} />
              </div>
            )}
            {t.mode === 'countdown' && (
              <div className="flex items-center gap-2 px-3 pb-2 pt-1 text-[12px]">
                <span className="text-white/60">Minutes</span>
                {[10, 30, 45, 60, 90].map((m) => (
                  <button key={m} onClick={() => app.updateSettings({ countdownMin: m })} className={cx('rounded-md px-1.5 py-0.5 tabular-nums', s.countdownMin === m ? 'bg-white text-black' : 'bg-white/10 hover:bg-white/20')}>{m}</button>
                ))}
                <input type="number" min={1} max={600} value={s.countdownMin} onChange={(e) => app.updateSettings({ countdownMin: Math.max(1, Math.min(600, Number(e.target.value) || 1)) })} className="w-12 rounded-md bg-white/10 px-1 py-0.5 text-center outline-none" />
              </div>
            )}
          </Pop>
          <Pop open={bgOpen} onClose={() => setBgOpen(false)} className="bottom-16 right-0 w-[410px]">
            <WallpaperPicker selected={s.focusBg} filter={bgFilter} onFilterChange={setBgFilter} onSelect={(wallpaper) => app.updateSettings({ focusBg: wallpaper.id })} reducedMotion={s.reducedMotion} onReducedMotionChange={(value) => app.updateSettings({ reducedMotion: value })} />
          </Pop>
        </div>
        </>}
      </div>

      {/* right panel */}
      {panel && !deep && !superFocus && (
        <aside className="relative z-10 flex w-[300px] shrink-0 flex-col gap-3 overflow-y-auto bg-black/25 p-3 backdrop-blur-xl animate-fade">
          <div className="rounded-xl bg-white/[0.07] p-4 ring-1 ring-white/[0.06]">
            <div className="flex items-center gap-1.5 text-[12px] text-white/70"><span className="h-3 w-[3px] rounded bg-accent" /> Focus Time of Today</div>
            <div className="mt-2 text-[30px] font-semibold leading-none text-accent"><HM min={todayMin} /></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (todayMin / s.dailyGoalMin) * 100)}%` }} /></div>
            <div className="mt-1.5 text-[11px] text-white/45">Daily goal {fmtDuration(s.dailyGoalMin)} · {Math.round(Math.min(100, (todayMin / s.dailyGoalMin) * 100))}%</div>
          </div>
          <div className="rounded-xl bg-white/[0.07] p-3 ring-1 ring-white/[0.06]">
            <div className="mb-2 flex items-center gap-1.5 px-1 text-[12px] text-white/70"><span className="h-3 w-[3px] rounded bg-accent" /> Today</div>
            <div className="space-y-1.5">
              {todayTasks.length === 0 && <div className="px-1 py-2 text-[12px] text-white/40">No tasks due today.</div>}
              {todayTasks.map((x) => (
                <div key={x.id} className={cx('group flex items-center gap-2.5 rounded-lg bg-white/[0.06] px-2.5 py-2 transition hover:bg-white/[0.12]', x.id === t.taskId && 'ring-1 ring-white/30')}>
                  <button onClick={() => app.toggleTask(x.id)} className="h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px] border-white/40 hover:border-white" />
                  <button className="min-w-0 flex-1 text-left" onClick={() => t.setTask(x.id)}>
                    <div className="truncate text-[12.5px]">{x.title}</div>
                    <PomoDots est={x.estPomos} done={Math.floor(doneMinFor(x.id, app.sessions) / s.focusMin)} size={8} />
                  </button>
                  <button onClick={() => beginFocus(x.id)} className="hidden h-6 w-6 items-center justify-center rounded-full bg-accent text-white group-hover:flex"><Play size={9} fill="currentColor" /></button>
                </div>
              ))}
            </div>
          </div>
          <div className="flex-1 rounded-xl bg-white/[0.07] p-3 ring-1 ring-white/[0.06]">
            <div className="mb-3 flex items-center gap-1.5 px-1 text-[12px] text-white/70"><span className="h-3 w-[3px] rounded bg-accent" /> Today's Focus Time Records</div>
            <DayTimeline sessions={todaySessions} dark hourPx={40} />
          </div>
        </aside>
      )}
    </div>
  );
}
