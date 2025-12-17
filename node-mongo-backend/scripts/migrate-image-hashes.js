/**
 * Migration script to generate hashes for existing images
 * 
 * Usage: node migrate-image-hashes.js
 * 
 * This script:
 * 1. Finds all Collection records with scan method
 * 2. Generates hash for original image files if they still exist
 * 3. Creates ImageHash records
 * 4. Prevents duplicate processing
 */

require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const Collection = require('../src/models/collectionModel');
const ImageHash = require('../src/models/imageHashModel');
const User = require('../src/models/userModel');

const hashFile = (filePath) => {
  try {
    const fileBuffer = fs.readFileSync(filePath);
    return crypto.createHash('sha256').update(fileBuffer).digest('hex');
  } catch (err) {
    console.error(`Error hashing file ${filePath}:`, err.message);
    return null;
  }
};

const migrateImageHashes = async () => {
  try {
    console.log('🔄 Starting image hash migration...');

    // Connect to database
    const mongoUrl = process.env.MONGO_URL || 'mongodb://localhost:27017/pinswap';
    await mongoose.connect(mongoUrl, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Database connected');

    // Find all collections
    const collections = await Collection.find({ method: 'scan' });
    console.log(`📊 Found ${collections.length} scan collections`);

    const uploadsDir = path.join(__dirname, '../uploads/scans');
    let migrated = 0;
    let skipped = 0;
    let errors = 0;

    for (const collection of collections) {
      try {
        // Look for image file in uploads directory
        // Assuming file naming pattern or stored in collection
        const files = fs.readdirSync(uploadsDir);
        
        for (const file of files) {
          const filePath = path.join(uploadsDir, file);
          
          // Skip if not a file
          if (!fs.statSync(filePath).isFile()) continue;

          // Generate hash
          const hash = hashFile(filePath);
          if (!hash) {
            errors++;
            continue;
          }

          // Check if hash already exists
          const existing = await ImageHash.findOne({ hash });
          if (existing) {
            skipped++;
            continue;
          }

          // Create ImageHash record
          await ImageHash.create({
            hash,
            userId: collection.userId,
            fileName: file,
            detections: collection.items || [],
            createdAt: collection.createdAt,
          });

          migrated++;
          console.log(`✅ Migrated: ${file}`);
        }
      } catch (err) {
        console.error(`❌ Error processing collection ${collection._id}:`, err.message);
        errors++;
      }
    }

    console.log('\n📈 Migration Summary:');
    console.log(`✅ Migrated: ${migrated}`);
    console.log(`⏭️  Skipped (already exist): ${skipped}`);
    console.log(`❌ Errors: ${errors}`);

    // Verify database integrity
    const totalHashes = await ImageHash.countDocuments();
    console.log(`\n📊 Total ImageHash records in DB: ${totalHashes}`);

    await mongoose.connection.close();
    console.log('\n✅ Migration completed!');
  } catch (err) {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  }
};

// Run migration
migrateImageHashes();
