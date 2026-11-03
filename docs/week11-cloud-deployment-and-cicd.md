# Week 11: Zero-Cost Cloud Deployment & CI/CD Pipeline

**Project Title:** ReviewRocket – Automated Google Maps Review Booster for Local Businesses  
**Date:** Academic Year 2026  
**Status:** Approved & Implemented  

---

## 1. Automated GitHub Actions CI Pipeline (`.github/workflows/ci.yml`)

The repository includes a continuous integration pipeline executing automatically on pushes and pull requests to `main` and `master`:
* **Node Matrix Testing:** Executes across Node.js versions `20.x` and `22.x` on Ubuntu runners.
* **Database Initialization:** Executes automated schema creation and realistic data seeding (`npm run seed`).
* **Test Suite Verification:** Enforces that all 44 unit and integration tests pass with $\ge 70\%$ code coverage (`npm run test:coverage`).
* **Smoke Test Verification:** Runs the end-to-end user journey simulation (`npm run smoke-test`).
* **Automated Security Scan:** Executes `npm audit` to verify dependency tree integrity.

---

## 2. Zero-Cost Cloud Deployment Options

ReviewRocket has been configured for zero-cost deployment across standard cloud providers:

### 2.1 Option A: Render Cloud (Recommended for SQLite)
* **Configuration:** `render.yaml` provided in repository root.
* **Build Command:** `npm install && npm run seed`
* **Start Command:** `npm start`
* **Health Check URL:** `/api/health`
* **SSL:** Automatic Let's Encrypt SSL/TLS provisioning.

### 2.2 Option B: Docker Containerized Deployment
* **Dockerfile:** Multi-stage Alpine container with Python and C++ compilation tools for native `better-sqlite3` bindings.
* **Health Check:**
  ```dockerfile
  HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/health || exit 1
  ```
* **Docker Compose:** `docker-compose up --build -d` provisions the application on port `5000` with persistent volume storage for SQLite database files.

---

## 3. Production Health Check Endpoint Verification

ReviewRocket exposes a dedicated health check endpoint at `/api/health`:
```json
{
  "status": "healthy",
  "timestamp": "2026-11-03T04:45:20.000Z",
  "uptime": 128.45,
  "service": "ReviewRocket API"
}
```
This endpoint allows cloud load balancers and container orchestrators to monitor system health and automatically restart failed instances.
