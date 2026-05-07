# PayCore — Fintech Wallet System

A full-stack, enterprise-grade digital wallet application built with a microservices architecture. Features ACID-compliant money transfers, a Python ML-powered fraud detection engine with real-time analytics, and a complete GitHub Actions CI/CD pipeline.

---

## ✨ Features

### 💳 Core Wallet
- **Secure registration & login** — bcrypt password hashing, JWT authentication with Redis token blacklisting (true stateless logout)
- **ACID-compliant transactions** — every deposit, withdrawal, and transfer runs inside a Prisma database transaction; auto-rollback on failure
- **Dual-layer idempotency** — Redis cache + unique database constraint prevents duplicate requests from executing twice (zero double-spending)
- **Exponential-backoff retry** — automatic retry with 200ms → 400ms → 800ms backoff on database deadlocks and transient errors
- **Role-Based Access Control (RBAC)** — USER and ADMIN roles enforced on protected routes

### 🔍 Fraud Detection (FastAPI Microservice)
- **Hybrid ML + rule-based scoring** — IsolationForest anomaly detection (scikit-learn) combined with a deterministic rule engine; combined score = 55% rules + 45% ML
- **6 fraud rules** — amount limits ($5k flag, $10k block), account age checks, 30-day velocity tracking, compound risk scoring
- **Hour-of-day behavioural signal** — ML model trained to detect unusual transaction timing
- **3-tier action system** — APPROVE / FLAG (logged, transfer proceeds) / REJECT (blocked with reason shown to user)
- **Live analytics API** — `/analytics/summary`, `/analytics/flagged`, `/analytics/risk-distribution`, `/analytics/top-risky-users`

### 🛡️ Security
- JWT authentication shared across Node.js and Python services (same HS256 secret)
- Redis-backed session caching (1hr TTL) — reduces DB hits on every request
- Redis JWT blacklist — revoked tokens rejected instantly on logout
- Rate limiting: global 100 req/15 min (by IP) + transfer-specific 5 req/min (by user ID)
- Input validation: Zod schemas (Node.js) + Pydantic Field validators (Python)
- Helmet.js HTTP security headers

### ⚙️ Infrastructure & CI/CD
- **Docker Compose** — single command to start PostgreSQL 16 + Redis 7 + Node.js app
- **GitHub Actions CI pipeline** — 4 automated jobs on every push:
  1. Node.js syntax check + Prisma client generation + security audit
  2. Python syntax check + IsolationForest ML smoke test + fraud rule unit tests
  3. React production build (artifact uploaded per commit)
  4. Docker image build with layer caching

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Backend API** | Node.js 20, Express.js, Prisma ORM |
| **Fraud Service** | Python 3.12, FastAPI, scikit-learn, NumPy |
| **Frontend** | React 19, Vite, TailwindCSS, React Router |
| **Database** | PostgreSQL 16 |
| **Cache / Queue** | Redis 7 (ioredis) |
| **Auth** | JWT, bcryptjs |
| **Validation** | Zod (Node.js), Pydantic (Python) |
| **DevOps** | Docker, Docker Compose, GitHub Actions |

---

## 🚀 Local Setup

### Prerequisites
- [Node.js 20+](https://nodejs.org)
- [Python 3.12+](https://python.org)
- [Docker Desktop](https://docker.com/products/docker-desktop) (must be running)

### 1 — Clone & configure

```bash
git clone https://github.com/Ankit-codes87/Paycore-fintech-wallet.git
cd Paycore-fintech-wallet
cp .env.example .env   # edit values if needed
```

### 2 — Start infrastructure (PostgreSQL + Redis)

```bash
docker-compose up -d postgres redis
```

### 3 — Backend (Terminal 1)

```bash
cd backend
npm install
npx prisma migrate deploy   # creates database tables
node prisma/seed.js         # creates demo accounts with $1000 each
npm run dev                 # → http://localhost:3000
```

### 4 — Fraud Service (Terminal 2)

```bash
cd fraud-service
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload   # → http://localhost:8000
```

Swagger / interactive API docs: **http://localhost:8000/docs**

### 5 — Frontend (Terminal 3)

```bash
cd frontend
npm install
npm run dev   # → http://localhost:5173
```

---

## 🧪 Demo Accounts (created by seed)

| Name | Email | Password | Balance |
|---|---|---|---|
| Alice | `alice@paycore.demo` | `demo1234` | $1,000 |
| Bob | `bob@paycore.demo` | `demo1234` | $1,000 |

Sign in as Alice → copy Bob's Account ID from his dashboard → send a transfer.

---

## 🔬 Testing Fraud Detection

Use the Swagger UI at **http://localhost:8000/docs** to call `POST /analyze` directly with different payloads:

| Scenario | Payload values | Expected result |
|---|---|---|
| Normal transfer | amount=50, age=30, velocity=2 | ✅ APPROVE |
| Large amount | amount=11000, age=30, velocity=2 | 🚫 REJECT |
| Brand-new account | amount=100, age=0, velocity=1 | 🚫 REJECT |
| High velocity | amount=200, age=30, velocity=35 | 🚫 REJECT |
| Young account + big transfer | amount=1500, age=3, velocity=1 | ⚠️ FLAG |
| ML anomaly | amount=4800, age=1, velocity=1 | 🤖 is_anomaly: true |

---

## 📁 Project Structure

```
Paycore/
├── backend/                  # Node.js + Express + Prisma API
│   ├── prisma/               # Schema, migrations, seed
│   └── src/
│       ├── controllers/      # auth, wallet, health
│       ├── middleware/        # JWT auth, RBAC, idempotency, rate limiting, validation
│       ├── routes/            # API route definitions
│       └── utils/             # Redis client, DB retry
├── fraud-service/            # Python FastAPI microservice
│   ├── main.py               # 6 API endpoints
│   ├── ml_model.py           # IsolationForest anomaly detection
│   ├── rules.py              # Rule-based risk scoring engine
│   └── analytics.py          # In-memory transaction analytics store
├── frontend/                 # React + Vite + TailwindCSS
│   └── src/
│       ├── pages/             # Login, Register, Dashboard
│       └── components/        # TransferForm, ProtectedRoute
├── docker-compose.yml        # PostgreSQL + Redis + App orchestration
└── .github/workflows/ci.yml  # GitHub Actions CI pipeline
```

---

## 📊 CI Pipeline (GitHub Actions)

Every push triggers 4 parallel jobs:

```
push to main / feature/* / develop
        ↓
┌─────────────────┬──────────────────┬─────────────────┬──────────────┐
│  Backend        │  Fraud Service   │  Frontend       │  Docker      │
│  Node.js check  │  Python check    │  Vite build     │  Image build │
│  Prisma gen     │  ML smoke test   │  Artifact upload│  Layer cache │
│  npm audit      │  4 rule tests    │                 │              │
└─────────────────┴──────────────────┴─────────────────┴──────────────┘
```

---

## 📄 License

MIT
