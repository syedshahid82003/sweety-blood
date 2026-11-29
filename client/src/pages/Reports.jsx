import React, { useState } from "react";
import { api } from "../api/client";

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function valueBadgeClass(v) {
  if (!v) return "";
  if (v >= 70 && v <= 140) return "value-badge value-ok";
  if (v <= 180) return "value-badge value-warn";
  return "value-badge value-high";
}

function StatsCard({ tag, label, data }) {
  return (
    <div className="report-card">
      <span className="card-tag">{tag}</span>
      <h3>{label}</h3>
      {!data ? (
        <p className="empty">No readings for this period.</p>
      ) : (
        <>
          <div className="big-avg">
            {data.avg}<small> mg/dl</small>
          </div>
          <div className="stat-row">
            <div className="stat-cell">
              <div className="label">Highest</div>
              <div className="num">{data.highest}</div>
            </div>
            <div className="stat-cell">
              <div className="label">Lowest</div>
              <div className="num">{data.lowest}</div>
            </div>
            <div className="stat-cell">
              <div className="label">Readings</div>
              <div className="num">{data.count}</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function Reports() {
  const [date, setDate] = useState(todayISO());
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setError("");
    setLoading(true);
    setReport(null);
    try {
      const data = await api.get(`/reports?date=${date}`);
      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // human-readable labels
  const d = new Date(date + "T00:00:00Z");
  const y = d.getUTCFullYear();
  const mo = d.getUTCMonth();
  const monthLabel = d.toLocaleString("default", { month: "long", year: "numeric", timeZone: "UTC" });
  const prevMonthLabel = new Date(Date.UTC(mo === 0 ? y - 1 : y, mo === 0 ? 11 : mo - 1, 1))
    .toLocaleString("default", { month: "long", year: "numeric", timeZone: "UTC" });
  const dailyLabel = new Date(date + "T00:00:00Z")
    .toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <div className="container">
      <div className="page-head">
        <h2>Reports</h2>
        <p>Select a date to view your glucose statistics.</p>
      </div>

      <div className="report-controls">
        <label>Date</label>
        <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
        <button className="btn btn-primary" onClick={load} disabled={loading}>
          {loading ? "Loading..." : "Generate report"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {report && (
        <div className="report-grid">
          {/* daily card: wider, includes slot table */}
          <div className="report-card daily">
            <span className="card-tag">Daily</span>
            <h3>{dailyLabel}</h3>
            {!report.daily ? (
              <p className="empty">No readings for this date.</p>
            ) : (
              <>
                <div className="big-avg">
                  {report.daily.avg}<small> mg/dl</small>
                </div>
                <div className="stat-row">
                  <div className="stat-cell">
                    <div className="label">Highest</div>
                    <div className="num">{report.daily.highest}</div>
                  </div>
                  <div className="stat-cell">
                    <div className="label">Lowest</div>
                    <div className="num">{report.daily.lowest}</div>
                  </div>
                  <div className="stat-cell">
                    <div className="label">Readings</div>
                    <div className="num">{report.daily.count}</div>
                  </div>
                </div>
                <table className="table">
                  <thead>
                    <tr><th>Slot</th><th>Value</th></tr>
                  </thead>
                  <tbody>
                    {report.daily.readings.map((r) => (
                      <tr key={r.slot}>
                        <td>{r.slot}</td>
                        <td><span className={valueBadgeClass(r.value)}>{r.value} mg/dl</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>

          <StatsCard tag="Month-to-date" label={monthLabel} data={report.monthToDate} />
          <StatsCard tag="Monthly" label={prevMonthLabel} data={report.monthly} />
        </div>
      )}
    </div>
  );
}
