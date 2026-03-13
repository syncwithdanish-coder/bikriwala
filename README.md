# Bikriwala — Production E-Commerce Platform

Full-stack e-commerce for handcrafted crockery. Built for scale.

**Stack:** Next.js 14 · FastAPI · PostgreSQL · Redis · Razorpay · SendGrid · WhatsApp

---

## Quick Start

### 1. Clone and configure
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
# Edit both .env files with your keys
```

### 2. Start with Docker (recommended)
```bash
docker-compose up -d
```

### 3. Or run locally
```bash
# Terminal 1 — Backend
cd backend
pip install -r requirements.txt
python seed.py       # Creates DB tables + sample data
uvicorn app.main:app --reload

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```

### 4. First-time admin setup
Go to **http://localhost:3000/admin/setup** to create your admin account.

---

## Features

### Customer
- 🛒 Browse + search products by category
- 👤 Register / login with persistent sessions (JWT)
- 🛍️ Cart with free shipping progress bar
- 🏷️ Coupon code discounts at checkout
- 💳 Razorpay payments (UPI, Cards, Wallets, Netbanking)
- 📦 Real-time order tracking with timeline
- 📱 WhatsApp + email confirmations and status updates
- 📋 "My Orders" page for logged-in customers

### Admin Panel (`/admin`)
- 📊 Dashboard with revenue, order stats, low-stock alerts
- 📦 Full product management — add, edit, archive with image URLs
- 🗂️ Order management — filter by status, update with one click
- 🏷️ Coupon manager — percentage/flat, expiry, usage limits
- 👥 Customer list

### Notifications (automated)
| Event | Customer | Admin |
|-------|----------|-------|
| Order placed | ✉️ Email + 💬 WhatsApp | ✉️ Email + 💬 WhatsApp |
| Payment confirmed | included above | included above |
| Status updated | ✉️ Email + 💬 WhatsApp | — |
| New registration | ✉️ Welcome email | ✉️ Email |

### Scalability
- Redis caching on product endpoints (120s TTL)
- SlowAPI rate limiting (200 req/min per IP)
- Background tasks for all notifications (non-blocking)
- Docker Compose with health checks
- Connection pooling via SQLAlchemy

---

## Environment Variables

### Backend
| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `SECRET_KEY` | ✅ | JWT signing key (min 32 chars) |
| `REDIS_URL` | ✅ | Redis connection string |
| `RAZORPAY_KEY_ID` | ✅ | Razorpay public key |
| `RAZORPAY_KEY_SECRET` | ✅ | Razorpay secret key |
| `SENDGRID_API_KEY` | Optional | Leave blank to disable emails |
| `ADMIN_EMAIL` | Optional | Receives admin alerts |
| `TWILIO_ACCOUNT_SID` | Optional | Leave blank to disable WhatsApp |
| `ADMIN_WHATSAPP` | Optional | Your WhatsApp number |

### Frontend
| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_URL` | ✅ | Backend API URL |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | ✅ | Razorpay public key |

---

## API Docs
Visit **http://localhost:8000/api/docs** in development.

## Deploy
See **docs/DEPLOYMENT.md** for Vercel + Railway deployment guide.
See **docs/WHATSAPP_SETUP.md** for WhatsApp notification setup.
