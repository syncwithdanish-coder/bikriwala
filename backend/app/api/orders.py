from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.security import get_current_admin, get_optional_customer
from app.models import Order, OrderItem, OrderStatus, OrderTrackingEvent, Product, Coupon
from app.schemas import (
    CheckoutRequest, RazorpayOrderResponse, PaymentVerifyRequest,
    OrderOut, OrderStatusUpdate
)
from app.services.payment import create_razorpay_order, verify_payment_signature
from app.services.notifications import notify_order_placed, notify_order_status_changed
import random, string
from datetime import datetime, timezone

router = APIRouter(prefix="/orders", tags=["orders"])

FREE_SHIPPING_THRESHOLD = 999.0
SHIPPING_CHARGE = 99.0


def generate_order_number() -> str:
    return f"BW-{''.join(random.choices(string.ascii_uppercase + string.digits, k=6))}"


def _apply_coupon(code: str, subtotal: float, db: Session) -> tuple[float, Coupon | None]:
    if not code:
        return 0.0, None
    coupon = db.query(Coupon).filter(
        Coupon.code == code.upper().strip(), Coupon.is_active == True
    ).first()
    if not coupon:
        raise HTTPException(status_code=400, detail="Invalid coupon code")
    now = datetime.now(timezone.utc)
    if coupon.expires_at and coupon.expires_at < now:
        raise HTTPException(status_code=400, detail="Coupon has expired")
    if coupon.usage_limit and coupon.used_count >= coupon.usage_limit:
        raise HTTPException(status_code=400, detail="Coupon usage limit reached")
    if subtotal < coupon.min_order_value:
        raise HTTPException(status_code=400, detail=f"Minimum order ₹{coupon.min_order_value:,.0f} required")
    from app.models import CouponType
    if coupon.coupon_type == CouponType.percentage:
        discount = subtotal * (coupon.value / 100)
        if coupon.max_discount:
            discount = min(discount, coupon.max_discount)
    else:
        discount = coupon.value
    return round(min(discount, subtotal), 2), coupon


@router.post("/checkout", response_model=RazorpayOrderResponse)
def create_checkout(
    payload: CheckoutRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_customer=Depends(get_optional_customer),
):
    # Validate items and compute subtotal
    subtotal = 0.0
    line_items = []
    for cart_item in payload.items:
        product = db.query(Product).filter(
            Product.id == cart_item.product_id, Product.is_active == True
        ).first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Product {cart_item.product_id} not found")
        if product.stock < cart_item.quantity:
            raise HTTPException(status_code=400, detail=f"Only {product.stock} units of '{product.name}' available")
        subtotal += product.price * cart_item.quantity
        line_items.append((product, cart_item.quantity))

    discount, coupon = _apply_coupon(payload.coupon_code or "", subtotal, db)
    shipping = 0.0 if subtotal >= FREE_SHIPPING_THRESHOLD else SHIPPING_CHARGE
    total = round(subtotal - discount + shipping, 2)

    order = Order(
        order_number=generate_order_number(),
        customer_id=current_customer.id if current_customer else None,
        customer_name=payload.customer_name,
        customer_email=payload.customer_email,
        customer_phone=payload.customer_phone,
        address_line1=payload.address_line1,
        address_line2=payload.address_line2,
        city=payload.city,
        state=payload.state,
        postal_code=payload.postal_code,
        subtotal=subtotal,
        shipping_charge=shipping,
        discount=discount,
        coupon_code=coupon.code if coupon else None,
        total=total,
    )
    db.add(order)
    db.flush()

    for product, qty in line_items:
        db.add(OrderItem(
            order_id=order.id,
            product_id=product.id,
            product_name=product.name,
            product_price=product.price,
            quantity=qty,
            subtotal=round(product.price * qty, 2),
        ))
        product.stock -= qty

    # Add first tracking event
    db.add(OrderTrackingEvent(
        order_id=order.id, status=OrderStatus.pending,
        message="Order placed successfully. Awaiting payment confirmation."
    ))

    rz_order = create_razorpay_order(total, order.order_number)
    order.razorpay_order_id = rz_order["id"]
    db.commit()
    db.refresh(order)

    return RazorpayOrderResponse(
        razorpay_order_id=rz_order["id"],
        amount=rz_order["amount"],
        currency="INR",
        order_number=order.order_number,
        order_id=order.id,
    )


@router.post("/verify-payment")
def verify_payment(
    payload: PaymentVerifyRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if not verify_payment_signature(
        payload.razorpay_order_id, payload.razorpay_payment_id, payload.razorpay_signature
    ):
        raise HTTPException(status_code=400, detail="Payment verification failed")

    order.razorpay_payment_id = payload.razorpay_payment_id
    order.razorpay_signature = payload.razorpay_signature
    order.payment_status = "paid"
    order.status = OrderStatus.paid

    db.add(OrderTrackingEvent(
        order_id=order.id, status=OrderStatus.paid,
        message="Payment received successfully. Order is now being processed."
    ))

    # Increment coupon usage
    if order.coupon_code:
        coupon = db.query(Coupon).filter(Coupon.code == order.coupon_code).first()
        if coupon:
            coupon.used_count += 1

    db.commit()
    db.refresh(order)

    background_tasks.add_task(notify_order_placed, order)

    return {"success": True, "order_number": order.order_number}


@router.get("/my", response_model=List[OrderOut])
def my_orders(
    db: Session = Depends(get_db),
    current_customer=Depends(get_optional_customer),
):
    if not current_customer:
        raise HTTPException(status_code=401, detail="Login required")
    return db.query(Order).filter(
        Order.customer_id == current_customer.id
    ).order_by(Order.created_at.desc()).all()


@router.get("/track/{order_number}", response_model=OrderOut)
def track_order(order_number: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.order_number == order_number).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.get("/{order_number}", response_model=OrderOut)
def get_order(order_number: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.order_number == order_number).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


# ── Admin ─────────────────────────────────────────────────────────

@router.get("/", response_model=List[OrderOut])
def admin_list_orders(
    status: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    q = db.query(Order)
    if status:
        q = q.filter(Order.status == status)
    return q.order_by(Order.created_at.desc()).offset((page - 1) * limit).limit(limit).all()


@router.patch("/{order_number}/status", response_model=OrderOut)
def update_order_status(
    order_number: str,
    payload: OrderStatusUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    order = db.query(Order).filter(Order.order_number == order_number).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    order.status = payload.status
    if payload.tracking_number:
        order.tracking_number = payload.tracking_number
    if payload.courier:
        order.courier = payload.courier

    message = payload.message or f"Your order status has been updated to {payload.status.value}."
    db.add(OrderTrackingEvent(
        order_id=order.id, status=payload.status,
        message=message,
        location=payload.location,
    ))
    db.commit()
    db.refresh(order)

    background_tasks.add_task(notify_order_status_changed, order, message)

    return order
