const mongoose = require('mongoose');

async function dropConflictingIndex() {
  try {
    await mongoose.connect('mongodb://localhost:27017/PinSwap');
    console.log('✅ Connected to MongoDB');

    const collection = mongoose.connection.collection('imagehashes');
    
    // Get all indexes
    const indexes = await collection.getIndexes();
    console.log('Current indexes:', Object.keys(indexes));

    // Drop the problematic unique index on just 'hash'
    try {
      await collection.dropIndex('hash_1');
      console.log('✅ Dropped hash_1 unique index');
    } catch (e) {
      console.log('ℹ️ hash_1 index does not exist or already dropped');
    }

    // Check final indexes
    const finalIndexes = await collection.getIndexes();
    console.log('Final indexes:', Object.keys(finalIndexes));

    await mongoose.connection.close();
    console.log('✅ Done!');
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

dropConflictingIndex();
