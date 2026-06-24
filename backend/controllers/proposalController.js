// ============================================================
// RWM — controllers/proposalController.js
// ============================================================
const db = require("../db");

const VALID_ACTIONS = ["forwarded", "returned", "resubmitted", "approved", "pending"];

// Denormalized proposals.current_status mirrors the action just taken
const STATUS_FOR_ACTION = {
  forwarded:   "pending",
  pending:     "pending",
  returned:    "returned",
  resubmitted: "resubmitted",
  approved:    "approved"
};

// dept_user accounts may only see/act on their own department's proposals
function canAccessProposal(user, proposalDeptCode) {
  if (user.role === "finance_hq" || user.role === "admin") return true;
  return user.dept_code === proposalDeptCode;
}

/**
 * GET /api/proposals?dept_code=&status=&platform=&search=
 */
exports.list = async (req, res) => {
  const { dept_code, status, platform, search } = req.query;
  const conditions = [];
  const params = [];

  if (req.user.role === "dept_user") {
    params.push(req.user.dept_code);
    conditions.push(`p.dept_code = $${params.length}`);
  } else if (dept_code) {
    params.push(dept_code);
    conditions.push(`p.dept_code = $${params.length}`);
  }

  if (status) {
    params.push(status);
    conditions.push(`p.current_status = $${params.length}`);
  }
  if (platform) {
    params.push(platform);
    conditions.push(`p.source_platform = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(p.proposal_no ILIKE $${params.length} OR p.title ILIKE $${params.length})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  try {
    const result = await db.query(
      `SELECT p.*, d.dept_name
       FROM proposals p
       LEFT JOIN departments d ON d.dept_code = p.dept_code
       ${where}
       ORDER BY p.created_at DESC`,
      params
    );
    res.json(result.rows);
  } catch (err) {
    console.error("List proposals error:", err);
    res.status(500).json({ error: "Could not load proposals" });
  }
};

/**
 * GET /api/proposals/:id
 * Returns the proposal plus its full stage history — this is
 * exactly what proposals.html's renderLedgerTrail() needs.
 */
exports.getOne = async (req, res) => {
  const { id } = req.params;
  try {
    const proposalResult = await db.query(
      `SELECT p.*, d.dept_name
       FROM proposals p
       LEFT JOIN departments d ON d.dept_code = p.dept_code
       WHERE p.id = $1`,
      [id]
    );
    const proposal = proposalResult.rows[0];
    if (!proposal) return res.status(404).json({ error: "Proposal not found" });

    if (!canAccessProposal(req.user, proposal.dept_code)) {
      return res.status(403).json({ error: "You don't have access to this proposal" });
    }

    const historyResult = await db.query(
      `SELECT sh.*, u.name AS action_by_name
       FROM proposal_stage_history sh
       LEFT JOIN users u ON u.id = sh.action_by
       WHERE sh.proposal_id = $1
       ORDER BY sh.entered_at ASC`,
      [id]
    );

    res.json({ ...proposal, history: historyResult.rows });
  } catch (err) {
    console.error("Get proposal error:", err);
    res.status(500).json({ error: "Could not load proposal" });
  }
};

/**
 * POST /api/proposals
 * body: { proposal_no, title, source_platform, dept_code? }
 * Creates the proposal AND its first stage_history row in one
 * transaction — a proposal should never exist without an open stage.
 */
exports.create = async (req, res) => {
  const { proposal_no, title, source_platform, dept_code } = req.body || {};

  if (!proposal_no || !title || !source_platform) {
    return res.status(400).json({ error: "proposal_no, title, and source_platform are required" });
  }

  const targetDept = req.user.role === "dept_user" ? req.user.dept_code : (dept_code || req.user.dept_code);

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");

    const proposalResult = await client.query(
      `INSERT INTO proposals (proposal_no, title, source_platform, dept_code, submitted_by, submitted_date, current_level, current_status)
       VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, 'Section', 'pending')
       RETURNING *`,
      [proposal_no, title, source_platform, targetDept, req.user.id]
    );
    const proposal = proposalResult.rows[0];

    await client.query(
      `INSERT INTO proposal_stage_history (proposal_id, level, action, action_by, entered_at)
       VALUES ($1, 'Section', 'pending', $2, now())`,
      [proposal.id, req.user.id]
    );

    await client.query("COMMIT");
    res.status(201).json(proposal);
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "23505") {
      return res.status(409).json({ error: "A proposal with this number already exists" });
    }
    console.error("Create proposal error:", err);
    res.status(500).json({ error: "Could not create proposal" });
  } finally {
    client.release();
  }
};

/**
 * PUT /api/proposals/:id/stage
 * body: { action, level, return_reason?, remarks? }
 *
 * This is the heart of the system: it closes whatever stage row
 * is currently open (sets exited_at = now()), opens a new one at
 * the given level, and keeps proposals.current_level/current_status
 * in sync — all in one transaction.
 */
exports.transitionStage = async (req, res) => {
  const { id } = req.params;
  const { action, level, return_reason, remarks } = req.body || {};

  if (!VALID_ACTIONS.includes(action)) {
    return res.status(400).json({ error: `action must be one of: ${VALID_ACTIONS.join(", ")}` });
  }
  if (!level) {
    return res.status(400).json({ error: "level is required (the level this action moves the proposal to)" });
  }
  if (action === "returned" && !return_reason) {
    return res.status(400).json({ error: "return_reason is required when returning a proposal" });
  }

  // dept_user (Section) may only forward an initial submission or
  // resubmit after a return; only Finance can return/approve/vet-forward.
  const deptAllowedActions = ["forwarded", "resubmitted"];
  if (req.user.role === "dept_user" && !deptAllowedActions.includes(action)) {
    return res.status(403).json({ error: "Only Finance can return, forward from vetting, or approve a proposal" });
  }

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");

    const proposalResult = await client.query(`SELECT * FROM proposals WHERE id = $1 FOR UPDATE`, [id]);
    const proposal = proposalResult.rows[0];
    if (!proposal) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Proposal not found" });
    }
    if (!canAccessProposal(req.user, proposal.dept_code)) {
      await client.query("ROLLBACK");
      return res.status(403).json({ error: "You don't have access to this proposal" });
    }

    // Close the currently open stage row, if any
    await client.query(
      `UPDATE proposal_stage_history
       SET exited_at = now()
       WHERE proposal_id = $1 AND exited_at IS NULL`,
      [id]
    );

    // Open the new stage row
    await client.query(
      `INSERT INTO proposal_stage_history (proposal_id, level, action, return_reason, remarks, action_by, entered_at)
       VALUES ($1, $2, $3, $4, $5, $6, now())`,
      [id, level, action, return_reason || null, remarks || null, req.user.id]
    );

    // Sync the denormalized fields used by list/dashboard queries
    const updated = await client.query(
      `UPDATE proposals
       SET current_level = $1, current_status = $2
       WHERE id = $3
       RETURNING *`,
      [level, STATUS_FOR_ACTION[action], id]
    );

    await client.query("COMMIT");
    res.json(updated.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Transition stage error:", err);
    res.status(500).json({ error: "Could not update proposal stage" });
  } finally {
    client.release();
  }
};

/**
 * GET /api/proposals/pending-by-level
 * Feeds the dashboard's "Pending proposals by level" bar chart.
 */
exports.getPendingByLevel = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT current_level AS level, COUNT(*) AS count
       FROM proposals
       WHERE current_status IN ('pending', 'returned', 'resubmitted')
       GROUP BY current_level
       ORDER BY current_level`
    );
    res.json(result.rows.map(r => ({ level: r.level, count: Number(r.count) })));
  } catch (err) {
    console.error("Pending by level error:", err);
    res.status(500).json({ error: "Could not load pending-by-level summary" });
  }
};

/**
 * GET /api/proposals/time-analysis
 * Feeds the dashboard's "Avg. time spent per level" chart.
 * Still-open stages count their elapsed time up to now().
 */
exports.getTimeAnalysis = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT level,
              AVG(EXTRACT(EPOCH FROM (COALESCE(exited_at, now()) - entered_at)) / 3600) AS avg_hours
       FROM proposal_stage_history
       GROUP BY level
       ORDER BY level`
    );
    res.json(result.rows.map(r => ({ level: r.level, avg_hours: Number(Number(r.avg_hours).toFixed(1)) })));
  } catch (err) {
    console.error("Time analysis error:", err);
    res.status(500).json({ error: "Could not load time analysis" });
  }
};