// ============================================================
// RWM — middleware/auth.js
// ============================================================
const jwt = require("jsonwebtoken");

/**
 * Verifies the Bearer token on the request and attaches the
 * decoded payload to req.user: { id, name, role, dept_code }.
 */
function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

/**
 * Restricts a route to specific roles. Use after authenticate().
 *   router.post('/proposals', authenticate, requireRole('finance_hq','admin'), ctrl)
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "You do not have permission for this action" });
    }
    next();
  };
}

module.exports = { authenticate, requireRole };