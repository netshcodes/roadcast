#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../../.."

PORT="${PORT:-4173}"

# One read-only check: is this instance worth driving?
curl -sf "http://localhost:$PORT/" >/dev/null && echo "server ok on http://localhost:$PORT/"
node -e "import('playwright').then(() => console.log('playwright ok'))"
