#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js not found in PATH. Install Node.js 18+ (22.5+ recommended for OpenCode SQLite sync)." >&2
  exit 1
fi

echo "Starting KuroCat AI Desk on http://${HOST:-127.0.0.1}:${PORT:-4455} ..."
exec node "$SCRIPT_DIR/server.js" "$@"
