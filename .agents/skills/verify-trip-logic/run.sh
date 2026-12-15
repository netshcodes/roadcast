#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../../.."

BUILD_DIR="$(mktemp -d "${TMPDIR:-/tmp}/roadcast-trip-build.XXXXXX")"
cleanup() {
  rm -rf "$BUILD_DIR"
}
trap cleanup EXIT

# Compile the real module with the repo's own TypeScript, then check the compiled code.
# node10 resolution is deprecated in TypeScript 6; the flag keeps this pinned to the repo's tsc.
./node_modules/.bin/tsc src/trip/index.ts \
  --ignoreConfig \
  --outDir "$BUILD_DIR" \
  --module commonjs \
  --moduleResolution node \
  --ignoreDeprecations 6.0 \
  --target es2022 \
  --strict \
  --skipLibCheck

TRIP_BUILD="$BUILD_DIR" node .agents/skills/verify-trip-logic/check.mjs
