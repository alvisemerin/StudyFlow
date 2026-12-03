import { useState } from 'react';
import { addDays, format } from 'date-fns';
import { Check, Plus, Trash2, Repeat2, Flame } from 'lucide-react';
import { useApp } from '../store/app';
import { cx, dayKey, todayKey, PROJECT_COLORS } from '../lib/utils';
import { Empty } from '../components/ui';
import type { Habit } from '../lib/types';

function habitStreak(h: Habit) {
  let n = 0;
  let d = new Date();
  if (!h.days[dayKey(d)]) d = addDays(d, -1);
  while (h.days[dayKey(d)]) { n++; d = addDays(d, -1); }
  return n;
}

export default function HabitsView() {
  const app = useApp();
  const [name, setName] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const days = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i - 13));
  const today = todayKey();
  const add = () => { if (!name.trim()) return; app.addHabit(name.trim(), color); setName(''); };
  return (
    <div className="flex h-full flex-col">
      <header className="drag flex h-14 shrink-0 items-center px-6"><h1 className="text-[19px] font-semibold">Habits</h1></header>
      <div className="flex-1 overflow-y-auto px-6 pb-24 pt-1">
        <div className="card mb-4 flex items-center gap-3 p-3">
          <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} className="input flex-1" placeholder="Add a study habit, e.g. Revise flashcards, No phone before 10 am…" />
          <div className="flex gap-1">{PROJECT_COLORS.slice(0, 8).map((c) => <button key={c} onClick={() => setColor(c)} className={cx('h-5 w-5 rounded-full transition', color === c && 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#1f2023]')} style={{ background: c, ['--tw-ring-color' as any]: c }} />)}</div>
          <button className="btn-primary" onClick={add} disabled={!name.trim()}><Plus size={14} /> Add</button>
        </div>
        {app.habits.length === 0 ? (
          <Empty icon={Repeat2} title="No habits yet" sub="Small daily habits make big results. Track things like 'study every day' or 'sleep before midnight'." />
        ) : (
          <div className="card overflow-x-auto p-4">
            <table className="w-full border-separate border-spacing-y-1.5">
              <thead>
                <tr className="text-[10.5px] muted">
                  <th className="text-left font-medium">Habit</th>
                  {days.map((d) => <th key={+d} className={cx('w-9 font-medium', dayKey(d) === today && 'text-accent')}><div>{format(d, 'EEEEE')}</div><div className="tabular-nums">{format(d, 'd')}</div></th>)}
                  <th className="w-20 font-medium">Streak</th><th className="w-14 font-medium">14 d</th><th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {app.habits.map((h) => {
                  const done = days.filter((d) => h.days[dayKey(d)]).length;
                  const st = habitStreak(h);
                  return (
                    <tr key={h.id} className="group">
                      <td className="pr-3 text-[13px] font-medium"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: h.color }} />{h.name}</td>
                      {days.map((d) => {
                        const k = dayKey(d);
                        const on = !!h.days[k];
                        return (
                          <td key={k} className="text-center">
                            <button onClick={() => app.toggleHabit(h.id, k)} className={cx('mx-auto flex h-7 w-7 items-center justify-center rounded-lg border transition hover:scale-110', !on && 'border-black/10 dark:border-white/10', k === today && !on && 'border-dashed !border-black/30 dark:!border-white/30')} style={on ? { background: h.color, borderColor: h.color } : undefined}>
                              {on && <Check size={14} strokeWidth={3} className="text-white" />}
                            </button>
                          </td>
                        );
                      })}
                      <td className="text-center text-[12.5px] font-semibold"><span className="inline-flex items-center gap-1">{st > 0 && <Flame size={13} className="text-orange-500" />}{st}d</span></td>
                      <td className="text-center text-[12px] muted">{Math.round((done / 14) * 100)}%</td>
                      <td><button className="icon-btn hidden h-7 w-7 hover:text-red-500 group-hover:flex" onClick={() => app.deleteHabit(h.id)}><Trash2 size={13} /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 text-[12px] muted">Tip: your focus streak is tracked automatically from Pomodoro sessions. Use rest days on the Dashboard to protect it.</div>
      </div>
    </div>
  );
}
