/* ============================================================
   RWM — Mock data layer
   Shaped to match the real API responses described in API_Doc.md.
   Once backend/routes are live, delete this file and point
   app.js's api.* functions at the real endpoints instead.
   ============================================================ */

const MOCK_DEPARTMENTS = [
  { code: "ACC",   name: "Accounts" },
  { code: "COMM",  name: "Commercial" },
  { code: "ELEC",  name: "Electrical" },
  { code: "MECH",  name: "Mechanical" },
  { code: "OPTG",  name: "Operating" },
  { code: "PER",   name: "Personnel" },
  { code: "SNT",   name: "Signal & Telecom" }
];

const LEVELS = ["Section", "Dy.FA&CAO", "FA&CAO", "GM"];

// Each proposal carries its own stage history (proposal_stage_history rows)
const MOCK_PROPOSALS = [
  {
    id: 1, proposal_no: "FIN/2026/0142", title: "Procurement of signal relays — Zone stores",
    source_platform: "IRPSM", dept_code: "SNT", current_level: "FA&CAO",
    current_status: "pending", submitted_date: "2026-05-18",
    history: [
      { level: "Section",    action: "forwarded", entered_at: "2026-05-18T10:00:00", exited_at: "2026-05-20T16:00:00" },
      { level: "Dy.FA&CAO",  action: "returned",   entered_at: "2026-05-20T16:00:00", exited_at: "2026-05-23T09:00:00",
        return_reason: "Budget head mismatch — re-verify sanction code" },
      { level: "Section",    action: "resubmitted",entered_at: "2026-05-23T09:00:00", exited_at: "2026-05-24T11:00:00" },
      { level: "Dy.FA&CAO",  action: "forwarded",  entered_at: "2026-05-24T11:00:00", exited_at: "2026-05-27T14:00:00" },
      { level: "FA&CAO",     action: "pending",    entered_at: "2026-05-27T14:00:00", exited_at: null }
    ]
  },
  {
    id: 2, proposal_no: "FIN/2026/0156", title: "Annual maintenance contract — track machinery",
    source_platform: "e-Office", dept_code: "MECH", current_level: "Dy.FA&CAO",
    current_status: "returned", submitted_date: "2026-06-02",
    history: [
      { level: "Section",   action: "forwarded", entered_at: "2026-06-02T09:30:00", exited_at: "2026-06-03T12:00:00" },
      { level: "Dy.FA&CAO", action: "returned",   entered_at: "2026-06-03T12:00:00", exited_at: null,
        return_reason: "Vendor empanelment certificate not attached" }
    ]
  },
  {
    id: 3, proposal_no: "FIN/2026/0161", title: "Overtime allowance reconciliation — Q1",
    source_platform: "HRMS", dept_code: "PER", current_level: "Section",
    current_status: "pending", submitted_date: "2026-06-10",
    history: [
      { level: "Section", action: "pending", entered_at: "2026-06-10T11:00:00", exited_at: null }
    ]
  },
  {
    id: 4, proposal_no: "FIN/2026/0098", title: "OHE feeder upgrade — capital works",
    source_platform: "UDM", dept_code: "ELEC", current_level: "GM",
    current_status: "approved", submitted_date: "2026-04-28",
    history: [
      { level: "Section",   action: "forwarded", entered_at: "2026-04-28T09:00:00", exited_at: "2026-04-29T15:00:00" },
      { level: "Dy.FA&CAO", action: "forwarded",  entered_at: "2026-04-29T15:00:00", exited_at: "2026-05-02T10:00:00" },
      { level: "FA&CAO",    action: "forwarded",  entered_at: "2026-05-02T10:00:00", exited_at: "2026-05-06T17:00:00" },
      { level: "GM",        action: "approved",   entered_at: "2026-05-06T17:00:00", exited_at: "2026-05-09T13:00:00" }
    ]
  },
  {
    id: 5, proposal_no: "FIN/2026/0173", title: "Station upgrade civil works — phase II",
    source_platform: "Offline", dept_code: "COMM", current_level: "FA&CAO",
    current_status: "resubmitted", submitted_date: "2026-06-05",
    history: [
      { level: "Section",   action: "forwarded",  entered_at: "2026-06-05T10:00:00", exited_at: "2026-06-06T11:00:00" },
      { level: "Dy.FA&CAO", action: "returned",    entered_at: "2026-06-06T11:00:00", exited_at: "2026-06-09T10:00:00",
        return_reason: "Cost estimate exceeds delegated power; route via GM" },
      { level: "Section",   action: "resubmitted", entered_at: "2026-06-09T10:00:00", exited_at: "2026-06-09T15:00:00" },
      { level: "Dy.FA&CAO", action: "pending",     entered_at: "2026-06-09T15:00:00", exited_at: null }
    ]
  },
  {
    id: 6, proposal_no: "FIN/2026/0180", title: "Diesel shed tool procurement",
    source_platform: "IRPSM", dept_code: "MECH", current_level: "Dy.FA&CAO",
    current_status: "pending", submitted_date: "2026-06-14",
    history: [
      { level: "Section",   action: "forwarded", entered_at: "2026-06-14T09:00:00", exited_at: "2026-06-15T13:00:00" },
      { level: "Dy.FA&CAO", action: "pending",    entered_at: "2026-06-15T13:00:00", exited_at: null }
    ]
  }
];

// Pre-aggregated, mirrors what /api/proposals/pending-by-level would return
const MOCK_PENDING_BY_LEVEL = [
  { level: "Section",    count: 3 },
  { level: "Dy.FA&CAO",  count: 4 },
  { level: "FA&CAO",     count: 2 },
  { level: "GM",         count: 1 }
];

// Mirrors /api/proposals/time-analysis — avg hours spent per level, converted to days in UI
const MOCK_TIME_ANALYSIS = [
  { level: "Section",   avg_hours: 28 },
  { level: "Dy.FA&CAO", avg_hours: 64 },
  { level: "FA&CAO",    avg_hours: 41 },
  { level: "GM",        avg_hours: 19 }
];

const MOCK_KPIS = {
  total_pending: 4,
  avg_days_current_level: 2.6,
  returned_this_month: 2,
  resubmission_rate: 0.33
};