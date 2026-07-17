const mongoose = require('mongoose');

const socialAccountSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    provider: { type: String, enum: ['twitter', 'instagram', 'linkedin'], required: true },
    handle: { type: String, required: true },
    // Simulated OAuth token — a real integration would store an encrypted access/refresh token here.
    mockAccessToken: { type: String, required: true },
    connectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['connected', 'revoked'], default: 'connected' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SocialAccount', socialAccountSchema);
