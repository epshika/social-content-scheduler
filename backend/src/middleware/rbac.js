const { Membership } = require('../models/Membership');

const ROLE_RANK = { viewer: 0, member: 1, admin: 2, owner: 3 };

/**
 * Loads the caller's membership for the workspace in the route params
 * (:workspaceId) and attaches it to req.membership. Optionally enforces a
 * minimum role. Deny-by-default: no membership -> 403.
 */
function requireWorkspaceRole(minRole = 'viewer') {
  return async function (req, res, next) {
    try {
      const workspaceId = req.params.workspaceId || req.body.workspaceId;
      if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });

      const membership = await Membership.findOne({
        workspace: workspaceId,
        user: req.user._id,
        status: 'active',
      });

      if (!membership) return res.status(403).json({ error: 'Not a member of this workspace' });

      if (ROLE_RANK[membership.role] < ROLE_RANK[minRole]) {
        return res.status(403).json({ error: `Requires ${minRole} role or higher` });
      }

      req.membership = membership;
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { requireWorkspaceRole, ROLE_RANK };
