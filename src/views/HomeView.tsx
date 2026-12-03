import { differenceInCalendarDays, parseISO } from 'date-fns';
import { Play, Flame, Droplets, Layers, GraduationCap, Sprout, Coffee, Check, ArrowRight, Target, Clock3 } from 'lucide-react';
import { useApp } from '../store/app';
import { useUI } from '../store/ui';
import { useTimer } from '../store/timer';
import { beginFocus } from '../lib/actions';
import { cx, dueInfo, fmtDuration, greeting, todayKey, PRIORITY_META } from '../lib/utils';
import { matchFilter, smartSort } from '../lib/filters';
import { computeStreak, levelInfo } from '../lib/gamification';
import { HM, Ring } from '../components/ui';
import { GardenScene } from './GardenView';
import DayTimeline from '../components/DayTimeline';

export default function HomeView() {
  const app = useApp();
  const { setView, selectTask, setManualEntryOpen } = useUI();
  const timer = useTimer();
  const s = app.settings;
  const today = todayKey();
  const todaySessions = app.sessions.filter((x) => new Date(x.start).toDateString() === new Date().toDateString());
  const todayMin = todaySessions.reduce((a, x) => a + x.focusMin, 0);
  const pomos = todaySessions.filter((x) => x.status === 'completed' && x.kind !== 'manual').length;
  const doneToday = app.tasks.filter((t) => t.status === 'done' && t.completedAt && new Date(t.completedAt).toDateString() === new Date().toDateString()).length;
  const { streak } = computeStreak(app.sessions, app.restDays);
  const lvl = levelInfo(app.xp);
  const priority = app.tasks.filter((t) => t.status !== 'done' && (matchFilter(t, 'week') || t.priority === 'red')).sort(smartSort).slice(0, 6);
  const current = app.tasks.find((t) => t.id === timer.taskId) || priority[0];
  const dueCards = app.cards.filter((c) => c.due <= today).length;
  const dueMistakes = app.mistakes.filter((m) => !m.resolved && m.reviewDate <= today).length;
  const exams = app.exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const subjects = new Set(todaySessions.map((x) => x.projectId).filter(Boolean)).size;
  const xpToday = todaySessions.reduce((a, x) => a + Math.round((x.focusMin / 25) * 10), 0);
  const tomorrow = app.tasks.filter((t) => t.status !== 'done' && matchFilter(t, 'tomorrow')).sort(smartSort).slice(0, 3);

  return (
    <div className="flex h-full flex-col">
      <header className="drag flex h-14 shrink-0 items-center px-6">
        <h1 className="text-[19px] font-semibold">Dashboard</h1>
      </header>
      <div className="flex-1 overflow-y-auto px-6 pb-24">
        <div className="grid grid-cols-3 gap-4">
          {/* hero */}
          <div className="relative col-span-2 overflow-hidden rounded-2xl p-6 text-white shadow-soft">
            <img src="./bg/forest.jpg" className="absolute inset-0 h-full w-full object-cover" alt="" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/10" />
            <div className="relative">
              <div className="text-[24px] font-semibold">{greeting()}, {s.name}</div>
              <div className="mt-1 text-[13px] text-white/80">Today: {fmtDuration(todayMin)} focused · {pomos} Pomodoro{pomos === 1 ? '' : 's'} · {doneToday} task{doneToday === 1 ? '' : 's'} done</div>
              <div className="mt-6 flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wider text-white/60">Current task</div>
                  <div className="mt-0.5 truncate text-[16px] font-medium">{current?.title || 'Free focus session'}</div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => beginFocus(current?.id || null)} className="flex items-center gap-2 rounded-full bg-white px-5 py-2 text-[13.5px] font-semibold text-black shadow-lg transition hover:scale-[1.03]">
                      <Play size={13} fill="currentColor" /> {timer.status !== 'idle' ? 'Open focus session' : `Start Focus Session · ${s.focusMin}:00`}
                    </button>
                    <button onClick={() => setManualEntryOpen(true)} className="flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-[12.5px] font-medium backdrop-blur hover:bg-white/25"><Clock3 size={13} /> Log offline study</button>
                  </div>
                </div>
                <Ring value={todayMin / s.dailyGoalMin} size={104} stroke={8} color="#5EE0A0">
                  <div className="text-center"><div className="text-[17px] font-semibold"><HM min={todayMin} /></div><div className="text-[10px] text-white/70">of {fmtDuration(s.dailyGoalMin)}</div></div>
                </Ring>
              </div>
            </div>
          </div>

          {/* streak & level */}
          <div className="card flex flex-col justify-between p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500"><Flame size={22} /></div>
              <div><div className="text-[22px] font-semibold leading-none">{streak} day{streak === 1 ? '' : 's'}</div><div className="mt-1 text-[11.5px] muted">Study streak</div></div>
              <button className={cx('btn-soft ml-auto h-7 text-[11px]', app.restDays[today] && '!bg-brand/15 !text-brand')} onClick={() => app.toggleRestDay(today)} title="Rest days keep your streak without guilt">
                <Coffee size={12} /> {app.restDays[today] ? 'Rest day' : 'Take rest day'}
              </button>
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-between text-[12px]"><span className="font-medium">Lv {lvl.level} · {lvl.rank}</span><span className="tabular-nums muted">{app.xp} XP{lvl.next ? ` / ${lvl.next.xp}` : ''}</span></div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-brand to-lime-400" style={{ width: `${lvl.progress * 100}%` }} /></div>
              <div className="mt-1.5 text-[11px] muted">{lvl.next ? `${lvl.next.xp - app.xp} XP to ${lvl.next.rank}` : 'Max level reached'} · +{xpToday} XP today</div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-black/[0.03] py-2 dark:bg-white/5"><div className="text-[15px] font-semibold">{pomos}</div><div className="text-[10px] muted">Pomodoros</div></div>
              <div className="rounded-lg bg-black/[0.03] py-2 dark:bg-white/5"><div className="text-[15px] font-semibold">{subjects}</div><div className="text-[10px] muted">Subjects</div></div>
              <div className="rounded-lg bg-black/[0.03] py-2 dark:bg-white/5"><div className="flex items-center justify-center gap-1 text-[15px] font-semibold"><Droplets size={13} className="text-sky-500" />{app.garden.drops}</div><div className="text-[10px] muted">Drops</div></div>
            </div>
          </div>

          {/* priorities */}
          <div className="card col-span-2 p-4">
            <div className="mb-2 flex items-center justify-between"><div className="text-[13px] font-semibold">Top priorities</div><button className="btn-ghost h-7 text-[12px]" onClick={() => setView({ kind: 'list', filter: 'today' })}>All tasks <ArrowRight size={13} /></button></div>
            {priority.length === 0 && <div className="py-8 text-center text-[12.5px] muted">Nothing urgent this week. Plan ahead or enjoy a calm day.</div>}
            <div className="space-y-1">
              {priority.map((t) => {
                const d = dueInfo(t.dueDate);
                const p = app.projects.find((x) => x.id === t.projectId);
                return (
                  <div key={t.id} className="group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-black/[0.03] dark:hover:bg-white/5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PRIORITY_META[t.priority].color }} />
                    <button className="min-w-0 flex-1 truncate text-left text-[13px]" onClick={() => { setView({ kind: 'list', filter: 'all' }); selectTask(t.id); }}>{t.title}</button>
                    <span className="chip shrink-0 text-[10.5px]" style={{ background: (p?.color || '#999') + '1a', color: p?.color }}>{p?.name}</span>
                    {d && <span className={cx('w-28 shrink-0 text-right text-[11.5px]', d.tone === 'overdue' || d.tone === 'today' ? 'text-[#E5534B]' : d.tone === 'soon' ? 'text-[#E8A23A]' : 'muted')}>{d.text}</span>}
                    <button onClick={() => beginFocus(t.id)} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent transition hover:bg-accent hover:text-white"><Play size={11} fill="currentColor" /></button>
                  </div>
                );
              })}
            </div>
            {tomorrow.length > 0 && <div className="mt-2 border-t border-black/5 pt-2 text-[11.5px] muted dark:border-white/10">Tomorrow: {tomorrow.map((t) => t.title).join(' · ')}</div>}
          </div>

          {/* revision + exams */}
          <div className="space-y-4">
            <button onClick={() => setView({ kind: 'revision' })} className="card flex w-full items-center gap-3 p-4 text-left transition hover:shadow-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8E5BE8]/10 text-[#8E5BE8]"><Layers size={20} /></div>
              <div className="flex-1"><div className="text-[13px] font-semibold">Revision due</div><div className="text-[12px] muted">{dueCards} card{dueCards === 1 ? '' : 's'} · {dueMistakes} mistake{dueMistakes === 1 ? '' : 's'} to review</div></div>
              <ArrowRight size={15} className="muted" />
            </button>
            <div className="card p-4">
              <div className="mb-2 flex items-center justify-between"><div className="flex items-center gap-2 text-[13px] font-semibold"><GraduationCap size={15} className="text-[#E5534B]" /> Upcoming exams</div><button className="btn-ghost h-6 text-[11px]" onClick={() => setView({ kind: 'exams' })}>Manage</button></div>
              {exams.length === 0 ? <div className="py-2 text-[12px] muted">No exams scheduled. Add one to auto-plan your revision.</div> : exams.map((e) => {
                const left = differenceInCalendarDays(parseISO(e.date), new Date());
                return <div key={e.id} className="flex items-center justify-between py-1 text-[12.5px]"><span className="truncate">{e.title}</span><span className={cx('shrink-0 font-semibold tabular-nums', left <= 3 ? 'text-[#E5534B]' : left <= 7 ? 'text-[#E8A23A]' : 'muted')}>{left === 0 ? 'Today' : `${left}d left`}</span></div>;
              })}
            </div>
            <div className="card p-4">
              <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold"><Target size={15} className="text-[#F08C3A]" /> Habits today</div>
              {app.habits.slice(0, 4).map((h) => (
                <button key={h.id} onClick={() => app.toggleHabit(h.id, today)} className="flex w-full items-center gap-2.5 py-1 text-left text-[12.5px]">
                  <span className="flex h-4 w-4 items-center justify-center rounded-md border-[1.6px]" style={{ borderColor: h.color, background: h.days[today] ? h.color : 'transparent' }}>{h.days[today] && <Check size={10} className="text-white" strokeWidth={3.5} />}</span>
                  <span className={cx(h.days[today] && 'muted line-through')}>{h.name}</span>
                </button>
              ))}
              {app.habits.length === 0 && <div className="text-[12px] muted">No habits yet.</div>}
            </div>
          </div>

          {/* timeline + garden */}
          <div className="card p-4">
            <div className="mb-3 text-[13px] font-semibold">Today's timeline</div>
            <div className="max-h-[260px] overflow-y-auto pr-1"><DayTimeline sessions={todaySessions} hourPx={38} /></div>
          </div>
          <button onClick={() => setView({ kind: 'garden' })} className="card col-span-2 flex items-center gap-5 overflow-hidden p-4 text-left transition hover:shadow-md">
            <div className="shrink-0 rounded-xl p-2" style={{ background: 'linear-gradient(#EAF6FF,#F7FBF3)' }}><GardenScene tile={26} interactive={false} /></div>
            <div>
              <div className="flex items-center gap-2 text-[13px] font-semibold"><Sprout size={15} className="text-brand" /> Your garden</div>
              <div className="mt-1 text-[12.5px] muted">{app.garden.items.length} item{app.garden.items.length === 1 ? '' : 's'} planted · {app.garden.drops} water drops to spend</div>
              <div className="mt-1 text-[12px] muted">Every completed Pomodoro waters your garden. Trees grow as you stay consistent.</div>
              <div className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-brand">Visit garden <ArrowRight size={13} /></div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
