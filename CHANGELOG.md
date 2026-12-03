# Changelog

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
