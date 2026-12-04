# StudyFlow 1.2.4

**Focus, plan and grow.** StudyFlow is an offline Electron desktop app for Linux, Windows and macOS. It combines tasks, subjects, Pomodoro/countdown/stopwatch timers, a fullscreen study space, music, reports, revision tools and an isometric garden. An account is not required.

## What is new in 1.2.4

- **Pomodoro editing is opened from the clock.** In Focus, click the displayed time to open the **Timer duration** editor, whether you are in normal Focus or Super Focus. Choose a preset or enter a whole-number custom duration from **1 to 180 minutes**. Press Enter or leave the input to save a custom value. The toolbar's Focus length menu remains available. **Settings → Timer** edits the same saved preference. Click outside the editor, choose **Close**, or press **Escape** to dismiss it. An idle Pomodoro updates immediately, including after reopening the app or importing settings; a running or paused session keeps its captured planned and remaining time, and the new preference applies to the next session.
- **Pomodoro and Countdown stay separate.** Changing Pomodoro does not change Countdown. Choose Pomodoro in the Focus mode menu when that is the timer you mean.
- **Settings is visibly labeled.** Timer, tag-colour, and data-reset controls belong in the labeled **Settings** area. Reset actions are exposed in **Settings → Your data**, not as an unscoped global reset.
- **Reset scopes remain explicit.** **Reset XP** changes XP/level only. **Reset app** is the full local reset and requires confirmation. Both retain active-timer protection and the existing backup-before-reset behavior.
- **Desktop-only distribution.** This patch is for the offline Electron app. It does not build, publish or verify a new website or cloud portal.
- **One normal source-launch command.** `bash studyflow.sh` or `npm start` checks dependencies, installs missing or incomplete dependencies from the lockfile, builds and opens Electron. There is no separate server to start. The first dependency download needs internet; later study and launches work offline while dependencies remain installed.
- **Wallpaper motion refresh.** The stable catalog has 10 distinct video scenes, one procedural Bamboo scene and 10 still choices. Six refreshed 720p scenes combine AI-source imagery with controlled, scene-masked animation baked into their MP4s: leaf/fern sway, fine rain, window-local rain/trails and outside tree movement, water refraction with a timed droplet impact, and independent star twinkle. Forest Fireflies is a new independent 720p AI video. Living Dew Forest, Moonlit Tides and Northern Lights retain their 1080p clips. These are hybrid/AI animated wallpapers, not captured nature footage or a guarantee of perfect naturalness.
- **No cosmetic quality claims.** The retained native leaf photograph remains 6240 × 4160. Old `4k` wallpaper IDs remain saved-ID compatibility names, not 4K-video claims; no 4K upscale, seamless-loop, native Windows/macOS runtime, signing or notarization claim is made.

## Artifact availability and safe version checks

The 1.2.4 release includes Linux Debian/AppImage, Windows x64 installer, macOS Apple Silicon/Intel ZIPs and a clean source ZIP. All 31 Node regressions, typecheck, production build and genuine Electron checks passed. All five packages passed format/version/architecture/archive checks; their embedded renderer and media bytes match the final tested files. The packaged Linux AppImage opened in a disposable-profile smoke test. Windows/macOS remain unsigned cross-builds without native runtime testing, signing or notarization. See [1.2.4 validation](docs/v1.2.4/VALIDATION.md); the unchanged wallpaper provenance and quality limits remain in the [1.2.3 media notes](docs/v1.2.3/MEDIA-NOTES.md).

Before using a build, confirm that the **sidebar, About view, window title and launcher/package metadata** say **1.2.4**. Fully quit any older StudyFlow tray process first. A duplicate-instance warning is a signal to quit the old tray app rather than continuing with two copies. Do not use an old 1.2.3 source folder, `dist`, release bundle or tray process when checking 1.2.4 behavior.

## 1. Recommended: use the installed app

A packaged app does **not** need Node.js, npm, Terminal, a Vite server or these source-launch commands.

### Ubuntu / Debian, Intel or AMD 64-bit

If supplied, install `StudyFlow-1.2.4-linux-amd64.deb` from its download folder:

```bash
sudo apt install ./StudyFlow-1.2.4-linux-amd64.deb
```

Then open **StudyFlow** from the application menu on every normal launch. `sudo` is for installation, never for running the app. Close the old tray process before installing an update. A 64-bit ARM Linux installer is not included in the intended artifact set.

### Other Linux distributions

If supplied, use `StudyFlow-1.2.4-linux-x86_64.AppImage`. Mark it executable in the file manager or once with `chmod +x StudyFlow-1.2.4-linux-x86_64.AppImage`, then open it. FUSE and sandbox policies vary by distribution; see Troubleshooting if it is blocked. On Ubuntu, the `.deb` is the simpler choice.

### Windows and macOS

On Windows, run `StudyFlow-Setup-1.2.4-win-x64.exe`, then open the installed app. On macOS, extract `StudyFlow-1.2.4-mac-arm64.zip` for Apple Silicon or `StudyFlow-1.2.4-mac-x64.zip` for Intel, then move StudyFlow.app to Applications. Confirm 1.2.4 in About. Do not substitute a 1.2.3 package when testing the new changes.

Unsigned cross-built Windows/macOS binaries can produce unknown-publisher or Gatekeeper warnings. Native runtime testing, code signing and macOS notarization remain outstanding for the 1.2.4 build unless the validation record later says otherwise. Do not turn off system-wide security protections to suppress warnings; use a native source build if necessary.

## 2. Run the source — no extra server

Use this option if you want to edit the project, do not have a supplied package, or need a platform-native source run.

Install **Node.js 22.12+ with npm** first (a current supported LTS is recommended). Extract the 1.2.4 source ZIP into your own writable folder. Do not copy an old `node_modules`, `dist` or `release` into it.

### Ubuntu / Linux / macOS

Open Terminal **inside the extracted `studyflow` folder**, then run just:

```bash
bash studyflow.sh
```

The script works even before its executable permission is set. You do **not** need to run `install`, `build`, `dev`, Electron flags or a second terminal first. The launcher automatically:

1. Checks Node.js and refuses to run as root.
2. Installs locked dependencies if Electron/Vite is missing or incomplete.
3. Builds the current renderer.
4. Opens the desktop app, using the Linux compatibility fallback when applicable.

Keep that terminal open while the source app is running. On subsequent launches, run the same command. Alternatively, `npm start` does the same setup/build/launch. On macOS, `studyflow.command` is also provided and runs the same source workflow.

### Windows source

Install Node.js/npm, reopen your terminal or file manager, extract the source ZIP and double-click **studyflow.bat**. It installs missing dependencies, builds and opens the app. If a step fails, the helper pauses with the error visible. Or open Command Prompt in the source folder and run:

```bat
npm start
```

This also checks dependencies, builds and opens the desktop app; it does not require a Vite server.

### Linux sandbox compatibility

The ordinary Linux **source** launcher automatically adds `--no-sandbox` to avoid the recurring Electron SUID-helper error from npm's unprivileged installation. This disables Chromium's OS sandbox and is a compatibility trade-off, not a security improvement. Use it only with trusted bundled app content. Renderer context isolation and disabled Node integration remain in place.

For normal sandboxing, prefer the installed `.deb`. If you specifically want the source sandbox and your system supports the helper, repair only this source folder's Electron helper once:

```bash
sudo chown root:root node_modules/electron/dist/chrome-sandbox
sudo chmod 4755 node_modules/electron/dist/chrome-sandbox
bash studyflow.sh desktop-safe
```

Never run StudyFlow or npm with sudo. Reinstalling dependencies replaces the helper and can require repeating that **optional** repair. `desktop-safe` does not bypass Ubuntu/AppArmor/user-namespace restrictions; ordinary `bash studyflow.sh` remains the compatibility route.

## 3. Troubleshooting — launch and version problems

| Error or symptom | What to do |
| --- | --- |
| `The SUID sandbox helper binary was found, but is not configured correctly`, or mentions `chrome-sandbox`, root ownership and mode `4755` | Use **`bash studyflow.sh`** or **`npm start`**, not `npx electron .` or `npm run dev:electron`. The normal Linux source launcher supplies the compatibility flag automatically. For a normally sandboxed source launch, use the optional repair above. |
| `Running as root without --no-sandbox is not supported`, or the helper says not to use sudo | Close it and run as your normal user. Do not fix this by running the whole app as root. |
| `node: command not found`, `npm: command not found`, or `'node' is not recognized` | Install Node.js 22.12+ **with npm**, reopen Terminal/Command Prompt, check `node --version` and `npm --version`, then run the same launcher. |
| `EBADENGINE` / unsupported Node version | Update Node.js to at least 22.12 and reopen the shell. Changing Electron flags will not fix an old Node.js runtime. |
| `Permission denied: ./studyflow.sh` | Run `bash studyflow.sh`; or run `chmod +x studyflow.sh` once, then `./studyflow.sh`. This is not a reason to use sudo. |
| `Cannot find module`, missing Vite/Electron, or Electron was not installed correctly | Run the normal launcher again; it reinstalls when those dependencies are incomplete. If installation itself was interrupted, use **`bash studyflow.sh install`** once (Windows: `studyflow.bat install`) and read any network/proxy error it prints. Do not copy dependencies from another OS. |
| npm `EACCES` / cannot write in the extracted folder | Extract a fresh source copy in your own home folder, not a system/admin-owned directory. Do not use `sudo npm install` or `chmod -R 777`. |
| Download fails, `ETIMEDOUT`, `ENOTFOUND`, or npm/Electron cannot reach the network | The first source setup needs network access. Check your connection/proxy and retry the same launcher. The installed package avoids source dependency downloads. Do not disable TLS verification. |
| Blank Electron window / missing `dist/index.html` | Use the normal launcher; it rebuilds before opening. Do not start `electron .` directly before building. Extract a fresh ZIP if source files were moved or incomplete. |
| `ERR_CONNECTION_REFUSED`, a missing localhost page, or a demand for a second server | You used a **development** command. Close it and use `bash studyflow.sh`, `studyflow.bat`, or `npm start`. Only the optional `dev:electron` developer workflow needs Vite running separately. |
| An older copy opens, a duplicate-instance warning appears, or new features are missing | Fully quit StudyFlow from its tray menu, not just the window. Do not run the old tray process, 1.2.3 source folder or old `dist`; then launch the supplied 1.2.4 source/package and check the sidebar, title and Settings → About. |
| AppImage says `libfuse.so.2` is missing or cannot mount | Prefer the `.deb` on Ubuntu. As a non-FUSE alternative, the AppImage runtime may support `--appimage-extract-and-run`; distribution sandbox restrictions can still apply. The source helper is another route. |
| Missing Linux shared library (`libnss3`, GTK, ALSA, etc.) | Prefer the `.deb` and let apt resolve declared dependencies. If apt reports an interrupted install, run `sudo apt --fix-broken install`, then retry package installation. Share the exact remaining library message rather than guessing package names across distributions. |
| macOS says the developer cannot be verified, or Windows shows unknown publisher | These builds are unsigned unless the supplied release says otherwise. Verify your download/source and follow your OS's per-app security controls only if you trust it; native signed/notarized releases are recommended for wider distribution. |
| Pomodoro changed but Focus still shows the old length | Check whether **Countdown** is selected. Choose Pomodoro through the Focus mode menu, then click the displayed time to open the duration editor. An idle Pomodoro updates immediately; a running/paused session intentionally keeps its captured duration. Stop it to start the next session with the new preference. |
| The duration editor is open or a custom Pomodoro value is rejected | Click outside the editor, choose **Close**, or press **Escape** to dismiss it. For a custom value, enter a whole number from **1 through 180 minutes**. Presets and custom values use the same preference as Settings → Timer. |
| Reset button is disabled | Stop the active timer; pausing is not enough. For full reset, type exactly **RESET** in the confirmation dialog. Reset controls are in Settings → Your data. |
| Optional account connection is blocked while the portal is Private | This is separate from desktop launch. Local study works without an account or website. The optional cloud portal was not changed or republished for this desktop patch. |

If it still fails, keep the terminal open and share the **complete error text**, OS/version, whether you used an installer or source, and `node --version` for a source launch. Do not include passwords, tokens or account recovery codes.

## 4. Timer behavior

Pomodoro defaults to **25-minute focus, 5-minute short break, 15-minute long break**, with a long break every four completed focus rounds. In normal Focus or Super Focus, click the displayed time to open the duration editor and choose a preset or a custom whole-number duration from 1–180 minutes. Click outside, choose **Close**, or press **Escape** to dismiss it. Settings → Timer edits the same saved values.

Idle durations synchronize at the store level, including at startup and after imports. Active or paused timers retain their captured planned/remaining duration so editing a preference cannot erase elapsed study time. Mode switches are blocked until the active session is stopped. Countdown defaults to 45 minutes independently; Stopwatch counts upward.

## 5. Tags and colours

Type tags manually or choose an existing tag from another task/subject. Tags use canonical lowercase names. In **Settings → Tag colours**, select a preset or custom colour for each existing tag. That name keeps its colour across task rows, detail chips and sidebar navigation. Use the reset icon to restore one tag's default colour, or Reset all to default for all colours. Colours are saved locally and included in JSON settings backups; uncoloured/older tags still work.

## 6. Resets and backups

Open **Settings → Your data**. Installing an update does **not** trigger a reset, and an upgrade does not delete historical local data.

**Reset XP** returns to 0 XP/Level 1, preserving tasks, study history, garden, credits, earned badges, music and preferences. It does not award old history again automatically.

**Reset app** requires typing `RESET`. It removes local tasks, subjects, focus history, cards, mistakes, exams, habits, garden progress, XP and preferences. It clears the timer's mode/task/intention/round and restores a 25-minute idle Pomodoro, a clean Inbox and starter garden supplies. Imported audio **copies inside StudyFlow** are removed; original audio files outside the app are not deleted.

Both actions require the timer to be **stopped**, not paused. Both save a JSON backup **before** making changes. A backup-write failure aborts the reset. Existing backup files are retained. The completion notice shows the backup path; desktop backups live in the app-data `backups` directory. JSON backups do **not** include audio blobs—keep your original music files.

Optional cloud sync is disconnected first, invalidating queued operations so the empty/reset laptop is not silently uploaded. A reset does not delete your cloud account or its existing snapshot. Reconnecting later requires an explicit upload/download choice. Downloading a cloud copy can restore old progress; do not choose it when you intend to keep a fresh local start.

Typical Electron app-data locations are `~/.config/StudyFlow` on Linux (or your XDG config directory), `%APPDATA%\\StudyFlow` on Windows, and `~/Library/Application Support/StudyFlow` on macOS. Names can vary with packaging/profile; the backup completion notice is authoritative. Keep your own exported backups as well.

## 7. Offline wallpapers and study features

- **Super Focus:** fullscreen hour/minute/second flip clock, adjustable wallpaper visibility and keyboard controls. Escape returns; Space pauses/resumes.
- **21 wallpaper choices:** 10 distinct local video scenes, 1 procedural Bamboo scene, and 10 still choices. Dewdrop Garden, Rainy Study Cabin and Forest Fireflies now have their own clips rather than video aliases or CSS firefly particles. See [v1.2.3 media notes](docs/v1.2.3/MEDIA-NOTES.md) and [media sources](MEDIA-SOURCES.md).
- **Video behavior:** the hybrid motion is baked into the local MP4s; the app adds no runtime rain/wave/star/firefly layer over video. A static contrast gradient remains for readability. Status, Retry video, app/OS reduced-motion posters and hidden-window pause are preserved. **Pause live animations** is independent of the timer's Pause button. Short native loops can show a visible restart. None is captured nature footage, true 4K video or a 4K upscale. Controlled deformation/refraction remains an artistic approximation, not a certification of photographic realism. [Rendering sources and optional maintenance steps](docs/v1.2.3/MOTION-RENDERING.md) are included; students do not need those tools to run the app.
- **Original isometric garden:** farm scenery, dimensional plants/cottages/decor, depth sorting, zoom, keyboard item movement and preserved shop/growth mechanics. No Township artwork is copied. Focus credits are visible in the sidebar and garden ledger.
- **Tasks and reports:** subjects/projects, subtasks, due dates, priorities, notes, repeats, reusable tags, Pomodoro estimates, focus reflections, CSV reports/heatmaps and JSON backup/import.
- **Revision and planning:** spaced-repetition flashcards, mistake notebook, exams, habits, badges, XP and streaks.
- **Offline music:** Lo-fi, Space ambient and My tracks, volume, loop, seek, next/previous and local import. Sixteen procedural ambient sounds can be mixed and saved as presets.

### Your soundtrack files

Import your legally owned audio through Music & Sound → Music → Import local audio. MP3 is the most portable format. Import up to 20 files per batch, 100 MB per file and 500 MB per batch. Files are stored locally in IndexedDB and are not part of JSON/cloud backups. Keep originals.

**Interstellar music is not bundled.** Orbital Drift is an original space-ambient track, not a film theme. Exact sources and licences are in [MEDIA-SOURCES.md](MEDIA-SOURCES.md) and `public/music/ATTRIBUTION.md`.

## 8. Update safely

Export a JSON backup from the old app. Quit its tray process. Install/open the new version without deleting app data. The application identity and existing data keys remain compatible. New settings use defaults without erasing study data. Historical tasks, focus history and other local data are not reset merely by upgrading.

For source updates, extract a new folder and use its launcher; do not reuse old `node_modules` or `dist`. Browser preview and the installed app use different storage. Import/export JSON to move between them when needed. Reimport music from your originals on another device.

## 9. Optional cloud accounts

Cloud work is separate and not required for this desktop update. The preexisting portal is not built, published, changed or live-verified as part of 1.2.4. No website or account is required for any offline feature.

If you choose to use the existing portal, enter its configured origin in Settings → Account & sync, approve your own desktop code in your normal browser, save the recovery code and explicitly choose upload/download/no sync. Passwords and passkeys remain in the system browser; credentials stay in Electron's main process and use OS encryption when supported. On Linux basic_text storage, credentials are memory-only rather than persisted as plaintext. Conflicts require a choice and replacements get a local backup. Active timers and music remain local.

Cloud snapshots are not end-to-end encrypted. Email verification/reset-email delivery, distributed throttling, operational backup/PITR and an independent production security audit are not configured. See [cloud sync details](docs/v1.2/CLOUD-SYNC.md).

## 10. Shortcuts and development

`Space` start/pause/resume · `F` Focus · `S` skip phase · `X` stop · `N` new task · `M` audio · `Esc` close/return · `?` shortcut help · `Ctrl/⌘ + 1–8` navigate. Keyboard/tray timer commands are disabled while reset confirmation is open.

These commands are for development, **not extra steps before normal launch**:

```bash
npm run typecheck
npm test                   # Node.js 22.15+ for the TypeScript test hooks
npm run build
npm start                  # automatic dependency check + build + desktop
npm run start:safe         # same setup, normal Electron sandbox
npm run dev                # browser-only UI development
npm run dev:electron       # ONLY this developer command requires Vite separately
npm run dist:linux         # Linux packages
npm run dist:win           # Windows packaging; Wine needed when cross-building on Linux
npm run dist:mac           # macOS packages; native build/signing recommended
```

Builds go to `release/`. `.github/workflows/build.yml` supports native builds. Runtime code is under `src/`, native integration under `electron/`, offline assets under `public/`, and regression tests under `tests/`. No cloud checkpoint/publication is required to build this desktop source.

## Privacy and licensing

Local offline study is the default. There are no desktop ads or analytics. Optional sync sends shared study data over HTTPS only after explicit opt-in; the portal has its own platform analytics/access settings. App code is MIT licensed; wallpapers, music and other media retain their separately documented licences and generation/source notes. See [LICENSE](LICENSE), [CHANGELOG.md](CHANGELOG.md), and [MEDIA-SOURCES.md](MEDIA-SOURCES.md).

contact info
============
Founder(Instagram): @Alvis._.jobi
*Github: alvisemerin
