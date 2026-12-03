import { useState } from 'react';
import { addDays, differenceInCalendarDays, parseISO, format } from 'date-fns';
import { GraduationCap, Plus, Trash2, Wand2, Play, X, CalendarDays } from 'lucide-react';
import { useApp } from '../store/app';
import { useUI } from '../store/ui';
import { beginFocus } from '../lib/actions';
import { cx, dayKey, todayKey, dueInfo, PRIORITY_META } from '../lib/utils';
import { Empty, Ring } from '../components/ui';
import type { Exam } from '../lib/types';

function readiness(exam: Exam) {
  const app = useApp.getState();
  const tasks = app.tasks.filter((t) => t.examId === exam.id);
  const taskRatio = tasks.length ? tasks.filter((t) => t.status === 'done').length / tasks.length : 0;
  const subjMin = app.sessions.filter((s) => exam.projectId && s.projectId === exam.projectId && s.start >= exam.createdAt - 14 * 864e5).reduce((a, s) => a + s.focusMin, 0);
  const timeRatio = Math.min(1, subjMin / Math.max(120, exam.topics.length * 100));
  const cards = app.cards.filter((c) => exam.projectId && c.projectId === exam.projectId);
  const cardRatio = cards.length ? cards.filter((c) => c.reps > 0 && c.due > todayKey()).length / cards.length : timeRatio;
  const mist = app.mistakes.filter((m) => exam.projectId && m.projectId === exam.projectId);
  const mistRatio = mist.length ? mist.filter((m) => m.resolved).length / mist.length : 1;
  const score = tasks.length ? taskRatio * 0.45 + timeRatio * 0.3 + cardRatio * 0.15 + mistRatio * 0.1 : timeRatio * 0.6 + cardRatio * 0.25 + mistRatio * 0.15;
  return { score: Math.round(score * 100), tasks, subjMin };
}

function NewExam({ onDone }: { onDone: () => void }) {
  const app = useApp();
  const [title, setTitle] = useState('');
  const [pid, setPid] = useState(app.projects.find((p) => p.kind === 'subject')?.id || '');
  const [date, setDate] = useState(dayKey(addDays(new Date(), 14)));
  const [topics, setTopics] = useState<string[]>([]);
  const [topic, setTopic] = useState('');
  const [plan, setPlan] = useState(true);
  const addTopic = () => { const t = topic.trim(); if (t && !topics.includes(t)) setTopics([...topics, t]); setTopic(''); };
  return (
    <div className="card space-y-3 p-5 animate-pop">
      <div className="flex items-center justify-between"><div className="text-[14px] font-semibold">New exam</div><button className="icon-btn h-7 w-7" onClick={onDone}><X size={14} /></button></div>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-3"><label className="label">Exam name</label><input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className="input mt-1" placeholder="e.g. Physics Mid-term" /></div>
        <div><label className="label">Subject</label><select value={pid} onChange={(e) => setPid(e.target.value)} className="input mt-1"><option value="">None</option>{app.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div><label className="label">Exam date</label><input type="date" min={todayKey()} value={date} onChange={(e) => setDate(e.target.value)} className="input mt-1" /></div>
        <div className="flex items-end"><label className="flex items-center gap-2 pb-2 text-[12.5px]"><input type="checkbox" checked={plan} onChange={(e) => setPlan(e.target.checked)} /> Auto-create revision plan</label></div>
      </div>
      <div>
        <label className="label">Syllabus topics</label>
        <div className="mt-1 flex gap-2"><input value={topic} onChange={(e) => setTopic(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTopic(); } }} className="input" placeholder="Type a topic and press Enter (e.g. Kinematics)" /><button className="btn-soft" onClick={addTopic}><Plus size={14} /></button></div>
        <div className="mt-2 flex flex-wrap gap-1.5">{topics.map((t) => <span key={t} className="chip bg-black/5 dark:bg-white/10">{t}<button onClick={() => setTopics(topics.filter((x) => x !== t))}><X size={11} /></button></span>)}</div>
      </div>
      <div className="flex justify-end gap-2">
        <button className="btn-soft" onClick={onDone}>Cancel</button>
        <button className="btn-primary" disabled={!title.trim()} onClick={() => {
          const ex = app.addExam({ title: title.trim(), projectId: pid || null, date, topics });
          if (plan) { const n = app.generateExamPlan(ex.id); useUI.getState().toast({ text: `Revision plan created`, sub: `${n} study tasks scheduled before ${format(parseISO(date), 'MMM d')}`, tone: 'info' }); }
          onDone();
        }}>Create exam</button>
      </div>
    </div>
  );
}

export default function ExamsView() {
  const app = useApp();
  const { setView, selectTask } = useUI();
  const [creating, setCreating] = useState(false);
  const today = todayKey();
  const upcoming = [...app.exams].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="flex h-full flex-col">
      <header className="drag flex h-14 shrink-0 items-center justify-between px-6">
        <h1 className="text-[19px] font-semibold">Exam Planner</h1>
        <button className="no-drag btn-primary" onClick={() => setCreating(true)}><Plus size={14} /> Add exam</button>
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto px-6 pb-24 pt-1">
        {creating && <NewExam onDone={() => setCreating(false)} />}
        {upcoming.length === 0 && !creating && (
          <Empty icon={GraduationCap} title="No exams yet" sub="Add an exam with its syllabus topics. StudyFlow will spread revision tasks across the days you have left and track your readiness.">
            <button className="btn-primary mt-3" onClick={() => setCreating(true)}><Plus size={14} /> Add your first exam</button>
          </Empty>
        )}
        {upcoming.map((e) => {
          const left = differenceInCalendarDays(parseISO(e.date), new Date());
          const past = e.date < today;
          const r = readiness(e);
          const p = app.projects.find((x) => x.id === e.projectId);
          const color = r.score >= 70 ? '#22A06B' : r.score >= 40 ? '#E8A23A' : '#E5534B';
          return (
            <div key={e.id} className={cx('card p-5', past && 'opacity-60')}>
              <div className="flex items-start gap-5">
                <div className={cx('flex h-[86px] w-[86px] shrink-0 flex-col items-center justify-center rounded-2xl text-white', past ? 'bg-black/30' : left <= 3 ? 'bg-[#E5534B]' : left <= 7 ? 'bg-[#E8A23A]' : 'bg-brand')}>
                  <div className="text-[30px] font-bold leading-none">{past ? '✓' : left}</div>
                  <div className="mt-1 text-[11px] font-medium opacity-90">{past ? 'Finished' : left === 0 ? 'Today!' : left === 1 ? 'day left' : 'days left'}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="truncate text-[16px] font-semibold">{e.title}</div>
                    {p && <span className="chip" style={{ background: p.color + '1a', color: p.color }}>{p.name}</span>}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[12px] muted"><CalendarDays size={12} /> {format(parseISO(e.date), 'EEEE, MMM d, yyyy')} · {Math.round(r.subjMin / 60 * 10) / 10}h studied for this subject</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">{e.topics.map((t) => <span key={t} className="chip bg-black/5 text-[11px] dark:bg-white/10">{t}</span>)}</div>
                </div>
                <div className="flex shrink-0 flex-col items-center">
                  <Ring value={r.score / 100} size={78} stroke={7} color={color}><div className="text-[16px] font-semibold">{r.score}%</div></Ring>
                  <div className="mt-1 text-[10.5px] muted" title="A self-tracking estimate based on plan tasks done, focus time, flashcards and resolved mistakes. Not a prediction of your score.">Readiness estimate</div>
                </div>
              </div>
              <div className="mt-4 border-t border-black/5 pt-3 dark:border-white/10">
                <div className="mb-1.5 flex items-center justify-between">
                  <div className="text-[12.5px] font-semibold">Revision plan <span className="font-normal muted">· {r.tasks.filter((t) => t.status === 'done').length}/{r.tasks.length} done</span></div>
                  <div className="flex gap-1.5">
                    {!past && <button className="btn-soft h-7 text-[11.5px]" onClick={() => { const n = app.generateExamPlan(e.id); useUI.getState().toast({ text: 'Plan generated', sub: `${n} tasks added`, tone: 'info' }); }}><Wand2 size={12} /> {r.tasks.length ? 'Add more plan tasks' : 'Auto-plan revision'}</button>}
                    <button className="btn-soft h-7 text-[11.5px] hover:text-red-500" onClick={() => { if (confirm(`Delete exam "${e.title}"? Its tasks are kept.`)) app.deleteExam(e.id); }}><Trash2 size={12} /></button>
                  </div>
                </div>
                {r.tasks.length === 0 && <div className="py-1 text-[12px] muted">No plan tasks yet. Use auto-plan to spread topic revision, practice tests and a mock exam across the remaining days.</div>}
                <div className="grid grid-cols-2 gap-x-4">
                  {r.tasks.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')).map((t) => {
                    const d = dueInfo(t.dueDate);
                    return (
                      <div key={t.id} className="group flex items-center gap-2 py-1 text-[12.5px]">
                        <button onClick={() => app.toggleTask(t.id)} className="h-3.5 w-3.5 shrink-0 rounded-full border-[1.6px]" style={{ borderColor: PRIORITY_META[t.priority].color, background: t.status === 'done' ? PRIORITY_META[t.priority].color : 'transparent' }} />
                        <button className={cx('min-w-0 flex-1 truncate text-left', t.status === 'done' && 'line-through muted')} onClick={() => { setView({ kind: 'list', filter: 'all' }); selectTask(t.id); }}>{t.title}</button>
                        {d && t.status !== 'done' && <span className={cx('shrink-0 text-[11px]', d.tone === 'overdue' || d.tone === 'today' ? 'text-[#E5534B]' : 'muted')}>{d.text}</span>}
                        {t.status !== 'done' && <button className="hidden h-6 w-6 items-center justify-center rounded-full text-accent hover:bg-accent/10 group-hover:flex" onClick={() => beginFocus(t.id)}><Play size={11} fill="currentColor" /></button>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
