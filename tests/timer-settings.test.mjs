import './register-ts.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

const storage = new Map([
  ['studyflow-data', JSON.stringify({
    state: { settings: { focusMin: 15, shortMin: 6, longMin: 18, countdownMin: 40 } },
    version: 1,
  })],
  ['studyflow-timer', JSON.stringify({
    state: {
      mode: 'pomodoro', phase: 'focus', status: 'idle', durationMs: 45 * 60000,
      remainingMs: 45 * 60000, endAt: null, phaseStart: null, accumMs: 0,
      resumeAt: null, round: 0, distractions: [], warned: false,
    },
    version: 1,
  })],
]);
const localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
};
globalThis.localStorage = localStorage;
globalThis.window = {
  localStorage,
  studyflow: { isDesktop: true, platform: 'test', notify() {}, flash() {} },
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  addEventListener() {},
  removeEventListener() {},
};

const { useApp } = await import('../src/store/app.ts');
const { useTimer } = await import('../src/store/timer.ts');

function fresh() {
  useApp.getState().resetAll();
  useTimer.getState().reset();
  useApp.getState().updateSettings({ alarmSound: false, notifications: false });
}

test('hydrates an idle timer from current persisted focus settings instead of stale duration', () => {
  const timer = useTimer.getState();
  const app = useApp.getState();
  assert.equal(app.settings.focusMin, 15);
  assert.equal(timer.status, 'idle');
  assert.equal(timer.mode, 'pomodoro');
  assert.equal(timer.phase, 'focus');
  assert.equal(timer.durationMs, 15 * 60000);
  assert.equal(timer.remainingMs, 15 * 60000);
});

test('settings updates and imported/cloud settings immediately sync the matching idle phase', () => {
  fresh();

  useTimer.setState({ mode: 'pomodoro', phase: 'focus', status: 'idle', durationMs: 45 * 60000, remainingMs: 45 * 60000 });
  useApp.getState().updateSettings({ focusMin: 15 });
  assert.equal(useTimer.getState().durationMs, 15 * 60000);
  assert.equal(useTimer.getState().remainingMs, 15 * 60000);

  useTimer.setState({ phase: 'short', status: 'idle', durationMs: 5 * 60000, remainingMs: 5 * 60000 });
  useApp.getState().updateSettings({ shortMin: 8 });
  assert.equal(useTimer.getState().durationMs, 8 * 60000);
  assert.equal(useTimer.getState().remainingMs, 8 * 60000);

  useTimer.setState({ phase: 'long', status: 'idle', durationMs: 15 * 60000, remainingMs: 15 * 60000 });
  useApp.getState().importData({ settings: { longMin: 23 } });
  assert.equal(useTimer.getState().durationMs, 23 * 60000);
  assert.equal(useTimer.getState().remainingMs, 23 * 60000);

  useTimer.setState({ mode: 'countdown', phase: 'focus', status: 'idle', durationMs: 40 * 60000, remainingMs: 40 * 60000 });
  useApp.getState().updateSettings({ countdownMin: 31 });
  assert.equal(useTimer.getState().durationMs, 31 * 60000);
  assert.equal(useTimer.getState().remainingMs, 31 * 60000);
});

test('running and paused timers preserve remaining and planned duration when preferences change', () => {
  fresh();
  useApp.getState().updateSettings({ focusMin: 25, shortMin: 5 });
  useTimer.getState().start();
  const running = useTimer.getState();
  const runningEndAt = running.endAt;
  const runningDuration = running.durationMs;
  const runningRemaining = running.remainingMs;
  useApp.getState().updateSettings({ focusMin: 15 });
  assert.equal(useTimer.getState().status, 'running');
  assert.equal(useTimer.getState().durationMs, runningDuration);
  assert.equal(useTimer.getState().remainingMs, runningRemaining);
  assert.equal(useTimer.getState().endAt, runningEndAt);

  useTimer.getState().pause();
  const paused = useTimer.getState();
  const pausedDuration = paused.durationMs;
  const pausedRemaining = paused.remainingMs;
  useApp.getState().updateSettings({ shortMin: 12 });
  assert.equal(useTimer.getState().status, 'paused');
  assert.equal(useTimer.getState().durationMs, pausedDuration);
  assert.equal(useTimer.getState().remainingMs, pausedRemaining);
});

test('mode changes do not abandon an active session and reset restores current-settings Pomodoro idle state', () => {
  fresh();
  useApp.getState().updateSettings({ focusMin: 19 });
  useTimer.getState().setTask('task-1');
  useTimer.getState().setIntention('keep going');
  useTimer.getState().start();
  const beforeResetSessions = useApp.getState().sessions.length;

  useTimer.getState().setMode('countdown');
  assert.equal(useTimer.getState().mode, 'pomodoro');
  assert.equal(useTimer.getState().status, 'running');

  useTimer.getState().reset();
  const timer = useTimer.getState();
  assert.equal(useApp.getState().sessions.length, beforeResetSessions);
  assert.deepEqual({ mode: timer.mode, phase: timer.phase, status: timer.status }, { mode: 'pomodoro', phase: 'focus', status: 'idle' });
  assert.equal(timer.durationMs, 19 * 60000);
  assert.equal(timer.remainingMs, 19 * 60000);
  assert.equal(timer.taskId, null);
  assert.equal(timer.intention, '');
  assert.equal(timer.round, 0);
  assert.deepEqual(timer.distractions, []);
});
