# p3save port notes

## Extracted from `p3s.exe` (Madwig p3save v1.0.0.0)

- **Stack:** Python 3.9 + PyQt5
- **Modules:** `data`, `data_methods`, `mainwindow`
- **Bundled:** `res/ext/key.bin` (Camellia key), `p3h.exe` (LibP3Hash), `psp.exe`
- **Catalogs:** `itemparam.param`, `skillparam.param`, `itemmsg.msg`, `unitnamemsg.msg`

Extracted to `research/p3s-extract/`.

## P3Hash (178,864-byte saves)

Owocek’s **libP3Hash** lives in `p3hashlib/`. Same logic as Madwig’s `p3h.exe`. See `docs/p3hash-workflow.md`.

Build browser WASM: `npm run build:p3hash-wasm` (requires Emscripten).

## Load failures in p3save

Some slots (178,864-byte class) may use P3Hash encryption without Camellia-only decrypt producing valid structure. p3saveedit detects this and shows an error.

## Credits

Field layout inspired by Madwig's p3save. Disable HCheck CWCheat adapted by Madwig from Owocek (EUR/USA).
