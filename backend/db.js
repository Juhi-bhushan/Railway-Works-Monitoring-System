// ============================================================
// RWM — db.js
// Single shared connection pool. Every controller imports this
// instead of opening its own connection.
// ============================================================
const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host:     process.env.DB_HOST || "localhost",
  port:     process.env.DB_PORT || 5432,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "rwm",
  max: 10,
  idleTimeoutMillis: 30000
});

pool.on("error", (err) => {
  // A background/idle client crashed — log it, don't crash the server.
  console.error("Unexpected error on idle Postgres client", err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool
};