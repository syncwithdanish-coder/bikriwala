"""
Run once to seed admin + sample products.
python seed.py
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))

from dotenv import load_dotenv
load_dotenv()

from app.core.database import SessionLocal, engine
from app.core.security import hash_password
from app.models import Admin, Product
from app.models.store import Base

Base.metadata.create_all(bind=engine)
db = SessionLocal()

# Admin
if not db.query(Admin).first():
    db.add(Admin(email="admin@bikriwala.com", hashed_password=hash_password("admin123")))
    db.commit()
    print("✅ Admin: admin@bikriwala.com / admin123")
else:
    print("ℹ️  Admin already exists")

# Products
products = [
    {"name": "Matte White Dinner Set", "slug": "matte-white-dinner-set", "price": 1499, "compare_price": 1999, "category": "dinner-sets", "stock": 25, "is_featured": True, "description": "6-piece porcelain dinner set with a clean matte finish. Microwave and dishwasher safe.", "images": json.dumps([]), "tags": json.dumps(["porcelain", "minimalist", "dinner"])},
    {"name": "Terracotta Mug Set", "slug": "terracotta-mug-set", "price": 699, "compare_price": 899, "category": "mugs", "stock": 40, "is_featured": True, "description": "Set of 2 handcrafted terracotta mugs, perfect for chai or coffee.", "images": json.dumps([]), "tags": json.dumps(["terracotta", "handmade", "mugs"])},
    {"name": "Blue Ceramic Bowl Set", "slug": "blue-ceramic-bowl-set", "price": 849, "compare_price": None, "category": "bowls", "stock": 30, "is_featured": True, "description": "Set of 4 hand-painted ceramic bowls with indigo glaze. Each piece is unique.", "images": json.dumps([]), "tags": json.dumps(["ceramic", "handpainted", "bowls"])},
    {"name": "Rustic Serving Platter", "slug": "rustic-serving-platter", "price": 599, "compare_price": None, "category": "serving", "stock": 15, "is_featured": False, "description": "Large oval serving platter with a rustic brown finish, great for entertaining.", "images": json.dumps([]), "tags": json.dumps(["serving", "platter", "rustic"])},
    {"name": "Speckled Coffee Mug", "slug": "speckled-coffee-mug", "price": 349, "compare_price": 449, "category": "mugs", "stock": 60, "is_featured": False, "description": "Single speckled mug with a generous 350ml capacity. Microwave safe.", "images": json.dumps([]), "tags": json.dumps(["coffee", "mug", "speckled"])},
    {"name": "Cream Dessert Bowl Set", "slug": "cream-dessert-bowl-set", "price": 749, "compare_price": None, "category": "bowls", "stock": 20, "is_featured": False, "description": "Set of 6 small dessert bowls in cream white. Perfect for ice cream, pudding, or dips.", "images": json.dumps([]), "tags": json.dumps(["dessert", "bowl", "cream"])},
]

added = 0
for p in products:
    if not db.query(Product).filter(Product.slug == p["slug"]).first():
        db.add(Product(**p))
        added += 1

db.commit()
print(f"✅ Added {added} products (of {len(products)} total)")
db.close()
print("\n🚀 Setup complete! Visit http://localhost:3000/admin/setup to create your admin account.")
