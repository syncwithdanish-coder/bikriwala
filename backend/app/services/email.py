import logging
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail
from app.core.config import settings
logger = logging.getLogger(__name__)


def _send(to_email: str, subject: str, html: str):
    if not settings.SENDGRID_API_KEY:
        logger.warning("SENDGRID_API_KEY not set — skipping email")
        return
    try:
        msg = Mail(from_email=settings.FROM_EMAIL, to_emails=to_email, subject=subject, html_content=html)
        SendGridAPIClient(settings.SENDGRID_API_KEY).send(msg)
    except Exception as e:
        logger.error(f"Email failed to {to_email}: {e}")


def _items_html(order):
    return "".join(
        f"<tr><td style='padding:8px 0;border-bottom:1px solid #eee'>{i.product_name}</td>"
        f"<td style='padding:8px 0;border-bottom:1px solid #eee;text-align:center'>{i.quantity}</td>"
        f"<td style='padding:8px 0;border-bottom:1px solid #eee;text-align:right'>₹{i.subtotal:,.0f}</td></tr>"
        for i in order.items
    )


def _base_html(content: str) -> str:
    return f"""
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#2c2c2a">
      <div style="background:#2c2c2a;padding:24px 32px">
        <h1 style="color:#faf7f2;font-size:22px;margin:0">bikriwala</h1>
        <p style="color:#a89880;margin:4px 0 0;font-size:13px">handcrafted crockery for modern homes</p>
      </div>
      <div style="padding:32px">{content}</div>
      <div style="background:#f5f0e8;padding:16px 32px;font-size:12px;color:#888;text-align:center">
        © Bikriwala — Questions? Reply to this email.
      </div>
    </div>"""


def send_order_confirmation(order):
    content = f"""
    <p style="font-size:16px">Hi {order.customer_name},</p>
    <p style="color:#555">Thank you for your order! We'll start processing it right away.</p>
    <div style="background:#faf7f2;border-radius:8px;padding:16px 20px;margin:20px 0">
      <p style="margin:0 0 4px;font-size:13px;color:#888">Order number</p>
      <p style="margin:0;font-size:18px;font-weight:600">#{order.order_number}</p>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <thead><tr style="border-bottom:2px solid #eee">
        <th style="text-align:left;padding:8px 0;color:#888;font-weight:500">Item</th>
        <th style="text-align:center;padding:8px 0;color:#888;font-weight:500">Qty</th>
        <th style="text-align:right;padding:8px 0;color:#888;font-weight:500">Amount</th>
      </tr></thead>
      <tbody>{_items_html(order)}</tbody>
    </table>
    <div style="margin-top:16px;text-align:right;font-size:14px">
      <p style="margin:4px 0;color:#888">Subtotal: ₹{order.subtotal:,.0f}</p>
      <p style="margin:4px 0;color:#888">Shipping: {"Free" if order.shipping_charge == 0 else f"₹{order.shipping_charge:,.0f}"}</p>
      {"" if order.discount == 0 else f"<p style='margin:4px 0;color:#27500a'>Discount: -₹{order.discount:,.0f}</p>"}
      <p style="margin:8px 0 0;font-size:16px;font-weight:600">Total: ₹{order.total:,.0f}</p>
    </div>
    <div style="margin-top:24px;padding:16px;background:#f5f0e8;border-radius:8px;font-size:13px">
      <p style="margin:0 0 6px;font-weight:600">Shipping to</p>
      <p style="margin:0;color:#555;line-height:1.6">
        {order.address_line1}{", " + order.address_line2 if order.address_line2 else ""}<br>
        {order.city}, {order.state} — {order.postal_code}
      </p>
    </div>
    <p style="margin-top:24px;font-size:13px;color:#888">Expected delivery: 3–6 business days after dispatch.</p>
    """
    _send(order.customer_email, f"Order Confirmed — #{order.order_number}", _base_html(content))


def send_order_status_update(order, message: str):
    status_colors = {
        "processing": "#854f0b", "shipped": "#185fa5",
        "delivered": "#27500a", "cancelled": "#a32d2d",
    }
    color = status_colors.get(order.status.value, "#2c2c2a")
    content = f"""
    <p style="font-size:16px">Hi {order.customer_name},</p>
    <p style="color:#555">There's an update on your order <strong>#{order.order_number}</strong>.</p>
    <div style="background:#faf7f2;border-radius:8px;padding:16px 20px;margin:20px 0;border-left:4px solid {color}">
      <p style="margin:0 0 4px;font-size:13px;color:#888">Status</p>
      <p style="margin:0 0 8px;font-size:18px;font-weight:600;color:{color}">{order.status.value.title()}</p>
      <p style="margin:0;font-size:14px;color:#555">{message}</p>
    </div>
    {"" if not order.tracking_number else f"<p style='font-size:13px;color:#555'>Tracking: <strong>{order.courier or ''} {order.tracking_number}</strong></p>"}
    <p style="margin-top:16px;font-size:13px;color:#888">
      Track your order at: {settings.FRONTEND_URL}/track/{order.order_number}
    </p>
    """
    _send(order.customer_email, f"Order Update — #{order.order_number}: {order.status.value.title()}", _base_html(content))


def send_admin_notification(order):
    items_text = ", ".join(f"{i.product_name} ×{i.quantity}" for i in order.items)
    content = f"""
    <h2 style="color:#2c2c2a">New Order — #{order.order_number}</h2>
    <table style="width:100%;font-size:14px;border-collapse:collapse">
      <tr><td style="padding:6px 0;color:#888;width:40%">Customer</td><td><strong>{order.customer_name}</strong></td></tr>
      <tr><td style="padding:6px 0;color:#888">Phone</td><td>{order.customer_phone}</td></tr>
      <tr><td style="padding:6px 0;color:#888">Email</td><td>{order.customer_email}</td></tr>
      <tr><td style="padding:6px 0;color:#888">Items</td><td>{items_text}</td></tr>
      <tr><td style="padding:6px 0;color:#888">Total</td><td><strong style="color:#854f0b">₹{order.total:,.0f}</strong></td></tr>
      <tr><td style="padding:6px 0;color:#888">Address</td><td>{order.address_line1}, {order.city}, {order.state} {order.postal_code}</td></tr>
      <tr><td style="padding:6px 0;color:#888">Payment</td><td style="font-family:monospace">{order.razorpay_payment_id or "pending"}</td></tr>
    </table>
    """
    if settings.ADMIN_EMAIL:
        _send(settings.ADMIN_EMAIL, f"[Bikriwala] New Order ₹{order.total:,.0f} — #{order.order_number}", _base_html(content))


def send_welcome_email(customer):
    content = f"""
    <p style="font-size:16px">Welcome to Bikriwala, {customer.name}! 🎉</p>
    <p style="color:#555">Your account is ready. Start exploring our handcrafted crockery collection.</p>
    <div style="margin:24px 0">
      <a href="{settings.FRONTEND_URL}/products"
         style="background:#2c2c2a;color:#faf7f2;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px">
        Shop now →
      </a>
    </div>
    <p style="font-size:13px;color:#888">Free shipping on orders above ₹999. Happy shopping!</p>
    """
    _send(customer.email, "Welcome to Bikriwala!", _base_html(content))


def send_admin_new_customer(customer):
    content = f"""
    <h2 style="color:#2c2c2a">New Customer Registered</h2>
    <table style="width:100%;font-size:14px;border-collapse:collapse">
      <tr><td style="padding:6px 0;color:#888;width:40%">Name</td><td><strong>{customer.name}</strong></td></tr>
      <tr><td style="padding:6px 0;color:#888">Email</td><td>{customer.email}</td></tr>
      <tr><td style="padding:6px 0;color:#888">Phone</td><td>{customer.phone or "—"}</td></tr>
      <tr><td style="padding:6px 0;color:#888">Joined</td><td>{customer.created_at}</td></tr>
    </table>
    """
    if settings.ADMIN_EMAIL:
        _send(settings.ADMIN_EMAIL, f"[Bikriwala] New Customer: {customer.name}", _base_html(content))
