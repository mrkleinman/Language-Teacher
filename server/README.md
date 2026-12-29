# Language Teacher server (runs on your own computer)

The same code as the Netlify functions (`netlify/`), behind plain HTTP, so nothing depends on Netlify credits.
Data is stored as files in `server-data/` (git-ignored). Back that folder up.

Routes: `/api/sync`, `/api/jobs` (+ the background run), `/api/anthropic`, `/api/deepseek`, `/api/mcp/<code>`, `/health`.

## Settings (`server/.env`, never committed; one `NAME=value` per line)
- `LT_ACCESS_CODE`  the site access code the app sends (required)
- `ANTHROPIC_API_KEY`  for the Claude Haiku option (optional)
- `LT_ALLOWED_ORIGINS`  default `https://mrkleinman.github.io`
- `LT_CHATGPT_KEY`  optional code for the ChatGPT connector
- `PORT` (default 8787), `LT_DATA_DIR` (default `./server-data`)

## Run
```
npm ci
node tools/build-engine.mjs        # transpiles index.html for the server jobs; run again after every app release
node --import ./server/register.mjs server/index.mjs
```
`server/start.bat` does all of that on Windows. It first pulls this branch, then merges `origin main`, so every app release reaches the server at its next start.
