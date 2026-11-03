# Week 8: Secondary Modules, External APIs & Background Processing

**Project Title:** ReviewRocket – Automated Google Maps Review Booster for Local Businesses  
**Date:** Academic Year 2026  
**Status:** Approved & Implemented  

---

## 1. External Third-Party API Integrations

### 1.1 Google Gemini AI Service (`geminiService.js`)
* **Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent`
* **Features:**
  1. **Personalized Customer Review Drafts:** Generates 3 distinct drafts (short & punchy, detailed & praise-focused, outcome-focused) incorporating business name, customer name, and exact service rendered.
  2. **Merchant De-escalation Response Assistant:** Generates professional, empathetic response recommendations for business owners handling complaints or expressing gratitude.
* **Resilient Dual-Mode Engine:** If `GEMINI_API_KEY` is not configured or network latency exceeds timeout, the system falls back to an algorithmic template engine with slot substitution, ensuring 100% demo uptime and offline testability.

### 1.2 Messaging Gateway Integration (`notificationService.js`)
* **Twilio REST API:** Sends SMS and WhatsApp messages directly to mobile numbers using Basic Auth with Account SID and Auth Token.
* **Simulated Dispatch Queue:** Operates during local testing and development, capturing payload structures, timestamps, and target URLs in application logs without incurring SMS carrier charges.

### 1.3 Google Maps Places Intent Builder (`sentimentService.js`)
* Dynamically constructs direct Google Maps review submission dialog URLs:
  $$\text{URL} = \text{https://search.google.com/local/writereview?placeid=} + \text{encodeURIComponent(placeId)}$$

---

## 2. Batch Operations & CSV Ingestion Engine

To support busy front-desk staff at high-volume garages and clinics, ReviewRocket includes a multi-row CSV import engine (`src/controllers/customerController.js`):
* Handles `multipart/form-data` uploads via `multer`.
* Parses columns: `Name, Phone, Email, Service, Amount, Channel` using `csv-parser`.
* Executes an atomic database transaction inserting customers, creating review requests, and dispatching invites.
* A pre-configured sample dataset (`sample_customers.csv`) is provided for testing.

---

## 3. Real-Time Search & Multi-Field Filtering

The Customer CRM and Review Resolution center include multi-criteria query engines:
* **Customer Filtering:** Real-time search by substring matching across `name`, `phone`, `email`, and `service_rendered`, combined with status flags (`SENT`, `OPENED`, `COMPLETED`).
* **Review Filtering:** Filter by sentiment label (`POSITIVE` vs `NEGATIVE`), routing destination (`GOOGLE_MAPS` vs `INTERNAL_RESOLUTION`), and resolution ticket status (`OPEN`, `IN_PROGRESS`, `RESOLVED`).
