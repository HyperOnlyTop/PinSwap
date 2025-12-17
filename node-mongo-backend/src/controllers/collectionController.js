const Collection = require('../models/collectionModel');
const User = require('../models/userModel');
const Notification = require('../models/notificationModel');
const nodemailer = require('nodemailer');

class CollectionController {
  // create a new collection record and add points to user
  async create(req, res) {
    try {
      if (!req.userId) return res.status(401).json({ message: 'Unauthorized' });
      const { items, totalPoints, location, method, photos } = req.body;
      if (!items || !Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'Missing items' });

      // For manual/photo submissions, create as pending and do NOT award points yet.

      let status = 'completed';
      let businessApproved = true;
      let adminApproved = true;
      // Treat manual and scan submissions as pending and requiring approval
      if (method === 'manual' || method === 'scan') {
        status = 'pending';
        businessApproved = false;
        adminApproved = false;
      }

      const colData = {
        userId: req.userId,
        items,
        totalPoints: Number(totalPoints) || 0,
        location,
        method,
        status,
        photos: Array.isArray(photos) ? photos : (photos ? [photos] : []),
        businessApproved,
        adminApproved
      };
      // allow associating a business to manual or scan submissions (so scanned collections can be routed to a business)
      if ((method === 'manual' || method === 'scan') && req.body.businessId) {
        try { colData.businessId = req.body.businessId; } catch (e) { /* ignore invalid */ }
      }

      const col = new Collection(colData);
      await col.save();

      // If manual or scan, create notification records and try to send emails to admins and businesses
      if (method === 'manual' || method === 'scan') {
        try {
          const kind = method === 'scan' ? 'scan_collection' : 'manual_collection';
          const message = `${method === 'scan' ? 'Yêu cầu thu gom (quét)' : 'Yêu cầu thu gom thủ công'}: ${col.totalPoints || 0} điểm tại ${location || 'địa điểm không xác định'}`;
          const notif = new Notification({ type: kind, collectionId: col._id, userId: req.userId, businessId: col.businessId, message, meta: { location, totalPoints: col.totalPoints || 0 } });
          await notif.save();

          // gather recipient emails: admins and the specific business (if provided), else all verified businesses
          const admins = await require('../models/userModel').find({ role: 'admin' }).select('email').lean();
          const adminEmails = admins.map(a => a.email).filter(Boolean);

          let businessEmails = [];
          if (col.businessId) {
            const b = await require('../models/businessModel').findById(col.businessId).populate('userId', 'email').lean();
            if (b && b.userId && b.userId.email) businessEmails.push(b.userId.email);
          } else {
            const businesses = await require('../models/businessModel').find({ verified: true }).populate('userId', 'email').lean();
            businessEmails = businesses.map(b => (b.userId && b.userId.email) || null).filter(Boolean);
          }

          const recipients = Array.from(new Set([...adminEmails, ...businessEmails]));
          notif.recipients = recipients;
          await notif.save();

          const smtpHost = process.env.SMTP_HOST;
          if (smtpHost && recipients.length) {
            const transporter = nodemailer.createTransport({
              host: process.env.SMTP_HOST,
              port: Number(process.env.SMTP_PORT) || 587,
              secure: (process.env.SMTP_SECURE === 'true'),
              auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
            });

            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
            const approveUrl = `${frontendUrl}/admin?tab=manual-approval`;

            const mailOptions = {
              from: process.env.SMTP_FROM || 'no-reply@pinswap.local',
              to: recipients.join(','),
              subject: 'Yêu cầu thu gom thủ công cần duyệt',
              text: `${message}\n\nXem chi tiết và duyệt: ${approveUrl}`,
              html: `<p>${message}</p><p><a href="${approveUrl}">Mở dashboard duyệt</a></p>`
            };

            transporter.sendMail(mailOptions).catch(err => console.error('sendMail error', err));
          }
        } catch (notifErr) {
          console.error('create notification error', notifErr);
        }
      }

      // Only award points immediately if status is completed
      // Under single-approval policy, completion alone means points should be awarded.
      let pointsAfter = null;
      if (status === 'completed') {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });
        user.points = (user.points || 0) + Number(totalPoints || 0);
        await user.save();
        pointsAfter = user.points;
      }

      return res.status(201).json({ collection: col, points: pointsAfter });
    } catch (err) {
      console.error('collection.create error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // list collections for current user (or admin can list all)
  async list(req, res) {
    try {
      const filter = {};
      // scope to current user unless admin requests otherwise
      if (req.userId) filter.userId = req.userId;
      // optional method filter (scan/manual/qr)
      if (req.query.method) filter.method = req.query.method;

      const page = Math.max(Number(req.query.page) || 1, 1);
      const limit = Math.min(Number(req.query.limit) || 20, 200);
      const skip = (page - 1) * limit;

      const [items, total] = await Promise.all([
        Collection.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('businessId', 'name').lean(),
        Collection.countDocuments(filter)
      ]);

      return res.json({ items, total, page, limit });
    } catch (err) {
      console.error('collection.list error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/collections/location-stats?location=...
  async locationStats(req, res) {
    try {
      const locationQuery = req.query.location;
      if (!locationQuery) return res.status(400).json({ message: 'Missing location query' });
      const Collection = require('../models/collectionModel');

      // match completed collections where location text contains provided query (case-insensitive)
      const match = { status: 'completed', location: { $regex: locationQuery, $options: 'i' } };

      const totalCollections = await Collection.countDocuments(match);

      // sum quantities from items array
      const agg = await Collection.aggregate([
        { $match: match },
        { $unwind: { path: '$items', preserveNullAndEmptyArrays: true } },
        { $group: { _id: null, totalPins: { $sum: { $ifNull: [ '$items.quantity', 0 ] } }, totalPoints: { $sum: { $ifNull: [ '$items.points', 0 ] } } } }
      ]);

      const totals = (agg && agg[0]) || { totalPins: 0, totalPoints: 0 };
      return res.json({ totalCollections, totalPins: totals.totalPins || 0, totalPoints: totals.totalPoints || 0 });
    } catch (err) {
      console.error('collection.locationStats error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }
}

module.exports = new CollectionController();
