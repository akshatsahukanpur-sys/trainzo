const mongoose = require('mongoose');

const trainRouteStationSchema = new mongoose.Schema({
  trainNumber: { type: String, required: true, index: true },
  stopIndex: { type: Number, required: true },
  stationCode: { type: String, required: true, index: true },
  stationName: { type: String, required: true },
  stationNameLower: { type: String, required: true, index: true },
  arr: String,
  dep: String,
}, { timestamps: true });

trainRouteStationSchema.index({ trainNumber: 1, stationCode: 1 });

module.exports = mongoose.model('TrainRouteStation', trainRouteStationSchema);
