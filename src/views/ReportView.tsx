import { useMemo, useState } from 'react';
import { addDays, addMonths, eachDayOfInterval, endOfMonth, format, getDay, startOfMonth, subDays, differenceInCalendarDays, startOfDay } from 'date-fns';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { ChevronLeft, ChevronRight, Lightbulb, Download, Award, Sprout, Timer, Flame, Clock, Mountain, CalendarCheck, Crown, Sunrise, Moon, GraduationCap, RotateCcw, ShieldCheck, CheckCheck, Layers, BookOpen, Trophy } from 'lucide-react';
import { useApp, exportSessionsCSV } from '../store/app';
import { cx, dayKey, download, fmtDuration, weekStart } from '../lib/utils';
import { computeBadges, computeStreak } from '../lib/gamification';
import { HM } from '../components/ui';
import type { Session } from '../lib/types';

const BADGE_ICONS: Record<string, any> = {
  sprout: Sprout, timer: Timer, flame: Flame, clock: Clock, mountain: Mountain, 'calendar-check': CalendarCheck, crown: Crown, sunrise: Sunrise,
  moon: Moon, 'graduation-cap': GraduationCap, 'rotate-ccw': RotateCcw, 'shield-check': ShieldCheck, 'check-check': CheckCheck, layers: Layers, 'book-open': BookOpen, trophy: Trophy,
};

function Card({ title, right, children, className = '' }: any) {
  return (
    <div className={cx('card p-4', className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="text-[13px] font-semibold">{title}</div>
        {right}
      </div>
      {children}
    </div>
  );
}

function Stat({ label, children }: any) {
  return (
    <div className="card px-4 py-3">
      <div className="flex items-center gap-1.5 text-[11.5px] muted"><span className="h-3 w-[3px] rounded bg-accent" />{label}</div>
      <div className="mt-2 text-[26px] font-semibold leading-none text-accent tabular-nums">{children}</div>
    </div>
  );
}

const tooltipStyle = { contentStyle: { borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,.12)', fontSize: 12 } };

export default function ReportView() {
  const { sessions, tasks, projects, settings, cards, reviews, restDays } = useApp();
  const [range, setRange] = useState<'week' | 'month' | 'year'>('week');
  const [distRange, setDistRange] = useState<'day' | 'week' | 'month' | 'all'>('week');
  const [calMonth, setCalMonth] = useState(new Date());
  const now = new Date();
  const today = dayKey(now);
  const ws = weekStart(now, settings.weekStartsOn).getTime();
  const proj = (id: string | null) => projects.find((p) => p.id === id);

  const sum = (ss: Session[]) => ss.reduce((a, s) => a + s.focusMin, 0);
  const totalMin = sum(sessions);
  const weekMin = sum(sessions.filter((s) => s.start >= ws));
  const todayMin = sum(sessions.filter((s) => dayKey(s.start) === today));
  const done = tasks.filter((t) => t.status === 'done');
  const doneWeek = done.filter((t) => (t.completedAt || 0) >= ws).length;
  const doneToday = done.filter((t) => t.completedAt && dayKey(t.completedAt) === today).length;

  const byDay = useMemo(() => {
    const m: Record<string, number> = {};
    for (const s of sessions) m[dayKey(s.start)] = (m[dayKey(s.start)] || 0) + s.focusMin;
    return m;
  }, [sessions]);

  // stacked chart data
  const chart = useMemo(() => {
    const usedProjects = new Set<string>();
    let rows: any[] = [];
    if (range === 'year') {
      for (let i = 11; i >= 0; i--) {
        const m = addMonths(startOfMonth(now), -i);
        const key = format(m, 'yyyy-MM');
        const row: any = { label: format(m, 'MMM') };
        for (const s of sessions) if (format(s.start, 'yyyy-MM') === key) { const pid = s.projectId || 'none'; usedProjects.add(pid); row[pid] = (row[pid] || 0) + s.focusMin / 60; }
        rows.push(row);
      }
    } else {
      const n = range === 'week' ? 7 : 30;
      for (let i = n - 1; i >= 0; i--) {
        const d = subDays(now, i);
        const key = dayKey(d);
        const row: any = { label: range === 'week' ? format(d, 'EEE') : format(d, 'd') };
        for (const s of sessions) if (dayKey(s.start) === key) { const pid = s.projectId || 'none'; usedProjects.add(pid); row[pid] = (row[pid] || 0) + s.focusMin / 60; }
        rows.push(row);
      }
    }
    rows = rows.map((r) => { const o: any = { label: r.label }; for (const k of Object.keys(r)) if (k !== 'label') o[k] = Math.round(r[k] * 100) / 100; return o; });
    return { rows, keys: [...usedProjects] };
  }, [sessions, range]);

  const dist = useMemo(() => {
    const from = distRange === 'day' ? startOfDay(now).getTime() : distRange === 'week' ? ws : distRange === 'month' ? startOfMonth(now).getTime() : 0;
    const m: Record<string, number> = {};
    for (const s of sessions) if (s.start >= from) m[s.projectId || 'none'] = (m[s.projectId || 'none'] || 0) + s.focusMin;
    const total = Object.values(m).reduce((a, b) => a + b, 0);
    return { total, rows: Object.entries(m).map(([k, v]) => ({ id: k, name: proj(k)?.name || 'No project', value: Math.round(v), color: proj(k)?.color || '#A0A4AB', pct: total ? v / total : 0 })).sort((a, b) => b.value - a.value) };
  }, [sessions, distRange]);

  // pomodoro records grid: last 14 days
  const recDays = Array.from({ length: 14 }, (_, i) => subDays(now, i));

  // estimated vs actual
  const estActual = useMemo(() => {
    return tasks.map((t) => {
      const actual = sessions.filter((s) => s.taskId === t.id).reduce((a, s) => a + s.focusMin, 0);
      return { name: t.title.length > 18 ? t.title.slice(0, 17) + '…' : t.title, Estimated: t.estPomos * settings.focusMin, Actual: Math.round(actual) };
    }).filter((r) => r.Actual > 0).sort((a, b) => b.Actual - a.Actual).slice(0, 8);
  }, [tasks, sessions, settings.focusMin]);

  // quality trend
  const quality = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const d = subDays(now, 13 - i);
    const ss = sessions.filter((s) => dayKey(s.start) === dayKey(d) && s.reflection?.quality);
    return { label: format(d, 'd MMM'), Quality: ss.length ? Math.round((ss.reduce((a, s) => a + (s.reflection!.quality || 0), 0) / ss.length) * 10) / 10 : null };
  }), [sessions]);

  // time of day
  const hours = useMemo(() => {
    const h = Array.from({ length: 24 }, (_, i) => ({ label: String(i), min: 0 }));
    for (const s of sessions) h[new Date(s.start).getHours()].min += s.focusMin;
    return h.map((x) => ({ ...x, min: Math.round(x.min) }));
  }, [sessions]);

  // insights
  const insights = useMemo(() => {
    const out: string[] = [];
    if (!sessions.length) return ['Complete a few focus sessions to unlock personal insights.'];
    let best = 0, bestH = 0;
    for (let h = 0; h < 24; h++) { const v = hours[h].min + (hours[(h + 1) % 24]?.min || 0); if (v > best) { best = v; bestH = h; } }
    const fmtH = (h: number) => format(new Date(2000, 0, 1, h), 'h a');
    out.push(`You focus most between ${fmtH(bestH)} and ${fmtH((bestH + 2) % 24)}.`);
    const dm: Record<string, number> = {};
    sessions.forEach((s) => s.distractions.forEach((d) => (dm[d] = (dm[d] || 0) + 1)));
    const topD = Object.entries(dm).sort((a, b) => b[1] - a[1])[0];
    if (topD) out.push(`Your most common distraction is ${topD[0].toLowerCase()} (${topD[1]} times).`);
    const late = sessions.filter((s) => new Date(s.start).getHours() >= 22 && s.reflection?.quality);
    const early = sessions.filter((s) => new Date(s.start).getHours() < 22 && s.reflection?.quality);
    const avgQ = (ss: Session[]) => ss.reduce((a, s) => a + (s.reflection!.quality || 0), 0) / ss.length;
    if (late.length >= 3 && early.length >= 3 && avgQ(late) < avgQ(early) - 0.3) out.push('Your focus quality is lower after 10 PM. Try moving hard topics earlier.');
    // estimate accuracy per subject
    const est: Record<string, { e: number; a: number }> = {};
    for (const t of tasks.filter((x) => x.status === 'done')) {
      const a = sessions.filter((s) => s.taskId === t.id).reduce((x, s) => x + s.focusMin, 0);
      if (!a || !t.estPomos) continue;
      est[t.projectId] = est[t.projectId] || { e: 0, a: 0 };
      est[t.projectId].e += t.estPomos * settings.focusMin; est[t.projectId].a += a;
    }
    for (const [pid, v] of Object.entries(est)) {
      const diff = (v.a - v.e) / v.e;
      if (Math.abs(diff) >= 0.2) out.push(`You tend to ${diff > 0 ? 'underestimate' : 'overestimate'} ${proj(pid)?.name || 'tasks'} by about ${Math.round(Math.abs(diff) * 100)}%.`);
    }
    const avg = totalMin / sessions.length;
    out.push(`Average session length is ${fmtDuration(avg)} across ${sessions.length} sessions.`);
    return out;
  }, [sessions, tasks, hours]);

  // weekly review
  const review = useMemo(() => {
    const lastWs = ws - 7 * 86400000;
    const last = sum(sessions.filter((s) => s.start >= lastWs && s.start < ws));
    const subj: Record<string, number> = {};
    sessions.filter((s) => s.start >= ws).forEach((s) => (subj[s.projectId || 'none'] = (subj[s.projectId || 'none'] || 0) + s.focusMin));
    const top = Object.entries(subj).sort((a, b) => b[1] - a[1])[0];
    const missed = tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate < today && new Date(t.dueDate).getTime() >= ws - 86400000).length;
    const dm: Record<string, number> = {};
    sessions.filter((s) => s.start >= ws).forEach((s) => s.distractions.forEach((d) => (dm[d] = (dm[d] || 0) + 1)));
    const topD = Object.entries(dm).sort((a, b) => b[1] - a[1])[0];
    const goalWeek = settings.dailyGoalMin * 7;
    let suggestion = 'Keep the rhythm going: plan tomorrow\'s top 3 tasks tonight.';
    if (weekMin < last * 0.8) suggestion = 'You studied less than last week. Try scheduling two fixed focus blocks per day.';
    else if (topD) suggestion = `${topD[0]} pulled you away most. Put it out of reach before your next session.`;
    else if (missed > 0) suggestion = 'Break overdue tasks into smaller sub-tasks and give each one a Pomodoro estimate.';
    return { last, top, missed, topD, goalWeek, suggestion };
  }, [sessions, tasks, ws]);

  const { streak, best } = computeStreak(sessions, restDays);
  const badges = computeBadges(sessions, tasks, cards, reviews, best, projects);

  // calendar
  const calDays = eachDayOfInterval({ start: startOfMonth(calMonth), end: endOfMonth(calMonth) });
  const lead = (getDay(calDays[0]) - settings.weekStartsOn + 7) % 7;
  const goalDays = calDays.filter((d) => (byDay[dayKey(d)] || 0) >= settings.dailyGoalMin).length;

  // heatmap: last 53 weeks
  const heatStart = weekStart(subDays(now, 52 * 7), settings.weekStartsOn);
  const heatDays = eachDayOfInterval({ start: heatStart, end: now });
  const heatColor = (m: number) => (m <= 0 ? 'var(--hm0)' : m < 30 ? '#C6E9C9' : m < 90 ? '#7FCB8A' : m < 180 ? '#3FA45B' : '#226C3A');

  return (
    <div className="flex h-full flex-col">
      <header className="drag flex h-14 shrink-0 items-center justify-between px-6">
        <h1 className="text-[19px] font-semibold">Report</h1>
        <button className="no-drag btn-soft h-8" onClick={() => download(`studyflow-sessions-${today}.csv`, exportSessionsCSV(), 'text/csv')}><Download size={14} /> Export CSV</button>
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto px-6 pb-24 [--hm0:#EBEDF0] dark:[--hm0:#2a2c30]">
        <div className="grid grid-cols-6 gap-3">
          <Stat label="Total Focus Time"><HM min={totalMin} /></Stat>
          <Stat label="Focus Time of This Week"><HM min={weekMin} /></Stat>
          <Stat label="Focus Time of Today"><HM min={todayMin} /></Stat>
          <Stat label="Total Completed Tasks">{done.length}</Stat>
          <Stat label="Tasks Completed This Week">{doneWeek}</Stat>
          <Stat label="Tasks Completed Today">{doneToday}</Stat>
        </div>

        <div className="grid grid-cols-5 gap-4">
          <Card title="Pomodoro Records" className="col-span-3" right={<span className="text-[11px] muted">Last 14 days · coloured by subject</span>}>
            <div className="flex">
              <div className="w-14 shrink-0" />
              <div className="relative flex-1">
                <div className="flex justify-between text-[10px] muted">{[0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22].map((h) => <span key={h} className="w-0 whitespace-nowrap">{String(h).padStart(2, '0')}:00</span>)}</div>
              </div>
            </div>
            <div className="mt-1.5 space-y-[3px]">
              {recDays.map((d) => {
                const k = dayKey(d);
                const ss = sessions.filter((s) => dayKey(s.start) === k);
                return (
                  <div key={k} className="flex items-center">
                    <div className="w-14 shrink-0 text-[10.5px] tabular-nums muted">{format(d, 'd MMM')}</div>
                    <div className="relative h-[14px] flex-1 rounded-sm bg-black/[0.025] dark:bg-white/[0.04]">
                      {[...Array(23)].map((_, i) => <div key={i} className="absolute top-0 h-full w-px bg-black/[0.04] dark:bg-white/[0.05]" style={{ left: `${((i + 1) / 24) * 100}%` }} />)}
                      {ss.map((s) => {
                        const st = new Date(s.start);
                        const left = ((st.getHours() + st.getMinutes() / 60) / 24) * 100;
                        const w = Math.max(0.5, ((s.end - s.start) / 3600000 / 24) * 100);
                        return <div key={s.id} title={`${proj(s.projectId)?.name || 'Free focus'} · ${format(st, 'HH:mm')} · ${fmtDuration(s.focusMin)}`} className="absolute top-[1px] h-[12px] rounded-[2px]" style={{ left: `${left}%`, width: `${w}%`, background: proj(s.projectId)?.color || '#A0A4AB' }} />;
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card title="Focus Time" className="col-span-2" right={<div className="seg">{(['week', 'month', 'year'] as const).map((r) => <button key={r} data-on={range === r} onClick={() => setRange(r)}>{r === 'week' ? 'Daily' : r === 'month' ? '30 days' : 'Monthly'}</button>)}</div>}>
            <div className="mb-2 text-[11.5px] muted">Total: {fmtDuration(chart.rows.reduce((a: number, r: any) => a + Object.entries(r).filter(([k]) => k !== 'label').reduce((x, [, v]) => x + (v as number), 0), 0) * 60)}</div>
            <div className="h-[230px]">
              <ResponsiveContainer>
                <BarChart data={chart.rows} margin={{ left: -22, right: 4, top: 4 }}>
                  <CartesianGrid vertical={false} stroke="rgba(127,127,127,.15)" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval={range === 'month' ? 3 : 0} />
                  <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} unit="h" />
                  <Tooltip {...tooltipStyle} formatter={(v: any, n: any) => [fmtDuration(Number(v) * 60), proj(n)?.name || 'No project']} />
                  {chart.keys.map((k, i) => <Bar key={k} dataKey={k} stackId="a" fill={proj(k)?.color || '#A0A4AB'} radius={i === chart.keys.length - 1 ? [3, 3, 0, 0] : 0} maxBarSize={28} />)}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-5 gap-4">
          <Card title="Project Time Distribution" className="col-span-3" right={<div className="seg">{(['day', 'week', 'month', 'all'] as const).map((r) => <button key={r} data-on={distRange === r} onClick={() => setDistRange(r)}>{r === 'day' ? 'Daily' : r === 'week' ? 'Weekly' : r === 'month' ? 'Monthly' : 'All'}</button>)}</div>}>
            {dist.total === 0 ? <div className="py-16 text-center text-[12.5px] muted">No focus time in this period yet.</div> : (
              <div className="flex items-center gap-6">
                <div className="relative h-[210px] w-[210px] shrink-0">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={dist.rows} dataKey="value" innerRadius={62} outerRadius={95} paddingAngle={2} stroke="none">
                        {dist.rows.map((r) => <Cell key={r.id} fill={r.color} />)}
                      </Pie>
                      <Tooltip {...tooltipStyle} formatter={(v: any, n: any) => [fmtDuration(Number(v)), n]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <div className="text-[20px] font-semibold"><HM min={dist.total} /></div>
                    <div className="text-[10.5px] muted">focused</div>
                  </div>
                </div>
                <div className="flex-1 space-y-2">
                  {dist.rows.map((r) => (
                    <div key={r.id}>
                      <div className="mb-1 flex items-center justify-between text-[12px]"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />{r.name}</span><span className="tabular-nums muted">{fmtDuration(r.value)} · {Math.round(r.pct * 100)}%</span></div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/10"><div className="h-full rounded-full" style={{ width: `${r.pct * 100}%`, background: r.color }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
          <Card title="Focus Time Goal" className="col-span-2" right={<span className="chip bg-accent/10 text-accent">Goal: {fmtDuration(settings.dailyGoalMin)}</span>}>
            <div className="mb-2 flex items-center justify-between">
              <button className="icon-btn h-7 w-7" onClick={() => setCalMonth(addMonths(calMonth, -1))}><ChevronLeft size={14} /></button>
              <div className="text-[12.5px] font-medium">{format(calMonth, 'MMMM yyyy')}</div>
              <button className="icon-btn h-7 w-7" onClick={() => setCalMonth(addMonths(calMonth, 1))}><ChevronRight size={14} /></button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] muted">
              {Array.from({ length: 7 }, (_, i) => format(addDays(weekStart(new Date(), settings.weekStartsOn), i), 'EEEEEE')).map((d) => <div key={d}>{d}</div>)}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {Array.from({ length: lead }).map((_, i) => <div key={'l' + i} />)}
              {calDays.map((d) => {
                const m = byDay[dayKey(d)] || 0;
                const pct = Math.min(1, m / settings.dailyGoalMin);
                const r = 13, c = 2 * Math.PI * r;
                const isToday = dayKey(d) === today;
                return (
                  <div key={dayKey(d)} className="flex items-center justify-center" title={`${format(d, 'd MMM')}: ${fmtDuration(m)}`}>
                    <div className="relative flex h-8 w-8 items-center justify-center">
                      <svg width="32" height="32" className="absolute -rotate-90"><circle cx="16" cy="16" r={r} stroke="rgba(127,127,127,.12)" strokeWidth="2.5" fill="none" />{pct > 0 && <circle cx="16" cy="16" r={r} stroke="rgb(var(--accent))" strokeWidth="2.5" fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round" />}</svg>
                      <span className={cx('text-[11px] tabular-nums', isToday && 'font-bold text-accent', restDays[dayKey(d)] && 'italic')}>{format(d, 'd')}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-2 text-[11.5px] muted">Goal reached on {goalDays} day{goalDays === 1 ? '' : 's'} this month · Current streak {streak} · Best {best}</div>
          </Card>
        </div>

        <Card title="Study Heatmap: last 12 months" right={<div className="flex items-center gap-1 text-[10.5px] muted">Less {[0, 20, 60, 120, 200].map((m) => <span key={m} className="h-2.5 w-2.5 rounded-[2px]" style={{ background: heatColor(m) }} />)} More</div>}>
          <div className="overflow-x-auto">
            <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
              {heatDays.map((d) => { const m = byDay[dayKey(d)] || 0; return <div key={dayKey(d)} title={`${format(d, 'EEE d MMM yyyy')}: ${fmtDuration(m)}`} className="h-[11px] w-[11px] rounded-[2px]" style={{ background: heatColor(m) }} />; })}
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-3 gap-4">
          <Card title="Estimated vs Actual (minutes)">
            {estActual.length === 0 ? <div className="py-16 text-center text-[12.5px] muted">Focus on tasks to compare estimates.</div> : (
              <div className="h-[220px]"><ResponsiveContainer>
                <BarChart data={estActual} layout="vertical" margin={{ left: 10, right: 8 }}>
                  <XAxis type="number" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} /><Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Estimated" fill="#C9CCD1" radius={[0, 3, 3, 0]} barSize={7} />
                  <Bar dataKey="Actual" fill="rgb(var(--accent))" radius={[0, 3, 3, 0]} barSize={7} />
                </BarChart>
              </ResponsiveContainer></div>
            )}
          </Card>
          <Card title="Focus Quality Trend (1–4)">
            <div className="h-[220px]"><ResponsiveContainer>
              <LineChart data={quality} margin={{ left: -28, right: 8, top: 6 }}>
                <CartesianGrid vertical={false} stroke="rgba(127,127,127,.15)" />
                <XAxis dataKey="label" tick={{ fontSize: 9.5 }} axisLine={false} tickLine={false} interval={2} />
                <YAxis domain={[0, 4]} ticks={[1, 2, 3, 4]} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} />
                <Line type="monotone" dataKey="Quality" stroke="#22A06B" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
              </LineChart>
            </ResponsiveContainer></div>
          </Card>
          <Card title="Time of Day">
            <div className="h-[220px]"><ResponsiveContainer>
              <BarChart data={hours} margin={{ left: -26, right: 4, top: 6 }}>
                <XAxis dataKey="label" tick={{ fontSize: 9.5 }} axisLine={false} tickLine={false} interval={3} />
                <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} formatter={(v: any) => [fmtDuration(Number(v)), 'Focus']} labelFormatter={(l) => `${l}:00`} />
                <Bar dataKey="min" fill="#2F8FE0" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer></div>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Card title="Insights" right={<Lightbulb size={15} className="text-[#E8A23A]" />}>
            <ul className="space-y-2">
              {insights.map((s, i) => <li key={i} className="flex gap-2 text-[12.5px]"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E8A23A]" />{s}</li>)}
            </ul>
          </Card>
          <Card title="Weekly Review" right={<span className="text-[11px] muted">since {format(ws, 'EEE d MMM')}</span>}>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-black/[0.03] p-2 dark:bg-white/5"><div className="text-[17px] font-semibold"><HM min={weekMin} /></div><div className="text-[10.5px] muted">focused ({weekMin >= review.last ? '+' : ''}{review.last ? Math.round(((weekMin - review.last) / review.last) * 100) + '%' : 'new'} vs last week)</div></div>
              <div className="rounded-lg bg-black/[0.03] p-2 dark:bg-white/5"><div className="text-[17px] font-semibold">{doneWeek}</div><div className="text-[10.5px] muted">tasks completed</div></div>
              <div className="rounded-lg bg-black/[0.03] p-2 dark:bg-white/5"><div className="text-[17px] font-semibold">{review.missed}</div><div className="text-[10.5px] muted">missed deadlines</div></div>
            </div>
            <div className="mt-3 space-y-1.5 text-[12.5px]">
              <div><span className="muted">Most studied: </span>{review.top ? `${proj(review.top[0])?.name || 'No project'} (${fmtDuration(review.top[1])})` : '–'}</div>
              <div><span className="muted">Common distraction: </span>{review.topD ? review.topD[0] : 'none logged'}</div>
              <div><span className="muted">Weekly goal progress: </span>{Math.round((weekMin / review.goalWeek) * 100)}% of {fmtDuration(review.goalWeek)}</div>
              <div className="mt-2 rounded-lg bg-brand/10 px-3 py-2 text-brand"><b>Next week:</b> {review.suggestion}</div>
            </div>
          </Card>
        </div>

        <Card title="Badges & achievements" right={<span className="text-[11px] muted">{badges.filter((b) => b.earned).length}/{badges.length} earned</span>}>
          <div className="grid grid-cols-8 gap-2">
            {badges.map((b) => {
              const Icon = BADGE_ICONS[b.icon] || Award;
              return (
                <div key={b.id} title={b.desc} className={cx('flex flex-col items-center rounded-xl p-2.5 text-center', b.earned ? 'bg-amber-50 dark:bg-amber-500/10' : 'bg-black/[0.025] dark:bg-white/[0.03]')}>
                  <div className={cx('flex h-10 w-10 items-center justify-center rounded-full', b.earned ? 'bg-gradient-to-br from-amber-300 to-orange-400 text-white shadow' : 'bg-black/[0.06] text-black/30 dark:bg-white/10 dark:text-white/30')}><Icon size={18} /></div>
                  <div className={cx('mt-1.5 text-[11px] font-medium leading-tight', !b.earned && 'muted')}>{b.name}</div>
                  {!b.earned && <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10"><div className="h-full bg-amber-400" style={{ width: `${(b.progress || 0) * 100}%` }} /></div>}
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
