## What works today

| Save class | Size | Browser editor |
|------------|------|----------------|
| DATA03 / DATA04 / DATA05 | 178,848 bytes | Camellia decrypt — **working** |
| DATA01 / DATA02 | 178,864 bytes | P3Hash + Camellia (WASM in `public/`) — **working** |

## Decrypt order (178,864-byte class)

On disk the body is encrypted as **Camellia(P3Hash(plaintext))** (16-byte footer preserved separately). Decrypt:

1. Camellia-decrypt the first 178,848 bytes
2. P3Hash-decrypt the result (`p3hash_decrypt_buffer` / `p3h.exe … d`)

Export reverses: P3Hash encrypt, then Camellia encrypt.

## Browser path

Prebuilt artifacts live in `public/p3hash.js` and `public/p3hash.wasm` (committed for CI and Cloudflare Pages).

To rebuild after editing `p3hashlib/`:

1. Install [Emscripten](https://emscripten.org/docs/getting_started/downloads.html).
2. Run from repo root:

```bash
npm run build:p3hash-wasm
```

On Windows, set `EMSDK` to your emsdk folder if needed (see `scripts/build-p3hash-wasm.mjs`).

3. Restart the dev server — the app loads WASM automatically.

## Node reference (p3h.exe)

```powershell
p3hashlib\bin\p3h.exe sample savefile\UCES01421_DATA01\SECURE.BIN out.bin d
```

## Credits

- **libP3Hash** — Owocek (2019), [owodzeg/libP3Hash](https://github.com/owodzeg/libP3Hash)
- **p3h.exe** — Madwig p3save
