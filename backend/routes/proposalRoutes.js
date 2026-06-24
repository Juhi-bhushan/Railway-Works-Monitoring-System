// ============================================================
// RWM — routes/proposalRoutes.js
// Mounted in server.js as: app.use('/api/proposals', proposalRoutes)
// ============================================================
const express = require("express");
const router = express.Router();

const proposalController = require("../controllers/proposalController");
const { authenticate } = require("../middleware/auth");

router.use(authenticate); // every proposal route requires a logged-in user

// IMPORTANT: these two must come before "/:id" or Express will try
// to treat "pending-by-level" / "time-analysis" as an :id value.
router.get("/pending-by-level", proposalController.getPendingByLevel);
router.get("/time-analysis", proposalController.getTimeAnalysis);

router.get("/", proposalController.list);
router.get("/:id", proposalController.getOne);
router.post("/", proposalController.create);
router.put("/:id/stage", proposalController.transitionStage);

module.exports = router;