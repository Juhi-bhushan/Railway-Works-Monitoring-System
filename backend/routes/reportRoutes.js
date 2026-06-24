// ============================================================
// RWM — routes/reportRoutes.js
// Mounted in server.js as: app.use('/api/reports', reportRoutes)
// ============================================================
const express = require("express");
const router = express.Router();

const reportController = require("../controllers/reportController");
const { authenticate } = require("../middleware/auth");

router.use(authenticate);

router.get("/summary", reportController.getSummary);
router.get("/", reportController.generateReport);

module.exports = router;