const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: null },
  completed: { type: Boolean, default: false },
}, { timestamps: true });

itemSchema.methods.toJSON = function () {
  return {
    id: this._id,
    userId: this.userId,
    title: this.title,
    description: this.description,
    completed: this.completed,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('Item', itemSchema);
