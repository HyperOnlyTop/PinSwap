const crypto = require('crypto');
const ImageHash = require('../models/imageHashModel');

/**
 * Generate SHA256 hash from file buffer
 * @param {Buffer} fileBuffer - File buffer
 * @returns {string} SHA256 hash in hex format
 */
exports.generateImageHash = (fileBuffer) => {
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
};

/**
 * Check if image hash already exists
 * @param {string} hash - Image hash
 * @returns {Promise<Object|null>} Existing hash record or null
 */
exports.checkImageHashExists = async (hash) => {
  return await ImageHash.findOne({ hash });
};

/**
 * Save image hash to database
 * @param {string} hash - Image hash
 * @param {string} userId - User ID
 * @param {string} fileName - Original file name
 * @param {Array} detections - Detection results
 * @returns {Promise<Object>} Saved hash record
 */
exports.saveImageHash = async (hash, userId, fileName, detections = []) => {
  try {
    const imageHashRecord = await ImageHash.create({
      hash,
      userId,
      fileName,
      detections,
    });
    return imageHashRecord;
  } catch (err) {
    console.error('Error saving image hash:', err);
    throw err;
  }
};

/**
 * Get user's image history
 * @param {string} userId - User ID
 * @returns {Promise<Array>} List of hashes uploaded by user
 */
exports.getUserImageHistory = async (userId) => {
  return await ImageHash.find({ userId }).sort({ createdAt: -1 });
};

/**
 * Get hash count by user
 * @param {string} userId - User ID
 * @returns {Promise<number>} Count of hashes uploaded
 */
exports.getUserImageCount = async (userId) => {
  return await ImageHash.countDocuments({ userId });
};

/**
 * Delete image hash record
 * @param {string} hashId - Image hash record ID
 * @returns {Promise<Object>} Delete result
 */
exports.deleteImageHashRecord = async (hashId) => {
  return await ImageHash.findByIdAndDelete(hashId);
};
