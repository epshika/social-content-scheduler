const express = require('express');
const crypto = require('crypto');
const Workspace = require('../models/Workspace');
const { Membership } = require('../models/Membership');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { requireAuth } = require('../middleware/auth');
const { requireWorkspaceRole } = require('../middleware/rbac');

const router = express.Router();
router.use(requireAuth);

function slugify(name) {
  return `${name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomBytes(3).toString('hex')}`;
}

// Create a workspace. Creator becomes owner.
router.post('/', async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });

    const workspace = await Workspace.create({ name, slug: slugify(name), owner: req.user._id });
    await Membership.create({ workspace: workspace._id, user: req.user._id, role: 'owner', status: 'active' });
    await AuditLog.create({ workspace: workspace._id, actor: req.user._id, action: 'workspace.created' });

    res.status(201).json({ workspace });
  } catch (err) {
    next(err);
  }
});

// List workspaces the caller belongs to.
router.get('/', async (req, res, next) => {
  try {
    const memberships = await Membership.find({ user: req.user._id, status: 'active' }).populate('workspace');
    res.json({ workspaces: memberships.map((m) => ({ ...m.workspace.toObject(), role: m.role })) });
  } catch (err) {
    next(err);
  }
});

// Invite a teammate by email. Member-or-above required; only admin/owner can invite.
router.post('/:workspaceId/invite', requireWorkspaceRole('admin'), async (req, res, next) => {
  try {
    const { email, role = 'member' } = req.body;
    if (!email) return res.status(400).json({ error: 'email is required' });
    if (!['admin', 'member', 'viewer'].includes(role)) {
      return res.status(400).json({ error: 'role must be admin, member, or viewer' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });

    const membership = await Membership.findOneAndUpdate(
      { workspace: req.params.workspaceId, invitedEmail: email.toLowerCase() },
      {
        workspace: req.params.workspaceId,
        user: existingUser ? existingUser._id : undefined,
        invitedEmail: email.toLowerCase(),
        role,
        status: existingUser ? 'active' : 'invited',
      },
      { upsert: true, new: true }
    );

    await AuditLog.create({
      workspace: req.params.workspaceId,
      actor: req.user._id,
      action: 'workspace.invite.sent',
      meta: { email, role },
    });

    res.status(201).json({ membership });
  } catch (err) {
    next(err);
  }
});

// List members of a workspace.
router.get('/:workspaceId/members', requireWorkspaceRole('viewer'), async (req, res, next) => {
  try {
    const members = await Membership.find({ workspace: req.params.workspaceId }).populate('user', 'name email');
    res.json({ members });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
