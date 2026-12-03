'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const Module = require('node:module');
const path = require('node:path');
const fs = require('node:fs');

const handlers = new Map();
let exposedAPI = null;
const electronMock = {
  app: {
    isPackaged: false,
    getPath: () => path.join('/tmp', 'studyflow-cloud-test'),
    getAppPath: () => '/tmp/studyflow-app',
  },
  ipcMain: { handle: (name, handler) => handlers.set(name, handler) },
  safeStorage: {
    isEncryptionAvailable: () => true,
    getSelectedStorageBackend: () => 'gnome-libsecret',
    encryptString: (value) => Buffer.from(`encrypted:${value}`),
    decryptString: (value) => String(value).replace(/^encrypted:/, ''),
  },
  shell: { openExternal: async () => undefined },
  contextBridge: { exposeInMainWorld: (_name, api) => { exposedAPI = api; } },
  ipcRenderer: { invoke: async () => ({ ok: true, value: undefined }), on: () => undefined, removeListener: () => undefined },
};
const originalLoad = Module._load;
Module._load = function patched(request, parent, isMain) {
  if (request === 'electron') return electronMock;
  return originalLoad.call(this, request, parent, isMain);
};
fs.rmSync(path.join('/tmp', 'studyflow-cloud-test', 'studyflow-cloud.json'), { force: true });
const cloud = require('../electron/cloud.cjs');
Module._load = originalLoad;

cloud.registerCloudIPC();

test('accepts HTTPS origins and rejects arbitrary paths or insecure remote HTTP', () => {
  assert.equal(cloud.normalizeServiceOrigin('https://study.example.com/'), 'https://study.example.com');
  assert.equal(cloud.normalizeServiceOrigin('http://localhost:5173/'), 'http://localhost:5173');
  assert.throws(() => cloud.normalizeServiceOrigin('https://study.example.com/api/cloud'), /origin/);
  assert.throws(() => cloud.normalizeServiceOrigin('https://study.example.com/?token=x'), /origin/);
  assert.throws(() => cloud.normalizeServiceOrigin('http://study.example.com'), /HTTPS/);
});

test('registers only fixed cloud IPC methods and never a generic request channel', () => {
  const expected = [
    'cloud-get-status', 'cloud-set-service-origin', 'cloud-start-device', 'cloud-poll-device',
    'cloud-open-portal', 'cloud-get-progress', 'cloud-put-progress', 'cloud-disconnect',
    'cloud-get-sync-metadata', 'cloud-set-sync-metadata', 'cloud-backup-json',
  ];
  for (const name of expected) assert.equal(handlers.has(name), true, name);
  assert.equal([...handlers.keys()].some((name) => /request|fetch|http/i.test(name)), false);
});

const mainFrameEvent = { senderFrame: { url: 'file:///tmp/studyflow-app/dist/index.html', parent: null } };
const childFrameEvent = { senderFrame: { url: 'file:///tmp/studyflow-app/dist/index.html', parent: { url: 'file:///tmp/studyflow-app/dist/index.html' } } };

function response(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

test('returns IPC envelopes, preserves 401/409 details, rejects child frames, and forbids redirects', async () => {
  const requests = [];
  const queue = [];
  const oldFetch = global.fetch;
  global.fetch = async (url, options) => {
    requests.push({ url, options });
    return queue.shift();
  };
  try {
    let result = await handlers.get('cloud-set-service-origin')(mainFrameEvent, 'https://study.example.com');
    assert.equal(result.ok, true);
    assert.equal(result.value.serviceOrigin, 'https://study.example.com');

    queue.push(response(200, { deviceCode: 'device-1', pollSecret: 'poll-secret', userCode: 'ABCD-EFGH', verificationUri: '/connect?code=ABCD-EFGH', interval: 5 }));
    result = await handlers.get('cloud-start-device')(mainFrameEvent);
    assert.equal(result.ok, true);
    queue.push(response(200, { status: 'approved', token: 'session-token', user: { id: 'user-1', email: 'u@example.com', name: 'User' }, deviceId: 'device-1' }));
    result = await handlers.get('cloud-poll-device')(mainFrameEvent);
    assert.equal(result.ok, true);

    queue.push(response(401, { message: 'expired token' }));
    result = await handlers.get('cloud-get-progress')(mainFrameEvent);
    assert.deepEqual(result, { ok: false, error: { code: 'UNAUTHORIZED', status: 401, message: 'expired token' } });

    queue.push(response(200, { deviceCode: 'device-2', pollSecret: 'poll-secret-2', userCode: 'IJKL-MNOP', verificationUri: '/connect?code=IJKL-MNOP', interval: 5 }));
    result = await handlers.get('cloud-start-device')(mainFrameEvent);
    assert.equal(result.ok, true);
    queue.push(response(200, { status: 'approved', token: 'session-token-2', user: { id: 'user-1', email: 'u@example.com', name: 'User' }, deviceId: 'device-2' }));
    result = await handlers.get('cloud-poll-device')(mainFrameEvent);
    assert.equal(result.ok, true);

    queue.push(response(409, { message: 'stale revision' }));
    result = await handlers.get('cloud-put-progress')(mainFrameEvent, 1, { projects: [] });
    assert.deepEqual(result, { ok: false, error: { code: 'CONFLICT', status: 409, message: 'stale revision' } });
    assert.equal(requests.at(-1).options.redirect, 'error');

    result = await handlers.get('cloud-get-status')(childFrameEvent);
    assert.deepEqual(result, { ok: false, error: { code: 'FORBIDDEN_SENDER', status: 0, message: 'Cloud IPC is available only to the StudyFlow application frame.' } });
  } finally {
    global.fetch = oldFetch;
  }
});

test('preload unwraps cloud envelopes into errors with safe code and status fields', async () => {
  const preloadPath = require.resolve('../electron/preload.cjs');
  delete require.cache[preloadPath];
  electronMock.ipcRenderer.invoke = async () => ({ ok: false, error: { code: 'CONFLICT', status: 409, message: 'stale revision', body: { token: 'must not leak' } } });
  const previousLoad = Module._load;
  Module._load = function patched(request, parent, isMain) {
    if (request === 'electron') return electronMock;
    return previousLoad.call(this, request, parent, isMain);
  };
  try {
    require(preloadPath);
  } finally {
    Module._load = previousLoad;
  }
  await assert.rejects(exposedAPI.cloudGetProgress(), (error) => {
    assert.equal(error.code, 'CONFLICT');
    assert.equal(error.status, 409);
    assert.equal(error.message, 'stale revision');
    assert.equal('body' in error, false);
    return true;
  });
});
