/**
 * ReviewRocket Business Settings & Configuration Controller
 * Supports Multi-Tenant Isolation & SuperAdmin Tenant Management
 */

const { getDb } = require('../db/database');
const {
  generateGoogleReviewUrl,
  isValidGooglePlaceId,
  isValidGoogleReviewUrl
} = require('../services/sentimentService');
const { generateQrDataUrl } = require('../services/qrService');
const config = require('../config');

/**
 * Get Business Profile & Configuration
 */
function getBusinessProfile(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const db = getDb();

    let businessId = req.user.business_id;
    if (isAdmin) {
      businessId = req.query.business_id ? parseInt(req.query.business_id, 10) : req.user.business_id;
      if (!businessId) {
        const firstBiz = db.prepare('SELECT id FROM businesses ORDER BY id ASC LIMIT 1').get();
        businessId = firstBiz ? firstBiz.id : null;
      }
    }

    if (!businessId) {
      return res.status(404).json({ success: false, error: 'No business tenant found' });
    }

    const business = db.prepare(`
      SELECT id, name, slug, category, phone, address, google_place_id, google_review_url, sentiment_threshold,
             custom_sms_template, custom_email_template, created_at
      FROM businesses
      WHERE id = ?
    `).get(businessId);

    if (!business) {
      return res.status(404).json({ success: false, error: 'Business not found' });
    }

    const publicReviewLink = `${config.getBaseUrl(req)}/review.html?slug=${business.slug}`;
    const allBusinesses = isAdmin ? db.prepare('SELECT id, name, slug, category FROM businesses ORDER BY name ASC').all() : [];

    res.json({
      success: true,
      business: {
        ...business,
        publicReviewLink
      },
      allBusinesses
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Update Business Profile & Customization
 */
function updateBusinessProfile(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const db = getDb();

    let businessId = req.user.business_id;
    if (isAdmin) {
      businessId = req.body.business_id ? parseInt(req.body.business_id, 10) : req.user.business_id;
      if (!businessId) {
        const firstBiz = db.prepare('SELECT id FROM businesses ORDER BY id ASC LIMIT 1').get();
        businessId = firstBiz ? firstBiz.id : null;
      }
    }

    const {
      name,
      category,
      phone,
      address,
      google_place_id,
      google_review_url,
      sentiment_threshold,
      custom_sms_template,
      custom_email_template
    } = req.body;

    const existingBusiness = db.prepare(`
      SELECT google_place_id, google_review_url
      FROM businesses
      WHERE id = ?
    `).get(businessId);

    if (!existingBusiness) {
      return res.status(404).json({ success: false, error: 'Business tenant not found' });
    }

    const placeIdProvided = Object.prototype.hasOwnProperty.call(req.body, 'google_place_id');
    const reviewUrlProvided = Object.prototype.hasOwnProperty.call(req.body, 'google_review_url');

    const nextPlaceId = placeIdProvided
      ? (typeof google_place_id === 'string' && google_place_id.trim() ? google_place_id.trim() : null)
      : existingBusiness.google_place_id;

    if (nextPlaceId && !isValidGooglePlaceId(nextPlaceId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Google Place ID. Paste only the Place ID (e.g. "ChIJN1t_tDeuEmsRUsoyG83frY4"), not the full Maps URL.'
      });
    }

    const customReviewUrl = reviewUrlProvided && typeof google_review_url === 'string'
      ? google_review_url.trim()
      : '';

    if (customReviewUrl && !isValidGoogleReviewUrl(customReviewUrl)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Google review link. Paste the official "Ask for reviews" link from your Google Business Profile (g.page, maps.app.goo.gl or google.com/maps).'
      });
    }

    let nextReviewUrl;
    if (customReviewUrl) {
      nextReviewUrl = customReviewUrl;
    } else if (nextPlaceId) {
      nextReviewUrl = generateGoogleReviewUrl(nextPlaceId);
    } else if (reviewUrlProvided) {
      nextReviewUrl = null;
    } else {
      nextReviewUrl = existingBusiness.google_review_url;
    }

    const stmt = db.prepare(`
      UPDATE businesses SET
        name = COALESCE(?, name),
        category = COALESCE(?, category),
        phone = COALESCE(?, phone),
        address = COALESCE(?, address),
        google_place_id = ?,
        google_review_url = ?,
        sentiment_threshold = COALESCE(?, sentiment_threshold),
        custom_sms_template = COALESCE(?, custom_sms_template),
        custom_email_template = COALESCE(?, custom_email_template),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    const result = stmt.run(
      name,
      category,
      phone,
      address,
      nextPlaceId,
      nextReviewUrl,
      sentiment_threshold ? parseInt(sentiment_threshold, 10) : null,
      custom_sms_template,
      custom_email_template,
      businessId
    );

    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Business tenant not found' });
    }

    const updatedBiz = db.prepare('SELECT * FROM businesses WHERE id = ?').get(businessId);

    res.json({
      success: true,
      message: 'Business configuration updated successfully',
      business: updatedBiz
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Generate Printable QR Code for Front Desk Counter Standee
 */
async function getBusinessQrCode(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const db = getDb();

    let businessId = req.user.business_id;
    if (isAdmin) {
      businessId = req.query.business_id ? parseInt(req.query.business_id, 10) : req.user.business_id;
      if (!businessId) {
        const firstBiz = db.prepare('SELECT id FROM businesses ORDER BY id ASC LIMIT 1').get();
        businessId = firstBiz ? firstBiz.id : null;
      }
    }

    const business = db.prepare('SELECT id, name, slug FROM businesses WHERE id = ?').get(businessId);
    if (!business) {
      return res.status(404).json({ success: false, error: 'Business tenant not found' });
    }

    const targetUrl = `${config.getBaseUrl(req)}/review.html?slug=${business.slug}`;
    const qrDataUrl = await generateQrDataUrl(targetUrl);

    res.json({
      success: true,
      businessId: business.id,
      businessName: business.name,
      targetUrl,
      qrDataUrl
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getBusinessProfile,
  updateBusinessProfile,
  getBusinessQrCode
};
