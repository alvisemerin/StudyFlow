# StudyFlow 1.2

Brighter Super Focus, a real offline leaf-motion video, native 6K photography for 4K displays, and an original isometric farm garden. Optional StudyFlow Cloud adds registration, passwords, passkeys in the system browser, revocable desktop connections and revision-checked progress sync while preserving offline study.

Read [START-HERE.md](START-HERE.md) for launch, account activation and the safe first-sync choices. The account portal requires publication on a stable HTTPS origin; a ready Preview is not a live production account service. [Cloud sync](docs/v1.2/CLOUD-SYNC.md) explains conflicts and backups. [Measured media resolutions](docs/v1.2/MEDIA-NOTES.md) distinguish 1080p video from native high-resolution stills.


**Focus, plan and grow.** An offline Electron study app for Linux, Windows and macOS. StudyFlow combines tasks and projects with Pomodoro, countdown and stopwatch timers, a fullscreen study space, ambient audio, local music, study reports, revision tools and a garden that grows with your focus time.

![Super Focus](docs/v1.2/super-focus.png)

## StudyFlow features

- **20 wallpapers, including a real 1080p video and animated scenes.** Dewdrop Garden has gently moving photographic branches and falling droplets. Other live scenes include Bamboo Breeze, Rainy Study Cabin, Forest Fireflies, Moonlit Tides, Stargazing and Northern Lights. Filter the picker by All, Live or Still. Pause animation or enable reduced motion when you prefer stillness.
- **Super Focus.** Open Focus Mode and click Super Focus for native fullscreen with separate hours, minutes and seconds flip plates. The clock uses the current timer and works with Pomodoro, countdown and stopwatch. The wallpaper defaults to 75% visibility, adjustable in the screen or Settings. Escape returns to ordinary Focus Mode; Space pauses or resumes.
- **Reusable tags.** Keep typing new tags as before. Click the tag input in another task to select an existing tag from any subject/project. Search, use the arrow keys and press Enter, or click a suggestion.
- **An isometric farm garden.** Original dimensional farm scenery, transparent plant/cottage sprites, keyboard-accessible diamond tiles and the existing shop/inventory. Trees still grow with your focus sessions.
- **Visible focus credits.** The sidebar always shows your remaining water-drop credits. Garden shows Balance, Lifetime earned, Focus-earned and Spent. Completing recorded focus time shows the credits awarded and new balance. Lifetime total includes the original 10-drop starter bonus; Focus-earned excludes it.
- **Offline music library.** Music has Lo-fi, Space ambient and My tracks tabs, seeking, next/previous, loop, volume and local multi-file import. Playback continues when the mixer closes and respects master volume, the M shortcut and Play only while focusing.

![Garden](docs/v1.2/garden.png)

## Open on Ubuntu/Linux from source

Use Node.js **22.12 or newer** and npm. Extract the new source ZIP into a new folder. In a terminal, change to its `studyflow` directory, then run:

```bash
chmod +x studyflow.sh
./studyflow.sh install
./studyflow.sh desktop
```

On later launches, run `./studyflow.sh` or `./studyflow.sh desktop`. This builds the renderer and opens the Electron desktop app in the same terminal. You do **not** need a separate Vite server. Do **not** run the launcher or npm with `sudo`.

The Linux source-development launcher uses `--no-sandbox` to avoid the npm Electron SUID sandbox error. This reduces Chromium's OS sandbox protection; use it only with trusted local app content. The renderer still has context isolation and no Node integration. For normal sandboxing on a Linux system that supports Electron's setuid helper, repair the installed helper once and use the safe command:

```bash
sudo chown root:root node_modules/electron/dist/chrome-sandbox
sudo chmod 4755 node_modules/electron/dist/chrome-sandbox
./studyflow.sh desktop-safe
```

Only those permission-repair commands use sudo, never the app itself. System policies may also affect sandbox availability. Prefer an installed package when you do not need to edit the source.

## Upgrade without losing your study records

In the old app, first use **Settings → Export backup** and keep the JSON file somewhere safe. Close StudyFlow, including its tray icon, before opening the update. Do not delete your app data/configuration directory. The update retains the `com.studyflow.app` application identity and existing local data format; the new settings have backward-compatible defaults.

Extract the new source in its own folder rather than copying an old `node_modules`, `dist` or `release` into it. Install dependencies again in the new folder. Moving between a browser preview and the desktop app uses separate storage; import your JSON backup if needed. Imported audio files are not included in task JSON backups and must be imported again on another device. Keep the original audio files.

## Music and your soundtrack files

Open **Music & Sound → Music** in Focus Mode. The built-in library contains StudyFlow original instrumental tracks and any third-party tracks explicitly listed in `public/music/ATTRIBUTION.md`. Built-in tracks are local files and work offline. The original tracks are Rainy Notes, Midnight Library and Orbital Drift, each approximately 2 minutes 30 seconds.

For your legally owned Interstellar soundtrack, choose **Import local audio** and select your audio files. They appear under **My tracks** and are saved locally in IndexedDB. MP3 is the most portable choice; other formats depend on the installed Electron/Chromium decoders. Import up to 20 files per batch, 100 MB per file and 500 MB per batch.

**Interstellar is not bundled.** StudyFlow does not redistribute or download that copyrighted soundtrack. Orbital Drift is an original space-ambient track, not a film theme or an imitation. See [media sources](MEDIA-SOURCES.md) for licensing information.

## Other study tools

Task lists include Today, Tomorrow, This Week, Planned, High Priority, All Tasks and Completed, plus subjects/projects, priorities, tags, due dates, subtasks, notes, repeats and Pomodoro estimates. The start-focus popup lets you choose a task and intention. A post-session reflection records energy, quality and distractions.

Pomodoro defaults to 25/5/15 minutes with a long break every four rounds; lengths and continuous mode are configurable. Countdown supports a chosen duration; Stopwatch counts up. Timestamp-based timing survives backgrounding and restarts. The desktop includes a tray, taskbar progress and a floating mini timer.

Reports show focus history, subject distribution, heatmaps and study trends with CSV export. Revision has spaced-repetition flashcards and a mistake notebook. Exam planning, habits, badges, XP, streaks, light/dark/system themes and JSON data backups are included. Sixteen procedural ambient sounds can be blended separately from music and saved as presets.

## Windows and macOS source launch

On Windows, install Node.js 22.12+ and npm, extract the source, then double-click `studyflow.bat`. It installs missing dependencies and opens the desktop app. On macOS, use `studyflow.command` or run `bash studyflow.sh install` followed by `bash studyflow.sh desktop` in Terminal.

Native packaged releases are unsigned. Windows or macOS may warn about an unknown publisher. macOS packaging/signing and native verification are best performed on macOS; the included build workflow supports all three platforms. Do not use an old 1.0 installer expecting these 1.2 features.

## Keyboard shortcuts

`Space` starts/pauses the timer. `F` toggles Focus Mode. `S` skips/finishes the current phase. `X` stops the session. `N` creates a task. `M` toggles audio. `Esc` closes a panel or returns from Super Focus. `?` opens shortcut help. `Ctrl/⌘ + 1–8` navigates the main sections.

## Development and packaging

```bash
npm install
npm run typecheck
npm run build
npm start                 # build + desktop; Ubuntu-safe source default
npm run start:safe        # build + desktop with normal sandbox
npm run start:linux       # build + desktop, Linux source-development fallback
npm run dev               # browser-only development UI
npm run dev:electron      # requires an already running Vite server
npm run dist:linux        # Linux x64 AppImage, deb, tar.gz
npm run dist:win          # Windows x64 NSIS, portable exe, zip (Wine needed on Linux)
npm run dist:mac          # macOS dmg/zip, Intel and Apple Silicon; run on macOS
```

Build output goes to `release/`. `.github/workflows/build.yml` provides native OS builds; push a tag such as `v1.2.0` or run it manually. Helper commands include `check`, `build`, `package`, `package-linux`, `package-win`, `package-mac` and `help`.

The UI uses React 19, TypeScript, Vite, Tailwind CSS, Zustand, Recharts, date-fns and lucide icons. Electron uses a context-isolated preload bridge with Node integration disabled in the renderer. Source lives under `src/`, native integration under `electron/`, and offline assets under `public/`.

## Privacy and license

Offline study remains the default. Optional cloud accounts send the shared study snapshot over HTTPS to your configured managed service only after you explicitly enable sync. The server stores per-account progress and authentication metadata; study content is not end-to-end encrypted. Imported audio and active timers remain on your computer. The desktop contains no advertising or analytics; the managed portal has separately configured platform analytics. Your operating system and browser profile determine the local storage location. The app code is MIT licensed; see [LICENSE](LICENSE). Third-party audio keeps its own stated license; generated media is identified in [MEDIA-SOURCES.md](MEDIA-SOURCES.md).

On Linux, ordinary `npm start` now uses the same trusted-local-content sandbox fallback as `./studyflow.sh desktop`, so it does not repeat the earlier SUID error. Use `npm run start:safe` only after configuring the normal Electron sandbox. Never run the app or npm with sudo.
