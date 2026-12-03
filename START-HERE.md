# Start StudyFlow 1.2

## Before upgrading

Open the old app, go to Settings and export a JSON backup. Close the old app completely, including its tray icon. Keep the backup and do not delete the StudyFlow app-data directory.

## Ubuntu / Debian: installed app

Download the new `StudyFlow-1.2.0-linux-amd64.deb`. Open a terminal in its download folder and run:

```bash
sudo apt install ./StudyFlow-1.2.0-linux-amd64.deb
```

Open StudyFlow from the application menu. The sudo command installs the package; do not run StudyFlow itself with sudo.

## Ubuntu / Linux: source and .sh launcher

Install Node.js 22.12 or newer with npm. Extract `StudyFlow-1.2.0-source.zip` to a new folder. Open a terminal in the extracted `studyflow` folder and run:

```bash
chmod +x studyflow.sh
./studyflow.sh install
./studyflow.sh desktop
```

Later, just run `./studyflow.sh desktop` or `npm start`; both use the Ubuntu-safe source launch. No second terminal or Vite server is needed. The Linux source-development launch disables Chromium's OS sandbox to avoid the SUID helper permission error. Use only trusted local content; README describes `desktop-safe` and normal sandboxing. Never launch the app or npm with sudo.

## Windows

Use `StudyFlow-Setup-1.2.0-win-x64.exe`, or extract the source and double-click `studyflow.bat` after installing Node.js 22.12+ and npm. The source helper installs missing dependencies on first launch. The installer is unsigned, so Windows may show an unknown-publisher warning.

## macOS

Choose the arm64 ZIP for Apple Silicon or x64 ZIP for Intel, extract it and move StudyFlow.app to Applications. These builds are unsigned and were cross-built on Linux, not runtime-tested on a Mac. macOS may block them; a native signed/notarized release is recommended for public distribution. Source launch: install Node.js 22.12+ and npm, then run `bash studyflow.sh install` and `bash studyflow.sh desktop` from the extracted source directory. A native build workflow is included.

## Find your new features

Open Focus Mode → Background to choose from 20 wallpapers. Living Dew Forest is a real offline 1080p video. Rain-kissed Leaves is a native 6240 × 4160 photograph suitable for 4K screens. Alpine and cabin scenes are labelled 2.8K, not 4K. Click Super Focus for a brighter fullscreen flip clock: 75% wallpaper visibility by default, adjustable from 0–100%. Escape returns to ordinary focus; Space pauses/resumes.

In a task's tag field, select an existing tag from the suggestions, or type a new one as before. Garden has an original isometric farm landscape with image-backed plants, cottages, decorations, shop/inventory and the credit ledger. No Township artwork is copied. Your remaining credits are also visible in the sidebar.

Open Music & Sound → Music for five lo-fi tracks and one original space-ambient track. For your legally owned Interstellar audio, click Import local audio, select your files and open My tracks. No Interstellar soundtrack is bundled. The three downloaded tracks are CC0; attribution is in public/music/ATTRIBUTION.md.

Imported audio stays on this device and is not included in task JSON backups. Keep your original files. README contains the complete feature, backup, sandbox and build documentation.

## Optional cloud accounts and cross-laptop progress

The managed account portal is a separate service. Open this task's website Preview to inspect it. It must be published on a stable HTTPS domain, with public access enabled for students who do not have Manus project access, before it can serve as the everyday account portal. Set the backend `STUDYFLOW_ORIGIN` to that exact origin before using the published login/passkeys. Do not use a temporary development link as your production service.

In the desktop app, open **Settings → Account & sync**, save the published portal origin, click Connect, then open the approval page in your normal browser. Create an account with a password of at least 12 characters and save the one-time recovery code. Passkeys are optional and are enrolled under Account security in that browser. Do not reuse a passkey created on the Preview domain after switching to the published domain; enroll a new one there.

Approve only the code shown on your own laptop. Back in the app, explicitly choose **Upload this laptop**, **Use cloud copy**, or **Keep this laptop unsynced**. On a second laptop, connect the same account and choose **Use cloud copy**. Replacement first saves a local JSON backup; competing edits require an explicit choice. StudyFlow remains usable offline. Active timers and imported audio remain local. Stop the timer before applying a cloud replacement. See docs/v1.2/CLOUD-SYNC.md for backup and conflict details.

Email verification and emailed password resets are not configured. Recovery uses the saved recovery code. The initial service has per-instance throttling and should receive operational rate-limit, monitoring and backup review before a broad public launch.
