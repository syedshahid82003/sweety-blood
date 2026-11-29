const { dailyReport, monthToDateReport, monthlyReport, chartData } = require("../services/reportService");

async function reports(req, res, next) {
  try {
    const { date } = req.query;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: "date query param required (YYYY-MM-DD)." });
    }
    const [daily, mtd, monthly] = await Promise.all([
      dailyReport(req.userId, date),
      monthToDateReport(req.userId, date),
      monthlyReport(req.userId, date),
    ]);
    res.json({ daily, monthToDate: mtd, monthly });
  } catch (err) {
    next(err);
  }
}

async function chart(req, res, next) {
  try {
    const { date } = req.query;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: "date query param required (YYYY-MM-DD)." });
    }
    const rows = await chartData(req.userId, date);
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { reports, chart };
