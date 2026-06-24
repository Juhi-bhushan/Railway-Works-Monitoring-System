// ============================================================
// RWM — controllers/authController.js
// ============================================================
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");

const TOKEN_EXPIRY = "8h";

/**
 * POST /api/auth/login
 * body: { email, password }
 * returns: { token, officer: { name, designation, role, dept_code } }
 *
 * This is what login.html's api.login() will call once the
 * frontend is switched off mock-data.js.
 */
exports.login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const result = await db.query(
      `SELECT id, name, designation, email, dept_code, role, password_hash
       FROM users
       WHERE email = $1`,
      [email]
    );
    const user = result.rows[0];

    // Same generic error whether the email doesn't exist or the
    // password is wrong — don't leak which one it was.
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, role: user.role, dept_code: user.dept_code },
      process.env.JWT_SECRET,
      { expiresIn: TOKEN_EXPIRY }
    );

    res.json({
      token,
      officer: {
        name: user.name,
        designation: user.designation,
        role: user.role,
        dept_code: user.dept_code
      }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Something went wrong while signing in" });
  }
};

/**
 * GET /api/auth/me   (protected)
 * Lets the frontend confirm/refresh who's logged in without
 * re-sending a password — useful on page load.
 */
exports.me = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, name, designation, email, dept_code, role
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );
    const user = result.rows[0];
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("Me error:", err);
    res.status(500).json({ error: "Something went wrong while loading your profile" });
  }
};