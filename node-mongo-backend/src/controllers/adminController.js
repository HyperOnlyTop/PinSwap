const User = require('../models/userModel');
const Business = require('../models/businessModel');
const Location = require('../models/locationModel');
const News = require('../models/newsModel');
const Voucher = require('../models/voucherModel');

class AdminController {
  // POST /api/admin/collections/:id/business-approve - business approves manual collection
  async businessApproveCollection(req, res) {
    try {
      const { id } = req.params;
      const Collection = require('../models/collectionModel');
      const collection = await Collection.findById(id);
      if (!collection) return res.status(404).json({ message: 'Collection not found' });
      if (collection.method !== 'manual' && collection.method !== 'scan') return res.status(400).json({ message: 'Not a manual/scan collection' });
      // authorization: only admin or the business that owns this collection may approve
      if (collection.businessApproved) return res.status(400).json({ message: 'Already business approved' });
      if (!(req.user && req.user.role === 'admin')) {
        // must be an authenticated business provided by isAdminOrBusiness middleware
        if (!req.business) return res.status(403).json({ message: 'Require business account to approve' });
        if (!collection.businessId || collection.businessId.toString() !== req.business._id.toString()) {
          return res.status(403).json({ message: 'Not authorized to approve this collection' });
        }
      }
      collection.businessApproved = true;
      // Single-approval policy: admin OR business approval is sufficient.
      // If not already completed, mark completed and award points now.
      if (collection.status !== 'completed') {
        collection.status = 'completed';
        try {
          const User = require('../models/userModel');
          const user = await User.findById(collection.userId);
          if (user) {
            user.points = (user.points || 0) + Number(collection.totalPoints || 0);
            await user.save();
          }
        } catch (e) {
          console.error('Error awarding points on business approval', e);
        }
      }
      await collection.save();
      return res.json({ message: 'Business approved', collection });
    } catch (err) {
      console.error('admin.businessApproveCollection error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/admin/collections/:id/admin-approve - admin approves manual collection
  async adminApproveCollection(req, res) {
    try {
      const { id } = req.params;
      const Collection = require('../models/collectionModel');
      const collection = await Collection.findById(id);
      if (!collection) return res.status(404).json({ message: 'Collection not found' });
      if (collection.method !== 'manual' && collection.method !== 'scan') return res.status(400).json({ message: 'Not a manual/scan collection' });
      if (collection.adminApproved) return res.status(400).json({ message: 'Already admin approved' });
      collection.adminApproved = true;
      // Single-approval policy: admin OR business approval is sufficient.
      // If not already completed, mark completed and award points now.
      if (collection.status !== 'completed') {
        collection.status = 'completed';
        try {
          const User = require('../models/userModel');
          const user = await User.findById(collection.userId);
          if (user) {
            user.points = (user.points || 0) + Number(collection.totalPoints || 0);
            await user.save();
          }
        } catch (e) {
          console.error('Error awarding points on admin approval', e);
        }
      }
      await collection.save();
      return res.json({ message: 'Admin approved', collection });
    } catch (err) {
      console.error('admin.adminApproveCollection error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/admin/collections/:id/admin-reject - admin rejects manual collection
  async adminRejectCollection(req, res) {
    try {
      const { id } = req.params;
      const Collection = require('../models/collectionModel');
      const collection = await Collection.findById(id);
      if (!collection) return res.status(404).json({ message: 'Collection not found' });
      if (collection.method !== 'manual' && collection.method !== 'scan') return res.status(400).json({ message: 'Not a manual/scan collection' });
      // mark rejected; clear adminApproved flag
      collection.adminApproved = false;
      collection.status = 'rejected';
      await collection.save();
      return res.json({ message: 'Admin rejected', collection });
    } catch (err) {
      console.error('admin.adminRejectCollection error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/admin/stats
  async stats(req, res) {
    try {
      const totalUsers = await require('../models/userModel').countDocuments();
      const totalBusinesses = await require('../models/businessModel').countDocuments();
      const totalLocations = await require('../models/locationModel').countDocuments();
      const totalNews = await require('../models/newsModel').countDocuments();
      // sum points across users
      const users = await require('../models/userModel').find({}).select('points').lean();
      const totalPoints = users.reduce((s, u) => s + (Number(u.points) || 0), 0);
      return res.json({ totalUsers, totalBusinesses, totalLocations, totalNews, totalPoints });
    } catch (err) {
      console.error('admin.stats error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/admin/users?page=1&limit=10
  async listUsers(req, res) {
    try {
      const page = Math.max(Number(req.query.page) || 1, 1);
      const limit = Math.min(Number(req.query.limit) || 10, 200);
      const skip = (page - 1) * limit;
      const q = {};
      if (req.query.q) q.$or = [{ name: { $regex: req.query.q, $options: 'i' } }, { email: { $regex: req.query.q, $options: 'i' } }];
      const users = await require('../models/userModel').find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
      const total = await require('../models/userModel').countDocuments(q);
      return res.json({ users, total, page, limit });
    } catch (err) {
      console.error('admin.listUsers error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // PUT /api/admin/users/:id
  async updateUser(req, res) {
    try {
      const { id } = req.params;
      const updates = req.body;
      if (updates.email) {
        const exists = await User.findOne({ email: updates.email, _id: { $ne: id } });
        if (exists) return res.status(409).json({ message: 'Email already in use' });
      }
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      Object.keys(updates).forEach(k => { if (k === 'password') user.password = updates[k]; else if (k !== 'role') user[k] = updates[k]; });
      // allow role change by admin
      if (updates.role) user.role = updates.role;
      await user.save();
      return res.json({ user: user.toJSON() });
    } catch (err) {
      console.error('admin.updateUser error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // DELETE /api/admin/users/:id
  async deleteUser(req, res) {
    try {
      const { id } = req.params;
      const user = await User.findByIdAndDelete(id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json({ message: 'User deleted' });
    } catch (err) {
      console.error('admin.deleteUser error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/admin/users/:id/lock - Lock user account
  async lockUser(req, res) {
    try {
      const { id } = req.params;
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      
      if (user.role === 'admin') {
        return res.status(403).json({ message: 'Cannot lock admin account' });
      }
      
      user.status = 'locked';
      await user.save();
      return res.json({ message: 'User account locked', user: user.toJSON() });
    } catch (err) {
      console.error('admin.lockUser error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/admin/users/:id/unlock - Unlock user account
  async unlockUser(req, res) {
    try {
      const { id } = req.params;
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      
      user.status = 'active';
      await user.save();
      return res.json({ message: 'User account unlocked', user: user.toJSON() });
    } catch (err) {
      console.error('admin.unlockUser error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/admin/businesses/:id/lock - Lock business account
  async lockBusiness(req, res) {
    try {
      const { id } = req.params;
      const business = await Business.findById(id);
      if (!business) return res.status(404).json({ message: 'Business not found' });
      
      // If business has a userId, lock that user too
      if (business.userId) {
        await User.findByIdAndUpdate(business.userId, { status: 'locked' });
      }
      
      business.verified = false;
      await business.save();
      
      return res.json({ message: 'Business account locked', business: business.toJSON() });
    } catch (err) {
      console.error('admin.lockBusiness error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/admin/businesses/:id/unlock - Unlock business account
  async unlockBusiness(req, res) {
    try {
      const { id } = req.params;
      const business = await Business.findById(id);
      if (!business) return res.status(404).json({ message: 'Business not found' });
      
      // If business has a userId, unlock that user too
      if (business.userId) {
        await User.findByIdAndUpdate(business.userId, { status: 'active' });
      }
      
      business.verified = true;
      await business.save();
      
      return res.json({ message: 'Business account unlocked', business: business.toJSON() });
    } catch (err) {
      console.error('admin.unlockBusiness error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/admin/businesses?pending=true
  async listBusinesses(req, res) {
    try {
      const filter = {};
      if (req.query.pending === 'true') filter.verified = false;
      const businesses = await Business.find(filter).sort({ createdAt: -1 }).populate('userId', 'name email role').lean();
      return res.json({ businesses });
    } catch (err) {
      console.error('admin.listBusinesses error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/admin/businesses/:id/approve
  async approveBusiness(req, res) {
    try {
      const { id } = req.params;
      const business = await Business.findById(id);
      if (!business) return res.status(404).json({ message: 'Business not found' });
      business.verified = true;
      await business.save();
      return res.json({ message: 'Business approved', business: business.toJSON() });
    } catch (err) {
      console.error('admin.approveBusiness error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/admin/businesses
  async createBusiness(req, res) {
    try {
      const { userId, companyName, taxCode, verified } = req.body;
      if (!companyName || !taxCode) return res.status(400).json({ message: 'Missing companyName or taxCode' });
      // optional: ensure user exists if userId provided
      if (userId) {
        const u = await User.findById(userId);
        if (!u) return res.status(400).json({ message: 'Provided userId not found' });
      }
      const business = new (require('../models/businessModel'))({ userId: userId || undefined, companyName, taxCode, verified: !!verified });
      await business.save();
      return res.status(201).json({ business: business.toJSON() });
    } catch (err) {
      console.error('admin.createBusiness error', err);
      if (err.code === 11000) return res.status(409).json({ message: 'Business with that taxCode already exists' });
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // PUT /api/admin/businesses/:id
  async updateBusiness(req, res) {
    try {
      const { id } = req.params;
      const updates = req.body;
      const business = await Business.findById(id);
      if (!business) return res.status(404).json({ message: 'Business not found' });
      if (updates.userId) {
        const u = await User.findById(updates.userId);
        if (!u) return res.status(400).json({ message: 'Provided userId not found' });
        business.userId = updates.userId;
      }
      if (updates.companyName) business.companyName = updates.companyName;
      if (updates.taxCode) business.taxCode = updates.taxCode;
      if (typeof updates.verified !== 'undefined') business.verified = !!updates.verified;
      await business.save();
      return res.json({ business: business.toJSON() });
    } catch (err) {
      console.error('admin.updateBusiness error', err);
      if (err.code === 11000) return res.status(409).json({ message: 'Business with that taxCode already exists' });
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // DELETE /api/admin/businesses/:id
  async deleteBusiness(req, res) {
    try {
      const { id } = req.params;
      const business = await Business.findByIdAndDelete(id);
      if (!business) return res.status(404).json({ message: 'Business not found' });
      return res.json({ message: 'Business deleted' });
    } catch (err) {
      console.error('admin.deleteBusiness error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/admin/vouchers
  async listVouchers(req, res) {
    try {
      const limit = Math.min(Number(req.query.limit) || 100, 1000);
      const page = Math.max(Number(req.query.page) || 1, 1);
      const skip = (page - 1) * limit;
      const filter = {};
      if (req.query.businessId) filter.businessId = req.query.businessId;
      const vouchers = await Voucher.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('businessId', 'companyName').lean();
      const total = await Voucher.countDocuments(filter);
      return res.json({ vouchers, total, page, limit });
    } catch (err) {
      console.error('admin.listVouchers error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/admin/collections-stats
  // returns: { uniqueCollectors, totalEvents, events: [ { id, user, location, date, items } ] }
  async collectionsStats(req, res) {
    try {
      const Collection = require('../models/collectionModel');
      const totalEvents = await Collection.countDocuments();
      // count unique collectors and gather per-user stats
      const collectorsAgg = await Collection.aggregate([
        { $group: { _id: '$userId', count: { $sum: 1 }, lastDate: { $max: '$createdAt' } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
        { $project: { userId: '$_id', count: 1, lastDate: 1, name: '$user.name', email: '$user.email' } },
        { $sort: { count: -1, lastDate: -1 } }
      ]);
      const uniqueCollectors = collectorsAgg.length;

      // normalize collectors list
      const collectors = collectorsAgg.map(c => ({ userId: c.userId, name: c.name || (c.email || 'Khách'), email: c.email || '', count: c.count || 0, lastDate: c.lastDate }));

      // list recent collection events (limit 200) with userId, user name and location
      const recent = await Collection.find({}).sort({ createdAt: -1 }).limit(200).populate('userId', 'name email').lean();
      const events = recent.map(c => ({ id: c._id, userId: c.userId ? (c.userId._id) : null, user: c.userId ? (c.userId.name || c.userId.email) : '', location: c.location || '', date: c.createdAt, items: c.items || [] }));

      return res.json({ uniqueCollectors, totalEvents, collectors, events });
    } catch (err) {
      console.error('admin.collectionsStats error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/admin/collectors?page=1&limit=10
  // returns { collectors: [...], total, page, limit }
  async collectors(req, res) {
    try {
      const page = Math.max(Number(req.query.page) || 1, 1);
      const limit = Math.min(Number(req.query.limit) || 10, 200);
      const skip = (page - 1) * limit;
      const Collection = require('../models/collectionModel');

      // aggregate grouped by userId
      const agg = [
        { $group: { _id: '$userId', count: { $sum: 1 }, lastDate: { $max: '$createdAt' } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
        { $project: { userId: '$_id', count: 1, lastDate: 1, name: '$user.name', email: '$user.email' } },
        { $sort: { count: -1, lastDate: -1 } }
      ];

      const all = await Collection.aggregate(agg);
      const total = all.length;
      const pageItems = all.slice(skip, skip + limit).map(c => ({ userId: c.userId, name: c.name || (c.email || 'Khách'), email: c.email || '', count: c.count || 0, lastDate: c.lastDate }));

      return res.json({ collectors: pageItems, total, page, limit });
    } catch (err) {
      console.error('admin.collectors error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/admin/collections?page=1&limit=20&userId=...
  // returns { items: [...], total, page, limit }
  async listCollections(req, res) {
    try {
      const page = Math.max(Number(req.query.page) || 1, 1);
      const limit = Math.min(Number(req.query.limit) || 20, 500);
      const skip = (page - 1) * limit;
      const filter = {};
      if (req.query.userId) filter.userId = req.query.userId;
      if (req.query.method) filter.method = req.query.method;
      if (req.query.status) filter.status = req.query.status;
      const Collection = require('../models/collectionModel');
      const items = await Collection.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('userId', 'name email').lean();
      const total = await Collection.countDocuments(filter);
      const mapped = items.map(c => ({
        _id: c._id,
        id: c._id,
        userId: c.userId ? c.userId._id : null,
        user: c.userId ? { name: c.userId.name, email: c.userId.email } : null,
        location: c.location || '',
        date: c.createdAt,
        items: c.items || [],
        totalPoints: c.totalPoints || 0,
        photos: Array.isArray(c.photos) ? c.photos : [],
        photoUrl: Array.isArray(c.photos) && c.photos.length ? c.photos[0] : null,
        pinType: (c.items && c.items[0] && c.items[0].pinType) || null,
        quantity: (c.items && c.items[0] && c.items[0].quantity) || 0,
        businessApproved: !!c.businessApproved,
        adminApproved: !!c.adminApproved,
        method: c.method || 'scan',
        status: c.status || 'completed'
      }));
      return res.json({ items: mapped, total, page, limit });
    } catch (err) {
      console.error('admin.listCollections error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/admin/collections/:id/approve - approve pending collection and award points
  async approveCollection(req, res) {
    try {
      const { id } = req.params;
      const Collection = require('../models/collectionModel');
      const collection = await Collection.findById(id);
      if (!collection) return res.status(404).json({ message: 'Collection not found' });
      if (collection.status === 'completed') return res.status(400).json({ message: 'Collection already completed' });

      // mark completed and award points to user
      collection.status = 'completed';
      await collection.save();

      const user = await User.findById(collection.userId);
      if (!user) return res.status(404).json({ message: 'User not found' });
      user.points = (user.points || 0) + Number(collection.totalPoints || 0);
      await user.save();

      return res.json({ message: 'Collection approved', points: user.points });
    } catch (err) {
      console.error('admin.approveCollection error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

    // POST /api/admin/collections/:id/business-approve - business approves manual collection
    async businessApproveCollection(req, res) {
      try {
        const { id } = req.params;
        const Collection = require('../models/collectionModel');
        const collection = await Collection.findById(id);
        if (!collection) return res.status(404).json({ message: 'Collection not found' });
        if (collection.method !== 'manual' && collection.method !== 'scan') return res.status(400).json({ message: 'Not a manual/scan collection' });
        // authorization: only admin or the business that owns this collection may approve
        if (collection.businessApproved) return res.status(400).json({ message: 'Already business approved' });
        if (!(req.user && req.user.role === 'admin')) {
          if (!req.business) return res.status(403).json({ message: 'Require business account to approve' });
          if (!collection.businessId || collection.businessId.toString() !== req.business._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to approve this collection' });
          }
        }
        collection.businessApproved = true;
        // Single-approval policy: if not already completed, complete and award points now
        if (collection.status !== 'completed') {
          collection.status = 'completed';
          try {
            const User = require('../models/userModel');
            const user = await User.findById(collection.userId);
            if (user) {
              user.points = (user.points || 0) + Number(collection.totalPoints || 0);
              await user.save();
              try {
                const Notification = require('../models/notificationModel');
                const notif = new Notification({ type: 'collection_approved', collectionId: collection._id, userId: collection.userId, message: `Yêu cầu thu gom của bạn đã được duyệt. Bạn nhận ${collection.totalPoints || 0} điểm.`, meta: { points: collection.totalPoints || 0 } });
                await notif.save();
              } catch (nerr) { console.warn('save notification failed', nerr); }
            }
          } catch (e) {
            console.error('Error awarding points on business approval', e);
          }
        }
        await collection.save();
        return res.json({ message: 'Business approved', collection });
      } catch (err) {
        console.error('admin.businessApproveCollection error', err);
        return res.status(500).json({ message: 'Server error' });
      }
    }

    // POST /api/admin/collections/:id/business-reject - business rejects manual collection
    async businessRejectCollection(req, res) {
      try {
        const { id } = req.params;
        const Collection = require('../models/collectionModel');
        const collection = await Collection.findById(id);
        if (!collection) return res.status(404).json({ message: 'Collection not found' });
        if (collection.method !== 'manual' && collection.method !== 'scan') return res.status(400).json({ message: 'Not a manual/scan collection' });
        // authorization: only admin or the business that owns this collection may reject
        if (!(req.user && req.user.role === 'admin')) {
          if (!req.business) return res.status(403).json({ message: 'Require business account to reject' });
          if (!collection.businessId || collection.businessId.toString() !== req.business._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to reject this collection' });
          }
        }
        // mark rejected; clear businessApproved flag
        collection.businessApproved = false;
        collection.status = 'rejected';
        await collection.save();
        return res.json({ message: 'Business rejected', collection });
      } catch (err) {
        console.error('admin.businessRejectCollection error', err);
        return res.status(500).json({ message: 'Server error' });
      }
    }

    // POST /api/admin/collections/:id/admin-approve - admin approves manual collection
    async adminApproveCollection(req, res) {
      try {
        const { id } = req.params;
        const Collection = require('../models/collectionModel');
        const collection = await Collection.findById(id);
        if (!collection) return res.status(404).json({ message: 'Collection not found' });
        if (collection.method !== 'manual' && collection.method !== 'scan') return res.status(400).json({ message: 'Not a manual/scan collection' });
        if (collection.adminApproved) return res.status(400).json({ message: 'Already admin approved' });
        collection.adminApproved = true;
        // Single-approval policy: if not already completed, complete and award points now
        if (collection.status !== 'completed') {
          collection.status = 'completed';
          try {
            const User = require('../models/userModel');
            const user = await User.findById(collection.userId);
            if (user) {
              user.points = (user.points || 0) + Number(collection.totalPoints || 0);
              await user.save();
              try {
                const Notification = require('../models/notificationModel');
                const notif = new Notification({ type: 'collection_approved', collectionId: collection._id, userId: collection.userId, message: `Yêu cầu thu gom của bạn đã được duyệt. Bạn nhận ${collection.totalPoints || 0} điểm.`, meta: { points: collection.totalPoints || 0 } });
                await notif.save();
              } catch (nerr) { console.warn('save notification failed', nerr); }
            }
          } catch (e) {
            console.error('Error awarding points on admin approval', e);
          }
        }
        await collection.save();
        return res.json({ message: 'Admin approved', collection });
      } catch (err) {
        console.error('admin.adminApproveCollection error', err);
        return res.status(500).json({ message: 'Server error' });
      }
    }

  // POST /api/admin/vouchers
  async createVoucher(req, res) {
    try {
      const { businessId, title, description, expiry, quantity, status, images, pointsRequired } = req.body;
      if (!title) return res.status(400).json({ message: 'Missing title' });
      let imgs = [];
      if (Array.isArray(images)) imgs = images;
      else if (typeof images === 'string' && images.trim()) imgs = images.split(',').map(s => s.trim()).filter(Boolean);
      const v = new Voucher({ businessId: businessId || undefined, title, description, expiry: expiry ? new Date(expiry) : undefined, images: imgs, quantity: Number(quantity) || 0, pointsRequired: Number(pointsRequired) || 0, status: status || 'active' });
      await v.save();
      return res.status(201).json({ voucher: v.toObject() });
    } catch (err) {
      console.error('admin.createVoucher error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // PUT /api/admin/vouchers/:id
  async updateVoucher(req, res) {
    try {
      const { id } = req.params;
      const updates = req.body;
      const voucher = await Voucher.findById(id);
      if (!voucher) return res.status(404).json({ message: 'Voucher not found' });
      if (typeof updates.title !== 'undefined') voucher.title = updates.title;
      if (typeof updates.description !== 'undefined') voucher.description = updates.description;
      if (typeof updates.expiry !== 'undefined') voucher.expiry = updates.expiry ? new Date(updates.expiry) : undefined;
      if (typeof updates.images !== 'undefined') {
        if (Array.isArray(updates.images)) voucher.images = updates.images;
        else if (typeof updates.images === 'string') voucher.images = updates.images.split(',').map(s => s.trim()).filter(Boolean);
      }
      if (typeof updates.quantity !== 'undefined') voucher.quantity = Number(updates.quantity) || 0;
      if (typeof updates.pointsRequired !== 'undefined') voucher.pointsRequired = Number(updates.pointsRequired) || 0;
      if (typeof updates.status !== 'undefined') voucher.status = updates.status;
      if (typeof updates.businessId !== 'undefined') voucher.businessId = updates.businessId || undefined;
      await voucher.save();
      return res.json({ voucher: voucher.toObject() });
    } catch (err) {
      console.error('admin.updateVoucher error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // DELETE /api/admin/vouchers/:id
  async deleteVoucher(req, res) {
    try {
      const { id } = req.params;
      const v = await Voucher.findByIdAndDelete(id);
      if (!v) return res.status(404).json({ message: 'Voucher not found' });
      return res.json({ message: 'Voucher deleted' });
    } catch (err) {
      console.error('admin.deleteVoucher error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/admin/notifications
  async listNotifications(req, res) {
    try {
      const Notification = require('../models/notificationModel');
      const q = {};
      if (req.query.unread === 'true') q.read = false;
      const items = await Notification.find(q).sort({ createdAt: -1 }).limit(200).lean();
      return res.json({ items });
    } catch (err) {
      console.error('admin.listNotifications error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // POST /api/admin/notifications/:id/read
  async markNotificationRead(req, res) {
    try {
      const { id } = req.params;
      const Notification = require('../models/notificationModel');
      const n = await Notification.findById(id);
      if (!n) return res.status(404).json({ message: 'Notification not found' });
      n.read = true;
      await n.save();
      return res.json({ message: 'Marked read', notification: n });
    } catch (err) {
      console.error('admin.markNotificationRead error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/admin/recent-collections (10 lượt thu gom pin gần nhất)
  async recentCollections(req, res) {
    try {
      const collections = await require('../models/collectionModel')
        .find({})
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('userId', 'name email');
      // flatten items, mỗi collection có thể có nhiều items với loại pin khác nhau
      const rows = [];
      collections.forEach(col => {
        (col.items || []).forEach(item => {
          rows.push({
            user: col.userId?.name || col.userId?.email || '',
            pinType: item.pinType,
            quantity: item.quantity,
            points: item.points,
            date: col.createdAt,
          });
        });
      });
      // Sắp xếp lại theo ngày mới nhất, chỉ lấy 10 dòng đầu (có thể vừa đủ hoặc ít hơn nếu dữ liệu flatten > 10)
      rows.sort((a, b) => new Date(b.date) - new Date(a.date));
      res.json({ items: rows.slice(0, 10) });
    } catch (err) {
      console.error('admin.recentCollections error', err);
      res.status(500).json({ message: 'Server error' });
    }
  }
}

module.exports = new AdminController();
