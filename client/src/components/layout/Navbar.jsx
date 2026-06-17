// ============================================================
// Navbar.jsx — Top Navigation Bar
// ============================================================
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount }    = useCart();
  const navigate         = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav style={styles.nav}>
      <div style={styles.inner}>
        {/* Logo */}
        <Link to="/" style={styles.logo}>🛒 ShopEasy</Link>

        {/* Right side */}
        <div style={styles.right}>
          {/* Cart icon with badge */}
          <Link to="/cart" className="nav-link" style={styles.cartBtn}>
            🛍️ Cart
            {itemCount > 0 && (
              // key={itemCount} re-mounts the badge so the pop animation replays on change
              <span key={itemCount} className="badge-pop" style={styles.badge}>{itemCount}</span>
            )}
          </Link>

          {user ? (
            <>
              <Link to="/orders" className="nav-link" style={styles.link}>My Orders</Link>
              {user.isAdmin && (
                <Link to="/admin" className="nav-link" style={{ ...styles.link, color: "#f59e0b" }}>Admin ⚡</Link>
              )}
              <span style={styles.username}>Hi, {user.name.split(" ")[0]}</span>
              <button onClick={handleLogout} className="btn" style={styles.logoutBtn}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login"    className="nav-link" style={styles.link}>Login</Link>
              <Link to="/register" className="btn" style={styles.signupBtn}>Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

const styles = {
  nav: {
    background: "#fff",
    borderBottom: "1px solid #e5e7eb",
    position: "sticky", top: 0, zIndex: 100,
    boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
  },
  inner: {
    maxWidth: 1200, margin: "0 auto",
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0 20px", height: 64,
  },
  logo: { fontSize: 22, fontWeight: 800, color: "#1d4ed8" },
  right: { display: "flex", alignItems: "center", gap: 16 },
  link:  { fontSize: 14, color: "#374151", fontWeight: 500 },
  cartBtn: {
    position: "relative", fontSize: 14, color: "#374151",
    fontWeight: 600, display: "flex", alignItems: "center", gap: 4,
  },
  badge: {
    position: "absolute", top: -8, right: -10,
    background: "#ef4444", color: "#fff",
    borderRadius: "50%", width: 18, height: 18,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 11, fontWeight: 700,
  },
  username: { fontSize: 14, color: "#6b7280" },
  logoutBtn: {
    background: "none", border: "1px solid #e5e7eb", borderRadius: 8,
    padding: "6px 12px", fontSize: 13, color: "#6b7280",
  },
  signupBtn: {
    background: "#1d4ed8", color: "#fff", borderRadius: 8,
    padding: "8px 16px", fontSize: 13, fontWeight: 600,
  },
};
