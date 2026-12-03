import type { Session } from '../lib/types';
import { useApp } from '../store/app';
import { fmtDuration } from '../lib/utils';

/** Vertical timeline of today's focus sessions (like Focus To-Do's "Today's Focus Time Records"). */
export default function DayTimeline({ sessions, dark = false, hourPx = 46 }: { sessions: Session[]; dark?: boolean; hourPx?: number }) {
  const { projects, tasks } = useApp();
  const now = new Date();
  const hours = sessions.map((s) => new Date(s.start).getHours());
  const startH = Math.max(0, Math.min(now.getHours() - 2, ...(hours.length ? hours : [now.getHours()])) - 0);
  const endH = Math.min(24, Math.max(now.getHours() + 1, ...hours.map((h) => h + 1)));
  const range = Array.from({ length: endH - startH + 1 }, (_, i) => startH + i);
  const top = (t: number) => {
    const d = new Date(t);
    return (d.getHours() - startH + d.getMinutes() / 60) * hourPx;
  };
  const nowTop = top(now.getTime());
  return (
    <div className="relative" style={{ height: (range.length - 1) * hourPx + 12 }}>
      {range.map((h) => (
        <div key={h} className="absolute left-0 right-0 flex items-center gap-2" style={{ top: (h - startH) * hourPx - 6 }}>
          <span className={`w-9 text-right text-[10px] tabular-nums ${dark ? 'text-white/40' : 'text-black/35 dark:text-white/35'}`}>{String(h).padStart(2, '0')}:00</span>
          <div className={`h-px flex-1 ${dark ? 'bg-white/10' : 'bg-black/[0.06] dark:bg-white/[0.07]'}`} />
        </div>
      ))}
      <div className="absolute left-11 right-0 h-[2px] rounded bg-accent/80" style={{ top: nowTop }}>
        <div className="absolute -left-1 -top-[3px] h-2 w-2 rounded-full bg-accent" />
      </div>
      {sessions.map((s) => {
        const p = projects.find((x) => x.id === s.projectId);
        const task = tasks.find((x) => x.id === s.taskId);
        const h = Math.max(14, ((s.end - s.start) / 3600000) * hourPx);
        return (
          <div key={s.id} title={`${task?.title || 'Free focus'} · ${fmtDuration(s.focusMin)}`}
            className="absolute left-12 right-1 flex items-start justify-between overflow-hidden rounded-md px-2 py-0.5 text-[10.5px] font-medium text-white shadow-sm"
            style={{ top: top(s.start), height: h, background: p?.color || '#8D8F94', opacity: s.status === 'abandoned' ? 0.6 : 1 }}>
            <span className="truncate">{task?.title || (s.kind === 'manual' ? 'Logged study' : 'Free focus')}</span>
            <span className="ml-1 shrink-0 tabular-nums opacity-90">{Math.round(s.focusMin)}m</span>
          </div>
        );
      })}
    </div>
  );
}
