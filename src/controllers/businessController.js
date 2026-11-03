/**
 * ReviewRocket Business Settings & Configuration Controller
 */

const { getDb } = require('../db/database');
const { generateGoogleReviewUrl } = require('../services/sentimentService');
const { generateQrDataUrl } = require('../services/qrService');
const config = require('../config');

/**
 * Get Business Profile & Configuration
 */
function getBusinessProfile(req, res, next) {
  try {
    const businessId = req.user.business_id;
    const db = getDb();

    const business = db.prepare(`
      SELECT id, name, slug, category, phone, address, google_place_id, google_review_url, sentiment_threshold,
             custom_sms_template, custom_email_template, created_at
      FROM businesses
      WHERE id = ?
    `).get(businessId);

    if (!business) {
      return res.status(404).json({ success: false, error: 'Business not found' });
    }

    const publicReviewLink = `${config.appUrl}/review.html?slug=${business.slug}`;

    res.json({
      success: true,
      business: {
        ...business,
        publicReviewLink
      }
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
    const businessId = req.user.business_id;
    const {
      name,
      category,
      phone,
      address,
      google_place_id,
      sentiment_threshold,
      custom_sms_template,
      custom_email_template
    } = req.body;

    const db = getDb();

    let googleReviewUrl = null;
    if (google_place_id) {
      googleReviewUrl = generateGoogleReviewUrl(google_place_id);
    }

    const threshold = sentiment_threshold ? Math.max(1, Math.min(5, parseInt(sentiment_threshold, 10))) : 4;

    db.prepare(`
      UPDATE businesses
      SET name = COALESCE(?, name),
          category = COALESCE(?, category),
          phone = COALESCE(?, phone),
          address = COALESCE(?, address),
          google_place_id = COALESCE(?, google_place_id),
          google_review_url = COALESCE(?, google_review_url),
          sentiment_threshold = COALESCE(?, sentiment_threshold),
          custom_sms_template = COALESCE(?, custom_sms_template),
          custom_email_template = COALESCE(?, custom_email_template),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      name || null,
      category || null,
      phone || null,
      address || null,
      google_place_id || null,
      googleReviewUrl || null,
      threshold,
      custom_sms_template || null,
      custom_email_template || null,
      businessId
    );

    const updated = db.prepare('SELECT * FROM businesses WHERE id = ?').get(businessId);

    res.json({
      success: true,
      message: 'Business settings updated successfully',
      business: updated
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get Business Standee / Counter QR Code
 */
async function getBusinessQrCode(req, res, next) {
  try {
    const businessId = req.user.business_id;
    const db = getDb();

    const business = db.prepare('SELECT slug, name FROM businesses WHERE id = ?').get(businessId);
    if (!business) {
      return res.status(404).json({ success: false, error: 'Business not found' });
    }

    const targetUrl = `${config.appUrl}/review.html?slug=${business.slug}`;
    const qrDataUrl = await generateQrDataUrl(targetUrl);

    res.json({
      success: true,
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
