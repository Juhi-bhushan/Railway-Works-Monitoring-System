// ============================================================
// RWM — controllers/reportController.js
// ============================================================
const db = require("../db");

/**
 * GET /api/reports?from=&to=&dept_code=&status=
 * Returns the same proposal row shape as GET /api/proposals,
 * additionally filterable by submitted_date range.
 *
 * This is the exact call reports.html's api.getReport() makes
 * once it's switched from mock-data.js to this real endpoint —
 * the response shape doesn't change, so renderReportTable() and
 * the CSV export keep working as-is.
 */
exports.generateReport = async (req, res) => {
  const { from, to, dept_code, status } = req.query;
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
  if (from) {
    params.push(from);
    conditions.push(`p.submitted_date >= $${params.length}`);
  }
  if (to) {
    params.push(to);
    conditions.push(`p.submitted_date <= $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  try {
    const result = await db.query(
      `SELECT p.*, d.dept_name
       FROM proposals p
       LEFT JOIN departments d ON d.dept_code = p.dept_code
       ${where}
       ORDER BY p.submitted_date DESC`,
      params
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Generate report error:", err);
    res.status(500).json({ error: "Could not generate report" });
  }
};

/**
 * GET /api/reports/summary?from=&to=&dept_code=&status=
 * Same filters, pre-aggregated counts straight from SQL instead
 * of computed client-side. reports.html doesn't call this yet
 * (it currently derives the KPI cards from the row set itself) —
 * it's here if you'd rather move that aggregation server-side,
 * e.g. once report row counts get large.
 */
exports.getSummary = async (req, res) => {
  const { from, to, dept_code, status } = req.query;
  const conditions = [];
  const params = [];

  if (req.user.role === "dept_user") {
    params.push(req.user.dept_code);
    conditions.push(`dept_code = $${params.length}`);
  } else if (dept_code) {
    params.push(dept_code);
    conditions.push(`dept_code = $${params.length}`);
  }
  if (status) { params.push(status); conditions.push(`current_status = $${params.length}`); }
  if (from)   { params.push(from);   conditions.push(`submitted_date >= $${params.length}`); }
  if (to)     { params.push(to);     conditions.push(`submitted_date <= $${params.length}`); }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  try {
    const result = await db.query(
      `SELECT current_status, COUNT(*) AS count
       FROM proposals
       ${where}
       GROUP BY current_status`,
      params
    );
    const counts = Object.fromEntries(result.rows.map(r => [r.current_status, Number(r.count)]));
    const total = Object.values(counts).reduce((a, b) => a + b, 0);

    res.json({
      total,
      returned: counts.returned || 0,
      approved: counts.approved || 0,
      in_process: total - (counts.returned || 0) - (counts.approved || 0)
    });
  } catch (err) {
    console.error("Report summary error:", err);
    res.status(500).json({ error: "Could not load report summary" });
  }
};