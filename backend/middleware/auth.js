const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "clf-dev-secret-change-me";

// Extract and verify Bearer JWT token; returns 401 if missing or invalid
function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const token = header.slice(7).trim();
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

// Optional auth for public routes that reveal extra info to logged-in users
function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    try {
      req.user = jwt.verify(header.slice(7).trim(), JWT_SECRET);
    } catch (_err) {
      req.user = null;
    }
  }
  return next();
}

// Restrict route to Admin accounts only
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  return next();
}

module.exports = { authenticate, optionalAuth, requireAdmin, JWT_SECRET };
