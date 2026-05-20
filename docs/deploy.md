# Deploy for testing (free)

**Stack:** Netlify (React app) + Render (Express API) + free MySQL host.

| Part | Host | URL example |
|------|------|-------------|
| Frontend | [Netlify](https://www.netlify.com) | `https://your-app.netlify.app` |
| API | [Render](https://render.com) free Web Service | `https://follow-the-path-api.onrender.com` |
| Database | [TiDB Cloud](https://tidbcloud.com) or [db4free.net](https://www.db4free.net) | MySQL connection |

Render’s free API **sleeps after ~15 minutes** of no traffic; the first request after that can take 30–60 seconds.

---

## 1. Free MySQL database

### Option A — TiDB Cloud (recommended)

1. Sign up → create a **Serverless** cluster (MySQL compatible).
2. Create a database (e.g. `followthepath`).
3. Note **host**, **port**, **user**, **password**, **database name**.
4. Allow connections from anywhere (or Render’s IPs if you restrict).
5. TiDB requires TLS (included in the repo via `apps/api/certs/isrgrootx1.pem`).
6. **Important:** In TiDB → your cluster → **Networking** / **IP access**, allow **all IPs** (`0.0.0.0/0`) or Render cannot connect (your home IP alone is not enough).

### Option B — db4free.net

1. Sign up → create a database.
2. Use the hostname, username, password, and database name they give you.
3. Good for quick tests; less reliable long term.

---

## 2. Load schema and missions (from your PC)

In `apps/api`, copy env and point at the **hosted** database:

```bash
cd apps/api
cp .env.example .env
```

Edit `.env`:

```env
DB_HOST=your-mysql-host
DB_PORT=3306
DB_USER=your-user
DB_PASSWORD=your-password
DB_NAME=your-database-name
DB_SSL=true
```

Run once:

```bash
npm install
npm run setup-db
```

You should see: `Done — 6 missions in …`

---

## 3. Deploy the API on Render

1. Push this repo to **GitHub**.
2. [Render](https://dashboard.render.com) → **New** → **Web Service** → connect the repo.
3. Settings:

   | Field | Value |
   |-------|--------|
   | Root Directory | `apps/api` |
   | Runtime | Node |
   | Build Command | `npm install` |
   | Start Command | `npm start` |
   | Plan | Free |

4. **Environment** (same DB values as step 2, plus):

   | Variable | Value |
   |----------|--------|
   | `DB_HOST` | your host |
   | `DB_PORT` | `3306` |
   | `DB_USER` | … |
   | `DB_PASSWORD` | … |
   | `DB_NAME` | … |
   | `DB_SSL` | `true` (optional if host contains `tidbcloud.com` or port is `4000`) |
   | `JWT_SECRET` | long random string (32+ chars) |
   | `CORS_ORIGIN` | `https://YOUR-SITE.netlify.app` (fill after step 4) |
   | `WEB_ORIGIN` | same as `CORS_ORIGIN` |
   | `PASSWORD_RESET_DEV_EXPOSE` | `false` |

5. Deploy → open `https://YOUR-SERVICE.onrender.com/api/health` → should return `{"ok":true}`.

On first boot, the API runs `ensureSchema()` (users, leaderboard tables).

**Optional:** import `render.yaml` as a Blueprint, then set secret env vars in the dashboard.

---

## 4. Deploy the frontend on Netlify

1. [Netlify](https://app.netlify.com) → **Add site** → **Import from Git**.
2. Netlify reads `netlify.toml` at the repo root (`base = apps/web`, etc.).
3. **Site configuration → Environment variables:**

   | Variable | Value |
   |----------|--------|
   | `VITE_API_BASE` | `https://YOUR-SERVICE.onrender.com` (no trailing slash) |

4. Deploy.

5. Copy your Netlify URL (e.g. `https://something.netlify.app`).

6. Back on **Render**, set `CORS_ORIGIN` and `WEB_ORIGIN` to that URL → **Manual Deploy** to restart the API.

---

## 5. Smoke test

1. Open the Netlify URL.
2. Home page lists missions.
3. Register / sign in.
4. Start a mission **after** signing in → finish a run.
5. Leaderboard shows your score on that mission’s tab.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Missions empty | Run `npm run setup-db` against production DB |
| CORS error in browser | `CORS_ORIGIN` on Render must exactly match Netlify URL (https, no trailing slash) |
| API 500 / DB errors | Check Render logs; verify `DB_*` and `DB_SSL` |
| Slow first load | Render free tier waking up — wait and retry |
| `npm ci` fails on Netlify | Ensure `package-lock.json` is committed under `apps/web` |

---

## Redeploy after code changes

- **Netlify:** auto-deploys on push to main (if connected).
- **Render:** auto-deploys on push; or **Manual Deploy** in the dashboard.

After changing `VITE_API_BASE`, trigger a **new Netlify build** (env vars are baked in at build time).
