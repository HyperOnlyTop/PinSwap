const Location = require('../models/locationModel');
const User = require('../models/userModel');
const Business = require('../models/businessModel');
const CheckIn = require('../models/checkInModel');
const crypto = require('crypto');
const QRCode = require('qrcode');
const nodeFetch = require('node-fetch');

class LocationController {
  // public list with optional type/status filters
  async list(req, res) {
    try {
      const { type, status } = req.query;
      const filter = {};
      if (type) filter.type = type;
      if (status) filter.status = status;
      const locations = await Location.find(filter).sort({ createdAt: -1 }).lean();

      // Aggregate collection totals grouped by location (collection.location holds location id as string)
      const Collection = require('../models/collectionModel');
      const locIds = locations.map(l => l._id.toString());
      let totals = [];
      if (locIds.length > 0) {
        totals = await Collection.aggregate([
          { $match: { location: { $in: locIds } } },
          { $unwind: { path: '$items', preserveNullAndEmptyArrays: false } },
          { $group: { _id: '$location', totalQuantity: { $sum: '$items.quantity' } } }
        ]);
      }

      const totalsMap = totals.reduce((acc, t) => { acc[t._id] = t.totalQuantity; return acc; }, {});

      const out = locations.map(l => ({
        ...l,
        pinCount: (l.pinCount || 0) + (totalsMap[l._id.toString()] || 0)
      }));

      return res.json(out);
    } catch (err) {
      console.error('location.list error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  async get(req, res) {
    try {
      const { id } = req.params;
      const item = await Location.findById(id);
      if (!item) return res.status(404).json({ message: 'Not found' });
      return res.json(item);
    } catch (err) {
      console.error('location.get error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // Serve QR code PNG for a given location id
  async qrImage(req, res) {
    try {
      const { id } = req.params;
      const size = parseInt(req.query.size) || 300;
      const location = await Location.findById(id);
      if (!location) return res.status(404).json({ message: 'Location not found' });

      // If location doesn't have QR code, generate one in format COLLECTPOINT-XXX
      if (!location.qrCode) {
        const existingLocations = await Location.find({ qrCode: { $regex: /^COLLECTPOINT-/ } })
          .sort({ qrCode: -1 })
          .limit(1);
        
        let nextNumber = 1;
        if (existingLocations.length > 0 && existingLocations[0].qrCode) {
          const match = existingLocations[0].qrCode.match(/COLLECTPOINT-(\d+)/);
          if (match) {
            nextNumber = parseInt(match[1], 10) + 1;
          }
        }
        
        location.qrCode = `COLLECTPOINT-${String(nextNumber).padStart(3, '0')}`;
        await location.save();
      }

      // Generate PNG data URL for the QR content (we encode the raw qrCode string)
      const dataUrl = await QRCode.toDataURL(location.qrCode, { width: size });
      const base64 = dataUrl.split(',')[1];
      const img = Buffer.from(base64, 'base64');
      res.set('Content-Type', 'image/png');
      return res.send(img);
    } catch (err) {
      console.error('location.qrImage error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // Reverse geocode proxy to avoid client-side CORS and to set proper headers
  async reverseGeocode(req, res) {
    try {
      const { lat, lon } = req.query;
      if (!lat || !lon) return res.status(400).json({ message: 'Missing lat/lon' });
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1`;

      const response = await nodeFetch(url, {
        headers: {
          'User-Agent': 'PinSwap/1.0 (+https://yourdomain.example)',
          'Accept-Language': 'vi'
        },
        timeout: 10000
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        return res.status(502).json({ message: 'Reverse geocode failed', detail: text });
      }

      const data = await response.json();
      return res.json(data);
    } catch (err) {
      console.error('reverseGeocode error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // create (admin or business owning user)
  async create(req, res) {
    try {
      const { businessId: bodyBusinessId, name, address, latitude, longitude, openHours, type } = req.body;
      if (!name || latitude == null || longitude == null) return res.status(400).json({ message: 'Missing required fields: name/latitude/longitude' });

      // If requester is business user, associate location with their business automatically
      let businessId = bodyBusinessId || null;
      if (req.userId) {
        const requester = await User.findById(req.userId);
        if (requester && requester.role === 'business') {
          const biz = await Business.findOne({ userId: requester._id });
          if (!biz) return res.status(403).json({ message: 'Business account not found for this user' });
          businessId = biz._id;
        } else if (requester && requester.role !== 'admin' && !businessId) {
          // non-admin non-business users cannot create locations
          return res.status(403).json({ message: 'Forbidden' });
        }
      }

      const location = new Location({ businessId, name, address, latitude, longitude, openHours, type });
      
      // Generate unique QR code in format COLLECTPOINT-XXX
      // Find the highest existing number to generate next sequential code
      const existingLocations = await Location.find({ qrCode: { $regex: /^COLLECTPOINT-/ } })
        .sort({ qrCode: -1 })
        .limit(1);
      
      let nextNumber = 1;
      if (existingLocations.length > 0 && existingLocations[0].qrCode) {
        const match = existingLocations[0].qrCode.match(/COLLECTPOINT-(\d+)/);
        if (match) {
          nextNumber = parseInt(match[1], 10) + 1;
        }
      }
      
      location.qrCode = `COLLECTPOINT-${String(nextNumber).padStart(3, '0')}`;
      
      await location.save();
      return res.status(201).json(location);
    } catch (err) {
      console.error('location.create error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // update (admin or owning business)
  async update(req, res) {
    try {
      const { id } = req.params;
      const updates = req.body;
      const item = await Location.findById(id);
      if (!item) return res.status(404).json({ message: 'Not found' });

      // Authorization: admin can update any; business owner can update their own
      if (req.userId) {
        const requester = await User.findById(req.userId);
        if (!requester) return res.status(403).json({ message: 'Forbidden' });
        if (requester.role !== 'admin') {
          if (requester.role === 'business') {
            const biz = await Business.findOne({ userId: requester._id });
            if (!biz || !item.businessId || item.businessId.toString() !== biz._id.toString()) {
              return res.status(403).json({ message: 'Forbidden' });
            }
          } else {
            return res.status(403).json({ message: 'Forbidden' });
          }
        }
      } else {
        return res.status(403).json({ message: 'Forbidden' });
      }

      const updated = await Location.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
      return res.json(updated);
    } catch (err) {
      console.error('location.update error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // soft-delete or delete (admin or owning business)
  async remove(req, res) {
    try {
      const { id } = req.params;
      const item = await Location.findById(id);
      if (!item) return res.status(404).json({ message: 'Not found' });

      let requester = null;
      if (req.userId) {
        requester = await User.findById(req.userId);
        if (!requester) return res.status(403).json({ message: 'Forbidden' });
        if (requester.role !== 'admin') {
          if (requester.role === 'business') {
            const biz = await Business.findOne({ userId: requester._id });
            if (!biz || !item.businessId || item.businessId.toString() !== biz._id.toString()) {
              return res.status(403).json({ message: 'Forbidden' });
            }
          } else {
            return res.status(403).json({ message: 'Forbidden' });
          }
        }
      } else {
        return res.status(403).json({ message: 'Forbidden' });
      }

      // If requester is admin, perform hard delete from DB so it disappears from map; otherwise soft-delete
      let deleted;
      if (requester && requester.role === 'admin') {
        deleted = await Location.findByIdAndDelete(id);
      } else {
        deleted = await Location.findByIdAndUpdate(id, { status: 'deleted' }, { new: true });
      }
      return res.json({ message: 'Deleted', item: deleted });
    } catch (err) {
      console.error('location.remove error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // Check-in with QR code to earn points
  async checkIn(req, res) {
    try {
      const { qrCode } = req.body;
      const userId = req.userId;

      if (!qrCode) {
        return res.status(400).json({ message: 'QR code is required' });
      }

      // Find location by QR code
      const location = await Location.findOne({ qrCode, status: 'active' });
      if (!location) {
        return res.status(404).json({ message: 'Invalid QR code or location not found' });
      }

      // Check if user already checked in today at this location
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const existingCheckIn = await CheckIn.findOne({
        userId,
        locationId: location._id,
        checkInTime: { $gte: today, $lt: tomorrow }
      });

      if (existingCheckIn) {
        return res.status(400).json({ 
          message: 'Bạn đã check-in tại địa điểm này hôm nay rồi',
          alreadyCheckedIn: true
        });
      }

      // Award points to user (default 20)
      const pointsToAward = location.pointsReward || 20;
      const user = await User.findByIdAndUpdate(
        userId,
        { $inc: { points: pointsToAward } },
        { new: true }
      );

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Create check-in record
      const checkIn = new CheckIn({
        userId,
        locationId: location._id,
        pointsEarned: pointsToAward
      });
      await checkIn.save();

      // Increment location pinCount by 1 for this check-in
      try {
        await Location.findByIdAndUpdate(location._id, { $inc: { pinCount: 1 } });
      } catch (e) {
        console.warn('Failed to increment pinCount for location', location._id, e);
      }

      return res.json({
        success: true,
        message: `Check-in thành công! Bạn nhận được ${pointsToAward} điểm`,
        pointsEarned: pointsToAward,
        totalPoints: user.points,
        location: {
          name: location.name,
          address: location.address
        },
        checkIn
      });
    } catch (err) {
      console.error('location.checkIn error', err);
      return res.status(500).json({ message: 'Server error', error: err.message });
    }
  }

  // Increment pin count for a location (called when a user who recently checked-in submits collected pins)
  async addPins(req, res) {
    try {
      const { id } = req.params;
      const { pins } = req.body;
      const userId = req.userId;

      if (!userId) return res.status(403).json({ message: 'Authentication required' });
      const add = parseInt(pins, 10);
      if (!add || add <= 0) return res.status(400).json({ message: 'Invalid pins value' });

      // Verify user has a recent check-in at this location (within 30 minutes)
      const recentWindowMs = 1000 * 60 * 30; // 30 minutes
      const cutoff = new Date(Date.now() - recentWindowMs);
      const recent = await CheckIn.findOne({ userId, locationId: id, checkInTime: { $gte: cutoff } });
      if (!recent) {
        return res.status(403).json({ message: 'Bạn chưa check-in gần đây tại địa điểm này' });
      }

      const updated = await Location.findByIdAndUpdate(id, { $inc: { pinCount: add } }, { new: true });
      if (!updated) return res.status(404).json({ message: 'Location not found' });

      return res.json({ success: true, location: updated });
    } catch (err) {
      console.error('location.addPins error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // Get user's check-in history
  async getCheckInHistory(req, res) {
    try {
      const userId = req.userId;
      const { limit = 20, skip = 0 } = req.query;

      const checkIns = await CheckIn.find({ userId })
        .populate('locationId', 'name address type')
        .sort({ checkInTime: -1 })
        .limit(parseInt(limit))
        .skip(parseInt(skip));

      const total = await CheckIn.countDocuments({ userId });

      return res.json({
        checkIns,
        total,
        hasMore: total > parseInt(skip) + parseInt(limit)
      });
    } catch (err) {
      console.error('location.getCheckInHistory error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }
}

module.exports = new LocationController();
