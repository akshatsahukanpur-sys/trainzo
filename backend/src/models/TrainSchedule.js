const mongoose = require('mongoose');

const routeStopSchema = new mongoose.Schema({
  station: String,
  code: String,
  day: Number,
  arr: String,
  dep: String,
  halt: String,
  dist: Number,
}, { _id: false });

const trainScheduleSchema = new mongoose.Schema({
  trainNumber: { type: String, required: true, unique: true, index: true },
  trainName: { type: String, required: true },
  type: { type: String, default: 'express', enum: ['express', 'mail'] },
  fromCode: { type: String, required: true },
  toCode: { type: String, required: true },
  departure: String,
  arrival: String,
  duration: String,
  runDays: { type: [Boolean], required: true },
  classes: { type: [String], required: true },
  route: { type: [routeStopSchema], required: true },
}, { timestamps: true });

trainScheduleSchema.index({ fromCode: 1, toCode: 1 });
trainScheduleSchema.index({ trainName: 'text' });

module.exports = mongoose.model('TrainSchedule', trainScheduleSchema);
