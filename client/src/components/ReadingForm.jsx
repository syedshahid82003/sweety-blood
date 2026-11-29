import React, { useState, useEffect } from "react";

const SLOTS = ["Morning (fasting)", "After breakfast", "After lunch", "After dinner"];

function todayISO() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    .toISOString()
    .slice(0, 10);
}

export default function ReadingForm({ initial, onSave, onCancel, error }) {
  const [form, setForm] = useState({
    date: todayISO(),
    slot: SLOTS[0],
    value: "",
    ...initial,
  });

  useEffect(() => {
    if (initial) setForm({ date: todayISO(), slot: SLOTS[0], value: "", ...initial });
  }, [initial?.id]);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function submit(e) {
    e.preventDefault();
    onSave(form);
  }

  return (
    <form className="reading-form" onSubmit={submit}>
      {error && <p className="error">{error}</p>}
      <div className="form-row">
        <label>Date</label>
        <input
          type="date"
          name="date"
          value={form.date}
          max={todayISO()}
          onChange={change}
          required
        />
      </div>
      <div className="form-row">
        <label>Slot</label>
        <select name="slot" value={form.slot} onChange={change}>
          {SLOTS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="form-row">
        <label>Value (mg/dl)</label>
        <input
          type="number"
          name="value"
          value={form.value}
          onChange={change}
          min={40}
          max={600}
          step={1}
          placeholder="e.g. 95"
        />
      </div>
      <div className="form-actions">
        <button className="btn btn-primary" type="submit">
          {initial?.id ? "Update" : "Add"}
        </button>
        {onCancel && (
          <button className="btn" type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
