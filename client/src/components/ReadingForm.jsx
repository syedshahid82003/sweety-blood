import React, { useState, useEffect } from "react";

const SLOTS = ["Morning (fasting)", "After breakfast", "After lunch", "After dinner"];

function todayISO() {
  const now = new Date();
  // use local date so the default isn't off by a day in timezones ahead of UTC
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function buildForm(initial) {
  const base = { date: todayISO(), slot: SLOTS[0], value: "" };
  if (!initial) return base;
  return {
    ...base,
    ...initial,
    // DB may return a full timestamp; date input needs exactly YYYY-MM-DD
    date: initial.date ? initial.date.slice(0, 10) : base.date,
  };
}

export default function ReadingForm({ initial, onSave, onCancel, error }) {
  const [form, setForm] = useState(buildForm(initial));

  // re-populate when switching rows; use id="new" for add mode so null->null doesn't re-trigger
  useEffect(() => {
    setForm(buildForm(initial));
  }, [initial?.id ?? "new"]);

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
