# ShopNest Setup Guide

> Complete hands-on guide to set up and run the ShopNest microservices platform locally

---

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| **Docker** | 20.10+ | [Install Docker](https://docs.docker.com/get-docker/) |
| **Docker Compose** | 1.29+ | Comes with Docker Desktop |
| **Node.js** | 18+ | For frontend development |
| **Go** | 1.21+ | For auth/order services |
| **Python** | 3.11+ | For catalog/payment/notification |
| **PostgreSQL** | 15+ | Database |
| **Redis** | 7+ | Cache |

---

## Quick Start

### Option A: Docker Compose (Recommended - 5 minutes)

```bash
# Clone and navigate
git clone https://github.com/YOUR_USERNAME/Shop-nest.git
cd Shop-nest

# Start all services
docker-compose up -d

# Verify
curl http://localhost:8000/health

# Open browser
open http://localhost:3000
```

### Option B: Docker Individual Containers

```bash
# Build all images
docker-compose build

# Run containers one by one
docker run -d --name shopnest-postgres -e POSTGRES_PASSWORD=shopnest123 postgres:15-alpine
docker run -d --name shopnest-redis redis:7-alpine
docker run -d --name shopnest-catalog -p 8002:8002 shop-nest-catalog
# ... more containers
```

### Option C: Native Local (No Docker)

```bash
# Start dependencies
brew services start postgresql@15
brew services start redis

# Start each service in separate terminals
# See "Native Setup" section below
```

---

## Detailed Setup

### Option A: Docker Compose

#### Start Services

```bash
# Navigate to project
cd Shop-nest

# Build and start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
docker-compose logs -f auth
```

#### Stop Services

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (clean start)
docker-compose down -v

# Stop specific service
docker-compose stop auth
```

#### Rebuild Services

```bash
# Rebuild after code changes
docker-compose build
docker-compose up -d

# Clean rebuild
docker-compose build --no-cache
```

---

### Option B: Docker Only (Without docker-compose)

```bash
# Build each service manually
cd Shop-nest

# Build PostgreSQL
docker run -d \
  --name shopnest-postgres \
  -e POSTGRES_USER=shopnest \
  -e POSTGRES_PASSWORD=shopnest123 \
  -e POSTGRES_DB=shopnest \
  -v postgres_data:/var/lib/postgresql/data \
  -p 5432:5432 \
  postgres:15-alpine

# Build Redis
docker run -d \
  --name shopnest-redis \
  -v redis_data:/data \
  -p 6379:6379 \
  redis:7-alpine

# Build Catalog Service
cd services/catalog
docker build -t shop-nest-catalog .
docker run -d -p 8002:8002 --link shopnest-postgres shop-nest-catalog

# Build Auth Service  
cd services/auth
docker build -t shop-nest-auth .
docker run -d -p 8001:8001 --link shopnest-postgres --link shopnest-redis shop-nest-auth

# Build Cart Service
cd services/cart
docker build -t shop-nest-cart .
docker run -d -p 8003:8003 --link shopnest-redis shop-nest-cart

# Build Payment Service
cd services/payment
docker build -t shop-nest-payment .
docker run -d -p 8004:8004 --link shopnest-postgres shop-nest-payment

# Build Order Service
cd services/order
docker build -t shop-nest-order .
docker run -d -p 8005:8005 --link shopnest-postgres shop-nest-order

# Build Notification Service
cd services/notifications
docker build -t shop-nest-notifications .
docker run -d -p 8007:8007 shop-nest-notifications

# Build Frontend
cd frontend
docker build -t shop-nest-frontend .
docker run -d -p 3000:80 shop-nest-frontend

# Build Gateway
docker run -d \
  --name shop-nest-gateway \
  -p 8000:80 \
  -v ./gateway/nginx.conf:/etc/nginx/nginx.conf:ro \
  --link shop-nest-auth \
  --link shop-nest-catalog \
  --link shop-nest-cart \
  --link shop-nest-payment \
  --link shop-nest-order \
  --link shop-nest-notifications \
  nginx:alpine
```

---

### Option C: Native Local Setup (No Docker)

> For development without Docker

#### 1. Start Dependencies

```bash
# macOS with Homebrew
brew install postgresql@15 redis

# Start services
brew services start postgresql@15
brew services start redis

# Create database
createdb shopnest
```

#### 2. Frontend (React + Vite)

```bash
cd frontend

# Install dependencies
npm install

# Create .env file
echo "VITE_API_URL=http://localhost:8000" > .env

# Start development
npm run dev
# Access: http://localhost:5173
```

#### 3. Auth Service (Go)

```bash
cd services/auth

# Install dependencies
go mod download

# Run service
go run main.go
# Access: http://localhost:8001
```

#### 4. Catalog Service (Python)

```bash
cd services/catalog

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run service
python main.py
# Access: http://localhost:8002
```

#### 5. Cart Service (Node.js)

```bash
cd services/cart

# Install dependencies
npm install

# Run service
npm start
# Access: http://localhost:8003
```

#### 6. Payment Service (Python)

```bash
cd services/payment

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run service
python main.py
# Access: http://localhost:8004
```

#### 7. Order Service (Go)

```bash
cd services/order

# Install dependencies
go mod download

# Run service
go run main.go
# Access: http://localhost:8005
```

#### 8. Notification Service (Python)

```bash
cd services/notifications

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run service
python main.py
# Access: http://localhost:8007
```

#### 9. API Gateway (Nginx)

```bash
# Install nginx
brew install nginx

# Copy config
cp gateway/nginx.conf /usr/local/etc/nginx/conf.d/shopnest.conf

# Start nginx
nginx -s reload
```

---

## Environment Variables

### Local Development

```bash
# Create .env in project root
cat > .env << EOF
DATABASE_URL=postgres://shopnest:shopnest123@localhost:5432/shopnest?sslmode=disable
REDIS_URL=redis://localhost:6379
JWT_SECRET=shopnest-secret-key-change-in-production
PORT=8000

# Razorpay (optional - for payments)
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret

# Slack (optional)
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/xxx

# Teams (optional)
TEAMS_WEBHOOK_URL=https://outlook.office.com/webhook/xxx
EOF
```

---

## Testing the APIs

### Health Checks

```bash
# All services
for port in 8000 8001 8002 8003 8004 8005 8007; do
  curl http://localhost:$port/health
done
```

### API Endpoints

```bash
# 1. Register user
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com","password":"password123"}'

# 2. Login
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}'

# 3. Get products
curl http://localhost:8000/catalog/products

# 4. Add to cart
curl -X POST http://localhost:8000/cart/items \
  -H "Content-Type: application/json" \
  -d '{"product_id":"prod_1","quantity":2}'

# 5. Create payment
curl -X POST http://localhost:8000/payment/create-order \
  -H "Content-Type: application/json" \
  -d '{"amount":299900}'

# 6. Send notification
curl -X POST http://localhost:8000/notify \
  -H "Content-Type: application/json" \
  -d '{"message":"Test","title":"Alert","severity":"info"}'
```

---

## Troubleshooting

### Port Already in Use

```bash
# Check port usage
lsof -i :8000

# Kill process
kill $(lsof -t -i:8000)
```

### Database Connection Failed

```bash
# Wait for PostgreSQL to start
docker-compose logs postgres

# Restart services
docker-compose restart
```

### Redis Connection Failed

```bash
# Check Redis
docker-compose logs redis

# Restart Redis
docker-compose restart redis
```

### Build Failures

```bash
# Clean build
docker-compose build --no-cache
```

### View Logs

```bash
# All logs
docker-compose logs

# Specific service
docker-compose logs auth

# Interactive shell
docker-compose exec auth sh
```

---

## Service Ports Summary

| Service | Port | URL |
|---------|------|-----|
| Frontend | 3000 | http://localhost:3000 |
| Gateway | 8000 | http://localhost:8000 |
| Auth | 8001 | http://localhost:8001 |
| Catalog | 8002 | http://localhost:8002 |
| Cart | 8003 | http://localhost:8003 |
| Payment | 8004 | http://localhost:8004 |
| Order | 8005 | http://localhost:8005 |
| Notifications | 8007 | http://localhost:8007 |
| PostgreSQL | 5432 | localhost:5432 |
| Redis | 6379 | localhost:6379 |

---

## Next Steps

After setup:

1. **Add Kubernetes manifests** - Deploy to EKS
2. **Set up Terraform** - Infrastructure as Code  
3. **Configure GitHub Actions** - CI/CD pipeline
4. **Add ArgoCD** - GitOps deployment
5. **Set up Monitoring** - Prometheus + Grafana

---

## Setup Complete

- **Frontend**: http://localhost:3000
- **API Gateway**: http://localhost:8000
- **Next**: Push to GitHub and start Kubernetes deployment!

Happy coding!