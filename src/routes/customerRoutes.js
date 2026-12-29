const express = require('express');
const router = express.Router();
const multer = require('multer');
const customerController = require('../controllers/customerController');
const { authenticateToken } = require('../middleware/auth');
const { validateCustomer } = require('../middleware/validate');

// Use in-memory storage so CSV imports work on read-only serverless filesystems (e.g. Vercel)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const isCsv = /\.csv$/i.test(file.originalname)
      || file.mimetype === 'text/csv'
      || file.mimetype === 'application/vnd.ms-excel';
    if (!isCsv) {
      const err = new Error('Only CSV files are allowed');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  }
});

router.use(authenticateToken);

router.get('/', customerController.getCustomers);
router.post('/', validateCustomer, customerController.createCustomer);
router.post('/batch-upload', upload.single('csvFile'), customerController.batchUploadCsv);
router.post('/:id/resend', customerController.resendInvite);
router.delete('/:id', customerController.deleteCustomer);

module.exports = router;
