# Contributing

Thanks for helping improve p3saveedit.

## Before you start

- Read [docs/ROADMAP.md](docs/ROADMAP.md) — **load/display** is the current priority; large editing features may wait.
- Run tests locally: `npm test`
- EU saves (`UCES01421`) only for now unless you are explicitly adding another region.

## Development setup

```bash
npm install
npm run dev
```

Rebuild P3Hash WASM only if you change `p3hashlib/`:

```bash
npm run build:p3hash-wasm
```

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Keep changes focused; match existing TypeScript and React patterns.
3. Add or update tests in `scripts/verify-*.mjs` when changing decrypt or validation logic.
4. Ensure `npm test` and `npm run build` pass.
5. Do not commit personal save files. For optional local testing, use a gitignored `sample savefile/` folder (see `scripts/verify-local-samples.mjs`).

## Reporting issues

Include:

- SECURE.BIN size (178,848 vs 178,864)
- TITLE_ID from PARAM.SFO
- Error message from the app
- Whether the save works in PPSSPP / Apollo Save Tool

Never attach saves with data you are not comfortable making public.

## Code of conduct

Be respectful in issues and PRs. This is a hobby reverse-engineering / preservation tool.
