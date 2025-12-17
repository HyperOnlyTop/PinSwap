const ImageHash = require('../models/imageHashModel');
const User = require('../models/userModel');

/**
 * Admin: Get all duplicate detected images
 */
exports.getAllImageHashes = async (req, res) => {
  try {
    const { page = 1, limit = 20, sortBy = 'createdAt' } = req.query;
    const skip = (page - 1) * limit;

    const hashes = await ImageHash.find()
      .populate('userId', 'name email')
      .sort({ [sortBy]: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await ImageHash.countDocuments();

    return res.json({
      success: true,
      data: hashes,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('getAllImageHashes error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};

/**
 * Admin: Get statistics about duplicate detection
 */
exports.getDuplicateStats = async (req, res) => {
  try {
    const totalScans = await ImageHash.countDocuments();
    const uniqueUsers = await ImageHash.distinct('userId');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayScans = await ImageHash.countDocuments({
      createdAt: { $gte: today },
    });

    const userStats = await ImageHash.aggregate([
      {
        $group: {
          _id: '$userId',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    // Get top users
    const topUsers = await Promise.all(
      userStats.map(async (stat) => {
        const user = await User.findById(stat._id).select('name email');
        return {
          userId: stat._id,
          userName: user?.name,
          userEmail: user?.email,
          scanCount: stat.count,
        };
      })
    );

    return res.json({
      success: true,
      stats: {
        totalScans,
        uniqueUsers: uniqueUsers.length,
        todayScans,
        topUsers,
        avgScansPerUser: Math.round(totalScans / uniqueUsers.length),
      },
    });
  } catch (err) {
    console.error('getDuplicateStats error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};

/**
 * Admin: Clear old image hash records (older than N days)
 */
exports.cleanupOldHashes = async (req, res) => {
  try {
    const { days = 90 } = req.body;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const result = await ImageHash.deleteMany({
      createdAt: { $lt: cutoffDate },
    });

    return res.json({
      success: true,
      message: `Deleted ${result.deletedCount} records older than ${days} days`,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.error('cleanupOldHashes error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};

/**
 * Admin: Get user's duplicate uploads
 */
exports.getUserImageHashes = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const hashes = await ImageHash.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await ImageHash.countDocuments({ userId });

    return res.json({
      success: true,
      userId,
      data: hashes,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('getUserImageHashes error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};

/**
 * Admin: Delete specific image hash record
 */
exports.deleteImageHash = async (req, res) => {
  try {
    const { hashId } = req.params;

    const deleted = await ImageHash.findByIdAndDelete(hashId);
    if (!deleted) {
      return res.status(404).json({ error: 'Hash record not found' });
    }

    return res.json({
      success: true,
      message: 'Hash record deleted',
      deletedHash: deleted.hash,
    });
  } catch (err) {
    console.error('deleteImageHash error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};

/**
 * Admin: Export image hashes for analysis
 */
exports.exportImageHashes = async (req, res) => {
  try {
    const { format = 'json' } = req.query; // json, csv

    const hashes = await ImageHash.find()
      .populate('userId', 'name email')
      .lean();

    if (format === 'csv') {
      // Convert to CSV format
      const csv = [
        ['Hash', 'User Name', 'User Email', 'File Name', 'Detections Count', 'Created At'],
        ...hashes.map((h) => [
          h.hash,
          h.userId?.name || 'N/A',
          h.userId?.email || 'N/A',
          h.fileName || 'N/A',
          (h.detections && h.detections.length) || 0,
          h.createdAt?.toISOString() || 'N/A',
        ]),
      ]
        .map((row) => row.map((cell) => `"${cell}"`).join(','))
        .join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="image-hashes.csv"');
      return res.send(csv);
    }

    // Default: JSON format
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="image-hashes.json"');
    return res.json({
      success: true,
      total: hashes.length,
      data: hashes,
    });
  } catch (err) {
    console.error('exportImageHashes error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};
