import React, { useState } from "react";
import { api } from "../api/client";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";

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
  const [chart, setChart] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setError("");
    setLoading(true);
    setReport(null);
    setChart([]);
    try {
      const [data, chartRows] = await Promise.all([
        api.get(`/reports?date=${date}`),
        api.get(`/reports/chart?date=${date}`),
      ]);
      setReport(data);
      setChart(chartRows);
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
        <>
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

        {chart.length > 0 && (
          <div className="chart-card">
            <span className="card-tag">Month-to-date trend</span>
            <h3>Daily average — {monthLabel}</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chart} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => d.slice(8)} // show just the day number
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  width={36}
                />
                <Tooltip
                  formatter={(v) => [`${v} mg/dl`, "Avg"]}
                  labelFormatter={(d) => `Date: ${d}`}
                  contentStyle={{ fontSize: 13, borderRadius: 8, border: "1px solid #e3e7ee" }}
                />
                {/* normal range band markers */}
                <ReferenceLine y={70}  stroke="#86efac" strokeDasharray="4 3" />
                <ReferenceLine y={140} stroke="#fca5a5" strokeDasharray="4 3" />
                <Line
                  type="monotone"
                  dataKey="avg"
                  stroke="#e11d74"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#e11d74", strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
            <p className="chart-hint">Dashed lines mark the 70–140 mg/dl normal range.</p>
          </div>
        )}
        </>
      )}
    </div>
  );
}
