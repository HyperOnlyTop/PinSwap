const express = require('express');
const router = express.Router();
const { verifyToken, isAdmin } = require('../middlewares/auth');
const imageHashAdminController = require('../controllers/imageHashAdminController');

// Get all image hashes with pagination
router.get('/hashes', verifyToken, isAdmin, imageHashAdminController.getAllImageHashes);

// Get duplicate detection statistics
router.get('/stats', verifyToken, isAdmin, imageHashAdminController.getDuplicateStats);

// Get specific user's image hashes
router.get('/user/:userId', verifyToken, isAdmin, imageHashAdminController.getUserImageHashes);

// Delete specific hash record
router.delete('/hashes/:hashId', verifyToken, isAdmin, imageHashAdminController.deleteImageHash);

// Cleanup old hash records
router.post('/cleanup', verifyToken, isAdmin, imageHashAdminController.cleanupOldHashes);

// Export hashes for analysis (JSON or CSV)
router.get('/export', verifyToken, isAdmin, imageHashAdminController.exportImageHashes);

module.exports = router;
