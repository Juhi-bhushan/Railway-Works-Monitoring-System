// ============================================================
// RWM — routes/authRoutes.js
// Mounted in server.js as: app.use('/api/auth', authRoutes)
// ============================================================
const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");

router.post("/login", authController.login);
router.get("/me", authenticate, authController.me);

module.exports = router;