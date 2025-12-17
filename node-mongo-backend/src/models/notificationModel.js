const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  type: { type: String, required: true }, // e.g. 'manual_collection'
  collectionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Collection' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business' },
  recipients: [{ type: String }], // emails or userIds
  message: { type: String },
  meta: { type: mongoose.Schema.Types.Mixed },
  read: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Notification', NotificationSchema);
