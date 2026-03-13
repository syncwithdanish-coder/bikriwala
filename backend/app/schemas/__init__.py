from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List
from datetime import datetime
from app.models import OrderStatus, CouponType
import json


class CustomerRegister(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    password: str

class CustomerLogin(BaseModel):
    email: EmailStr
    password: str

class CustomerOut(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str]
    is_verified: bool
    created_at: datetime
    class Config:
        from_attributes = True

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None

class AddressCreate(BaseModel):
    label: str = "Home"
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    state: str
    postal_code: str
    is_default: bool = False

class AddressOut(AddressCreate):
    id: int
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    customer: Optional[CustomerOut] = None

class ProductBase(BaseModel):
    name: str
    description: Optional[str] = None
    price: float
    compare_price: Optional[float] = None
    category: str = "crockery"
    stock: int = 0
    is_active: bool = True
    is_featured: bool = False
    images: List[str] = []
    tags: List[str] = []
    weight_grams: Optional[int] = None

class ProductCreate(ProductBase):
    slug: str

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    compare_price: Optional[float] = None
    category: Optional[str] = None
    stock: Optional[int] = None
    is_active: Optional[bool] = None
    is_featured: Optional[bool] = None
    images: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    weight_grams: Optional[int] = None

class ProductOut(ProductBase):
    id: int
    slug: str
    created_at: datetime

    @field_validator("images", "tags", mode="before")
    @classmethod
    def parse_json(cls, v):
        if isinstance(v, str):
            return json.loads(v)
        return v

    class Config:
        from_attributes = True

class CouponCreate(BaseModel):
    code: str
    description: Optional[str] = None
    coupon_type: CouponType = CouponType.percentage
    value: float
    min_order_value: float = 0.0
    max_discount: Optional[float] = None
    usage_limit: Optional[int] = None
    is_active: bool = True
    expires_at: Optional[datetime] = None

class CouponOut(CouponCreate):
    id: int
    used_count: int
    created_at: datetime
    class Config:
        from_attributes = True

class CouponApplyRequest(BaseModel):
    code: str
    subtotal: float

class CouponApplyResponse(BaseModel):
    valid: bool
    discount: float
    message: str
    coupon: Optional[CouponOut] = None

class CartItem(BaseModel):
    product_id: int
    quantity: int

class CheckoutRequest(BaseModel):
    customer_name: str
    customer_email: EmailStr
    customer_phone: str
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    state: str
    postal_code: str
    items: List[CartItem]
    coupon_code: Optional[str] = None

    @field_validator("customer_phone")
    @classmethod
    def validate_phone(cls, v):
        digits = "".join(filter(str.isdigit, v))
        if len(digits) < 10:
            raise ValueError("Enter a valid 10-digit phone number")
        return v

class RazorpayOrderResponse(BaseModel):
    razorpay_order_id: str
    amount: int
    currency: str
    order_number: str
    order_id: int

class PaymentVerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    order_id: int

class OrderItemOut(BaseModel):
    product_name: str
    product_price: float
    quantity: int
    subtotal: float
    class Config:
        from_attributes = True

class TrackingEventOut(BaseModel):
    status: OrderStatus
    message: str
    location: Optional[str]
    created_at: datetime
    class Config:
        from_attributes = True

class OrderOut(BaseModel):
    id: int
    order_number: str
    customer_name: str
    customer_email: str
    customer_phone: str
    address_line1: str
    address_line2: Optional[str]
    city: str
    state: str
    postal_code: str
    subtotal: float
    shipping_charge: float
    discount: float
    coupon_code: Optional[str]
    total: float
    status: OrderStatus
    payment_status: str
    razorpay_payment_id: Optional[str]
    tracking_number: Optional[str]
    courier: Optional[str]
    items: List[OrderItemOut]
    tracking_events: List[TrackingEventOut] = []
    created_at: datetime
    class Config:
        from_attributes = True

class OrderStatusUpdate(BaseModel):
    status: OrderStatus
    message: Optional[str] = None
    location: Optional[str] = None
    tracking_number: Optional[str] = None
    courier: Optional[str] = None

class AdminLogin(BaseModel):
    email: EmailStr
    password: str

class AdminToken(BaseModel):
    access_token: str
    token_type: str = "bearer"

class AdminCreate(BaseModel):
    email: EmailStr
    password: str
