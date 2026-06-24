/* ============================================================
   RWM — shared app utilities
   Loaded by every authenticated page (dashboard/proposals/reports).
   ============================================================ */

const API_BASE = "/api"; // backend root once Express server is live

/* ---------- Auth ---------- */
const auth = {
  getToken() { return localStorage.getItem("rwm_token"); },
  getOfficer() {
    const raw = localStorage.getItem("rwm_officer");
    return raw ? JSON.parse(raw) : null;
  },
  setSession(token, officer) {
    localStorage.setItem("rwm_token", token);
    localStorage.setItem("rwm_officer", JSON.stringify(officer));
  },
  clearSession() {
    localStorage.removeItem("rwm_token");
    localStorage.removeItem("rwm_officer");
  },
  requireAuth() {
    if (!this.getToken()) window.location.href = "login.html";
  },
  logout() {
    this.clearSession();
    window.location.href = "login.html";
  }
};

/* ---------- API layer ----------
   Each function currently resolves from mock-data.js.
   To go live, replace the body with, e.g.:
     const res = await fetch(`${API_BASE}/proposals`, {
       headers: { Authorization: `Bearer ${auth.getToken()}` }
     });
     return res.json();
   The shape returned must stay the same so the UI code below
   doesn't need to change.
------------------------------------------------- */
const api = {
  async getKpis() {
    return Promise.resolve(MOCK_KPIS);
  },
  async getPendingByLevel() {
    return Promise.resolve(MOCK_PENDING_BY_LEVEL);
  },
  async getTimeAnalysis() {
    return Promise.resolve(MOCK_TIME_ANALYSIS);
  },
  async getProposals(filters = {}) {
    let rows = [...MOCK_PROPOSALS];
    if (filters.dept_code) rows = rows.filter(r => r.dept_code === filters.dept_code);
    if (filters.status) rows = rows.filter(r => r.current_status === filters.status);
    if (filters.platform) rows = rows.filter(r => r.source_platform === filters.platform);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      rows = rows.filter(r =>
        r.proposal_no.toLowerCase().includes(q) || r.title.toLowerCase().includes(q));
    }
    return Promise.resolve(rows);
  },
  async getReport(filters = {}) {
    // In the live version this calls reportController.generateReport
    let rows = await this.getProposals(filters);
    if (filters.from) rows = rows.filter(r => r.submitted_date >= filters.from);
    if (filters.to) rows = rows.filter(r => r.submitted_date <= filters.to);
    return rows;
  },
  async login(employeeId, password) {
    // Mock check — real version POSTs to /api/auth/login and returns a JWT
    if (password.length < 4) return { ok: false, error: "Invalid employee ID or password." };
    return {
      ok: true,
      token: "mock-jwt-token",
      officer: { name: "Krishan Kumar Poonia", designation: "Dy FA&CAO/Fin", role: "finance_hq" }
    };
  }
};

/* ---------- Formatters ---------- */
function deptName(code) {
  const d = MOCK_DEPARTMENTS.find(d => d.code === code);
  return d ? d.name : code;
}

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function durationLabel(entered_at, exited_at) {
  const start = new Date(entered_at);
  const end = exited_at ? new Date(exited_at) : new Date();
  const hours = Math.max(0, (end - start) / 36e5);
  if (hours < 24) return `${hours.toFixed(1)} hrs`;
  return `${(hours / 24).toFixed(1)} days`;
}

function statusBadge(status) {
  const labels = { pending: "Pending", returned: "Returned", resubmitted: "Resubmitted", approved: "Approved" };
  return `<span class="badge ${status}"><span class="dot"></span>${labels[status] || status}</span>`;
}

/* ---------- Ledger Trail renderer (the stage-tracker signature component) ---------- */
function renderLedgerTrail(proposal) {
  const nodes = proposal.history.map((step, i) => {
    let cls = "done";
    if (step.action === "pending") cls = "current";
    if (step.action === "returned" && !step.exited_at) cls = "returned";
    const reason = step.return_reason
      ? `<div class="reason">"${escapeHtml(step.return_reason)}"</div>` : "";
    return `
      <div class="ledger-node ${cls}">
        <div class="connector"></div>
        <div class="pip">${i + 1}</div>
        <div class="level-name">${step.level}</div>
        <div class="duration">${durationLabel(step.entered_at, step.exited_at)}</div>
        ${reason}
      </div>`;
  }).join("");
  return `<div class="ledger-trail">${nodes}</div>`;
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

/* ---------- Shell: sidebar + topbar, injected on every authenticated page ---------- */
function renderShell(activePage) {
  const officer = auth.getOfficer() || { name: "Officer", designation: "" };
  const initials = officer.name.split(" ").map(w => w[0]).slice(0, 2).join("");

  const sidebarEl = document.getElementById("sidebar");
  if (sidebarEl) {
    sidebarEl.innerHTML = `
      <div class="sidebar__brand">
        <div class="mark">RWM</div>
        <div class="title">Finance Works<br>Monitoring System</div>
        <div class="subtitle">Reform Dashboard</div>
      </div>
      <nav>
        <a class="nav-link ${activePage === 'dashboard' ? 'active' : ''}" href="dashboard.html"><span class="ic">&#9632;</span>Dashboard</a>
        <a class="nav-link ${activePage === 'proposals' ? 'active' : ''}" href="proposals.html"><span class="ic">&#9776;</span>Proposals</a>
        <a class="nav-link ${activePage === 'reports' ? 'active' : ''}" href="reports.html"><span class="ic">&#9783;</span>Reports</a>
      </nav>
      <div class="sidebar__footer">
        <button onclick="auth.logout()">&#8592; Sign out</button>
      </div>`;
  }

  const topbarEl = document.getElementById("topbar");
  if (topbarEl) {
    topbarEl.innerHTML = `
      <div>
        <h1>${topbarEl.dataset.title || ""}</h1>
        <div class="meta">${topbarEl.dataset.subtitle || ""}</div>
      </div>
      <div class="topbar__officer">
        <div>
          <div class="name" style="text-align:right">${officer.name}</div>
          <div class="role">${officer.designation}</div>
        </div>
        <div class="avatar">${initials}</div>
      </div>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (page && page !== "login") {
    auth.requireAuth();
    renderShell(page);
  }
});