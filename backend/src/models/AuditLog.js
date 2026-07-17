const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null for system/worker events
    action: { type: String, required: true }, // e.g. "post.scheduled", "post.publish.failed"
    target: { type: String, default: null }, // e.g. postId
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
