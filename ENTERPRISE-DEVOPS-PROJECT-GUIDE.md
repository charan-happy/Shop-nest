# ENTERPRISE DEVOPS PROJECT - COMPLETE IMPLEMENTATION
## "ShopNest" - E-Commerce Microservices Platform

> **Role**: Senior DevOps Engineer at a high-growth startup
> **Mission**: Build complete DevOps infrastructure from scratch
> **Goal**: Interview-ready for 15+ LPA roles

---

## 🎯 PROJECT OVERVIEW

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        ShopNest - E-Commerce Platform                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐    │
│  │   Frontend  │   │   Gateway   │   │   Auth      │   │   Catalog   │    │
│  │   (React)   │→  │   (Kong)    │→  │   Service   │   │   Service   │    │
│  └─────────────┘   └─────────────┘   └─────────────┘   └─────────────┘    │
│                                                  ↓                         │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐    │
│  │    Cart     │   │   Payment   │   │   Order     │   │  Inventory  │    │
│  │   Service   │   │   Service   │   │   Service   │   │   Service   │    │
│  └─────────────┘   └─────────────┘   └─────────────┘   └─────────────┘    │
│        ↓                  ↓                  ↓                  ↓          │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                           DATA LAYER                                 │   │
│  │  PostgreSQL (Primary)  │  Redis (Cache)  │  Kafka (Events)          │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                        DEVOPS TOOLS                                  │   │
│  │  GitHub + Actions → ECR → EKS → ArgoCD → Prometheus → Grafana      │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 📋 PHASE 1: INFRASTRUCTURE SETUP (Week 1)

### Day 1-2: AWS Account & Network Design

#### As a Senior DevOps Engineer, Here's What I'd Do:

**Step 1: Design VPC Architecture**

```bash
# My thought process for interview:
# "We designed a multi-VPC architecture for isolation:
#  - Shared Services VPC (for monitoring, logging)
#  - Application VPC (prod, staging, dev)
#  - Data VPC (databases, Redis)
# Each with proper CIDR blocks to avoid conflicts"
```

```hcl
# terraform/01-vpc/main.tf
# VPC for Production
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  
  name = "shopnest-prod-vpc"
  cidr = "10.0.0.0/16"
  
  azs             = ["ap-south-1a", "ap-south-1b"]
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24"]
  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24"]
  
  enable_nat_gateway     = true
  enable_vpn_gateway     = false
  enable_dns_hostnames   = true
  enable_dns_support     = true
  
  tags = {
    Environment = "production"
    Project     = "shopnest"
  }
}

# Private subnets for databases
resource "aws_subnet" "database" {
  count                   = 2
  vpc_id                  = module.vpc.vpc_id
  cidr_block             = "10.0.${count.index + 10}.0/24"
  availability_zone       = element(var.azs, count.index)
  map_public_ip_on_launch = false
  
  tags = {
    Name = "database-subnet-${count.index}"
    Type = "database"
  }
}
```

**Interview Story:**
> "When I designed the VPC for ShopNest, I chose a /16 CIDR with two /24 private subnets. This gave us room to scale. We also created dedicated database subnets in different AZs for high availability. The interview asked why not use /24 for everything - I explained that /24 gives only 251 usable IPs per subnet, and with auto-scaling pods, we'd hit limits quickly. The /16 gives us 65k IPs across 256 subnets if needed."

**Step 2: Security Groups**

```hcl
# terraform/02-security-groups/main.tf
# EKS Cluster Security Group
resource "aws_security_group" "eks_cluster" {
  name        = "shopnest-eks-cluster-sg"
  description = "Security group for EKS cluster"
  vpc_id      = module.vpc.vpc_id
  
  ingress {
    description = "Allow worker nodes to communicate with control plane"
    from_port   = 1025
    to_port     = 65535
    protocol    = "tcp"
    cidr_blocks = [module.vpc.vpc_cidr_block]
  }
  
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  
  tags = {
    Name = "eks-cluster-sg"
  }
}

# RDS Security Group
resource "aws_security_group" "rds" {
  name        = "shopnest-rds-sg"
  description = "Security group for RDS PostgreSQL"
  vpc_id      = module.vpc.vpc_id
  
  ingress {
    description     = "PostgreSQL from EKS"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.eks_cluster.id]
  }
  
  tags = {
    Name = "rds-sg"
  }
}
```

---

### Day 3-4: EKS Cluster Setup

```hcl
# terraform/03-eks/main.tf
module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  
  cluster_name    = "shopnest-prod"
  cluster_version = "1.29"
  
  vpc_id                 = module.vpc.vpc_id
  subnet_ids             = concat(module.vpc.private_subnets, module.vpc.public_subnets)
  control_plane_subnet_ids = module.vpc.public_subnets
  
  eks_managed_node_group_defaults = {
    ami_type       = "AL2_x86_64"
    instance_types = ["m5.large"]
  }
  
  eks_managed_node_groups = {
    primary = {
      name           = "primary-node-group"
      instance_types = ["m5.xlarge"]
      capacity_type  = "ON_DEMAND"
      
      min_size     = 3
      max_size     = 10
      desired_size = 3
      
      labels = {
        Environment = "production"
        NodeGroup   = "primary"
      }
    }
    
    spot = {
      name           = "spot-node-group"
      instance_types = ["m5.xlarge", "m5a.xlarge", "m5n.xlarge"]
      capacity_type  = "SPOT"
      
      min_size     = 2
      max_size     = 20
      desired_size = 3
      
      labels = {
        Environment = "production"
        NodeGroup   = "spot"
      }
      
      taints = [{
        key    = "workload-type"
        value  = "batch"
        effect = "NO_SCHEDULE"
      }]
    }
  }
  
  tags = {
    Environment = "production"
    Project     = "shopnest"
  }
}
```

**Interview Question - Why Spot Instances?**
> "We used spot instances for non-critical workloads (background jobs, dev environments) because they're 60-70% cheaper. The key is to handle interruption gracefully - we set pod disruption budgets and used graceful termination. For the interview, I also mentioned Karpenter for auto-scaling, which can automatically replace spot instances when interrupted."

---

### Day 5: Add-ons (Metrics, Logging, Ingress)

```bash
# Install essential add-ons via Helm
# 1. Metrics Server
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml

# 2. AWS Load Balancer Controller
helm install aws-load-balancer-controller eks/aws-load-balancer-controller \
  --namespace kube-system \
  --set clusterName=shopnest-prod \
  --set serviceAccount.create=true

# 3. External DNS (for Route53)
helm install external-dns external-dns/external-dns \
  --namespace kube-system \
  --set provider=aws \
  --set policy=sync \
  --set registry=txt \
  --set domainFilters=['shopnest.in']

# 4. AWS VPC CNI (usually pre-installed)
# Enable prefix delegation for more IPs per node
kubectl set env daemonset -n kube-system aws-node WARM_PREFIX_TARGET=1
```

---

## 📋 PHASE 2: APPLICATION DEPLOYMENT (Week 2)

### Day 1-2: Dockerize Microservices

**As the Senior DevOps, here's the Dockerfile I'd write:**

```dockerfile
# For each microservice - using backend as example
# docker/Dockerfile.backend

# Build stage
FROM golang:1.21-alpine AS builder

WORKDIR /app

# Copy go mod files first (layer caching)
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build binary
RUN CGO_ENABLED=0 GOOS=linux go build -o /backend .

# Runtime stage - minimal base
FROM alpine:3.19

# Security: add non-root user
RUN addgroup -g 1000 appgroup && \
    adduser -u 1000 -G appgroup -D appuser

WORKDIR /app

# Copy binary from builder
COPY --from=builder /backend .

# Copy config (non-sensitive)
COPY config/ ./config/

# Change ownership
RUN chown -R appuser:appgroup /app

# Switch to non-root user
USER appuser

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/health || exit 1

# Expose port
EXPOSE 8080

# Run as non-root
CMD ["./backend"]
```

**Interview Question - Why Multi-stage?**
> "Multi-stage builds reduce image size from ~800MB to ~50MB. The final image only contains the binary and minimal runtime. This improves:
> 1. Pull times (faster deployments)
> 2. Attack surface (less vulnerabilities)
> 3. Storage costs
> 
> I also add a non-root user for security (CIS benchmark) and health checks for K8s liveness probes."

---

### Day 3-4: Kubernetes Manifests

```yaml
# k8s/base/backend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend
  labels:
    app: backend
    version: v1
spec:
  replicas: 3
  selector:
    matchLabels:
      app: backend
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 25%
      maxUnavailable: 25%
  template:
    metadata:
      labels:
        app: backend
        version: v1
    spec:
      serviceAccountName: backend-sa
      securityContext:
        runAsNonRoot: true
        runAsUser: 1000
        fsGroup: 1000
      containers:
      - name: backend
        image: shopnest/backend:latest
        ports:
        - containerPort: 8080
          name: http
        env:
        - name: DB_HOST
          valueFrom:
            configMapKeyRef:
              name: backend-config
              key: db_host
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: backend-secrets
              key: db_password
        - name: LOG_LEVEL
          value: "info"
        resources:
          requests:
            cpu: "100m"
            memory: "128Mi"
          limits:
            cpu: "500m"
            memory: "512Mi"
        livenessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities:
            drop:
            - ALL
      initContainers:
      - name: check-db
        image: busybox:1.36
        command:
        - sh
        - -c
        - |
          nc -z -w5 ${DB_HOST} 5432 || exit 1
        env:
        - name: DB_HOST
          valueFrom:
            configMapKeyRef:
              name: backend-config
              key: db_host
```

**Interview Story - The Init Container Problem:**
> "We had a production issue where the backend pod would start before the database was ready, causing crashes. The fix was an init container that checks DB connectivity before the main container starts. I documented this in the interview as an example of 'defense in depth' - the application shouldn't assume dependencies are ready."

---

### Day 5: Service & Ingress

```yaml
# k8s/base/backend-service.yaml
apiVersion: v1
kind: Service
metadata:
  name: backend
  labels:
    app: backend
spec:
  type: ClusterIP
  selector:
    app: backend
  ports:
  - port: 80
    targetPort: 8080
    name: http

---
# k8s/base/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shopnest-ingress
  annotations:
    kubernetes.io/ingress.class: alb
    alb.ingress.kubernetes.io/scheme: internet-facing
    alb.ingress.kubernetes.io/target-type: ip
    alb.ingress.kubernetes.io/health-check-path: /health
    # Rate limiting
    alb.ingress.kubernetes.io/max-requests: 1000
    alb.ingress.kubernetes.io/max-backend-requests: 100
spec:
  rules:
  - host: api.shopnest.in
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: backend
            port:
              number: 80
  tls:
  - hosts:
    - api.shopnest.in
    secretName: shopnest-tls
```

---

## 📋 PHASE 3: CI/CD PIPELINE (Week 3)

### GitHub Actions Pipeline

```yaml
# .github/workflows/ci-cd.yaml
name: ShopNest CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  # ============================================
  # STAGE 1: SECURITY SCANNING (Shift Left)
  # ============================================
  security-scan:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    
    # 1. Secrets scanning (prevent credentials in code)
    - name: TruffleHog Secrets Scanner
      uses: truffleHog/truffleHog@v3
      with:
        path: .
        entropyThreshold: 4.5
    
    # 2. Dependency scanning (known vulnerabilities)
    - name: Dependency Check
      uses: snyk/actions/node@master
      env:
        SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
    
    # 3. Container scanning
    - name: Build Docker Image
      run: docker build -t $IMAGE_NAME:test -f docker/Dockerfile.backend .
    
    - name: Trivy Container Scan
      uses: aquasecurity/trivy-action@master
      with:
        image-ref: '$IMAGE_NAME:test'
        severity: 'CRITICAL,HIGH'
        exit-code: '1'
    
    # 4. SAST (Static Application Security Testing)
    - name: CodeQL Analysis
      uses: github/codeql-action@v2
      with:
        languages: go, javascript

  # ============================================
  # STAGE 2: BUILD & TEST
  # ============================================
  build-test:
    needs: security-scan
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    
    - name: Set up Go
      uses: actions/setup-go@v5
      with:
        go-version: '1.21'
    
    - name: Run Unit Tests
      run: |
        go test -v -race -coverprofile=coverage.out ./...
    
    - name: Upload Coverage
      uses: codecov/codecov-action@v3
      with:
        files: ./coverage.out
        fail_ci_if_error: true
        threshold: 80%
    
    - name: Build Binary
      run: go build -o bin/backend ./cmd/backend
    
    - name: Build Docker Image
      run: |
        docker build -t $IMAGE_NAME:${{ github.sha }} \
                     -t $IMAGE_NAME:branch-${{ github.ref_name }} \
                     -f docker/Dockerfile.backend .
    
    - name: Login to Container Registry
      uses: docker/login-action@v3
      with:
        registry: ${{ env.REGISTRY }}
        username: ${{ github.actor }}
        password: ${{ secrets.GITHUB_TOKEN }}
    
    - name: Push Images
      run: |
        docker push $IMAGE_NAME:${{ github.sha }}
        docker push $IMAGE_NAME:branch-${{ github.ref_name }}

  # ============================================
  # STAGE 3: DEPLOY TO STAGING (Auto)
  # ============================================
  deploy-staging:
    needs: build-test
    if: github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    environment: staging
    steps:
    - name: Deploy to Staging EKS
      run: |
        aws eks update-kubeconfig --name shopnest-staging
        
        # Update image in deployment
        kubectl set image deployment/backend \
          backend=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }} \
          -n shopnest-staging
        
        # Wait for rollout
        kubectl rollout status deployment/backend -n shopnest-staging --timeout=5m
    
    - name: Run Integration Tests
      run: |
        # Run tests against staging URL
        newman run tests/postman/shopnest-api.json \
          --environment tests/staging.postman.json

  # ============================================
  # STAGE 4: DEPLOY TO PROD (Manual Approval)
  # ============================================
  deploy-production:
    needs: build-test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    steps:
    - name: Deploy to Production EKS
      run: |
        aws eks update-kubeconfig --name shopnest-prod
        
        # Update image using ArgoCD (GitOps way)
        # We update the GitOps repo, ArgoCD syncs
        # Or use kubectl for immediate deploy
        kubectl set image deployment/backend \
          backend=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }} \
          -n shopnest-prod
        
        # Verify deployment
        kubectl rollout status deployment/backend -n shopnest-prod --timeout=10m
    
    - name: Smoke Tests
      run: |
        curl -f https://api.shopnest.in/health || exit 1
        curl -f https://api.shopnest.in/api/v1/products | grep -q "products" || exit 1
    
    - name: Notify Slack
      if: always()
      uses: 8398a7/action-slack@v3
      with:
        status: ${{ job.status }}
        fields: repo,message,commit,author
      env:
        SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK }}
```

**Interview Question - Why Multi-stage Pipeline?**
> "Our pipeline has 4 stages:
> 1. Security scan (fails fast if vulnerabilities found)
> 2. Build & test (unit tests, coverage)
> 3. Deploy to staging (automatic on develop branch)
> 4. Deploy to prod (manual approval required)
> 
> The key insight for the interview: we shift security left. We scan for secrets, vulnerabilities, and code quality BEFORE the build. This prevents bad code from reaching staging or production."

---

## 📋 PHASE 4: GITOPS WITH ARGOCD (Week 4)

### ArgoCD Installation & Configuration

```yaml
# argocd/install.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: argocd
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: argocd-argocd-application-controller
  namespace: argocd
---
# Install ArgoCD
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml

# Get admin password
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d
```

### Application Definition

```yaml
# argocd/applications/shopnest-backend.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: shopnest-backend
  namespace: argocd
  finalizers:
  - resources-finalizer.argocd.argoproj.io
spec:
  project: default
  source:
    repoURL: https://github.com/shopnest/infrastructure.git
    targetRevision: main
    path: k8s/overlays/prod/backend
  destination:
    server: https://kubernetes.default.svc
    namespace: shopnest-prod
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
      allowEmpty: false
    syncOptions:
    - CreateNamespace=true
    retry:
      limit: 5
      backoff:
        duration: 5s
        factor: 2
        maxDuration: 3m
  ignoreDifferences:
  - group: apps
    kind: Deployment
    jsonPointers:
    - /spec/replicas
```

### ApplicationSet for Multi-Environment

```yaml
# argocd/applicationset.yaml
apiVersion: argoproj.io/v1alpha1
kind: ApplicationSet
metadata:
  name: shopnest-microservices
  namespace: argocd
spec:
  generators:
  - matrix:
      generators:
      - clusters:
          selector:
            matchLabels:
              environment: production
      - git:
          repoURL: https://github.com/shopnest/infrastructure.git
          revision: main
          directories:
          - path: k8s/overlays/prod/*
  template:
    metadata:
      name: '{{path.basename}}-{{metadata.labels.environment}}'
    spec:
      project: default
      source:
        repoURL: https://github.com/shopnest/infrastructure.git
        targetRevision: main
        path: '{{path}}'
      destination:
        server: '{{server}}'
        namespace: shopnest-prod
      syncPolicy:
        automated:
          prune: true
          selfHeal: true
```

**Interview Story - GitOps Benefits:**
> "We switched from kubectl-based deployments to GitOps with ArgoCD. The interview asked about the benefits:
> 
> 1. **Audit trail**: Every change is a Git commit with author and timestamp
> 2. **Easy rollback**: Just `git revert` and ArgoCD syncs back
> 3. **Self-healing**: If someone manually changes something, ArgoCD auto-corrects
> 4. **Single source of truth**: Git is always the truth, not the cluster
> 
> One production incident: A developer accidentally ran `kubectl delete` on a namespace. ArgoCD detected the drift and recreated everything within 5 minutes!"

---

## 📋 PHASE 5: OBSERVABILITY (Week 5)

### Prometheus + Grafana Stack

```yaml
# monitoring/kube-prometheus-stack.yaml
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install monitoring prometheus-community/kube-prometheus-stack \
  -n monitoring \
  --create-namespace \
  -f values.yaml

# values.yaml
prometheus:
  prometheusSpec:
    retention: 15d
    storageSpec:
      volumeClaimTemplate:
        spec:
          storageClassName: gp3
          resources:
            requests:
              storage: 50Gi
  ruleSelector:
    matchLabels:
      prometheus: shopnest

alertmanager:
  config:
    route:
      groupBy: ['alertname', 'severity']
      groupWait: 30s
      groupInterval: 5m
      repeatInterval: 4h
      receiver: 'slack'
      routes:
      - match:
          severity: critical
        receiver: 'pagerduty'
        continue: true
    receivers:
    - name: 'slack'
      slackConfigs:
      - apiUrl: 'https://hooks.slack.com/services/xxx'
        channel: '#alerts'
        sendResolved: true
    - name: 'pagerduty'
      pagerdutyConfigs:
      - serviceKey: 'xxx'

grafana:
  dashboardProviders:
    dashboardProviders.yaml:
      apiVersion: 1
      providers:
      - name: 'ShopNest'
        orgId: 1
        folder: 'ShopNest'
        type: file
        options:
          path: /var/lib/grafana/dashboards/shopnest
  dashboards:
    shopnest:
      api-version: 1
      name: ShopNest Overview
```

### Key Dashboards

```yaml
# Dashboard: Service Overview (RED metrics)
- title: "ShopNest Service Health"
  panels:
  - title: "Request Rate (rps)"
    type: graph
    targets:
    - expr: sum(rate(http_requests_total{service="backend"}[5m])) by (status)
    
  - title: "Error Rate (%)"
    type: graph
    targets:
    - expr: sum(rate(http_requests_total{service="backend",status=~"5.."}[5m])) / sum(rate(http_requests_total{service="backend"}[5m])) * 100
    
  - title: "Latency p50/p95/p99"
    type: graph
    targets:
    - expr: histogram_quantile(0.50, sum(rate(http_request_duration_seconds_bucket{service="backend"}[5m])) by (le))
    - expr: histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket{service="backend"}[5m])) by (le))
    - expr: histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket{service="backend"}[5m])) by (le))

# Dashboard: Infrastructure
- title: "Cluster Resources"
- title: "Pod Health"
- title: "Database Connections"
```

### Alert Rules

```yaml
# monitoring/prometheus-rules.yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: shopnest-alerts
spec:
  groups:
  - name: application
    rules:
    # Critical - High Error Rate
    - alert: HighErrorRate
      expr: sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) > 0.05
      for: 2m
      labels:
        severity: critical
      annotations:
        summary: "High error rate detected"
        description: "Error rate is {{ $value | printf \"%.2f\" }}% for {{ $labels.service }}"
        
    # Critical - High Latency
    - alert: HighLatency
      expr: histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket[5m])) by (service)) > 2
      for: 5m
      labels:
        severity: critical
      annotations:
        summary: "High latency detected"
        
    # Warning - High Memory
    - alert: HighMemoryUsage
      expr: sum(container_memory_working_set_bytes{container!=""}) by (pod) / sum(container_spec_memory_limit_bytes{container!=""}) by (pod) > 0.85
      for: 10m
      labels:
        severity: warning
        
    # Warning - Pod Not Ready
    - alert: PodNotReady
      expr: kube_pod_status_ready{namespace="shopnest-prod",condition="true"} == 0
      for: 5m
      labels:
        severity: warning
```

### Logging with Loki

```yaml
# monitoring/loki-values.yaml
loki:
  config: |
    auth_enabled: false
    server:
      http_listen_port: 3100
      grpc_listen_port: 9096
    common:
      path_prefix: /loki
      storage:
        filesystem:
          chunks_directory: /loki/chunks
          rules_directory: /loki/rules
      replication_factor: 1
      ring:
        instance_addr: 127.0.0.1
        kvstore:
          store: inmemory
    schema_config:
      configs:
      - from: 2024-01-01
        store: boltdb
        object_store: filesystem
        schema: v12
        index:
          prefix: index_
          period: 24h
    limits_config:
      reject_old_samples: true
      reject_old_samples_max_age: 168h

promtail:
  config:
    clients:
    - url: http://loki:3100/loki/api/v1/push
    
    scrapeConfigs:
    - job_name: kubernetes-pods
      kubernetes_sd_configs:
      - role: pod
      relabel_configs:
      - source_labels: [__meta_kubernetes_pod_name]
        action: replace
        target_label: pod
```

---

## 📋 PHASE 6: DEVSECOPS (Week 6)

### Security Scanning in Pipeline

```yaml
# Trivy scanning in CI
jobs:
  security:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    
    - name: Run Trivy Vulnerability Scanner
      uses: aquasecurity/trivy-action@master
      with:
        scan-type: 'fs'
        scan-ref: '.'
        severity: 'CRITICAL,HIGH'
        exit-code: '1'
    
    - name: Scan Docker Image
      uses: aquasecurity/trivy-action@master
      with:
        scan-type: 'image'
        image-ref: 'shopnest/backend:latest'
        severity: 'CRITICAL,HIGH'
    
    - name: Run Kube-bench
      uses: aquasecurity/kube-bench-action@v1
      with:
        target-version: '1.29'
```

### Runtime Security with Falco

```yaml
# security/falco-values.yaml
falco:
  driver:
    kind: modern_ebpf
    
  rules_files:
  - /etc/falco/rules.d
    
  customRules:
  - rule: Detect shell in container
    condition: container.id != host and proc.name = bash
    output: "Shell detected in container (user=%user.name container=%container.id image=%container.image.repository)"
    priority: WARNING
    
  - rule: Detect privilege escalation
    condition: evt.type=setuid or evt.type=setgid
    output: "Privilege escalation detected (user=%user.name parent=%proc.pname)"
    priority: CRITICAL

  - rule: Unauthorized network connection
    condition: (evt.type=connect and fd.sockfamily=inet) and not (container.image.repository in (k8s.gcr.io/*, quay.io/*))
    output: "Unauthorized network connection (user=%user.name dest=%fd.ip)"
    priority: WARNING
```

### Network Policies

```yaml
# security/network-policy.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: backend-network-policy
  namespace: shopnest-prod
spec:
  podSelector:
    matchLabels:
      app: backend
  policyTypes:
  - Ingress
  - Egress
  ingress:
  # Allow traffic from API Gateway
  - from:
    - podSelector:
        matchLabels:
          app: gateway
    ports:
    - protocol: TCP
      port: 8080
  # Allow traffic from monitoring
  - from:
    - namespaceSelector:
        matchLabels:
          name: monitoring
    ports:
    - protocol: TCP
      port: 8080
  egress:
  # Allow DNS
  - to:
    - namespaceSelector:
        matchLabels:
          name: kube-system
    ports:
    - protocol: UDP
      port: 53
  # Allow database
  - to:
    - podSelector:
        matchLabels:
          app: postgres
    ports:
    - protocol: TCP
      port: 5432
  # Allow external HTTPS
  - to:
    - ipBlock:
        cidr: 0.0.0.0/0
        except:
        - 10.0.0.0/8
        - 172.16.0.0/12
    ports:
    - protocol: TCP
      port: 443
```

### Secrets Management with Vault

```yaml
# security/vault-values.yaml
vault:
  injector:
    enabled: true
    annotations:
      vault.hashicorp.com/agent-inject: "true"
      vault.hashicorp.com/role: "shopnest"
      vault.hashicorp.com/agent-inject-secret-db-pass: "secret/data/shopnest/db"
      vault.hashicorp.com/agent-inject-template-db-pass: |
        {{- with secret "secret/data/shopnest/db" -}}
        {{ .Data.data.password }}
        {{- end }}

# Kubernetes auth configuration in Vault
vault write auth/kubernetes \
    kubernetes_host=https://$KUBERNETES_PORT_443_TCP_ADDR \
    token_reviewer_jwt=$K8S_JWT \
    kubernetes_ca_cert=@/var/run/secrets/kubernetes.io/serviceaccount/ca.crt

# Create policy
vault policy write shopnest-app - <<EOF
path "secret/data/shopnest/*" {
  capabilities = ["read"]
}
EOF
```

---

## 📋 PHASE 7: PRODUCTION CHALLENGES & STORIES (Week 7)

### Story 1: Database Connection Pool Exhaustion

**The Problem:**
> "Monday morning, 9:15 AM. Alerts fire - 'HighErrorRate' on payment service. Users can't complete checkout. I'm still on my commute. By the time I get to my desk, there are 47 unread Slack messages."

**Diagnosis:**
```bash
# Step 1: Check what's happening
kubectl get pods -n shopnest-prod | grep payment
# Result: payment-api pod in CrashLoopBackOff

# Step 2: Check logs
kubectl logs payment-api-abc123 -n shopnest-prod --previous
# Error: "pq: remaining connection slots are reserved for non-replication superuser connections"

# Step 3: Check database connections
kubectl exec -it postgres-0 -n shopnest-prod -- psql -U postgres -c "SELECT count(*) FROM pg_stat_activity;"
# Result: 195/200 connections used

# Step 4: Find what's using connections
kubectl exec -it postgres-0 -n shopnest-prod -- psql -U postgres -c "SELECT datname, count(*) FROM pg_stat_activity GROUP BY datname;"
```

**The Root Cause:**
> "We had a payment service replica auto-scale from 3 to 15 pods during a flash sale. Each new pod opened a connection to the database. With 15 pods each opening 20 connections, we hit the 200 connection limit."

**The Fix:**
```yaml
# Immediate: Reduce replicas
kubectl scale deployment payment-api --replicas=3 -n shopnest-prod

# Long-term: Implement connection pooling with PgBouncer
apiVersion: apps/v1
kind: Deployment
metadata:
  name: pgbouncer
spec:
  replicas: 2
  template:
    spec:
      containers:
      - name: pgbouncer
        image: pgbouncer/pgbouncer:latest
        env:
        - name: DATABASE_URL
          value: "postgres://user:pass@postgres:5432/shopnest"
        - name: POOL_MODE
          value: "transaction"
        - name: MAX_CLIENT_CONN
          value: "100"
        - name: DEFAULT_POOL_SIZE
          value: "20"
```

**Interview Question - How do you handle connection spikes?**
> "We implemented PgBouncer with transaction pooling. Now pods connect to PgBouncer (not directly to DB), which multiplexes connections. We also set `pgbouncer_max_connections` to 80% of database max. Additionally, we added a custom metric in Prometheus to track active connections and set alerts at 70% threshold."

---

### Story 2: DNS Resolution Failure During Scale

**The Problem:**
> "2 AM. PagerDuty wakes me up - 'HighErrorRate' on catalog service. The app is partially working - some API calls succeed, others fail with 'server misbehaving'."

**Diagnosis:**
```bash
# Check pods
kubectl get pods -n shopnest-prod -l app=catalog
# All 10 pods running

# Try DNS lookup from a pod
kubectl exec -it catalog-api-xyz -- nslookup backend
# Error: "nslookup: server misbehaving"

# Check CoreDNS
kubectl get pods -n kube-system -l k8s-app=kube-dns
# All running

# Check CoreDNS logs
kubectl logs -n kube-system -l k8s-app=kube-dns --tail=100
# Error: "middleware.forward: dial tcp: i/o timeout"
```

**The Root Cause:**
> "CoreDNS pods were OOMKilled! The node had high memory pressure, and K8s evicted CoreDNS pods. Without DNS, pods couldn't resolve service names."

**The Fix:**
```yaml
# Immediate: Restart CoreDNS
kubectl rollout restart deployment/coredns -n kube-system

# Long-term: Fix CoreDNS resources
apiVersion: apps/v1
kind: Deployment
metadata:
  name: coredns
  namespace: kube-system
spec:
  template:
    spec:
      containers:
      - name: coredns
        resources:
          requests:
            cpu: "100m"
            memory: "170Mi"
          limits:
            cpu: "200m"
            memory: "512Mi"  # Increased from 170Mi
      affinity:
        podAntiAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
          - labelSelector:
              matchExpressions:
              - key: k8s-app
                operator: In
                values:
                - kube-dns
            topologyKey: kubernetes.io/hostname
```

**Interview Question - How do you debug DNS issues in Kubernetes?**
> "My debugging approach:
> 1. Check if CoreDNS pods are running - `kubectl get pods -n kube-system -l k8s-app=kube-dns`
> 2. Test DNS from a pod - `kubectl run dnsutils --image=tutum/dnsutils` then `nslookup <service>`
> 3. Check CoreDNS logs - `kubectl logs -n kube-system -l k8s-app=kube-dns`
> 4. Verify /etc/resolv.conf in the failing pod
> 
> Common issues: OOM (increase memory), ndots configuration (too many search domains), network policies blocking DNS."

---

### Story 3: Failed Deployment Causing Data Inconsistency

**The Problem:**
> "A developer pushed a migration that added a new column to the users table. The deployment succeeded, but the rollback was applied while users were still writing. Result: inconsistent data across read replicas."

**The Fix:**
```yaml
# We implemented Blue-Green Database Migrations
# 1. Create new table with new schema
# 2. Dual-write to both old and new tables
# 3. Backfill old data to new table
# 4. Switch reads to new table
# 5. Stop writing to old table
# 6. Drop old table

# This is called "Expand-Migrate-Contract" pattern
# For our interview: "We use database refactoring patterns, not risky migrations"
```

**Interview Question - How do you handle database migrations safely?**
> "We use a few strategies:
> 1. **Blue-green migrations**: Run migration before deployment, rollback if issues
> 2. **Expand-Contract pattern**: Add new table/column, migrate data, switch, then remove old
> 3. **Feature flags**: Hide new features until migration completes
> 4. **Idempotent migrations**: Can run multiple times safely
> 5. **Rollback plan**: Always have a script to revert the migration"

---

## 📋 PHASE 8: SCALING & SYSTEM DESIGN (Week 8)

### Scaling to 100K RPS

```yaml
# Architecture for handling 100K requests/second

# Layer 1: CDN (CloudFront)
# - Cache static assets (JS, CSS, images)
# - Reduce origin hits by 80%

# Layer 2: WAF + ALB
# - Rate limiting (10K requests/IP)
# - DDoS protection
# - SSL termination

# Layer 3: API Gateway (Kong/AWS API Gateway)
# - Request routing
# - Authentication
# - Rate limiting per client

# Layer 4: Kubernetes (EKS)
# - HPA with custom metrics
# - Cluster Autoscaler
# - Karpenter for spot management

# Layer 5: Application Services
# - Stateless microservices
# - Redis for session/cache
# - Connection pooling

# Layer 6: Data Layer
# - Read replicas (3+)
# - Sharding for write-heavy
# - Redis cluster for cache
# - Kafka for async processing
```

### Multi-Region Architecture

```yaml
# Active-Active for 99.99% availability
# 
# Region Mumbai (Primary)
# - EKS cluster with 6 nodes
# - RDS Multi-AZ
# - ElastiCache Redis cluster
# 
# Region Singapore (Secondary)
# - EKS cluster with 6 nodes
# - RDS read replica
# - ElastiCache Redis replica
# 
# Route53 Health Checks
# - Failover to Singapore if Mumbai unhealthy
# - <30 second DNS TTL for fast failover
```

---

## 📋 COMPLETE INTERVIEW STORY BANK

### Story Format Template

```
SITUATION: What was happening?
TASK: What did I need to do?
ACTION: What did I do specifically?
RESULT: What happened after? (Metrics!)
LESSON: What did I learn?
```

### Sample Stories to Remember

| Story | Key Points |
|-------|------------|
| Database connection pool | Connection pooling, PgBouncer, monitoring |
| DNS failure | CoreDNS OOM, anti-affinity, resources |
| Deployment rollback | ArgoCD, git revert, health checks |
| Data breach attempt | Falco detected, immediate response |
| Cost optimization | Spot instances, right-sizing, saved 40% |
| Zero-downtime deployment | Blue-green, canary, health checks |
| Security incident | Found exposed API key, rotated immediately |
| On-call challenge | 3 AM incident, 15 min resolution |

---

## 🎯 FINAL CHECKLIST - READY FOR INTERVIEW

### Technical Skills
- [ ] Can design VPC with proper CIDR
- [ ] Can create EKS cluster with node groups
- [ ] Can write Dockerfiles with security best practices
- [ ] Can create K8s manifests (Deployment, Service, Ingress)
- [ ] Can configure GitHub Actions CI/CD
- [ ] Can set up ArgoCD GitOps
- [ ] Can create Prometheus queries (PromQL)
- [ ] Can create Grafana dashboards
- [ ] Can write alerting rules
- [ ] Can implement network policies
- [ ] Can manage secrets with Vault

### Problem Solving
- [ ] Can debug K8s pod issues
- [ ] Can debug service connectivity
- [ ] Can handle database connection issues
- [ ] Can handle DNS resolution problems
- [ ] Can do post-mortem analysis

### System Design
- [ ] Can design scalable architecture
- [ ] Can choose appropriate database
- [ ] Can design caching strategy
- [ ] Can design for high availability

### Behavioral
- [ ] Have 5-6 project stories ready
- [ ] Can explain "why" behind decisions
- [ ] Can admit what you'd do differently

---

## 📚 KEY FILES IN YOUR PROJECT

```
e2e-project/
├── terraform/                  # Infrastructure as Code
│   ├── 01-vpc/
│   ├── 02-security-groups/
│   ├── 03-eks/
│   └── 04-rds/
├── docker/                     # Container images
│   ├── Dockerfile.backend
│   └── Dockerfile.frontend
├── k8s/                        # Kubernetes manifests
│   ├── base/                   # Base manifests
│   ├── overlays/               # Environment-specific
│   │   ├── dev/
│   │   ├── staging/
│   │   └── prod/
├── argocd/                     # GitOps configuration
├── ci-cd/                      # CI/CD pipelines
├── monitoring/                 # Observability
└── security/                   # DevSecOps
```

---

*You now have a complete enterprise DevOps project. Practice telling these stories in interviews. When asked "Tell me about a challenging project," pick one and narrate using the STAR method.*

**Next step: Practice mock interviews with these scenarios. Record yourself answering!**

Would you like me to create a specific interview mock session now?**