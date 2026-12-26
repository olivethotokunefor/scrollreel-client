# Scrollreel Client

React + Vite + TypeScript + Tailwind frontend for **Scrollreel** — turns a website link or uploaded full-page screenshot into a smooth scrolling video for LinkedIn and portfolios.

Companion backend: [`scrollreel-server`](https://github.com/olivethotokunefor/scrollreel-server)

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Set `VITE_API_URL` in `.env` (see `.env.example`) to point at your backend (defaults to `http://localhost:3001`).

## Build & typecheck

```bash
npm run typecheck
npm run build
```

## Deploy to Netlify

1. Import this repository in Netlify (auto-configured via `netlify.toml`).
2. Add environment variable:
   - `VITE_API_URL` = your deployed Render server URL (no trailing slash).
3. Deploy.
