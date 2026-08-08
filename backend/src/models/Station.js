const mongoose = require('mongoose');

const stationSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  name: { type: String, required: true, trim: true },
}, { timestamps: true });

stationSchema.index({ name: 1 });

module.exports = mongoose.model('Station', stationSchema);
