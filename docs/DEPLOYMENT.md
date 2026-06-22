# Deployment

This app is a **static Vite SPA**. No server, database, or API keys are required for production.

## GitHub

### First-time setup

1. On [GitHub](https://github.com/new), create a new repository (e.g. `p3saveedit`). **Do not** add a README, `.gitignore`, or license — this repo already has them.
2. Update `package.json` → `repository.url` with your repo URL.
3. Optionally set `VITE_GITHUB_REPO_URL` in `.env` (see `.env.example`) for the in-app Contact link.
4. From the project root on your machine:

```bash
git add .
git commit -m "Initial commit: Patapon 3 EU save editor"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/p3saveedit.git
git push -u origin main
```

If you have not run `git init` yet: `git init` first, then the steps above.

### What gets committed

| Include | Exclude (`.gitignore`) |
|---------|-------------------------|
| `public/p3hash.js`, `public/p3hash.wasm` | `node_modules/`, `dist/` |
| Source, docs, scripts | `research/go-src/`, local `.bin` probes |
| `p3hashlib/` sources + `bin/p3h.exe` | `.env`, secrets, `sample savefile/` (optional local tests) |

Prebuilt WASM avoids needing Emscripten on CI or Cloudflare.

### CI

GitHub Actions (`.github/workflows/ci.yml`) runs on push and pull requests:

- `npm ci`
- `npm test`
- `npm run build`

## Cloudflare Pages

### Connect repository

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select your GitHub repo and branch (`main`).

### Build settings

| Setting | Value |
|---------|--------|
| Framework preset | None (or Vite if offered) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `/` |
| Node.js version | `22` (or match `.nvmrc`) |

### Environment variables (optional)

| Name | Example | Purpose |
|------|---------|---------|
| `VITE_GITHUB_REPO_URL` | `https://github.com/YOUR_USERNAME/p3saveedit` | Contact modal link |
| `NODE_VERSION` | `22` | Pin Node on Pages if needed |

### Custom domain

1. Pages project → **Custom domains** → add `p3saveedit.com` (and `www` if desired).
2. Follow Cloudflare DNS instructions (usually automatic if the domain is on Cloudflare).

### SPA routing

`public/_redirects` is copied into `dist/` so client-side routes resolve to `index.html` if you add routing later.

### WASM

`p3hash.wasm` is served from the site root (`/p3hash.wasm`). Cloudflare Pages serves `.wasm` with the correct MIME type. No extra configuration is required if the file is present in `dist/` after build (Vite copies everything from `public/`).

### Manual deploy (optional)

```bash
npm run build
npx wrangler pages deploy dist --project-name=p3saveedit
```

Requires [Wrangler](https://developers.cloudflare.com/workers/wrangler/) and a Cloudflare account.

## Post-deploy checklist

- [ ] Import works for 178,848 and 178,864-byte saves
- [ ] P3Hash WASM loads (check dropzone status: “ready”)
- [ ] Custom domain + HTTPS
- [ ] README repository URL updated
- [ ] Backup / HCheck warnings visible in Help
