const express = require('express');
const router = express.Router();
const locationController = require('../controllers/locationController');
const { verifyToken, isAdmin } = require('../middlewares/auth');

// Public
router.get('/', locationController.list.bind(locationController));
// Reverse geocode proxy (avoid CORS)
router.get('/geocode/reverse', locationController.reverseGeocode.bind(locationController));
// QR image for location (public)
router.get('/:id/qrcode', locationController.qrImage.bind(locationController));
// Increment pin count for a location (requires authentication)
router.post('/:id/add-pins', verifyToken, locationController.addPins.bind(locationController));
router.get('/:id', locationController.get.bind(locationController));

// User check-in with QR code
router.post('/check-in', verifyToken, locationController.checkIn.bind(locationController));
router.get('/check-in/history', verifyToken, locationController.getCheckInHistory.bind(locationController));

// Admin only
router.post('/', verifyToken, isAdmin, locationController.create.bind(locationController));
router.put('/:id', verifyToken, isAdmin, locationController.update.bind(locationController));
router.delete('/:id', verifyToken, isAdmin, locationController.remove.bind(locationController));

module.exports = router;
