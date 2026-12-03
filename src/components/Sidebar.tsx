import { useMemo, useState } from 'react';
import {
  Sun, Sunrise, CalendarDays, Flag, CalendarClock, LayoutGrid, CheckCircle2, Plus, Home, BarChart3, Sprout,
  Layers, GraduationCap, Repeat2, Settings, Timer, Search, MoreHorizontal, Trash2, Pencil, Keyboard, Droplets,
} from 'lucide-react';
import { useApp } from '../store/app';
import { useUI, type View } from '../store/ui';
import { FILTERS, matchFilter, remainingEstimate } from '../lib/filters';
import { cx, fmtDuration, PROJECT_COLORS } from '../lib/utils';
import { levelInfo } from '../lib/gamification';
import { DEFAULT_TAG_COLOR, canonicalTagName, getTagColor } from '../lib/tags';
import { APP_VERSION } from '../lib/version';

const FILTER_ICONS: Record<string, any> = {
  today: Sun, tomorrow: Sunrise, week: CalendarDays, high: Flag, planned: CalendarClock, all: LayoutGrid, completed: CheckCircle2,
};

function NavItem({ icon: Icon, color, label, right, active, onClick, children }: any) {
  return (
    <div
      onClick={onClick}
      className={cx(
        'group flex h-8 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition',
        active ? 'bg-black/[0.06] font-medium text-black/90 dark:bg-white/10 dark:text-white' : 'text-black/70 hover:bg-black/[0.04] dark:text-white/70 dark:hover:bg-white/5',
      )}
    >
      {Icon ? <Icon size={16} style={{ color }} strokeWidth={2} /> : <span className="ml-1 mr-0.5 h-2.5 w-2.5 rounded-full" style={{ background: color }} />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {right && <span className="shrink-0 text-[11px] tabular-nums text-black/40 dark:text-white/35">{right}</span>}
      {children}
    </div>
  );
}

export default function Sidebar() {
  const { tasks, sessions, projects, settings, xp, garden, addProject, updateProject, deleteProject } = useApp();
  const { view, setView, setFocusOpen, setShortcutsOpen, search, setSearch } = useUI();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[5]);
  const [kind, setKind] = useState<'subject' | 'project'>('subject');
  const [menu, setMenu] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const lvl = levelInfo(xp);

  const stat = (filter: string) => {
    const ts = tasks.filter((t) => matchFilter(t, filter, settings.weekStartsOn));
    const min = remainingEstimate(ts, sessions, settings.focusMin);
    return filter === 'completed' ? `${ts.length}` : `${min ? fmtDuration(min, true) + '  ' : ''}${ts.length}`;
  };

  const allTags = useMemo(() => {
    const m: Record<string, number> = {};
    tasks.forEach((t) => t.status !== 'done' && t.tags.forEach((g) => {
      const tag = canonicalTagName(g);
      if (tag) m[tag] = (m[tag] || 0) + 1;
    }));
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [tasks]);

  const is = (v: View) => JSON.stringify(v) === JSON.stringify(view);
  const go = (v: View) => { setFocusOpen(false); setView(v); };

  return (
    <aside className="flex w-[232px] shrink-0 flex-col border-r border-black/[0.06] bg-[#fbfbfb] dark:border-white/[0.06] dark:bg-[#18191b]">
      <div className="flex items-center gap-2.5 px-4 pb-2 pt-4">
        <img src="./icon.png" className="h-8 w-8 rounded-[9px] shadow-sm" alt="" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-semibold leading-tight">{settings.name}</div>
          <div className="flex items-center gap-1.5 text-[11px] text-black/45 dark:text-white/40">
            <span>Lv {lvl.level} · {lvl.rank}</span>
          </div>
        </div>
        <button className="icon-btn" title="Keyboard shortcuts (?)" onClick={() => setShortcutsOpen(true)}><Keyboard size={15} /></button>
      </div>
      <div className="mx-4 mb-2 h-1 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${lvl.progress * 100}%` }} />
      </div>

      <div className="px-3 pb-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-black/35 dark:text-white/35" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); if (view.kind !== 'list') go({ kind: 'list', filter: 'all' }); }}
            placeholder="Search tasks"
            className="input h-8 py-1 pl-8 text-[12.5px]"
          />
        </div>
      </div>

      <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        <NavItem icon={Home} color="#3BA55C" label="Dashboard" active={is({ kind: 'home' })} onClick={() => go({ kind: 'home' })} />
        <NavItem icon={Timer} color="rgb(var(--accent))" label="Focus Mode" right="F" onClick={() => setFocusOpen(true)} />
        <div className="h-2" />
        {FILTERS.map((f) => (
          <NavItem key={f.id} icon={FILTER_ICONS[f.id]} color={f.color} label={f.name} right={stat(f.id)}
            active={is({ kind: 'list', filter: f.id })} onClick={() => go({ kind: 'list', filter: f.id })} />
        ))}

        <div className="label px-2.5 pb-1 pt-4">Study tools</div>
        <NavItem icon={BarChart3} color="#2F8FE0" label="Report" active={is({ kind: 'report' })} onClick={() => go({ kind: 'report' })} />
        <NavItem icon={Sprout} color="#22A06B" label="Garden" active={is({ kind: 'garden' })} onClick={() => go({ kind: 'garden' })} />
        <NavItem icon={Layers} color="#8E5BE8" label="Revision" active={is({ kind: 'revision' })} onClick={() => go({ kind: 'revision' })} />
        <NavItem icon={GraduationCap} color="#E5534B" label="Exams" active={is({ kind: 'exams' })} onClick={() => go({ kind: 'exams' })} />
        <NavItem icon={Repeat2} color="#F08C3A" label="Habits" active={is({ kind: 'habits' })} onClick={() => go({ kind: 'habits' })} />

        <div className="label px-2.5 pb-1 pt-4">Subjects &amp; projects</div>
        {projects.map((p) =>
          editing === p.id ? (
            <input key={p.id} autoFocus defaultValue={p.name} className="input h-8 py-1"
              onBlur={(e) => { if (e.target.value.trim()) updateProject(p.id, { name: e.target.value.trim() }); setEditing(null); }}
              onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditing(null); }} />
          ) : (
            <NavItem key={p.id} color={p.color} label={p.name} right={stat('project:' + p.id)}
              active={is({ kind: 'list', filter: 'project:' + p.id })} onClick={() => go({ kind: 'list', filter: 'project:' + p.id })}>
              {p.id !== 'inbox' && (
                <div className="relative">
                  <button className="hidden h-5 w-5 items-center justify-center rounded text-black/40 hover:bg-black/10 group-hover:flex dark:text-white/40"
                    onClick={(e) => { e.stopPropagation(); setMenu(menu === p.id ? null : p.id); }}>
                    <MoreHorizontal size={14} />
                  </button>
                  {menu === p.id && (
                    <div className="card absolute right-0 top-6 z-30 w-44 p-1.5 animate-pop" onClick={(e) => e.stopPropagation()} onMouseLeave={() => setMenu(null)}>
                      <button className="btn-ghost w-full justify-start" onClick={() => { setEditing(p.id); setMenu(null); }}><Pencil size={13} /> Rename</button>
                      <div className="flex flex-wrap gap-1 p-1.5">
                        {PROJECT_COLORS.map((c) => (
                          <button key={c} className={cx('h-4 w-4 rounded-full', p.color === c && 'ring-2 ring-offset-1 ring-black/30')} style={{ background: c }} onClick={() => updateProject(p.id, { color: c })} />
                        ))}
                      </div>
                      <button className="btn-ghost w-full justify-start text-red-500" onClick={() => { deleteProject(p.id); setMenu(null); go({ kind: 'list', filter: 'today' }); }}><Trash2 size={13} /> Delete</button>
                    </div>
                  )}
                </div>
              )}
            </NavItem>
          ),
        )}

        {allTags.length > 0 && <div className="label px-2.5 pb-1 pt-4">Tags</div>}
        {allTags.map(([tag, n]) => (
          <NavItem key={tag} color={getTagColor(tag, settings.tagColors) || DEFAULT_TAG_COLOR} label={tag} right={n} active={is({ kind: 'list', filter: 'tag:' + tag })} onClick={() => go({ kind: 'list', filter: 'tag:' + tag })} />
        ))}

        {adding ? (
          <div className="card mt-2 space-y-2 p-2.5 animate-pop">
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Biology" className="input h-8 py-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && name.trim()) { const p = addProject(name.trim(), color, kind); setName(''); setAdding(false); go({ kind: 'list', filter: 'project:' + p.id }); }
                if (e.key === 'Escape') setAdding(false);
              }} />
            <div className="seg w-full">
              <button data-on={kind === 'subject'} className="flex-1" onClick={() => setKind('subject')}>Subject</button>
              <button data-on={kind === 'project'} className="flex-1" onClick={() => setKind('project')}>Project</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PROJECT_COLORS.map((c) => (
                <button key={c} onClick={() => setColor(c)} className={cx('h-4 w-4 rounded-full', color === c && 'ring-2 ring-offset-1 ring-black/30')} style={{ background: c }} />
              ))}
            </div>
            <div className="flex gap-1.5">
              <button className="btn-primary flex-1" disabled={!name.trim()}
                onClick={() => { const p = addProject(name.trim(), color, kind); setName(''); setAdding(false); go({ kind: 'list', filter: 'project:' + p.id }); }}>Add</button>
              <button className="btn-soft" onClick={() => setAdding(false)}>Cancel</button>
            </div>
          </div>
        ) : null}
      </div>

      <button onClick={() => go({ kind: 'garden' })} className="mx-3 mb-2 flex shrink-0 items-center gap-2.5 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.06] px-3 py-2 text-left" title="Water drops are your focus credits. View earnings and spending in the Garden.">
        <Droplets size={18} className="text-emerald-600 dark:text-emerald-300" />
        <div className="flex-1"><div className="text-[10px] font-medium uppercase tracking-wider text-emerald-700/70 dark:text-emerald-200/60">Focus credits left</div><div className="text-[16px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-200">{garden.drops}<span className="ml-1 text-[10px] font-normal">drops</span></div></div>
        <span className="text-[10px] text-emerald-700/60 dark:text-emerald-200/50">Earn & spend →</span>
      </button>
      <div className="shrink-0 border-t border-black/[0.06] px-2 py-2 dark:border-white/[0.06]">
        <button className="btn-ghost w-full justify-start text-accent" onClick={() => setAdding(true)}><Plus size={15} /> Add Subject / Project</button>
        <button className={cx('btn-ghost mt-1 w-full justify-start', is({ kind: 'settings' }) && 'bg-black/5 dark:bg-white/10')} onClick={() => go({ kind: 'settings' })}><Settings size={16} /> Settings<span className="ml-auto text-[10px] text-black/40 dark:text-white/40">v{APP_VERSION}</span></button>
      </div>
    </aside>
  );
}
