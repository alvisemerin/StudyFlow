'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 12)) {
  console.error('StudyFlow needs Node.js 22.12 or newer. Install a current Node.js LTS release with npm, then run the same launcher again.');
  process.exit(1);
}
if (process.platform !== 'win32' && process.getuid?.() === 0) {
  console.error('Run StudyFlow as your normal user, not with sudo.');
  process.exit(1);
}
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
console.log(`StudyFlow ${version} · source folder: ${root}`);
const run = (command, args, shell = false) => {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell });
  if (result.error || result.status !== 0) {
    console.error(result.error?.message || `StudyFlow step failed (${result.status ?? result.signal}). Read the error above and README → Troubleshooting.`);
    process.exit(result.status || 1);
  }
};
let ready = false;
try {
  const binary = require(path.join(root, 'node_modules', 'electron'));
  ready = fs.existsSync(binary) && fs.existsSync(path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'));
} catch { /* Missing or interrupted installation. Repair through the lockfile. */ }
if (!ready) {
  console.log('[1/3] First run or incomplete install: installing locked dependencies. Internet is needed for this step.');
  const args = [fs.existsSync(path.join(root, 'package-lock.json')) ? 'ci' : 'install', '--no-audit', '--no-fund'];
  if (process.env.npm_execpath) run(process.execPath, [process.env.npm_execpath, ...args]);
  else run(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, process.platform === 'win32');
} else console.log('[1/3] Dependencies ready.');
console.log('[2/3] Building StudyFlow…');
run(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build']);
console.log(`[3/3] Opening StudyFlow ${version}. No separate development server is needed. Quit an older tray process first if it is still running.`);
run(process.execPath, [path.join(root, 'scripts', 'launch-desktop.cjs'), ...(process.argv.includes('--safe') ? ['--safe'] : [])]);
