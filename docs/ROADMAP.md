# Project roadmap

## Phase 1 — Load & display (current focus)

- [x] Client-side Camellia decrypt for 178,848-byte `SECURE.BIN`
- [x] P3Hash + Camellia for 178,864-byte saves (WASM in `public/`)
- [x] PARAM.SFO parsing and dashboard preview
- [x] Robust decrypt validation (long playtimes, PARAM-guided matching)
- [ ] Broader real-world save compatibility testing
- [ ] Clear error messages for unsupported regions / corrupt files

## Phase 2 — Editing

- [ ] General tab: hero name, class, level, playtime
- [ ] Additional verified offsets (ka-ching, jewels, etc.)
- [ ] Export with re-encryption for PSP
- [ ] Integrity / hash workflow documentation in UI

## Phase 3 — Publish

- [x] Prepare repository for GitHub (license, CI, docs)
- [ ] GitHub public repository
- [ ] Cloudflare Pages production deploy (`p3saveedit.com`)
- [ ] Issue templates & contributor guidelines

## Phase 4 — Later

- [ ] Other regions (US/JP title IDs) if formats differ
- [ ] Deeper editor tabs (units, items, quests) as offsets are confirmed

## Hosting plan

1. **GitHub** — code, issues, pull requests, Actions CI  
2. **Cloudflare Pages** — build `dist/` from `main`, custom domain, free SSL  

No backend required: the app is a static SPA; privacy is a core feature.
