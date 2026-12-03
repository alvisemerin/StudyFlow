import { useMemo, useState } from 'react';
import { addDays } from 'date-fns';
import { Layers, Plus, Trash2, RotateCw, Check, BookX, Sparkles, Pencil } from 'lucide-react';
import { useApp } from '../store/app';
import { cx, dayKey, todayKey, shortDate } from '../lib/utils';
import { Empty } from '../components/ui';

const MISTAKE_TYPES = ['Concept gap', 'Calculation error', 'Careless slip', 'Forgot formula', 'Misread question', 'Time pressure', 'Other'];

function previewInterval(interval: number, r: 'again' | 'hard' | 'good' | 'easy') {
  const steps = [1, 3, 7, 14, 30, 60, 120];
  const idx = steps.findIndex((i) => i > interval);
  const next = steps[idx === -1 ? steps.length - 1 : idx];
  if (r === 'again') return 'now';
  if (r === 'hard') return `${Math.max(1, Math.round(interval * 1.2))}d`;
  if (r === 'good') return `${interval === 0 ? 1 : Math.max(next, Math.round(interval * 2))}d`;
  return `${interval === 0 ? 3 : Math.max(steps[Math.min(steps.length - 1, idx + 1)] || next, Math.round(interval * 3))}d`;
}

function Review() {
  const app = useApp();
  const today = todayKey();
  const [flipped, setFlipped] = useState(false);
  const [sessionDone, setSessionDone] = useState(0);
  const [subject, setSubject] = useState('');
  const due = app.cards.filter((c) => c.due <= today && (!subject || c.projectId === subject)).sort((a, b) => a.due.localeCompare(b.due));
  const card = due[0];
  const rate = (r: 'again' | 'hard' | 'good' | 'easy') => {
    app.reviewCard(card.id, r);
    setFlipped(false);
    setSessionDone(sessionDone + 1);
    if (due.length === 1) app.addXP(10, 'Revision session complete');
  };
  const p = card && app.projects.find((x) => x.id === card.projectId);
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <div className="text-[13px] muted">{due.length} card{due.length === 1 ? '' : 's'} due{sessionDone ? ` · ${sessionDone} reviewed this session` : ''}</div>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} className="btn-soft h-8 px-2 text-[12px] outline-none">
          <option value="">All subjects</option>{app.projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>
      {!card ? (
        <Empty icon={Sparkles} title="All caught up!" sub="No cards are due right now. New cards and cards you rated 'Again' show up here. Come back tomorrow for your next spaced review." />
      ) : (
        <>
          <button onClick={() => setFlipped(!flipped)} className="card flex min-h-[280px] w-full flex-col items-center justify-center p-8 text-center transition hover:shadow-lg">
            {p && <span className="chip mb-4" style={{ background: p.color + '1a', color: p.color }}>{p.name}</span>}
            <div className="text-[20px] font-semibold leading-snug">{card.question}</div>
            {flipped ? (
              <div className="mt-6 w-full border-t border-black/5 pt-6 text-[15px] leading-relaxed text-black/75 dark:border-white/10 dark:text-white/75 animate-fade">{card.answer}</div>
            ) : (
              <div className="mt-6 flex items-center gap-1.5 text-[12px] muted"><RotateCw size={13} /> Recall the answer, then click to reveal</div>
            )}
          </button>
          {flipped && (
            <div className="mt-4 grid grid-cols-4 gap-2 animate-slideUp">
              {([['again', 'Again', '#E5534B'], ['hard', 'Hard', '#E8A23A'], ['good', 'Good', '#22A06B'], ['easy', 'Easy', '#2F8FE0']] as const).map(([r, l, c]) => (
                <button key={r} onClick={() => rate(r)} className="rounded-xl border-2 py-2.5 transition hover:scale-[1.02]" style={{ borderColor: c + '55', color: c }}>
                  <div className="text-[13.5px] font-semibold">{l}</div><div className="text-[11px] opacity-70">{previewInterval(card.interval, r)}</div>
                </button>
              ))}
            </div>
          )}
          <div className="mt-3 text-center text-[11.5px] muted">Reviewed {card.reps} time{card.reps === 1 ? '' : 's'} · current interval {card.interval} day{card.interval === 1 ? '' : 's'} · intervals grow 1 → 3 → 7 → 14 → 30 days</div>
        </>
      )}
    </div>
  );
}

function Cards() {
  const app = useApp();
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  const [pid, setPid] = useState<string>('');
  const [filter, setFilter] = useState('');
  const [edit, setEdit] = useState<string | null>(null);
  const list = app.cards.filter((c) => !filter || c.projectId === filter);
  const add = () => { if (!q.trim() || !a.trim()) return; app.addCard({ question: q.trim(), answer: a.trim(), projectId: pid || null }); setQ(''); setA(''); };
  return (
    <div className="grid grid-cols-5 gap-4">
      <div className="card col-span-2 h-fit space-y-3 p-4">
        <div className="text-[13px] font-semibold">New flashcard</div>
        <div><label className="label">Question / prompt</label><textarea value={q} onChange={(e) => setQ(e.target.value)} rows={2} className="input mt-1 resize-none" placeholder="e.g. State Ohm's law" /></div>
        <div><label className="label">Answer</label><textarea value={a} onChange={(e) => setA(e.target.value)} rows={3} className="input mt-1 resize-none" placeholder="V = I × R" onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) add(); }} /></div>
        <div><label className="label">Subject</label><select value={pid} onChange={(e) => setPid(e.target.value)} className="input mt-1"><option value="">None</option>{app.projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
        <button className="btn-primary w-full" onClick={add} disabled={!q.trim() || !a.trim()}><Plus size={14} /> Add card</button>
        <div className="text-[11px] muted">Tip: press Ctrl/⌘ + Enter in the answer field to save quickly.</div>
      </div>
      <div className="col-span-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-[12.5px] muted">{list.length} card{list.length === 1 ? '' : 's'}</div>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="btn-soft h-8 px-2 text-[12px] outline-none"><option value="">All subjects</option>{app.projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        </div>
        {list.length === 0 && <Empty icon={Layers} title="No flashcards yet" sub="Create cards for formulas, definitions and questions you might forget." />}
        <div className="space-y-2">
          {list.map((c) => {
            const p = app.projects.find((x) => x.id === c.projectId);
            return (
              <div key={c.id} className="card group p-3">
                {edit === c.id ? (
                  <div className="space-y-2">
                    <input defaultValue={c.question} id={'q' + c.id} className="input" />
                    <textarea defaultValue={c.answer} id={'a' + c.id} rows={2} className="input" />
                    <div className="flex justify-end gap-2"><button className="btn-soft" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary" onClick={() => { app.updateCard(c.id, { question: (document.getElementById('q' + c.id) as HTMLInputElement).value, answer: (document.getElementById('a' + c.id) as HTMLTextAreaElement).value }); setEdit(null); }}>Save</button></div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium">{c.question}</div>
                      <div className="mt-0.5 text-[12px] muted">{c.answer}</div>
                      <div className="mt-1.5 flex items-center gap-2 text-[10.5px] muted">
                        {p && <span className="chip" style={{ background: p.color + '1a', color: p.color }}>{p.name}</span>}
                        <span>Next review: {c.due <= todayKey() ? 'today' : shortDate(c.due)}</span><span>· {c.reps} reviews</span>{c.lapses > 0 && <span>· {c.lapses} lapses</span>}
                      </div>
                    </div>
                    <button className="icon-btn hidden h-7 w-7 group-hover:flex" onClick={() => setEdit(c.id)}><Pencil size={13} /></button>
                    <button className="icon-btn hidden h-7 w-7 hover:text-red-500 group-hover:flex" onClick={() => app.deleteCard(c.id)}><Trash2 size={13} /></button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Mistakes() {
  const app = useApp();
  const [q, setQ] = useState('');
  const [ap, setAp] = useState('');
  const [type, setType] = useState(MISTAKE_TYPES[0]);
  const [pid, setPid] = useState('');
  const [date, setDate] = useState(dayKey(addDays(new Date(), 3)));
  const [showResolved, setShowResolved] = useState(false);
  const today = todayKey();
  const list = app.mistakes.filter((m) => showResolved || !m.resolved);
  const byType = useMemo(() => {
    const m: Record<string, number> = {};
    app.mistakes.forEach((x) => (m[x.type] = (m[x.type] || 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [app.mistakes]);
  return (
    <div className="grid grid-cols-5 gap-4">
      <div className="col-span-2 space-y-4">
        <div className="card space-y-3 p-4">
          <div className="text-[13px] font-semibold">Log a mistake</div>
          <div><label className="label">Question / concept</label><textarea value={q} onChange={(e) => setQ(e.target.value)} rows={2} className="input mt-1 resize-none" placeholder="e.g. Integration by parts: Q7" /></div>
          <div><label className="label">Correct approach</label><textarea value={ap} onChange={(e) => setAp(e.target.value)} rows={3} className="input mt-1 resize-none" placeholder="Pick u = ln x, dv = x dx…" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label">Mistake type</label><select value={type} onChange={(e) => setType(e.target.value)} className="input mt-1">{MISTAKE_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className="label">Subject</label><select value={pid} onChange={(e) => setPid(e.target.value)} className="input mt-1"><option value="">None</option>{app.projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          </div>
          <div><label className="label">Review on</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input mt-1" /></div>
          <button className="btn-primary w-full" disabled={!q.trim()} onClick={() => { app.addMistake({ question: q.trim(), approach: ap.trim(), type, projectId: pid || null, reviewDate: date }); setQ(''); setAp(''); }}><Plus size={14} /> Save to notebook</button>
        </div>
        {byType.length > 0 && (
          <div className="card p-4">
            <div className="mb-2 text-[13px] font-semibold">Mistake patterns</div>
            {byType.map(([t, n]) => (
              <div key={t} className="mb-1.5"><div className="flex justify-between text-[12px]"><span>{t}</span><span className="muted">{n}</span></div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10"><div className="h-full rounded-full bg-[#E5534B]" style={{ width: `${(n / app.mistakes.length) * 100}%` }} /></div></div>
            ))}
          </div>
        )}
      </div>
      <div className="col-span-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-[12.5px] muted">{app.mistakes.filter((m) => !m.resolved).length} open · {app.mistakes.filter((m) => !m.resolved && m.reviewDate <= today).length} due for review</div>
          <label className="flex items-center gap-2 text-[12px] muted"><input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} /> Show resolved</label>
        </div>
        {list.length === 0 && <Empty icon={BookX} title="Your mistake notebook is empty" sub="Every wrong answer is a lesson. Log it with the correct approach and review it before your exam." />}
        <div className="space-y-2">
          {list.map((m) => {
            const p = app.projects.find((x) => x.id === m.projectId);
            const due = !m.resolved && m.reviewDate <= today;
            return (
              <div key={m.id} className={cx('card group p-3', due && 'ring-1 ring-[#E8A23A]/50', m.resolved && 'opacity-60')}>
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                      <span className="chip bg-[#E5534B]/10 text-[#E5534B]">{m.type}</span>
                      {p && <span className="chip" style={{ background: p.color + '1a', color: p.color }}>{p.name}</span>}
                      <span className={cx(due ? 'font-medium text-[#E8A23A]' : 'muted')}>{m.resolved ? 'Resolved' : due ? 'Review due' : `Review ${shortDate(m.reviewDate)}`}</span>
                    </div>
                    <div className="mt-1.5 text-[13px] font-medium">{m.question}</div>
                    {m.approach && <div className="mt-1 whitespace-pre-wrap rounded-lg bg-brand/5 px-2.5 py-1.5 text-[12px] text-black/70 dark:text-white/70"><b className="text-brand">Correct approach: </b>{m.approach}</div>}
                  </div>
                  <div className="flex flex-col gap-1">
                    {!m.resolved && <button className="btn-soft h-7 text-[11px]" onClick={() => app.updateMistake(m.id, { reviewDate: dayKey(addDays(new Date(), 7)) })}>+7d</button>}
                    <button className="btn-soft h-7 text-[11px]" onClick={() => app.updateMistake(m.id, { resolved: !m.resolved })}><Check size={12} /> {m.resolved ? 'Reopen' : 'Got it'}</button>
                    <button className="icon-btn hidden h-7 w-full hover:text-red-500 group-hover:flex" onClick={() => app.deleteMistake(m.id)}><Trash2 size={13} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function RevisionView() {
  const [tab, setTab] = useState<'review' | 'cards' | 'mistakes'>('review');
  const app = useApp();
  const due = app.cards.filter((c) => c.due <= todayKey()).length;
  return (
    <div className="flex h-full flex-col">
      <header className="drag flex h-14 shrink-0 items-center gap-4 px-6">
        <h1 className="text-[19px] font-semibold">Revision</h1>
        <div className="no-drag seg">
          <button data-on={tab === 'review'} onClick={() => setTab('review')}>Review queue{due ? ` (${due})` : ''}</button>
          <button data-on={tab === 'cards'} onClick={() => setTab('cards')}>Flashcards</button>
          <button data-on={tab === 'mistakes'} onClick={() => setTab('mistakes')}>Mistake notebook</button>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto px-6 pb-24 pt-2">
        {tab === 'review' ? <Review /> : tab === 'cards' ? <Cards /> : <Mistakes />}
      </div>
    </div>
  );
}
