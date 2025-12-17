const crypto = require('crypto');
const fs = require('fs');

/**
 * Hash utilities for image duplicate detection
 */

/**
 * Generate SHA256 hash from file path
 * @param {string} filePath - Path to file
 * @returns {string} SHA256 hash in hex format
 */
exports.hashFile = (filePath) => {
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
};

/**
 * Generate SHA256 hash from buffer
 * @param {Buffer} buffer - File buffer
 * @returns {string} SHA256 hash in hex format
 */
exports.hashBuffer = (buffer) => {
  return crypto.createHash('sha256').update(buffer).digest('hex');
};

/**
 * Generate SHA256 hash from string
 * @param {string} str - String to hash
 * @returns {string} SHA256 hash in hex format
 */
exports.hashString = (str) => {
  return crypto.createHash('sha256').update(str).digest('hex');
};

/**
 * Generate pHash for perceptual hashing (future enhancement)
 * For detecting similar/resized images
 * @param {Buffer} buffer - Image buffer
 * @returns {Promise<string>} pHash value
 */
exports.generatePHash = async (buffer) => {
  // Future implementation with sharp or jimp
  // For now, returns empty
  return null;
};

/**
 * Compare two hashes
 * @param {string} hash1 - First hash
 * @param {string} hash2 - Second hash
 * @returns {boolean} True if hashes match
 */
exports.compareHashes = (hash1, hash2) => {
  return crypto.timingSafeEqual(Buffer.from(hash1), Buffer.from(hash2));
};

/**
 * Calculate hamming distance between two hashes (for pHash)
 * @param {string} hash1 - First hash
 * @param {string} hash2 - Second hash
 * @returns {number} Hamming distance
 */
exports.hammingDistance = (hash1, hash2) => {
  if (hash1.length !== hash2.length) return -1;
  
  let distance = 0;
  for (let i = 0; i < hash1.length; i++) {
    if (hash1[i] !== hash2[i]) distance++;
  }
  return distance;
};
