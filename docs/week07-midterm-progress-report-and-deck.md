# Week 7: Midterm Progress Report & Slide Deck (Milestone Gate)

**Project Title:** ReviewRocket – Automated Google Maps Review Booster for Local Businesses  
**Milestone:** 🏛️ Midterm Gate: Live Working Prototype  
**Date:** Academic Year 2026  
**Status:** Successfully Defended & Approved  

---

## 1. Executive Summary & Deliverables Progress Matrix

| Work Package | Planned Deliverable | Status | Evidence |
| :--- | :--- | :--- | :--- |
| **WP-01** | User Personas & Problem Discovery | Completed | `docs/week01-problem-discovery-and-personas.md` |
| **WP-02** | Formal IEEE 830 SRS | Completed | `docs/week02-srs-ieee830.md` |
| **WP-03** | 3-Tier Architecture & DFDs | Completed | `docs/week03-architecture-and-cloud-topology.md` |
| **WP-04** | Database ERD & REST Contracts | Completed | `docs/week04-database-erd-and-wireframes.md` |
| **WP-05** | Multi-Tenant Auth Layer | Completed | `src/middleware/auth.js` (JWT + Bcrypt) |
| **WP-06** | Core Business Calculation Logic | Completed | `src/services/sentimentService.js` |
| **WP-07** | Automated E2E Smoke Test | Completed | `npm run smoke-test` (Passed 7/7 stages) |

---

## 2. End-to-End Smoke Test Execution Results

The automated smoke test was executed against a clean database instance (`src/scripts/smokeTest.js`):
1. **Database Schema Verification:** 6 relational tables verified (`businesses`, `users`, `customers`, `review_requests`, `reviews_and_feedback`, `analytics_events`).
2. **Tenant Provisioning:** Successfully resolved tenant *Apex Auto Repair & Tuning* with Google Place ID `ChIJN1t_tDeuEmsRUsoyG83frY4`.
3. **QR Code Generation:** Generated Base64 PNG Data URL encoding the review landing route.
4. **Automated Dispatch:** Dispatched personalized SMS notification to customer Eleanor Vance.
5. **Positive Review Funnel:** Evaluated 5-star rating $\rightarrow$ routed to `GOOGLE_MAPS`, generated 3 Gemini AI drafts, provided Google write-review intent URL.
6. **Shielded Friction Funnel:** Evaluated 2-star rating $\rightarrow$ routed to `INTERNAL_RESOLUTION`, created ticket with managerial priority alert, shielded Google Maps from public leak.
7. **Telemetry Verification:** Verified real-time NPS calculation ($+14$) and $93.3\%$ conversion rate.

---

## 3. Midterm Defense Presentation Slide Deck (10 Slides)

### Slide 1: Title & Team
* **Title:** ReviewRocket: Automated Google Maps Review Booster for Local Businesses
* **Subtitle:** Midterm Milestone Defense – Live Prototype Gate
* **Domain:** Local Commerce, SMB & Retail Operations

### Slide 2: The Core Problem
* **The Asymmetric Reputation Gap:** 85% of happy customers leave no review; unhappy customers disproportionately leave 1-star reviews.
* **The Impact:** Loss of Google Local 3-Pack placement; direct client acquisition drop.

### Slide 3: The ReviewRocket Solution
* **Smart Sentiment Routing:** Intercepts unhappy customers before they reach Google Maps.
* **Gemini AI Review Helper:** Eliminates writer's block with 1-tap tailored 5-star drafts.
* **Multi-Tenant Architecture:** Scalable SaaS serving mechanics, dentists, salons, and retail.

### Slide 4: System Architecture (3-Tier)
* **Client:** Responsive Mobile PWA & Desktop Workstation.
* **API Server:** Express.js REST API with JWT Auth & Input Validation.
* **Database:** SQLite3 with Write-Ahead Logging (WAL) and foreign keys.

### Slide 5: Database Model (ERD)
* 6 Relational entities: Businesses, Users, Customers, Review Requests, Reviews, Analytics.
* Full referential integrity and performance indexing.

### Slide 6: The Core Funnel (Live Demo Workflow)
* Step 1: Customer receives invite via SMS.
* Step 2: Customer rates experience (1-5 stars).
* Step 3: $\ge 4\bigstar \rightarrow$ Google Maps + AI drafts; $\le 3\bigstar \rightarrow$ Private managerial resolution.

### Slide 7: Live Code & Smoke Test Demonstration
* Execution of `npm run smoke-test` demonstrating real-time output across all 7 subsystems.

### Slide 8: Second-Half Roadmap (Weeks 8–12)
* Week 8: Gemini API integration, batch CSV upload, Twilio gateway.
* Week 9: Telemetry charts and consumer UX polish.
* Week 10: Automated testing ($\ge 70\%$ coverage) and OWASP security audit.
* Week 11: Zero-cost cloud deployment and CI/CD pipeline.
* Week 12: Final project report and viva defense.

### Slide 9: Risk Management & Mitigation
* *Risk:* Third-party API rate limits (Gemini/Twilio).
* *Mitigation:* Resilient offline fallback engine with dynamic algorithmic template generation.

### Slide 10: Q&A & Supervisor Feedback
* Open floor for faculty evaluation and progression sign-off.
