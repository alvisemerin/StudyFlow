export interface MiniState {
  time: string;
  label: string;
  phase: 'focus' | 'short' | 'long';
  mode: 'pomodoro' | 'stopwatch' | 'countdown';
  status: 'idle' | 'running' | 'paused';
  progress: number;
  accent: string;
}

export interface CloudUser {
  id: string;
  email: string;
  name: string;
}

export interface CloudSyncMetadata {
  accountId: string;
  localHash: string;
  baseRevision: number;
  enabled: boolean;
  lastSyncedAt: string | null;
}

export interface CloudStatus {
  configured: boolean;
  serviceOrigin: string;
  user: CloudUser | null;
  deviceId: string | null;
  connected: boolean;
  credentialPersistenceWarning: string | null;
  syncMetadata: Record<string, CloudSyncMetadata>;
}

export interface CloudProgress {
  revision: number;
  payload: unknown | null;
  updatedAt: string | null;
}

export interface CloudDeviceStart {
  deviceCode: string;
  userCode: string;
  verificationUri: string;
  expiresAt: string | null;
  interval: number;
}

export interface CloudDevicePoll {
  status: 'pending' | 'approved';
  user?: CloudUser;
  deviceId?: string | null;
  credentialPersistenceWarning?: string | null;
}

export interface CloudBackupResult {
  path: string;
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
  cloudGetStatus: () => Promise<CloudStatus>;
  cloudSetServiceOrigin: (origin: string) => Promise<CloudStatus>;
  cloudStartDevice: () => Promise<CloudDeviceStart>;
  cloudPollDevice: () => Promise<CloudDevicePoll>;
  cloudOpenPortal: (kind: 'verification' | 'security', verificationUri?: string) => Promise<{ opened: boolean }>;
  cloudGetProgress: () => Promise<CloudProgress>;
  cloudPutProgress: (baseRevision: number, payload: unknown) => Promise<CloudProgress>;
  cloudDisconnect: () => Promise<{ ok: boolean; networkError: { message: string } | null }>;
  cloudGetSyncMetadata: (accountId: string) => Promise<CloudSyncMetadata | null>;
  cloudSetSyncMetadata: (accountId: string, metadata: Partial<CloudSyncMetadata>) => Promise<CloudSyncMetadata>;
  cloudBackupJSON: (content: string, label?: string) => Promise<CloudBackupResult>;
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
