const pool = require("../db/pool");

function stats(rows) {
  if (!rows.length) return null;
  const vals = rows.map((r) => r.value);
  const highest = Math.max(...vals);
  const lowest = Math.min(...vals);
  const avg = Number((vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(1));
  return { highest, lowest, avg, count: vals.length };
}

async function dailyReport(userId, date) {
  const { rows } = await pool.query(
    `SELECT slot, value FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY CASE slot
       WHEN 'Morning (fasting)'  THEN 1
       WHEN 'After breakfast'    THEN 2
       WHEN 'After lunch'        THEN 3
       WHEN 'After dinner'       THEN 4
     END`,
    [userId, date]
  );
  const s = stats(rows);
  if (!s) return null;
  return { readings: rows, ...s };
}

async function monthToDateReport(userId, date) {
  // from 1st of the same month to the given date, inclusive
  const firstOfMonth = date.slice(0, 7) + "-01";
  const { rows } = await pool.query(
    `SELECT value FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, firstOfMonth, date]
  );
  return stats(rows);
}

async function monthlyReport(userId, date) {
  // whole previous calendar month
  const d = new Date(date + "T00:00:00Z");
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth(); // 0-based

  // go back one month
  const prevYear = month === 0 ? year - 1 : year;
  const prevMonth = month === 0 ? 12 : month; // 1-based

  const pad = (n) => String(n).padStart(2, "0");
  const from = `${prevYear}-${pad(prevMonth)}-01`;
  // last day of prev month: day 0 of current month in UTC
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const to = `${prevYear}-${pad(prevMonth)}-${pad(lastDay)}`;

  const { rows } = await pool.query(
    `SELECT value FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );
  const s = stats(rows);
  if (!s) return null;
  return { ...s, from, to };
}

// one row per day {date, avg} from 1st of month to date, for the line chart
async function chartData(userId, date) {
  const from = date.slice(0, 7) + "-01";
  const { rows } = await pool.query(
    `SELECT reading_date AS date, ROUND(AVG(value)::numeric, 1)::float AS avg
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     GROUP BY reading_date
     ORDER BY reading_date`,
    [userId, from, date]
  );
  return rows;
}

module.exports = { dailyReport, monthToDateReport, monthlyReport, chartData };
