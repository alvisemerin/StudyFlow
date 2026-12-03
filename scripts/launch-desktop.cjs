'use strict';
const { spawn } = require('node:child_process');
const electron = require('electron');
if (process.platform !== 'win32' && process.getuid && process.getuid() === 0) {
  console.error('Run StudyFlow as your normal user, not with sudo.');
  process.exit(1);
}
const safe = process.argv.includes('--safe');
const args = ['.'];
if (process.platform === 'linux' && !safe) {
  console.warn('StudyFlow Linux source launch: Chromium OS sandbox disabled to avoid the SUID helper permission error.');
  console.warn('Use trusted local content only. For normal sandboxing, repair the helper as documented and use npm run start:safe.');
  args.push('--no-sandbox');
}
const child = spawn(electron, args, { stdio: 'inherit', cwd: require('node:path').join(__dirname, '..') });
child.on('error', error => { console.error(error.message); process.exit(1); });
child.on('exit', (code, signal) => { process.exit(code ?? (signal ? 1 : 0)); });
