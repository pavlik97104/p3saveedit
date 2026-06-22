#!/usr/bin/env bash
# Build libP3Hash to WebAssembly for the browser editor.
# Requires Emscripten (emcc) on PATH — https://emscripten.org/docs/getting_started/downloads.html
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public"
mkdir -p "$OUT"
emcc "$ROOT/p3hashlib/wasm/export.cpp" "$ROOT/p3hashlib/libP3Hash.cpp" \
  -I"$ROOT/p3hashlib" \
  -O2 \
  -s EXPORTED_FUNCTIONS='["_p3hash_decrypt_buffer","_p3hash_encrypt_buffer","_malloc","_free"]' \
  -s EXPORTED_RUNTIME_METHODS='["cwrap","getValue","setValue"]' \
  -s ALLOW_MEMORY_GROWTH=1 \
  -s MODULARIZE=1 \
  -s EXPORT_NAME=createP3HashModule \
  -o "$OUT/p3hash.js"
echo "Wrote $OUT/p3hash.js and $OUT/p3hash.wasm"
