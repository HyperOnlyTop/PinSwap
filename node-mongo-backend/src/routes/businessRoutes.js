const express = require('express');
const router = express.Router();
const businessController = require('../controllers/businessController');
const { verifyToken, isAdminOrBusiness } = require('../middlewares/auth');

// Vouchers belonging to the authenticated business
router.get('/vouchers', verifyToken, isAdminOrBusiness, businessController.listVouchers);
router.post('/vouchers', verifyToken, isAdminOrBusiness, businessController.createVoucher);
router.put('/vouchers/:id', verifyToken, isAdminOrBusiness, businessController.updateVoucher);
router.delete('/vouchers/:id', verifyToken, isAdminOrBusiness, businessController.deleteVoucher);

// List pending/manual collections for business to review
router.get('/collections', verifyToken, isAdminOrBusiness, businessController.listPendingCollections);

// Business approves a manual collection
router.post('/collections/:id/business-approve', verifyToken, isAdminOrBusiness, businessController.businessApprove);

// Business rejects a manual collection
router.post('/collections/:id/business-reject', verifyToken, isAdminOrBusiness, businessController.businessReject);

module.exports = router;
