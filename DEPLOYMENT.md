# Linkora Production Deployment Guide

This guide documents how to deploy **Linkora** across:
- **MongoDB Atlas** (isolated `linkora` database)
- **Render** (Express.js backend Web Service)
- **Vercel** (React + Vite frontend SPA)

> **Security notice:** Never commit `.env` files, database passwords, JWT secrets, or live customer data to GitHub or any documentation.

---

## 1. MongoDB Atlas Setup (`linkora` Database Isolation)

Even if other projects share the same MongoDB Atlas cluster, Linkora is engineered to store all data exclusively inside its dedicated `linkora` database (`dbName: 'linkora'` enforced in `backend/src/config/db.js`).

### 1.1 Create or Select an Atlas Cluster
1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com).
2. Create an M0 (or dedicated) cluster, or select an existing cluster.
3. Under **Browse Collections**, click **Create Database**:
   - **Database Name:** `linkora`
   - **Initial Collection Name:** `users`
4. Linkora manages these collections inside the `linkora` database:
   - `users`
   - `links`
   - `click_events`
   - `refresh_tokens`
   - `sessions`

> **Important:** Linkora does not run `dropDatabase()` or destructive collection drops on startup. Mongoose automatically ensures indexes on these collections within `linkora`.

### 1.2 Create a Restricted Database User
1. Go to **Security → Database Access → Add New Database User**.
2. Choose **Password** authentication and generate a strong password.
3. Under **Database User Privileges**, choose **Built-in Role → Specific Privileges** (or **Add Specific Privilege**) and scope permissions strictly to the `linkora` database:
   - Role: `readWrite` on database `linkora`
   - Do **not** grant `atlasAdmin` or access to other project databases.

### 1.3 Configure Network Access
1. Go to **Security → Network Access**.
2. **Do not** leave `0.0.0.0/0` enabled permanently in production.
3. Retrieve your Render service's **Static Outbound IP Addresses** from the Render Dashboard (**Service → Connect / Outbound IPs**).
4. Add each Render outbound IP (or CIDR range) to the Atlas IP Access List.
   - *(Note: If deploying on a Render tier without static outbound IPs during initial setup, add the outbound IP ranges listed in Render's documentation or upgrade to a Render plan with static outbound IPs.)*

### 1.4 Obtain the Connection URI
1. Click **Connect → Drivers** on your Atlas cluster.
2. Copy the SRV URI and explicitly include `/linkora` in the path:
   ```text
   mongodb+srv://<username>:<password>@<cluster-host>/linkora?retryWrites=true&w=majority&appName=Linkora
   ```

### 1.5 Generate Independent Production Secrets
Run locally to generate independent 64-byte hex secrets for each secret variable:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
Generate separate values for:
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `CSRF_SECRET`
- `ANALYTICS_IP_SALT`

---

## 2. Backend Deployment — Render

### 2.1 Connect Repository & Create Web Service
1. Push your repository to GitHub (confirm `.gitignore` excludes all `.env` files).
2. In the [Render Dashboard](https://dashboard.render.com), click **New + → Web Service** (or import `render.yaml`).
3. Connect your GitHub repository and configure:
   - **Name:** `linkora-api`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`

### 2.2 Configure Backend Environment Variables in Render
Add the following environment variables in **Render → Environment** (refer to `backend.env.example`):

| Variable | Value / Format |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | `mongodb+srv://<user>:<password>@<cluster>/linkora?retryWrites=true&w=majority` |
| `MONGODB_DB_NAME` | `linkora` |
| `JWT_ACCESS_SECRET` | Independent 64+ char random hex |
| `JWT_REFRESH_SECRET` | Independent 64+ char random hex (different from access secret) |
| `JWT_ACCESS_EXPIRES_IN` | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | `7d` |
| `CSRF_SECRET` | Independent 64+ char random hex |
| `ANALYTICS_IP_SALT` | Independent 32+ char random hex |
| `CLIENT_URL` | Your exact Vercel frontend origin, e.g. `https://linkora-app.vercel.app` (no trailing slash) |
| `APP_BASE_URL` | Your exact Render backend URL (or custom short domain), e.g. `https://linkora-api.onrender.com` |
| `COOKIE_DOMAIN` | Leave empty for default cross-origin `.onrender.com` cookies, or `.yourdomain.com` if using subdomains under one custom parent domain |

> Render injects `PORT` automatically. `backend/src/config/env.js` reads `process.env.PORT` and binds cleanly.

### 2.3 Verify Deployed API Health
Once Render finishes deploying, visit:
```text
https://<your-render-service>.onrender.com/health
```
Confirm HTTP `200` and JSON output:
- `"status": "ok"`
- `"database": "linkora"`
- `"dbConnected": true`

---

## 3. Frontend Deployment — Vercel

### 3.1 Import Project in Vercel
1. In the [Vercel Dashboard](https://vercel.com), click **Add New… → Project**.
2. Import your GitHub repository.
3. Configure Build & Output Settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`

### 3.2 Configure Frontend Environment Variables
In **Vercel → Settings → Environment Variables** (refer to `frontend.env.example`):

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | `https://<your-render-service>.onrender.com` (no trailing slash) |

> Never put `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, or `CSRF_SECRET` in Vercel environment variables.

### 3.3 SPA Rewrites
`frontend/vercel.json` is already configured with:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```
This ensures refreshing `/dashboard`, `/links`, `/analytics`, `/settings`, or `/unlock/:code` resolves cleanly to the React Router SPA.

---

## 4. Final Cross-Origin Integration & Verification

### 4.1 CORS, Cookies & Custom Domains
1. Ensure `CLIENT_URL` on Render matches the exact deployed Vercel origin (e.g., `https://app.yourdomain.com` or `https://your-project.vercel.app`, comma-separated if multiple origins are needed). Never use `*`.
2. In production (`NODE_ENV=production`), the backend sets cookies with:
   - `httpOnly: true`
   - `secure: true`
   - `sameSite: 'none'` (required when Vercel and Render are on separate domains)
3. **Recommended for production reliability:** Attach custom subdomains under the same parent domain (for example `app.yourdomain.com` on Vercel and `api.yourdomain.com` on Render, with `COOKIE_DOMAIN=.yourdomain.com`). This avoids third-party cookie blocking in privacy-hardened browsers (Safari ITP, Brave, etc.).

### 4.2 End-to-End Smoke Checklist
Run through these checks after both services are live:
1. **Health & DB isolation:** `GET https://<api-host>/health` returns `database: "linkora"` and `dbConnected: true`.
2. **Browser Console & Network:** Open your deployed Vercel URL with DevTools open; verify zero CORS errors and `GET /api/auth/csrf` returns `200`.
3. **Authentication flow:**
   - Sign up a new account → verify redirect to `/dashboard`.
   - Reload `/dashboard` → verify session persists via HttpOnly cookie.
   - Open `/settings` → verify active session appears in the sessions list.
   - Wait or trigger token refresh (`POST /api/auth/refresh`) and verify rotation succeeds.
   - Log out → verify protected routes redirect back to `/login`.
4. **URL Shortening & Redirects:**
   - Create a standard short link, a custom alias link, and a password-protected link.
   - Visit the short URL (`https://<api-host>/<alias>`) → verify `302` redirect to destination.
   - Visit the password-protected short URL → verify redirect to `/unlock/<alias>`, enter password, and confirm redirect.
   - Download a QR code PNG and verify it scans to the short URL.
5. **Analytics Verification:**
   - Open `/analytics` and toggle `Last 7 days`, `Last 30 days`, `Last 90 days`, and `Custom range`.
   - Confirm all 5 Recharts visualizations update from real MongoDB `click_events` records.
6. **Atlas Inspection:**
   - Open MongoDB Atlas → **Browse Collections** → confirm documents exist only inside the `linkora` database (`users`, `links`, `click_events`, `refresh_tokens`, `sessions`).
