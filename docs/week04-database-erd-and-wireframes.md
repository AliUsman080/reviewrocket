# Week 4: Database Modeling, REST API Contracts & UI Wireframes

**Project Title:** ReviewRocket – Automated Google Maps Review Booster for Local Businesses  
**Date:** Academic Year 2026  
**Status:** Approved & Implemented  

---

## 1. Database Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    BUSINESSES ||--o{ USERS : "employs / owns"
    BUSINESSES ||--o{ CUSTOMERS : "serves"
    BUSINESSES ||--o{ REVIEW_REQUESTS : "dispatches"
    BUSINESSES ||--o{ REVIEWS_AND_FEEDBACK : "receives"
    BUSINESSES ||--o{ ANALYTICS_EVENTS : "tracks"
    CUSTOMERS ||--o{ REVIEW_REQUESTS : "targeted_by"
    CUSTOMERS ||--o{ REVIEWS_AND_FEEDBACK : "submits"

    BUSINESSES {
        int id PK
        string name
        string slug UK
        string category
        string phone
        string address
        string google_place_id
        string google_review_url
        int sentiment_threshold
        string custom_sms_template
        datetime created_at
    }

    USERS {
        int id PK
        string email UK
        string password_hash
        string name
        string role
        int business_id FK
        datetime created_at
    }

    CUSTOMERS {
        int id PK
        int business_id FK
        string name
        string phone
        string email
        string service_rendered
        real amount_spent
        string status
        string invite_token UK
        datetime created_at
    }

    REVIEW_REQUESTS {
        int id PK
        int business_id FK
        int customer_id FK
        string token UK
        string channel
        string status
        datetime sent_at
        datetime completed_at
    }

    REVIEWS_AND_FEEDBACK {
        int id PK
        int business_id FK
        int customer_id FK
        int rating
        string routed_to
        string customer_feedback_text
        string sentiment_label
        string tags
        string resolution_status
        string internal_notes
        datetime created_at
    }

    ANALYTICS_EVENTS {
        int id PK
        int business_id FK
        string event_type
        string metadata
        datetime created_at
    }
```

### 1.1 Indexing Strategy
* `idx_users_email` ON `users(email)`: $O(1)$ fast lookup for authentication.
* `idx_businesses_slug` ON `businesses(slug)`: Instant URL resolution for QR counter stands.
* `idx_customers_invite_token` ON `customers(invite_token)`: Microsecond customer token validation.
* `idx_reviews_business_id` ON `reviews_and_feedback(business_id)`: Rapid telemetry calculations and filtering.

---

## 2. REST API Endpoint Contracts

| HTTP Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Register new business tenant & owner user |
| `POST` | `/api/auth/login` | Public | Authenticate user & return JWT token |
| `GET` | `/api/auth/me` | Authenticated | Retrieve current user profile and tenant details |
| `GET` | `/api/business/profile` | Authenticated | Fetch business settings, Place ID, and threshold |
| `PUT` | `/api/business/profile` | Owner / Admin | Update business settings and notification templates |
| `GET` | `/api/business/qr-code` | Authenticated | Generate scan-to-rate PNG Data URL QR code |
| `GET` | `/api/customers` | Authenticated | List customers with search, status filters & pagination |
| `POST` | `/api/customers` | Authenticated | Create single customer & dispatch review invite |
| `POST` | `/api/customers/batch-upload` | Authenticated | Multipart CSV upload parsing & bulk dispatch |
| `POST` | `/api/customers/:id/resend` | Authenticated | Re-dispatch invite notification to customer |
| `DELETE` | `/api/customers/:id` | Authenticated | Remove customer record from database |
| `GET` | `/api/reviews/landing` | Public | Fetch business and customer context for review page |
| `POST` | `/api/reviews/submit` | Public | Process star rating, evaluate sentiment, return AI drafts or internal resolution |
| `GET` | `/api/reviews/merchant` | Authenticated | Fetch reviews & complaints with sentiment filters |
| `PATCH` | `/api/reviews/merchant/:id/status`| Authenticated | Update internal complaint status (`OPEN`, `RESOLVED`) |
| `POST` | `/api/reviews/merchant/:id/ai-reply`| Authenticated | Request Gemini AI response draft for review |
| `GET` | `/api/analytics/dashboard` | Authenticated | Aggregate conversion funnel, NPS, and rating metrics |
| `GET` | `/api/analytics/platform` | SuperAdmin | Platform-wide cross-tenant governance metrics |

---

## 3. UI Wireframe Specifications (5 Primary Screens)

### Screen 1: Business Telemetry Dashboard
* **Header:** Active business tenant selector, user avatar, logout.
* **Top Grid (KPI Cards):** Invites Sent, Google Reviews Boosted, Shielded Friction, NPS Score.
* **Charts Row:** Rating distribution horizontal bar chart, routing ratio donut chart, local SEO boost indicator.
* **Stream Table:** Live activity feed streaming real-time invite clicks and submissions.

### Screen 2: Customer CRM & Dispatch
* **Top Actions:** "Batch CSV Import" button, "Add & Invite Customer" button.
* **Filter Toolbar:** Live keyword search input, status dropdown filter (`Sent`, `Opened`, `Completed`).
* **Table Columns:** Customer Name, Contact, Service Rendered, Status Badge, Direct Review Link, Action Icons (Resend, Delete).

### Screen 3: Reviews & Shield Resolution Center
* **Filter:** Toggle between "Google Boosted" (Green badge) and "Shielded Intercepts" (Red badge).
* **Complaint Cards:** Displays customer name, star rating, detected issue tags (`#pricing`, `#speed`), verbatim complaint text, ticket resolution status selector (`OPEN`, `IN_PROGRESS`, `RESOLVED`), and "Gemini AI Draft Reply" button.

### Screen 4: QR Standee & Business Configuration
* **Left Column:** Form editing Business Name, Phone, Google Maps Place ID, Sentiment Threshold slider (1-5), and SMS message template with dynamic tag chips.
* **Right Column:** Visual counter standee preview displaying generated QR code, business logo, star graphics, and a 1-click "Print Counter Standee Card" button.

### Screen 5: Mobile Customer Review Funnel (`review.html`)
* **Step 1 (Star Rating):** Tactile 5-star rating widget with hover states and emotional descriptions.
* **Step 2-A (4-5 Stars):** Confetti animation, 3 Gemini AI review drafts with 1-click copy buttons, and glowing "Post Review on Google Maps" button.
* **Step 2-B (1-3 Stars):** Empathetic message, private managerial feedback textarea, and direct resolution submission button.
