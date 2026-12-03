export interface MiniState {
  time: string;
  label: string;
  phase: 'focus' | 'short' | 'long';
  mode: 'pomodoro' | 'stopwatch' | 'countdown';
  status: 'idle' | 'running' | 'paused';
  progress: number;
  accent: string;
}

export interface DesktopAPI {
  isDesktop: true;
  platform: string;
  sendTimerState: (s: MiniState) => void;
  setMiniVisible: (v: boolean) => void;
  onCommand: (cb: (cmd: string) => void) => () => void;
  onMiniState: (cb: (s: MiniState) => void) => () => void;
  miniCommand: (cmd: string) => void;
  showMain: () => void;
  flash: () => void;
  notify: (title: string, body: string) => void;
}

declare global {
  interface Window {
    studyflow?: DesktopAPI;
  }
}

export const desktop = (): DesktopAPI | undefined => window.studyflow;

export function notify(title: string, body: string) {
  const d = desktop();
  if (d) {
    d.notify(title, body);
    d.flash();
    return;
  }
  try {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') new Notification(title, { body, icon: './icon.png' });
    else if (Notification.permission !== 'denied') Notification.requestPermission();
  } catch {
    /* ignore */
  }
}
