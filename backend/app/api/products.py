from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.security import get_current_admin
from app.core.cache import cache_get, cache_set, cache_delete, cache_delete_pattern
from app.models import Product
from app.schemas import ProductCreate, ProductOut, ProductUpdate
import json

router = APIRouter(prefix="/products", tags=["products"])


@router.get("/", response_model=List[ProductOut])
async def list_products(
    category: Optional[str] = None,
    featured: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    db: Session = Depends(get_db),
):
    cache_key = f"products:list:{category}:{featured}:{search}:{page}:{limit}"
    cached = await cache_get(cache_key)
    if cached:
        return cached

    q = db.query(Product).filter(Product.is_active == True)
    if category:
        q = q.filter(Product.category == category)
    if featured is not None:
        q = q.filter(Product.is_featured == featured)
    if search:
        q = q.filter(Product.name.ilike(f"%{search}%"))
    products = q.order_by(Product.is_featured.desc(), Product.created_at.desc()).offset((page - 1) * limit).limit(limit).all()

    result = [ProductOut.model_validate(p).model_dump() for p in products]
    await cache_set(cache_key, result, ttl=120)
    return result


@router.get("/{slug}", response_model=ProductOut)
async def get_product(slug: str, db: Session = Depends(get_db)):
    cached = await cache_get(f"product:{slug}")
    if cached:
        return cached
    product = db.query(Product).filter(Product.slug == slug, Product.is_active == True).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    result = ProductOut.model_validate(product).model_dump()
    await cache_set(f"product:{slug}", result, ttl=300)
    return result


@router.post("/", response_model=ProductOut, status_code=201)
async def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    if db.query(Product).filter(Product.slug == payload.slug).first():
        raise HTTPException(status_code=400, detail="Slug already exists")
    data = payload.model_dump()
    data["images"] = json.dumps(data["images"])
    data["tags"] = json.dumps(data["tags"])
    product = Product(**data)
    db.add(product)
    db.commit()
    db.refresh(product)
    await cache_delete_pattern("products:list:*")
    return product


@router.patch("/{product_id}", response_model=ProductOut)
async def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    data = payload.model_dump(exclude_unset=True)
    if "images" in data:
        data["images"] = json.dumps(data["images"])
    if "tags" in data:
        data["tags"] = json.dumps(data["tags"])
    for k, v in data.items():
        setattr(product, k, v)
    db.commit()
    db.refresh(product)
    await cache_delete(f"product:{product.slug}")
    await cache_delete_pattern("products:list:*")
    return product


@router.delete("/{product_id}", status_code=204)
async def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product.is_active = False
    db.commit()
    await cache_delete(f"product:{product.slug}")
    await cache_delete_pattern("products:list:*")
