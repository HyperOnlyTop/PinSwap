const request = require('supertest');
const mongoose = require('mongoose');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Mock dependencies
jest.mock('child_process');

describe('Image Hash Duplicate Detection System', () => {
  let app;
  let ImageHash;
  let User;
  let testUserId;
  let authToken;

  beforeAll(async () => {
    // Setup test app and db
    app = require('../index');
    ImageHash = require('../models/imageHashModel');
    User = require('../models/userModel');
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  describe('Image Hash Generation', () => {
    it('should generate consistent SHA256 hash', () => {
      const buffer = Buffer.from('test image data');
      const hash1 = crypto.createHash('sha256').update(buffer).digest('hex');
      const hash2 = crypto.createHash('sha256').update(buffer).digest('hex');
      expect(hash1).toBe(hash2);
    });

    it('should generate different hash for different data', () => {
      const hash1 = crypto.createHash('sha256').update('data1').digest('hex');
      const hash2 = crypto.createHash('sha256').update('data2').digest('hex');
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('POST /api/scan/pin', () => {
    it('should detect duplicate image and return error', async () => {
      // Create a test image file
      const testImagePath = path.join(__dirname, 'test-image.jpg');
      const testBuffer = Buffer.from('test image data');
      fs.writeFileSync(testImagePath, testBuffer);

      // Create existing hash
      const imageHash = crypto.createHash('sha256').update(testBuffer).digest('hex');
      await ImageHash.create({
        hash: imageHash,
        userId: testUserId,
        fileName: 'existing-image.jpg',
        detections: [],
      });

      // Try to upload same image
      const response = await request(app)
        .post('/api/scan/pin')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('image', testImagePath);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Ảnh đã từng được sử dụng');
      expect(response.body.used).toBe(true);

      // Cleanup
      fs.unlinkSync(testImagePath);
    });

    it('should save new image hash on successful detection', async () => {
      const imageHashService = require('../services/imageHashService');
      const testBuffer = Buffer.from('unique test image data');
      
      const hash = imageHashService.generateImageHash(testBuffer);
      const saved = await imageHashService.saveImageHash(
        hash,
        testUserId,
        'test-image.jpg',
        [{ class: 'pin', confidence: 0.95 }]
      );

      expect(saved.hash).toBe(hash);
      expect(saved.userId.toString()).toBe(testUserId.toString());
      expect(saved.fileName).toBe('test-image.jpg');
    });
  });

  describe('GET /api/scan/image-history', () => {
    it('should return user image history', async () => {
      const response = await request(app)
        .get('/api/scan/image-history')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.total).toBeGreaterThanOrEqual(0);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/scan/image-history');

      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/scan/image-stats', () => {
    it('should return image statistics', async () => {
      const response = await request(app)
        .get('/api/scan/image-stats')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.stats.totalScans).toBeGreaterThanOrEqual(0);
      expect(response.body.stats.recentScans).toBeGreaterThanOrEqual(0);
      expect(Array.isArray(response.body.recentHistory)).toBe(true);
    });
  });

  describe('ImageHashModel', () => {
    it('should enforce unique hash constraint', async () => {
      const hash = crypto.randomBytes(32).toString('hex');
      
      await ImageHash.create({
        hash,
        userId: testUserId,
        fileName: 'image1.jpg',
      });

      // Try to create duplicate
      await expect(
        ImageHash.create({
          hash,
          userId: testUserId,
          fileName: 'image2.jpg',
        })
      ).rejects.toThrow();
    });

    it('should have hash index for fast lookup', async () => {
      const indexes = await ImageHash.collection.getIndexes();
      expect(indexes).toHaveProperty('hash_1');
    });
  });

  describe('imageHashService', () => {
    const imageHashService = require('../services/imageHashService');

    it('should check if hash exists', async () => {
      const testBuffer = Buffer.from('service test data');
      const hash = imageHashService.generateImageHash(testBuffer);

      await imageHashService.saveImageHash(
        hash,
        testUserId,
        'service-test.jpg'
      );

      const existing = await imageHashService.checkImageHashExists(hash);
      expect(existing).not.toBeNull();
      expect(existing.hash).toBe(hash);
    });

    it('should get user image count', async () => {
      const count = await imageHashService.getUserImageCount(testUserId);
      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThanOrEqual(0);
    });

    it('should get user image history', async () => {
      const history = await imageHashService.getUserImageHistory(testUserId);
      expect(Array.isArray(history)).toBe(true);
    });
  });
});
