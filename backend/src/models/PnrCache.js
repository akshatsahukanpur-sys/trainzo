const mongoose = require('mongoose');

const pnrCacheSchema = new mongoose.Schema({
  pnr: { type: String, required: true, unique: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  fetchedAt: { type: Number, required: true },
}, { timestamps: true });

module.exports = mongoose.model('PnrCache', pnrCacheSchema);
