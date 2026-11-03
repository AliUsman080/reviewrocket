/**
 * ReviewRocket Authentication & Multi-Tenant RBAC Middleware
 */

const jwt = require('jsonwebtoken');
const config = require('../config');
const { getDb } = require('../db/database');

/**
 * Verifies JWT token and attaches user record to req.user
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.query && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Missing Bearer token.'
    });
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const db = getDb();
    const user = db.prepare('SELECT id, email, name, role, business_id FROM users WHERE id = ?').get(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid token: User no longer exists.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({
      success: false,
      error: 'Invalid or expired token.'
    });
  }
}

/**
 * Role-Based Access Control (RBAC) guard
 * @param {Array<string>} allowedRoles - e.g. ['ADMIN'], ['ADMIN', 'BUSINESS_OWNER']
 */
function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.'
      });
    }

    if (req.user.role === 'ADMIN') {
      return next(); // Superadmin has blanket bypass
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Access denied. Requires one of roles: ${allowedRoles.join(', ')}`
      });
    }

    next();
  };
}

/**
 * Tenant Isolation Guard: Ensures user only accesses their own business data
 */
function requireTenantAccess(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Authentication required.' });
  }

  if (req.user.role === 'ADMIN') {
    return next();
  }

  const requestedBusinessId = parseInt(req.params.businessId || req.body.business_id || req.query.business_id, 10);

  if (requestedBusinessId && requestedBusinessId !== req.user.business_id) {
    return res.status(403).json({
      success: false,
      error: 'Tenant Isolation Violation: You cannot access data belonging to another business.'
    });
  }

  next();
}

module.exports = {
  authenticateToken,
  requireRole,
  requireTenantAccess
};
