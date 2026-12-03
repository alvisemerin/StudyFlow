// StudyFlow — preload bridge. Exposes a minimal, safe API as window.studyflow
const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, cb) {
  const handler = (_e, payload) => cb(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

function invokeCloud(channel, ...args) {
  return ipcRenderer.invoke(channel, ...args).then((result) => {
    if (!result || typeof result !== 'object' || typeof result.ok !== 'boolean') {
      throw new Error('Invalid response from the StudyFlow cloud bridge.');
    }
    if (result.ok) return result.value;
    const details = result.error && typeof result.error === 'object' ? result.error : {};
    const error = new Error(typeof details.message === 'string' ? details.message : 'Cloud service error');
    if (typeof details.code === 'string') error.code = details.code;
    if (typeof details.status === 'number' && Number.isFinite(details.status)) error.status = details.status;
    throw error;
  });
}

contextBridge.exposeInMainWorld('studyflow', {
  isDesktop: true,
  platform: process.platform,
  sendTimerState: (s) => ipcRenderer.send('timer-state', s),
  setMiniVisible: (v) => ipcRenderer.send('mini-visible', !!v),
  onCommand: (cb) => subscribe('command', cb),
  onMiniState: (cb) => subscribe('mini-state', cb),
  miniCommand: (cmd) => ipcRenderer.send('mini-command', String(cmd)),
  showMain: () => ipcRenderer.send('show-main'),
  flash: () => ipcRenderer.send('flash'),
  notify: (title, body) => ipcRenderer.send('notify', { title, body }),
  cloudGetStatus: () => invokeCloud('cloud-get-status'),
  cloudSetServiceOrigin: (origin) => invokeCloud('cloud-set-service-origin', String(origin || '')),
  cloudStartDevice: () => invokeCloud('cloud-start-device'),
  cloudPollDevice: () => invokeCloud('cloud-poll-device'),
  cloudOpenPortal: (kind, verificationUri) => invokeCloud('cloud-open-portal', String(kind || ''), verificationUri ? String(verificationUri) : undefined),
  cloudGetProgress: () => invokeCloud('cloud-get-progress'),
  cloudPutProgress: (baseRevision, payload) => invokeCloud('cloud-put-progress', Number(baseRevision), payload),
  cloudDisconnect: () => invokeCloud('cloud-disconnect'),
  cloudGetSyncMetadata: (accountId) => invokeCloud('cloud-get-sync-metadata', String(accountId)),
  cloudSetSyncMetadata: (accountId, metadata) => invokeCloud('cloud-set-sync-metadata', String(accountId), metadata),
  cloudBackupJSON: (content, label) => invokeCloud('cloud-backup-json', String(content), String(label || 'cloud-replacement')),
});
