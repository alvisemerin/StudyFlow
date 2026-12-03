# StudyFlow 1.2.2 validation

Validation was performed in the Linux sandbox using disposable profiles, not anyone's saved study data. Windows and macOS native runtime checks remain outstanding; their cross-builds are not substitutes for those checks.

## Source checks

`npm run typecheck` passed. `npm test` passed **28/28** Node regression tests, including existing timer persistence, active/paused duration preservation, reset scope/backup failure, tag colours and cloud IPC checks, plus wallpaper/catalog and visible-control/version regressions. Electron main and launch scripts passed `node --check`; the Vite production renderer built successfully.

## Real Electron reproductions of reported defects

The focused `scripts/test-v122-desktop.py` run passed in a disposable local profile. It confirmed a Settings change from 45 to 15 minutes immediately updates the idle Pomodoro, the duration editor is visible directly under the clock, valid custom values save and invalid values are rejected, paused sessions preserve their captured time, and Stop uses the newly saved duration. Reset controls are not part of the Focus overlay and the active/paused-timer guard remains in Settings. Independent tag colours survive reopening.

All nine video catalog choices loaded and advanced their playback clock: Living Dew Forest, Rain-kissed Leaves, Alpine Stillness, Rainy Window Retreat, Dewdrop Garden, Rainy Study Cabin, Moonlit Tides, Stargazing and Northern Lights. No procedural motion layer was attached to those videos. Native loop restart, OS reduced-motion poster, app motion-pause poster, Enable motion and retry after a deliberately simulated media error passed. The simulation tests event handling, not a corrupted real file. Bamboo Breeze and Forest Fireflies procedural motion and pause also passed.

XP-only reset preserved tasks, garden and preferences; full reset required typing RESET, restored the clean 25-minute Pomodoro and wrote automatic backup files. No renderer errors were recorded. Existing Node reset tests additionally cover imported-audio cleanup, cloud detachment, failed backup and persistence safety.

## Media integrity

`scripts/verify-media.py --originals <uploaded-files-folder>` fully decoded all seven distinct bundled MP4s. The six new clips are H.264, yuv420p, 1920 × 1080 at 24 fps and 8.041667 seconds. Their decoded frame hashes match the uploads after silent faststart remuxing; originals were not overwritten. Measured metadata and hashes are in `media-manifest.json`. These are Full HD AI-generated clips, not true 4K nature footage; seamless-loop appearance is not promised.

## Package evidence

The Linux `.deb` built with Version 1.2.2 and Architecture amd64. Its standard installation hooks configure the Electron sandbox helper according to user-namespace support and include an AppArmor profile path. An AppImage extraction-and-run smoke check opened the packaged renderer and confirmed the desktop bridge and 419 rendered nodes. The sandbox smoke used `--no-sandbox` for compatibility; it does not verify every Linux distribution's FUSE/AppArmor policy.

Both macOS ZIPs passed complete CRC checks, Info.plist 1.2.2 version checks and Mach-O architecture checks (Intel x64 and Apple Silicon arm64). The Windows NSIS installer completed after supplying Wine's cross-build dependencies; its MZ header and x64 payload's PE architecture checks passed. All Linux, Windows and macOS unpacked payloads were checked for app version 1.2.2 and all seven offline video files. `scripts/verify-release.py` passed all static artifact checks.

## Clean-folder one-command launch

A fresh Linux source folder without `node_modules`, `dist` or release binaries was prepared in a disposable directory. Running only `bash studyflow.sh` installed 417 locked packages, built the renderer and opened StudyFlow 1.2.2. No separate Vite process or second terminal was used. The smoke hook confirmed the desktop bridge and 419 rendered nodes, then quit cleanly. The profile and temporary source copy were removed after the test. The first dependency install requires internet; this is not a fresh-folder offline-install claim.

## Not claimed complete

Native Windows/macOS launch, upgrade, tray, video and reset runtime tests; Windows/macOS code signing and macOS notarization; physical passkey/production cloud verification; and new independent video footage for the legacy aliases/procedural Fireflies scene remain outside the verified deliverable. No website or cloud portal was created, republished, made public or live-tested in this continuation.
