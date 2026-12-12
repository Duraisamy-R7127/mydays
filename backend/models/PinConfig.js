const mongoose = require('mongoose');

const pinConfigSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    pinHash: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PinConfig', pinConfigSchema);
