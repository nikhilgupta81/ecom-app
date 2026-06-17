// ============================================================
// useApi.js — Reusable API Call Hook
// ============================================================
//
// Instead of writing fetch() + error handling in every component,
// this hook handles it all. Components just call apiFetch().
//
// Automatically:
//   - Adds Authorization: Bearer <token> header
//   - Sets Content-Type: application/json
//   - Throws errors with readable messages
// ============================================================

import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export function useApi() {
  const { token } = useAuth();

  const apiFetch = async (endpoint, options = {}) => {
    const headers = { "Content-Type": "application/json" };

    // Attach JWT token if user is logged in
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: { ...headers, ...options.headers },
    });

    const data = await res.json();

    // Throw error with server message so components can catch it
    if (!res.ok) throw new Error(data.message || "Something went wrong");

    return data;
  };

  return { apiFetch };
}
