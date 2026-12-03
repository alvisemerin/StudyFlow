# Start StudyFlow 1.2.4

StudyFlow is an offline Electron desktop app and does not require an account. The easiest option is the matching installed package; use the source option if you want to edit the project or need a native build. This patch does not publish or require a website.

## Before upgrading

Open the old app, go to **Settings → Your data** and export a JSON backup. Quit the old app completely, including its tray process. Keep the backup and do not delete the StudyFlow app-data directory. Installing 1.2.4 does **not** reset historical local data. Do not use an old 1.2.3 source folder, `dist`, release bundle or tray process when checking the new version.

Confirm **1.2.4** in the sidebar, window title, launcher/package metadata and **Settings → About**. If a duplicate-instance warning appears, quit the old tray app first.

## 1. Use the installed app

Packaged builds do not need Node.js, npm, Terminal, a Vite server or source-launch commands. All five 1.2.4 desktop packages have built and passed static format/version/architecture/archive and embedded renderer/media checks. The Linux AppImage also opened in a disposable-profile smoke test. See [1.2.4 validation](docs/v1.2.4/VALIDATION.md). Windows/macOS remain unsigned cross-builds without native runtime testing, signing or notarization. Wallpaper media is unchanged; its provenance remains in the [1.2.3 media notes](docs/v1.2.3/MEDIA-NOTES.md).

### Ubuntu / Debian, Intel or AMD 64-bit

If supplied, download `StudyFlow-1.2.4-linux-amd64.deb`. In a terminal opened in its download folder, run once:

```bash
sudo apt install ./StudyFlow-1.2.4-linux-amd64.deb
```

Then open **StudyFlow** from the application menu. `sudo` is for installation only; never run the app with sudo. Close the old tray process before installing an update.

### Other Linux distributions

If supplied, use `StudyFlow-1.2.4-linux-x86_64.AppImage`. Mark it executable in the file manager or once with `chmod +x StudyFlow-1.2.4-linux-x86_64.AppImage`, then open it. If AppImage or FUSE is blocked, the Ubuntu/Debian package or source launcher may be easier.

### Windows and macOS

Windows: run `StudyFlow-Setup-1.2.4-win-x64.exe`, then open the installed app. macOS: extract `StudyFlow-1.2.4-mac-arm64.zip` for Apple Silicon or `StudyFlow-1.2.4-mac-x64.zip` for Intel, then move StudyFlow.app to Applications. Verify 1.2.4 in About. Existing 1.2.3 installers do not contain the new changes. These unsigned cross-builds may show unknown-publisher or Gatekeeper warnings; native runtime testing, signing and macOS notarization remain outstanding. Do not disable system-wide security protections; use the source option if needed.

## 2. Run the source with one command

Install **Node.js 22.12+ with npm** first, then extract the 1.2.4 source ZIP into your own writable folder. Do not copy an old `node_modules`, `dist` or `release` directory into it.

### Linux and macOS

Open a terminal inside the extracted `studyflow` folder and run this one command:

```bash
bash studyflow.sh
```

The launcher checks Node.js and refuses root execution, automatically runs locked `npm ci` when Electron/Vite dependencies are missing or incomplete, builds the renderer, and opens Electron. There is no separate Vite server or second terminal. Keep the terminal open while the source app is running; run the same command again for later launches.

On macOS, you can also double-click `studyflow.command`; it performs the same source setup and launch. On Linux, ordinary `bash studyflow.sh` uses the compatibility fallback for the recurring Electron SUID-helper problem. The optional normally sandboxed route is `bash studyflow.sh desktop-safe`.

### Windows source

Install Node.js/npm, extract the ZIP, and double-click **studyflow.bat**. The helper installs missing dependencies, builds and opens Electron, then pauses if a step fails. If you prefer a manual command, open Command Prompt in the source folder and run:

```bat
npm start
```

This also checks dependencies, builds and opens the desktop app; it does not require a Vite server. Never run StudyFlow or npm with sudo or from an administrator shell just to fix a permission error.

## 3. What is new in 1.2.4

### Focus length and timer settings

In normal Focus or Super Focus, click the displayed time to open the hidden-by-default **Timer duration** editor. Choose a preset or enter a whole-number custom Pomodoro duration from **1–180 minutes**; press Enter or leave the input to save. The toolbar's Focus length menu is also retained. **Settings → Timer** changes the same saved preference. Click outside the editor, choose **Close**, or press **Escape** to dismiss it. An idle Pomodoro updates immediately, including after reopening the app or importing settings. A running or paused session keeps its captured planned and remaining time; the new preference applies to the next session. Pomodoro and Countdown remain separate modes with separate saved lengths.

### Settings and reset scope

The labeled **Settings** area is the home for timer, tag-colour and data controls. Open **Settings → Your data** for the two explicit reset scopes:

- **Reset XP** returns XP to 0 and Level 1 while preserving tasks, study history, garden, credits, badges, music and preferences.
- **Reset app** requires typing exactly **`RESET`** in the confirmation dialog. It removes local tasks, subjects, focus history, cards, mistakes, exams, habits, garden progress, XP and preferences; clears timer mode/task/intention/round; and restores a 25-minute idle Pomodoro, clean Inbox and starter garden supplies. Imported audio copies inside StudyFlow are removed, but original audio files outside the app are not deleted.

Both actions require the timer to be stopped, not merely paused, and both write a JSON backup before changing anything. A backup-write failure aborts the reset; existing backup files are retained. Cloud sync disconnects before a reset so empty local data is not silently uploaded. The cloud account and remote snapshot are not deleted.

### Offline wallpapers

The catalog contains 21 choices: 10 video entries backed by 10 distinct clips, 1 procedural Bamboo scene and 10 still choices. Six final refreshed clips use approved AI-source imagery plus controlled, scene-masked animation baked into their MP4s: Rain-kissed Leaves, Alpine Stillness, Stargazing, Rainy Window Retreat, Dewdrop Garden and Rainy Study Cabin. Each is native 1280 × 720, 24 fps and 8.0 seconds. Forest Fireflies is an independent AI 1280 × 720, 24 fps video of approximately 8.041667 seconds. The original `dew-live`, `moonlit-tides` and `northern-lights` 1080p clips remain, and no aliases or reused clips are claimed for the ten video entries. The runtime adds no CSS rain, wave, star or firefly layer; the hybrid clips' controlled rain, water, star and foliage effects are already baked into the MP4s, while Fireflies has no additional particle layer. **Pause live animations**, Settings **Reduce motion** and OS reduced-motion use the poster; pausing the study timer is independent. Hidden windows pause playback and closing Focus stops it. Status reports loading/playing/paused/unavailable with a Retry option. Native looping has no guaranteed invisible seam. No 4K-upscale claim is made. These are artistic hybrid animations, not captured nature footage or a guarantee of perfect perceptual naturalness. See [v1.2.3 media notes](docs/v1.2.3/MEDIA-NOTES.md).

All 31 Node regressions, typecheck/build and real Electron timer-click, keyboard, outside-click, Settings/tags/reset and ten-video checks passed without renderer errors. All wallpaper/audio/assets bytes match 1.2.3. Package checks passed separately; native Windows/macOS runtime testing, signing and notarization remain outstanding. See [current validation details](docs/v1.2.4/VALIDATION.md).

## 4. Troubleshooting

| Error or symptom | What to do |
| --- | --- |
| `node: command not found`, missing npm, or `'node' is not recognized` | Install Node.js 22.12+ with npm, reopen Terminal/Command Prompt, verify `node --version` and `npm --version`, then run the same launcher. |
| `EBADENGINE` or an unsupported Node version | Update Node.js to at least 22.12. Changing Electron flags will not fix an old Node runtime. |
| `Permission denied: ./studyflow.sh` | Use `bash studyflow.sh`; no chmod is required. Alternatively run `chmod +x studyflow.sh` once and then `./studyflow.sh`. Do not use sudo. |
| Missing Electron/Vite, `Cannot find module`, or an incomplete install | Run `bash studyflow.sh` or `npm start` again so the launcher repairs dependencies from the lockfile. If installation itself was interrupted, run `bash studyflow.sh install` once and read the network/proxy error. |
| Electron reports `chrome-sandbox` or the SUID helper is not configured | Use ordinary `bash studyflow.sh` or `npm start`, not `npx electron .` or `npm run dev:electron`. For a normally sandboxed source run, use the optional helper repair documented in `README.md`. |
| Blank window, missing `dist/index.html`, or a demand for a second server | Use the normal launcher; it builds before opening. Do not start `electron .` directly. `npm run dev:electron` is a developer workflow and is the only normal command that needs Vite separately. |
| Download or npm network failure | The first source setup needs internet access. Check the connection or proxy and retry the same launcher. The installed app avoids source dependency downloads. Do not disable TLS verification. |
| Reset is disabled | Stop the active timer. Pausing is not enough. For a full reset, type exactly **`RESET`** in the confirmation dialog. |
| Pomodoro changed but Focus still shows the old length | Check the Focus mode menu, then click the displayed time to open the duration editor. Countdown has an independent duration. A running or paused session intentionally keeps its captured duration; stop it to start the next session with the new preference. |
| The duration editor is open or a custom Pomodoro value is rejected | Click outside the editor, choose **Close**, or press **Escape** to dismiss it. For a custom value, enter a whole number from 1 through 180. |
| An older copy opens or a duplicate-instance warning appears | Fully quit StudyFlow from its tray menu, then launch the supplied 1.2.4 app/source. Check the sidebar, title and **Settings → About**. Do not launch the old 1.2.3 source, `dist` or tray process. |

If a problem remains, keep the terminal open and share the complete error text, operating-system version, whether you used an installer or source, and `node --version`. Do not share passwords, tokens or recovery codes.

For complete feature, backup, cloud and development notes, see `README.md`.
