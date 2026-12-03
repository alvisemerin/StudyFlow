import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

 test('1.2.4 version is shared across package metadata and visible UI', () => {
  const pkg = JSON.parse(read('package.json'));
  const lock = JSON.parse(read('package-lock.json'));
  assert.equal(pkg.version, '1.2.4');
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[''].version, pkg.version);
  assert.match(read('src/lib/version.ts'), /export const APP_VERSION = version/);
  assert.match(read('src/components/Sidebar.tsx'), /Settings.*APP_VERSION/s);
  assert.match(read('src/views/SettingsView.tsx'), /StudyFlow \{APP_VERSION\}/);
});

test('focus duration editor validates whole minutes and is rendered outside the mode menu', () => {
  const source = read('src/views/FocusView.tsx');
  assert.match(source, /min=\{1\}/);
  assert.match(source, /max=\{max\}/);
  assert.match(source, /Number\.isInteger\(next\)/);
  assert.match(source, /aria-label=\{`\$\{label\} minutes`\}/);
  assert.match(source, /Saved next Pomodoro/);
  assert.match(source, /independent of Pomodoro/);
});

test('duration controls are hidden until the timer is activated and have non-destructive dismissal', () => {
  const source = read('src/views/FocusView.tsx');
  assert.match(source, /\[durationOpen, setDurationOpen\] = useState\(false\)/);
  assert.equal((source.match(/durationOpen && !isBreak && durationEditor/g) || []).length, 2);
  assert.doesNotMatch(source, /\{!isBreak && durationEditor\}/);
  assert.match(source, /'aria-label': 'Change timer duration'/);
  assert.match(source, /'aria-expanded': durationOpen/);
  assert.match(source, /onClick: \(\) => setDurationOpen\(\(open\) => !open\)/);
  assert.match(source, /addEventListener\('click', onOutside\)/);
  assert.match(source, /addEventListener\('keydown', onEscape, true\)/);
  assert.match(source, /aria-label="Close timer duration"/);
  assert.match(source, /event\.stopImmediatePropagation\(\)/);
});

test('launcher and Electron process explain how to quit an older tray instance', () => {
  assert.match(read('scripts/start-desktop.cjs'), /Quit an older tray process first/);
  assert.match(read('electron/main.cjs'), /Quit the existing app completely from its tray menu/);
  assert.match(read('electron/main.cjs'), /dialog\.showMessageBox/);
});
