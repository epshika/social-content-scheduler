const express = require('express');
const crypto = require('crypto');
const SocialAccount = require('../models/SocialAccount');
const AuditLog = require('../models/AuditLog');
const { requireAuth } = require('../middleware/auth');
const { requireWorkspaceRole } = require('../middleware/rbac');

const router = express.Router();
router.use(requireAuth);

/**
 * Simulates an OAuth "connect" handshake. A real integration would redirect
 * to the provider and exchange a code for a token; here we mint a mock
 * token so the rest of the publish pipeline (queue, worker, retries) can be
 * built and tested without real API credentials.
 */
router.post('/:workspaceId/connect', requireWorkspaceRole('admin'), async (req, res, next) => {
  try {
    const { provider, handle } = req.body;
    if (!provider || !handle) return res.status(400).json({ error: 'provider and handle are required' });
    if (!['twitter', 'instagram', 'linkedin'].includes(provider)) {
      return res.status(400).json({ error: 'Unsupported provider' });
    }

    const account = await SocialAccount.create({
      workspace: req.params.workspaceId,
      provider,
      handle,
      mockAccessToken: crypto.randomBytes(24).toString('hex'),
      connectedBy: req.user._id,
    });

    await AuditLog.create({
      workspace: req.params.workspaceId,
      actor: req.user._id,
      action: 'account.connected',
      meta: { provider, handle },
    });

    res.status(201).json({ account });
  } catch (err) {
    next(err);
  }
});

router.get('/:workspaceId', requireWorkspaceRole('viewer'), async (req, res, next) => {
  try {
    const accounts = await SocialAccount.find({ workspace: req.params.workspaceId, status: 'connected' });
    res.json({ accounts });
  } catch (err) {
    next(err);
  }
});

router.delete('/:workspaceId/:accountId', requireWorkspaceRole('admin'), async (req, res, next) => {
  try {
    await SocialAccount.findByIdAndUpdate(req.params.accountId, { status: 'revoked' });
    await AuditLog.create({ workspace: req.params.workspaceId, actor: req.user._id, action: 'account.revoked' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
