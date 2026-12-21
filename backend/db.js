require("dotenv").config();
const { Pool } = require("pg");

// Single shared PostgreSQL connection pool for the entire app
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

module.exports = pool;
