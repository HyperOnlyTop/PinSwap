const express = require('express');
const router = express.Router();
const Business = require('../models/businessModel');
const locationController = require('../controllers/locationController');

// Public list of verified businesses for users to select when submitting manual collections
router.get('/businesses', async (req, res) => {
  try {
    const businesses = await Business.find({ verified: true }).select('companyName _id').sort({ companyName: 1 }).lean();
    return res.json({ businesses });
  } catch (err) {
    console.error('public.businesses error', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

// Also expose a public reverse geocode path at /api/geocode/reverse for legacy clients
router.get('/geocode/reverse', locationController.reverseGeocode.bind(locationController));
