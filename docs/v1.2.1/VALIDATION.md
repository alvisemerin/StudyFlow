# StudyFlow 1.2.1 — validation notes

Tested in an isolated Ubuntu cloud environment with Node.js 22.23.4 and Electron 45.5.0. All reset, storage and audio fixtures used disposable `/tmp` profiles. No real user profile was reset.

## Completed checks

- `npm run typecheck`: passed.
- `npm test`: 19 tests passed, covering timer hydration/settings sync, active-session preservation, reset ordering/failures/scopes, safe tag-colour parsing and contrast, launcher setup/flags/version/root handling, and fixed cloud IPC boundaries.
- `npm run build`: passed.
- Actual Electron UI regression: a 45-minute idle timer changed immediately to 15 minutes through Settings; Focus's own length control updated the shared preference; changing a preference while paused preserved the captured duration and remaining time; stopping prepared the next session with the new length.
- Actual Electron tag-colour regression: two tags received independent colours; colours survived a reload and appeared on task chips. Colour-editor, Focus-editor and reset-dialog screenshots were visually inspected.
- Actual Electron reset regression: cancel preserved data; a paused session blocked reset; the dialog prevented a timer shortcut from starting a session; XP reset kept tasks, garden, settings and imported music; full reset required `RESET`, cleared progress/preferences/timer references and imported IndexedDB audio, and persisted after reopening. Both completed resets wrote actual JSON backups.
- Preserved features: real offline 1080p video playback, fullscreen flip clock, 0–100% wallpaper visibility, reduced-motion still fallback, original garden scenery/sprites, and keyboard garden item movement passed in the new renderer. No renderer errors were recorded.
- One-command source launch: `bash studyflow.sh` checked dependencies, built and opened Electron without a separate Vite server, then completed the screenshot smoke hook. Missing-dependency installation is also covered with process mocks without deleting the working dependency tree.
- Actual packaged Linux AppImage: extracted and launched with an isolated profile using `--no-sandbox` in the sandbox environment; preload bridge and rendered UI smoke check passed. Embedded application version is 1.2.1. This does not certify all Linux distributions or the normal sandbox on a user's machine.

## Limits

Windows and macOS are cross-built, unsigned artifacts. They are not native-runtime-tested on those operating systems. Signing, macOS notarization and native OS regression remain outstanding. No ARM Linux package is included.

The optional cloud service was not changed for this desktop patch. Its Private portal visibility still blocks standalone live verification; local protocol/software-authenticator tests from the earlier release are not a claim that production/native hardware passkeys work.

The Electron UI scripts require an intentionally isolated remote-debugging session and Python Playwright. They are developer tests, not steps needed to start StudyFlow normally.

## Final artifact verification

All five native artifacts built successfully. Debian metadata reports version 1.2.1 and amd64, and its installation hook configures the Chromium helper/user-namespace path. The AppImage has a valid ELF header and passed the Linux launch smoke test described above. The Windows installer has an MZ header and its unpacked application payload is x64 PE. Both macOS ZIPs passed CRC checks; their Info.plist versions are 1.2.1 and their Mach-O CPU types match Intel x64 / Apple Silicon arm64. Linux, Windows and both macOS bundles contain the same renderer SHA-256 (`dc141673a2ebb630b55c1081daa2266d6bde7d8aaba426594539f6f9f619c44a`). These static checks do not replace native Windows/macOS runtime testing.
