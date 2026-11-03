/**
 * ReviewRocket Analytics & Telemetry Controller
 * Calculates review conversion funnel, NPS score, rating breakdown, and SEO boost metrics
 */

const { getDb } = require('../db/database');
const { calculateNPS, calculateConversionRate } = require('../services/sentimentService');

/**
 * Get Comprehensive Telemetry Analytics for Business Dashboard
 */
function getDashboardMetrics(req, res, next) {
  try {
    const businessId = req.user.business_id;
    const db = getDb();

    // 1. Total Requests Dispatched
    const totalRequests = db.prepare(`
      SELECT COUNT(*) as count FROM review_requests WHERE business_id = ?
    `).get(businessId).count;

    // 2. Opened Requests
    const openedRequests = db.prepare(`
      SELECT COUNT(*) as count FROM review_requests WHERE business_id = ? AND status IN ('OPENED', 'SUBMITTED')
    `).get(businessId).count;

    // 3. Completed Reviews
    const completedReviews = db.prepare(`
      SELECT COUNT(*) as count FROM reviews_and_feedback WHERE business_id = ?
    `).get(businessId).count;

    // 4. Rating Distribution & Average Rating
    const allReviews = db.prepare(`
      SELECT rating, routed_to, sentiment_label FROM reviews_and_feedback WHERE business_id = ?
    `).all(businessId);

    const ratings = allReviews.map(r => r.rating);
    const avgRating = ratings.length > 0
      ? (ratings.reduce((acc, curr) => acc + curr, 0) / ratings.length).toFixed(1)
      : '0.0';

    const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let googleRedirects = 0;
    let internalDeflections = 0;

    for (const r of allReviews) {
      if (starCounts[r.rating] !== undefined) {
        starCounts[r.rating]++;
      }
      if (r.routed_to === 'GOOGLE_MAPS') {
        googleRedirects++;
      } else {
        internalDeflections++;
      }
    }

    // 5. Net Promoter Score
    const npsMetrics = calculateNPS(ratings);

    // 6. Conversion Rates
    const openRate = totalRequests > 0 ? Math.round((openedRequests / totalRequests) * 100) : 0;
    const reviewConversionRate = calculateConversionRate(totalRequests, completedReviews);
    const googleConversionRate = totalRequests > 0 ? Math.round((googleRedirects / totalRequests) * 100) : 0;

    // 7. Recent Telemetry Activity (last 10 events)
    const recentActivity = db.prepare(`
      SELECT e.id, e.event_type, e.metadata, e.created_at
      FROM analytics_events e
      WHERE e.business_id = ?
      ORDER BY e.created_at DESC LIMIT 10
    `).all(businessId);

    res.json({
      success: true,
      metrics: {
        totalRequests,
        openedRequests,
        openRate,
        completedReviews,
        reviewConversionRate,
        googleRedirects,
        googleConversionRate,
        internalDeflections, // Shielded negative reviews
        averageRating: parseFloat(avgRating),
        starDistribution: starCounts,
        nps: npsMetrics,
        estimatedSeoScoreBoost: Math.min(100, Math.round(googleRedirects * 7.5 + (parseFloat(avgRating) * 10))),
        recentActivity: recentActivity.map(a => ({
          ...a,
          metadata: a.metadata ? JSON.parse(a.metadata) : null
        }))
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Superadmin System Overview Metrics (Platform Governance)
 */
function getPlatformAdminOverview(req, res, next) {
  try {
    const db = getDb();

    const totalBusinesses = db.prepare('SELECT COUNT(*) as count FROM businesses').get().count;
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const totalCustomers = db.prepare('SELECT COUNT(*) as count FROM customers').get().count;
    const totalReviews = db.prepare('SELECT COUNT(*) as count FROM reviews_and_feedback').get().count;
    const positiveReviews = db.prepare("SELECT COUNT(*) as count FROM reviews_and_feedback WHERE routed_to = 'GOOGLE_MAPS'").get().count;
    const deflectedNegative = db.prepare("SELECT COUNT(*) as count FROM reviews_and_feedback WHERE routed_to = 'INTERNAL_RESOLUTION'").get().count;

    const businessesList = db.prepare(`
      SELECT b.id, b.name, b.category, b.slug, b.created_at,
             (SELECT COUNT(*) FROM customers c WHERE c.business_id = b.id) as customer_count,
             (SELECT COUNT(*) FROM reviews_and_feedback r WHERE r.business_id = b.id) as review_count
      FROM businesses b
      ORDER BY b.created_at DESC
    `).all();

    res.json({
      success: true,
      platform: {
        totalBusinesses,
        totalUsers,
        totalCustomers,
        totalReviews,
        positiveReviews,
        deflectedNegative,
        businesses: businessesList
      }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardMetrics,
  getPlatformAdminOverview
};
