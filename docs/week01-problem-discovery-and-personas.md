# Week 1: Problem Discovery, User Personas & MVP Definition

**Project Title:** ReviewRocket – Automated Google Maps Review Booster for Local Businesses  
**Domain:** 4. Local Commerce, SMB & Retail Operations  
**Date:** Academic Year 2026  
**Status:** Approved & Implemented  

---

## 1. Problem Statement
Local service providers—including independent automotive repair garages, specialized dental clinics, and wellness salons—rely heavily on Google Maps "Local 3-Pack" search visibility to acquire new high-ticket clients. However, over 85% of satisfied customers fail to leave a 5-star review due to procedural friction (e.g., forgetting, navigating search interfaces, or writer's block), while dissatisfied customers disproportionately post damaging 1-star public complaints. This creates an asymmetric reputation deficit where top-tier local operators are outranked by inferior competitors, suffering direct revenue erosion.

---

## 2. Target User Interviews & Operational Friction Analysis

Field interviews were conducted across 12 local business managers and 30 retail consumers in Austin, TX. The findings identified three structural bottlenecks:

1. **The Forgetting Curve:** If a review request is not delivered within 1 to 3 hours of appointment completion, conversion rates drop from 28% to below 3%.
2. **The Reviewer Blank Page Anxiety:** Customers who intend to leave 5 stars abandon the process when prompted for written text because they do not know what to write.
3. **The Public Outcry Bias:** Customers who experience mild operational friction (e.g., a 20-minute scheduling delay) have no dedicated private escalation channel at checkout, leading them to vent on public Google Reviews.

---

## 3. Detailed User Personas

### Persona 1: Marcus Vance (Local Business Owner & Mechanic Lead)
* **Age:** 44
* **Role:** Owner-Operator, *Apex Auto Repair & Tuning* (8 bay garage, 6 technicians)
* **Demographics:** Suburban Austin, TX; Tech comfort: Moderate (uses iPad shop management software)
* **Goals:**
  * Achieve a 4.8+ rating on Google Maps with over 200 reviews to dominate local search for "Brake repair near me".
  * Prevent isolated service delays from turning into permanent 1-star Google scars.
  * Automate customer review collection without adding receptionist workload.
* **Frustrations & Pain Points:**
  * Receptionist forgets to ask customers for reviews at checkout.
  * Paper counter flyers with QR codes generate less than a 1% scan rate.
  * One angry customer upset over a parts backorder lowered his rating from 4.7 to 4.4 overnight.

---

### Persona 2: Dr. Elena Rostova (Lead Dentist & Practice Director)
* **Age:** 38
* **Role:** Owner, *BrightSmile Dental Practice* (3 operatories, 80 patients/week)
* **Demographics:** Urban medical district; Tech comfort: High (uses cloud practice management)
* **Goals:**
  * Boost elective cosmetic procedure bookings (veneers, whitening) via social proof.
  * Maintain HIPAA compliance and professional brand dignity.
  * Quickly intercept patient discomfort or billing misunderstandings before patients vent online.
* **Frustrations & Pain Points:**
  * Patients are numb or eager to leave post-procedure; asking them verbally feels awkward.
  * Patients say "I will leave a 5-star review at home" but forget immediately.
  * Generic automated email blasts get lost in spam folders.

---

## 4. Five Core MVP Features

1. **Automated Multi-Channel Review Dispatch:** Dispatches targeted SMS, Email, or WhatsApp review invite links instantly upon completed service or via bulk CSV upload.
2. **Smart Sentiment Routing Funnel:** An intelligent funnel routing engine where ratings $\ge 4$ stars are steered to Google Maps, while ratings $\le 3$ stars are intercepted into a private internal resolution channel.
3. **Gemini AI Review Draft Generator:** Generates 3 contextual, natural 5-star review draft snippets tailored to the specific service rendered, allowing 1-tap copy and paste for the customer.
4. **Internal Friction Resolution Queue:** Alerts management immediately when an unhappy customer submits feedback, with resolution status tracking (`OPEN`, `IN_PROGRESS`, `RESOLVED`).
5. **Interactive Telemetry & NPS Analytics:** Real-time business intelligence dashboard calculating conversion rates, Net Promoter Score (NPS), star distribution, and estimated Google Maps SEO boost points.
