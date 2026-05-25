# SHOPNEST - MICROSERVICES E-COMMERCE PLATFORM
## Complete Hands-On Implementation Guide

> Build a real production-grade microservices platform with real payment integration (Razorpay)
> Target: Interview-ready for 15+ LPA DevOps roles

---

## 🏗️ ARCHITECTURE OVERVIEW

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              SHOPNEST MICROSERVICES                             │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│   ┌──────────────────────────────────────────────────────────────────────────┐  │
│   │                         FRONTEND (React + TypeScript)                     │  │
│   │                    https://shopnest.in (CloudFront + S3)                  │  │
│   └────────────────────────────────┬──────────────────────────────────────────┘  │
│                                    │                                           │
│                                    ▼                                           │
│   ┌──────────────────────────────────────────────────────────────────────────┐  │
│   │                    API GATEWAY (Kong / NGINX)                            │  │
│   │                      https://api.shopnest.in                             │  │
│   └────────────────────────────────┬──────────────────────────────────────────┘  │
│                                    │                                           │
│         ┌──────────────┬──────────┬──┴────┬──────────┬──────────────┐          │
│         ▼              ▼          ▼       ▼          ▼              ▼          │
│   ┌─────────┐    ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │
│   │  Auth   │    │Catalog  │ │  Cart   │ │Payment  │ │  Order  │ │Inventory│  │
│   │ Service │    │ Service │ │ Service │ │ Service │ │ Service │ │ Service │  │
│   │  (Go)   │    │(Python) │ │(Node.js)│ │(Python) │ │  (Go)   │ │(Node.js)│  │
│   │  :8001  │    │ :8002   │ │  :8003  │ │  :8004  │ │  :8005  │ │  :8006  │  │
│   └────┬────┘    └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘  │
│        │              │           │            │           │            │        │
│        └──────────────┴───────────┴────────────┴───────────┴────────────┘        │
│                                      │                                            │
│                                      ▼                                            │
│   ┌──────────────────────────────────────────────────────────────────────────┐   │
│   │                            DATA LAYER                                     │   │
│   │  PostgreSQL (Primary + Read Replica)  │  Redis (Cluster Mode)  │  Kafka   │   │
│   │  :5432                               │  :6379                 │  :9092   │   │
│   └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📦 MICROSERVICES SPECIFICATION

### Service Matrix

| Service | Language | Framework | Port | Database | Purpose |
|---------|----------|-----------|------|----------|---------|
| **Frontend** | React + TS | Vite | 3000 | - | User interface |
| **API Gateway** | Go | Gin | 8000 | - | Request routing, auth |
| **Auth** | Go | Gin | 8001 | PostgreSQL | User auth, JWT |
| **Catalog** | Python | FastAPI | 8002 | PostgreSQL | Product listing |
| **Cart** | Node.js | Express | 8003 | Redis | Shopping cart |
| **Payment** | Python | FastAPI | 8004 | PostgreSQL | Razorpay integration |
| **Order** | Go | Gin | 8005 | PostgreSQL | Order management |
| **Inventory** | Node.js | Express | 8006 | PostgreSQL | Stock management |

---

## 🗂️ PROJECT STRUCTURE

```
shopnest/
├── frontend/                    # React + TypeScript
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   └── App.tsx
│   ├── package.json
│   ├── Dockerfile
│   └── nginx.conf
│
├── gateway/                     # Go API Gateway
│   ├── main.go
│   ├── middleware/
│   ├── routes/
│   └── Dockerfile
│
├── services/
│   ├── auth/                    # Go Auth Service
│   │   ├── main.go
│   │   ├── handlers/
│   │   ├── models/
│   │   ├── repository/
│   │   ├── migrations/
│   │   └── Dockerfile
│   │
│   ├── catalog/                 # Python FastAPI
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── routers/
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   │
│   ├── cart/                    # Node.js Express
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── routes/
│   │   │   └── services/
│   │   ├── package.json
│   │   └── Dockerfile
│   │
│   ├── payment/                 # Python FastAPI + Razorpay
│   │   ├── main.py
│   │   ├── razorpay_client.py
│   │   ├── models.py
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   │
│   ├── order/                   # Go Order Service
│   │   ├── main.go
│   │   ├── handlers/
│   │   ├── models/
│   │   ├── migrations/
│   │   └── Dockerfile
│   │
│   └── inventory/               # Node.js Inventory
│       ├── src/
│       │   ├── index.ts
│       │   └── models/
│       ├── package.json
│       └── Dockerfile
│
├── docker-compose.yaml          # Local development
├── Makefile                     # Build commands
└── README.md
```

---

## 🐳 STEP 1: CREATE MICROSERVICES CODE

I'll now create all the code files. Let's start with each service.

### 1. Frontend (React + TypeScript)

```typescript
// frontend/src/App.tsx
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Products from './pages/Products';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import Login from './pages/Login';
import Register from './pages/Register';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
```

```typescript
// frontend/src/services/api.ts
const API_BASE = import.meta.env.VITE_API_URL || 'https://api.shopnest.in';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  category: string;
}

export interface CartItem {
  product_id: string;
  quantity: number;
  product: Product;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  status: string;
  created_at: string;
}

class ApiService {
  private token: string | null = localStorage.getItem('token');

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Request failed');
    }

    return response.json();
  }

  // Auth
  async login(email: string, password: string) {
    const data = await this.request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(data.token);
    return data;
  }

  async register(email: string, password: string, name: string) {
    return this.request<{ message: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
  }

  // Products
  async getProducts(category?: string) {
    const query = category ? `?category=${category}` : '';
    return this.request<Product[]>(`/catalog/products${query}`);
  }

  async getProduct(id: string) {
    return this.request<Product>(`/catalog/products/${id}`);
  }

  // Cart
  async getCart() {
    return this.request<{ items: CartItem[] }>('/cart');
  }

  async addToCart(productId: string, quantity: number) {
    return this.request<{ message: string }>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, quantity }),
    });
  }

  async updateCartItem(productId: string, quantity: number) {
    return this.request<{ message: string }>(`/cart/items/${productId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
  }

  async removeFromCart(productId: string) {
    return this.request<{ message: string }>(`/cart/items/${productId}`, {
      method: 'DELETE',
    });
  }

  // Payment - Create Razorpay Order
  async createPaymentOrder(amount: number) {
    return this.request<{ order_id: string; amount: number; razorpay_key: string }>(
      '/payment/create-order',
      {
        method: 'POST',
        body: JSON.stringify({ amount }),
      }
    );
  }

  // Payment - Verify
  async verifyPayment(paymentId: string, orderId: string, signature: string) {
    return this.request<{ success: boolean }>('/payment/verify', {
      method: 'POST',
      body: JSON.stringify({ payment_id: paymentId, order_id: orderId, signature }),
    });
  }

  // Orders
  async getOrders() {
    return this.request<Order[]>('/orders');
  }

  async getOrder(id: string) {
    return this.request<Order>(`/orders/${id}`);
  }
}

export const api = new ApiService();
```

```tsx
// frontend/src/pages/Checkout.tsx
import { useState } from 'react';
import { api } from '../services/api';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function Checkout() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePayment = async () => {
    setLoading(true);
    setError('');

    try {
      // 1. Get cart to calculate total
      const cart = await api.getCart();
      const total = cart.items.reduce((sum: number, item: any) => 
        sum + (item.product.price * item.quantity), 0
      );

      // 2. Create order on backend
      const { order_id, amount, razorpay_key } = await api.createPaymentOrder(Math.round(total * 100));

      // 3. Open Razorpay Checkout
      const options = {
        key: razorpay_key,
        amount: amount,
        currency: 'INR',
        name: 'ShopNest',
        description: 'Order Payment',
        order_id: order_id,
        handler: async (response: any) => {
          // 4. Verify payment on backend
          const verifyResult = await api.verifyPayment(
            response.razorpay_payment_id,
            response.razorpay_order_id,
            response.razorpay_signature
          );
          
          if (verifyResult.success) {
            alert('Payment successful! Order placed.');
            window.location.href = '/orders';
          }
        },
        prefill: {
          name: 'Customer Name',
          email: 'customer@example.com',
          contact: '9999999999'
        },
        theme: {
          color: '#4F46E5'
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      setError(err.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Checkout</h1>
      
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
        <p className="text-gray-600 mb-4">Review your cart items before payment</p>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        
        <button
          onClick={handlePayment}
          disabled={loading}
          className="w-full bg-indigo-600 text-white py-3 px-4 rounded-lg hover:bg-indigo-700 disabled:bg-gray-400"
        >
          {loading ? 'Processing...' : 'Pay with Razorpay'}
        </button>
      </div>
    </div>
  );
}
```

---

### 2. Auth Service (Go)

```go
// services/auth/main.go
package main

import (
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"shopnest/auth/handlers"
	"shopnest/auth/middleware"
	"shopnest/auth/repository"
)

func main() {
	// Database connection
	db, err := repository.NewPostgresDB(os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	// Run migrations
	repository.RunMigrations(db)

	// Initialize repository, service, handler
	repo := repository.NewAuthRepository(db)
	handler := handlers.NewAuthHandler(repo)

	// Setup router
	r := gin.Default()

	// Public routes
	r.POST("/auth/register", handler.Register)
	r.POST("/auth/login", handler.Login)

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	// Protected routes
	protected := r.Group("/auth")
	protected.Use(middleware.AuthMiddleware())
	{
		protected.GET("/me", handler.GetCurrentUser)
		protected.PUT("/profile", handler.UpdateProfile)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8001"
	}

	log.Printf("Auth service starting on port %s", port)
	r.Run(":" + port)
}
```

```go
// services/auth/handlers/auth.go
package handlers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/bcrypt"
	"shopnest/auth/models"
	"shopnest/auth/repository"
)

type AuthHandler struct {
	repo *repository.AuthRepository
}

func NewAuthHandler(repo *repository.AuthRepository) *AuthHandler {
	return &AuthHandler{repo: repo}
}

func (h *AuthHandler) Register(c *gin.Context) {
	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check if user exists
	existing, _ := h.repo.GetUserByEmail(req.Email)
	if existing != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "email already registered"})
		return
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to hash password"})
		return
	}

	// Create user
	user := &models.User{
		Name:     req.Name,
		Email:    req.Email,
		Password: string(hashedPassword),
	}

	if err := h.repo.CreateUser(user); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create user"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "user created successfully"})
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get user
	user, err := h.repo.GetUserByEmail(req.Email)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid credentials"})
		return
	}

	// Check password
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid credentials"})
		return
	}

	// Generate JWT
	token, err := generateToken(user.ID, user.Email)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate token"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"token": token,
		"user": models.UserResponse{
			ID:    user.ID,
			Name:  user.Name,
			Email: user.Email,
		},
	})
}

func generateToken(userID uint, email string) (string, error) {
	claims := jwt.MapClaims{
		"user_id": userID,
		"email":   email,
		"exp":     time.Now().Add(time.Hour * 24 * 7).Unix(),
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte("your-secret-key"))
}
```

```go
// services/auth/models/user.go
package models

import "time"

type User struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"size:255;not null" json:"name"`
	Email     string    `gorm:"size:255;uniqueIndex;not null" json:"email"`
	Password  string    `gorm:"size:255;not null" json:"-"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type RegisterRequest struct {
	Name     string `json:"name" binding:"required"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type UserResponse struct {
	ID    uint   `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
}
```

---

### 3. Catalog Service (Python FastAPI)

```python
# services/catalog/main.py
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

# In-memory database (replace with PostgreSQL in production)
products_db = [
    {
        "id": "prod_1",
        "name": "Wireless Headphones",
        "description": "Premium noise-cancelling wireless headphones",
        "price": 2999.00,
        "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
        "stock": 50,
        "category": "electronics"
    },
    {
        "id": "prod_2",
        "name": "Smart Watch",
        "description": "Fitness tracker with heart rate monitoring",
        "price": 4999.00,
        "image": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
        "stock": 30,
        "category": "electronics"
    },
    {
        "id": "prod_3",
        "name": "Running Shoes",
        "description": "Comfortable running shoes for daily workouts",
        "price": 2499.00,
        "image": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
        "stock": 100,
        "category": "footwear"
    },
    {
        "id": "prod_4",
        "name": "Laptop Backpack",
        "description": "Water-resistant backpack for laptops up to 15.6 inch",
        "price": 1299.00,
        "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400",
        "stock": 75,
        "category": "accessories"
    },
    {
        "id": "prod_5",
        "name": "Bluetooth Speaker",
        "description": "Portable speaker with 12-hour battery life",
        "price": 1999.00,
        "image": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400",
        "stock": 40,
        "category": "electronics"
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
    categories = list(set(p["category"] for p in products_db))
    return {"categories": categories}

if __name__ == "__main__":
    import uvicorn
    port = os.getenv("PORT", "8002")
    uvicorn.run(app, host="0.0.0.0", port=int(port))
```

---

### 4. Payment Service (Python FastAPI + Razorpay)

```python
# services/payment/main.py
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import razorpay
import hashlib
import hmac
import os
from datetime import datetime

app = FastAPI(title="Payment Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Razorpay configuration
RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "your_key_id")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "your_key_secret")
RAZORPAY_WEBHOOK_SECRET = os.getenv("RAZORPAY_WEBHOOK_SECRET", "your_webhook_secret")

razorpay_client = razorpay.Client(
    auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)
)

# In-memory order storage (use PostgreSQL in production)
orders_db = {}

class CreateOrderRequest(BaseModel):
    amount: int  # Amount in paise

class CreateOrderResponse(BaseModel):
    order_id: str
    amount: int
    razorpay_key: str

class VerifyPaymentRequest(BaseModel):
    payment_id: str
    order_id: str
    signature: str

class PaymentWebhook(BaseModel):
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    razorpay_signature: Optional[str] = None

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.post("/payment/create-order", response_model=CreateOrderResponse)
def create_order(request: CreateOrderRequest):
    """Create a Razorpay order"""
    try:
        # Create order in Razorpay
        razorpay_order = razorpay_client.order.create({
            "amount": request.amount,
            "currency": "INR",
            "payment_capture": "1"
        })
        
        order_id = razorpay_order["id"]
        
        # Store locally
        orders_db[order_id] = {
            "amount": request.amount,
            "status": "created",
            "created_at": datetime.utcnow()
        }
        
        return CreateOrderResponse(
            order_id=order_id,
            amount=request.amount,
            razorpay_key=RAZORPAY_KEY_ID
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/payment/verify")
def verify_payment(request: VerifyPaymentRequest):
    """Verify payment signature"""
    # Generate expected signature
    message = f"{request.order_id}|{request.payment_id}"
    expected_signature = hmac.new(
        RAZORPAY_KEY_SECRET.encode(),
        message.encode(),
        hashlib.sha256
    ).hexdigest()
    
    # Verify signature
    if request.signature != expected_signature:
        raise HTTPException(status_code=400, detail="Invalid signature")
    
    # Update order status
    if request.order_id in orders_db:
        orders_db[request.order_id]["status"] = "paid"
        orders_db[request.order_id]["payment_id"] = request.payment_id
    
    return {"success": True, "message": "Payment verified"}

@app.post("/payment/webhook")
async def webhook(payload: dict):
    """Handle Razorpay webhooks"""
    # Verify webhook signature
    razorpay_signature = payload.get("razorpay_signature", "")
    expected_signature = hmac.new(
        RAZORPAY_WEBHOOK_SECRET.encode(),
        str(payload).encode(),
        hashlib.sha256
    ).hexdigest()
    
    if razorpay_signature != expected_signature:
        raise HTTPException(status_code=400, detail="Invalid webhook signature")
    
    event = payload.get("event")
    
    if event == "payment.captured":
        order_id = payload.get("payload", {}).get("order", {}).get("id")
        if order_id in orders_db:
            orders_db[order_id]["status"] = "paid"
    
    return {"status": "ok"}

@app.get("/payment/order/{order_id}")
def get_order(order_id: str):
    """Get order status"""
    if order_id not in orders_db:
        raise HTTPException(status_code=404, detail="Order not found")
    return orders_db[order_id]

if __name__ == "__main__":
    import uvicorn
    port = os.getenv("PORT", "8004")
    uvicorn.run(app, host="0.0.0.0", port=int(port))
```

---

### 5. Cart Service (Node.js Express)

```typescript
// services/cart/src/index.ts
import express, { Request, Response } from 'express';
import redis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';

const app = express();
app.use(express.json());

// Redis connection
const redisClient = new redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
});

// Product service URL
const CATALOG_SERVICE = process.env.CATALOG_SERVICE_URL || 'http://localhost:8002';

interface CartItem {
  product_id: string;
  quantity: number;
}

// Helper to get user cart key
const getCartKey = (userId: string) => `cart:${userId}`;

// Get all items in cart
app.get('/cart', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const cartKey = getCartKey(userId);
    const items = await redisClient.hgetall(cartKey);
    
    if (!items || Object.keys(items).length === 0) {
      return res.json({ items: [] });
    }

    // Get product details from catalog service
    const productPromises = Object.keys(items).map(async (productId) => {
      const quantity = parseInt(items[productId]);
      try {
        const response = await fetch(`${CATALOG_SERVICE}/catalog/products/${productId}`);
        const product = await response.json();
        return { product_id: productId, quantity, product };
      } catch (e) {
        return null;
      }
    });

    const cartItems = (await Promise.all(productPromises)).filter(Boolean);
    res.json({ items: cartItems });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get cart' });
  }
});

// Add item to cart
app.post('/cart/items', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { product_id, quantity = 1 } = req.body as CartItem;
    const cartKey = getCartKey(userId);

    // Check if product already in cart
    const existing = await redisClient.hget(cartKey, product_id);
    const newQuantity = existing ? parseInt(existing) + quantity : quantity;

    await redisClient.hset(cartKey, product_id, newQuantity.toString());
    
    // Set TTL for cart (7 days)
    await redisClient.expire(cartKey, 7 * 24 * 60 * 60);

    res.json({ message: 'Item added to cart' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add item to cart' });
  }
});

// Update item quantity
app.put('/cart/items/:productId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { productId } = req.params;
    const { quantity } = req.body;

    if (quantity <= 0) {
      await redisClient.hdel(getCartKey(userId), productId);
    } else {
      await redisClient.hset(getCartKey(userId), productId, quantity.toString());
    }

    res.json({ message: 'Cart updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update cart' });
  }
});

// Remove item from cart
app.delete('/cart/items/:productId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { productId } = req.params;
    await redisClient.hdel(getCartKey(userId), productId);

    res.json({ message: 'Item removed from cart' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

// Clear cart
app.delete('/cart', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await redisClient.del(getCartKey(userId));
    res.json({ message: 'Cart cleared' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear cart' });
  }
});

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 8003;
app.listen(PORT, () => {
  console.log(`Cart service running on port ${PORT}`);
});
```

---

### 6. Order Service (Go)

```go
// services/order/main.go
package main

import (
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"shopnest/order/handlers"
	"shopnest/order/repository"
)

func main() {
	db, err := repository.NewPostgresDB(os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	repository.RunMigrations(db)
	repo := repository.NewOrderRepository(db)
	handler := handlers.NewOrderHandler(repo)

	r := gin.Default()

	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	orders := r.Group("/orders")
	orders.Use(middleware.AuthMiddleware())
	{
		orders.GET("", handler.GetOrders)
		orders.POST("", handler.CreateOrder)
		orders.GET("/:id", handler.GetOrder)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8005"
	}

	log.Printf("Order service starting on port %s", port)
	r.Run(":" + port)
}
```

---

### 7. Inventory Service (Node.js)

```typescript
// services/inventory/src/index.ts
import express, { Request, Response } from 'express';
import { Pool } from 'pg';

const app = express();
app.use(express.json());

// PostgreSQL connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'shopnest',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

// Check and update stock
app.post('/inventory/check', async (req: Request, res: Response) => {
  try {
    const { items } = req.body; // [{product_id, quantity}]

    for (const item of items) {
      const result = await pool.query(
        'SELECT stock FROM inventory WHERE product_id = $1',
        [item.product_id]
      );

      if (result.rows.length === 0 || result.rows[0].stock < item.quantity) {
        return res.json({
          available: false,
          product_id: item.product_id
        });
      }
    }

    res.json({ available: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to check inventory' });
  }
});

// Reserve stock (for order placement)
app.post('/inventory/reserve', async (req: Request, res: Response) => {
  try {
    const { items } = req.body;

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      for (const item of items) {
        await client.query(
          'UPDATE inventory SET stock = stock - $1 WHERE product_id = $2 AND stock >= $1',
          [item.quantity, item.product_id]
        );
      }

      await client.query('COMMIT');
      res.json({ success: true });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to reserve inventory' });
  }
});

// Release stock (for cancelled orders)
app.post('/inventory/release', async (req: Request, res: Response) => {
  try {
    const { items } = req.body;

    for (const item of items) {
      await pool.query(
        'UPDATE inventory SET stock = stock + $1 WHERE product_id = $2',
        [item.quantity, item.product_id]
      );
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to release inventory' });
  }
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 8006;
app.listen(PORT, () => {
  console.log(`Inventory service running on port ${PORT}`);
});
```

---

## 🚀 STEP 2: SETUP INSTRUCTIONS

### Create GitHub Repository

1. Go to [GitHub](https://github.com) and create a new repository named `shopnest`
2. Initialize locally and push all code

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/shopnest.git
cd shopnest

# Create the directory structure
mkdir -p frontend services/{auth,catalog,cart,payment,order,inventory}

# Add files to each directory as shown above

# Push to GitHub
git add .
git commit -m "Initial commit: ShopNest microservices"
git push origin main
```

---

## 📋 PHASE 2: DEVOPS INFRASTRUCTURE

Now create the DevOps infrastructure:

### 1. Terraform for AWS Infrastructure

```
terraform/
├── main.tf
├── variables.tf
├── outputs.tf
├── 01-vpc/
├── 02-eks/
├── 03-rds/
├── 04-elasticache/
├── 05-ecr/
└── 06-alb/
```

### 2. Kubernetes Manifests

```
k8s/
├── base/
│   ├── namespace.yaml
│   ├── backend-deployment.yaml
│   ├── backend-service.yaml
│   └── ingress.yaml
└── overlays/
    ├── dev/
    ├── staging/
    └── prod/
```

### 3. GitHub Actions CI/CD

```
.github/
└── workflows/
    └── ci-cd.yaml
```

---

## 📚 WHAT'S NEXT

I'll now create a hands-on practice guide. Follow these steps:

### Practice Timeline

| Week | Task |
|------|------|
| **Week 1** | Create all microservices locally with Docker Compose |
| **Week 2** | Set up local Kubernetes (minikube/k3d) |
| **Week 3** | Deploy to EKS using Terraform |
| **Week 4** | Configure GitHub Actions CI/CD |
| **Week 5** | Set up ArgoCD GitOps |
| **Week 6** | Configure monitoring (Prometheus/Grafana) |
| **Week 7** | Add security (Trivy, Network Policies) |
| **Week 8** | Production-ready with all stories |

---

## ✅ GETTING STARTED

1. **Create GitHub account** (if you don't have one)
2. **Create GitHub repo**: `shopnest`
3. **Clone locally**: `git clone https://github.com/YOUR_USERNAME/shopnest.git`
4. **Start implementing** - I'll guide you through each step

Tell me when you've created the GitHub repo and I'll start the hands-on session from Day 1!**