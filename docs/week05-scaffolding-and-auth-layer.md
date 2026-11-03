# Week 5: Project Scaffolding & Multi-Tenant Authentication Layer

**Project Title:** ReviewRocket – Automated Google Maps Review Booster for Local Businesses  
**Date:** Academic Year 2026  
**Status:** Approved & Implemented  

---

## 1. Directory Scaffolding & Modular Architecture

ReviewRocket adheres to the Clean Architecture / Separation of Concerns paradigm:

```
project1/
├── src/
│   ├── config/            # Centralized environmental configurations
│   ├── db/                # DDL schema, SQLite connection & database seeder
│   ├── middleware/        # JWT auth, RBAC guards, input sanitizers, error handlers
│   ├── services/          # Pure business calculation engines & 3rd-party APIs
│   ├── controllers/       # HTTP request handlers & response orchestration
│   ├── routes/            # REST API route declarations
│   ├── app.js             # Express app instance (exportable for tests)
│   └── server.js          # HTTP server listener & graceful shutdown
├── public/                # Static Single Page Application UI
├── tests/                 # Jest & Supertest automated test suite
├── docs/                  # 12-week comprehensive FYP engineering documentation
├── package.json           # Dependencies, scripts, and test definitions
├── Dockerfile             # Multi-stage production container
└── .github/workflows/     # Automated GitHub Actions CI pipeline
```

---

## 2. Multi-Tenant Role-Based Access Control (RBAC)

ReviewRocket implements strict tenant isolation at both the database layer and API middleware layer.

### 2.1 Role Matrix
* `ADMIN`: Superadministrator with global cross-tenant visibility and governance privileges.
* `BUSINESS_OWNER`: Controls business settings, thresholds, templates, views analytics, and resolves tickets.
* `STAFF`: Day-to-day operations (adding customer records, triggering invites, uploading CSV files).

### 2.2 Security Implementation
1. **Password Hashing:** Implemented via `bcryptjs` using adaptive salted hashing (10 salt rounds):
   ```javascript
   const salt = await bcrypt.genSalt(10);
   const passwordHash = await bcrypt.hash(password, salt);
   ```
2. **Cryptographic JWT Tokens:** Signed using HMAC-SHA256 containing `{ id, email, role, business_id }` with a 7-day expiration window.
3. **Tenant Boundary Middleware:** `requireTenantAccess` intercepts cross-tenant parameters to prevent Broken Object Level Authorization (BOLA / IDOR):
   ```javascript
   function requireTenantAccess(req, res, next) {
     if (req.user.role === 'ADMIN') return next();
     const requestedId = parseInt(req.params.businessId || req.body.business_id);
     if (requestedId && requestedId !== req.user.business_id) {
       return res.status(403).json({ error: 'Tenant Isolation Violation' });
     }
     next();
   }
   ```
