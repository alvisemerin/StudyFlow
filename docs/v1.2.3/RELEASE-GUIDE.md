# StudyFlow 1.2.3 — desktop release guide

## Choose your download

The five packaged desktop builds are provided separately from the source ZIP. Installed packages include all offline wallpapers and music; they do not need Node.js, a Vite server, a second terminal or an account for normal local use.

| System | File |
| --- | --- |
| Windows 64-bit | `StudyFlow-Setup-1.2.3-win-x64.exe` |
| macOS Apple Silicon | `StudyFlow-1.2.3-mac-arm64.zip` |
| macOS Intel | `StudyFlow-1.2.3-mac-x64.zip` |
| Ubuntu/Debian 64-bit Intel/AMD | `StudyFlow-1.2.3-linux-amd64.deb` |
| Other Linux 64-bit Intel/AMD | `StudyFlow-1.2.3-linux-x86_64.AppImage` |
| Complete editable source | `StudyFlow-1.2.3-source.zip` |

Windows/macOS are unsigned cross-builds. Unknown-publisher/Gatekeeper warnings are possible; native runtime testing, signing and notarization remain outstanding. Do not disable system-wide security protections. The source option is available if your system blocks an unsigned build.

## Upgrade without resetting study data

In the old app, use **Settings → Your data** to export a JSON backup. Keep original imported music files separately because task JSON backups do not contain imported audio. Fully quit the old app, including its tray process. Install/extract the matching 1.2.3 package and confirm **1.2.3** in Settings → About and the sidebar. Do not delete the app-data directory or use Reset app as an upgrade step. Existing data and wallpaper IDs remain compatible.

On Windows, run the installer, then open StudyFlow. On macOS, extract the ZIP and move StudyFlow.app to Applications. On Ubuntu/Debian, run `sudo apt install ./StudyFlow-1.2.3-linux-amd64.deb` once, then use the application menu. Never run StudyFlow itself with sudo. For AppImage, mark the file executable in the file manager or use `chmod +x StudyFlow-1.2.3-linux-x86_64.AppImage`, then open it. FUSE/AppArmor policies vary; the included README has compatibility guidance.

## Wallpaper changes

Rain-kissed Leaves now uses controlled gentle leaf sway, fine rain and a separate sliding/falling bead. Alpine Stillness has continuous water/reflection movement plus a modeled falling-bead impact and expanding ripple response. Stargazing independently modulates the brightness of 160 existing star positions instead of leaving the whole sky static.

Rainy Window Retreat and Rainy Study Cabin add glass/opening-masked rain, pane trails and exterior tree movement rather than compositing rain over indoor furniture. Dewdrop Garden has local fern movement over its dew source. Forest Fireflies has its own independently generated moving clip without an extra synthetic particle layer. The existing 1080p Living Dew, Moonlit Tides and Northern Lights videos remain.

The final catalog has **10 distinct videos, one procedural Bamboo scene and ten stills**. Six refreshed videos are **720p hybrid animations**: AI-source imagery plus controlled motion baked into the MP4s. Forest Fireflies is a separate 720p AI video. These are not captured nature footage, true 4K video, physically accurate water simulations or a guarantee of perfect naturalness. Short native loops may show a restart. Pixel-motion and playback tests do not certify photorealism.

Select a video in Focus and use **Enable motion** if a poster is showing. App/OS reduced-motion settings and **Pause live animations** deliberately show posters; pausing the study timer is separate. Hidden windows pause playback. The app provides loading/playing/paused/unavailable status and Retry video.

## Controls retained and rechecked

The Focus screen has a direct Timer duration editor. Settings and Focus share the same Pomodoro preference: changing an idle session from 45 to 15 minutes updates it immediately. Running/paused sessions keep their current planned/remaining time; the next session uses the new preference. Countdown is a separate timer mode. Per-tag custom colours persist. Reset XP and Reset app remain only in Settings, require a stopped timer and a successful backup, and use explicit confirmation; full reset requires typing `RESET`.

## Run/edit the source

Extract the source ZIP into a writable folder. Install Node.js **22.12+ with npm** for source use; first-time dependency setup needs internet. In the extracted `studyflow` folder, run `bash studyflow.sh` on Linux/macOS, or double-click `studyflow.bat` on Windows. macOS also supports `studyflow.command`; `npm start` is the cross-platform command alternative. The launcher installs missing dependencies, builds and opens Electron. No separate Vite server is needed.

The source README includes solutions for old Node versions, missing dependencies/Electron, SUID-sandbox errors, launching as root, FUSE/AppArmor/shared-library problems, duplicate tray instances and motion settings. Linux source launch uses a disclosed no-sandbox compatibility fallback; the documented `desktop-safe` route retains sandbox enforcement. Optional wallpaper-maintenance Python/OpenCV/FFmpeg tools are **not** normal app requirements.

## Verification and limits

All **30 Node tests**, TypeScript checks and the production build passed. All ten videos fully decoded. Decoded local-motion/star/indoor-region tests and genuine Electron timer, tags, resets, video selection, looping, poster/reduced-motion and Retry checks passed without renderer errors.

All five desktop packages built successfully. Static format/version/architecture/archive checks passed, and every platform payload contains 1.2.3 plus the exact final video/poster bytes. The packaged Linux AppImage opened in a fresh disposable profile with its desktop bridge active; this smoke used `--no-sandbox --disable-gpu` and does not establish every Linux distribution's sandbox/FUSE behavior. Native Windows/macOS runtime tests, signing and notarization remain outstanding.

The source includes detailed evidence in `docs/v1.2.3/VALIDATION.md`, media provenance, final manifests, test results, seven approved pre-composite input clips and reproducible hybrid-rendering scripts. No website was created or published in this continuation. Use the supplied `StudyFlow-1.2.3-SHA256SUMS.txt` to verify the downloaded files.
