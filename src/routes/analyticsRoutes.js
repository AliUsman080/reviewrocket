const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.use(authenticateToken);

// Tenant-level dashboard metrics
router.get('/dashboard', analyticsController.getDashboardMetrics);

// Platform superadmin metrics
router.get('/platform', requireRole(['ADMIN']), analyticsController.getPlatformAdminOverview);

module.exports = router;
