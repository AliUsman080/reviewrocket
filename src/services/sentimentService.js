/**
 * ReviewRocket Sentiment & Routing Domain Engine
 * Core Business Logic for Google Review Funnel & Reputation Management
 */

const KEYWORD_DICTIONARY = {
  pricing: ['expensive', 'price', 'cost', 'charge', 'bill', 'fee', 'overpriced', 'rate'],
  speed: ['slow', 'wait', 'delayed', 'quick', 'fast', 'prompt', 'waiting', 'hours', 'time'],
  staff: ['rude', 'polite', 'friendly', 'attitude', 'helpful', 'unprofessional', 'kind', 'reception'],
  quality: ['broken', 'perfect', 'flawless', 'poor', 'great', 'excellent', 'bad', 'dirty', 'clean'],
  communication: ['call', 'update', 'explain', 'silent', 'answer', 'contact', 'unclear']
};

/**
 * Evaluates whether a customer's rating qualifies for public Google Review boost
 * or should be intercepted into an internal resolution funnel.
 * 
 * @param {number} rating - Customer star rating (1 - 5)
 * @param {number} threshold - Business threshold (default 4)
 * @returns {Object} Routing decision and sentiment metrics
 */
function evaluateSentimentRouting(rating, threshold = 4) {
  const numericRating = Number(rating);
  if (!numericRating || numericRating < 1 || numericRating > 5) {
    throw new Error('Rating must be an integer between 1 and 5');
  }

  const effectiveThreshold = Number(threshold) || 4;
  const isPositive = numericRating >= effectiveThreshold;

  let sentimentLabel;
  let sentimentScore;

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

/**
 * Calculates Net Promoter Score (NPS) from a collection of ratings
 * Promoters: 4-5 stars
 * Passives: 3 stars
 * Detractors: 1-2 stars
 * Formula: ((Promoters - Detractors) / Total) * 100
 */
function calculateNPS(ratingsArray = []) {
  if (!ratingsArray || ratingsArray.length === 0) {
    return {
      npsScore: 0,
      totalResponses: 0,
      promotersCount: 0,
      passivesCount: 0,
      detractorsCount: 0,
      promoterPercentage: 0,
      detractorPercentage: 0
    };
  }

  let promoters = 0;
  let passives = 0;
  let detractors = 0;

  for (const r of ratingsArray) {
    const val = Number(r);
    if (val >= 4) promoters++;
    else if (val === 3) passives++;
    else if (val >= 1) detractors++;
  }

  const total = ratingsArray.length;
  const promoterPercentage = Math.round((promoters / total) * 100);
  const detractorPercentage = Math.round((detractors / total) * 100);
  const npsScore = promoterPercentage - detractorPercentage;

  return {
    npsScore,
    totalResponses: total,
    promotersCount: promoters,
    passivesCount: passives,
    detractorsCount: detractors,
    promoterPercentage,
    detractorPercentage
  };
}

/**
 * Calculates Review Request Conversion Rate
 */
function calculateConversionRate(requestsSent, reviewsCompleted) {
  const sent = Number(requestsSent) || 0;
  const completed = Number(reviewsCompleted) || 0;

  if (sent <= 0) return 0;
  return Math.min(100, Math.round((completed / sent) * 100 * 10) / 10);
}

/**
 * Extracts domain tags from feedback text based on business dictionary
 */
function extractFeedbackTags(text = '') {
  if (!text || typeof text !== 'string') return [];
  const lower = text.toLowerCase();
  const matchedTags = new Set();

  for (const [tag, keywords] of Object.entries(KEYWORD_DICTIONARY)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        matchedTags.add(tag);
        break;
      }
    }
  }

  return Array.from(matchedTags);
}

const GOOGLE_PLACE_ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{19,}$/;
const GOOGLE_HOST_PATTERN = /(^|\.)google\.(?:com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2,3})$/i;
const GOOGLE_SHORT_REVIEW_HOSTS = new Set(['g.page', 'maps.app.goo.gl']);
const GOOGLE_MAPS_FALLBACK = 'https://www.google.com/maps';

/**
 * Checks whether a value looks like a real Google Place ID
 * (rejects empty strings, business names and pasted URLs).
 */
function isValidGooglePlaceId(placeId) {
  if (typeof placeId !== 'string') return false;
  return GOOGLE_PLACE_ID_PATTERN.test(placeId.trim());
}

/**
 * Checks that a URL is a Google review / Google Maps destination.
 * Accepts official "Ask for reviews" short links and writereview links.
 */
function isValidGoogleReviewUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;

  if (GOOGLE_SHORT_REVIEW_HOSTS.has(host)) return true;
  if (host === 'goo.gl' && path.startsWith('/maps')) return true;
  if (host === 'search.google.com') return path.startsWith('/local/writereview');
  if (host === 'maps.google.com' || host.startsWith('maps.google.')) return true;
  if (GOOGLE_HOST_PATTERN.test(host)) return path.startsWith('/maps');

  return false;
}

/**
 * Safe fallback for businesses without a valid Google Place ID / review link.
 * Opens Google Maps search so the customer never lands on a broken review page.
 */
function buildGoogleMapsSearchUrl(businessName, address) {
  const query = [businessName, address]
    .filter(part => part && String(part).trim())
    .join(' ')
    .trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || 'Google Maps')}`;
}

/**
 * Builds the official Google Maps Review Intent URL.
 * Falls back to a Maps search when the Place ID is missing/invalid.
 * @param {string} placeId - Google Place ID
 * @param {Object} [fallback] - Optional business info for the fallback search
 * @returns {string} Google review direct URL
 */
function generateGoogleReviewUrl(placeId, fallback = {}) {
  if (isValidGooglePlaceId(placeId)) {
    return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId.trim())}`;
  }
  if (fallback.businessName || fallback.address) {
    return buildGoogleMapsSearchUrl(fallback.businessName, fallback.address);
  }
  return GOOGLE_MAPS_FALLBACK;
}

/**
 * Resolves the best available public Google URL for a business record.
 * Order: saved official review link -> Place ID -> Maps search fallback.
 */
function resolveGoogleReviewUrl(business = {}) {
  if (isValidGoogleReviewUrl(business.google_review_url)) {
    return business.google_review_url.trim();
  }
  if (isValidGooglePlaceId(business.google_place_id)) {
    return generateGoogleReviewUrl(business.google_place_id);
  }
  return buildGoogleMapsSearchUrl(business.name, business.address);
}

/**
 * True only when the business can send customers straight to the review form.
 */
function hasConfiguredGoogleReviewUrl(business = {}) {
  return isValidGoogleReviewUrl(business.google_review_url) || isValidGooglePlaceId(business.google_place_id);
}

module.exports = {
  evaluateSentimentRouting,
  calculateNPS,
  calculateConversionRate,
  extractFeedbackTags,
  isValidGooglePlaceId,
  isValidGoogleReviewUrl,
  buildGoogleMapsSearchUrl,
  generateGoogleReviewUrl,
  resolveGoogleReviewUrl,
  hasConfiguredGoogleReviewUrl
};
