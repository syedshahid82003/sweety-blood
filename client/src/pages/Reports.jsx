import React, { useState } from "react";
import { api } from "../api/client";

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function StatsBlock({ label, data }) {
  if (!data) {
    return (
      <div className="report-card">
        <h3>{label}</h3>
        <p className="empty">No readings for this period.</p>
      </div>
    );
  }
  return (
    <div className="report-card">
      <h3>{label}</h3>
      <ul className="stats">
        <li>Highest: <strong>{data.highest}</strong></li>
        <li>Lowest: <strong>{data.lowest}</strong></li>
        <li>Average: <strong>{data.avg}</strong></li>
        <li>Count: <strong>{data.count}</strong></li>
      </ul>
    </div>
  );
}

export default function Reports() {
  const [date, setDate] = useState(todayISO());
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    setReport(null);
    try {
      const data = await api.get(`/reports?date=${date}`);
      setReport(data);
    } catch (err) {
      setError(err.message);
    }
  }

  const prevMonthLabel = (() => {
    const d = new Date(date + "T00:00:00Z");
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth();
    const prevYear = m === 0 ? y - 1 : y;
    const prevMonth = m === 0 ? 12 : m;
    return new Date(Date.UTC(prevYear, prevMonth - 1, 1))
      .toLocaleString("default", { month: "long", year: "numeric", timeZone: "UTC" });
  })();

  const monthLabel = (() => {
    return new Date(date + "T00:00:00Z")
      .toLocaleString("default", { month: "long", year: "numeric", timeZone: "UTC" });
  })();

  return (
    <div>
      <h2>Reports</h2>
      <div className="report-controls">
        <label>Select date</label>
        <input
          type="date"
          value={date}
          max={todayISO()}
          onChange={(e) => setDate(e.target.value)}
        />
        <button className="btn btn-primary" onClick={load}>Load</button>
      </div>

      {error && <p className="error">{error}</p>}

      {report && (
        <div className="report-grid">
          <div className="report-card">
            <h3>Daily - {date}</h3>
            {report.daily && report.daily.count !== undefined ? (
              <>
                <ul className="stats">
                  <li>Highest: <strong>{report.daily.highest}</strong></li>
                  <li>Lowest: <strong>{report.daily.lowest}</strong></li>
                  <li>Average: <strong>{report.daily.avg}</strong></li>
                  <li>Count: <strong>{report.daily.count}</strong></li>
                </ul>
                <table className="table">
                  <thead>
                    <tr><th>Slot</th><th>Value (mg/dl)</th></tr>
                  </thead>
                  <tbody>
                    {report.daily.readings.map((r) => (
                      <tr key={r.slot}>
                        <td>{r.slot}</td>
                        <td>{r.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <p className="empty">No readings for this date.</p>
            )}
          </div>

          <StatsBlock label={`Month-to-date - ${monthLabel}`} data={report.monthToDate} />
          <StatsBlock label={`Monthly - ${prevMonthLabel}`} data={report.monthly} />
        </div>
      )}
    </div>
  );
}
