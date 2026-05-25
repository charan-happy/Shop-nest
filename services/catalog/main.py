from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os

app = FastAPI(title="Catalog Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

products_db = [
    {
        "id": "prod_1",
        "name": "Sony WH-1000XM5 Wireless Headphones",
        "description": "Industry-leading noise cancellation with 30-hour battery life. Premium sound quality with Auto NC Optimizer. Crystal clear hands-free calling with 4 beamforming microphones.",
        "price": 29999.00,
        "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
        "stock": 50,
        "category": "electronics",
        "rating": 4.8,
    },
    {
        "id": "prod_2",
        "name": "Apple Watch Series 9",
        "description": "The ultimate device for a healthy life. Advanced health sensors, Always-On Retina display, and up to 18-hour battery life. Swim-proof and fashion-forward.",
        "price": 42900.00,
        "image": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
        "stock": 30,
        "category": "electronics",
        "rating": 4.9,
    },
    {
        "id": "prod_3",
        "name": "Nike Air Max 270",
        "description": "Iconic design meets supreme comfort. Large Max Air unit delivers plush cushioning. Breathable mesh upper for ventilation. Perfect for everyday wear.",
        "price": 12999.00,
        "image": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
        "stock": 100,
        "category": "footwear",
        "rating": 4.6,
    },
    {
        "id": "prod_4",
        "name": "SwissGear Laptop Backpack",
        "description": "Organized protection for your tech. 17-inch laptop compartment, multiple organizer pockets, and USB charging port. Water-resistant ballistic nylon.",
        "price": 3499.00,
        "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400",
        "stock": 75,
        "category": "accessories",
        "rating": 4.5,
    },
    {
        "id": "prod_5",
        "name": "JBL Flip 6 Bluetooth Speaker",
        "description": "Bold JBL Pro Sound with powerful bass. 12 hours of playtime. IP67 waterproof and dustproof. PartyBoost for connecting multiple speakers.",
        "price": 5999.00,
        "image": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400",
        "stock": 40,
        "category": "electronics",
        "rating": 4.7,
    },
    {
        "id": "prod_6",
        "name": "Ray-Ban Aviator Sunglasses",
        "description": "Timeless style with premium optics. Classic aviator shape with UV400 protection. Lightweight metal frame for all-day comfort.",
        "price": 7990.00,
        "image": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400",
        "stock": 25,
        "category": "fashion",
        "rating": 4.4,
    },
    {
        "id": "prod_7",
        "name": "Titan Neo Analog Watch",
        "description": "Elegant craftsmanship from Titan. Premium leather strap, stainless steel case, and sapphire crystal glass. 50m water resistant.",
        "price": 4595.00,
        "image": "https://images.unsplash.com/photo-1524592094714-0f0654e20318?w=400",
        "stock": 60,
        "category": "fashion",
        "rating": 4.3,
    },
    {
        "id": "prod_8",
        "name": "Puma Urban Casual Sneakers",
        "description": "Street-ready style with superior comfort. SoftFoam sockliner for all-day cushioning. Durable rubber outsole for better grip.",
        "price": 6499.00,
        "image": "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=400",
        "stock": 80,
        "category": "footwear",
        "rating": 4.5,
    },
    {
        "id": "prod_9",
        "name": "Apple iPad Pro 12.9",
        "description": "Supercharged by M2 chip. Stunning Liquid Retina XDR display. Works with Apple Pencil hover. All-day battery life.",
        "price": 119900.00,
        "image": "https://images.unsplash.com/photo-1544244015-0df4b32ffc95?w=400",
        "stock": 15,
        "category": "electronics",
        "rating": 4.9,
    },
    {
        "id": "prod_10",
        "name": "Casio G-Shix Watch",
        "description": "Tough and rugged. 200m water resistance, shock resistant, and LED backlight. World time function. Auto calendar.",
        "price": 7495.00,
        "image": "https://images.unsplash.com/photo-1585123334904-845d60e97b29?w=400",
        "stock": 45,
        "category": "fashion",
        "rating": 4.6,
    },
    {
        "id": "prod_11",
        "name": "Sony WF-1000XM5 Earbuds",
        "description": "Premium truly wireless noise cancelling earbuds. Auto NC Optimizer, Speak-to-Chat, and 8-hour battery. Crystal clear call quality.",
        "price": 19990.00,
        "image": "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400",
        "stock": 35,
        "category": "electronics",
        "rating": 4.7,
    },
    {
        "id": "prod_12",
        "name": "Levi's 501 Original Jeans",
        "description": "The original button-fly jeans. 100% cotton denim. Signature rebel style. Classic straight leg fit.",
        "price": 3299.00,
        "image": "https://images.unsplash.com/photo-1542272604-787c3835535d?w=400",
        "stock": 120,
        "category": "fashion",
        "rating": 4.5,
    },
]


class Product(BaseModel):
    id: str
    name: str
    description: str
    price: float
    image: str
    stock: int
    category: str
    rating: float = 5.0


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/catalog/products", response_model=List[Product])
def get_products(category: Optional[str] = None):
    if category:
        return [p for p in products_db if p["category"] == category]
    return products_db


@app.get("/catalog/products/{product_id}", response_model=Product)
def get_product(product_id: str):
    for product in products_db:
        if product["id"] == product_id:
            return product
    raise HTTPException(status_code=404, detail="Product not found")


@app.get("/catalog/categories")
def get_categories():
    return {"categories": list(set(p["category"] for p in products_db))}


if __name__ == "__main__":
    import uvicorn

    port = os.getenv("PORT", "8002")
    uvicorn.run(app, host="0.0.0.0", port=int(port))
