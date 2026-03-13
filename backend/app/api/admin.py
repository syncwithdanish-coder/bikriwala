from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.core.security import get_current_admin, verify_password, hash_password, create_access_token
from app.models import Admin, Order, Customer, Product, OrderStatus
from app.schemas import AdminLogin, AdminToken, AdminCreate, CustomerOut
from typing import List

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/login", response_model=AdminToken)
def admin_login(payload: AdminLogin, db: Session = Depends(get_db)):
    admin = db.query(Admin).filter(Admin.email == payload.email).first()
    if not admin or not verify_password(payload.password, admin.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not admin.is_active:
        raise HTTPException(status_code=403, detail="Account deactivated")
    token = create_access_token(data={"sub": admin.email, "type": "admin"})
    return AdminToken(access_token=token)


@router.post("/register", response_model=AdminToken, status_code=201)
def admin_register(payload: AdminCreate, db: Session = Depends(get_db)):
    if db.query(Admin).count() > 0:
        raise HTTPException(status_code=403, detail="Admin already exists. Use login.")
    admin = Admin(email=payload.email, hashed_password=hash_password(payload.password))
    db.add(admin)
    db.commit()
    db.refresh(admin)
    token = create_access_token(data={"sub": admin.email, "type": "admin"})
    return AdminToken(access_token=token)


@router.get("/analytics")
def analytics(db: Session = Depends(get_db), _=Depends(get_current_admin)):
    total_orders = db.query(Order).count()
    total_revenue = db.query(func.sum(Order.total)).filter(Order.payment_status == "paid").scalar() or 0
    total_customers = db.query(Customer).count()
    total_products = db.query(Product).filter(Product.is_active == True).count()
    pending = db.query(Order).filter(Order.status == OrderStatus.pending).count()
    processing = db.query(Order).filter(Order.status == OrderStatus.processing).count()
    shipped = db.query(Order).filter(Order.status == OrderStatus.shipped).count()
    low_stock = db.query(Product).filter(Product.is_active == True, Product.stock <= 5).count()
    recent_orders = db.query(Order).order_by(Order.created_at.desc()).limit(5).all()
    return {
        "total_orders": total_orders,
        "total_revenue": round(total_revenue, 2),
        "total_customers": total_customers,
        "total_products": total_products,
        "orders_by_status": {
            "pending": pending, "processing": processing, "shipped": shipped,
        },
        "low_stock_count": low_stock,
        "recent_orders": [
            {"order_number": o.order_number, "customer_name": o.customer_name,
             "total": o.total, "status": o.status.value, "created_at": o.created_at.isoformat()}
            for o in recent_orders
        ],
    }


@router.get("/customers", response_model=List[CustomerOut])
def list_customers(
    page: int = 1, limit: int = 20,
    db: Session = Depends(get_db), _=Depends(get_current_admin)
):
    return db.query(Customer).order_by(Customer.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
