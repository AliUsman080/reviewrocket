const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { authenticateToken } = require('../middleware/auth');
const { validateReviewSubmission } = require('../middleware/validate');

// Public endpoints (Customer Review Funnel)
router.get('/landing', reviewController.getReviewLandingData);
router.post('/submit', validateReviewSubmission, reviewController.submitFeedback);

// Protected Merchant endpoints
router.get('/merchant', authenticateToken, reviewController.getMerchantReviews);
router.patch('/merchant/:id/status', authenticateToken, reviewController.updateResolutionStatus);
router.post('/merchant/:id/ai-reply', authenticateToken, reviewController.generateAiReply);

module.exports = router;
