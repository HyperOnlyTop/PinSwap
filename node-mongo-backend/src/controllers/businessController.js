const Business = require('../models/businessModel');
const Voucher = require('../models/voucherModel');
const Collection = require('../models/collectionModel');
const adminController = require('./adminController');

class BusinessController {
  // GET /api/business/vouchers
  async listVouchers(req, res) {
    try {
      const userId = req.userId;
      const business = await Business.findOne({ userId });
      if (!business) return res.status(404).json({ message: 'Business not found for this account' });
      const page = Math.max(Number(req.query.page) || 1, 1);
      const limit = Math.min(Number(req.query.limit) || 50, 500);
      const skip = (page - 1) * limit;
      const filter = { businessId: business._id };
      const vouchers = await Voucher.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
      const total = await Voucher.countDocuments(filter);
      return res.json({ vouchers, total, page, limit });
    } catch (err) {
      console.error('business.listVouchers error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/business/collections?method=manual&status=pending
  async listPendingCollections(req, res) {
    try {
      const q = {};
      if (req.query.method) q.method = req.query.method;
      if (req.query.status) q.status = req.query.status;
      // scope to authenticated business
      const userId = req.userId;
      const business = await Business.findOne({ userId });
      if (!business) return res.status(404).json({ message: 'Business not found for this account' });
      q.businessId = business._id;
      const page = Math.max(Number(req.query.page) || 1, 1);
      const limit = Math.min(Number(req.query.limit) || 50, 500);
      const skip = (page - 1) * limit;
      const items = await Collection.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('userId', 'name email').lean();
      const total = await Collection.countDocuments(q);
      const mapped = items.map(c => ({
        _id: c._id,
        id: c._id,
        user: c.userId ? { name: c.userId.name, email: c.userId.email } : null,
        photoUrl: Array.isArray(c.photos) && c.photos.length ? c.photos[0] : null,
        photos: c.photos || [],
        pinType: (c.items && c.items[0] && c.items[0].pinType) || null,
        quantity: (c.items && c.items[0] && c.items[0].quantity) || 0,
        totalPoints: c.totalPoints || 0,
        businessApproved: !!c.businessApproved,
        adminApproved: !!c.adminApproved,
        method: c.method || 'scan',
        status: c.status || 'completed',
        date: c.createdAt,
      }));
      return res.json({ items: mapped, total, page, limit });
    } catch (err) {
      console.error('business.listPendingCollections error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/business/collections/:id/business-approve
  async businessApprove(req, res) {
    try {
      // delegate to adminController businessApproveCollection which performs the update
      return adminController.businessApproveCollection(req, res);
    } catch (err) {
      console.error('business.businessApprove error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/business/collections/:id/business-reject
  async businessReject(req, res) {
    try {
      // delegate to adminController businessRejectCollection which performs the update
      return adminController.businessRejectCollection(req, res);
    } catch (err) {
      console.error('business.businessReject error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/business/vouchers - create voucher for this business
  async createVoucher(req, res) {
    try {
      const userId = req.userId;
      const business = await Business.findOne({ userId });
      if (!business) return res.status(404).json({ message: 'Business not found for this account' });
      const { title, description, expiry, quantity, status, images, pointsRequired, discount } = req.body;
      if (!title) return res.status(400).json({ message: 'Missing title' });
      let imgs = [];
      if (Array.isArray(images)) imgs = images;
      else if (typeof images === 'string' && images.trim()) imgs = images.split(',').map(s => s.trim()).filter(Boolean);
      const v = new Voucher({ businessId: business._id, title, description, expiry: expiry ? new Date(expiry) : undefined, images: imgs, quantity: Number(quantity) || 0, pointsRequired: Number(pointsRequired) || 0, discount: typeof discount !== 'undefined' ? Number(discount) : undefined, status: status || 'active' });
      await v.save();
      return res.status(201).json({ voucher: v.toObject() });
    } catch (err) {
      console.error('business.createVoucher error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // PUT /api/business/vouchers/:id - update voucher if belongs to this business
  async updateVoucher(req, res) {
    try {
      const userId = req.userId;
      const business = await Business.findOne({ userId });
      if (!business) return res.status(404).json({ message: 'Business not found for this account' });
      const { id } = req.params;
      const updates = req.body;
      const voucher = await Voucher.findById(id);
      if (!voucher) return res.status(404).json({ message: 'Voucher not found' });
      if (!voucher.businessId || voucher.businessId.toString() !== business._id.toString()) return res.status(403).json({ message: 'Not allowed' });
      if (typeof updates.title !== 'undefined') voucher.title = updates.title;
      if (typeof updates.description !== 'undefined') voucher.description = updates.description;
      if (typeof updates.expiry !== 'undefined') voucher.expiry = updates.expiry ? new Date(updates.expiry) : undefined;
      if (typeof updates.images !== 'undefined') {
        if (Array.isArray(updates.images)) voucher.images = updates.images;
        else if (typeof updates.images === 'string') voucher.images = updates.images.split(',').map(s => s.trim()).filter(Boolean);
      }
      if (typeof updates.quantity !== 'undefined') voucher.quantity = Number(updates.quantity) || 0;
      if (typeof updates.pointsRequired !== 'undefined') voucher.pointsRequired = Number(updates.pointsRequired) || 0;
      if (typeof updates.discount !== 'undefined') voucher.discount = Number(updates.discount) || undefined;
      if (typeof updates.status !== 'undefined') voucher.status = updates.status;
      await voucher.save();
      return res.json({ voucher: voucher.toObject() });
    } catch (err) {
      console.error('business.updateVoucher error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // DELETE /api/business/vouchers/:id - delete voucher if belongs to this business
  async deleteVoucher(req, res) {
    try {
      const userId = req.userId;
      const business = await Business.findOne({ userId });
      if (!business) return res.status(404).json({ message: 'Business not found for this account' });
      const { id } = req.params;
      const voucher = await Voucher.findById(id);
      if (!voucher) return res.status(404).json({ message: 'Voucher not found' });
      if (!voucher.businessId || voucher.businessId.toString() !== business._id.toString()) return res.status(403).json({ message: 'Not allowed' });
      await Voucher.findByIdAndDelete(id);
      return res.json({ message: 'Voucher deleted' });
    } catch (err) {
      console.error('business.deleteVoucher error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }
}

module.exports = new BusinessController();
