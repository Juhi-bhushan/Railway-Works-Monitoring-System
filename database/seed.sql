-- ============================================================
-- RWM — seed.sql
-- Demo data matching assets/mock-data.js, so the dashboard,
-- proposals table, and reports show identical numbers whether
-- they're reading mock JS or the real API.
-- Run after schema.sql, on an empty database.
-- ============================================================

-- ------------------------------------------------------------
-- Departments
-- ------------------------------------------------------------
INSERT INTO departments (dept_code, dept_name) VALUES
  ('ACC',  'Accounts'),
  ('COMM', 'Commercial'),
  ('ELEC', 'Electrical'),
  ('MECH', 'Mechanical'),
  ('OPTG', 'Operating'),
  ('PER',  'Personnel'),
  ('SNT',  'Signal & Telecom');

-- ------------------------------------------------------------
-- Users
-- NOTE: password_hash below is a PLACEHOLDER, not a real bcrypt
-- hash (no network/package access while generating this seed).
-- Before going live, regenerate with:
--   node -e "console.log(require('bcryptjs').hashSync('demo1234', 10))"
-- and replace every password_hash value with the real output.
-- Demo password for all users: demo1234
--
-- id 1 = Krishan Kumar Poonia   (Finance HQ — approves/returns at Dy.FA&CAO / FA&CAO)
-- id 2 = Section Officer, SnT   (submits SnT proposals)
-- id 3 = Section Officer, Mech  (submits Mech proposals)
-- id 4 = Section Officer, Per   (submits Per proposals)
-- id 5 = Section Officer, Elec  (submits Elec proposals)
-- id 6 = Section Officer, Comm  (submits Comm proposals)
-- ------------------------------------------------------------
INSERT INTO users (name, designation, email, mobile, dept_code, role, password_hash) VALUES
  ('Krishan Kumar Poonia', 'Dy FA&CAO/Fin',        'kkpoonia.iras@gmail.com', '9001195125', 'ACC',  'finance_hq', '$2b$10$PLACEHOLDERPLACEHOLDERPLACEHOLDERPLACEHOLDER'),
  ('A. Sharma',            'Section Officer/SnT',  'a.sharma.snt@railway.demo',  NULL,       'SNT',  'dept_user',  '$2b$10$PLACEHOLDERPLACEHOLDERPLACEHOLDERPLACEHOLDER'),
  ('R. Verma',             'Section Officer/Mech', 'r.verma.mech@railway.demo',  NULL,       'MECH', 'dept_user',  '$2b$10$PLACEHOLDERPLACEHOLDERPLACEHOLDERPLACEHOLDER'),
  ('S. Iyer',              'Section Officer/Per',  's.iyer.per@railway.demo',    NULL,       'PER',  'dept_user',  '$2b$10$PLACEHOLDERPLACEHOLDERPLACEHOLDERPLACEHOLDER'),
  ('N. Gupta',             'Section Officer/Elec', 'n.gupta.elec@railway.demo',  NULL,       'ELEC', 'dept_user',  '$2b$10$PLACEHOLDERPLACEHOLDERPLACEHOLDERPLACEHOLDER'),
  ('P. Singh',             'Section Officer/Comm', 'p.singh.comm@railway.demo',  NULL,       'COMM', 'dept_user',  '$2b$10$PLACEHOLDERPLACEHOLDERPLACEHOLDERPLACEHOLDER');

-- ------------------------------------------------------------
-- Proposal 1 — FIN/2026/0142  (returned once, now pending at FA&CAO)
-- ------------------------------------------------------------
INSERT INTO proposals (proposal_no, title, source_platform, dept_code, submitted_by, submitted_date, current_level, current_status) VALUES
  ('FIN/2026/0142', 'Procurement of signal relays — Zone stores', 'IRPSM', 'SNT', 2, '2026-05-18', 'FA&CAO', 'pending');

INSERT INTO proposal_stage_history (proposal_id, level, action, return_reason, action_by, entered_at, exited_at) VALUES
  (1, 'Section',   'forwarded',   NULL,                                                  2, '2026-05-18 10:00', '2026-05-20 16:00'),
  (1, 'Dy.FA&CAO', 'returned',    'Budget head mismatch — re-verify sanction code',       1, '2026-05-20 16:00', '2026-05-23 09:00'),
  (1, 'Section',   'resubmitted', NULL,                                                  2, '2026-05-23 09:00', '2026-05-24 11:00'),
  (1, 'Dy.FA&CAO', 'forwarded',   NULL,                                                  1, '2026-05-24 11:00', '2026-05-27 14:00'),
  (1, 'FA&CAO',    'pending',     NULL,                                                  NULL, '2026-05-27 14:00', NULL);

-- ------------------------------------------------------------
-- Proposal 2 — FIN/2026/0156  (currently sitting "returned" at Dy.FA&CAO)
-- ------------------------------------------------------------
INSERT INTO proposals (proposal_no, title, source_platform, dept_code, submitted_by, submitted_date, current_level, current_status) VALUES
  ('FIN/2026/0156', 'Annual maintenance contract — track machinery', 'e-Office', 'MECH', 3, '2026-06-02', 'Dy.FA&CAO', 'returned');

INSERT INTO proposal_stage_history (proposal_id, level, action, return_reason, action_by, entered_at, exited_at) VALUES
  (2, 'Section',   'forwarded', NULL,                                                  3, '2026-06-02 09:30', '2026-06-03 12:00'),
  (2, 'Dy.FA&CAO', 'returned',  'Vendor empanelment certificate not attached',         1, '2026-06-03 12:00', NULL);

-- ------------------------------------------------------------
-- Proposal 3 — FIN/2026/0161  (fresh, still at Section)
-- ------------------------------------------------------------
INSERT INTO proposals (proposal_no, title, source_platform, dept_code, submitted_by, submitted_date, current_level, current_status) VALUES
  ('FIN/2026/0161', 'Overtime allowance reconciliation — Q1', 'HRMS', 'PER', 4, '2026-06-10', 'Section', 'pending');

INSERT INTO proposal_stage_history (proposal_id, level, action, return_reason, action_by, entered_at, exited_at) VALUES
  (3, 'Section', 'pending', NULL, 4, '2026-06-10 11:00', NULL);

-- ------------------------------------------------------------
-- Proposal 4 — FIN/2026/0098  (fully approved, clean run through all levels)
-- ------------------------------------------------------------
INSERT INTO proposals (proposal_no, title, source_platform, dept_code, submitted_by, submitted_date, current_level, current_status) VALUES
  ('FIN/2026/0098', 'OHE feeder upgrade — capital works', 'UDM', 'ELEC', 5, '2026-04-28', 'GM', 'approved');

INSERT INTO proposal_stage_history (proposal_id, level, action, return_reason, action_by, entered_at, exited_at) VALUES
  (4, 'Section',   'forwarded', NULL, 5,    '2026-04-28 09:00', '2026-04-29 15:00'),
  (4, 'Dy.FA&CAO', 'forwarded', NULL, 1,    '2026-04-29 15:00', '2026-05-02 10:00'),
  (4, 'FA&CAO',    'forwarded', NULL, 1,    '2026-05-02 10:00', '2026-05-06 17:00'),
  (4, 'GM',        'approved',  NULL, NULL, '2026-05-06 17:00', '2026-05-09 13:00');

-- ------------------------------------------------------------
-- Proposal 5 — FIN/2026/0173  (returned for exceeding delegated power, resubmitted)
-- ------------------------------------------------------------
INSERT INTO proposals (proposal_no, title, source_platform, dept_code, submitted_by, submitted_date, current_level, current_status) VALUES
  ('FIN/2026/0173', 'Station upgrade civil works — phase II', 'Offline', 'COMM', 6, '2026-06-05', 'FA&CAO', 'resubmitted');

INSERT INTO proposal_stage_history (proposal_id, level, action, return_reason, action_by, entered_at, exited_at) VALUES
  (5, 'Section',   'forwarded',   NULL,                                                       6, '2026-06-05 10:00', '2026-06-06 11:00'),
  (5, 'Dy.FA&CAO', 'returned',    'Cost estimate exceeds delegated power; route via GM',       1, '2026-06-06 11:00', '2026-06-09 10:00'),
  (5, 'Section',   'resubmitted', NULL,                                                       6, '2026-06-09 10:00', '2026-06-09 15:00'),
  (5, 'Dy.FA&CAO', 'pending',     NULL,                                                       NULL, '2026-06-09 15:00', NULL);

-- ------------------------------------------------------------
-- Proposal 6 — FIN/2026/0180  (fresh, one hop in, sitting at Dy.FA&CAO)
-- ------------------------------------------------------------
INSERT INTO proposals (proposal_no, title, source_platform, dept_code, submitted_by, submitted_date, current_level, current_status) VALUES
  ('FIN/2026/0180', 'Diesel shed tool procurement', 'IRPSM', 'MECH', 3, '2026-06-14', 'Dy.FA&CAO', 'pending');

INSERT INTO proposal_stage_history (proposal_id, level, action, return_reason, action_by, entered_at, exited_at) VALUES
  (6, 'Section',   'forwarded', NULL, 3,    '2026-06-14 09:00', '2026-06-15 13:00'),
  (6, 'Dy.FA&CAO', 'pending',   NULL, NULL, '2026-06-15 13:00', NULL);