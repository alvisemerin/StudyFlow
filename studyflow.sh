#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

usage() {
  cat <<'EOF'
StudyFlow 1.2 helper
Usage: ./studyflow.sh [command]   (default: desktop)

  install        Install npm dependencies (Node.js 22.12+ required)
  desktop        Build and open the app; Linux local-development sandbox fallback
  desktop-safe   Build and open with Electron's normal sandbox
  dev            Start the browser development server
  check          Run the TypeScript check
  build          Build the renderer
  package        Build installers for this operating system
  package-linux  Build AppImage, deb and tar.gz on Linux
  package-win    Build Windows installers (requires Wine on Linux)
  package-mac    Build macOS packages (run on macOS)
  help           Show this help
EOF
}

if [[ "${1:-desktop}" == help || "${1:-}" == --help ]]; then usage; exit 0; fi
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo 'Node.js and npm were not found. Install Node.js 22.12+ and run this script again.' >&2
  exit 1
fi
if [[ "${1:-desktop}" != install && ! -d node_modules ]]; then
  echo 'First run: ./studyflow.sh install' >&2
  exit 1
fi
if [[ "${EUID:-$(id -u)}" -eq 0 ]]; then
  echo 'Run StudyFlow as your normal user, NOT with sudo.' >&2
  exit 1
fi

case "${1:-desktop}" in
  install) npm install ;;
  dev) npm run dev ;;
  desktop)
    npm run build
    if [[ "$(uname -s)" == Linux ]]; then
      echo 'Local development: Chromium OS sandbox disabled to work around Linux permissions.'
      echo 'Only use trusted local content. For normal sandboxing, see desktop-safe in README.'
      npx electron . --no-sandbox
    else
      npx electron .
    fi ;;
  desktop-safe) npm run start:safe ;;
  check) npm run typecheck ;;
  build) npm run build ;;
  package) npm run dist ;;
  package-linux) npm run dist:linux ;;
  package-win) npm run dist:win ;;
  package-mac) npm run dist:mac ;;
  *) usage; exit 1 ;;
esac
