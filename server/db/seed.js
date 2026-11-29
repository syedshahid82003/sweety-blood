// Demo seed: one user with sample readings across this month and last month.
// Usage: node db/seed.js
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcrypt");
const { Pool } = require("pg");

const slots = ["Morning (fasting)", "After breakfast", "After lunch", "After dinner"];

async function run() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await pool.query(schema);

  const email = "demo@sweety.app";
  const hash = await bcrypt.hash("demo1234", 10);
  await pool.query(
    "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password",
    ["Demo User", email, hash]
  );

  const user = (await pool.query("SELECT id FROM users WHERE email = $1", [email])).rows[0];

  // start clean for the demo user
  await pool.query("DELETE FROM readings WHERE user_id = $1", [user.id]);

  const today = new Date();
  const rows = [];
  for (let dayBack = 0; dayBack < 35; dayBack++) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - dayBack));
    const date = d.toISOString().slice(0, 10);
    for (let i = 0; i < 4; i++) {
      // plausible-looking values, deterministic
      const value = 90 + ((dayBack * 7 + i * 23) % 80);
      rows.push([user.id, date, slots[i], value]);
    }
  }

  for (const row of rows) {
    await pool.query(
      "INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING",
      row
    );
  }

  console.log(`seeded ${rows.length} readings for ${email} (password: demo1234)`);
  await pool.end();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
