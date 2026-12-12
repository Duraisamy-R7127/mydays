const mongoose = require('mongoose');

const pinConfigSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    pinHash: { type: String, required: true },
    envDigest: { type: String, default: '0730' },
    envDigest: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PinConfig', pinConfigSchema);
