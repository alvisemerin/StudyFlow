#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
if [[ "${1:-desktop}" == desktop && ! -d node_modules ]]; then
  bash ./studyflow.sh install
fi
exec bash ./studyflow.sh "${1:-desktop}"
