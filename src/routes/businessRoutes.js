const express = require('express');
const router = express.Router();
const businessController = require('../controllers/businessController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/profile', businessController.getBusinessProfile);
router.put('/profile', requireRole(['BUSINESS_OWNER', 'ADMIN']), businessController.updateBusinessProfile);
router.get('/qr-code', businessController.getBusinessQrCode);

module.exports = router;
