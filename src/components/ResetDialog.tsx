import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, RotateCcw } from 'lucide-react';
import { Modal } from './ui';
import { useTimer } from '../store/timer';
import { exportJSON } from '../store/app';
import { download, todayKey } from '../lib/utils';
import { resetLocalData, type ResetScope } from '../lib/reset';
import { useUI } from '../store/ui';

export default function ResetDialog({ scope, onClose, onDone }: {
  scope: ResetScope | null;
  onClose: () => void;
  onDone: (path: string, scope: ResetScope) => void;
}) {
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = useTimer(s => s.status !== 'idle');
  const panel = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setConfirmation(''); setError('');
    useUI.setState({ resetDialogOpen: !!scope });
    if (!scope) return;
    const previous = document.activeElement as HTMLElement | null;
    cancel.current?.focus();
    return () => { useUI.setState({ resetDialogOpen: false }); previous?.focus(); };
  }, [scope]);
  const close = () => { if (!busy) onClose(); };
  const full = scope === 'app';
  const submit = async () => {
    if (!scope || busy || active || (full && confirmation !== 'RESET')) return;
    setBusy(true); setError('');
    try {
      const result = await resetLocalData(scope);
      onDone(result.backupPath, scope);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reset failed. Please try again.');
    } finally { setBusy(false); }
  };
  return <Modal open={!!scope} onClose={close} width={520}>
    <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="reset-title" aria-describedby="reset-description" onKeyDown={e => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        const controls = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), a[href]');
        if (!controls?.length) return;
        const first = controls[0], last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }}>
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-500 dark:bg-red-500/10"><AlertTriangle size={22}/></div>
      <h2 id="reset-title" className="text-lg font-semibold">{full ? 'Reset this app?' : 'Reset experience (XP)?'}</h2>
      <div id="reset-description" className="mt-3 space-y-3 text-[13px] leading-relaxed muted">
        <p>{full ? 'Start fresh on this device. Removes tasks, subjects, study history, revision cards, exams, habits, garden, XP and saved preferences. The timer returns to a 25-minute Pomodoro.' : 'Return to 0 XP and Level 1. Your tasks, study history, garden, credits, badges, music and preferences stay as they are.'}</p>
        {full && <p className="font-medium text-red-500">Imported audio copies saved inside StudyFlow are removed too. Your original files are not deleted. JSON backups do not contain audio.</p>}
        <p>A JSON backup is saved automatically before any reset. Existing backup files are kept. Cloud sync is disconnected first so the reset does not erase progress on your other laptops. Your cloud account is not deleted.</p>
      </div>
      <button type="button" className="btn-soft mt-4" disabled={busy} onClick={() => download(`studyflow-backup-${todayKey()}.json`, exportJSON())}><Download size={13}/> Export another backup</button>
      {full && <label className="mt-5 block text-[13px]">Type <strong>RESET</strong> to confirm<input aria-label="Type RESET to confirm" autoComplete="off" spellCheck={false} value={confirmation} disabled={busy} onChange={e => setConfirmation(e.target.value)} className="input mt-2 w-full" placeholder="RESET"/></label>}
      {active && <p role="alert" className="mt-4 text-[12px] text-amber-600">Stop your active timer before resetting. Pausing is not enough.</p>}
      {error && <p role="alert" className="mt-4 text-[12px] text-red-500">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button ref={cancel} className="btn-soft" disabled={busy} onClick={close}>Cancel</button>
        <button className="btn bg-red-600 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40" disabled={busy || active || (full && confirmation !== 'RESET')} onClick={submit}><RotateCcw size={13}/>{busy ? 'Resetting…' : full ? 'Reset app' : 'Reset XP & level'}</button>
      </div>
    </div>
  </Modal>;
}
