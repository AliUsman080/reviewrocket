# Week 3: High-Level Architecture & Cloud Topology

**Project Title:** ReviewRocket – Automated Google Maps Review Booster for Local Businesses  
**Date:** Academic Year 2026  
**Status:** Approved & Implemented  

---

## 1. Three-Tier System Architecture Diagram

```mermaid
flowchart TD
    subgraph Tier1["Tier 1: Client Layer (Web & Mobile Presentation)"]
        A1["Business Admin Workstation (Desktop/Tablet)"]
        A2["Customer Review Mobile Funnel (PWA / Responsive Web)"]
        A3["Counter Stand QR Code Scanner (Mobile Browser)"]
    end

    subgraph Tier2["Tier 2: Application API Server (Node.js & Express)"]
        B1["Reverse Proxy / HTTP Router (Express.js)"]
        B2["Auth & RBAC Middleware (JWT, Bcrypt)"]
        B3["Core Domain Logic (Smart Sentiment Routing Engine)"]
        B4["External Gateway Integrators (Gemini AI & Twilio)"]
        B5["Telemetry & Analytics Calculator (NPS Engine)"]
    end

    subgraph Tier3["Tier 3: Persistence & External Cloud Services"]
        C1[("SQLite3 Database / WAL Mode")]
        C2["Google Generative AI (Gemini 1.5 Flash API)"]
        C3["Twilio SMS / WhatsApp REST Gateway"]
        C4["Google Maps Places Review Intent Engine"]
    end

    A1 -->|REST API + Bearer JWT| B1
    A2 -->|Public REST /review/submit| B1
    A3 -->|Public QR Route /review?slug=| B1

    B1 --> B2
    B2 --> B3
    B3 --> B4
    B3 --> B5

    B3 <-->|ACID Transactions| C1
    B4 -.->|HTTPS Fallback / Resilient| C2
    B4 -.->|HTTPS REST Dispatch| C3
    B3 -->|Direct URL Redirection| C4
```

---

## 2. Data Flow Diagrams (DFD)

### 2.1 DFD Level 0 (Context Diagram)

```mermaid
flowchart LR
    Customer["End Customer"]
    Merchant["Business Owner / Staff"]
    System(("ReviewRocket System"))
    GoogleMaps["Google Maps Local"]

    Merchant -->|Customer Appointment Data| System
    System -->|SMS / Email Review Invite| Customer
    Customer -->|Star Rating & Feedback| System
    System -->|5-Star Redirect & Draft| GoogleMaps
    System -->|Telemetry & Complaint Alerts| Merchant
```

### 2.2 DFD Level 1 (Decomposition Diagram)

```mermaid
flowchart TD
    Merchant["Business Owner"] -->|1. Register / Login| P1["1.0 Auth & Tenant Management"]
    P1 -->|Store User & Biz| D1[("Users & Businesses")]

    Merchant -->|2. Add Customer / CSV| P2["2.0 Customer Lifecycle & Dispatch"]
    P2 -->|Save Customer & Token| D2[("Customers & Requests")]
    P2 -->|3. Dispatch Notification| ExternalSMS["SMS / Email Gateway"]
    ExternalSMS -->|Receive Link| Customer["Customer"]

    Customer -->|4. Submit Rating & Text| P3["3.0 Sentiment Routing Engine"]
    P3 -->|Evaluate Threshold| P4{"Rating >= Threshold?"}
    
    P4 -->|Yes (4-5 Stars)| P5["4.0 Google Review Booster + Gemini AI"]
    P5 -->|Generate Drafts| GeminiAPI["Gemini AI Service"]
    P5 -->|Redirect| GoogleMaps["Google Maps Review Dialog"]

    P4 -->|No (1-3 Stars)| P6["5.0 Internal Resolution Shield"]
    P6 -->|Save Complaint Ticket| D3[("Reviews & Feedback")]
    P6 -->|Alert Manager| Merchant

    D2 & D3 --> P7["6.0 Telemetry & NPS Analytics Engine"]
    P7 -->|Display Metrics & Charts| Merchant
```

---

## 3. System Boundary & Infrastructure Stack Justification

| Layer | Component | Choice | Academic & Production Justification |
| :--- | :--- | :--- | :--- |
| **Presentation** | Frontend Framework | HTML5, Tailwind CSS, Vanilla JS, Chart.js, Lucide Icons | Zero compilation overhead; immediate load times ($< 100\text{ms}$); zero build drift across browser versions. |
| **API Runtime** | Server Engine | Node.js (v20/v24), Express.js | Event-driven non-blocking I/O ideal for concurrent notification dispatches and lightweight microservice architecture. |
| **Persistence** | Database | SQLite 3 via `better-sqlite3` | Zero-configuration single-file storage with ACID transactions, Write-Ahead Logging (WAL), and microsecond query latencies. Easily containerized. |
| **AI Layer** | Review Assistance | Google Gemini 1.5 Flash + Resilient Algorithmic Fallback | High reasoning capability at near-zero latency with 100% offline fallback ensuring resilient evaluations during live defenses. |
| **Container** | Virtualization | Docker, Docker Compose | Guarantees environmental parity across Windows development machines, Linux CI runners, and cloud instances. |
