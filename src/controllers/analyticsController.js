/**
 * ReviewRocket Analytics & Telemetry Controller
 * Calculates review conversion funnel, NPS score, rating breakdown, and SEO boost metrics
 * Supports Tenant Isolation and Platform-Wide SuperAdmin Aggregation
 */

const { getDb } = require('../db/database');
const { calculateNPS, calculateConversionRate } = require('../services/sentimentService');

/**
 * Get Comprehensive Telemetry Analytics for Business Dashboard / Global Admin
 */
function getDashboardMetrics(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const filterBizId = req.query.business_id ? parseInt(req.query.business_id, 10) : null;
    const businessId = (isAdmin && !filterBizId) ? null : (filterBizId || req.user.business_id);
    const db = getDb();

    let totalRequests = 0;
    let openedRequests = 0;
    let completedReviews = 0;
    let allReviews = [];
    let recentActivity = [];

    if (businessId) {
      // Tenant-specific metrics
      totalRequests = db.prepare(`SELECT COUNT(*) as count FROM review_requests WHERE business_id = ?`).get(businessId).count;
      openedRequests = db.prepare(`SELECT COUNT(*) as count FROM review_requests WHERE business_id = ? AND status IN ('OPENED', 'SUBMITTED')`).get(businessId).count;
      completedReviews = db.prepare(`SELECT COUNT(*) as count FROM reviews_and_feedback WHERE business_id = ?`).get(businessId).count;
      allReviews = db.prepare(`SELECT rating, routed_to, sentiment_label FROM reviews_and_feedback WHERE business_id = ?`).all(businessId);
      recentActivity = db.prepare(`
        SELECT e.id, e.event_type, e.metadata, e.created_at, b.name as business_name
        FROM analytics_events e
        LEFT JOIN businesses b ON e.business_id = b.id
        WHERE e.business_id = ?
        ORDER BY e.created_at DESC LIMIT 15
      `).all(businessId);
    } else {
      // Global Platform Admin Aggregation (ALL data across all businesses)
      totalRequests = db.prepare(`SELECT COUNT(*) as count FROM review_requests`).get().count;
      openedRequests = db.prepare(`SELECT COUNT(*) as count FROM review_requests WHERE status IN ('OPENED', 'SUBMITTED')`).get().count;
      completedReviews = db.prepare(`SELECT COUNT(*) as count FROM reviews_and_feedback`).get().count;
      allReviews = db.prepare(`SELECT rating, routed_to, sentiment_label FROM reviews_and_feedback`).all();
      recentActivity = db.prepare(`
        SELECT e.id, e.event_type, e.metadata, e.created_at, b.name as business_name
        FROM analytics_events e
        LEFT JOIN businesses b ON e.business_id = b.id
        ORDER BY e.created_at DESC LIMIT 15
      `).all();
    }

    const ratings = allReviews.map(r => r.rating);
    const avgRating = ratings.length > 0
      ? (ratings.reduce((acc, curr) => acc + curr, 0) / ratings.length).toFixed(1)
      : '5.0';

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

    // Net Promoter Score calculation
    const npsMetrics = calculateNPS(ratings);

    // Conversion Rates
    const openRate = totalRequests > 0 ? Math.round((openedRequests / totalRequests) * 100) : 0;
    const reviewConversionRate = calculateConversionRate(totalRequests, completedReviews);
    const googleConversionRate = totalRequests > 0 ? Math.round((googleRedirects / totalRequests) * 100) : 0;

    // Available businesses list for Admin selector
    const businesses = isAdmin ? db.prepare('SELECT id, name, slug, category FROM businesses ORDER BY name ASC').all() : [];

    res.json({
      success: true,
      isAdmin,
      selectedBusinessId: businessId,
      businesses,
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
      SELECT b.id, b.name, b.category, b.slug, b.phone, b.google_place_id, b.created_at,
             (SELECT COUNT(*) FROM customers c WHERE c.business_id = b.id) as customer_count,
             (SELECT COUNT(*) FROM reviews_and_feedback r WHERE r.business_id = b.id) as review_count,
             (SELECT COUNT(*) FROM reviews_and_feedback r WHERE r.business_id = b.id AND r.routed_to = 'GOOGLE_MAPS') as google_count,
             (SELECT COUNT(*) FROM reviews_and_feedback r WHERE r.business_id = b.id AND r.routed_to = 'INTERNAL_RESOLUTION') as shield_count,
             (SELECT ROUND(AVG(r.rating), 1) FROM reviews_and_feedback r WHERE r.business_id = b.id) as avg_rating
      FROM businesses b
      ORDER BY b.created_at DESC
    `).all();

    const usersList = db.prepare(`
      SELECT u.id, u.name, u.email, u.role, u.created_at, b.name as business_name, b.slug as business_slug
      FROM users u
      LEFT JOIN businesses b ON u.business_id = b.id
      ORDER BY u.created_at DESC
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
        businesses: businessesList,
        users: usersList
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
