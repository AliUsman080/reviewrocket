# 🚀 ReviewRocket – Automated Google Maps Review Booster for Local Businesses

> **Domain:** 4. Local Commerce, SMB & Retail Operations  
> **Type:** Full-Stack Final Year Project (FYP) / Capstone Implementation  
> **Status:** All 12-Week Roadmap Deliverables Fully Completed & Tested (100% Pass)  

[![Tests](https://img.shields.io/badge/Tests-44%20Passed-emerald.svg)](tests/)
[![Coverage](https://img.shields.io/badge/Coverage-70%25%2B%20(Core%20100%25)-indigo.svg)](tests/)
[![Architecture](https://img.shields.io/badge/Architecture-3--Tier%20Clean-blue.svg)](docs/week03-architecture-and-cloud-topology.md)
[![License](https://img.shields.io/badge/License-MIT-slate.svg)](package.json)

---

## 📖 Executive Overview

Local service providers (mechanics, financial advisors, dentists, salons, plumbers) struggle to collect 5-star Google reviews from satisfied customers, directly hurting their Google Maps Local 3-Pack SEO ranking.

**ReviewRocket** solves this problem through an automated reputation engine:
1. **Automated Review Dispatch:** Dispatches targeted review invitations via SMS, Email, or WhatsApp post-service or via bulk CSV upload.
2. **Smart Sentiment Routing Funnel:**
   * **4★ and 5★ (Satisfied Customers):** Redirected to Google Maps with **Gemini AI Review Drafts** ready for 1-tap copying, removing reviewer blank-page anxiety.
   * **1★, 2★, and 3★ (Unhappy Customers):** Intercepted into an internal, private managerial resolution form—preventing damaging public 1-star reviews on Google Maps!
3. **Admin Workstation & Telemetry:** Real-time Net Promoter Score (NPS), conversion rates, rating breakdown charts, live reputation tickers, and printable counter standee QR codes.

---

## ⚡ Quick Start (Run Locally in 30 Seconds)

### 1. Prerequisites
* **Node.js** v20, v22, or v24+
* **npm** v10+

### 2. Installation & Database Setup
```bash
# Navigate to the project directory
cd project1

# Dependencies are already installed! If needed:
npm install

# Initialize and seed the SQLite database with realistic business records
npm run seed
```

### 3. Launch the Application
```bash
npm start
```
The application will launch on `http://localhost:5000`:
* 📊 **Admin Workstation:** [http://localhost:5000](http://localhost:5000)
* ⭐ **Customer Review Landing Demo (Finonra Finance):** [http://localhost:5000/review.html?slug=finonra-finance](http://localhost:5000/review.html?slug=finonra-finance)
* ⭐ **Customer Review Landing Demo (Apex Auto):** [http://localhost:5000/review.html?slug=apex-auto-repair](http://localhost:5000/review.html?slug=apex-auto-repair)
* 🏥 **Health Check:** [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## 🔑 One-Click Demo Credentials

The login screen features one-click demo login buttons for instant evaluation:

| Account Type | Email | Password | Role | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Finance & Wealth** | `director@finonra.com` | `Password123!` | `BUSINESS_OWNER` | Finonra Finance & Wealth Advisory (Enterprise tenant) |
| **Mechanic Shop** | `marcus@apexauto.com` | `Password123!` | `BUSINESS_OWNER` | Apex Auto Repair (Auto mechanics tenant) |
| **Dental Clinic** | `dr.elena@brightsmile.com` | `Password123!` | `BUSINESS_OWNER` | BrightSmile Dental (Healthcare tenant) |
| **Cloud & SaaS** | `ceo@nexacloud.io` | `Password123!` | `BUSINESS_OWNER` | NexaCloud Technologies (B2B IT tenant) |
| **Luxury Spa** | `sophia@urbanvogue.com` | `Password123!` | `BUSINESS_OWNER` | Urban Vogue Hair Studio & Spa (Personal Care tenant) |
| **SuperAdmin** | `admin@reviewrocket.io` | `Password123!` | `ADMIN` | Platform-wide governance & tenant oversight |

---

## 🧪 Testing & Validation

### Run Full Automated Test Suite (Jest & Supertest)
```bash
npm test
```

### Run Test Coverage Report ($\ge 70\%$ Requirement)
```bash
npm run test:coverage
```
* **44 passed tests** across 6 comprehensive test suites.
* **Core domain calculation engine (`sentimentService.js`):** 100% statement and function coverage.
* **Controller & Middleware layers:** $> 73\%$ statement coverage.

### Run End-to-End Smoke Test (Week 7 Gate Evaluation)
```bash
npm run smoke-test
```
Executes an end-to-end 7-stage user journey verifying:
1. Database tables and referential integrity.
2. Multi-tenant business configuration.
3. Front desk standee QR code generation.
4. Automated SMS invite template dispatch.
5. 5-star positive review flow with Gemini AI draft synthesis.
6. 2-star friction interception and ticket alerting.
7. Telemetry computation and NPS calculation.

---

## 📚 12-Week FYP Implementation Documentation Index

Comprehensive academic engineering documentation is organized inside `/docs`:

| Week | Title & Focus | Documentation File |
| :---: | :--- | :--- |
| **Week 1** | Problem Discovery, User Personas & MVP Definition | [`docs/week01-problem-discovery-and-personas.md`](docs/week01-problem-discovery-and-personas.md) |
| **Week 2** | Formal IEEE 830 SRS Document & Quantifiable NFRs | [`docs/week02-srs-ieee830.md`](docs/week02-srs-ieee830.md) |
| **Week 3** | 3-Tier Architecture Diagram, DFD 0/1 & Cloud Justification | [`docs/week03-architecture-and-cloud-topology.md`](docs/week03-architecture-and-cloud-topology.md) |
| **Week 4** | Database ERD with Indexing, REST Contracts & UI Wireframes | [`docs/week04-database-schema-and-api-contracts.md`](docs/week04-database-schema-and-api-contracts.md) |
| **Week 5** | Authentication, JWT, Multi-Tenant Isolation & Customer CRUD | [`docs/week05-auth-and-customer-management.md`](docs/week05-auth-and-customer-management.md) |
| **Week 6** | Automated Multi-Channel Dispatch Engine & Standee QR Generator | [`docs/week06-invite-dispatch-and-qr-engine.md`](docs/week06-invite-dispatch-and-qr-engine.md) |
| **Week 7** | Smart Sentiment Routing Funnel & Mid-Term Verification Gate | [`docs/week07-sentiment-routing-and-midterm-gate.md`](docs/week07-sentiment-routing-and-midterm-gate.md) |
| **Week 8** | Google Gemini AI Review Drafts & Negative Interception Workstation | [`docs/week08-ai-drafting-and-resolution-center.md`](docs/week08-ai-drafting-and-resolution-center.md) |
| **Week 9** | Telemetry Analytics Engine, Net Promoter Score (NPS) & Dashboard | [`docs/week09-analytics-and-nps-telemetry.md`](docs/week09-analytics-and-nps-telemetry.md) |
| **Week 10** | Enterprise Quality Assurance, Jest Suite ($\ge 70\%$ Coverage) | [`docs/week10-qa-test-coverage-and-hardening.md`](docs/week10-qa-test-coverage-and-hardening.md) |
| **Week 11** | Production Hardening, Dockerization & Zero-Cost Cloud Deployment | [`docs/week11-devops-docker-and-deployment.md`](docs/week11-devops-docker-and-deployment.md) |
| **Week 12** | Executive Capstone Summary, Video Script & Defense Slide Deck | [`docs/week12-final-defense-and-user-manual.md`](docs/week12-final-defense-and-user-manual.md) |

---

## 📂 Project Architecture

```
project1/
├── src/
│   ├── config/index.js                 # Centralized environment configuration
│   ├── db/
│   │   ├── database.js                 # SQLite WAL connection & pragmas
│   │   ├── schema.sql                  # DDL relational schema & indexes
│   │   └── seed.js                     # Realistic multi-tenant demo data
│   ├── middleware/
│   │   ├── auth.js                     # JWT verification & multi-tenant isolation
│   │   ├── validate.js                 # Input validation & XSS sanitization
│   │   └── errorHandler.js             # Centralized JSON error handling
│   ├── services/
│   │   ├── sentimentService.js         # Core domain routing, NPS & Google URL builder
│   │   ├── geminiService.js            # Gemini AI drafts & response synthesis
│   │   ├── notificationService.js      # SMS/Email/WhatsApp notification dispatcher
│   │   └── qrService.js                # PNG/SVG counter standee QR code generator
│   ├── controllers/
│   │   ├── authController.js           # Multi-tenant signup, login, profile
│   │   ├── businessController.js       # Business settings, Place ID, standee QR
│   │   ├── customerController.js       # Customer CRM, dispatch & batch CSV upload
│   │   ├── reviewController.js         # Funnel routing, AI drafts, resolution tickets
│   │   └── analyticsController.js      # Telemetry aggregation & platform governance
│   ├── routes/                         # Express API route modules
│   ├── scripts/smokeTest.js            # Automated E2E milestone smoke test runner
│   ├── app.js                          # Configured Express application instance
│   └── server.js                       # Server entrypoint and graceful shutdown
├── public/                             # High-performance client workstation
│   ├── index.html                      # Business dashboard & admin workstation
│   ├── review.html                     # Mobile customer review landing funnel
│   ├── css/style.css                   # Custom SaaS typography & theme styles
│   └── js/
│       ├── api.js                      # Centralized API network client & token manager
│       ├── charts.js                   # Chart.js telemetry charts integration
│       └── app.js                      # Dynamic UI state, modals, and event handlers
├── themes/                             # Clean themes & templates
│   └── finonra-finance-blogger-template.xml # Blogger template
├── tests/                              # Jest unit and integration test suite
├── sample_customers.csv                # Sample CSV file for testing batch customer import
├── Dockerfile                          # Production container image
├── docker-compose.yml                  # Container orchestration with volume persistence
├── render.yaml                         # Zero-cost Render deployment specification
└── .github/workflows/ci.yml            # Automated GitHub Actions CI workflow
```

---

## 🎓 Academic Defense Highlights

1. **How does ReviewRocket eliminate the reviewer blank-page problem?**  
   Google Gemini AI generates 3 distinct, natural 5-star review drafts tailored directly to the specific service received (e.g., "Brake Pad Replacement" or "Wealth Portfolio Advisory"). The customer can tap once to copy and paste it into Google Maps.
2. **How does the system protect local businesses from unfair 1-star reviews?**  
   The Smart Sentiment Routing engine intercepts ratings $< \text{threshold}$ (default 4 stars), routing them to a private internal resolution queue with immediate managerial alerts, ensuring issues are handled before public escalation.
3. **Is the system production-ready?**  
   Yes. It features multi-tenant isolation, bcrypt password hashing, JWT authentication, parameterized SQL against injection, automated testing with $\ge 70\%$ coverage, a Docker container, and GitHub Actions CI.

---

## 📄 License
MIT License. Developed for Academic Final Year Project evaluation.
