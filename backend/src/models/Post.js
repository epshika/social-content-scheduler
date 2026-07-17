const mongoose = require('mongoose');

// Each post can target several connected accounts. Every target succeeds or
// fails independently, since one worker job is enqueued per target.
const targetSchema = new mongoose.Schema(
  {
    account: { type: mongoose.Schema.Types.ObjectId, ref: 'SocialAccount', required: true },
    status: { type: String, enum: ['pending', 'queued', 'processing', 'published', 'failed'], default: 'pending' },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, default: null },
    publishedAt: { type: Date, default: null },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, maxlength: 2000 },
    mediaUrl: { type: String, default: null },
    targets: { type: [targetSchema], default: [] },
    scheduledFor: { type: Date, required: true },
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'publishing', 'published', 'failed'],
      default: 'draft',
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Post', postSchema);
