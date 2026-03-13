import razorpay
import hmac
import hashlib
from app.core.config import settings

client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))


def create_razorpay_order(amount_rupees: float, order_number: str) -> dict:
    """Create a Razorpay order. Amount in rupees, converted to paise."""
    amount_paise = int(round(amount_rupees * 100))
    return client.order.create(data={
        "amount": amount_paise,
        "currency": "INR",
        "receipt": order_number,
        "notes": {"order_number": order_number, "store": "Bikriwala"},
    })


def verify_payment_signature(
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
) -> bool:
    """Verify Razorpay HMAC signature to confirm genuine payment."""
    body = f"{razorpay_order_id}|{razorpay_payment_id}"
    expected = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode(),
        body.encode(),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, razorpay_signature)
