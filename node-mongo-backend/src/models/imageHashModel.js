const mongoose = require('mongoose');

const imageHashSchema = new mongoose.Schema({
  hash: {
    type: String,
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true,
  },
  fileName: {
    type: String,
    default: null,
  },
  detections: {
    type: Array,
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Create compound unique index: hash + userId (each user can have unique images, but not duplicate same image)
imageHashSchema.index({ hash: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('ImageHash', imageHashSchema);
