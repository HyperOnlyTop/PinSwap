const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const scanController = require('../controllers/scanController');
const { verifyToken } = require('../middlewares/auth');

const uploadDir = path.join(__dirname, '../../uploads/scans');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '_'))
});
const upload = multer({ storage });

router.post('/pin', upload.single('image'), scanController.scanImage);
router.get('/image-history', verifyToken, scanController.getImageHistory);
router.get('/image-stats', verifyToken, scanController.getImageStats);

module.exports = router;
