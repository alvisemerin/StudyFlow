import { addDays, differenceInCalendarDays, format, parseISO, startOfWeek } from 'date-fns';

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);

export const dayKey = (d: Date | number = new Date()) => format(d, 'yyyy-MM-dd');
export const todayKey = () => dayKey(new Date());
export const tomorrowKey = () => dayKey(addDays(new Date(), 1));

export function fmtDuration(min: number, short = false): string {
  const m = Math.round(min);
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (short) return h ? `${h}h${r ? r + 'm' : ''}` : `${r}m`;
  if (h && r) return `${h}h ${r}m`;
  if (h) return `${h}h`;
  return `${r}m`;
}

export function splitHM(min: number) {
  const m = Math.round(min);
  return { h: Math.floor(m / 60), m: m % 60 };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function fmtClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export type DueTone = 'overdue' | 'today' | 'soon' | 'later';

export function dueInfo(due: string | null): { text: string; tone: DueTone } | null {
  if (!due) return null;
  const diff = differenceInCalendarDays(parseISO(due), new Date());
  if (diff < 0) return { text: `Overdue by ${-diff} day${diff === -1 ? '' : 's'}`, tone: 'overdue' };
  if (diff === 0) return { text: 'Due today', tone: 'today' };
  if (diff === 1) return { text: 'Tomorrow', tone: 'soon' };
  if (diff <= 6) return { text: `${diff} days left`, tone: 'soon' };
  return { text: format(parseISO(due), 'd MMM yyyy'), tone: 'later' };
}

export function shortDate(due: string) {
  return format(parseISO(due), 'd MMM');
}

export function weekStart(d = new Date(), weekStartsOn: 0 | 1 = 1) {
  return startOfWeek(d, { weekStartsOn });
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Burning the midnight oil';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function cx(...a: (string | false | null | undefined)[]) {
  return a.filter(Boolean).join(' ');
}

export function download(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const PRIORITY_META = {
  red: { label: 'Critical', color: '#E5534B', rank: 0 },
  yellow: { label: 'Important', color: '#E8A23A', rank: 1 },
  green: { label: 'Normal', color: '#3BA55C', rank: 2 },
  none: { label: 'No priority', color: '#A0A4AB', rank: 3 },
} as const;

export const PROJECT_COLORS = [
  '#E5534B', '#F08C3A', '#E8B93A', '#3BA55C', '#22A6A0', '#2F8FE0', '#5B6CE8', '#8E5BE8', '#D2559A', '#8D8F94',
];

export function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  if (!t) return false;
  const tag = t.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
}

export function parseTags(title: string): { title: string; tags: string[] } {
  const tags: string[] = [];
  const clean = title
    .replace(/(^|\s)#([\w-]+)/g, (_m, sp, tag) => {
      tags.push(tag.toLowerCase());
      return sp;
    })
    .replace(/\s+/g, ' ')
    .trim();
  return { title: clean, tags };
}
