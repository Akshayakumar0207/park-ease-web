# 🅿 ParkEase — Smart Parking Finder

Real-time parking finder/booking app. **Real-time confirmed working**: the
backend pushes live updates over Socket.IO (`slots_updated`, `lot_added`,
`lot_updated`, `lot_removed`) on every booking, cancellation, lot change, and
via a 20-second background simulation — the frontend listens for these and
updates the UI instantly, no polling needed. This was tested end-to-end
(see "What was fixed" below).

Stack: React + Vite (frontend), Flask + Flask-SocketIO + MySQL (backend).

---

## What was broken (deploy blockers) — now fixed

1. **`socket.js` hardcoded `http://localhost:5000`** — the WebSocket would
   never connect once the frontend was deployed anywhere but localhost.
   Now reads `VITE_SOCKET_URL` (env-configurable), falls back to localhost for dev.
2. **`api.js` used a bare relative `/api` path** — only worked locally via
   the Vite dev-proxy. In production (frontend and backend on different
   domains) every API call 404'd against the frontend's own host.
   Now reads `VITE_API_URL` and builds the full backend URL.
3. **Backend ignored the `PORT` env var** most cloud hosts (Render/Railway/
   Heroku) inject automatically, using only `FLASK_PORT`. Now checks `PORT`
   first, `FLASK_PORT` as local fallback.
4. **No CORS origin control** — was wildcard `*` combined with
   `supports_credentials=True` (an invalid combination). Now
   `CORS_ORIGINS` is env-configurable (comma-separated list), credentials off.
5. **No SSL option for hosted MySQL** — most managed MySQL providers
   (Railway, Aiven, PlanetScale) require TLS. Added `DB_SSL=true` env flag.
6. **Real `.env` with secrets was committed** — replaced with a placeholder,
   added `.gitignore`, and a proper `.env.example` for both frontend and backend.
7. **`FLASK_DEBUG` defaulted to `true`** — flipped default to `false` (safe
   for production; still override locally).

All of the above was verified end-to-end in a real environment: MySQL
schema loaded, Flask backend started, register/login/lots/nearby/booking
endpoints tested via curl, and a live Socket.IO client confirmed it receives
a `slots_updated` event within ~instant of a booking being made. The
frontend (`npm run build`) also builds cleanly.

---

## Project structure

```
backend/    Flask + Flask-SocketIO + MySQL API
frontend/   React + Vite SPA
```

---

## Local development

### 1. MySQL
```
cd backend
# In MySQL Workbench (or `mysql -u root -p < schema.sql`):
#   File → Open SQL Script → schema.sql → Execute ⚡
# Expect: ✅ Done — lots:6
```

### 2. Backend config
```
cd backend
cp .env.example .env
# edit .env: set DB_PASSWORD to your local MySQL password
```

### 3. Run backend
```
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux
pip install -r requirements.txt
python app.py
```
Success: `✅ MySQL connected` + `🚀 Running on http://0.0.0.0:5000`

### 4. Run frontend
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 — the Vite dev proxy forwards `/api` to
`localhost:5000` automatically, and the socket defaults to `localhost:5000`,
so you don't need to set any `VITE_*` env vars for local dev.

---

## Deploying to production

You need three things: a **hosted MySQL database**, a **backend host**
(runs the Flask/Socket.IO server), and a **frontend host** (serves the
built static site). Below uses Railway (DB) + Render (backend) +
Vercel (frontend) as a concrete free-tier path — swap in whatever hosts you prefer.

### Step 1 — Hosted MySQL
Create a MySQL database on Railway, Aiven, or PlanetScale (all have free
tiers). Note the host, port, user, password, and database name. Run
`backend/schema.sql` against it (e.g. `mysql -h <host> -P <port> -u <user> -p < schema.sql`,
or paste it into the provider's SQL console).

### Step 2 — Backend (Render)
1. Push this repo to GitHub (see git commands below).
2. On Render: **New → Web Service** → connect your repo → set **Root
   Directory** to `backend`.
3. **Build Command:** `pip install -r requirements.txt`
   **Start Command:** `python app.py`
4. Add environment variables (Render dashboard → Environment):
   ```
   DB_HOST=<your hosted MySQL host>
   DB_PORT=3306
   DB_USER=<your db user>
   DB_PASSWORD=<your db password>
   DB_NAME=parkease
   DB_SSL=true
   JWT_SECRET=<generate a long random string>
   FLASK_DEBUG=false
   CORS_ORIGINS=https://your-frontend.vercel.app
   ```
   (Render sets `PORT` automatically — don't set it yourself.)
5. Deploy. Confirm it's live: `curl https://your-backend.onrender.com/api/health`
   should return `{"status":"ok","db":"connected"}`.

### Step 3 — Frontend (Vercel)
1. On Vercel: **New Project** → import the same repo → set **Root
   Directory** to `frontend`.
2. Framework preset: Vite. Build command `npm run build`, output dir `dist`
   (Vercel usually auto-detects these).
3. Add environment variables (Vercel dashboard → Settings → Environment Variables):
   ```
   VITE_API_URL=https://your-backend.onrender.com
   VITE_SOCKET_URL=https://your-backend.onrender.com
   ```
4. Deploy. Once live, go back to Render and update `CORS_ORIGINS` to your
   actual Vercel URL, then redeploy the backend.

### Step 4 — Verify end-to-end
- Open the deployed frontend, register an account, browse nearby lots.
- Open two browser tabs; book a slot in one — the other tab's slot
  count should update live within a second or two (Socket.IO push).

---

## Git push commands

```bash
cd parkme-updated
git init
git add .
git commit -m "ParkEase: real-time parking finder with env-configurable deploy"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

If you already have a repo and are just pushing this update:
```bash
git add .
git commit -m "Fix production deploy: env-configurable API/socket URLs, PORT binding, CORS, DB SSL"
git push
```

**Never commit `backend/.env` or `frontend/.env` with real secrets** —
`.gitignore` already excludes them; only the `.env.example` files are tracked.

---

## Features
- 🔐 Register / Login with JWT auth
- 👤 Profile setup after first login (location + vehicle)
- 📍 Nearby parking within 2–10 km (Haversine SQL)
- ⚡ Real-time slot updates via Socket.IO — confirmed working end-to-end
- 🅿 Book a slot (UPI / Card / Cash)
- 🎫 My Bookings with cancel
- 🏠 Rent your parking space with AI-assisted pricing tiers
