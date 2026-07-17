const mongoose = require('mongoose');

const ROLES = ['owner', 'admin', 'member', 'viewer'];

const membershipSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: ROLES, default: 'member' },
    invitedEmail: { type: String, default: null }, // set while invite is pending (user not yet created/joined)
    status: { type: String, enum: ['active', 'invited'], default: 'active' },
  },
  { timestamps: true }
);

membershipSchema.index({ workspace: 1, user: 1 }, { unique: true, sparse: true });

module.exports = { Membership: mongoose.model('Membership', membershipSchema), ROLES };
