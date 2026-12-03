// StudyFlow — preload bridge. Exposes a minimal, safe API as window.studyflow
const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, cb) {
  const handler = (_e, payload) => cb(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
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
});
