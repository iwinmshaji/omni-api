# OmniAPI – One API. Multiple AI Models.

A unified AI API gateway. Connect your own OpenAI, Google Gemini, Anthropic Claude and DeepSeek keys, then call all of them through **one endpoint** with **one OmniAPI key**. You also get automatic fallback, a playground and usage analytics.

**Stack:** React 18 + Vite · Express 5 (Netlify Functions) · MongoDB (Mongoose) · hosted on Netlify.

---

## 1. Install

Requires **Node.js 20+**.

```bash
npm install                 # installs everything in package.json
npm install -g netlify-cli  # for local dev + deploying (optional but recommended)
```

| Package | Why |
|---|---|
| react, react-dom, react-router-dom | Frontend + routing |
| lucide-react | Icons |
| express, cors | API |
| mongoose | MongoDB |
| serverless-http | Runs Express inside a Netlify Function |
| vite, @vitejs/plugin-react | Build tool (dev) |
| concurrently | Runs API + web together without Netlify CLI (dev) |

## 2. MongoDB (Atlas, free tier)

1. Go to https://cloud.mongodb.com and create a free **M0** cluster.
2. **Database Access** → add a user with a password (role: *Read and write to any database*).
3. **Network Access** → add `0.0.0.0/0`. Netlify Functions do not have fixed IP addresses.
4. **Connect → Drivers** → copy the connection string, e.g.
   `mongodb+srv://omni:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`

Collections (`users`, `apikeys`, `usagelogs`) are created automatically. Usage logs expire after 90 days.

## 3. Environment variables

Copy `.env.example` to `.env` and fill it in:

| Variable | Required | Value |
|---|---|---|
| `MONGODB_URI` | ✅ | Atlas connection string |
| `MONGODB_DB` | – | Database name (default `omniapi`) |
| `ENCRYPTION_KEY` | ✅ | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `GATEWAY_TIMEOUT_MS` | – | Total time per request incl. fallbacks (default `9000`) |

> ⚠️ Never change `ENCRYPTION_KEY` after users have saved provider keys, because their saved keys will no longer decrypt.
> You do **not** put OpenAI/Gemini/Claude/DeepSeek keys in env vars. Each user adds their own on the Profile page.

## 4. Run locally

```bash
netlify dev        # http://localhost:8888  (site + functions, same as production)
# or, without Netlify CLI:
npm run dev:full   # web http://localhost:5173, API http://localhost:8787
npm test           # backend self-test (no DB needed)
```

## 5. Deploy to Netlify

1. Push the project to GitHub.
2. Netlify → **Add new site → Import from Git** → pick the repo. Build settings come from `netlify.toml` (build `npm run build`, publish `dist`, functions `netlify/functions`).
3. **Site configuration → Environment variables** → add `MONGODB_URI` and `ENCRYPTION_KEY` (and optional ones).
4. Deploy. Check `https://<your-site>.netlify.app/api/health`.

Or from the CLI: `netlify login && netlify init && netlify env:import .env && netlify deploy --prod`.

## 6. Where users get provider keys

| Provider | Key page |
|---|---|
| OpenAI | https://platform.openai.com/api-keys |
| Google Gemini | https://aistudio.google.com/app/apikey |
| Anthropic | https://console.anthropic.com/settings/keys |
| DeepSeek | https://platform.deepseek.com/api_keys |

The model list lives in `shared/catalog.js`. Providers rename models often, so edit that file to add or rename models. Unlisted models also work as `provider/model-id` (e.g. `openai/gpt-4.1`).

## How identity works (no passwords)

- Entering a username creates the account and returns a private **access token** (`omni_at_…`), shown once.
- The browser keeps the token and sends it with every dashboard request. The server stores only its SHA-256 hash.
- On another device, users enter their **username + access token**. A username alone never grants access.
- Provider keys are encrypted with AES-256-GCM and are never returned by the API.
- OmniAPI keys (`omni_sk_…`) are separate. They only work on `/api/v1/*` and are stored hashed.

## API

```
POST /api/v1/chat/completions   Authorization: Bearer omni_sk_...
GET  /api/v1/models
```

See the in-app **Docs** page for the full request/response format and JavaScript/Python examples.

## Project structure

```
netlify/functions/api.js   Netlify entry (wraps Express)
server/app.js              Express app + routes
server/lib/gateway.js      Routing, fallback, usage logging
server/lib/providers.js    OpenAI / Gemini / Claude / DeepSeek adapters
server/models/             User, ApiKey, UsageLog
shared/catalog.js          Providers + models (used by API and UI)
src/                       React app (pages, components, styles)
public/hero-bg.webp        Background artwork
```

## Known limits

- No streaming responses yet.
- Netlify free functions time out at 10 s. Long generations (or a slow provider followed by fallbacks) can hit that limit.
- No rate limiting on username creation. Add one before a public launch.
