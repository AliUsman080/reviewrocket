/**
 * ReviewRocket Review Funnel & Feedback Resolution Controller
 * Core Domain Engine: Smart Sentiment Routing, AI Drafts & Interception
 * Supports Multi-Tenant Isolation & SuperAdmin Global View
 */

const { getDb } = require('../db/database');
const {
  evaluateSentimentRouting,
  extractFeedbackTags,
  resolveGoogleReviewUrl,
  hasConfiguredGoogleReviewUrl
} = require('../services/sentimentService');
const {
  generateReviewDrafts,
  generateMerchantResponse
} = require('../services/geminiService');

/**
 * Fetch Review Funnel Landing Data (via Customer Token or Business Slug)
 */
function getReviewLandingData(req, res, next) {
  try {
    const { token, slug } = req.query;
    const db = getDb();

    if (!token && !slug) {
      return res.status(400).json({
        success: false,
        error: 'Either customer token or business slug is required'
      });
    }

    let business = null;
    let customer = null;

    if (token) {
      customer = db.prepare(`
        SELECT id, business_id, name, service_rendered, status, invite_token
        FROM customers
        WHERE invite_token = ?
      `).get(token);

      if (!customer) {
        return res.status(404).json({ success: false, error: 'Invalid or expired review invite' });
      }

      business = db.prepare(`
        SELECT id, name, slug, category, phone, address, google_place_id, google_review_url, sentiment_threshold
        FROM businesses
        WHERE id = ?
      `).get(customer.business_id);

      // Log link opened event
      db.prepare(`
        UPDATE customers SET status = 'OPENED', updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(customer.id);

      db.prepare(`
        UPDATE review_requests SET status = 'OPENED', opened_at = CURRENT_TIMESTAMP WHERE token = ?
      `).run(token);

      db.prepare(`
        INSERT INTO analytics_events (business_id, event_type, metadata)
        VALUES (?, 'LINK_CLICKED', ?)
      `).run(customer.business_id, JSON.stringify({ customerId: customer.id, token }));
    } else if (slug) {
      business = db.prepare(`
        SELECT id, name, slug, category, phone, address, google_place_id, google_review_url, sentiment_threshold
        FROM businesses
        WHERE slug = ?
      `).get(slug);
    }

    if (!business) {
      return res.status(404).json({ success: false, error: 'Target business profile not found' });
    }

    res.json({
      success: true,
      business: {
        id: business.id,
        name: business.name,
        slug: business.slug,
        category: business.category,
        sentimentThreshold: business.sentiment_threshold || 4,
        googleReviewUrl: resolveGoogleReviewUrl(business),
        googleReviewConfigured: hasConfiguredGoogleReviewUrl(business)
      },
      customer: customer ? {
        id: customer.id,
        name: customer.name,
        service_rendered: customer.service_rendered
      } : null
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Submit Review Feedback (Smart Sentiment Routing & AI Funnel)
 */
async function submitFeedback(req, res, next) {
  try {
    const { token, slug, rating, feedback_text, customer_name, customer_email, customer_phone } = req.body;
    const db = getDb();

    let businessId = null;
    let customerId = null;
    let business = null;
    let serviceRendered = 'Visit';
    let customerName = customer_name || 'Customer';

    if (token) {
      const cust = db.prepare('SELECT id, business_id, name, service_rendered FROM customers WHERE invite_token = ?').get(token);
      if (cust) {
        customerId = cust.id;
        businessId = cust.business_id;
        customerName = cust.name;
        serviceRendered = cust.service_rendered || 'Visit';
      }
    }

    if (!businessId && slug) {
      const biz = db.prepare('SELECT id, name, category, address, google_place_id, google_review_url, sentiment_threshold FROM businesses WHERE slug = ?').get(slug);
      if (biz) {
        businessId = biz.id;
        business = biz;
      }
    } else if (businessId) {
      business = db.prepare('SELECT id, name, category, address, google_place_id, google_review_url, sentiment_threshold FROM businesses WHERE id = ?').get(businessId);
    }

    if (!business) {
      return res.status(404).json({ success: false, error: 'Business target not found' });
    }

    // Evaluate Routing Engine
    const routingResult = evaluateSentimentRouting(rating, business.sentiment_threshold || 4);
    const feedbackText = feedback_text || '';
    const tags = extractFeedbackTags(feedbackText);

    // Persist review / feedback
    const insertReview = db.transaction(() => {
      const stmt = db.prepare(`
        INSERT INTO reviews_and_feedback (
          business_id, customer_id, rating, routed_to, customer_feedback_text,
          sentiment_label, sentiment_score, tags, resolution_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const initialStatus = routingResult.routedTo === 'INTERNAL_RESOLUTION' ? 'OPEN' : 'RESOLVED';

      const result = stmt.run(
        businessId,
        customerId,
        routingResult.rating,
        routingResult.routedTo,
        feedbackText,
        routingResult.sentimentLabel,
        routingResult.sentimentScore,
        JSON.stringify(tags),
        initialStatus
      );

      const reviewId = result.lastInsertRowid;

      if (customerId) {
        db.prepare(`
          UPDATE customers SET status = 'COMPLETED', updated_at = CURRENT_TIMESTAMP WHERE id = ?
        `).run(customerId);

        db.prepare(`
          UPDATE review_requests SET status = 'SUBMITTED', completed_at = CURRENT_TIMESTAMP WHERE customer_id = ?
        `).run(customerId);
      }

      // Record Analytics Event
      const eventType = routingResult.routedTo === 'GOOGLE_MAPS' ? 'GOOGLE_REDIRECT' : 'INTERNAL_FEEDBACK_SUBMITTED';
      db.prepare(`
        INSERT INTO analytics_events (business_id, event_type, metadata)
        VALUES (?, ?, ?)
      `).run(businessId, eventType, JSON.stringify({
        rating: routingResult.rating,
        routedTo: routingResult.routedTo,
        customerId
      }));

      return reviewId;
    });

    const reviewId = insertReview();

    // Positive Path: 4 or 5 stars -> AI Review Drafts + Google Maps Review Link
    if (routingResult.routedTo === 'GOOGLE_MAPS') {
      const reviewUrl = resolveGoogleReviewUrl(business);
      const googleReviewConfigured = hasConfiguredGoogleReviewUrl(business);

      const aiDrafts = await generateReviewDrafts({
        businessName: business.name,
        businessCategory: business.category,
        serviceRendered,
        rating: routingResult.rating,
        customerName
      });

      return res.json({
        success: true,
        reviewId,
        routedTo: 'GOOGLE_MAPS',
        isPositive: true,
        message: 'Thank you for your rating! We would love if you shared this on Google.',
        googleReviewUrl: reviewUrl,
        googleReviewConfigured,
        aiReviewDrafts: aiDrafts
      });
    }

    // Negative / Friction Path: 1 - 3 stars -> Shielded Internal Resolution Funnel
    return res.json({
      success: true,
      reviewId,
      routedTo: 'INTERNAL_RESOLUTION',
      isPositive: false,
      message: 'Thank you for your candid feedback. Our leadership has received your report and is taking immediate action to resolve this.',
      tagsDetected: tags
    });
  } catch (err) {
    next(err);
  }
}

/**
 * List Reviews and Feedback for Merchant Dashboard / Platform SuperAdmin
 */
function getMerchantReviews(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const filterBizId = req.query.business_id ? parseInt(req.query.business_id, 10) : null;
    const businessId = (isAdmin && !filterBizId) ? null : (filterBizId || req.user.business_id);
    const { sentiment, routed_to, status, limit = 100, offset = 0 } = req.query;
    const db = getDb();

    let query = `
      SELECT r.*, b.name as business_name, b.slug as business_slug,
             c.name as customer_name, c.phone as customer_phone, c.email as customer_email, c.service_rendered
      FROM reviews_and_feedback r
      LEFT JOIN businesses b ON r.business_id = b.id
      LEFT JOIN customers c ON r.customer_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (businessId) {
      query += ` AND r.business_id = ?`;
      params.push(businessId);
    }

    if (sentiment) {
      query += ` AND r.sentiment_label = ?`;
      params.push(sentiment);
    }

    if (routed_to) {
      query += ` AND r.routed_to = ?`;
      params.push(routed_to);
    }

    if (status) {
      query += ` AND r.resolution_status = ?`;
      params.push(status);
    }

    query += ` ORDER BY r.created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit, 10), parseInt(offset, 10));

    const reviews = db.prepare(query).all(...params);

    res.json({
      success: true,
      reviews: reviews.map(r => ({
        ...r,
        tags: r.tags ? JSON.parse(r.tags) : []
      }))
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Update Resolution Status on Customer Complaint Ticket
 */
function updateResolutionStatus(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const reviewId = parseInt(req.params.id, 10);
    const { resolution_status, internal_notes } = req.body;
    const db = getDb();

    let query = 'UPDATE reviews_and_feedback SET resolution_status = ?';
    const params = [resolution_status];

    if (internal_notes !== undefined) {
      query += ', internal_notes = ?';
      params.push(internal_notes);
    }

    query += ' WHERE id = ?';
    params.push(reviewId);

    if (!isAdmin) {
      query += ' AND business_id = ?';
      params.push(req.user.business_id);
    }

    const result = db.prepare(query).run(...params);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Review not found or unauthorized' });
    }

    const updatedReview = db.prepare('SELECT * FROM reviews_and_feedback WHERE id = ?').get(reviewId);

    res.json({
      success: true,
      message: `Resolution ticket updated to ${resolution_status}`,
      review: updatedReview
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Generate Tailored Gemini AI Response to Customer Review
 */
async function generateAiReply(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const reviewId = parseInt(req.params.id, 10);
    const db = getDb();

    let query = `
      SELECT r.*, b.name as business_name, c.name as customer_name
      FROM reviews_and_feedback r
      JOIN businesses b ON r.business_id = b.id
      LEFT JOIN customers c ON r.customer_id = c.id
      WHERE r.id = ?
    `;
    const params = [reviewId];
    if (!isAdmin) {
      query += ' AND r.business_id = ?';
      params.push(req.user.business_id);
    }

    const review = db.prepare(query).get(...params);

    if (!review) {
      return res.status(404).json({ success: false, error: 'Review record not found' });
    }

    const suggestedReply = await generateMerchantResponse({
      businessName: review.business_name,
      rating: review.rating,
      customerName: review.customer_name || 'Valued Customer',
      feedbackText: review.customer_feedback_text || ''
    });

    res.json({
      success: true,
      suggestedReply
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getReviewLandingData,
  submitFeedback,
  getMerchantReviews,
  updateResolutionStatus,
  generateAiReply
};
