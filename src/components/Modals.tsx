import { useEffect, useState } from 'react';
import { Target, Sparkles, Play, CheckCircle2, Clock3, Keyboard } from 'lucide-react';
import { useApp } from '../store/app';
import { useUI } from '../store/ui';
import { useTimer } from '../store/timer';
import { cx, fmtDuration, todayKey } from '../lib/utils';
import { Modal, Toggle, Tomato } from './ui';

const SUGGESTIONS = ['Read the next chapter section', 'Solve 10 practice problems', 'Revise key formulas', 'Write one report section', 'Debug one feature', 'Complete 20 flashcards', 'Summarise lecture notes'];

export const PRESETS = [
  { name: 'Classic', focus: 25, short: 5, long: 15 },
  { name: 'Quick', focus: 15, short: 3, long: 10 },
  { name: 'Reading', focus: 30, short: 5, long: 15 },
  { name: 'Exam sprint', focus: 45, short: 10, long: 20 },
  { name: 'Deep work', focus: 50, short: 10, long: 30 },
];

export const DISTRACTIONS = ['Phone', 'Social media', 'YouTube', 'Friends', 'Noise', 'Sleepiness', 'Hunger', 'Confusing material', 'Other'];

export function IntentionModal() {
  const { intentionFor, closeIntention, setFocusOpen } = useUI();
  const app = useApp();
  const timer = useTimer();
  const [text, setText] = useState('');
  const [taskId, setTaskId] = useState<string | null>(null);
  const [openFocus, setOpenFocus] = useState(app.settings.openFocusOnStart);
  useEffect(() => {
    if (intentionFor) { setText(''); setTaskId(intentionFor.taskId); setOpenFocus(app.settings.openFocusOnStart); }
  }, [intentionFor]);
  if (!intentionFor) return null;
  const task = app.tasks.find((t) => t.id === taskId);
  const todo = app.tasks.filter((t) => t.status !== 'done');
  const s = app.settings;
  const go = () => {
    timer.setTask(taskId);
    timer.setIntention(text.trim());
    if (timer.mode !== 'stopwatch') timer.syncIdle();
    timer.start();
    closeIntention();
    if (openFocus) setFocusOpen(true);
    if (openFocus !== s.openFocusOnStart) app.updateSettings({ openFocusOnStart: openFocus });
  };
  const minutes = timer.mode === 'countdown' ? s.countdownMin : s.focusMin;

  return (
    <Modal open onClose={closeIntention} width={500}>
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent"><Target size={20} /></div>
        <div>
          <div className="text-[16px] font-semibold">Ready to focus?</div>
          <div className="text-[12.5px] muted">{timer.mode === 'stopwatch' ? 'Stopwatch: count up until you stop' : `${minutes} minutes of distraction-free ${timer.mode === 'countdown' ? 'countdown' : 'Pomodoro'} time`}</div>
        </div>
      </div>

      <label className="label">Task</label>
      <select value={taskId || ''} onChange={(e) => setTaskId(e.target.value || null)} className="input mb-3 mt-1">
        <option value="">No specific task (free focus)</option>
        {todo.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
      </select>

      <label className="label">What exactly will you accomplish in this session?</label>
      <input autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()}
        placeholder={task ? `e.g. ${task.subtasks.find((x) => !x.done)?.title || 'Finish the first part of ' + task.title}` : 'e.g. Solve 10 physics numericals'}
        className="input mt-1" />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[...(task?.subtasks.filter((x) => !x.done).map((x) => x.title) || []), ...SUGGESTIONS].slice(0, 7).map((sug) => (
          <button key={sug} onClick={() => setText(sug)} className="chip bg-black/[0.04] text-black/60 hover:bg-accent/10 hover:text-accent dark:bg-white/[0.06] dark:text-white/60">{sug}</button>
        ))}
      </div>

      {timer.mode === 'pomodoro' && (
        <>
          <div className="label mt-4">Timer preset</div>
          <div className="mt-1.5 grid grid-cols-5 gap-1.5">
            {PRESETS.map((p) => (
              <button key={p.name} onClick={() => app.updateSettings({ focusMin: p.focus, shortMin: p.short, longMin: p.long })}
                className={cx('rounded-lg border px-1 py-2 text-center transition', s.focusMin === p.focus && s.shortMin === p.short ? 'border-accent bg-accent/5 text-accent' : 'border-black/10 hover:border-black/20 dark:border-white/10')}>
                <div className="text-[13px] font-semibold tabular-nums">{p.focus}/{p.short}</div>
                <div className="text-[10.5px] muted">{p.name}</div>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-5 flex items-center justify-between">
        <label className="flex items-center gap-2 text-[12.5px] muted"><Toggle on={openFocus} onChange={setOpenFocus} /> Open full focus screen</label>
        <div className="flex gap-2">
          <button className="btn-soft" onClick={closeIntention}>Cancel</button>
          <button className="btn-primary px-4" onClick={go}><Play size={13} fill="currentColor" /> Start focus</button>
        </div>
      </div>
    </Modal>
  );
}

export function ReflectionModal() {
  const { reflectionSessionId, setReflection, toast } = useUI();
  const app = useApp();
  const session = app.sessions.find((s) => s.id === reflectionSessionId);
  const [completed, setCompleted] = useState<'yes' | 'partly' | 'no' | undefined>();
  const [quality, setQuality] = useState<1 | 2 | 3 | 4 | undefined>();
  const [energy, setEnergy] = useState<'low' | 'medium' | 'high' | undefined>();
  const [distraction, setDistraction] = useState<string | undefined>();
  const [note, setNote] = useState('');
  const [addRevision, setAddRevision] = useState(false);
  useEffect(() => { setCompleted(undefined); setQuality(undefined); setEnergy(undefined); setDistraction(undefined); setNote(''); setAddRevision(false); }, [reflectionSessionId]);
  if (!session) return null;
  const task = app.tasks.find((t) => t.id === session.taskId);
  const close = () => setReflection(null);
  const save = () => {
    app.updateSession(session.id, {
      reflection: { completed, quality, energy, distraction, note: note.trim() || undefined, addRevision },
      distractions: distraction && !session.distractions.includes(distraction) ? [...session.distractions, distraction] : session.distractions,
    });
    if (addRevision) {
      app.addCard({ question: `Recall: ${session.intention || task?.title || 'this session'}`, answer: note.trim() || 'Explain the key ideas from memory, then check your notes.', projectId: session.projectId });
      toast({ text: 'Added to revision queue', sub: 'A flashcard was created for tomorrow', tone: 'info' });
    }
    app.addXP(2, 'Honest reflection');
    close();
  };
  const Opt = ({ on, onClick, children }: any) => (
    <button onClick={onClick} className={cx('flex-1 rounded-lg border px-2 py-1.5 text-[12px] font-medium transition', on ? 'border-accent bg-accent/10 text-accent' : 'border-black/10 text-black/60 hover:border-black/20 dark:border-white/10 dark:text-white/60')}>{children}</button>
  );

  return (
    <Modal open onClose={close} width={480}>
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand"><CheckCircle2 size={20} /></div>
        <div>
          <div className="text-[16px] font-semibold">Session complete — {fmtDuration(session.focusMin)}</div>
          <div className="text-[12.5px] muted">{task?.title || 'Free focus'}{session.intention ? ` · ${session.intention}` : ''}</div>
        </div>
      </div>
      <div className="space-y-3.5">
        <div><div className="label mb-1.5">Did you complete what you planned?</div>
          <div className="flex gap-1.5"><Opt on={completed === 'yes'} onClick={() => setCompleted('yes')}>Yes</Opt><Opt on={completed === 'partly'} onClick={() => setCompleted('partly')}>Partly</Opt><Opt on={completed === 'no'} onClick={() => setCompleted('no')}>Not really</Opt></div></div>
        <div><div className="label mb-1.5">Focus quality</div>
          <div className="flex gap-1.5">{(['Poor', 'Okay', 'Good', 'Excellent'] as const).map((q, i) => <Opt key={q} on={quality === i + 1} onClick={() => setQuality((i + 1) as any)}>{q}</Opt>)}</div></div>
        <div><div className="label mb-1.5">Energy level</div>
          <div className="flex gap-1.5">{(['low', 'medium', 'high'] as const).map((e) => <Opt key={e} on={energy === e} onClick={() => setEnergy(e)}>{e[0].toUpperCase() + e.slice(1)}</Opt>)}</div></div>
        <div><div className="label mb-1.5">Biggest distraction</div>
          <div className="flex flex-wrap gap-1.5">{['None', ...DISTRACTIONS].map((d) => (
            <button key={d} onClick={() => setDistraction(d === 'None' ? undefined : d)} className={cx('chip border py-1', (distraction || 'None') === d ? 'border-accent bg-accent/10 text-accent' : 'border-black/10 text-black/55 dark:border-white/10 dark:text-white/55')}>{d}</button>
          ))}</div></div>
        <div><div className="label mb-1.5">Write one thing you learned (or what was confusing)</div>
          <input value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} className="input" placeholder="One line is enough" /></div>
        <label className="flex items-center gap-2 text-[12.5px]"><Toggle on={addRevision} onChange={setAddRevision} /> Add this topic to my revision queue</label>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-soft" onClick={close}>Skip</button>
        <button className="btn-primary px-4" onClick={save}><Sparkles size={13} /> Save reflection (+2 XP)</button>
      </div>
    </Modal>
  );
}

export function ManualEntryModal() {
  const { manualEntryOpen, setManualEntryOpen, toast } = useUI();
  const app = useApp();
  const [taskId, setTaskId] = useState('');
  const [date, setDate] = useState(todayKey());
  const [time, setTime] = useState('18:00');
  const [minutes, setMinutes] = useState(25);
  const [note, setNote] = useState('');
  if (!manualEntryOpen) return null;
  const save = () => {
    const start = new Date(`${date}T${time}:00`).getTime();
    const task = app.tasks.find((t) => t.id === taskId);
    app.addSession({ taskId: task?.id || null, projectId: task?.projectId || null, start, end: start + minutes * 60000, plannedMin: minutes, focusMin: minutes, kind: 'manual', status: 'completed', distractions: [], intention: note || undefined });
    toast({ text: 'Study time logged', sub: `${fmtDuration(minutes)} added to your stats`, tone: 'info' });
    setManualEntryOpen(false);
  };
  return (
    <Modal open onClose={() => setManualEntryOpen(false)} width={420}>
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2F8FE0]/10 text-[#2F8FE0]"><Clock3 size={20} /></div>
        <div><div className="text-[16px] font-semibold">Log offline study time</div><div className="text-[12.5px] muted">Studied without the timer? Add it here.</div></div>
      </div>
      <div className="space-y-3">
        <div><label className="label">Task</label>
          <select value={taskId} onChange={(e) => setTaskId(e.target.value)} className="input mt-1"><option value="">No task</option>{app.tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select></div>
        <div className="grid grid-cols-3 gap-2">
          <div><label className="label">Date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input mt-1" /></div>
          <div><label className="label">Start</label><input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input mt-1" /></div>
          <div><label className="label">Minutes</label><input type="number" min={1} max={600} value={minutes} onChange={(e) => setMinutes(Math.max(1, Number(e.target.value)))} className="input mt-1" /></div>
        </div>
        <div><label className="label">Note</label><input value={note} onChange={(e) => setNote(e.target.value)} className="input mt-1" placeholder="e.g. Group study at the library" /></div>
      </div>
      <div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setManualEntryOpen(false)}>Cancel</button><button className="btn-primary" onClick={save}>Log time</button></div>
    </Modal>
  );
}

export function ShortcutsModal() {
  const { shortcutsOpen, setShortcutsOpen } = useUI();
  const mod = navigator.platform.toLowerCase().includes('mac') ? '⌘' : 'Ctrl';
  const rows = [
    ['Space', 'Start / pause the timer'], ['F', 'Toggle focus mode'], ['S', 'Skip break / finish focus early'], ['X', 'Stop the current session'],
    ['N', 'New task'], ['M', 'Play / pause ambient sound'], ['Esc', 'Close panel / exit focus mode'], ['?', 'Show this help'],
    [`${mod} 1–8`, 'Dashboard · Tasks · Report · Garden · Revision · Exams · Habits · Settings'],
  ];
  return (
    <Modal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} width={460}>
      <div className="mb-4 flex items-center gap-2 text-[16px] font-semibold"><Keyboard size={18} /> Keyboard shortcuts</div>
      <div className="space-y-1.5">
        {rows.map(([k, d]) => (
          <div key={k} className="flex items-center justify-between gap-4 text-[13px]">
            <span className="muted">{d}</span>
            <kbd className="shrink-0 rounded-md border border-black/10 bg-black/[0.03] px-2 py-0.5 font-mono text-[11.5px] dark:border-white/15 dark:bg-white/5">{k}</kbd>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-2 text-[11.5px] muted"><Tomato size={12} /> Tip: shortcuts are disabled while typing in a text field.</div>
    </Modal>
  );
}
