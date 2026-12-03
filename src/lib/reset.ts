import { exportJSON, useApp } from '../store/app';
import { useTimer } from '../store/timer';
import { useUI } from '../store/ui';
import { desktop } from './desktop';
import { detachCloudForReset } from './cloud';
import { useMusic } from './music';
import { download } from './utils';

export type ResetScope = 'experience' | 'app';
let resetting = false;

/** Called only after the reset dialog's explicit confirmation. Backups are kept. */
export async function resetLocalData(scope: ResetScope) {
  if (resetting) throw new Error('A reset is already in progress.');
  const ensureIdle = () => {
    if (useTimer.getState().status !== 'idle') throw new Error('Stop the active timer before resetting. Your current session has not been changed.');
  };
  ensureIdle();
  resetting = true;
  try {
    const content = exportJSON();
    const d = desktop();
    let backupPath: string;
    if (d) {
      const backup = await d.cloudBackupJSON(content, `before-${scope}-reset`);
      backupPath = backup.path;
    } else {
      backupPath = `studyflow-before-${scope}-reset-${Date.now()}.json`;
      download(backupPath, content);
    }
    ensureIdle();
    // Invalidate queued reads/writes before touching shared progress. The server
    // account and its existing snapshot are not deleted or replaced by a reset.
    await detachCloudForReset(scope === 'app');
    ensureIdle();
    if (scope === 'experience') {
      useApp.getState().resetExperience();
    } else {
      await useMusic.getState().resetLibrary();
      ensureIdle();
      useApp.getState().resetAll();
      useTimer.getState().reset(); // Discard stale task/mode/round without recording a session.
      useUI.setState({ view: { kind: 'settings' }, selectedTaskId: null, focusOpen: false,
        intentionFor: null, reflectionSessionId: null, soundOpen: false, soundPlaying: false,
        shortcutsOpen: false, manualEntryOpen: false, search: '', toasts: [] });
    }
    return { backupPath, scope };
  } finally {
    resetting = false;
  }
}
