#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"
VERSION="$(awk -F'"' '/"version"[[:space:]]*:/ {print $4; exit}' package.json)"

usage() {
  cat <<EOF
StudyFlow ${VERSION:-unknown} helper
Usage: bash studyflow.sh [command]   (default: desktop)

  desktop        Install missing dependencies, build and open; no second server
  desktop-safe   Same setup, but keep Electron's normal OS sandbox
  install        Reinstall locked dependencies (internet required)
  dev            Browser-only development server, not the normal desktop launch
  check          TypeScript check
  test           Regression tests (Node.js 22.15+)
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
  echo 'Node.js/npm not found. Install Node.js 22.12+ with npm, reopen Terminal and run this same launcher again.' >&2
  exit 1
fi
if [[ "${EUID:-$(id -u)}" -eq 0 ]]; then
  echo 'Run StudyFlow as your normal user, NOT with sudo.' >&2
  exit 1
fi
case "${1:-desktop}" in
  desktop) npm start ;;
  desktop-safe) npm run start:safe ;;
  install) npm ci --no-audit --no-fund ;;
  dev) npm run dev ;;
  check) npm run typecheck ;;
  test) npm test ;;
  build) npm run build ;;
  package) npm run dist ;;
  package-linux) npm run dist:linux ;;
  package-win) npm run dist:win ;;
  package-mac) npm run dist:mac ;;
  *) usage; exit 1 ;;
esac
