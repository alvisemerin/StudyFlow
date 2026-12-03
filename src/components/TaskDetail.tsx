import { useEffect, useMemo, useRef, useState } from 'react';
import { Flag, Timer, CalendarDays, FolderOpen, Bell, Repeat, Plus, Trash2, X, Link2, MapPin, Play, Tag, Clock } from 'lucide-react';
import { useApp, taskStats } from '../store/app';
import { useUI } from '../store/ui';
import { beginFocus } from '../lib/actions';
import { cx, fmtDuration, PRIORITY_META, dueInfo } from '../lib/utils';
import type { Priority, Repeat as RepeatT } from '../lib/types';
import { canonicalTagName, getTagColor, tagChipStyle } from '../lib/tags';
import { PriorityCheck } from './TaskList';
import { Tomato } from './ui';

function Row({ icon: Icon, label, children }: any) {
  return (
    <div className="flex min-h-[38px] items-center gap-3 border-b border-black/[0.04] py-1.5 dark:border-white/[0.05]">
      <Icon size={15} className="shrink-0 text-black/40 dark:text-white/40" />
      <span className="w-[86px] shrink-0 text-[12.5px] text-black/60 dark:text-white/55">{label}</span>
      <div className="flex min-w-0 flex-1 justify-end text-[12.5px]">{children}</div>
    </div>
  );
}

const inputCls = 'rounded-md bg-transparent px-1.5 py-1 text-right text-[12.5px] outline-none hover:bg-black/[0.04] focus:bg-black/[0.04] dark:hover:bg-white/5 dark:focus:bg-white/5';

export default function TaskDetail({ id }: { id: string }) {
  const app = useApp();
  const { selectTask } = useUI();
  const task = app.tasks.find((t) => t.id === id)!;
  const [title, setTitle] = useState(task.title);
  const [sub, setSub] = useState('');
  const [tag, setTag] = useState('');
  const [tagOpen, setTagOpen] = useState(false);
  const [activeTag, setActiveTag] = useState(-1);
  const [link, setLink] = useState('');
  const tagPickerRef = useRef<HTMLDivElement>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => setTitle(task.title), [task.id]);
  const tagSuggestions = useMemo(() => {
    const currentTags = new Set(task.tags.map(canonicalTagName));
    const uniqueTags = new Map<string, string>();
    app.tasks.forEach((candidate) => candidate.tags.forEach((candidateTag) => {
      const normalized = canonicalTagName(candidateTag);
      if (normalized && !uniqueTags.has(normalized)) uniqueTags.set(normalized, candidateTag.trim().replace(/^#/, ''));
    }));
    const query = canonicalTagName(tag);
    return [...uniqueTags]
      .filter(([normalized]) => !currentTags.has(normalized) && normalized.includes(query))
      .map(([, display]) => display)
      .sort((a, b) => a.localeCompare(b));
  }, [app.tasks, task.tags, tag]);
  useEffect(() => {
    if (!tagOpen) return;
    const handleOutsideMouseDown = (event: MouseEvent) => {
      if (!tagPickerRef.current?.contains(event.target as Node)) {
        setTagOpen(false);
        setActiveTag(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideMouseDown);
    return () => document.removeEventListener('mousedown', handleOutsideMouseDown);
  }, [tagOpen]);
  useEffect(() => {
    setActiveTag((current) => tagSuggestions.length ? Math.min(Math.max(current, 0), tagSuggestions.length - 1) : -1);
  }, [tagSuggestions.length]);
  const st = taskStats(task, app.sessions, app.settings.focusMin);
  const up = (p: any) => app.updateTask(task.id, p);
  const addTag = (value: string) => {
    const normalized = canonicalTagName(value);
    if (!normalized) return;
    const alreadyAdded = task.tags.some((existingTag) => canonicalTagName(existingTag) === normalized);
    if (!alreadyAdded) up({ tags: [...task.tags, normalized] });
    setTag('');
    setTagOpen(true);
    setActiveTag(0);
  };
  const due = dueInfo(task.dueDate);
  const pct = st.plannedMin ? Math.min(1, st.actualMin / st.plannedMin) : 0;

  return (
    <aside className="flex w-[340px] shrink-0 flex-col border-l border-black/[0.06] bg-white dark:border-white/[0.06] dark:bg-[#1a1b1e] animate-fade">
      <div className="flex items-start gap-2.5 px-4 pt-4">
        <div className="pt-[7px]"><PriorityCheck task={task} onToggle={() => app.toggleTask(task.id)} /></div>
        <textarea
          value={title}
          rows={1}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => title.trim() && up({ title: title.trim() })}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }}
          className="min-w-0 flex-1 resize-none bg-transparent py-1 text-[15px] font-semibold leading-snug outline-none"
          style={{ fieldSizing: 'content' } as any}
        />
        <button className="icon-btn" onClick={() => selectTask(null)}><X size={16} /></button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 px-4 pb-2 pl-[46px]">
        {task.tags.map((t) => (
          <span key={t} className={cx('chip border', getTagColor(t, app.settings.tagColors) ? 'border-transparent' : 'border-transparent bg-[#8E5BE8]/10 text-[#8E5BE8]')} style={tagChipStyle(t, app.settings.tagColors)}>#{t}
            <button onClick={() => up({ tags: task.tags.filter((x) => x !== t) })}><X size={10} /></button>
          </span>
        ))}
        <div ref={tagPickerRef} className="relative">
          <span className="chip border border-dashed border-black/15 text-black/45 dark:border-white/15 dark:text-white/40">
            <Tag size={10} />
            <input
              ref={tagInputRef}
              value={tag}
              onChange={(e) => { setTag(e.target.value); setTagOpen(true); setActiveTag(0); }}
              onFocus={() => { setTagOpen(true); setActiveTag(tagSuggestions.length ? 0 : -1); }}
              onClick={() => { setTagOpen(true); if (tagSuggestions.length) setActiveTag((current) => current < 0 ? 0 : current); }}
              onBlur={() => { setTagOpen(false); setActiveTag(-1); }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' && tagSuggestions.length) {
                  e.preventDefault();
                  setTagOpen(true);
                  setActiveTag((current) => current < 0 ? 0 : (current + 1) % tagSuggestions.length);
                } else if (e.key === 'ArrowUp' && tagSuggestions.length) {
                  e.preventDefault();
                  setTagOpen(true);
                  setActiveTag((current) => current < 0 ? tagSuggestions.length - 1 : (current - 1 + tagSuggestions.length) % tagSuggestions.length);
                } else if (e.key === 'Escape' && tagOpen) {
                  e.preventDefault();
                  e.stopPropagation();
                  setTagOpen(false);
                  setActiveTag(-1);
                } else if (e.key === 'Enter' && (tag.trim() || (tagOpen && activeTag >= 0 && tagSuggestions[activeTag]))) {
                  e.preventDefault();
                  addTag(tagOpen && activeTag >= 0 && tagSuggestions[activeTag] ? tagSuggestions[activeTag] : tag);
                }
              }}
              aria-label="Add a tag"
              aria-autocomplete="list"
              aria-controls="task-tag-suggestions"
              aria-expanded={tagOpen}
              aria-activedescendant={tagOpen && activeTag >= 0 && activeTag < tagSuggestions.length ? `task-tag-option-${activeTag}` : undefined}
              role="combobox"
              placeholder="Tags"
              className="w-14 bg-transparent outline-none"
            />
          </span>
          {tagOpen && (
            <div id="task-tag-suggestions" role="listbox" aria-label="Existing tags" className="absolute right-0 top-full z-50 mt-1 max-h-48 w-52 overflow-y-auto rounded-lg border border-black/10 bg-white p-1 shadow-lg dark:border-white/10 dark:bg-[#232528]">
              {tagSuggestions.length ? tagSuggestions.map((suggestion, index) => (
                <button
                  key={suggestion}
                  id={`task-tag-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={index === activeTag}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveTag(index)}
                  onClick={() => addTag(suggestion)}
                  className={cx('block w-full rounded-md px-2 py-1.5 text-left text-[12px] transition', index === activeTag ? 'bg-black/[0.06] text-black/85 dark:bg-white/10 dark:text-white/90' : 'text-black/65 hover:bg-black/[0.04] dark:text-white/65 dark:hover:bg-white/[0.06]')}
                >#{suggestion}</button>
              )) : (
                <div className="px-2 py-1.5 text-[11.5px] muted">No matching existing tags</div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {task.status !== 'done' && (
          <button className="btn-primary mb-3 w-full" onClick={() => beginFocus(task.id)}><Play size={13} fill="currentColor" /> Start focus on this task</button>
        )}

        <div className="mb-3 rounded-xl bg-black/[0.025] p-3 dark:bg-white/[0.04]">
          <div className="mb-2 flex items-center justify-between text-[12px]">
            <span className="font-semibold">Focus progress</span>
            <span className="muted tabular-nums">{fmtDuration(st.actualMin)} / {fmtDuration(st.plannedMin)}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/10">
            <div className="h-full rounded-full transition-all" style={{ width: `${pct * 100}%`, background: st.extraMin > 0 ? '#E8A23A' : 'rgb(var(--accent))' }} />
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
            <div><div className="text-[15px] font-semibold tabular-nums">{st.completedPomos}<span className="text-[11px] font-normal muted">/{task.estPomos}</span></div><div className="text-[10.5px] muted">Pomodoros</div></div>
            <div><div className="text-[15px] font-semibold tabular-nums">{st.sessions.length ? fmtDuration(st.avg) : '–'}</div><div className="text-[10.5px] muted">Avg session</div></div>
            <div><div className={cx('text-[15px] font-semibold tabular-nums', st.extraMin > 0 && 'text-[#E8A23A]')}>{st.extraMin > 0 ? '+' + fmtDuration(st.extraMin) : '0m'}</div><div className="text-[10.5px] muted">Extra time</div></div>
          </div>
          {st.extraMin > 0 && (
            <div className="mt-2 rounded-lg bg-[#E8A23A]/10 px-2.5 py-1.5 text-[11.5px] text-[#b07415]">
              Planned {fmtDuration(st.plannedMin)}, focused {fmtDuration(st.actualMin)}: underestimated by {fmtDuration(st.extraMin)}.
            </div>
          )}
          {st.last && <div className="mt-2 text-[11px] muted">Last studied {new Date(st.last).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}{st.distractions ? ` · ${st.distractions} distraction${st.distractions > 1 ? 's' : ''} logged` : ''}</div>}
        </div>

        <Row icon={Timer} label="Pomodoros">
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.max(5, task.estPomos) }).slice(0, 10).map((_, i) => (
              <button key={i} onClick={() => up({ estPomos: i + 1 === task.estPomos ? i : i + 1 })}><Tomato size={14} filled={i < task.estPomos} /></button>
            ))}
            <span className="ml-1 text-[11px] muted">= {fmtDuration(task.estPomos * app.settings.focusMin)}</span>
          </div>
        </Row>
        <Row icon={Flag} label="Priority">
          <div className="seg">
            {(['red', 'yellow', 'green', 'none'] as Priority[]).map((p) => (
              <button key={p} data-on={task.priority === p} onClick={() => up({ priority: p })} title={PRIORITY_META[p].label}>
                <Flag size={12} style={{ color: PRIORITY_META[p].color }} fill={task.priority === p ? PRIORITY_META[p].color : 'none'} />
              </button>
            ))}
          </div>
        </Row>
        <Row icon={CalendarDays} label="Due date">
          <div className="flex flex-col items-end">
            <input type="date" value={task.dueDate || ''} onChange={(e) => up({ dueDate: e.target.value || null })} className={cx(inputCls, due?.tone === 'overdue' || due?.tone === 'today' ? 'text-[#E5534B]' : '')} />
            {due && <span className={cx('pr-1.5 text-[10.5px]', due.tone === 'overdue' ? 'text-[#E5534B]' : 'muted')}>{due.text}</span>}
          </div>
        </Row>
        <Row icon={FolderOpen} label="Project">
          <select value={task.projectId} onChange={(e) => up({ projectId: e.target.value })} className={inputCls}>
            {app.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Row>
        <Row icon={Bell} label="Reminder">
          <div className="flex items-center">
            <input type="datetime-local" value={task.reminder || ''} onChange={(e) => up({ reminder: e.target.value || null, reminded: false })} className={inputCls} />
            {task.reminder && <button className="text-black/30 hover:text-black/60" onClick={() => up({ reminder: null })}><X size={12} /></button>}
          </div>
        </Row>
        <Row icon={Repeat} label="Repeat">
          <select value={task.repeat} onChange={(e) => up({ repeat: e.target.value as RepeatT })} className={inputCls}>
            <option value="none">None</option><option value="daily">Daily</option><option value="weekdays">Weekdays</option>
            <option value="weekly">Weekly</option><option value="monthly">Monthly</option>
          </select>
        </Row>
        <Row icon={MapPin} label="Study mode">
          <select value={task.location || ''} onChange={(e) => up({ location: e.target.value || undefined })} className={inputCls}>
            <option value="">None</option><option>Home</option><option>Library</option><option>Online class</option><option>Group study</option><option>Cafe</option>
          </select>
        </Row>

        <div className="mt-4">
          <div className="label mb-1.5">Sub-tasks</div>
          {task.subtasks.map((s) => (
            <div key={s.id} className="group flex items-center gap-2.5 py-1">
              <button onClick={() => app.toggleSubtask(task.id, s.id)} className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-[1.6px] border-black/25 dark:border-white/30" style={s.done ? { background: 'rgb(var(--accent))', borderColor: 'rgb(var(--accent))' } : {}}>
                {s.done && <svg width="8" height="8" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="white" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>}
              </button>
              <input value={s.title} onChange={(e) => app.updateSubtask(task.id, s.id, { title: e.target.value })} className={cx('min-w-0 flex-1 bg-transparent text-[13px] outline-none', s.done && 'text-black/40 line-through dark:text-white/35')} />
              <button className="hidden text-black/30 hover:text-red-500 group-hover:block" onClick={() => app.deleteSubtask(task.id, s.id)}><Trash2 size={12} /></button>
            </div>
          ))}
          <div className="flex items-center gap-2.5 py-1 text-black/40 dark:text-white/40">
            <Plus size={15} />
            <input value={sub} onChange={(e) => setSub(e.target.value)} placeholder="Add a sub-task…" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
              onKeyDown={(e) => { if (e.key === 'Enter') { app.addSubtask(task.id, sub); setSub(''); } }} />
          </div>
        </div>

        <div className="mt-4">
          <div className="label mb-1.5">Notes</div>
          <textarea value={task.note} onChange={(e) => up({ note: e.target.value })} placeholder="Add a note…" rows={3} className="input resize-y" />
        </div>

        <div className="mt-4">
          <div className="label mb-1.5">Links &amp; resources</div>
          {task.links.map((l, i) => (
            <div key={i} className="group flex items-center gap-2 py-0.5 text-[12.5px]">
              <Link2 size={12} className="text-black/35" />
              <a href={l} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-[#2F8FE0] hover:underline">{l}</a>
              <button className="hidden text-black/30 hover:text-red-500 group-hover:block" onClick={() => up({ links: task.links.filter((_, j) => j !== i) })}><X size={12} /></button>
            </div>
          ))}
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste a link (PDF, slides, YouTube…) and press Enter" className="input mt-1 h-8 py-1 text-[12px]"
            onKeyDown={(e) => { if (e.key === 'Enter' && link.trim()) { up({ links: [...task.links, /^https?:/.test(link) ? link.trim() : 'https://' + link.trim()] }); setLink(''); } }} />
        </div>

        {st.sessions.length > 0 && (
          <div className="mt-4">
            <div className="label mb-1.5">Focus history</div>
            <div className="space-y-1">
              {[...st.sessions].reverse().slice(0, 12).map((s) => (
                <div key={s.id} className="flex items-center gap-2 rounded-lg bg-black/[0.025] px-2.5 py-1.5 text-[11.5px] dark:bg-white/[0.04]">
                  <Clock size={11} className="muted" />
                  <span className="tabular-nums">{new Date(s.start).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} {new Date(s.start).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
                  <span className="min-w-0 flex-1 truncate muted">{s.intention || s.reflection?.note || ''}</span>
                  <span className={cx('font-medium tabular-nums', s.status === 'abandoned' && 'text-black/40')}>{fmtDuration(s.focusMin)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between border-t border-black/[0.06] px-4 py-2.5 text-[11px] muted dark:border-white/[0.06]">
        <span>Created on {new Date(task.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
        <button className="icon-btn h-7 w-7 hover:text-red-500" title="Delete task" onClick={() => { app.deleteTask(task.id); selectTask(null); }}><Trash2 size={14} /></button>
      </div>
    </aside>
  );
}
