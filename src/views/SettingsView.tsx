import { useRef, useState, type ReactNode } from 'react';
import { Download, Upload, Database, RotateCcw, Shield, Timer, Bell, Palette, Sparkles, Info } from 'lucide-react';
import { useApp, exportJSON, exportSessionsCSV, exportTasksCSV } from '../store/app';
import { useUI } from '../store/ui';
import { BACKGROUNDS } from './FocusView';
import { Toggle } from '../components/ui';
import { cx, download, todayKey } from '../lib/utils';
import { ACCENT_HEX } from '../lib/actions';
import { desktop } from '../lib/desktop';
import type { Settings } from '../lib/types';
import { APP_VERSION } from '../lib/version';
import CloudAccount from '../components/CloudAccount';
import ResetDialog from '../components/ResetDialog';
import type { ResetScope } from '../lib/reset';
import { useTimer } from '../store/timer';
import TagColors from '../components/TagColors';

function Section({ icon: Icon, title, children }: { icon: any; title: string; children: ReactNode }) {
  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center gap-2 text-[14px] font-semibold"><Icon size={16} className="text-accent" /> {title}</div>
      <div className="divide-y divide-black/5 dark:divide-white/10">{children}</div>
    </section>
  );
}
function Row({ label, sub, children }: { label: string; sub?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-2.5">
      <div><div className="text-[13px]">{label}</div>{sub && <div className="text-[11.5px] muted">{sub}</div>}</div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
function Num({ value, onChange, min = 1, max = 180, suffix = 'min', label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; suffix?: string; label?: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <input aria-label={label} type="number" min={min} max={max} value={value} onChange={(e) => { const n = Math.round(Number(e.target.value)); if (n >= min && n <= max) onChange(n); }} className="input h-8 w-20 text-center tabular-nums" />
      <span className="w-8 text-[12px] muted">{suffix}</span>
    </div>
  );
}

export default function SettingsView() {
  const app = useApp();
  const s = app.settings;
  const set = (p: Partial<Settings>) => app.updateSettings(p);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useUI((x) => x.toast);
  const d = desktop();
  const [resetScope, setResetScope] = useState<ResetScope | null>(null);
  const timerActive = useTimer(t => t.status !== 'idle');

  const onImport = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (data.app !== 'StudyFlow' && !data.tasks) throw new Error('Not a StudyFlow backup');
      if (!confirm('Importing replaces your current data with the backup. Continue?')) return;
      app.importData(data);
      toast({ text: 'Backup imported', sub: `${(data.tasks || []).length} tasks, ${(data.sessions || []).length} sessions`, tone: 'info' });
    } catch (e: any) {
      toast({ text: 'Import failed', sub: e?.message || 'Invalid file', tone: 'warn' });
    }
  };

  return (
    <div className="flex h-full flex-col">
      <header className="drag flex h-14 shrink-0 items-center px-6"><h1 className="text-[19px] font-semibold">Settings</h1></header>
      <div className="flex-1 overflow-y-auto px-6 pb-24 pt-1">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-4">
          <div className="space-y-4">
            <Section icon={Timer} title="Timer">
              <Row label="Your name" sub="Used in greetings"><input value={s.name} onChange={(e) => set({ name: e.target.value.slice(0, 30) })} className="input h-8 w-40" /></Row>
              <Row label="Pomodoro focus length" sub="Updates an idle Pomodoro immediately"><Num label="Pomodoro focus length" value={s.focusMin} onChange={(n) => set({ focusMin: n })} /></Row>
              <Row label="Short break"><Num label="Short break length" value={s.shortMin} max={180} onChange={(n) => set({ shortMin: n })} /></Row>
              <Row label="Long break"><Num label="Long break length" value={s.longMin} max={180} onChange={(n) => set({ longMin: n })} /></Row>
              <Row label="Long break after" sub="Number of Pomodoros"><Num value={s.longEvery} max={12} suffix="" onChange={(n) => set({ longEvery: n })} /></Row>
              <Row label="Countdown timer default" sub="Separate from Pomodoro focus length"><Num label="Countdown timer default" value={s.countdownMin} max={600} onChange={(n) => set({ countdownMin: n })} /></Row>
              <p className="py-3 text-[11.5px] leading-relaxed muted">{timerActive ? 'A session is active or paused. New lengths apply to the next session; your current timer is not restarted.' : 'Pomodoro and Countdown have independent lengths. Choose Timer Mode in Focus to switch; idle timers reflect saved lengths immediately.'}</p>
              <Row label="Auto-start breaks" sub="Continuous mode: break starts after focus"><Toggle on={s.autoStartBreaks} onChange={(v) => set({ autoStartBreaks: v })} /></Row>
              <Row label="Auto-start next focus" sub="Begin the next Pomodoro after a break"><Toggle on={s.autoStartFocus} onChange={(v) => set({ autoStartFocus: v })} /></Row>
              <Row label="Daily focus goal"><Num value={s.dailyGoalMin} min={15} max={960} onChange={(n) => set({ dailyGoalMin: n })} /></Row>
            </Section>
            <Section icon={Sparkles} title="Focus experience">
              <Row label="Focus intention popup" sub="Ask what you'll do before each session"><Toggle on={s.askIntention} onChange={(v) => set({ askIntention: v })} /></Row>
              <Row label="Session reflection" sub="Quick check-in after a session"><Toggle on={s.askReflection} onChange={(v) => set({ askReflection: v })} /></Row>
              <Row label="Open focus screen on start"><Toggle on={s.openFocusOnStart} onChange={(v) => set({ openFocusOnStart: v })} /></Row>
              <Row label="Floating mini timer" sub={d ? 'Always-on-top pill while the main window is hidden or minimised' : 'Available in the desktop app'}><Toggle on={s.miniTimer} onChange={(v) => set({ miniTimer: v })} /></Row>
              <Row label="Sounds only during focus" sub="Pause ambience on breaks"><Toggle on={s.soundsOnlyDuringFocus} onChange={(v) => set({ soundsOnlyDuringFocus: v })} /></Row>
            </Section>
            <Section icon={Bell} title="Notifications & alarm">
              <Row label="Desktop notifications"><Toggle on={s.notifications} onChange={(v) => { set({ notifications: v }); if (v && !d && 'Notification' in window) Notification.requestPermission(); }} /></Row>
              <Row label="Alarm sound"><Toggle on={s.alarmSound} onChange={(v) => set({ alarmSound: v })} /></Row>
              <Row label="Alarm volume"><input type="range" min={0} max={1} step={0.05} value={s.alarmVolume} onChange={(e) => set({ alarmVolume: Number(e.target.value) })} className="w-36 accent-[rgb(var(--accent))]" /></Row>
              <Row label="1-minute warning" sub="Soft chime before a session ends"><Toggle on={s.warnBeforeEnd} onChange={(v) => set({ warnBeforeEnd: v })} /></Row>
            </Section>
          </div>
          <div className="space-y-4">
            <Section icon={Palette} title="Appearance">
              <Row label="Theme">
                <div className="seg">{(['light', 'dark', 'system'] as const).map((t) => <button key={t} data-on={s.theme === t} onClick={() => set({ theme: t })} className="capitalize">{t}</button>)}</div>
              </Row>
              <Row label="Accent colour">
                <div className="flex gap-2">{(Object.keys(ACCENT_HEX) as Settings['accent'][]).map((a) => (
                  <button key={a} title={a} onClick={() => set({ accent: a })} className={cx('h-6 w-6 rounded-full transition', s.accent === a && 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#1f2023]')} style={{ background: ACCENT_HEX[a], ['--tw-ring-color' as any]: ACCENT_HEX[a] }} />
                ))}</div>
              </Row>
              <div className="py-2.5">
                <div className="mb-2 text-[13px]">Focus background</div>
                <div className="grid grid-cols-4 gap-2">
                  {BACKGROUNDS.map((b) => (
                    <button key={b.id} onClick={() => set({ focusBg: b.id })} className={cx('relative h-14 overflow-hidden rounded-lg border-2 transition', s.focusBg === b.id ? 'border-accent' : 'border-transparent')}>
                      {b.src ? <img src={b.src} className="h-full w-full object-cover" alt="" /> : <div className={cx('h-full w-full', b.id === 'aurora' ? 'bg-gradient-to-br from-indigo-600 via-fuchsia-500 to-teal-400' : 'paper-bg')} />}
                      <div className="absolute left-1 top-1 flex gap-1">
                        {b.videoSrc && <span className="rounded bg-black/75 px-1 py-0.5 text-[8px] font-medium text-sky-100">VIDEO</span>}
                        {!b.videoSrc && b.live && <span className="rounded bg-black/75 px-1 py-0.5 text-[8px] font-medium text-emerald-100">ANIMATED</span>}
                        {b.quality && <span className="rounded bg-black/75 px-1 py-0.5 text-[8px] font-medium text-amber-100">{b.quality}</span>}
                      </div>
                      <span className="absolute inset-x-0 bottom-0 bg-black/45 px-1 text-[9.5px] text-white">{b.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <Row label="Super Focus wallpaper opacity" sub="Keep more of the wallpaper visible behind the local clock vignette"><div className="flex items-center gap-2"><input aria-label="Super Focus wallpaper opacity" type="range" min="0" max="1" step="0.01" value={s.superBgOpacity} onChange={(e) => set({ superBgOpacity: Number(e.target.value) })} className="w-24" /><span className="w-8 text-right text-[11px] tabular-nums muted">{Math.round(s.superBgOpacity * 100)}%</span></div></Row>
              <Row label="Reduce motion" sub="Pause live wallpaper and flip animations"><Toggle on={s.reducedMotion} onChange={(v) => set({ reducedMotion: v })} /></Row>
              <Row label="Week starts on">
                <div className="seg"><button data-on={s.weekStartsOn === 1} onClick={() => set({ weekStartsOn: 1 })}>Monday</button><button data-on={s.weekStartsOn === 0} onClick={() => set({ weekStartsOn: 0 })}>Sunday</button></div>
              </Row>
              <Row label="Garden season">
                <select value={s.season} onChange={(e) => set({ season: e.target.value as Settings['season'] })} className="input h-8 w-32 capitalize">{['auto', 'spring', 'summer', 'monsoon', 'autumn', 'winter'].map((x) => <option key={x} value={x}>{x}</option>)}</select>
              </Row>
            </Section>
            <TagColors />
            <Section icon={Database} title="Your data">
              <Row label="Export full backup" sub="All tasks, sessions, cards and garden (JSON)"><button className="btn-soft h-8" onClick={() => download(`studyflow-backup-${todayKey()}.json`, exportJSON())}><Download size={13} /> JSON</button></Row>
              <Row label="Export spreadsheets" sub="Open in Excel / Google Sheets">
                <div className="flex gap-1.5"><button className="btn-soft h-8" onClick={() => download(`studyflow-sessions-${todayKey()}.csv`, exportSessionsCSV(), 'text/csv')}>Sessions CSV</button><button className="btn-soft h-8" onClick={() => download(`studyflow-tasks-${todayKey()}.csv`, exportTasksCSV(), 'text/csv')}>Tasks CSV</button></div>
              </Row>
              <Row label="Import backup"><button className="btn-soft h-8" onClick={() => fileRef.current?.click()}><Upload size={13} /> Import JSON</button><input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ''; }} /></Row>
              <Row label="Load demo history" sub="Adds 6 weeks of sample sessions to explore reports"><button className="btn-soft h-8" onClick={() => { app.loadDemo(); toast({ text: 'Demo data loaded', sub: 'Open Reports to explore', tone: 'info' }); }}>Load demo</button></Row>
              <Row label="Reset experience (XP)" sub="Return to Level 1; keep tasks, history, garden and credits"><button className="btn-soft h-8 text-amber-600" onClick={() => setResetScope('experience')}><RotateCcw size={13} /> Reset XP</button></Row>
              <Row label="Reset app" sub="Start fresh on this device, including settings and imported audio"><button className="btn-soft h-8 text-red-500" onClick={() => setResetScope('app')}><RotateCcw size={13} /> Reset app</button></Row>
              <p className="py-3 text-[11.5px] leading-relaxed muted">Both resets ask for confirmation and save a JSON backup first. Cloud sync is disconnected; your cloud account and its progress are not deleted.</p>
            </Section>
            <CloudAccount />
            <Section icon={Shield} title="Privacy">
              <div className="py-2.5 text-[12.5px] leading-relaxed muted">StudyFlow works fully offline without an account. Study data stays on this device unless you explicitly enable optional cloud sync. Export JSON backups to keep your own copies; imported audio stays local.</div>
            </Section>
            <Section icon={Info} title="About">
              <div className="flex items-center gap-3 py-2.5">
                <img src="./icon.png" className="h-12 w-12 rounded-xl" alt="" />
                <div><div className="text-[14px] font-semibold">StudyFlow {APP_VERSION}</div><div className="text-[12px] muted">Focus, plan and grow. {d ? `Desktop app · ${d.platform}` : 'Web preview'}</div></div>
                <button className="btn-soft ml-auto h-8" onClick={() => useUI.getState().setShortcutsOpen(true)}>Keyboard shortcuts</button>
              </div>
            </Section>
          </div>
        </div>
      </div>
      <ResetDialog scope={resetScope} onClose={() => setResetScope(null)} onDone={(path, scope) => {
        setResetScope(null);
        toast({ text: scope === 'experience' ? 'Experience reset · Level 1' : 'App reset · a fresh start', sub: `Backup saved: ${path}`, tone: 'info' });
      }} />
    </div>
  );
}
