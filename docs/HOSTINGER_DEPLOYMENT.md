# Hostinger Deployment Guide for Thakura

> **Important Plan Verification:** Do NOT assume every Hostinger shared hosting plan supports Node.js.
> - **Basic/Single Shared Hosting** supports static files (React/Vite `dist/`) only — it does **NOT** run a persistent Node.js/Express server.
> - **Hostinger Business / Cloud Web App Hosting (Node.js in hPanel)** supports standard Node.js/Express REST APIs deployed from GitHub with managed SSL and environment variables.
> - **Hostinger KVM VPS (recommended for scale)** gives full root access, dedicated RAM/CPU, PM2 process management, Nginx reverse proxy, and Certbot HTTPS.

---

## Option A: Hostinger Business / Cloud Web App Hosting (Managed Node.js)

### 1. Deploy the Backend API (`api.your-domain.com`)
1. Push the repository to GitHub (confirm `.env` is NOT committed).
2. In **hPanel → Websites → Add Website → Node.js App** (or Web App Hosting).
3. Connect your GitHub repo and configure:
   - **Root Directory:** `backend`
   - **Node Version:** `20` or `22` (LTS)
   - **Install Command:** `npm install --omit=dev`
   - **Start Command:** `npm start`
4. Add environment variables in hPanel:
   - `NODE_ENV=production`
   - `PORT` (use Hostinger's assigned port if specified, otherwise `4000`)
   - `CORS_ORIGINS=https://your-domain.com,https://www.your-domain.com`
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`
   - Optional: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
5. Attach custom subdomain `api.your-domain.com` and enable **Free SSL (HTTPS)**.
6. Verify: `https://api.your-domain.com/api/v1/health` returns JSON status.

### 2. Deploy the Frontend SPA (`your-domain.com`)
1. Create `frontend/.env.production` locally (or inject in build pipeline):
   ```env
   VITE_APP_NAME=Thakura
   VITE_API_BASE_URL=https://api.your-domain.com/api/v1
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
2. Build:
   ```bash
   npm --prefix frontend install
   npm --prefix frontend run build
   ```
3. Upload the contents of `frontend/dist/` (including `.htaccess`) to `public_html/` on Hostinger.
4. `frontend/public/.htaccess` is automatically copied into `dist/` and handles SPA routing fallback so refreshing `/app/invoices` or `/pricing` works without 404s.
5. Enable **Force HTTPS** in hPanel SSL settings.

---

## Option B: Hostinger KVM VPS (Recommended for Production Growth)

1. Provision **KVM 2** (Ubuntu 24.04 LTS), point DNS `A` records for `your-domain.com`, `www`, and `api.your-domain.com` to the VPS IP.
2. Install Node.js 22 LTS, Nginx, PM2, and Certbot:
   ```bash
   sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx git
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt install -y nodejs
   sudo npm install -g pm2
   ```
3. Clone repo to `/var/www/thakura`, configure `backend/.env`, install prod deps, start with PM2:
   ```bash
   cd /var/www/thakura/backend
   npm ci --omit=dev
   pm2 start src/server.js --name thakura-api
   pm2 save && pm2 startup
   ```
4. Build frontend with production env vars and serve `/var/www/thakura/frontend/dist` with Nginx (`try_files $uri $uri/ /index.html;`).
5. Proxy `api.your-domain.com` to `http://127.0.0.1:4000` in Nginx.
6. Run `sudo certbot --nginx -d your-domain.com -d www.your-domain.com -d api.your-domain.com`.

## Pre-Launch Checklist
- [ ] Supabase migrations `001`, `002`, `003` applied and RLS verified
- [ ] Supabase Auth redirect URLs updated to production domain
- [ ] `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` only present on backend
- [ ] `CORS_ORIGINS` strictly limited to production domain(s)
- [ ] `/api/v1/health` reports expected service statuses
- [ ] SSL active on both frontend and API domains
