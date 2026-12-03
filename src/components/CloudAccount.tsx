import { useEffect, useMemo, useState } from 'react';
import { Cloud, ExternalLink, RefreshCw, Shield, Upload, Download, Unplug } from 'lucide-react';
import { useTimer } from '../store/timer';
import {
  chooseInitialSync,
  disconnectCloud,
  getCloudState,
  openCloudPortal,
  pollDeviceAuthorization,
  refreshCloudStatus,
  resolveConflict,
  reviewInitialSync,
  setServiceOrigin,
  startDeviceAuthorization,
  syncNow,
  useCloudState,
  type InitialSyncChoice,
} from '../lib/cloud';
import { desktop } from '../lib/desktop';
import { useUI } from '../store/ui';

function formatDate(value: string | null) {
  if (!value) return 'Not yet';
  try { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)); }
  catch { return value; }
}

function statusLabel(status: ReturnType<typeof getCloudState>['status']) {
  return ({ notconfigured: 'Not configured', offline: 'Offline', connected: 'Connected', synced: 'Synced', syncing: 'Syncing…', 'needs-choice': 'Choose how to start', unsynced: 'Keep this laptop only', conflict: 'Conflict needs a choice' } as const)[status];
}

export default function CloudAccount() {
  const state = useCloudState();
  const timerStatus = useTimer((s) => s.status);
  const toast = useUI((s) => s.toast);
  const [origin, setOrigin] = useState(state.serviceOrigin);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setOrigin(state.serviceOrigin); }, [state.serviceOrigin]);

  useEffect(() => {
    const start = state.deviceStart;
    if (!start) return undefined;
    let stopped = false;
    const waitMs = Math.max(5, start.interval || 5) * 1000;
    const tick = async () => {
      if (stopped) return;
      try { await pollDeviceAuthorization(); } catch { /* status is rendered in the panel */ }
    };
    const timer = window.setInterval(() => { void tick(); }, waitMs);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [state.deviceStart?.deviceCode, state.deviceStart?.interval]);

  const activeFocus = timerStatus !== 'idle';
  const remoteHasData = !!state.remoteChoice && (state.remoteChoice.revision > 0 || state.remoteChoice.payload !== null);
  const configuredHelp = useMemo(() => state.configured ? 'The desktop uses this origin for /api/cloud. Credentials stay in the Electron main process.' : 'Service activation required. Paste the published HTTPS portal URL; preview or ephemeral development URLs are not production defaults.', [state.configured]);

  async function run(action: () => Promise<unknown>, success?: string) {
    setBusy(true);
    try { await action(); if (success) toast({ text: success, tone: 'info' }); }
    catch (error: any) { toast({ text: 'Cloud sync', sub: error?.message || 'The operation failed', tone: 'warn' }); }
    finally { setBusy(false); }
  }

  async function saveOrigin() {
    await run(async () => { await setServiceOrigin(origin); await refreshCloudStatus(); }, 'Service origin saved');
  }

  if (!state.available || !desktop()) {
    return (
      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-[12px] leading-relaxed">
        <div className="mb-1 flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300"><Cloud size={15} /> Desktop account sync</div>
        <div className="muted">Use the StudyFlow desktop app to connect an account. This browser preview remains local-only and has no cloud bridge.</div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 text-[12px]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[14px] font-semibold text-emerald-800 dark:text-emerald-200"><Cloud size={16} /> Account &amp; sync</div>
          <div className="mt-1 muted">{configuredHelp}</div>
        </div>
        <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">{statusLabel(state.status)}</span>
      </div>

      <div className="mb-3 flex gap-2">
        <input aria-label="Published service portal URL" className="input h-8 min-w-0 flex-1 text-[12px]" value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="https://study.example.com" />
        <button className="btn-soft h-8 shrink-0" disabled={busy || origin.trim() === state.serviceOrigin} onClick={() => void saveOrigin()}>Save</button>
      </div>

      {state.error && <div className="mb-3 rounded-lg bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-200">{state.error}</div>}
      {state.credentialWarning && <div className="mb-3 rounded-lg bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-200"><Shield size={13} className="mr-1 inline" />{state.credentialWarning}</div>}

      {!state.configured && <div className="rounded-lg bg-black/[.03] p-3 muted dark:bg-white/[.04]">Configure the stable published portal origin before connecting. The app will not contact an endpoint until you save one.</div>}

      {state.configured && !state.user && !state.deviceStart && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-black/[.03] p-3 dark:bg-white/[.04]">
          <div><div className="font-medium">Connect an optional account</div><div className="muted">Password and passkeys are handled by the portal in your system browser.</div></div>
          <button className="btn-soft h-8 shrink-0" disabled={busy} onClick={() => void run(startDeviceAuthorization)}>Connect</button>
        </div>
      )}

      {state.deviceStart && (
        <div className="rounded-lg bg-black/[.03] p-3 dark:bg-white/[.04]">
          <div className="font-medium">Approve this desktop in your browser</div>
          <div className="mt-1 muted">Open the portal, sign in, and enter this one-time code:</div>
          <div className="my-2 select-all text-center text-xl font-bold tracking-[0.25em] text-emerald-700 dark:text-emerald-300">{state.deviceStart.userCode}</div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-soft h-8" onClick={() => void run(() => openCloudPortal('verification'))}><ExternalLink size={13} /> Open approval page</button>
            <span className="self-center muted">Checking every {Math.max(5, state.deviceStart.interval || 5)} seconds for up to 10 minutes.</span>
          </div>
        </div>
      )}

      {state.user && (
        <>
          <div className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-black/[.03] p-3 dark:bg-white/[.04]">
            <div><div className="font-medium">{state.user.name || state.user.email}</div><div className="muted">{state.user.email} · Last sync {formatDate(state.lastSync)}</div></div>
            <div className="flex gap-2">
              <button className="btn-soft h-8" disabled={busy || state.status === 'syncing' || state.status === 'conflict'} onClick={() => void run(syncNow, 'Sync complete')}><RefreshCw size={13} /> Sync</button>
              <button className="btn-soft h-8" disabled={busy} onClick={() => void run(disconnectCloud, 'Account disconnected')}><Unplug size={13} /> Disconnect</button>
            </div>
          </div>

          {state.status === 'needs-choice' && state.remoteChoice && (
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
              <div className="font-medium">Choose what happens on this first link</div>
              <div className="mt-1 muted">{remoteHasData ? 'This account already has cloud progress. Nothing will be replaced until you choose.' : 'The cloud account is empty, so uploading this laptop is the quickest way to start.'}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn-soft h-8" disabled={busy} onClick={() => void run(() => chooseInitialSync('upload'), 'Local progress uploaded')}><Upload size={13} /> Upload this laptop</button>
                {remoteHasData && <button className="btn-soft h-8" disabled={busy || activeFocus} onClick={() => void run(() => chooseInitialSync('download'), 'Cloud progress downloaded')}><Download size={13} /> Use cloud copy</button>}
                <button className="btn-soft h-8" disabled={busy} onClick={() => void run(() => chooseInitialSync('keep'), 'Sync left disabled')} >Keep this laptop unsynced</button>
              </div>
              {activeFocus && remoteHasData && <div className="mt-2 text-amber-700 dark:text-amber-300">Pause the active focus timer before replacing local progress.</div>}
            </div>
          )}

          {state.status === 'unsynced' && (
            <div className="rounded-lg bg-black/[.03] p-3 dark:bg-white/[.04]">
              <div className="font-medium">This laptop is linked but not syncing</div>
              <div className="mt-1 muted">Local edits remain safe. Review the cloud copy before enabling sync so a later account switch never silently sends this laptop’s current data.</div>
              <button className="btn-soft mt-3 h-8" disabled={busy} onClick={() => void run(reviewInitialSync)}>Review sync choice</button>
            </div>
          )}

          {state.status === 'conflict' && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
              <div className="font-medium text-amber-800 dark:text-amber-200">Both this laptop and the cloud changed</div>
              <div className="mt-1 muted">Choose explicitly. Keeping local uses a revision check; using cloud saves a durable JSON backup first.</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn-soft h-8" disabled={busy} onClick={() => void run(() => resolveConflict('keep-local'), 'Local progress kept')}><Upload size={13} /> Keep this laptop</button>
                <button className="btn-soft h-8" disabled={busy || activeFocus} onClick={() => void run(() => resolveConflict('use-cloud'), 'Cloud progress applied')}><Download size={13} /> Use cloud copy</button>
              </div>
              {activeFocus && <div className="mt-2 text-amber-700 dark:text-amber-300">Pause the active focus timer before using the cloud copy.</div>}
            </div>
          )}

          {state.backupPath && <div className="mt-3 rounded-lg bg-emerald-500/10 px-3 py-2 text-emerald-800 dark:text-emerald-200">Backup saved before replacement: <span className="select-all break-all">{state.backupPath}</span></div>}
          <div className="mt-3 muted">Sync scope: settings, projects, tasks, sessions, cards, mistakes, exams, habits, garden, XP, reviews, rest days and seen badges. Imported audio, MP3 blobs, active timers and import metadata remain local.</div>
          <button className="mt-2 inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline dark:text-emerald-300" onClick={() => void run(() => openCloudPortal('security'))}><Shield size={12} /> Open account security in browser <ExternalLink size={11} /></button>
        </>
      )}
    </div>
  );
}
