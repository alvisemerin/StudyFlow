import { useSyncExternalStore } from 'react';
import { getStudySnapshot, exportJSON, useApp, type StudySnapshot } from '../store/app';
import { useTimer } from '../store/timer';
import { desktop, type CloudDevicePoll, type CloudDeviceStart, type CloudProgress, type CloudStatus, type CloudSyncMetadata } from './desktop';

export type CloudSyncStatus = 'notconfigured' | 'offline' | 'connected' | 'synced' | 'syncing' | 'needs-choice' | 'unsynced' | 'conflict';
export type InitialSyncChoice = 'upload' | 'download' | 'keep';
export type ConflictChoice = 'keep-local' | 'use-cloud';

export interface CloudState {
  available: boolean;
  configured: boolean;
  serviceOrigin: string;
  user: CloudStatus['user'];
  deviceId: string | null;
  status: CloudSyncStatus;
  error: string | null;
  lastSync: string | null;
  credentialWarning: string | null;
  deviceStart: CloudDeviceStart | null;
  devicePolling: boolean;
  remoteChoice: CloudProgress | null;
  conflictRemote: CloudProgress | null;
  backupPath: string | null;
}

const listeners = new Set<() => void>();
let cloudState: CloudState = {
  available: !!desktop(),
  configured: false,
  serviceOrigin: '',
  user: null,
  deviceId: null,
  status: desktop() ? 'notconfigured' : 'offline',
  error: desktop() ? null : 'Use the StudyFlow desktop app for optional account sync. This browser preview remains local-only.',
  lastSync: null,
  credentialWarning: null,
  deviceStart: null,
  devicePolling: false,
  remoteChoice: null,
  conflictRemote: null,
  backupPath: null,
};
let initialized = false;
let stopStoreSubscription: (() => void) | null = null;
let syncTimer: number | null = null;
let reconnectTimer: number | null = null;
let syncFlight: Promise<void> | null = null;
let syncQueued = false;
let pollFlight: Promise<CloudDevicePoll> | null = null;
let cloudGeneration = 0;
let cloudResetInProgress = false;

function emit() { listeners.forEach((listener) => listener()); }
function setCloudState(patch: Partial<CloudState>) { cloudState = { ...cloudState, ...patch }; emit(); }
export function getCloudState() { return cloudState; }
export function subscribeCloud(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
export function useCloudState() { return useSyncExternalStore(subscribeCloud, getCloudState, getCloudState); }

interface CloudOperationContext {
  accountId: string | null;
  serviceOrigin: string;
  generation: number;
}

function captureCloudContext(): CloudOperationContext {
  return { accountId: cloudState.user?.id || null, serviceOrigin: cloudState.serviceOrigin, generation: cloudGeneration };
}

function contextIsCurrent(context: CloudOperationContext, requireAccount = true) {
  return context.generation === cloudGeneration
    && context.serviceOrigin === cloudState.serviceOrigin
    && (!requireAccount || context.accountId === (cloudState.user?.id || null));
}

function assertCurrentContext(context: CloudOperationContext, requireAccount = true) {
  if (!contextIsCurrent(context, requireAccount)) {
    const error = new Error('Cloud operation was cancelled because the active account changed.');
    (error as { code?: string }).code = 'STALE_CLOUD_OPERATION';
    throw error;
  }
}

function errorMessage(error: unknown) {
  const e = error as { message?: string };
  return e?.message || 'Cloud service error. Your local data is unchanged.';
}

function requireDesktop() {
  const d = desktop();
  if (!d) throw new Error('Use the StudyFlow desktop app to connect an account.');
  return d;
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === 'object') {
    return Object.keys(value as Record<string, unknown>).sort().reduce<Record<string, unknown>>((out, key) => {
      out[key] = stableValue((value as Record<string, unknown>)[key]);
      return out;
    }, {});
  }
  return value;
}

export function stableSnapshotJSON(snapshot: StudySnapshot) {
  return JSON.stringify(stableValue(snapshot));
}

export function fingerprintSnapshot(snapshot: StudySnapshot) {
  // The canonical representation is intentionally used as the fingerprint.
  // It is deterministic and collision-free for the represented snapshot,
  // without making every sync operation asynchronous just to hash it.
  return stableSnapshotJSON(snapshot);
}

function isObject(value: unknown): value is Record<string, any> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function invalid(field: string): never { throw new Error(`Cloud progress field ${field} is invalid.`); }
function stringField(value: unknown, field: string) { if (typeof value !== 'string') invalid(field); }
function numberField(value: unknown, field: string) { if (typeof value !== 'number' || !Number.isFinite(value)) invalid(field); }
function booleanField(value: unknown, field: string) { if (typeof value !== 'boolean') invalid(field); }
function nullableStringField(value: unknown, field: string) { if (value !== null && typeof value !== 'string') invalid(field); }
function stringArrayField(value: unknown, field: string) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) invalid(field);
}
function recordField(value: unknown, field: string, valueCheck: (item: unknown) => boolean) {
  if (!isObject(value) || Object.values(value).some((item) => !valueCheck(item))) invalid(field);
}
function arrayField<T>(value: unknown, field: string, check: (item: unknown, index: number) => T): T[] {
  if (!Array.isArray(value)) invalid(field);
  return value.map(check);
}

function validateSettings(value: unknown) {
  if (!isObject(value)) invalid('settings');
  const stringKeys = ['name', 'focusBg'] as const;
  stringKeys.forEach((key) => stringField(value[key], `settings.${key}`));
  const numberKeys = ['focusMin', 'shortMin', 'longMin', 'longEvery', 'dailyGoalMin', 'superBgOpacity', 'masterVolume', 'alarmVolume', 'countdownMin'] as const;
  numberKeys.forEach((key) => numberField(value[key], `settings.${key}`));
  const booleanKeys = ['autoStartBreaks', 'autoStartFocus', 'notifications', 'alarmSound', 'warnBeforeEnd', 'askIntention', 'askReflection', 'openFocusOnStart', 'miniTimer', 'reducedMotion', 'soundsOnlyDuringFocus'] as const;
  booleanKeys.forEach((key) => booleanField(value[key], `settings.${key}`));
  if (value.theme !== 'light' && value.theme !== 'dark' && value.theme !== 'system') invalid('settings.theme');
  if (value.accent !== 'tomato' && value.accent !== 'forest' && value.accent !== 'ocean' && value.accent !== 'violet') invalid('settings.accent');
  if (value.weekStartsOn !== 0 && value.weekStartsOn !== 1) invalid('settings.weekStartsOn');
  if (!['auto', 'spring', 'summer', 'monsoon', 'autumn', 'winter'].includes(value.season)) invalid('settings.season');
  recordField(value.mix, 'settings.mix', (item) => typeof item === 'number' && Number.isFinite(item));
  arrayField(value.soundPresets, 'settings.soundPresets', (item, index) => {
    if (!isObject(item)) invalid(`settings.soundPresets[${index}]`);
    stringField(item.name, `settings.soundPresets[${index}].name`);
    recordField(item.mix, `settings.soundPresets[${index}].mix`, (mix) => typeof mix === 'number' && Number.isFinite(mix));
    return item;
  });
}

function validateSnapshotArrays(value: Record<string, any>) {
  if (value.projects !== undefined) arrayField(value.projects, 'projects', (item, index) => {
    if (!isObject(item)) invalid(`projects[${index}]`);
    ['id', 'name', 'color'].forEach((key) => stringField(item[key], `projects[${index}].${key}`));
    if (item.kind !== 'subject' && item.kind !== 'project') invalid(`projects[${index}].kind`);
    return item;
  });
  if (value.tasks !== undefined) arrayField(value.tasks, 'tasks', (item, index) => {
    if (!isObject(item)) invalid(`tasks[${index}]`);
    ['id', 'title', 'note', 'projectId'].forEach((key) => stringField(item[key], `tasks[${index}].${key}`));
    stringArrayField(item.tags, `tasks[${index}].tags`);
    if (!['red', 'yellow', 'green', 'none'].includes(item.priority)) invalid(`tasks[${index}].priority`);
    nullableStringField(item.dueDate, `tasks[${index}].dueDate`);
    numberField(item.estPomos, `tasks[${index}].estPomos`);
    if (item.status !== 'todo' && item.status !== 'done') invalid(`tasks[${index}].status`);
    arrayField(item.subtasks, `tasks[${index}].subtasks`, (subtask, subIndex) => {
      if (!isObject(subtask)) invalid(`tasks[${index}].subtasks[${subIndex}]`);
      stringField(subtask.id, `tasks[${index}].subtasks[${subIndex}].id`);
      stringField(subtask.title, `tasks[${index}].subtasks[${subIndex}].title`);
      booleanField(subtask.done, `tasks[${index}].subtasks[${subIndex}].done`);
      return subtask;
    });
    if (!['none', 'daily', 'weekdays', 'weekly', 'monthly'].includes(item.repeat)) invalid(`tasks[${index}].repeat`);
    nullableStringField(item.reminder, `tasks[${index}].reminder`);
    stringArrayField(item.links, `tasks[${index}].links`);
    if (item.reminded !== undefined) booleanField(item.reminded, `tasks[${index}].reminded`);
    if (item.location !== undefined) stringField(item.location, `tasks[${index}].location`);
    numberField(item.createdAt, `tasks[${index}].createdAt`);
    if (item.completedAt !== undefined) numberField(item.completedAt, `tasks[${index}].completedAt`);
    if (item.examId !== undefined) stringField(item.examId, `tasks[${index}].examId`);
    return item;
  });
  if (value.sessions !== undefined) arrayField(value.sessions, 'sessions', (item, index) => {
    if (!isObject(item)) invalid(`sessions[${index}]`);
    stringField(item.id, `sessions[${index}].id`);
    nullableStringField(item.taskId, `sessions[${index}].taskId`);
    nullableStringField(item.projectId, `sessions[${index}].projectId`);
    ['start', 'end', 'plannedMin', 'focusMin'].forEach((key) => numberField(item[key], `sessions[${index}].${key}`));
    if (!['pomodoro', 'stopwatch', 'countdown', 'manual'].includes(item.kind)) invalid(`sessions[${index}].kind`);
    if (item.status !== 'completed' && item.status !== 'abandoned') invalid(`sessions[${index}].status`);
    stringArrayField(item.distractions, `sessions[${index}].distractions`);
    return item;
  });
  if (value.cards !== undefined) arrayField(value.cards, 'cards', (item, index) => {
    if (!isObject(item)) invalid(`cards[${index}]`);
    stringField(item.id, `cards[${index}].id`); nullableStringField(item.projectId, `cards[${index}].projectId`);
    ['question', 'answer', 'due'].forEach((key) => stringField(item[key], `cards[${index}].${key}`));
    ['interval', 'reps', 'lapses', 'createdAt'].forEach((key) => numberField(item[key], `cards[${index}].${key}`));
    return item;
  });
  if (value.mistakes !== undefined) arrayField(value.mistakes, 'mistakes', (item, index) => {
    if (!isObject(item)) invalid(`mistakes[${index}]`);
    ['id', 'question', 'approach', 'type', 'reviewDate'].forEach((key) => stringField(item[key], `mistakes[${index}].${key}`));
    nullableStringField(item.projectId, `mistakes[${index}].projectId`); booleanField(item.resolved, `mistakes[${index}].resolved`); numberField(item.createdAt, `mistakes[${index}].createdAt`);
    return item;
  });
  if (value.exams !== undefined) arrayField(value.exams, 'exams', (item, index) => {
    if (!isObject(item)) invalid(`exams[${index}]`);
    ['id', 'title', 'date'].forEach((key) => stringField(item[key], `exams[${index}].${key}`));
    nullableStringField(item.projectId, `exams[${index}].projectId`); stringArrayField(item.topics, `exams[${index}].topics`); numberField(item.createdAt, `exams[${index}].createdAt`);
    return item;
  });
  if (value.habits !== undefined) arrayField(value.habits, 'habits', (item, index) => {
    if (!isObject(item)) invalid(`habits[${index}]`);
    ['id', 'name', 'color'].forEach((key) => stringField(item[key], `habits[${index}].${key}`));
    recordField(item.days, `habits[${index}].days`, (day) => typeof day === 'boolean'); numberField(item.createdAt, `habits[${index}].createdAt`);
    return item;
  });
  if (value.seenBadges !== undefined) stringArrayField(value.seenBadges, 'seenBadges');
}

function validateGarden(value: unknown) {
  if (!isObject(value)) invalid('garden');
  ['drops', 'totalDrops', 'land'].forEach((key) => numberField(value[key], `garden.${key}`));
  recordField(value.inventory, 'garden.inventory', (item) => typeof item === 'number' && Number.isFinite(item));
  arrayField(value.items, 'garden.items', (item, index) => {
    if (!isObject(item)) invalid(`garden.items[${index}]`);
    stringField(item.id, `garden.items[${index}].id`); stringField(item.type, `garden.items[${index}].type`);
    ['x', 'y', 'placedAtPomos'].forEach((key) => numberField(item[key], `garden.items[${index}].${key}`));
    return item;
  });
}

/** Validate and fill backward-compatible defaults before any cloud payload is imported. */
export function validateStudySnapshot(value: unknown): StudySnapshot {
  if (!isObject(value)) throw new Error('Cloud progress is not an object.');
  const required = ['settings', 'projects', 'tasks', 'sessions', 'cards', 'mistakes', 'exams', 'habits', 'garden', 'xp', 'reviews', 'restDays', 'seenBadges'];
  for (const key of required) {
    if (value[key] === undefined) throw new Error(`Cloud progress is incomplete (${key} missing). Local progress was not replaced.`);
  }
  if (value.settings !== undefined) validateSettings(value.settings);
  validateSnapshotArrays(value);
  if (value.garden !== undefined) validateGarden(value.garden);
  if (value.restDays !== undefined) recordField(value.restDays, 'restDays', (item) => typeof item === 'boolean');
  if (value.xp !== undefined) numberField(value.xp, 'xp');
  if (value.reviews !== undefined) numberField(value.reviews, 'reviews');
  const current = getStudySnapshot();
  return {
    settings: { ...current.settings, ...(value.settings || {}) },
    projects: Array.isArray(value.projects) ? value.projects : [],
    tasks: Array.isArray(value.tasks) ? value.tasks : [],
    sessions: Array.isArray(value.sessions) ? value.sessions : [],
    cards: Array.isArray(value.cards) ? value.cards : [],
    mistakes: Array.isArray(value.mistakes) ? value.mistakes : [],
    exams: Array.isArray(value.exams) ? value.exams : [],
    habits: Array.isArray(value.habits) ? value.habits : [],
    garden: (value.garden || current.garden) as StudySnapshot['garden'],
    xp: typeof value.xp === 'number' ? value.xp : 0,
    reviews: typeof value.reviews === 'number' ? value.reviews : 0,
    restDays: (value.restDays || {}) as Record<string, boolean>,
    seenBadges: Array.isArray(value.seenBadges) ? value.seenBadges : [],
  };
}

function activeMetadata(): CloudSyncMetadata | null {
  const user = cloudState.user;
  if (cloudState.status === 'needs-choice') return null;
  if (!user) return null;
  const status = cloudState as CloudState & { metadata?: Record<string, CloudSyncMetadata> };
  void status;
  // Metadata is refreshed into this private cache by refreshStatus.
  return metadataCache[user.id] || null;
}
const metadataCache: Record<string, CloudSyncMetadata> = {};

function statusFromMetadata(status: CloudStatus) {
  Object.keys(metadataCache).forEach((key) => delete metadataCache[key]);
  Object.assign(metadataCache, status.syncMetadata || {});
  const meta = status.user ? metadataCache[status.user.id] : null;
  if (!status.configured) return 'notconfigured' as const;
  if (!status.connected) return 'notconfigured' as const;
  // Persisted consent and its exact baseline safely survive ordinary restarts
  // and network reconnection. A newly authorized token clears this metadata.
  if (meta?.enabled) return 'connected' as const;
  return meta ? 'unsynced' as const : 'needs-choice' as const;
}

async function loadRemoteForChoice(d: ReturnType<typeof requireDesktop>, context: CloudOperationContext, errorPrefix = '') {
  assertCurrentContext(context);
  const remote = await d.cloudGetProgress();
  assertCurrentContext(context);
  const snapshot = remote.payload === null ? null : validateStudySnapshot(remote.payload);
  assertCurrentContext(context);
  setCloudState({ remoteChoice: { ...remote, payload: snapshot }, status: 'needs-choice', error: errorPrefix || null });
  return remote;
}

export async function refreshCloudStatus() {
  if (cloudResetInProgress) return null;
  const d = desktop();
  if (!d) {
    setCloudState({ available: false, status: 'offline', error: 'Use the StudyFlow desktop app for optional account sync. This browser preview remains local-only.' });
    return null;
  }
  const requestContext = captureCloudContext();
  try {
    const status = await d.cloudGetStatus();
    if (requestContext.generation !== cloudGeneration || requestContext.serviceOrigin !== cloudState.serviceOrigin) return null;
    if (requestContext.serviceOrigin !== status.serviceOrigin || requestContext.accountId !== (status.user?.id || null)) cloudGeneration += 1;
    const nextStatus = statusFromMetadata(status);
    setCloudState({
      available: true,
      configured: status.configured,
      serviceOrigin: status.serviceOrigin,
      user: status.user,
      deviceId: status.deviceId,
      status: nextStatus,
      error: null,
      credentialWarning: status.credentialPersistenceWarning,
      lastSync: status.user ? metadataCache[status.user.id]?.lastSyncedAt || null : null,
    });
    if (status.user && nextStatus === 'needs-choice') await loadRemoteForChoice(d, captureCloudContext());
    else if (status.user && nextStatus === 'connected') void syncNow();
    return status;
  } catch (error) {
    if (!handleAuthFailure(error)) setCloudState({ status: 'offline', error: errorMessage(error) });
    return null;
  }
}

export async function setServiceOrigin(origin: string) {
  const d = requireDesktop();
  cloudGeneration += 1;
  const operationGeneration = cloudGeneration;
  try {
    const status = await d.cloudSetServiceOrigin(origin.trim());
    if (operationGeneration !== cloudGeneration) return status;
    Object.keys(metadataCache).forEach((key) => delete metadataCache[key]);
    setCloudState({ configured: status.configured, serviceOrigin: status.serviceOrigin, user: status.user, deviceId: status.deviceId, status: status.configured ? 'notconfigured' : 'notconfigured', error: null, credentialWarning: status.credentialPersistenceWarning, remoteChoice: null, conflictRemote: null });
    return status;
  } catch (error) {
    setCloudState({ error: errorMessage(error) });
    throw error;
  }
}

export async function startDeviceAuthorization() {
  const d = requireDesktop();
  try {
    const started = await d.cloudStartDevice();
    setCloudState({ deviceStart: started, devicePolling: false, error: null });
    return started;
  } catch (error) {
    setCloudState({ error: errorMessage(error) });
    throw error;
  }
}

export async function pollDeviceAuthorization() {
  if (pollFlight) return pollFlight;
  const d = requireDesktop();
  const context = captureCloudContext();
  pollFlight = d.cloudPollDevice().then(async (result) => {
    assertCurrentContext(context, false);
    if (result.status === 'approved') {
      cloudGeneration += 1;
      await refreshCloudStatus();
      setCloudState({ deviceStart: null, devicePolling: false, error: null, credentialWarning: result.credentialPersistenceWarning || cloudState.credentialWarning });
    }
    return result;
  }).catch((error) => {
    if ((error as { code?: string }).code === 'STALE_CLOUD_OPERATION') throw error;
    const message = errorMessage(error);
    setCloudState({ devicePolling: false, deviceStart: /expired|no device authorization/i.test(message) ? null : cloudState.deviceStart, error: message });
    throw error;
  }).finally(() => { pollFlight = null; });
  setCloudState({ devicePolling: true });
  return pollFlight;
}

export async function openCloudPortal(kind: 'verification' | 'security') {
  const d = requireDesktop();
  if (kind === 'verification' && !cloudState.deviceStart) return;
  await d.cloudOpenPortal(kind, cloudState.deviceStart?.verificationUri);
}

export async function reviewInitialSync() {
  const d = requireDesktop();
  if (!cloudState.user) throw new Error('Cloud account is not connected.');
  const context = captureCloudContext();
  try {
    await loadRemoteForChoice(d, context);
  } catch (error) {
    if (!contextIsCurrent(context)) return;
    if (!handleAuthFailure(error)) setCloudState({ error: errorMessage(error) });
    throw error;
  }
}

async function saveMetadata(metadata: CloudSyncMetadata, context = captureCloudContext()) {
  const d = requireDesktop();
  assertCurrentContext(context);
  const saved = await d.cloudSetSyncMetadata(metadata.accountId, metadata);
  assertCurrentContext(context);
  metadataCache[metadata.accountId] = saved;
  setCloudState({ lastSync: saved.lastSyncedAt, status: saved.enabled ? 'synced' : 'unsynced', error: null });
  return saved;
}

function timerActive() { return useTimer.getState().status !== 'idle'; }

async function backupBeforeReplacement(context: CloudOperationContext) {
  const d = requireDesktop();
  assertCurrentContext(context);
  const backup = await d.cloudBackupJSON(exportJSON(), 'before-cloud-replacement');
  assertCurrentContext(context);
  setCloudState({ backupPath: backup.path });
  return backup.path;
}

function applySnapshot(snapshot: StudySnapshot) {
  useApp.getState().importData(snapshot);
}

async function applyRemote(remote: CloudProgress, baseMetadata: CloudSyncMetadata, enabled: boolean, context = captureCloudContext()) {
  assertCurrentContext(context);
  if (timerActive()) throw new Error('Pause the active focus timer before replacing this laptop with cloud progress.');
  if (remote.payload === null) throw new Error('The cloud service returned no progress payload.');
  const snapshot = validateStudySnapshot(remote.payload);
  const captureHash = fingerprintSnapshot(getStudySnapshot());
  const backupPath = await backupBeforeReplacement(context);
  assertCurrentContext(context);
  if (captureHash !== fingerprintSnapshot(getStudySnapshot())) throw new Error('Local progress changed during backup; cloud replacement was cancelled.');
  assertCurrentContext(context);
  applySnapshot(snapshot);
  assertCurrentContext(context);
  const accountId = baseMetadata.accountId;
  const afterHash = fingerprintSnapshot(getStudySnapshot());
  await saveMetadata({ accountId, localHash: afterHash, baseRevision: remote.revision, enabled, lastSyncedAt: new Date().toISOString() }, context);
  assertCurrentContext(context);
  setCloudState({ backupPath, remoteChoice: null, conflictRemote: null, status: enabled ? 'synced' : 'unsynced' });
}

export async function chooseInitialSync(choice: InitialSyncChoice) {
  const d = requireDesktop();
  const user = cloudState.user;
  const remote = cloudState.remoteChoice;
  if (!user || !remote) throw new Error('Cloud account is not ready for the first sync decision.');
  const local = getStudySnapshot();
  const accountId = user.id;
  const context = captureCloudContext();
  try {
    if (choice === 'download') {
      await applyRemote(remote, { accountId, localHash: '', baseRevision: remote.revision, enabled: true, lastSyncedAt: null }, true, context);
    } else if (choice === 'keep') {
      await saveMetadata({ accountId, localHash: fingerprintSnapshot(local), baseRevision: remote.revision, enabled: false, lastSyncedAt: null }, context);
      setCloudState({ remoteChoice: null, status: 'unsynced', error: null });
    } else {
      assertCurrentContext(context);
      const result = await d.cloudPutProgress(remote.revision, local);
      assertCurrentContext(context);
      await saveMetadata({ accountId, localHash: fingerprintSnapshot(local), baseRevision: result.revision, enabled: true, lastSyncedAt: new Date().toISOString() }, context);
      setCloudState({ remoteChoice: null, status: 'synced', error: null });
    }
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === 'CONFLICT' || (error as { status?: number }).status === 409) {
      try {
        const latest = await loadRemoteForChoice(d, context, 'Cloud progress changed while you were choosing. Review the latest copy before syncing.');
        const latestSnapshot = latest.payload === null ? null : validateStudySnapshot(latest.payload);
        setCloudState({ conflictRemote: { ...latest, payload: latestSnapshot } });
      } catch (reloadError) {
        if (!contextIsCurrent(context)) return;
        setCloudState({ status: 'needs-choice', error: `Cloud progress changed while you were choosing. ${errorMessage(reloadError)}` });
      }
    } else if (code !== 'STALE_CLOUD_OPERATION') setCloudState({ error: errorMessage(error) });
    throw error;
  }
}

function handleAuthFailure(error: unknown) {
  const message = 'Cloud access was revoked or expired. Local progress is unchanged; reconnect to resume sync.';
  if ((error as { code?: string }).code === 'UNAUTHORIZED' || /401|revoked|expired/i.test(errorMessage(error))) {
    cloudGeneration += 1;
    setCloudState({ user: null, deviceId: null, status: 'offline', error: message });
    return true;
  }
  return false;
}

async function syncInternal() {
  if (cloudResetInProgress) return;
  if (cloudState.status === 'conflict' || cloudState.status === 'needs-choice' || !cloudState.user) return;
  const meta = activeMetadata();
  if (!meta?.enabled) return;
  const d = requireDesktop();
  const context = captureCloudContext();
  if (timerActive()) return;
  setCloudState({ status: 'syncing', error: null });
  try {
    const capture = getStudySnapshot();
    const captureHash = fingerprintSnapshot(capture);
    const remote = await d.cloudGetProgress();
    assertCurrentContext(context);
    const localNowHash = fingerprintSnapshot(getStudySnapshot());
    const localChanged = localNowHash !== meta.localHash;
    const remoteChanged = remote.revision !== meta.baseRevision;
    if (!localChanged && !remoteChanged) {
      await saveMetadata({ ...meta, lastSyncedAt: meta.lastSyncedAt || new Date().toISOString() }, context);
      return;
    }
    if (remoteChanged && !localChanged) {
      if (remote.payload === null) throw new Error('The cloud service returned no progress payload.');
      const safeRemote = validateStudySnapshot(remote.payload);
      if (fingerprintSnapshot(getStudySnapshot()) !== localNowHash) throw new Error('Local progress changed during cloud read; nothing was replaced.');
      const backupPath = await backupBeforeReplacement(context);
      assertCurrentContext(context);
      if (fingerprintSnapshot(getStudySnapshot()) !== localNowHash) throw new Error('Local progress changed during backup; nothing was replaced.');
      applySnapshot(safeRemote);
      const afterHash = fingerprintSnapshot(getStudySnapshot());
      await saveMetadata({ ...meta, localHash: afterHash, baseRevision: remote.revision, enabled: true, lastSyncedAt: new Date().toISOString() }, context);
      assertCurrentContext(context);
      setCloudState({ backupPath, status: 'synced' });
      return;
    }
    if (localChanged && !remoteChanged) {
      // A local edit landed while the GET was in flight. Never upload the older
      // captured payload; the store subscription will queue a fresh pass.
      if (captureHash !== localNowHash) {
        syncQueued = true;
        setCloudState({ status: 'connected' });
        return;
      }
      assertCurrentContext(context);
      const result = await d.cloudPutProgress(meta.baseRevision, capture);
      assertCurrentContext(context);
      if (fingerprintSnapshot(getStudySnapshot()) !== captureHash) {
        syncQueued = true;
      }
      await saveMetadata({ ...meta, localHash: fingerprintSnapshot(capture), baseRevision: result.revision, enabled: true, lastSyncedAt: new Date().toISOString() }, context);
      setCloudState({ status: 'synced' });
      return;
    }
    const conflictSnapshot = remote.payload === null ? null : validateStudySnapshot(remote.payload);
    setCloudState({ status: 'conflict', conflictRemote: { ...remote, payload: conflictSnapshot }, error: 'This laptop and the cloud both changed. Choose which copy to keep.' });
  } catch (error) {
    if ((error as { code?: string }).code === 'CONFLICT' || (error as { status?: number }).status === 409) {
      try {
        const latest = await loadRemoteForChoice(d, context);
        const latestSnapshot = latest.payload === null ? null : validateStudySnapshot(latest.payload);
        if (contextIsCurrent(context)) setCloudState({ status: 'conflict', conflictRemote: { ...latest, payload: latestSnapshot }, error: 'Cloud progress changed during sync. Choose which copy to keep.' });
      } catch (reloadError) {
        if (contextIsCurrent(context)) setCloudState({ status: 'conflict', error: `Cloud progress changed during sync. ${errorMessage(reloadError)}` });
      }
      return;
    }
    if ((error as { code?: string }).code === 'STALE_CLOUD_OPERATION') return;
    if (!contextIsCurrent(context)) return;
    if (handleAuthFailure(error)) return;
    setCloudState({ status: navigator.onLine === false ? 'offline' : 'connected', error: errorMessage(error) });
  }
}

export async function syncNow() {
  if (syncFlight) { syncQueued = true; return syncFlight; }
  syncFlight = syncInternal().finally(() => {
    syncFlight = null;
    if (syncQueued) { syncQueued = false; void syncNow(); }
  });
  return syncFlight;
}

export async function resolveConflict(choice: ConflictChoice) {
  const d = requireDesktop();
  const meta = activeMetadata();
  const user = cloudState.user;
  if (!meta || !user) throw new Error('Cloud account is not connected.');
  const context = captureCloudContext();
  if (timerActive() && choice === 'use-cloud') throw new Error('Pause the active focus timer before using the cloud copy.');
  try {
    const latest = await d.cloudGetProgress();
    assertCurrentContext(context);
    if (choice === 'keep-local') {
      const local = getStudySnapshot();
      assertCurrentContext(context);
      const result = await d.cloudPutProgress(latest.revision, local);
      assertCurrentContext(context);
      await saveMetadata({ ...meta, localHash: fingerprintSnapshot(local), baseRevision: result.revision, enabled: true, lastSyncedAt: new Date().toISOString() }, context);
      setCloudState({ conflictRemote: null, status: 'synced', error: null });
    } else {
      await applyRemote(latest, meta, true, context);
    }
  } catch (error) {
    if ((error as { code?: string }).code === 'STALE_CLOUD_OPERATION') return;
    if (!contextIsCurrent(context)) return;
    if (handleAuthFailure(error)) return;
    setCloudState({ status: 'conflict', error: errorMessage(error) });
    throw error;
  }
}

export async function disconnectCloud() {
  const d = requireDesktop();
  cloudGeneration += 1;
  const operationGeneration = cloudGeneration;
  await d.cloudDisconnect();
  if (operationGeneration !== cloudGeneration) return;
  Object.keys(metadataCache).forEach((key) => delete metadataCache[key]);
  setCloudState({ user: null, deviceId: null, status: cloudState.configured ? 'notconfigured' : 'notconfigured', error: null, remoteChoice: null, conflictRemote: null, lastSync: null, credentialWarning: null });
}

/** Detach before a destructive local reset; never upload the freshly empty snapshot. */
export async function detachCloudForReset(clearOrigin: boolean) {
  cloudResetInProgress = true;
  cloudGeneration += 1;
  if (syncTimer !== null) window.clearTimeout(syncTimer);
  syncTimer = null;
  syncQueued = false;
  Object.keys(metadataCache).forEach((key) => delete metadataCache[key]);
  setCloudState({ user: null, deviceId: null, status: 'notconfigured', error: null,
    deviceStart: null, devicePolling: false, remoteChoice: null, conflictRemote: null,
    lastSync: null, credentialWarning: null, backupPath: null });
  const d = desktop();
  if (!d) { cloudResetInProgress = false; return; }
  try {
    await d.cloudDisconnect(); // Clears local credentials even when remote revocation is offline.
    if (clearOrigin) {
      await d.cloudSetServiceOrigin('');
      setCloudState({ configured: false, serviceOrigin: '' });
    }
  } finally {
    cloudResetInProgress = false;
  }
}

function scheduleSync() {
  if (syncTimer !== null) window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => { syncTimer = null; void syncNow(); }, 3000);
}

export function initializeCloudSync() {
  if (initialized) return () => undefined;
  initialized = true;
  void refreshCloudStatus();
  stopStoreSubscription = useApp.subscribe(() => {
    if (activeMetadata()?.enabled) scheduleSync();
  });
  const onOnline = () => { void refreshCloudStatus().then(() => void syncNow()); };
  window.addEventListener('online', onOnline);
  reconnectTimer = window.setInterval(() => {
    if (navigator.onLine !== false && cloudState.user && activeMetadata()?.enabled) void syncNow();
  }, 30_000);
  return () => {
    stopStoreSubscription?.();
    stopStoreSubscription = null;
    window.removeEventListener('online', onOnline);
    if (syncTimer !== null) window.clearTimeout(syncTimer);
    if (reconnectTimer !== null) window.clearInterval(reconnectTimer);
    syncTimer = null;
    reconnectTimer = null;
    initialized = false;
  };
}

export function setDevicePolling(polling: boolean) { setCloudState({ devicePolling: polling }); }
