const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const locationController = require('../controllers/locationController');
const { verifyToken, isAdmin } = require('../middlewares/auth');

const notImpl = (req, res) => res.status(501).json({ message: 'Not implemented' });

router.get('/stats', verifyToken, isAdmin, adminController.stats || notImpl);

// Users routes - specific routes before :id
router.get('/users', verifyToken, isAdmin, adminController.listUsers || notImpl);
router.post('/users', verifyToken, isAdmin, adminController.createUser || notImpl);
router.post('/users/:id/lock', verifyToken, isAdmin, adminController.lockUser || notImpl);
router.post('/users/:id/unlock', verifyToken, isAdmin, adminController.unlockUser || notImpl);
router.put('/users/:id', verifyToken, isAdmin, adminController.updateUser || notImpl);
router.delete('/users/:id', verifyToken, isAdmin, adminController.deleteUser || notImpl);

// Businesses routes - specific routes before :id
router.get('/businesses', verifyToken, isAdmin, adminController.listBusinesses || notImpl);
router.post('/businesses', verifyToken, isAdmin, adminController.createBusiness || notImpl);
router.post('/businesses/:id/approve', verifyToken, isAdmin, adminController.approveBusiness || notImpl);
router.post('/businesses/:id/lock', verifyToken, isAdmin, adminController.lockBusiness || notImpl);
router.post('/businesses/:id/unlock', verifyToken, isAdmin, adminController.unlockBusiness || notImpl);
router.put('/businesses/:id', verifyToken, isAdmin, adminController.updateBusiness || notImpl);
router.delete('/businesses/:id', verifyToken, isAdmin, adminController.deleteBusiness || notImpl);

// Vouchers admin CRUD
router.get('/vouchers', verifyToken, isAdmin, adminController.listVouchers || notImpl);
router.post('/vouchers', verifyToken, isAdmin, adminController.createVoucher || notImpl);
router.put('/vouchers/:id', verifyToken, isAdmin, adminController.updateVoucher || notImpl);
router.delete('/vouchers/:id', verifyToken, isAdmin, adminController.deleteVoucher || notImpl);

// Recent collections - admin dashboard
router.get('/recent-collections', verifyToken, isAdmin, adminController.recentCollections || notImpl);
// Notifications
router.get('/notifications', verifyToken, isAdmin, adminController.listNotifications || notImpl);
router.post('/notifications/:id/read', verifyToken, isAdmin, adminController.markNotificationRead || notImpl);
// Paginated collectors and collections for admin
router.get('/collectors', verifyToken, isAdmin, adminController.collectors || notImpl);
router.get('/collections', verifyToken, isAdmin, adminController.listCollections || notImpl);
// Approve a pending collection (award points)
router.post('/collections/:id/approve', verifyToken, isAdmin, adminController.approveCollection || notImpl);
// Business approve manual collection
router.post('/collections/:id/business-approve', verifyToken, isAdmin, adminController.businessApproveCollection || notImpl);
// Business reject manual collection
router.post('/collections/:id/business-reject', verifyToken, isAdmin, adminController.businessRejectCollection || notImpl);
// Admin approve manual collection
router.post('/collections/:id/admin-approve', verifyToken, isAdmin, adminController.adminApproveCollection || notImpl);
// Admin reject manual collection
router.post('/collections/:id/admin-reject', verifyToken, isAdmin, adminController.adminRejectCollection || notImpl);
// Collections aggregate stats for admin dashboard
router.get('/collections-stats', verifyToken, isAdmin, adminController.collectionsStats || notImpl);

// Locations admin DELETE (soft-delete)
router.delete('/locations/:id', verifyToken, isAdmin, locationController.remove || notImpl);

module.exports = router;
