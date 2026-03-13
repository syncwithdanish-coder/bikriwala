from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timezone
from app.core.database import get_db
from app.core.security import get_current_admin
from app.models import Coupon, CouponType
from app.schemas import CouponCreate, CouponOut, CouponApplyRequest, CouponApplyResponse

router = APIRouter(prefix="/coupons", tags=["coupons"])


def calculate_discount(coupon: Coupon, subtotal: float) -> float:
    if coupon.coupon_type == CouponType.percentage:
        discount = subtotal * (coupon.value / 100)
        if coupon.max_discount:
            discount = min(discount, coupon.max_discount)
    else:
        discount = coupon.value
    return round(min(discount, subtotal), 2)


@router.post("/apply", response_model=CouponApplyResponse)
def apply_coupon(payload: CouponApplyRequest, db: Session = Depends(get_db)):
    coupon = db.query(Coupon).filter(
        Coupon.code == payload.code.upper().strip(),
        Coupon.is_active == True,
    ).first()

    if not coupon:
        return CouponApplyResponse(valid=False, discount=0, message="Invalid coupon code")

    now = datetime.now(timezone.utc)
    if coupon.expires_at and coupon.expires_at < now:
        return CouponApplyResponse(valid=False, discount=0, message="Coupon has expired")

    if coupon.usage_limit and coupon.used_count >= coupon.usage_limit:
        return CouponApplyResponse(valid=False, discount=0, message="Coupon usage limit reached")

    if payload.subtotal < coupon.min_order_value:
        return CouponApplyResponse(
            valid=False, discount=0,
            message=f"Minimum order value ₹{coupon.min_order_value:,.0f} required"
        )

    discount = calculate_discount(coupon, payload.subtotal)
    return CouponApplyResponse(
        valid=True,
        discount=discount,
        message=f"Coupon applied! You save ₹{discount:,.0f}",
        coupon=CouponOut.model_validate(coupon),
    )


# ── Admin endpoints ──────────────────────────────────────────────

@router.get("/", response_model=List[CouponOut])
def list_coupons(db: Session = Depends(get_db), _=Depends(get_current_admin)):
    return db.query(Coupon).order_by(Coupon.created_at.desc()).all()


@router.post("/", response_model=CouponOut, status_code=201)
def create_coupon(
    payload: CouponCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    code = payload.code.upper().strip()
    if db.query(Coupon).filter(Coupon.code == code).first():
        raise HTTPException(status_code=400, detail="Coupon code already exists")
    coupon = Coupon(**payload.model_dump(), code=code)
    db.add(coupon)
    db.commit()
    db.refresh(coupon)
    return coupon


@router.patch("/{coupon_id}", response_model=CouponOut)
def update_coupon(
    coupon_id: int,
    payload: CouponCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(coupon, k, v)
    db.commit()
    db.refresh(coupon)
    return coupon


@router.delete("/{coupon_id}", status_code=204)
def delete_coupon(
    coupon_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    db.delete(coupon)
    db.commit()
