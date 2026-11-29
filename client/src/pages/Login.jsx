import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api/client";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await api.post("/auth/login", form);
      localStorage.setItem("token", data.token);
      localStorage.setItem("userName", data.user.name);
      navigate("/readings");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-box">
        <div className="auth-logo">S</div>
        <h2>Welcome back</h2>
        <p className="auth-sub">Sign in to your Sweety account</p>
        {error && <p className="error">{error}</p>}
        <form onSubmit={submit}>
          <label>Email</label>
          <input name="email" type="email" value={form.email} onChange={change} required autoFocus />
          <label>Password</label>
          <input name="password" type="password" value={form.password} onChange={change} required />
          <button className="btn btn-primary" type="submit">Sign in</button>
        </form>
        <p className="switch">No account? <Link to="/register">Create one</Link></p>
      </div>
    </div>
  );
}
