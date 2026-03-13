from sqlalchemy import (
    Column, Integer, String, Float, Boolean, Text,
    DateTime, ForeignKey, Enum, UniqueConstraint
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum


class OrderStatus(str, enum.Enum):
    pending    = "pending"
    paid       = "paid"
    processing = "processing"
    shipped    = "shipped"
    delivered  = "delivered"
    cancelled  = "cancelled"
    refunded   = "refunded"


class CouponType(str, enum.Enum):
    percentage = "percentage"
    flat       = "flat"


class Customer(Base):
    __tablename__ = "customers"
    id              = Column(Integer, primary_key=True, index=True)
    name            = Column(String(255), nullable=False)
    email           = Column(String(255), unique=True, nullable=False, index=True)
    phone           = Column(String(20), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    is_active       = Column(Boolean, default=True)
    is_verified     = Column(Boolean, default=False)
    created_at      = Column(DateTime(timezone=True), server_default=func.now())
    updated_at      = Column(DateTime(timezone=True), onupdate=func.now())
    orders          = relationship("Order", back_populates="customer")
    addresses       = relationship("CustomerAddress", back_populates="customer", cascade="all, delete-orphan")


class CustomerAddress(Base):
    __tablename__ = "customer_addresses"
    id            = Column(Integer, primary_key=True, index=True)
    customer_id   = Column(Integer, ForeignKey("customers.id"), nullable=False)
    label         = Column(String(50), default="Home")
    address_line1 = Column(String(255), nullable=False)
    address_line2 = Column(String(255), nullable=True)
    city          = Column(String(100), nullable=False)
    state         = Column(String(100), nullable=False)
    postal_code   = Column(String(10), nullable=False)
    is_default    = Column(Boolean, default=False)
    customer      = relationship("Customer", back_populates="addresses")


class Product(Base):
    __tablename__ = "products"
    id            = Column(Integer, primary_key=True, index=True)
    name          = Column(String(255), nullable=False)
    slug          = Column(String(255), unique=True, nullable=False, index=True)
    description   = Column(Text)
    price         = Column(Float, nullable=False)
    compare_price = Column(Float, nullable=True)
    category      = Column(String(100), default="crockery")
    stock         = Column(Integer, default=0)
    is_active     = Column(Boolean, default=True)
    is_featured   = Column(Boolean, default=False)
    images        = Column(Text, default="[]")
    tags          = Column(Text, default="[]")
    weight_grams  = Column(Integer, nullable=True)
    created_at    = Column(DateTime(timezone=True), server_default=func.now())
    updated_at    = Column(DateTime(timezone=True), onupdate=func.now())
    order_items   = relationship("OrderItem", back_populates="product")
    reviews       = relationship("ProductReview", back_populates="product", cascade="all, delete-orphan")


class ProductReview(Base):
    __tablename__ = "product_reviews"
    __table_args__ = (UniqueConstraint("product_id", "customer_id", name="uq_review_per_customer"),)
    id          = Column(Integer, primary_key=True, index=True)
    product_id  = Column(Integer, ForeignKey("products.id"), nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    rating      = Column(Integer, nullable=False)
    title       = Column(String(255), nullable=True)
    body        = Column(Text, nullable=True)
    is_approved = Column(Boolean, default=False)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())
    product     = relationship("Product", back_populates="reviews")


class Coupon(Base):
    __tablename__ = "coupons"
    id              = Column(Integer, primary_key=True, index=True)
    code            = Column(String(50), unique=True, nullable=False, index=True)
    description     = Column(String(255), nullable=True)
    coupon_type     = Column(Enum(CouponType), default=CouponType.percentage)
    value           = Column(Float, nullable=False)
    min_order_value = Column(Float, default=0.0)
    max_discount    = Column(Float, nullable=True)
    usage_limit     = Column(Integer, nullable=True)
    used_count      = Column(Integer, default=0)
    is_active       = Column(Boolean, default=True)
    expires_at      = Column(DateTime(timezone=True), nullable=True)
    created_at      = Column(DateTime(timezone=True), server_default=func.now())


class Order(Base):
    __tablename__ = "orders"
    id                  = Column(Integer, primary_key=True, index=True)
    order_number        = Column(String(20), unique=True, nullable=False, index=True)
    customer_id         = Column(Integer, ForeignKey("customers.id"), nullable=True)
    customer_name       = Column(String(255), nullable=False)
    customer_email      = Column(String(255), nullable=False)
    customer_phone      = Column(String(20), nullable=False)
    address_line1       = Column(String(255), nullable=False)
    address_line2       = Column(String(255), nullable=True)
    city                = Column(String(100), nullable=False)
    state               = Column(String(100), nullable=False)
    postal_code         = Column(String(10), nullable=False)
    subtotal            = Column(Float, nullable=False)
    shipping_charge     = Column(Float, default=0.0)
    discount            = Column(Float, default=0.0)
    coupon_code         = Column(String(50), nullable=True)
    total               = Column(Float, nullable=False)
    razorpay_order_id   = Column(String(100), nullable=True)
    razorpay_payment_id = Column(String(100), nullable=True)
    razorpay_signature  = Column(String(255), nullable=True)
    payment_status      = Column(String(50), default="pending")
    status              = Column(Enum(OrderStatus), default=OrderStatus.pending)
    notes               = Column(Text, nullable=True)
    tracking_number     = Column(String(100), nullable=True)
    courier             = Column(String(100), nullable=True)
    created_at          = Column(DateTime(timezone=True), server_default=func.now())
    updated_at          = Column(DateTime(timezone=True), onupdate=func.now())
    customer            = relationship("Customer", back_populates="orders")
    items               = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    tracking_events     = relationship("OrderTrackingEvent", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"
    id            = Column(Integer, primary_key=True, index=True)
    order_id      = Column(Integer, ForeignKey("orders.id"), nullable=False)
    product_id    = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name  = Column(String(255), nullable=False)
    product_price = Column(Float, nullable=False)
    quantity      = Column(Integer, nullable=False)
    subtotal      = Column(Float, nullable=False)
    order         = relationship("Order", back_populates="items")
    product       = relationship("Product", back_populates="order_items")


class OrderTrackingEvent(Base):
    __tablename__ = "order_tracking_events"
    id         = Column(Integer, primary_key=True, index=True)
    order_id   = Column(Integer, ForeignKey("orders.id"), nullable=False)
    status     = Column(Enum(OrderStatus), nullable=False)
    message    = Column(String(500), nullable=False)
    location   = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    order      = relationship("Order", back_populates="tracking_events")


class Admin(Base):
    __tablename__ = "admins"
    id              = Column(Integer, primary_key=True, index=True)
    email           = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active       = Column(Boolean, default=True)
    created_at      = Column(DateTime(timezone=True), server_default=func.now())
