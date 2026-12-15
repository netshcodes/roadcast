#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../../.."

PORT="${PORT:-4173}"
BASE_URL="http://localhost:$PORT"
RUN_ID="$(date -u +%Y%m%dT%H%M%SZ)"
EVIDENCE_DIR="${EVIDENCE_DIR:-artifacts/verify-roadcast/$RUN_ID}"

# Never double-drive a shared instance: two runs would fight over the same server.
if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Port $PORT is already in use; refusing to double-drive a shared instance. Set PORT to another port." >&2
  exit 2
fi

mkdir -p "$EVIDENCE_DIR"
npm run dev -- --port "$PORT" --strictPort >"$EVIDENCE_DIR/dev-server.log" 2>&1 &
SERVER_PID=$!

cleanup() {
  # Kill only the server this run started, never by process name.
  kill "$SERVER_PID" 2>/dev/null || true
  wait "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT

ready=0
for _ in $(seq 1 100); do
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    break
  fi
  if curl -sf "$BASE_URL/" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 0.2
done

if [ "$ready" -ne 1 ]; then
  echo "Dev server did not become ready on $BASE_URL. See $EVIDENCE_DIR/dev-server.log" >&2
  exit 1
fi

BASE_URL="$BASE_URL" EVIDENCE_DIR="$EVIDENCE_DIR" node .agents/skills/verify-roadcast/drive.mjs
echo "Evidence: $EVIDENCE_DIR"
