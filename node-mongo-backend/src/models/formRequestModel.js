const mongoose = require('mongoose');

const formRequestSchema = new mongoose.Schema({
  type: { type: String, enum: ['location', 'voucher', 'news'], required: true },
  data: { type: Object, required: true },
  contact: {
    name: { type: String },
    email: { type: String },
    phone: { type: String }
  },
  status: { type: String, enum: ['pending','reviewed','rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

formRequestSchema.set('toJSON', { transform: (doc, ret) => { delete ret.__v; return ret; } });

module.exports = mongoose.model('FormRequest', formRequestSchema);
