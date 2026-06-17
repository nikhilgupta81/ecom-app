// ============================================================
// AuthContext.jsx — Global Authentication State
// ============================================================
//
// WHY CONTEXT API?
// Instead of passing user/token as props through every component,
// we store it globally. Any component can call useAuth() to
// get the current user or login/logout functions.
//
// HOW IT WORKS:
//   1. AuthProvider wraps the whole app in App.jsx
//   2. On mount → checks localStorage for saved token/user
//   3. login() saves to state + localStorage
//   4. logout() clears state + localStorage
//   5. Any component: const { user, login, logout } = useAuth()
// ============================================================

import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load — restore user from localStorage (persist login across refreshes)
  useEffect(() => {
    const saved = localStorage.getItem("ecom_user");
    if (saved) setUser(JSON.parse(saved));
    setLoading(false);
  }, []);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem("ecom_user", JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("ecom_user");
  };

  // token is stored inside user object { _id, name, email, isAdmin, token }
  const token = user?.token || null;

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook — shorter to use than useContext(AuthContext) everywhere
export const useAuth = () => useContext(AuthContext);
