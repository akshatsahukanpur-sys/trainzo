const mongoose = require('mongoose');

const savedTrainSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  trainNumber: { type: String, required: true },
}, { timestamps: true });

savedTrainSchema.index({ userId: 1, trainNumber: 1 }, { unique: true });

module.exports = mongoose.model('SavedTrain', savedTrainSchema);
