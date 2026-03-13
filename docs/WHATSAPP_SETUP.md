# WhatsApp Notification Setup

Two providers are supported. Pick one.

---

## Option A — Twilio (Recommended for India)

Twilio has the best delivery rates in India and a free sandbox for testing.

### 1. Create a Twilio account
- Go to https://www.twilio.com and sign up (free trial includes credits)
- From the dashboard note your **Account SID** and **Auth Token**

### 2. Enable WhatsApp Sandbox (for testing)
- Go to Messaging → Try it out → Send a WhatsApp message
- You'll get a number like `+14155238886`
- Send the join code from your phone to that number on WhatsApp
  e.g. `join bikriwala-test`
- Your phone is now connected to the sandbox

### 3. Set environment variables
```env
WHATSAPP_PROVIDER=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_WHATSAPP_FROM=+14155238886
ADMIN_WHATSAPP=+919876543210   # your own WhatsApp number
```

### 4. Go live (production)
- Apply for a WhatsApp Business number in Twilio console
- Twilio → Messaging → Senders → WhatsApp Senders → Request Access
- Once approved, replace TWILIO_WHATSAPP_FROM with your approved number
- Costs ~₹0.50–₹1 per message

---

## Option B — Meta Cloud API (Free)

Free but requires Meta Business verification and template approval (~1–2 weeks).

### 1. Create a Meta Business account
- Go to https://business.facebook.com

### 2. Set up WhatsApp Business Platform
- Go to https://developers.facebook.com → My Apps → Create App
- Choose Business → Add WhatsApp product
- Under WhatsApp → Getting Started, get your:
  - **Temporary access token** (expires in 24h; generate a permanent one later)
  - **Phone Number ID**

### 3. Create a permanent access token
- Go to Business Settings → System Users → Add System User
- Assign your WhatsApp app with full_control permission
- Generate token → copy it

### 4. Create a message template (for outbound notifications)
- WhatsApp Manager → Message Templates → Create Template
- Category: TRANSACTIONAL
- Name: `order_confirmation`
- Body: Write your template with variables like `{{1}}` for order number
- Submit for review (usually approved within 24–48 hours)

### 5. Set environment variables
```env
WHATSAPP_PROVIDER=meta
META_WHATSAPP_TOKEN=your_permanent_token
META_WHATSAPP_PHONE_ID=1234567890
META_WHATSAPP_TEMPLATE=order_confirmation   # name of your approved template
ADMIN_WHATSAPP=+919876543210
```

---

## Testing

After setting env vars, restart your backend and place a test order.
You should receive WhatsApp messages on both the customer number and ADMIN_WHATSAPP.

Check backend logs for delivery status:
```bash
uvicorn app.main:app --reload --log-level info
```

Look for lines like:
```
INFO  WhatsApp (Twilio) sent to +919876543210
```

If you see warnings instead:
```
WARNING  Twilio credentials not configured — skipping WhatsApp
```
…double-check your .env values and restart the server.

---

## Message Preview

### Customer receives:
```
🛍️ Order Confirmed — Bikriwala

Hi Rahul! Your order is confirmed.

Order: #BW-XK7P2Q

Items:
  • Matte White Dinner Set ×1 — ₹1,499

Subtotal: ₹1,499
Shipping: Free 🎉
Total Paid: ₹1,499

📦 Shipping to:
12 MG Road, Bandra West
Mumbai, Maharashtra — 400050

Expected delivery: 3–6 business days after dispatch.

Questions? Just reply to this message. 😊
— Team Bikriwala
```

### Admin receives:
```
🔔 New Order — Bikriwala

#BW-XK7P2Q  •  ₹1,499

👤 Rahul Sharma
📱 +919876543210
📧 rahul@email.com

📦 Matte White Dinner Set ×1

📍 Mumbai, Maharashtra 400050

💳 Payment: PAID
🆔 pay_NxXxxxxxxx
```
