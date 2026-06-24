-- ============================================================
-- RWM — Finance Works Monitoring System
-- schema.sql
-- Target: PostgreSQL 13+
-- (If you're on MySQL instead: swap SERIAL -> AUTO_INCREMENT,
--  drop the trigger block at the bottom and call updated_at
--  manually from the controller instead.)
-- ============================================================

-- ------------------------------------------------------------
-- Lookup table: departments that can act as proposal owners
-- or supporting departments (ACC, COMM, ELEC, MECH, OPTG, PER, SNT)
-- ------------------------------------------------------------
CREATE TABLE departments (
  dept_code   VARCHAR(10) PRIMARY KEY,
  dept_name   VARCHAR(100) NOT NULL
);

-- ------------------------------------------------------------
-- Officers / users of the system
-- ------------------------------------------------------------
CREATE TABLE users (
  id              SERIAL PRIMARY KEY,
  name            VARCHAR(100) NOT NULL,
  designation     VARCHAR(100),
  email           VARCHAR(150) UNIQUE NOT NULL,
  mobile          VARCHAR(15),
  dept_code       VARCHAR(10) REFERENCES departments(dept_code),
  role            VARCHAR(20) NOT NULL
                    CHECK (role IN ('finance_hq', 'dept_user', 'admin')),
  password_hash   TEXT NOT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- Proposals — one row per Finance proposal under vetting
-- current_level / current_status are denormalized for fast
-- listing; the source of truth for history is the table below.
-- ------------------------------------------------------------
CREATE TABLE proposals (
  id               SERIAL PRIMARY KEY,
  proposal_no      VARCHAR(50) UNIQUE NOT NULL,
  title            VARCHAR(255) NOT NULL,
  source_platform  VARCHAR(20) NOT NULL
                     CHECK (source_platform IN ('e-Office', 'IRPSM', 'UDM', 'HRMS', 'Offline')),
  dept_code        VARCHAR(10) REFERENCES departments(dept_code),
  submitted_by     INT REFERENCES users(id),
  submitted_date   DATE NOT NULL,
  current_level    VARCHAR(50) NOT NULL,
  current_status   VARCHAR(20) NOT NULL
                     CHECK (current_status IN ('pending', 'returned', 'resubmitted', 'approved')),
  created_at       TIMESTAMP NOT NULL DEFAULT now(),
  updated_at       TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_proposals_dept   ON proposals(dept_code);
CREATE INDEX idx_proposals_status ON proposals(current_status);

-- ------------------------------------------------------------
-- Stage history — append-only log of every level a proposal
-- passed through. This is the table that solves the actual
-- problem statement: when it arrived, when it left, why it
-- was returned, and how long it sat at each level.
--
-- Convention: exited_at IS NULL means the proposal is still
-- sitting at that level right now (i.e. it's the "open" row).
-- ------------------------------------------------------------
CREATE TABLE proposal_stage_history (
  id              SERIAL PRIMARY KEY,
  proposal_id     INT NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  level           VARCHAR(50) NOT NULL,
  action          VARCHAR(20) NOT NULL
                    CHECK (action IN ('forwarded', 'returned', 'resubmitted', 'approved', 'pending')),
  return_reason   TEXT,                 -- populated only when action = 'returned'
  remarks         TEXT,
  action_by       INT REFERENCES users(id),
  entered_at      TIMESTAMP NOT NULL,
  exited_at       TIMESTAMP             -- NULL = still open / current stage
);

CREATE INDEX idx_stage_history_proposal ON proposal_stage_history(proposal_id);
CREATE INDEX idx_stage_history_open ON proposal_stage_history(proposal_id) WHERE exited_at IS NULL;

-- ------------------------------------------------------------
-- Convenience view: the single open (current) stage row per
-- proposal. The proposalController and reportController will
-- lean on this instead of re-deriving it in every query.
-- ------------------------------------------------------------
CREATE VIEW v_open_stage AS
SELECT *
FROM proposal_stage_history
WHERE exited_at IS NULL;

-- ------------------------------------------------------------
-- Keep proposals.updated_at honest whenever the row changes
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_proposals_updated_at
BEFORE UPDATE ON proposals
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();