# StudyFlow 1.2.4 — click the time to edit

The Timer duration box is **hidden by default**. In Focus or Super Focus, click the displayed time to open the same duration controls. Click the time again, click outside, use the Close button or press Escape to hide them. The editor floats below the time instead of permanently occupying the Focus screen or moving the clock when opened. Enter and Space also activate the time control when it has keyboard focus.

Presets, custom minutes and Settings synchronization work as before. Custom values save on Enter or blur. Idle Pomodoros update immediately; changing a preference does not overwrite an already running/paused session. The next session uses the new preference. Countdown remains independent.

Everything else is retained from 1.2.3. All bundled wallpapers, posters, music, garden assets and approved media inputs were verified byte-for-byte unchanged. Timer data logic, tag colours and Settings-only reset protections are unchanged. No new media generation or website publication is part of this patch.

## Choose your desktop file

| System | Download filename |
| --- | --- |
| Windows x64 | `StudyFlow-Setup-1.2.4-win-x64.exe` |
| macOS Apple Silicon | `StudyFlow-1.2.4-mac-arm64.zip` |
| macOS Intel | `StudyFlow-1.2.4-mac-x64.zip` |
| Ubuntu/Debian x64 | `StudyFlow-1.2.4-linux-amd64.deb` |
| Other Linux x64 | `StudyFlow-1.2.4-linux-x86_64.AppImage` |
| Editable source | `StudyFlow-1.2.4-source.zip` |

Export a JSON backup in the old app's Settings → Your data. Keep imported music originals separately. Fully quit the old app, including its tray process, before upgrading. Do not delete the data folder or use Reset app during an upgrade. Check **1.2.4** in About after opening the new build.

Run the Windows installer, or extract the matching macOS ZIP and move StudyFlow.app to Applications. For Debian/Ubuntu, use `sudo apt install ./StudyFlow-1.2.4-linux-amd64.deb` once, then use the application menu. For AppImage, mark it executable and open it. Never run StudyFlow with sudo. Windows/macOS are unsigned cross-builds; native runtime testing, signing and notarization remain outstanding. Do not disable system-wide security protections to open them.

Installed packages need no Node.js or separate server. For source use, install Node.js 22.12+ with npm, extract the source ZIP, then run `bash studyflow.sh` on Linux/macOS, double-click `studyflow.bat` on Windows, or use `npm start`. First dependency setup needs internet; normal local study does not. README and START-HERE retain the detailed launch, troubleshooting, backup/reset and Linux sandbox compatibility guidance.

See `docs/v1.2.4/VALIDATION.md` in the source ZIP for tests and `StudyFlow-1.2.4-SHA256SUMS.txt` for download checksums. The unchanged wallpaper quality/provenance limitations remain in `docs/v1.2.3/`.
