import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api/client";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/auth/register", form);
      navigate("/login");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-box">
        <div className="auth-logo">S</div>
        <h2>Create account</h2>
        <p className="auth-sub">Track your glucose, your way</p>
        {error && <p className="error">{error}</p>}
        <form onSubmit={submit}>
          <label>Name</label>
          <input name="name" value={form.name} onChange={change} required autoFocus />
          <label>Email</label>
          <input name="email" type="email" value={form.email} onChange={change} required />
          <label>Password</label>
          <input name="password" type="password" value={form.password} onChange={change} required minLength={6} />
          <button className="btn btn-primary" type="submit">Create account</button>
        </form>
        <p className="switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </div>
    </div>
  );
}
