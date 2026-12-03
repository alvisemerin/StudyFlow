# StudyFlow 1.2.4 validation

## Scope

This is a narrow UI patch requested after the user confirmed the rest of 1.2.3 was stable. The permanent Timer duration box is replaced by a hidden-by-default popover opened by clicking the displayed time. Only `src/views/FocusView.tsx` changes among `src/` and `electron/` files. Timer store logic, persistence, Settings/reset implementation, tags, wallpaper player and media renderer are unchanged.

Every pre-existing file under `public/` and `assets/` was compared byte-for-byte with the delivered 1.2.3 source ZIP. All matched; details and hashes are in `unchanged-assets.json`. No wallpaper, audio or generated image was replaced, and no media generation service was called.

## Source and genuine Electron checks — passed

All **31 Node regressions**, TypeScript checks and the production build passed. The real Electron test used a disposable profile and recorded no renderer errors.

The duration editor is absent on entering Focus. Clicking the time opens it; a second click closes it. The clock's vertical position changes by less than one pixel when opening the editor. Keyboard Enter/Space activate the time control without starting/pausing the timer. Clicking outside closes the editor and still commits a valid custom minute value via blur. Close and Escape dismiss it; the first Escape does not exit Focus. Clicking the Super Focus flip clock also opens the editor, and Escape closes the editor before leaving Super Focus. Screenshots: `focus-clean.png` and `focus-controls.png`.

Settings 45→15 still updates idle Focus to 15:00. Custom 20-minute input, invalid 0 rejection, paused-session preservation and next-session settings passed. Independent tag colours persisted after reopening. Reset XP preserved tasks/garden/preferences; Reset app required typed RESET and automatic backups. Reset entry points remain only in Settings, and an active/paused timer blocks destructive confirmation.

All ten existing video choices loaded and advanced. Native looping, app/OS reduced-motion posters, Enable motion, simulated-error Retry, Bamboo animation and motion pause passed. These checks confirm continued function, not photographic realism or guaranteed seamless loops. The unchanged hybrid-media limitations remain documented in `docs/v1.2.3/MEDIA-NOTES.md` and `MOTION-RENDERING.md`.

## Desktop package checks

All five targets built successfully: Linux Debian/AppImage, Windows x64 NSIS and macOS Intel/Apple Silicon ZIPs. Static format/version/architecture/archive checks passed. Each of the four platform payloads contains embedded version 1.2.4 and all ten video/poster pairs matching the source byte hashes. Every bundled renderer HTML, JavaScript and CSS file was also compared with the final tested `dist` and matched, so the package checks do not rely only on version labels.

The packaged AppImage opened in a fresh disposable profile, confirmed its desktop bridge and 419 rendered nodes, saved `appimage-smoke.png` and quit. This smoke used extraction-and-run with `--no-sandbox --disable-gpu`; it does not certify every Linux FUSE/AppArmor/sandbox policy. Windows/macOS remain unsigned cross-builds without native runtime testing, signing or notarization.

## Data safety and launch

App identity and study-data keys remain unchanged. No migration/reset is introduced. Export a backup, quit the old tray process, install the matching 1.2.4 build and verify 1.2.4 in About. Installed packages need no Node.js, npm or development server. Source launch remains one command, with Node.js 22.12+ and internet required for first dependency setup. No website or cloud service was built or published.
