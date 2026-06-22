# p3saveedit

Client-side **Patapon 3** (PSP) save editor for European saves (`UCES01421`).  
All decryption and parsing runs in your browser — **save files are never uploaded**.

Planned public site: [p3saveedit.com](https://p3saveedit.com) (Cloudflare Pages).

## Status


| Area                                 | Status                                            |
| ------------------------------------ | ------------------------------------------------- |
| Import & decrypt (Camellia)          | Working — 178,848-byte slots (e.g. DATA03–DATA05) |
| Import & decrypt (P3Hash + Camellia) | Working — 178,864-byte slots (DATA01/02) via WASM |
| Dashboard (hero, class, playtime)    | Working                                           |
| Full save editing                    | In progress                                       |
| Regions beyond EU (`UCES01421`)      | Not yet                                           |


## Quick start

```bash
git clone https://github.com/pavlik97104/p3saveedit.git
cd p3saveedit
npm install
npm run dev
```

Open the app, then drop a save folder (`UCES01421_DATA0x`) or `SECURE.BIN` + `PARAM.SFO`.

P3Hash WASM is **prebuilt** in `public/` for DATA01/DATA02. To rebuild after changing `p3hashlib/`:

```bash
npm run build:p3hash-wasm   # requires Emscripten (see docs/p3hash-workflow.md)
```

## Save files


| File         | Role                                   |
| ------------ | -------------------------------------- |
| `PARAM.SFO`  | Load-screen preview (read-only in app) |
| `SECURE.BIN` | Gameplay savedata                      |
| `ICON0.PNG`  | XBM icon (pass-through on export)      |


## Development

```bash
npm test          # crypto pipeline (no sample saves required)
npm run build     # production bundle → dist/
npm run lint
```

Optional: place your own EU save folders under `sample savefile/` (gitignored) to run extra local verification via `node scripts/verify-local-samples.mjs`.

See [docs/offsets.md](docs/offsets.md) for verified field layout and [docs/ROADMAP.md](docs/ROADMAP.md) for project plan.

## Deploy

- **GitHub** — source of truth; CI runs tests on push/PR (`[.github/workflows/ci.yml](.github/workflows/ci.yml)`).
- **Cloudflare Pages** — static hosting for the built site. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## After editing (PSP / PPSSPP)

Patapon 3 validates an unknown save hash. After exporting, use the **Disable HCheck** CWCheat and re-save in-game. Details: [docs/hash-workflow.md](docs/hash-workflow.md).

**Always back up your save folder before editing.**

## Repository layout

```
src/           React app + crypto pipeline
public/        Static assets + prebuilt p3hash.wasm
p3hashlib/     Vendored libP3Hash (Owocek) + Windows p3h.exe reference
scripts/       Verification & WASM build helpers
docs/          Offsets, deployment, crypto notes
```

## License

[MIT](LICENSE) — see [NOTICE](NOTICE) for third-party components.

## Credits

- **Madwig p3save** (`p3s.exe`) — save structure research  
- **Owocek libP3Hash** — P3Hash cipher for 178,864-byte saves  
- **Apollo Save Tool** — Camellia key and community save tooling

