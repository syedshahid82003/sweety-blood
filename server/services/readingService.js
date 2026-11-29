const pool = require("../db/pool");

const SLOTS = ["Morning (fasting)", "After breakfast", "After lunch", "After dinner"];

function utcToday() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function isFutureDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00Z");
  // allow one day ahead: in timezones ahead of UTC (e.g. IST), local "today"
  // is still UTC "tomorrow" right after local midnight
  const tomorrow = utcToday().getTime() + 86400000;
  return d.getTime() > tomorrow;
}

// validate value/date/slot and return error string or null
function validateFields({ value, date, slot }) {
  if (value === undefined || value === null || value === "") {
    return "Please enter a glucose value.";
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < 40 || num > 600) {
    return "Value must be between 40 and 600 mg/dl.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return "Invalid date.";
  }
  if (isFutureDate(date)) {
    return "Date cannot be in the future.";
  }
  if (!SLOTS.includes(slot)) {
    return "Invalid slot.";
  }
  return null;
}

// check per-day business rules; excludeId is the row being edited (or null)
async function checkDayRules(userId, date, slot, excludeId) {
  const { rows } = await pool.query(
    "SELECT id, slot FROM readings WHERE user_id = $1 AND reading_date = $2",
    [userId, date]
  );
  const others = excludeId ? rows.filter((r) => r.id !== excludeId) : rows;

  if (others.length >= 4) {
    return "You can add only 4 readings per day.";
  }
  const dup = others.find((r) => r.slot === slot);
  if (dup) {
    const article = /^[aeiou]/i.test(slot) ? "an" : "a";
    return `You already have ${article} ${slot} reading for this date.`;
  }
  return null;
}

async function getReadings(userId, page, limit) {
  const offset = (page - 1) * limit;
  const { rows } = await pool.query(
    `SELECT id, reading_date, slot, value, created_at
     FROM readings
     WHERE user_id = $1
     ORDER BY reading_date DESC, created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  const total = Number(
    (await pool.query("SELECT COUNT(*) FROM readings WHERE user_id = $1", [userId])).rows[0].count
  );
  return { rows, total, page, limit, totalPages: Math.ceil(total / limit) };
}

async function getReading(userId, id) {
  const { rows } = await pool.query(
    "SELECT * FROM readings WHERE id = $1 AND user_id = $2",
    [id, userId]
  );
  return rows[0] || null;
}

async function createReading(userId, { date, slot, value }) {
  const { rows } = await pool.query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING id, reading_date, slot, value, created_at`,
    [userId, date, slot, Number(value)]
  );
  return rows[0];
}

async function updateReading(userId, id, { date, slot, value }) {
  const { rows } = await pool.query(
    `UPDATE readings
     SET reading_date = $1, slot = $2, value = $3
     WHERE id = $4 AND user_id = $5
     RETURNING id, reading_date, slot, value, created_at`,
    [date, slot, Number(value), id, userId]
  );
  return rows[0] || null;
}

async function deleteReading(userId, id) {
  const { rows } = await pool.query(
    "DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id",
    [id, userId]
  );
  return rows[0] || null;
}

module.exports = {
  SLOTS,
  validateFields,
  checkDayRules,
  getReadings,
  getReading,
  createReading,
  updateReading,
  deleteReading,
};
