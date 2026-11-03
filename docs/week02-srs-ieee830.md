# Week 2: Software Requirements Specification (IEEE 830 Standard)

**Project Title:** ReviewRocket – Automated Google Maps Review Booster for Local Businesses  
**Standard:** IEEE Std 830-1998 Recommended Practice for Software Requirements Specifications  
**Version:** 1.0.0  

---

## 1. Introduction

### 1.1 Purpose
This document specifies the software requirements for **ReviewRocket**, a multi-tenant cloud and edge-capable reputation management platform designed to automate 5-star Google Maps review acquisition for local SMB service providers while deflecting negative reviews into private managerial resolution workflows.

### 1.2 Scope
ReviewRocket encompasses:
* A multi-tenant authentication and role-based access control (RBAC) engine.
* Customer lifecycle tracking and automated notification dispatch (SMS/Email/WhatsApp).
* An intelligent client-facing review funnel featuring dynamic sentiment routing and Gemini AI draft generation.
* An internal complaint interception and ticketing subsystem.
* An executive telemetry workstation featuring Net Promoter Score (NPS) computation and SEO boost estimation.

### 1.3 Definitions, Acronyms, and Abbreviations
* **SMB:** Small and Medium Business.
* **NPS:** Net Promoter Score ($\% \text{Promoters} - \% \text{Detractors}$).
* **RBAC:** Role-Based Access Control.
* **JWT:** JSON Web Token.
* **DFD:** Data Flow Diagram.
* **OWASP:** Open Web Application Security Project.

---

## 2. Overall Description

### 2.1 Product Perspective
ReviewRocket operates as a self-contained 3-tier SaaS application interfacing with external messaging gateways (Twilio), Google Generative AI (Gemini 1.5 Flash), and Google Maps Local Review endpoints.

### 2.2 User Classes and Characteristics
1. **Super Administrator (ADMIN):** Full platform governance, tenant provisioning, and global telemetry oversight.
2. **Business Owner (BUSINESS_OWNER):** Configures Google Place IDs, routing thresholds, notification templates, views analytics, and resolves customer friction tickets.
3. **Staff Member (STAFF):** Adds customer appointments, initiates review invites, and uploads batch CSV files.
4. **End Consumer (CUSTOMER):** Receives review invite link, rates experience on a 1-5 scale, copies AI review drafts, or submits private managerial feedback.

---

## 3. Specific Requirements

### 3.1 Functional Requirements (FR)

| Req ID | Module | Description | Priority |
| :--- | :--- | :--- | :--- |
| **FR-01** | Auth | System shall authenticate users via email and bcrypt-hashed passwords, issuing HMAC-SHA256 JWT tokens with 7-day expiration. | High |
| **FR-02** | Multi-Tenancy | System shall enforce multi-tenant isolation such that business owners can only view and modify data associated with their `business_id`. | High |
| **FR-03** | Customer CRM | System shall enable manual customer creation and batch CSV parsing, generating cryptographically secure UUID tokens for review links. | High |
| **FR-04** | Dispatcher | System shall dispatch review requests via SMS, Email, or WhatsApp using template substitution (`{{customer_name}}`, `{{service}}`). | High |
| **FR-05** | Sentiment Routing | System shall evaluate customer ratings: ratings $\ge \text{threshold}$ are routed to Google Maps; ratings $< \text{threshold}$ are intercepted internally. | Critical |
| **FR-06** | Gemini AI | System shall generate 3 personalized review drafts for happy customers and AI de-escalation responses for merchants. | Medium |
| **FR-07** | QR Standee | System shall generate printable PNG and SVG QR codes encoding the business's public review landing URL. | Medium |
| **FR-08** | Analytics | System shall compute real-time funnel conversion metrics, NPS scores, and 5-star distribution curves. | High |

---

### 3.2 Formal Use Case Specifications

#### Use Case UC-01: Smart Sentiment Review Routing
* **Primary Actor:** End Consumer
* **Preconditions:** Customer receives a review invite link containing a valid token (`/review.html?token=<uuid>`).
* **Main Success Scenario (Positive 5-Star Path):**
  1. Customer opens review link; system validates token and displays business details and greeting.
  2. Customer selects a 5-star rating.
  3. System evaluates $5 \ge 4$ (threshold) and identifies positive sentiment.
  4. System logs `GOOGLE_REDIRECT` telemetry event and updates review record.
  5. System presents celebration animation and 3 Gemini AI-generated review drafts tailored to the service.
  6. Customer taps to copy preferred draft.
  7. Customer clicks "Post Review on Google Maps"; system redirects to official Google review intent URL.
* **Alternative Path (Negative 1-3 Star Interception):**
  1. Customer selects a 2-star rating.
  2. System evaluates $2 < 4$ and intercepts to internal resolution mode.
  3. System displays empathetic private resolution form.
  4. Customer enters details of service friction and submits.
  5. System records entry in `reviews_and_feedback` with `routed_to = 'INTERNAL_RESOLUTION'` and `resolution_status = 'OPEN'`.
  6. System issues managerial alert and prevents public Google Maps redirection.

---

### 3.3 Quantifiable Non-Functional Requirements (NFR)

1. **Performance & Latency:**
   * 95th percentile (P95) API response time for review landing queries and sentiment routing shall be $< 150\text{ ms}$ under local execution.
   * Telemetry analytics dashboard data aggregation shall execute in $< 250\text{ ms}$.
2. **Security & Data Protection:**
   * Passwords must be hashed using `bcrypt` with a minimum work factor of 10 rounds.
   * All API routes must sanitize input against Cross-Site Scripting (XSS) and SQL Injection attacks (OWASP A03:2021).
   * All authentication tokens must use cryptographically signed JWTs.
3. **Availability & Reliability:**
   * 99.9% uptime target with automated health check probe at `/api/health`.
   * Resilient offline fallback mode for third-party APIs (Gemini AI and Twilio) ensuring 100% demo uptime.
4. **Usability & Responsiveness:**
   * Review landing interface must achieve 100% responsive fluid scaling across mobile viewports (320px to 768px) and desktop displays.
