const mongoose = require('mongoose');

const userHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  query: { type: String, required: true, maxlength: 200 },
  type: { type: String, default: 'search' },
}, { timestamps: true });

userHistorySchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('UserHistory', userHistorySchema);
