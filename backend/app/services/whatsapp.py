import httpx
import logging
from app.core.config import settings
from app.models import Order

logger = logging.getLogger(__name__)


def _normalize_number(phone: str) -> str:
    n = phone.strip().replace(" ", "").replace("-", "")
    if not n.startswith("+"):
        n = f"+91{n}" if len(n) == 10 else f"+{n}"
    return n


def _send_via_twilio(to: str, msg: str) -> bool:
    if not all([settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN, settings.TWILIO_WHATSAPP_FROM]):
        logger.warning("Twilio credentials not configured — skipping WhatsApp")
        return False
    try:
        r = httpx.post(
            f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json",
            data={"From": f"whatsapp:{settings.TWILIO_WHATSAPP_FROM}", "To": f"whatsapp:{to}", "Body": msg},
            auth=(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN),
            timeout=10,
        )
        if r.status_code == 201:
            logger.info(f"WhatsApp (Twilio) sent to {to}")
            return True
        logger.error(f"Twilio {r.status_code}: {r.text}")
        return False
    except Exception as e:
        logger.error(f"Twilio error: {e}")
        return False


def _send_via_meta(to: str, msg: str) -> bool:
    if not all([settings.META_WHATSAPP_TOKEN, settings.META_WHATSAPP_PHONE_ID]):
        logger.warning("Meta credentials not configured — skipping WhatsApp")
        return False
    try:
        if settings.META_WHATSAPP_TEMPLATE:
            payload = {"messaging_product": "whatsapp", "to": to.lstrip("+"), "type": "template",
                       "template": {"name": settings.META_WHATSAPP_TEMPLATE, "language": {"code": "en"},
                                    "components": [{"type": "body", "parameters": [{"type": "text", "text": msg[:1024]}]}]}}
        else:
            payload = {"messaging_product": "whatsapp", "to": to.lstrip("+"), "type": "text", "text": {"body": msg}}
        r = httpx.post(
            f"https://graph.facebook.com/v19.0/{settings.META_WHATSAPP_PHONE_ID}/messages",
            json=payload,
            headers={"Authorization": f"Bearer {settings.META_WHATSAPP_TOKEN}", "Content-Type": "application/json"},
            timeout=10,
        )
        if r.status_code == 200:
            logger.info(f"WhatsApp (Meta) sent to {to}")
            return True
        logger.error(f"Meta {r.status_code}: {r.text}")
        return False
    except Exception as e:
        logger.error(f"Meta error: {e}")
        return False


def _send(to: str, msg: str):
    if not to:
        return
    number = _normalize_number(to)
    provider = getattr(settings, "WHATSAPP_PROVIDER", "twilio").lower()
    if provider == "meta":
        _send_via_meta(number, msg)
    else:
        _send_via_twilio(number, msg)


def send_whatsapp_order_confirmation(order: Order):
    items = "\n".join(f"  • {i.product_name} ×{i.quantity} — ₹{i.subtotal:,.0f}" for i in order.items)
    msg = (
        f"🛍️ *Order Confirmed — Bikriwala*\n\n"
        f"Hi {order.customer_name}! Your order is confirmed.\n\n"
        f"*Order:* #{order.order_number}\n\n"
        f"*Items:*\n{items}\n\n"
        f"Subtotal: ₹{order.subtotal:,.0f}\n"
        f"Shipping: {'Free 🎉' if order.shipping_charge == 0 else f'₹{order.shipping_charge:,.0f}'}\n"
        f"*Total: ₹{order.total:,.0f}*\n\n"
        f"📦 {order.address_line1}, {order.city}, {order.state} {order.postal_code}\n\n"
        f"Delivery in 3–6 business days. Questions? Reply here 😊\n— Team Bikriwala"
    )
    _send(order.customer_phone, msg)


def send_whatsapp_admin_notification(order: Order):
    if not settings.ADMIN_WHATSAPP:
        return
    items = ", ".join(f"{i.product_name} ×{i.quantity}" for i in order.items)
    msg = (
        f"🔔 *New Order — Bikriwala*\n\n"
        f"*#{order.order_number}* • ₹{order.total:,.0f}\n\n"
        f"👤 {order.customer_name}\n📱 {order.customer_phone}\n📧 {order.customer_email}\n\n"
        f"📦 {items}\n📍 {order.city}, {order.state} {order.postal_code}\n\n"
        f"💳 {order.payment_status.upper()}\n🆔 {order.razorpay_payment_id or 'pending'}"
    )
    _send(settings.ADMIN_WHATSAPP, msg)


def send_whatsapp_status_update(order: Order, message: str):
    msg = (
        f"📦 *Order Update — Bikriwala*\n\n"
        f"Hi {order.customer_name}!\n\n"
        f"Order *#{order.order_number}* is now *{order.status.value.upper()}*.\n\n"
        f"{message}\n\n"
        + (f"🚚 Tracking: {order.courier or ''} {order.tracking_number}\n\n" if order.tracking_number else "")
        + f"Track at: {settings.FRONTEND_URL}/track/{order.order_number}"
    )
    _send(order.customer_phone, msg)
