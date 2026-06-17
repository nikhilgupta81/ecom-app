// ============================================================
// Orders.jsx — User Order History
// ============================================================
import { useState, useEffect } from "react";
import { useApi } from "../hooks/useApi";
import { onImgError } from "../utils/img";

const STATUS_COLOR = {
  Processing: "#f59e0b",
  Shipped:    "#3b82f6",
  Delivered:  "#16a34a",
  Cancelled:  "#ef4444",
};

export function Orders() {
  const { apiFetch }   = useApi();
  const [orders,   setOrders]  = useState([]);
  const [loading,  setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/orders/my")
      .then(setOrders)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={s.center}>Loading orders...</div>;

  if (orders.length === 0) {
    return (
      <div style={s.center}>
        <span style={{ fontSize: 50 }}>📦</span>
        <h2>No orders yet</h2>
        <p style={{ color: "#6b7280" }}>Your orders will appear here after checkout</p>
      </div>
    );
  }

  return (
    <div style={s.page}>
      <div style={s.container}>
        <h1 style={s.title}>My Orders</h1>
        <div style={s.list}>
          {orders.map((order) => (
            <div key={order._id} style={s.card}>
              <div style={s.cardHeader}>
                <div>
                  <p style={s.orderId}>Order #{order._id.slice(-8).toUpperCase()}</p>
                  <p style={s.date}>{new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                </div>
                <span style={{ ...s.badge, background: STATUS_COLOR[order.status] + "22", color: STATUS_COLOR[order.status] }}>
                  {order.status}
                </span>
              </div>
              <div style={s.items}>
                {order.items.map((item, i) => (
                  <div key={i} style={s.item}>
                    <img src={item.image} alt={item.name} onError={onImgError} style={s.img} />
                    <div>
                      <p style={s.itemName}>{item.name}</p>
                      <p style={s.itemMeta}>Qty: {item.quantity} · ₹{item.price.toLocaleString()} each</p>
                    </div>
                  </div>
                ))}
              </div>
              <div style={s.cardFooter}>
                <span style={{ color: "#6b7280", fontSize: 14 }}>
                  📍 {order.shippingAddress.city}, {order.shippingAddress.pincode}
                </span>
                <span style={s.total}>Total: ₹{order.totalAmount.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Admin Dashboard
// ============================================================
export function AdminDashboard() {
  const { apiFetch } = useApi();
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/orders").then(setOrders).catch(console.error).finally(() => setLoading(false));
  }, []);

  const totalRevenue = orders.filter(o => o.isPaid).reduce((s, o) => s + o.totalAmount, 0);
  const statusCount  = (st) => orders.filter(o => o.status === st).length;

  const updateStatus = async (id, status) => {
    await apiFetch(`/orders/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) });
    setOrders(orders.map(o => o._id === id ? { ...o, status } : o));
  };

  if (loading) return <div style={s.center}>Loading...</div>;

  return (
    <div style={s.page}>
      <div style={s.container}>
        <h1 style={s.title}>⚡ Admin Dashboard</h1>

        {/* Stats */}
        <div style={a.stats}>
          {[
            { label: "Total Revenue", value: `₹${totalRevenue.toLocaleString()}`, color: "#16a34a" },
            { label: "Total Orders",  value: orders.length, color: "#1d4ed8" },
            { label: "Processing",    value: statusCount("Processing"), color: "#f59e0b" },
            { label: "Delivered",     value: statusCount("Delivered"),  color: "#16a34a" },
          ].map(({ label, value, color }) => (
            <div key={label} style={a.statCard}>
              <p style={a.statLabel}>{label}</p>
              <p style={{ ...a.statValue, color }}>{value}</p>
            </div>
          ))}
        </div>

        {/* Orders table */}
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>All Orders</h2>
        <div style={a.table}>
          <div style={a.tableHeader}>
            <span>Order ID</span><span>Customer</span><span>Amount</span><span>Status</span><span>Update</span>
          </div>
          {orders.map((order) => (
            <div key={order._id} style={a.tableRow}>
              <span style={{ fontSize: 13, color: "#6b7280" }}>#{order._id.slice(-8).toUpperCase()}</span>
              <span style={{ fontSize: 14 }}>{order.user?.name || "—"}</span>
              <span style={{ fontSize: 14, fontWeight: 600 }}>₹{order.totalAmount.toLocaleString()}</span>
              <span style={{ ...a.badge, background: STATUS_COLOR[order.status] + "22", color: STATUS_COLOR[order.status] }}>
                {order.status}
              </span>
              <select
                style={a.select}
                value={order.status}
                onChange={(e) => updateStatus(order._id, e.target.value)}
              >
                {["Processing", "Shipped", "Delivered", "Cancelled"].map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Admin Products Manager
// ============================================================
export function AdminProducts() {
  const { apiFetch } = useApi();
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ name: "", price: "", category: "", stock: "", description: "", image: "" });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    apiFetch("/products?limit=50").then(d => setProducts(d.products)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault(); setMsg("");
    try {
      const p = await apiFetch("/products", { method: "POST", body: JSON.stringify({ ...form, price: Number(form.price), stock: Number(form.stock) }) });
      setProducts([p, ...products]);
      setForm({ name: "", price: "", category: "", stock: "", description: "", image: "" });
      setMsg("✅ Product created!");
    } catch (err) { setMsg("❌ " + err.message); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this product?")) return;
    await apiFetch(`/products/${id}`, { method: "DELETE" });
    setProducts(products.filter(p => p._id !== id));
  };

  if (loading) return <div style={s.center}>Loading...</div>;

  return (
    <div style={s.page}>
      <div style={s.container}>
        <h1 style={s.title}>⚡ Manage Products</h1>

        {/* Add product form */}
        <div style={a.formCard}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Add New Product</h3>
          <form onSubmit={handleCreate} style={a.form}>
            {[["name","Product Name"],["price","Price (₹)"],["category","Category"],["stock","Stock"],["image","Image URL"],["description","Description"]].map(([k, placeholder]) => (
              <input key={k} style={a.input} placeholder={placeholder} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} required />
            ))}
            {msg && <p style={{ color: msg.startsWith("✅") ? "#16a34a" : "#dc2626", fontSize: 13 }}>{msg}</p>}
            <button style={a.addBtn} type="submit">Add Product</button>
          </form>
        </div>

        {/* Products list */}
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: "28px 0 16px" }}>All Products ({products.length})</h2>
        <div style={a.prodGrid}>
          {products.map(p => (
            <div key={p._id} style={a.prodCard}>
              <img src={p.image} alt={p.name} onError={onImgError} style={a.prodImg} />
              <div style={{ padding: "12px" }}>
                <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{p.name}</p>
                <p style={{ fontSize: 13, color: "#6b7280" }}>₹{p.price.toLocaleString()} · Stock: {p.stock}</p>
              </div>
              <button onClick={() => handleDelete(p._id)} style={a.delBtn}>🗑 Delete</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: "100vh", background: "#f9fafb" },
  container: { maxWidth: 1000, margin: "0 auto", padding: "32px 20px" },
  title: { fontSize: 26, fontWeight: 800, marginBottom: 28, color: "#111827" },
  list:  { display: "flex", flexDirection: "column", gap: 16 },
  card:  { background: "#fff", borderRadius: 16, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.07)" },
  cardHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 },
  orderId: { fontSize: 15, fontWeight: 700, color: "#111827" },
  date:    { fontSize: 13, color: "#9ca3af", marginTop: 3 },
  badge:   { padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700 },
  items:   { display: "flex", flexDirection: "column", gap: 10, marginBottom: 14 },
  item:    { display: "flex", gap: 12, alignItems: "center" },
  img:     { width: 56, height: 56, borderRadius: 8, objectFit: "cover" },
  itemName: { fontSize: 14, fontWeight: 600, color: "#111827" },
  itemMeta: { fontSize: 12, color: "#9ca3af", marginTop: 2 },
  cardFooter: { display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #f3f4f6", paddingTop: 14 },
  total: { fontSize: 16, fontWeight: 800, color: "#111827" },
  center: { minHeight: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 },
};

const a = {
  stats: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 16, marginBottom: 36 },
  statCard:  { background: "#fff", borderRadius: 14, padding: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.07)" },
  statLabel: { fontSize: 13, color: "#6b7280", marginBottom: 8 },
  statValue: { fontSize: 26, fontWeight: 800 },
  table: { background: "#fff", borderRadius: 14, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.07)" },
  tableHeader: { display: "grid", gridTemplateColumns: "1.5fr 1.5fr 1fr 1fr 1.2fr", padding: "14px 20px", background: "#f9fafb", borderBottom: "1px solid #e5e7eb", fontSize: 12, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", gap: 12 },
  tableRow:    { display: "grid", gridTemplateColumns: "1.5fr 1.5fr 1fr 1fr 1.2fr", padding: "14px 20px", borderBottom: "1px solid #f3f4f6", alignItems: "center", gap: 12 },
  badge:  { padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, display: "inline-block" },
  select: { padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 13, cursor: "pointer" },
  formCard: { background: "#fff", borderRadius: 16, padding: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.07)", marginBottom: 8 },
  form:     { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  input:    { padding: "11px 14px", borderRadius: 10, border: "2px solid #e5e7eb", fontSize: 14, outline: "none" },
  addBtn:   { gridColumn: "span 2", padding: "13px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: "pointer" },
  prodGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 16 },
  prodCard: { background: "#fff", borderRadius: 14, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.07)" },
  prodImg:  { width: "100%", height: 130, objectFit: "cover" },
  delBtn:   { width: "100%", padding: "8px", background: "#fef2f2", color: "#ef4444", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer" },
};
