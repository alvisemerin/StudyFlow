'use strict';

const {
  app,
  ipcMain,
  safeStorage,
  shell,
} = require('electron');
const fs = require('fs');
const path = require('path');
const { fileURLToPath } = require('url');

const REQUEST_TIMEOUT_MS = 15_000;
const STATE_FILE = 'studyflow-cloud.json';
const BACKUP_DIR = 'backups';
const DEV_URL = process.env.VITE_DEV_SERVER_URL || (process.argv.includes('--dev') ? 'http://localhost:5173' : undefined);
const ALLOW_HTTP_LOCALHOST = process.env.STUDYFLOW_ALLOW_HTTP_LOCALHOST === '1' || !app.isPackaged;

let state = null;
let stateLoaded = false;
let sessionToken = null;
let pendingAuthorization = null;
let authorizationGeneration = 0;

function emptyState() {
  return {
    serviceOrigin: '',
    user: null,
    deviceId: null,
    encryptedToken: null,
    syncMetadata: {},
  };
}

function statePath() {
  return path.join(app.getPath('userData'), STATE_FILE);
}

function ensureStateLoaded() {
  if (stateLoaded) return;
  stateLoaded = true;
  state = emptyState();
  try {
    const parsed = JSON.parse(fs.readFileSync(statePath(), 'utf8'));
    if (parsed && typeof parsed === 'object') {
      state = {
        ...emptyState(),
        ...parsed,
        syncMetadata: parsed.syncMetadata && typeof parsed.syncMetadata === 'object' ? parsed.syncMetadata : {},
      };
    }
  } catch (_) {
    // First run or an unreadable/old file. Keep the in-memory defaults.
  }
  if (state.encryptedToken) {
    try {
      if (!canPersistCredential()) {
        state.credentialPersistenceWarning = credentialPersistenceWarning();
      } else {
        sessionToken = safeStorage.decryptString(Buffer.from(state.encryptedToken, 'base64'));
      }
    } catch (_) {
      // Never treat an encrypted credential as plaintext if decryption fails.
      sessionToken = null;
      state.encryptedToken = null;
    }
  }
}

function linuxBasicText() {
  if (process.platform !== 'linux' || typeof safeStorage.getSelectedStorageBackend !== 'function') return false;
  try {
    return safeStorage.getSelectedStorageBackend() === 'basic_text';
  } catch (_) {
    return false;
  }
}

function canPersistCredential() {
  try {
    return !linuxBasicText() && !!safeStorage.isEncryptionAvailable();
  } catch (_) {
    return false;
  }
}

function credentialPersistenceWarning() {
  if (linuxBasicText()) return 'Linux safe storage is using basic_text, so the device credential will remain in memory for this session only. Reconnect after restarting.';
  return 'The operating system secure storage is unavailable, so the device credential will remain in memory for this session only. Reconnect after restarting.';
}

function saveState() {
  ensureStateLoaded();
  const serializable = { ...state };
  if (sessionToken) {
    if (canPersistCredential()) {
      try {
        serializable.encryptedToken = safeStorage.encryptString(sessionToken).toString('base64');
        delete serializable.credentialPersistenceWarning;
        state.encryptedToken = serializable.encryptedToken;
        delete state.credentialPersistenceWarning;
      } catch (_) {
        serializable.encryptedToken = null;
        serializable.credentialPersistenceWarning = credentialPersistenceWarning();
        state.encryptedToken = null;
        state.credentialPersistenceWarning = serializable.credentialPersistenceWarning;
      }
    } else {
      // Intentionally do not write a plaintext fallback.
      serializable.encryptedToken = null;
      serializable.credentialPersistenceWarning = credentialPersistenceWarning();
      state.encryptedToken = null;
      state.credentialPersistenceWarning = serializable.credentialPersistenceWarning;
    }
  } else {
    serializable.encryptedToken = null;
    delete serializable.credentialPersistenceWarning;
    state.encryptedToken = null;
    delete state.credentialPersistenceWarning;
  }
  const dir = path.dirname(statePath());
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmp = `${statePath()}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(serializable), { mode: 0o600 });
  fs.renameSync(tmp, statePath());
  try { fs.chmodSync(statePath(), 0o600); } catch (_) { /* best effort */ }
}

function normalizeServiceOrigin(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  let parsed;
  try { parsed = new URL(raw); } catch (_) { throw new Error('Enter a valid service origin URL.'); }
  if (parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== '/') {
    throw new Error('Use only the service origin, for example https://study.example.com.');
  }
  const hostname = parsed.hostname.toLowerCase();
  const local = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && local && ALLOW_HTTP_LOCALHOST)) {
    throw new Error('The service must use HTTPS. HTTP is allowed only for explicit localhost development tests.');
  }
  return parsed.origin;
}

function serviceBase() {
  ensureStateLoaded();
  if (!state.serviceOrigin) throw new Error('Service activation required. Paste the published portal URL first.');
  return `${state.serviceOrigin}/api/cloud`;
}

function apiUrl(route) {
  return `${serviceBase()}${route.startsWith('/') ? route : `/${route}`}`;
}

async function request(route, options = {}, { auth = true } = {}) {
  const url = apiUrl(route);
  const headers = { Accept: 'application/json', ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  if (auth) {
    ensureStateLoaded();
    if (!sessionToken) throw new Error('Not connected to a StudyFlow account.');
    headers.Authorization = `Bearer ${sessionToken}`;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(url, { ...options, headers, signal: controller.signal, redirect: 'error' });
  } catch (error) {
    if (error && error.name === 'AbortError') throw new Error('Cloud service request timed out.');
    throw new Error('Cloud service is unavailable. Check your connection and service URL.');
  } finally {
    clearTimeout(timeout);
  }
  let body = null;
  try { body = await response.json(); } catch (_) { /* empty response */ }
  if (!response.ok) {
    const err = new Error(body?.message || body?.error || `Cloud service returned HTTP ${response.status}.`);
    err.status = response.status;
    err.body = body;
    throw err;
  }
  return body;
}

function senderAllowed(event) {
  const frame = event && event.senderFrame;
  if (!frame || (frame.parent !== null && frame.parent !== undefined)) return false;
  const url = frame.url || '';
  if (!url) return false;
  if (DEV_URL) {
    try {
      const expected = new URL(DEV_URL);
      const actual = new URL(url);
      if (actual.origin === expected.origin && actual.pathname === expected.pathname && !actual.search) return true;
    } catch (_) { /* continue to file validation */ }
  }
  try {
    const actual = new URL(url);
    const expectedPath = path.join(app.getAppPath(), 'dist', 'index.html');
    if (actual.protocol !== 'file:' || actual.search || actual.hash) return false;
    const actualPath = fileURLToPath(actual);
    return path.resolve(actualPath) === path.resolve(expectedPath);
  } catch (_) {
    return false;
  }
}

function ensureSender(event) {
  if (!senderAllowed(event)) {
    const error = new Error('Cloud IPC is available only to the StudyFlow application frame.');
    error.code = 'FORBIDDEN_SENDER';
    throw error;
  }
}

function publicStatus() {
  ensureStateLoaded();
  return {
    configured: !!state.serviceOrigin,
    serviceOrigin: state.serviceOrigin || '',
    user: state.user || null,
    deviceId: state.deviceId || null,
    connected: !!sessionToken && !!state.user,
    credentialPersistenceWarning: state.credentialPersistenceWarning || null,
    syncMetadata: state.syncMetadata || {},
  };
}

function publicError(error) {
  return {
    code: error?.code || (error?.status === 401 ? 'UNAUTHORIZED' : error?.status === 409 ? 'CONFLICT' : 'CLOUD_ERROR'),
    status: error?.status || 0,
    message: error?.message || 'Cloud service error',
  };
}

function assertStartResponse(body) {
  if (!body || typeof body.deviceCode !== 'string' || typeof body.pollSecret !== 'string' || typeof body.userCode !== 'string' || typeof body.verificationUri !== 'string') {
    throw new Error('Cloud service returned an invalid device authorization response.');
  }
  return {
    deviceCode: body.deviceCode,
    userCode: body.userCode,
    verificationUri: body.verificationUri,
    expiresAt: body.expiresAt || null,
    interval: Math.max(5, Number(body.interval) || 5),
  };
}

async function startDevice() {
  const generation = authorizationGeneration;
  const body = await request('/devices/start', {
    method: 'POST',
    body: JSON.stringify({ name: 'StudyFlow desktop', platform: process.platform }),
  }, { auth: false });
  if (generation !== authorizationGeneration) throw new Error('Device authorization was cancelled.');
  const result = assertStartResponse(body);
  pendingAuthorization = {
    deviceCode: body.deviceCode,
    pollSecret: body.pollSecret,
    expiresAt: body.expiresAt ? new Date(body.expiresAt).getTime() : Date.now() + 10 * 60 * 1000,
  };
  return result;
}

async function pollDevice() {
  if (!pendingAuthorization) throw new Error('No device authorization is in progress.');
  if (Date.now() >= pendingAuthorization.expiresAt) {
    pendingAuthorization = null;
    throw new Error('Device authorization expired. Start again.');
  }
  const pending = pendingAuthorization;
  const generation = authorizationGeneration;
  const body = await request('/devices/poll', {
    method: 'POST',
    body: JSON.stringify({ deviceCode: pending.deviceCode, pollSecret: pending.pollSecret }),
  }, { auth: false });
  if (generation !== authorizationGeneration) throw new Error('Device authorization was cancelled.');
  if (!body || (body.status !== 'pending' && body.status !== 'approved')) throw new Error('Cloud service returned an invalid authorization status.');
  if (body.status === 'pending') return { status: 'pending' };
  if (typeof body.token !== 'string' || !body.user || (typeof body.user.id !== 'string' && typeof body.user.id !== 'number')) throw new Error('Cloud service returned an incomplete approved account.');
  sessionToken = body.token;
  const previousAccountId = state.user?.id ? String(state.user.id) : null;
  state.user = { id: String(body.user.id), email: String(body.user.email || ''), name: String(body.user.name || '') };
  state.deviceId = body.deviceId ? String(body.deviceId) : null;
  if (previousAccountId && previousAccountId !== state.user.id) {
    // An account switch must not inherit either account's previous enablement.
    // Local StudyFlow data is deliberately untouched; the renderer will ask
    // which copy to use before it can write to the new account.
    state.syncMetadata = {};
  }
  // New authorization, even for the same account, needs an explicit first-sync choice.
  delete state.syncMetadata[state.user.id];
  state.credentialPersistenceWarning = null;
  pendingAuthorization = null;
  saveState();
  return { status: 'approved', user: state.user, deviceId: state.deviceId, credentialPersistenceWarning: state.credentialPersistenceWarning || null };
}

function verificationUrl(verificationUri) {
  ensureStateLoaded();
  const parsed = new URL(String(verificationUri || ''), `${state.serviceOrigin}/`);
  if (parsed.origin !== state.serviceOrigin || parsed.pathname !== '/connect') throw new Error('Cloud service returned an unsafe verification path.');
  return parsed.toString();
}

async function openPortal(kind, verificationUri) {
  ensureStateLoaded();
  const pathName = kind === 'security' ? '/security' : null;
  const target = pathName ? new URL(pathName, `${state.serviceOrigin}/`).toString() : verificationUrl(verificationUri);
  await shell.openExternal(target);
  return { opened: true };
}

function clearCredential(clearMetadata = false) {
  const accountId = state?.user?.id;
  authorizationGeneration += 1;
  pendingAuthorization = null;
  sessionToken = null;
  state.user = null;
  state.deviceId = null;
  state.encryptedToken = null;
  state.credentialPersistenceWarning = null;
  if (clearMetadata && accountId) delete state.syncMetadata[String(accountId)];
}

async function disconnect() {
  ensureStateLoaded();
  const accountId = state.user?.id;
  let networkError = null;
  if (sessionToken && state.deviceId) {
    try {
      await request(`/devices/${encodeURIComponent(state.deviceId)}`, { method: 'DELETE' });
    } catch (error) {
      networkError = publicError(error);
    }
  }
  clearCredential();
  if (accountId) delete state.syncMetadata[String(accountId)];
  saveState();
  return { ok: true, networkError };
}

function normalizeSyncMetadata(accountId, value) {
  const m = value && typeof value === 'object' ? value : {};
  return {
    accountId: String(accountId),
    localHash: typeof m.localHash === 'string' ? m.localHash : '',
    baseRevision: Number.isFinite(Number(m.baseRevision)) ? Number(m.baseRevision) : 0,
    enabled: !!m.enabled,
    lastSyncedAt: typeof m.lastSyncedAt === 'string' ? m.lastSyncedAt : null,
  };
}

function registerCloudIPC() {
  const guarded = (channel, handler) => {
    ipcMain.handle(channel, async (event, ...args) => {
      try {
        ensureSender(event);
        return { ok: true, value: await handler(...args) };
      } catch (error) {
        return { ok: false, error: publicError(error) };
      }
    });
  };

  guarded('cloud-get-status', () => publicStatus());
  guarded('cloud-set-service-origin', (origin) => {
    ensureStateLoaded();
    const normalized = normalizeServiceOrigin(origin);
    if (normalized !== state.serviceOrigin) {
      clearCredential();
      state.syncMetadata = {};
      state.serviceOrigin = normalized;
      saveState();
    }
    return publicStatus();
  });
  guarded('cloud-start-device', () => startDevice());
  guarded('cloud-poll-device', () => pollDevice());
  guarded('cloud-open-portal', (kind, verificationUri) => openPortal(kind, verificationUri));
  guarded('cloud-get-progress', async () => {
    try { return await request('/progress', { method: 'GET' }); }
    catch (error) {
      if (error.status === 401) { clearCredential(true); saveState(); }
      throw error;
    }
  });
  guarded('cloud-put-progress', async (baseRevision, payload) => {
    try { return await request('/progress', { method: 'PUT', body: JSON.stringify({ baseRevision, payload }) }); }
    catch (error) {
      if (error.status === 401) { clearCredential(true); saveState(); }
      throw error;
    }
  });
  guarded('cloud-disconnect', () => disconnect());
  guarded('cloud-get-sync-metadata', (accountId) => {
    ensureStateLoaded();
    if (!state.user || state.user.id !== String(accountId)) return null;
    return state.syncMetadata[String(accountId)] || null;
  });
  guarded('cloud-set-sync-metadata', (accountId, metadata) => {
    ensureStateLoaded();
    if (!state.user || state.user.id !== String(accountId)) throw new Error('The active cloud account changed.');
    state.syncMetadata[String(accountId)] = normalizeSyncMetadata(accountId, metadata);
    saveState();
    return state.syncMetadata[String(accountId)];
  });
  guarded('cloud-backup-json', (content, label) => {
    const text = String(content || '');
    if (text.length > 50 * 1024 * 1024) throw new Error('Backup is too large to write safely.');
    const dir = path.join(app.getPath('userData'), BACKUP_DIR);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const safeLabel = String(label || 'cloud-replacement').replace(/[^a-z0-9._-]+/gi, '-').slice(0, 60) || 'cloud-replacement';
    const file = path.join(dir, `studyflow-${safeLabel}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(file, text, { mode: 0o600 });
    try { fs.chmodSync(file, 0o600); } catch (_) { /* best effort */ }
    return { path: file };
  });
}

module.exports = {
  registerCloudIPC,
  normalizeServiceOrigin,
  linuxBasicText,
};
