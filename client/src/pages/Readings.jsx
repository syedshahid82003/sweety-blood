import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import ReadingForm from "../components/ReadingForm";

// color class for the value badge: green 70-140, amber 141-180, red otherwise
function valueBadgeClass(v) {
  if (v >= 70 && v <= 140) return "value-badge value-ok";
  if (v <= 180) return "value-badge value-warn";
  return "value-badge value-high";
}

function formatDate(str) {
  if (!str) return "";
  const [y, m, d] = str.slice(0, 10).split("-");
  return new Date(Number(y), Number(m) - 1, Number(d))
    .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function Readings() {
  const [data, setData] = useState({ rows: [], total: 0, totalPages: 1, page: 1 });
  const [editing, setEditing] = useState(null);
  const [formError, setFormError] = useState("");
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  useEffect(() => { load(page); }, [page]);

  async function load(p) {
    try {
      const result = await api.get(`/readings?page=${p}&limit=20`);
      setData(result);
    } catch (err) {
      if (err.message.includes("token")) navigate("/login");
    }
  }

  async function save(form) {
    setFormError("");
    try {
      if (editing?.id) {
        await api.put(`/readings/${editing.id}`, form);
      } else {
        await api.post("/readings", form);
      }
      setEditing(null);
      load(page);
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function del(id) {
    if (!confirm("Delete this reading?")) return;
    try {
      await api.delete(`/readings/${id}`);
      const newPage = data.rows.length === 1 && page > 1 ? page - 1 : page;
      setPage(newPage);
      load(newPage);
    } catch (err) {
      alert(err.message);
    }
  }

  function startEdit(row) {
    setFormError("");
    setEditing({
      id: row.id,
      date: row.reading_date ? row.reading_date.slice(0, 10) : "",
      slot: row.slot,
      value: row.value,
    });
  }

  return (
    <div className="container">
      <div className="page-head">
        <h2>{editing?.id ? "Edit reading" : "Readings"}</h2>
        <p>{editing?.id ? "Update the values below, then click Update." : "Log a new blood glucose reading."}</p>
      </div>

      <ReadingForm
        initial={editing}
        onSave={save}
        onCancel={editing?.id ? () => { setEditing(null); setFormError(""); } : null}
        error={formError}
      />

      {data.rows.length === 0 ? (
        <p className="empty">No readings yet. Add your first one above.</p>
      ) : (
        <>
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Slot</th>
                <th>Value</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.id} className={editing?.id === r.id ? "editing-row" : ""}>
                  <td className="date-cell">{formatDate(r.reading_date)}</td>
                  <td className="slot-cell">{r.slot}</td>
                  <td><span className={valueBadgeClass(r.value)}>{r.value} mg/dl</span></td>
                  <td className="actions">
                    <button className="btn btn-sm" onClick={() => startEdit(r)}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => del(r.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {data.totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
                &larr; Prev
              </button>
              <span>Page {data.page} of {data.totalPages} &middot; {data.total} readings</span>
              <button className="btn btn-sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
                Next &rarr;
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
