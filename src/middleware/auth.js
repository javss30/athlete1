const { pool } = require("../services/db");

async function attachCurrentUser(req, res, next) {
  try {
    const userId = req.session?.userId;
    if (!userId) {
      res.locals.currentUser = null;
      return next();
    }

    const [rows] = await pool.query(
      "SELECT id, email, full_name AS fullName, role, created_at AS createdAt FROM users WHERE id = ? LIMIT 1",
      [userId]
    );
    res.locals.currentUser = rows[0] || null;
    return next();
  } catch (e) {
    res.locals.currentUser = null;
    return next();
  }
}

function requireAuth(req, res, next) {
  if (req.session?.userId) return next();
  req.flash?.("error", "Please log in to continue.");
  return res.redirect("/login");
}

function requireRole(role) {
  return (req, res, next) => {
    const current = res.locals.currentUser;
    if (current?.role === role) return next();
    req.flash?.("error", "Access denied.");
    return res.redirect("/");
  };
}

module.exports = { attachCurrentUser, requireAuth, requireRole };

