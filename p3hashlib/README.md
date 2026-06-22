# libP3Hash (Patapon 3 save encryption layer)

Owocek’s **libP3Hash** — an extra 16-byte-block cipher used on some Patapon 3 `SECURE.BIN` files (notably the **178,864-byte** size class: `DATA01` / `DATA02`).

Madwig’s **p3save** ships the same logic as `p3h.exe` (bundled in `p3s.exe`).

## How it fits with Camellia

| Slot size | Typical slots | Layers (on disk) |
|-----------|---------------|------------------|
| 178,848 B | DATA03, DATA04 | **Camellia-256 ECB** only |
| 178,864 B | DATA01, DATA02 | **P3Hash** + **Camellia-256 ECB** (order commutes: P3Hash→Camellia = Camellia→P3Hash) |

The editor already decrypts the **178,848** class in the browser. The **178,864** class still needs a working **P3Hash** implementation in JavaScript/WASM.

## Files in this folder

| File | Purpose |
|------|---------|
| `libP3Hash.hpp` / `libP3Hash.cpp` | Reference C++ (Owocek, 2019) |
| `bin/p3h.exe` | Prebuilt CLI from p3save (`p3h.exe in out d` / `e`) |
| `wasm/export.cpp` | Emscripten wrapper (build → `public/p3hash.wasm`) |

## Build WebAssembly (for browser)

1. Install [Emscripten SDK](https://emscripten.org/docs/getting_started/downloads.html).
2. From repo root:

```bash
npm run build:p3hash-wasm
```

3. Output: `public/p3hash.wasm` + `public/p3hash.js` (loaded by the app when present).

## Node verification (reference CLI)

```bash
# Compare auto-generated TS port vs p3h.exe (must reach 100% before enabling in browser)
npm run generate:p3hash
node scripts/compare-p3hash-ref.mjs
```

## Credits

- **libP3Hash** — Owocek (2019)
- **p3h.exe** — Madwig p3save / p3s.exe
