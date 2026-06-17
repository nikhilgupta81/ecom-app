// ============================================================
// Login.jsx
// ============================================================
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export function Login() {
  const { login }    = useAuth();
  const navigate     = useNavigate();
  const [form,  setForm]  = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res  = await fetch(`${API_URL}/auth/login`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      login(data);
      navigate(data.isAdmin ? "/admin" : "/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h2 style={styles.title}>Welcome Back 👋</h2>
        <p style={styles.sub}>Login to your ShopEasy account</p>
        <form onSubmit={handleSubmit} style={styles.form}>
          <input style={styles.input} type="email"    placeholder="Email"    value={form.email}    onChange={(e) => setForm({ ...form, email:    e.target.value })} required />
          <input style={styles.input} type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          {error && <p style={styles.error}>{error}</p>}
          <button style={styles.btn} disabled={loading}>{loading ? "Logging in..." : "Login"}</button>
        </form>
        <p style={styles.footer}>Don't have an account? <Link to="/register" style={styles.link}>Sign up</Link></p>
        <p style={{ ...styles.footer, marginTop: 4, color: "#9ca3af", fontSize: 12 }}>
          Admin demo: admin@ecom.com / admin123
        </p>
      </div>
    </div>
  );
}

// ============================================================
// Register.jsx
// ============================================================
export function Register() {
  const { login }  = useAuth();
  const navigate   = useNavigate();
  const [form,  setForm]  = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res  = await fetch(`${API_URL}/auth/register`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      login(data);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h2 style={styles.title}>Create Account</h2>
        <p style={styles.sub}>Join ShopEasy today</p>
        <form onSubmit={handleSubmit} style={styles.form}>
          <input style={styles.input} type="text"     placeholder="Full Name" value={form.name}     onChange={(e) => setForm({ ...form, name:     e.target.value })} required />
          <input style={styles.input} type="email"    placeholder="Email"     value={form.email}    onChange={(e) => setForm({ ...form, email:    e.target.value })} required />
          <input style={styles.input} type="password" placeholder="Password (min 6 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          {error && <p style={styles.error}>{error}</p>}
          <button style={styles.btn} disabled={loading}>{loading ? "Creating..." : "Create Account"}</button>
        </form>
        <p style={styles.footer}>Already have an account? <Link to="/login" style={styles.link}>Login</Link></p>
      </div>
    </div>
  );
}

const styles = {
  page:  { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f3f4f6", padding: 20 },
  card:  { background: "#fff", borderRadius: 20, padding: "40px 36px", width: "100%", maxWidth: 400, boxShadow: "0 10px 30px rgba(0,0,0,0.1)" },
  title: { fontSize: 26, fontWeight: 800, color: "#111827", marginBottom: 6 },
  sub:   { color: "#6b7280", fontSize: 14, marginBottom: 28 },
  form:  { display: "flex", flexDirection: "column", gap: 14 },
  input: { padding: "12px 14px", borderRadius: 10, border: "2px solid #e5e7eb", fontSize: 15, outline: "none" },
  error: { color: "#dc2626", fontSize: 13 },
  btn:   { padding: "13px", background: "linear-gradient(135deg,#1d4ed8,#3b82f6)", color: "#fff", border: "none", borderRadius: 10, fontSize: 15, fontWeight: 700, marginTop: 4 },
  footer: { textAlign: "center", marginTop: 20, fontSize: 14, color: "#6b7280" },
  link:   { color: "#1d4ed8", fontWeight: 600 },
};
