const { Pool, types } = require("pg");

// pg returns DATE columns as JS Date objects by default, which serialise as
// full ISO timestamps and break our YYYY-MM-DD regex. Keep them as strings.
types.setTypeParser(1082, (val) => val);

const connStr = process.env.NODE_ENV === "test"
  ? process.env.TEST_DATABASE_URL
  : process.env.DATABASE_URL;

const pool = new Pool({ connectionString: connStr });

module.exports = pool;
