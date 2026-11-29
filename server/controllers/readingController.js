const svc = require("../services/readingService");

async function list(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const result = await svc.getReadings(req.userId, page, limit);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { date, slot, value } = req.body;

    const fieldErr = svc.validateFields({ value, date, slot });
    if (fieldErr) return res.status(400).json({ error: fieldErr });

    const dayErr = await svc.checkDayRules(req.userId, date, slot, null);
    if (dayErr) return res.status(400).json({ error: dayErr });

    const row = await svc.createReading(req.userId, { date, slot, value });
    res.status(201).json(row);
  } catch (err) {
    if (err.code === "23505") {
      const slot = req.body.slot || "that slot";
      const article = /^[aeiou]/i.test(slot) ? "an" : "a";
      return res.status(400).json({ error: `You already have ${article} ${slot} reading for this date.` });
    }
    next(err);
  }
}

async function get(req, res, next) {
  try {
    const row = await svc.getReading(req.userId, req.params.id);
    if (!row) return res.status(404).json({ error: "Not found." });
    res.json(row);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const { date, slot, value } = req.body;

    // ensure it belongs to this user first
    const existing = await svc.getReading(req.userId, id);
    if (!existing) return res.status(404).json({ error: "Not found." });

    const fieldErr = svc.validateFields({ value, date, slot });
    if (fieldErr) return res.status(400).json({ error: fieldErr });

    const dayErr = await svc.checkDayRules(req.userId, date, slot, id);
    if (dayErr) return res.status(400).json({ error: dayErr });

    const row = await svc.updateReading(req.userId, id, { date, slot, value });
    res.json(row);
  } catch (err) {
    if (err.code === "23505") {
      const slot = req.body.slot || "that slot";
      const article = /^[aeiou]/i.test(slot) ? "an" : "a";
      return res.status(400).json({ error: `You already have ${article} ${slot} reading for this date.` });
    }
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const row = await svc.deleteReading(req.userId, req.params.id);
    if (!row) return res.status(404).json({ error: "Not found." });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, get, update, remove };
