# Bikriwala — Deployment Guide

Two options: **Railway** (backend + DB + Redis) + **Vercel** (frontend). Cheapest production setup for India.

---

## Option A — Railway + Vercel (Recommended)

### Step 1: Deploy backend to Railway

1. Go to https://railway.app → New Project → Deploy from GitHub repo
2. Select your repo, set **root directory** to `backend`
3. Railway auto-detects Python. Set the start command:
   ```
   uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 2
   ```
4. Add a **PostgreSQL** plugin from Railway dashboard — it auto-sets `DATABASE_URL`
5. Add a **Redis** plugin — it auto-sets `REDIS_URL`
6. Set all environment variables (from `backend/.env.example`) in Railway's Variables tab:
   ```
   SECRET_KEY=<generate with: python -c "import secrets; print(secrets.token_hex(32))">
   RAZORPAY_KEY_ID=rzp_live_...
   RAZORPAY_KEY_SECRET=...
   RAZORPAY_WEBHOOK_SECRET=...
   SENDGRID_API_KEY=...
   ADMIN_EMAIL=you@bikriwala.com
   FROM_EMAIL=orders@bikriwala.com
   FRONTEND_URL=https://bikriwala.vercel.app
   ENVIRONMENT=production
   WHATSAPP_PROVIDER=twilio
   ADMIN_WHATSAPP=+919876543210
   TWILIO_ACCOUNT_SID=...
   TWILIO_AUTH_TOKEN=...
   TWILIO_WHATSAPP_FROM=+14155238886
   ```
7. Railway gives you a URL like `https://bikriwala-backend.up.railway.app`

### Step 2: Seed the database

In Railway → your backend service → shell (or via `railway run`):
```bash
python seed.py
```

### Step 3: Deploy frontend to Vercel

1. Go to https://vercel.com → New Project → Import GitHub repo
2. Set **Root Directory** to `frontend`
3. Framework: **Next.js** (auto-detected)
4. Add environment variables:
   ```
   NEXT_PUBLIC_API_URL=https://bikriwala-backend.up.railway.app/api
   NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_...
   ```
5. Deploy → Vercel gives you `https://bikriwala.vercel.app`

### Step 4: Update FRONTEND_URL in Railway
Go back to Railway → backend Variables → update:
```
FRONTEND_URL=https://bikriwala.vercel.app
```
Redeploy.

### Step 5: Set up Razorpay webhook
In Razorpay Dashboard → Settings → Webhooks → Add new webhook:
- URL: `https://bikriwala-backend.up.railway.app/api/webhooks/razorpay`
- Events: `payment.captured`, `payment.failed`
- Secret: (copy to `RAZORPAY_WEBHOOK_SECRET` env var)

### Step 6: Custom domain (optional)
- Vercel: Settings → Domains → add `bikriwala.com`
- Point your DNS `A` record to Vercel's IPs
- Update `FRONTEND_URL` in Railway once custom domain is live

---

## Option B — Docker on a VPS (DigitalOcean / Hetzner)

### 1. Get a server
- DigitalOcean Droplet: $12/mo (2GB RAM) is enough to start
- Ubuntu 22.04 LTS

### 2. Install Docker
```bash
curl -fsSL https://get.docker.com | bash
apt install docker-compose-plugin -y
```

### 3. Clone and configure
```bash
git clone https://github.com/youruser/bikriwala
cd bikriwala
cp backend/.env.example backend/.env
nano backend/.env   # fill in all values

cp frontend/.env.example frontend/.env.local
nano frontend/.env.local   # fill in values
```

### 4. Start everything
```bash
docker compose up -d --build
```

### 5. Seed database
```bash
docker compose exec backend python seed.py
```

### 6. Set up Nginx + SSL (optional but recommended)
```bash
apt install nginx certbot python3-certbot-nginx -y
```

Create `/etc/nginx/sites-available/bikriwala`:
```nginx
server {
    server_name bikriwala.com www.bikriwala.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

```bash
ln -s /etc/nginx/sites-available/bikriwala /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d bikriwala.com -d www.bikriwala.com
```

---

## Post-deployment checklist

- [ ] Visit `/admin/setup` to create your admin account (first time only)
- [ ] Place a test order using Razorpay test keys
- [ ] Verify you receive WhatsApp + email confirmation
- [ ] Switch to Razorpay **live keys** when ready
- [ ] Set `ENVIRONMENT=production` to disable `/api/docs`
- [ ] Test order tracking at `/track/<order-number>`
- [ ] Set up Razorpay webhook and test with a live payment
- [ ] Add your domain to Vercel/Nginx
- [ ] Enable Twilio WhatsApp live number (not sandbox) for production

---

## Scaling beyond one server

When you outgrow a single server:

1. **Database**: Move to managed PostgreSQL (Railway, Supabase, Neon) — zero ops
2. **Redis**: Move to Upstash Redis (serverless, free tier for low traffic)
3. **Multiple backend workers**: Increase `--workers` in uvicorn or add more Railway replicas
4. **CDN**: Put Cloudflare in front of your domain — free, improves speed across India
5. **Image storage**: Use Cloudinary (see upcoming feature) instead of storing image URLs manually

The current architecture handles ~500 concurrent users comfortably on a $12 VPS or Railway starter plan.
