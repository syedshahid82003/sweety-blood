const { Pool } = require("pg");

const connStr = process.env.NODE_ENV === "test"
  ? process.env.TEST_DATABASE_URL
  : process.env.DATABASE_URL;

const pool = new Pool({ connectionString: connStr });

module.exports = pool;
