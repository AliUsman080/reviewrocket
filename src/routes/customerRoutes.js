const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const customerController = require('../controllers/customerController');
const { authenticateToken } = require('../middleware/auth');
const { validateCustomer } = require('../middleware/validate');

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `import-${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });

router.use(authenticateToken);

router.get('/', customerController.getCustomers);
router.post('/', validateCustomer, customerController.createCustomer);
router.post('/batch-upload', upload.single('csvFile'), customerController.batchUploadCsv);
router.post('/:id/resend', customerController.resendInvite);
router.delete('/:id', customerController.deleteCustomer);

module.exports = router;
