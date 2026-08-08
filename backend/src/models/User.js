const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true });

userSchema.methods.toJSON = function () {
  return { id: this._id, email: this.email, name: this.name, createdAt: this.createdAt };
};

module.exports = mongoose.model('User', userSchema);
