# StudyFlow build notes (internal progress)
Project: /home/ubuntu/studyflow (Electron + Vite + React + TS + Tailwind3 + zustand + recharts + lucide + date-fns)
User: student, wants cross-platform (Linux/macOS/Windows) desktop app, Focus To-Do style UI (screenshots: light task list w/ 3 columns, dark fern focus screen w/ tick ring "25:00", "Start to Focus", bottom toolbar Fullscreen/Timer Mode/White Noise, right panel Focus time today/Today tasks/Today's focus records; report page w/ stat cards, pomodoro records grid, donut, goal calendar). PRD at /home/ubuntu/upload/StudyFlow_PRD.md (MVP list sec 15).
Assets: public/bg/{fern,forest,lake,rain,night}.jpg, public/icon.png, build/icon.png (1024), build/tray.png(32), build/tray@2x.png
DONE files: src/lib/{types,utils,gamification,audio,desktop,actions,filters}.ts, src/store/{ui,app,timer}.ts, src/index.css, src/main.tsx (hash #mini -> MiniTimer), src/App.tsx,
 src/components/{Sidebar,TaskList,TaskDetail,BottomTimerBar,Toasts,Modals,SoundMixer,DayTimeline,Sprite,ui,useNow}.tsx, src/views/{FocusView,GardenView,ReportView}.tsx
TODO: src/views/{HomeView,RevisionView,ExamsView,HabitsView,SettingsView}.tsx, src/MiniTimer.tsx, electron/main.cjs + preload.cjs (window.studyflow API: sendTimerState,setMiniVisible,onCommand,onMiniState,miniCommand,showMain,flash,notify; isDesktop, platform),
 package.json "build" config electron-builder (AppImage/deb, win nsis/portable/zip, mac dmg/zip), GH Actions workflow, README/LICENSE, tsc check, screenshots via playwright (vite preview), package builds.
Fix pending: GardenScene add top margin for tall sprites.
UPDATE 21:30: All views + MiniTimer + electron/main.cjs+preload.cjs + package.json build config DONE. tsc/vite OK. Playwright shots in /home/ubuntu/shots (scripts/shots.py, shots2.py; preview on :4173). Electron smoke OK (STUDYFLOW_SMOKE env). NEXT: package linux/win/mac -> release/, README, LICENSE, .github/workflows/build.yml, source zip, deliver.
