// runs once before all tests: apply schema to test DB and clean up after
const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

process.env.NODE_ENV = "test";
// fall back to DATABASE_URL if TEST_DATABASE_URL not set (CI convenience)
process.env.TEST_DATABASE_URL = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;

let pool;

async function setup() {
  pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
  const schema = fs.readFileSync(path.join(__dirname, "../db/schema.sql"), "utf8");
  await pool.query(schema);
  // clean slate each test run
  await pool.query("DELETE FROM readings");
  await pool.query("DELETE FROM users");
  global.__testPool = pool;
}

async function teardown() {
  await pool.query("DELETE FROM readings");
  await pool.query("DELETE FROM users");
  await pool.end();
}

module.exports = { setup, teardown };
