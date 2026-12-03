# Changelog

## 1.2.4

- Hid the Pomodoro duration editor by default; click the displayed time in normal Focus or Super Focus to open the shared editor.
- Preserved preset/custom duration editing, Settings → Timer synchronization, active-session timing behavior, and Pomodoro/Countdown separation.
- Dismiss the editor by clicking outside it, choosing **Close**, or pressing **Escape**. Wallpaper/media behavior is unchanged.
- Package availability and verification are pending final release confirmation.

## 1.2.3

- Refreshed the stable 21-choice wallpaper catalog to 10 video entries backed by 10 distinct clips, one procedural Bamboo scene and 10 still choices.
- Replaced the failed AI-only wallpaper approach with six final hybrid clips: approved AI-source imagery plus controlled, scene-masked animation baked by `scripts/render-wallpaper-motion.py` into Rain-kissed Leaves, Alpine Stillness, Stargazing, Rainy Window Retreat, Dewdrop Garden and Rainy Study Cabin. Each is native 1280 × 720, 24 fps and 8.0 seconds. The earlier seven AI-only media attempts failed visual checks and four approved revisions still missed requested actions; cancelled extra garden/cabin AI revisions were not restarted.
- Delivered Forest Fireflies as an independent AI 1280 × 720, 24 fps video of approximately 8.041667 seconds, with motion verified and no additional particle layer. No further AI generation is part of the final media path.
- Retained the original 1080p `dew-live`, `moonlit-tides` and `northern-lights` clips and the native 6240 × 4160 leaf photograph. Old `4k` IDs remain compatibility IDs, not 4K-video claims; the 720p sources are not upscaled.
- Documented baked rain/leaves/water/star/foliage actions, localized masks, native looping, poster/reduced-motion fallback, hidden-window pausing and timer-pause independence. Runtime UI adds no CSS rain/wave/star/firefly layer. These remain artistic hybrid animations, not captured nature footage or a guarantee of perfect perceptual naturalness.
- The final local implementation run passed all 30 Node tests, typecheck/production build, full-decode checks for all ten videos, decoded-motion localization checks, and Electron timer, tags, reset, loop, motion and fallback checks without renderer errors.
- Kept the one-command desktop launch path (`bash studyflow.sh`, `studyflow.bat`, `studyflow.command` and `npm start`) and the existing backup, reset, data-safety and optional-cloud guidance.
- Built all five desktop package targets, passed static format/version/architecture/archive checks and verified the exact video/poster bytes in every platform payload. The packaged Linux AppImage opened in a disposable-profile smoke test. Windows/macOS remain unsigned cross-builds without native runtime testing, signing or notarization; no website was published.

## 1.2.2

- Added a visible Focus Pomodoro editor directly near the clock: presets and whole-number custom durations from 1–180 minutes.
- Kept Focus editing and Settings → Timer synchronized through the same saved preference. Idle Pomodoros update immediately; running and paused sessions retain their captured planned/remaining time and apply new preferences to the next session.
- Kept Pomodoro and Countdown as independent modes and made the Settings label and Settings → Your data reset location explicit.
- Preserved the two reset scopes: Reset XP changes XP/level only; Reset app performs the full local reset. Both require a stopped timer and write a JSON backup before changing data; a backup failure aborts the reset.
- Added the intended offline wallpaper refresh: 21 choices consisting of 9 video entries backed by 7 distinct local clips, 2 CSS-animated scenes and 10 still choices. Six new silent H.264/yuv420p 1920×1080, 24 fps, 8.041667-second MP4s have matching JPG poster frames.
- Documented video status and lifecycle behavior: loading/playing/paused/unavailable indicators, poster fallback for pause and OS reduced motion, playback stop when hidden, native looping without a seamless-loop guarantee, and no **runtime** CSS layers over video scenes.
- The historical 1.2.2 notes described that release's then-new clips as AI-generated video, not captured nature footage, and stated that no video was true 4K. The 1.2.3 media path supersedes that approach with the hybrid clips and independent Fireflies video described above; supplied originals remain retained, and code/media licensing is documented separately.
- Retained the one-command desktop source launcher (`bash studyflow.sh`, `studyflow.bat`, `studyflow.command` and `npm start`) and clarified that offline Electron packages embed the media.
- Updated release guidance to distinguish intended Linux `.deb`/AppImage/source-ZIP outputs from artifacts actually supplied, without claiming new Windows/macOS installers or native runtime/signing verification.
- Kept the optional preexisting cloud portal outside this desktop patch: no new website build, publication or live verification is claimed.

## 1.2.1

- Added direct Pomodoro duration editing in Focus mode and synchronized idle timers with saved/imported preferences, including stale persisted idle durations. Running and paused sessions retain their current time; new preferences apply to the next session.
- Distinguished independent Pomodoro and Countdown lengths to avoid a 45-minute Countdown looking like an unchanged Pomodoro.
- Added persistent per-tag colours with reusable names and consistent coloured tag chips.
- Added separate Reset experience (XP/level only) and Reset app actions with confirmation, an automatic JSON backup, active-timer protection and cloud disconnection before local deletion.
- Complete reset clears local study data, preferences, timer references and imported-audio copies; original audio files and backup files are kept. Cloud accounts and remote progress are not deleted.
- Added regression tests for timer settings, reset ordering/failures/scopes, safe persistence and launcher behavior. Existing local study data remains compatible.
- Documented the one-command source launcher (`bash studyflow.sh`), automatic locked dependency repair/build/launch without a Vite server, Windows `.bat` and manual `npm start` alternatives, macOS `.command`, and launcher troubleshooting.

## 1.2.0

- Made ordinary npm start platform-aware: Ubuntu uses the same trusted-local-content sandbox fallback as the .sh helper; start:safe preserves normal sandboxing.

- Increased Super Focus wallpaper visibility to 75% by default; migrated only the previous 16% default and preserved custom values. Full 0–100% control remains.
- Added offline photorealistic 1080p dew-leaf video, a native 6240 × 4160 licensed photograph and two original 2.8K scenes, with accurate quality badges and static reduced-motion fallback.
- Replaced the garden presentation with original isometric farm scenery and transparent sprite artwork while retaining grid, planting, growth, credits and shop mechanics.
- Added an optional managed account portal with registration, password login, recovery codes, optional WebAuthn passkeys, explicit browser device approval and device revocation.
- Added Electron main-process account credentials using OS secure storage when available; Linux basic_text is not used for persistent credentials.
- Added explicit first-link upload/download choices, revision-checked snapshots, offline use, conflict choices and local backup before a cloud replacement. Imported audio and active timers remain local.
- Cloud activation requires a published stable HTTPS origin. Email verification/reset mail, distributed rate limits and operational backups are not included.

## 1.1.0

- Expanded the wallpaper library to 16 choices with 7 offline animated scenes, including moving leaves and falling droplets, live labels, animation pause and reduced-motion support.
- Added Super Focus: native fullscreen, adjustable dim wallpaper and mechanical split-flap hours/minutes/seconds linked to the existing timer. Escape returns to regular focus.
- Added a searchable, keyboard-accessible existing-tag picker across tasks and subjects, while retaining manual tag creation.
- Redesigned the garden with seasonal green grass, a landscape backdrop, fencing, flowers and preserved planting/shop behavior.
- Added persistent sidebar credit balance, Garden credit totals and earned-credit completion notices.
- Added a separate offline music player with Lo-fi, Space ambient and My tracks; seek, loop, previous/next, combined volume and local audio import stored in IndexedDB.
- Included three original instrumental tracks. See public/music/ATTRIBUTION.md for any additional licensed third-party tracks.
- Kept task storage backward-compatible and documented JSON backup and audio-import limitations.
- Simplified Linux launch: one terminal builds and opens Electron, with clear dependency/root/sandbox guidance and a sandboxed alternative.

No Interstellar soundtrack is distributed. Users can import their own legally owned audio files.
