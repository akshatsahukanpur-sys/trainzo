const mongoose = require('mongoose');

const liveStatusCacheSchema = new mongoose.Schema({
  trainNumber: { type: String, required: true, unique: true },
  status: { type: String, required: true },
  statusText: { type: String, required: true },
  current: { type: mongoose.Schema.Types.Mixed, required: true },
  route: { type: mongoose.Schema.Types.Mixed, required: true },
  fetchedAt: { type: Number, required: true },
}, { timestamps: true });

module.exports = mongoose.model('LiveStatusCache', liveStatusCacheSchema);
