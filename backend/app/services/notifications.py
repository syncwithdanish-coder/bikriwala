"""
Central notification dispatcher.
All email + WhatsApp notifications go through here.
Each function is safe to call as a BackgroundTask — never raises.
"""
import logging
from app.models import Order, Customer
from app.services.email import (
    send_order_confirmation,
    send_admin_notification,
    send_order_status_update,
    send_welcome_email,
    send_admin_new_customer,
)
from app.services.whatsapp import (
    send_whatsapp_order_confirmation,
    send_whatsapp_admin_notification,
    send_whatsapp_status_update,
)

logger = logging.getLogger(__name__)


def _safe(fn, *args, **kwargs):
    try:
        fn(*args, **kwargs)
    except Exception as e:
        logger.error(f"Notification error in {fn.__name__}: {e}")


def notify_order_placed(order: Order):
    """Customer: order confirmation. Admin: new order alert."""
    _safe(send_order_confirmation, order)
    _safe(send_admin_notification, order)
    _safe(send_whatsapp_order_confirmation, order)
    _safe(send_whatsapp_admin_notification, order)


def notify_order_status_changed(order: Order, message: str):
    """Customer gets status update via email + WhatsApp."""
    _safe(send_order_status_update, order, message)
    _safe(send_whatsapp_status_update, order, message)


def notify_customer_registered(customer: Customer):
    """Welcome email to customer + admin alert about new signup."""
    _safe(send_welcome_email, customer)
    _safe(send_admin_new_customer, customer)
