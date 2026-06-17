// ============================================================
// ProtectedRoute.jsx — Auth Guard for Routes
// ============================================================
//
// Usage in App.jsx:
//   <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
//   <Route path="/admin" element={<ProtectedRoute adminOnly><Dashboard /></ProtectedRoute>} />
//
// HOW IT WORKS:
//   - If not logged in → redirect to /login
//   - If adminOnly and not admin → redirect to /
//   - Otherwise → render children normally
// ============================================================

import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();

  if (loading) return <div style={styles.loading}>Loading...</div>;
  if (!user)   return <Navigate to="/login" replace />;
  if (adminOnly && !user.isAdmin) return <Navigate to="/" replace />;

  return children;
}

const styles = {
  loading: {
    display: "flex", alignItems: "center", justifyContent: "center",
    height: "100vh", fontSize: 18, color: "#6b7280",
  },
};
