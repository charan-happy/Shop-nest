# 🛒 ShopNest - E-Commerce Microservices Platform

<p align="center">
  <img src="https://img.shields.io/badge/Microservices-7%20Services-blue" alt="Microservices">
  <img src="https://img.shields.io/badge/Languages-Go%20%7C%20Python%20%7C%20Node.js-yellow" alt="Languages">
  <img src="https://img.shields.io/badge/DevOps-Docker%20%7C%20K8s%20%7C%20Terraform-green" alt="DevOps">
  <img src="https://img.shields.io/badge/Payment-Razorpay-orange" alt="Payment">
</p>

A production-grade e-commerce microservices platform built with **7 different services** using **Go, Python, and Node.js**. Perfect for learning enterprise DevOps practices and preparing for senior DevOps interviews.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              SHOPNEST PLATFORM                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌─────────────────────────────────────────────────────────────────────┐    │
│   │                     FRONTEND (React + TypeScript)                    │    │
│   │                        http://localhost:3000                        │    │
│   └──────────────────────────────────────────┬──────────────────────────┘    │
│                                              │                               │
│                                              ▼                               │
│   ┌─────────────────────────────────────────────────────────────────────┐    │
│   │                     API GATEWAY (Nginx)                              │    │
│   │                        http://localhost:8000                         │    │
│   └──────────────────────────────────────────┬──────────────────────────┘    │
│                                              │                               │
│         ┌──────────┬──────────┬──────────────┴─────────┬──────────┐         │
│         ▼          ▼          ▼                      ▼          ▼         │
│   ┌─────────┐ ┌─────────┐ ┌─────────┐           ┌─────────┐ ┌─────────┐      │
│   │  Auth   │ │Catalog  │ │  Cart   │           │Payment  │ │  Order  │      │
│   │   Go    │ │Python   │ │Node.js  │           │Python   │ │   Go    │      │
│   │  :8001  │ │  :8002  │ │  :8003  │           │  :8004  │ │  :8005  │      │
│   └─────────┘ └─────────┘ └─────────┘           └─────────┘ └─────────┘      │
│         │          │          │                      │           │             │
│         └──────────┴──────────┴──────────────────────┴───────────┘             │
│                                      │                                       │
│                                      ▼                                       │
│   ┌─────────────────────────────────────────────────────────────────────┐    │
│   │                      DATA LAYER                                      │    │
│   │   PostgreSQL (Port 5432)  │  Redis (Port 6379)  │  Notification Service │    │
│   └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 📦 Services Overview

| Service | Language | Framework | Port | Description |
|---------|----------|-----------|------|-------------|
| **Frontend** | React + TS | Vite | 3000 | User interface |
| **Gateway** | Nginx | - | 8000 | API routing |
| **Auth** | Go | Gin | 8001 | JWT authentication |
| **Catalog** | Python | FastAPI | 8002 | Products listing |
| **Cart** | Node.js | Express | 8003 | Shopping cart (Redis) |
| **Payment** | Python | FastAPI | 8004 | **Razorpay integration** |
| **Order** | Go | Gin | 8005 | Order management |
| **Notifications** | Python | FastAPI | 8007 | Slack + Teams alerts |

---

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/Shop-nest.git
cd Shop-nest
```

### 2. Start All Services

```bash
# Start with Docker Compose
docker-compose up -d

# Or use Makefile
make up
```

### 3. Access the Application

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| API Gateway | http://localhost:8000 |
| Health Check | http://localhost:8000/health |

### 4. Environment Variables (Optional)

```bash
# For real Razorpay integration
export RAZORPAY_KEY_ID=your_key_id
export RAZORPAY_KEY_SECRET=your_key_secret

# For Slack/Teams notifications
export SLACK_WEBHOOK_URL=your_slack_webhook
export TEAMS_WEBHOOK_URL=your_teams_webhook
```

---

## 🐳 Docker Services

```bash
# View running containers
docker-compose ps

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Rebuild specific service
docker-compose build auth
docker-compose up -d auth
```

---

## 🔧 Development

### Running Individual Services

```bash
# Frontend (React)
cd frontend && npm install && npm run dev

# Auth Service (Go)
cd services/auth && go run main.go

# Catalog Service (Python)
cd services/catalog && pip install -r requirements.txt && python main.py

# Cart Service (Node.js)
cd services/cart && npm install && npm start

# Payment Service (Python)
cd services/payment && pip install -r requirements.txt && python main.py

# Notification Service
cd services/notifications && pip install -r requirements.txt && python main.py
```

---

## 📚 API Endpoints

### Auth Service (Port 8001)
```
POST /auth/register     - Register new user
POST /auth/login        - Login and get JWT token
GET  /auth/me           - Get current user (protected)
```

### Catalog Service (Port 8002)
```
GET /catalog/products           - List all products
GET /catalog/products/{id}      - Get product details
GET /catalog/categories         - List categories
```

### Cart Service (Port 8003)
```
GET    /cart                    - Get user cart
POST   /cart/items              - Add item to cart
PUT    /cart/items/{id}         - Update quantity
DELETE /cart/items/{id}        - Remove item
```

### Payment Service (Port 8004)
```
POST /payment/create-order     - Create Razorpay order
POST /payment/verify           - Verify payment
GET  /payment/order/{id}       - Get order status
```

### Order Service (Port 8005)
```
GET  /orders                   - List user orders
POST /orders                   - Create order
GET  /orders/{id}              - Get order details
```

### Notification Service (Port 8007)
```
POST /notify                   - Send notification
POST /notify/deployment        - Deployment notification
POST /notify/alert             - Alert notification
POST /notify/incident          - Incident notification
```

---

## 🔐 Razorpay Integration

The Payment service is integrated with **Razorpay** for real payment processing:

1. Create account at https://razorpay.com
2. Get API keys from dashboard
3. Set environment variables:
   ```bash
   export RAZORPAY_KEY_ID=your_key_id
   export RAZORPAY_KEY_SECRET=your_key_secret
   ```
4. Payment checkout happens via Razorpay's hosted page

---

## 📢 Notifications

### Slack Integration
- Send notifications to Slack channels via Incoming Webhooks
- Rich message formatting with blocks

### Microsoft Teams Integration
- Adaptive Cards for formatted messages
- Color-coded severity levels

### Configure Webhooks:

```bash
# Slack: Create Incoming Webhook
# https://api.slack.com/messaging/webhooks

# Teams: Create Incoming Webhook
# https://docs.microsoft.com/en-us/microsoftteams/platform/webhooks-and-connectors/how-to/add-incoming-webhook
```

---

## 🧪 Testing

```bash
# Test API Gateway
curl http://localhost:8000/health

# Test Catalog
curl http://localhost:8000/catalog/products

# Test Auth (register)
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","password":"password123"}'

# Test Notifications
curl -X POST http://localhost:8007/notify \
  -H "Content-Type: application/json" \
  -d '{"message":"Hello from ShopNest!","title":"Test"}'
```

---

## 🛠️ Tech Stack

| Category | Technology |
|----------|------------|
| **Frontend** | React, TypeScript, TailwindCSS |
| **Backend** | Go (Gin), Python (FastAPI), Node.js (Express) |
| **Database** | PostgreSQL, Redis |
| **API Gateway** | Nginx |
| **Containers** | Docker, Docker Compose |
| **CI/CD** | GitHub Actions |
| **Payment** | Razorpay |
| **Notifications** | Slack, Microsoft Teams |

---

## 📁 Project Structure

```
Shop-nest/
├── frontend/                  # React + TypeScript
│   ├── src/
│   │   ├── components/       # UI components
│   │   ├── pages/            # Page components
│   │   ├── services/         # API client
│   │   └── hooks/            # React hooks
│   └── Dockerfile
│
├── services/
│   ├── auth/                 # Go Auth Service
│   ├── catalog/              # Python Catalog Service
│   ├── cart/                 # Node.js Cart Service
│   ├── payment/              # Python + Razorpay
│   ├── order/                 # Go Order Service
│   └── notifications/         # Python + Slack/Teams
│
├── gateway/                  # Nginx API Gateway
│   └── nginx.conf
│
├── .github/
│   └── workflows/            # GitHub Actions CI/CD
│
├── docker-compose.yaml       # Local development
└── README.md
```

---

## 🎯 Interview Ready

This project demonstrates:

- ✅ **Microservices Architecture** - 7 independent services
- ✅ **Multi-language Stack** - Go, Python, Node.js
- ✅ **Real Payment Integration** - Razorpay
- ✅ **Notification System** - Slack + Teams
- ✅ **Docker & K8s Ready** - Containerized services
- ✅ **CI/CD Pipeline** - GitHub Actions
- ✅ **GitOps Ready** - Infrastructure as Code
- ✅ **Production Monitoring** - Prometheus + Grafana (extensible)

### Stories for Interview:

1. **"How did you handle database connection pool exhaustion?"**
2. **"Explain your CI/CD pipeline"**
3. **"How do you debug a failing pod in Kubernetes?"**
4. **"Design a payment system with Razorpay"**

---

## 📄 License

MIT License - Feel free to use this for learning and portfolio!

---

## 👤 Author

**Nagacharan** - DevOps Engineer | CKA Certified

---

## 🙏 Acknowledgments

- Built with inspiration from real-world e-commerce platforms
- Designed for DevOps interview preparation
- Covers production-grade patterns and practices