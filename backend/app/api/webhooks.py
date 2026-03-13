"""
Razorpay webhook endpoint.

Set this URL in your Razorpay Dashboard → Settings → Webhooks:
  https://yourdomain.com/api/webhooks/razorpay

Events to subscribe: payment.captured, payment.failed, order.paid
Webhook Secret: set RAZORPAY_WEBHOOK_SECRET in .env
"""

from fastapi import APIRouter, Request, HTTPException, BackgroundTasks, Depends
from sqlalchemy.orm import Session
import hmac, hashlib, json, logging
from app.core.database import get_db
from app.core.config import settings
from app.models import Order, OrderStatus, OrderTrackingEvent
from app.services.notifications import notify_order_placed

router = APIRouter(prefix="/webhooks", tags=["webhooks"])
logger = logging.getLogger(__name__)


def _verify_webhook_signature(payload_body: bytes, signature: str) -> bool:
    if not settings.RAZORPAY_WEBHOOK_SECRET:
        logger.warning("RAZORPAY_WEBHOOK_SECRET not set — skipping webhook verification")
        return True
    expected = hmac.new(
        settings.RAZORPAY_WEBHOOK_SECRET.encode(),
        payload_body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


@router.post("/razorpay")
async def razorpay_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    body = await request.body()
    signature = request.headers.get("x-razorpay-signature", "")

    if not _verify_webhook_signature(body, signature):
        logger.warning("Invalid Razorpay webhook signature")
        raise HTTPException(status_code=400, detail="Invalid signature")

    try:
        event = json.loads(body)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload")

    event_type = event.get("event")
    logger.info(f"Razorpay webhook: {event_type}")

    if event_type == "payment.captured":
        payment = event.get("payload", {}).get("payment", {}).get("entity", {})
        razorpay_order_id = payment.get("order_id")
        razorpay_payment_id = payment.get("id")

        order = db.query(Order).filter(
            Order.razorpay_order_id == razorpay_order_id
        ).first()

        if order and order.payment_status != "paid":
            order.payment_status = "paid"
            order.razorpay_payment_id = razorpay_payment_id
            order.status = OrderStatus.paid
            db.add(OrderTrackingEvent(
                order_id=order.id,
                status=OrderStatus.paid,
                message="Payment captured successfully (webhook confirmed).",
            ))
            db.commit()
            db.refresh(order)
            background_tasks.add_task(notify_order_placed, order)
            logger.info(f"Order {order.order_number} marked paid via webhook")

    elif event_type == "payment.failed":
        payment = event.get("payload", {}).get("payment", {}).get("entity", {})
        razorpay_order_id = payment.get("order_id")

        order = db.query(Order).filter(
            Order.razorpay_order_id == razorpay_order_id
        ).first()

        if order and order.payment_status == "pending":
            order.payment_status = "failed"
            db.commit()
            logger.info(f"Order {order.order_number} payment failed (webhook)")

    return {"status": "ok"}
