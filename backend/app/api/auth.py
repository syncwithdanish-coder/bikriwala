from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import (
    verify_password, hash_password, create_access_token,
    get_current_customer
)
from app.models import Customer, CustomerAddress
from app.schemas import (
    CustomerRegister, CustomerLogin, CustomerOut, CustomerUpdate,
    AddressCreate, AddressOut, Token
)
from app.services.notifications import notify_customer_registered
from fastapi import BackgroundTasks

router = APIRouter(prefix="/auth", tags=["customer-auth"])


@router.post("/register", response_model=Token, status_code=201)
def register(
    payload: CustomerRegister,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    if db.query(Customer).filter(Customer.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    customer = Customer(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        hashed_password=hash_password(payload.password),
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)

    background_tasks.add_task(notify_customer_registered, customer)

    token = create_access_token(data={"sub": customer.email, "type": "customer"})
    return Token(access_token=token, customer=CustomerOut.model_validate(customer))


@router.post("/login", response_model=Token)
def login(payload: CustomerLogin, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.email == payload.email).first()
    if not customer or not verify_password(payload.password, customer.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not customer.is_active:
        raise HTTPException(status_code=403, detail="Account deactivated")

    token = create_access_token(data={"sub": customer.email, "type": "customer"})
    return Token(access_token=token, customer=CustomerOut.model_validate(customer))


@router.get("/me", response_model=CustomerOut)
def me(current=Depends(get_current_customer)):
    return current


@router.patch("/me", response_model=CustomerOut)
def update_me(
    payload: CustomerUpdate,
    db: Session = Depends(get_db),
    current=Depends(get_current_customer),
):
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(current, k, v)
    db.commit()
    db.refresh(current)
    return current


@router.get("/me/addresses", response_model=list[AddressOut])
def list_addresses(current=Depends(get_current_customer)):
    return current.addresses


@router.post("/me/addresses", response_model=AddressOut, status_code=201)
def add_address(
    payload: AddressCreate,
    db: Session = Depends(get_db),
    current=Depends(get_current_customer),
):
    if payload.is_default:
        for addr in current.addresses:
            addr.is_default = False

    address = CustomerAddress(customer_id=current.id, **payload.model_dump())
    db.add(address)
    db.commit()
    db.refresh(address)
    return address


@router.delete("/me/addresses/{address_id}", status_code=204)
def delete_address(
    address_id: int,
    db: Session = Depends(get_db),
    current=Depends(get_current_customer),
):
    addr = db.query(CustomerAddress).filter(
        CustomerAddress.id == address_id,
        CustomerAddress.customer_id == current.id,
    ).first()
    if not addr:
        raise HTTPException(status_code=404, detail="Address not found")
    db.delete(addr)
    db.commit()
