# Week 6: Core Business Logic & End-to-End Vertical Slice

**Project Title:** ReviewRocket – Automated Google Maps Review Booster for Local Businesses  
**Date:** Academic Year 2026  
**Status:** Approved & Implemented  

---

## 1. Core Domain Calculation Engine (`sentimentService.js`)

The core business logic of ReviewRocket solves the fundamental imbalance between satisfied and dissatisfied customer behavior.

### 1.1 Smart Sentiment Routing Algorithm
```javascript
function evaluateSentimentRouting(rating, threshold = 4) {
  const numericRating = Number(rating);
  if (!numericRating || numericRating < 1 || numericRating > 5) {
    throw new Error('Rating must be an integer between 1 and 5');
  }

  const effectiveThreshold = Number(threshold) || 4;
  const isPositive = numericRating >= effectiveThreshold;

  let sentimentLabel, sentimentScore;
  if (numericRating >= 4) {
    sentimentLabel = 'POSITIVE';
    sentimentScore = numericRating === 5 ? 1.0 : 0.75;
  } else if (numericRating === 3) {
    sentimentLabel = 'NEUTRAL';
    sentimentScore = 0.0;
  } else {
    sentimentLabel = 'NEGATIVE';
    sentimentScore = numericRating === 2 ? -0.5 : -1.0;
  }

  return {
    rating: numericRating,
    routedTo: isPositive ? 'GOOGLE_MAPS' : 'INTERNAL_RESOLUTION',
    isPositive,
    sentimentLabel,
    sentimentScore,
    requiresInternalAlert: !isPositive
  };
}
```

### 1.2 Mathematical Formulation of Net Promoter Score (NPS)
The system calculates Net Promoter Score dynamically across customer cohorts:
$$\text{NPS} = \left( \frac{\text{Promoters (4-5 Stars)}}{\text{Total Respondents}} \times 100 \right) - \left( \frac{\text{Detractors (1-2 Stars)}}{\text{Total Respondents}} \times 100 \right)$$
* **Promoters (4-5★):** High likelihood of brand advocacy.
* **Passives (3★):** Neutral satisfaction; prone to competitive churn.
* **Detractors (1-2★):** Immediate churn risk; requires managerial de-escalation.

---

## 2. Server-Side Input Validation & Sanitization

To satisfy OWASP Top 10 standards, all input vectors are rigorously validated in `middleware/validate.js`:
* Strips `<script>` tags and normalizes Unicode strings to eliminate Cross-Site Scripting (XSS).
* Enforces strict regex validation on customer emails (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`) and telephone digits.
* Clamps rating integers strictly between $[1, 5]$.

---

## 3. End-to-End Vertical Slice Demonstration

The vertical slice connects all three tiers without mock stubs:

```
[Customer Browser (review.html)] 
      │
      ▼ (POST /api/reviews/submit { token, rating: 5 })
[Express Router -> validateReviewSubmission]
      │
      ▼
[sentimentService.evaluateSentimentRouting(5, 4)]
      │
      ▼ (routedTo: 'GOOGLE_MAPS')
[SQLite Transaction: INSERT reviews_and_feedback & UPDATE customers status='COMPLETED']
      │
      ▼
[geminiService.generateReviewDrafts({ service: 'Brake Pad Replacement' })]
      │
      ▼ (JSON Response { routedTo: 'GOOGLE_MAPS', googleReviewUrl, aiReviewDrafts })
[Customer Browser Displays Confetti, 3 AI Review Cards, & Direct Google Redirect Button]
```
This vertical slice proved end-to-end viability prior to secondary module development.
