import { useMemo, useState } from 'react';
import { ArrowUpDown, Calendar, ChevronDown, ChevronRight, Flag, Play, ListChecks, Repeat, Bell, Inbox, Clock3, PenLine } from 'lucide-react';
import { useApp } from '../store/app';
import { useUI } from '../store/ui';
import { useTimer } from '../store/timer';
import { beginFocus } from '../lib/actions';
import { defaultDueFor, doneMinFor, filterTitle, matchFilter, remainingEstimate, smartSort } from '../lib/filters';
import { cx, dueInfo, fmtDuration, parseTags, PRIORITY_META, shortDate, todayKey } from '../lib/utils';
import type { Priority, Task } from '../lib/types';
import { canonicalTagName, getTagColor, tagChipStyle } from '../lib/tags';
import { BigStat, HM, PomoDots, Tomato, Empty } from './ui';

export function PriorityCheck({ task, onToggle }: { task: Task; onToggle: () => void }) {
  const color = PRIORITY_META[task.priority].color;
  const done = task.status === 'done';
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
      className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.8px] transition hover:scale-110"
      style={{ borderColor: color, background: done ? color : task.priority !== 'none' ? color + '14' : 'transparent' }}
      title={done ? 'Mark as not done' : 'Complete task'}
    >
      {done && <svg width="10" height="10" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="white" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </button>
  );
}

export function TaskRow({ task, compact = false }: { task: Task; compact?: boolean }) {
  const { toggleTask, sessions, settings } = useApp();
  const { selectedTaskId, selectTask } = useUI();
  const timerTask = useTimer((s) => (s.status !== 'idle' && s.phase === 'focus' ? s.taskId : null));
  const doneMin = doneMinFor(task.id, sessions);
  const donePomos = Math.floor(doneMin / settings.focusMin + 0.001);
  const due = dueInfo(task.dueDate);
  const subDone = task.subtasks.filter((s) => s.done).length;
  const active = timerTask === task.id;
  const isDone = task.status === 'done';
  return (
    <div
      onClick={() => selectTask(task.id)}
      className={cx(
        'group flex cursor-pointer items-center gap-3 rounded-xl border bg-white px-3.5 py-2.5 transition dark:bg-[#1d1f22]',
        selectedTaskId === task.id ? 'border-accent/40 ring-2 ring-accent/10' : 'border-black/[0.05] hover:border-black/10 dark:border-white/[0.05] dark:hover:border-white/15',
      )}
    >
      <PriorityCheck task={task} onToggle={() => toggleTask(task.id)} />
      {!isDone && (
        <button
          onClick={(e) => { e.stopPropagation(); beginFocus(task.id); }}
          className={cx('flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full transition', active ? 'bg-accent text-white animate-breathe' : 'bg-accent/10 text-accent hover:bg-accent hover:text-white')}
          title="Start focusing on this task"
        >
          <Play size={9} fill="currentColor" className="ml-[1px]" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <div className={cx('truncate text-[13.5px]', isDone && 'text-black/40 line-through dark:text-white/35')}>
          {task.title}
          {task.tags.map((t) => (<span key={t} className={cx('ml-1.5 inline-flex rounded px-1 text-[11px] font-medium', getTagColor(t, settings.tagColors) ? 'border border-transparent' : 'text-[#8E5BE8]')} style={tagChipStyle(t, settings.tagColors)}>#{t}</span>))}
        </div>
        {!compact && (task.estPomos > 0 || task.subtasks.length > 0 || task.note) && (
          <div className="mt-1 flex items-center gap-2.5 text-[11px] text-black/40 dark:text-white/35">
            <PomoDots est={task.estPomos} done={donePomos} size={10} />
            {doneMin > 0 && <span className="tabular-nums">{fmtDuration(doneMin)}</span>}
            {task.subtasks.length > 0 && <span className="inline-flex items-center gap-0.5"><ListChecks size={11} /> {subDone}/{task.subtasks.length}</span>}
            {task.repeat !== 'none' && <Repeat size={11} />}
            {task.reminder && !task.reminded && <Bell size={11} />}
            {task.note && <PenLine size={11} />}
          </div>
        )}
      </div>
      {due && !isDone && (
        <span className={cx('shrink-0 text-[11.5px] tabular-nums',
          due.tone === 'overdue' ? 'font-medium text-[#E5534B]' : due.tone === 'today' ? 'text-[#E5534B]' : due.tone === 'soon' ? 'text-[#E8A23A]' : 'text-black/40 dark:text-white/40')}>
          {due.tone === 'later' || due.tone === 'today' ? (due.tone === 'today' ? 'Today' : shortDate(task.dueDate!)) : due.text}
        </span>
      )}
      {isDone && task.completedAt && <span className="shrink-0 text-[11px] text-black/35">{new Date(task.completedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>}
    </div>
  );
}

function AddTask({ filter }: { filter: string }) {
  const { addTask, projects } = useApp();
  const [title, setTitle] = useState('');
  const [est, setEst] = useState(1);
  const [priority, setPriority] = useState<Priority>(filter === 'high' ? 'red' : 'none');
  const [due, setDue] = useState<string | null>(defaultDueFor(filter));
  const [projectId, setProjectId] = useState<string>(filter.startsWith('project:') ? filter.slice(8) : 'inbox');
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(0);
  const label = filterTitle(filter, projects);

  const submit = () => {
    if (!title.trim()) return;
    const parsed = parseTags(title);
    const tags = filter.startsWith('tag:') ? Array.from(new Set([...parsed.tags, filter.slice(4)])) : parsed.tags;
    addTask({ title: parsed.title || title.trim(), tags, estPomos: est, priority, dueDate: due, projectId });
    setTitle('');
    setEst(1);
  };

  return (
    <div className="card px-3.5 py-2.5">
      <div className="flex items-center gap-2.5">
        <span className="text-[18px] font-light leading-none text-accent">+</span>
        <input
          id="add-task-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') (e.target as HTMLInputElement).blur(); }}
          placeholder={`Add a task to "${label}", press [Enter] to save. Use #tags`}
          className="min-w-0 flex-1 bg-transparent py-1 text-[13.5px] outline-none placeholder:text-black/35 dark:placeholder:text-white/30"
        />
        <div className="flex items-center gap-[3px]" onMouseLeave={() => setHover(0)} title="Estimated Pomodoros">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onMouseEnter={() => setHover(n)} onClick={() => setEst(n === est ? 0 : n)} className="p-[1px]">
              <Tomato size={15} filled={n <= (hover || est)} />
            </button>
          ))}
          <input type="number" min={0} max={30} value={est} onChange={(e) => setEst(Math.max(0, Math.min(30, Number(e.target.value))))}
            className="ml-1 w-9 rounded bg-black/[0.04] px-1 text-center text-[11px] outline-none dark:bg-white/10" />
        </div>
      </div>
      {open && (
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-black/[0.05] pt-2 dark:border-white/[0.06] animate-fade">
          <label className="btn-soft h-7 cursor-pointer gap-1 px-2 text-[12px]">
            <Calendar size={13} />
            <input type="date" value={due || ''} onChange={(e) => setDue(e.target.value || null)} className="bg-transparent text-[12px] outline-none" />
          </label>
          <div className="seg">
            {(['red', 'yellow', 'green', 'none'] as Priority[]).map((p) => (
              <button key={p} data-on={priority === p} onClick={() => setPriority(p)} title={PRIORITY_META[p].label}>
                <Flag size={13} style={{ color: PRIORITY_META[p].color }} fill={priority === p ? PRIORITY_META[p].color : 'none'} />
              </button>
            ))}
          </div>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="btn-soft h-7 px-2 text-[12px] outline-none">
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <span className="ml-auto text-[11px] muted">{est > 0 ? `${est} Pomodoro${est > 1 ? 's' : ''}` : 'No estimate'}</span>
          <button className="btn-primary h-7" onClick={submit} disabled={!title.trim()}>Add task</button>
        </div>
      )}
    </div>
  );
}

export default function TaskList({ filter }: { filter: string }) {
  const { tasks, sessions, settings, projects } = useApp();
  const { search, setManualEntryOpen } = useUI();
  const [showDone, setShowDone] = useState(false);
  const [sortMode, setSortMode] = useState<'smart' | 'due' | 'created'>('smart');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const q = search.trim().toLowerCase();
  const visible = useMemo(() => {
    let ts = tasks.filter((t) => matchFilter(t, filter, settings.weekStartsOn));
    if (q) ts = tasks.filter((t) => (t.title + ' ' + t.tags.join(' ') + ' ' + t.note).toLowerCase().includes(q));
    const sorter = sortMode === 'smart' ? smartSort : sortMode === 'due' ? (a: Task, b: Task) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999') : (a: Task, b: Task) => b.createdAt - a.createdAt;
    return [...ts].sort(sorter);
  }, [tasks, filter, q, sortMode, settings.weekStartsOn]);

  const todo = visible.filter((t) => t.status !== 'done');
  const today = todayKey();
  const doneHere = useMemo(() => {
    if (filter === 'completed') return [];
    return tasks.filter((t) => t.status === 'done' && (filter === 'today' ? t.completedAt && new Date(t.completedAt).toDateString() === new Date().toDateString() : matchFilter({ ...t, status: 'todo' }, filter, settings.weekStartsOn)))
      .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
  }, [tasks, filter, settings.weekStartsOn]);

  const ids = new Set(visible.map((t) => t.id).concat(doneHere.map((t) => t.id)));
  const elapsedToday = sessions.filter((s) => new Date(s.start).toDateString() === new Date().toDateString() && (filter === 'today' || filter === 'all' ? true : s.taskId && ids.has(s.taskId))).reduce((a, s) => a + s.focusMin, 0);
  const est = remainingEstimate(todo, sessions, settings.focusMin);

  const groups = useMemo(() => {
    if (filter.startsWith('project:') || filter === 'completed' || q) return [{ key: 'all', name: '', color: '', items: visible }];
    const m = new Map<string, Task[]>();
    for (const t of todo) {
      if (!m.has(t.projectId)) m.set(t.projectId, []);
      m.get(t.projectId)!.push(t);
    }
    return projects.filter((p) => m.has(p.id)).map((p) => ({ key: p.id, name: p.name, color: p.color, items: m.get(p.id)! }))
      .concat([...m.keys()].filter((k) => !projects.some((p) => p.id === k)).map((k) => ({ key: k, name: 'Other', color: '#999', items: m.get(k)! })));
  }, [visible, todo, filter, projects, q]);

  const title = q ? `Search: "${search}"` : filterTitle(filter, projects);

  return (
    <div className="flex h-full flex-col">
      <header className="drag flex h-14 shrink-0 items-center justify-between px-6">
        <h1 className="text-[19px] font-semibold">{title}</h1>
        <div className="no-drag flex items-center gap-1">
          <button className="btn-ghost h-8 text-[12px]" onClick={() => setManualEntryOpen(true)} title="Log offline study time"><Clock3 size={14} /> Log time</button>
          <button className="btn-ghost h-8 text-[12px]" onClick={() => setSortMode(sortMode === 'smart' ? 'due' : sortMode === 'due' ? 'created' : 'smart')} title="Change sort">
            <ArrowUpDown size={14} /> {sortMode === 'smart' ? 'Smart' : sortMode === 'due' ? 'Due date' : 'Newest'}
          </button>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto px-6 pb-24">
        <div className="card mb-3 grid grid-cols-4 divide-x divide-black/[0.05] py-3 dark:divide-white/[0.06]">
          <BigStat value={<HM min={est} />} label="Estimated Time" />
          <BigStat value={todo.length} label="Tasks to be Completed" />
          <BigStat value={<HM min={elapsedToday} />} label="Elapsed Time" />
          <BigStat value={filter === 'completed' ? visible.length : doneHere.length} label="Completed Tasks" />
        </div>
        {filter !== 'completed' && <AddTask key={filter} filter={filter} />}

        <div className="mt-4 space-y-4">
          {visible.length === 0 && doneHere.length === 0 && (
            <Empty icon={Inbox} title={q ? 'No matching tasks' : 'Nothing here yet'} sub={q ? 'Try another search term.' : 'Add a task above. Set a Pomodoro estimate, a priority and a due date, then press play to focus.'} />
          )}
          {groups.map((g) => g.items.length > 0 && (
            <section key={g.key}>
              {g.name && (
                <button className="mb-1.5 flex items-center gap-1.5 px-1 text-[12px] font-semibold text-black/60 dark:text-white/55" onClick={() => setCollapsed({ ...collapsed, [g.key]: !collapsed[g.key] })}>
                  {collapsed[g.key] ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                  <span className="h-2 w-2 rounded-full" style={{ background: g.color }} />
                  {g.name}
                  <span className="font-normal text-black/35 dark:text-white/35">· {fmtDuration(remainingEstimate(g.items, sessions, settings.focusMin))}</span>
                </button>
              )}
              {!collapsed[g.key] && <div className="space-y-1.5">{g.items.map((t) => <TaskRow key={t.id} task={t} />)}</div>}
            </section>
          ))}
          {doneHere.length > 0 && (
            <div className="pt-2 text-center">
              <button className="btn-ghost text-[12px]" onClick={() => setShowDone(!showDone)}>
                {showDone ? 'Hide' : 'Show'} completed tasks ({doneHere.length}) {showDone ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              </button>
              {showDone && <div className="mt-2 space-y-1.5 text-left">{doneHere.map((t) => <TaskRow key={t.id} task={t} compact />)}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
