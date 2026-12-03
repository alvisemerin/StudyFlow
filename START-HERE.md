# Start StudyFlow 1.1

## Before upgrading

Open the old app, go to Settings and export a JSON backup. Close the old app completely, including its tray icon. Keep the backup and do not delete the StudyFlow app-data directory.

## Ubuntu / Debian: installed app

Download the new `StudyFlow-1.1.0-linux-amd64.deb`. Open a terminal in its download folder and run:

```bash
sudo apt install ./StudyFlow-1.1.0-linux-amd64.deb
```

Open StudyFlow from the application menu. The sudo command installs the package; do not run StudyFlow itself with sudo.

## Ubuntu / Linux: source and .sh launcher

Install Node.js 22.12 or newer with npm. Extract `StudyFlow-1.1.0-source.zip` to a new folder. Open a terminal in the extracted `studyflow` folder and run:

```bash
chmod +x studyflow.sh
./studyflow.sh install
./studyflow.sh desktop
```

Later, just run `./studyflow.sh desktop`. No second terminal or Vite server is needed. The Linux source-development launch disables Chromium's OS sandbox to avoid the SUID helper permission error. Use only trusted local content; README describes `desktop-safe` and normal sandboxing. Never launch the app or npm with sudo.

## Windows

Use `StudyFlow-Setup-1.1.0-win-x64.exe`, or extract the source and double-click `studyflow.bat` after installing Node.js 22.12+ and npm. The source helper installs missing dependencies on first launch. The installer is unsigned, so Windows may show an unknown-publisher warning.

## macOS

Choose the arm64 ZIP for Apple Silicon or x64 ZIP for Intel, extract it and move StudyFlow.app to Applications. These builds are unsigned and were cross-built on Linux, not runtime-tested on a Mac. macOS may block them; a native signed/notarized release is recommended for public distribution. Source launch: install Node.js 22.12+ and npm, then run `bash studyflow.sh install` and `bash studyflow.sh desktop` from the extracted source directory. A native build workflow is included.

## Find your new features

Open Focus Mode → Background to choose from 16 wallpapers, including 7 live scenes. Click Super Focus for the dim fullscreen flip clock. Use the wallpaper-opacity slider to change the dimming. Escape returns to ordinary focus; Space pauses/resumes.

In a task's tag field, select an existing tag from the suggestions, or type a new one as before. Garden has the green landscape, seasonal styling, shop/inventory and credit ledger. Your remaining credits are also visible in the sidebar.

Open Music & Sound → Music for five lo-fi tracks and one original space-ambient track. For your legally owned Interstellar audio, click Import local audio, select your files and open My tracks. No Interstellar soundtrack is bundled. The three downloaded tracks are CC0; attribution is in public/music/ATTRIBUTION.md.

Imported audio stays on this device and is not included in task JSON backups. Keep your original files. README contains the complete feature, backup, sandbox and build documentation.
