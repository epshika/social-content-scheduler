const express = require('express');
const Post = require('../models/Post');
const SocialAccount = require('../models/SocialAccount');
const AuditLog = require('../models/AuditLog');
const { requireAuth } = require('../middleware/auth');
const { requireWorkspaceRole } = require('../middleware/rbac');
const { enqueuePublishJob } = require('../queues/publishQueue');

const router = express.Router();
router.use(requireAuth);

// Create a post as a draft.
router.post('/:workspaceId', requireWorkspaceRole('member'), async (req, res, next) => {
  try {
    const { content, mediaUrl, accountIds = [], scheduledFor } = req.body;
    if (!content) return res.status(400).json({ error: 'content is required' });
    if (!scheduledFor) return res.status(400).json({ error: 'scheduledFor is required' });

    const accounts = await SocialAccount.find({
      _id: { $in: accountIds },
      workspace: req.params.workspaceId,
      status: 'connected',
    });
    if (accountIds.length && accounts.length !== accountIds.length) {
      return res.status(400).json({ error: 'One or more accounts are invalid for this workspace' });
    }

    const post = await Post.create({
      workspace: req.params.workspaceId,
      author: req.user._id,
      content,
      mediaUrl: mediaUrl || null,
      scheduledFor,
      targets: accounts.map((a) => ({ account: a._id, status: 'pending' })),
      status: 'draft',
    });

    await AuditLog.create({ workspace: req.params.workspaceId, actor: req.user._id, action: 'post.created', target: post._id.toString() });

    res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
});

// Move a draft to scheduled — enqueues one publish job per target account.
router.post('/:workspaceId/:postId/schedule', requireWorkspaceRole('member'), async (req, res, next) => {
  try {
    const post = await Post.findOne({ _id: req.params.postId, workspace: req.params.workspaceId });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (!post.targets.length) return res.status(400).json({ error: 'Attach at least one connected account before scheduling' });

    const delayMs = new Date(post.scheduledFor).getTime() - Date.now();

    for (const target of post.targets) {
      target.status = 'queued';
      await enqueuePublishJob({ postId: post._id, accountId: target.account, delayMs });
    }
    post.status = 'scheduled';
    await post.save();

    await AuditLog.create({
      workspace: req.params.workspaceId,
      actor: req.user._id,
      action: 'post.scheduled',
      target: post._id.toString(),
      meta: { scheduledFor: post.scheduledFor, targetCount: post.targets.length },
    });

    res.json({ post });
  } catch (err) {
    next(err);
  }
});

// List posts for a workspace, optionally filtered by status.
router.get('/:workspaceId', requireWorkspaceRole('viewer'), async (req, res, next) => {
  try {
    const filter = { workspace: req.params.workspaceId };
    if (req.query.status) filter.status = req.query.status;

    const posts = await Post.find(filter)
      .sort({ scheduledFor: 1 })
      .populate('targets.account', 'provider handle')
      .populate('author', 'name');

    res.json({ posts });
  } catch (err) {
    next(err);
  }
});

router.get('/:workspaceId/:postId', requireWorkspaceRole('viewer'), async (req, res, next) => {
  try {
    const post = await Post.findOne({ _id: req.params.postId, workspace: req.params.workspaceId })
      .populate('targets.account', 'provider handle')
      .populate('author', 'name');
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

// Delete a draft (scheduled/published posts should be cancelled via the queue instead).
router.delete('/:workspaceId/:postId', requireWorkspaceRole('member'), async (req, res, next) => {
  try {
    const post = await Post.findOne({ _id: req.params.postId, workspace: req.params.workspaceId });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.status !== 'draft') return res.status(400).json({ error: 'Only draft posts can be deleted directly' });

    await post.deleteOne();
    await AuditLog.create({ workspace: req.params.workspaceId, actor: req.user._id, action: 'post.deleted', target: req.params.postId });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
