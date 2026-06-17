// ============================================================
// Cart.jsx — Shopping Cart Page
// ============================================================
import { useState } from "react";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { useToast } from "../context/ToastContext";
import { onImgError } from "../utils/img";

export function Cart() {
  const { cart, removeFromCart, updateQuantity, totalAmount, itemCount } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (cart.length === 0) {
    return (
      <div style={styles.empty}>
        <span style={{ fontSize: 60 }}>🛒</span>
        <h2>Your cart is empty</h2>
        <p style={{ color: "#6b7280" }}>Add some products to get started</p>
        <button style={styles.shopBtn} onClick={() => navigate("/")}>Continue Shopping</button>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h1 style={styles.title}>Shopping Cart ({itemCount} items)</h1>

        <div style={styles.layout}>
          {/* Cart items */}
          <div style={styles.items}>
            {cart.map((item) => (
              <div key={item._id} style={styles.item}>
                <img src={item.image} alt={item.name} onError={onImgError} style={styles.img} />
                <div style={{ flex: 1 }}>
                  <p style={styles.itemName}>{item.name}</p>
                  <p style={styles.itemPrice}>₹{item.price.toLocaleString()}</p>
                  <div style={styles.qtyRow}>
                    <button style={styles.qtyBtn} onClick={() => updateQuantity(item._id, item.quantity - 1)}>−</button>
                    <span style={styles.qty}>{item.quantity}</span>
                    <button style={styles.qtyBtn} onClick={() => updateQuantity(item._id, item.quantity + 1)}>+</button>
                    <button style={styles.removeBtn} onClick={() => removeFromCart(item._id)}>🗑 Remove</button>
                  </div>
                </div>
                <p style={styles.subtotal}>₹{(item.price * item.quantity).toLocaleString()}</p>
              </div>
            ))}
          </div>

          {/* Order summary */}
          <div style={styles.summary}>
            <h3 style={styles.summaryTitle}>Order Summary</h3>
            <div style={styles.summaryRow}><span>Subtotal</span><span>₹{totalAmount.toLocaleString()}</span></div>
            <div style={styles.summaryRow}><span>Shipping</span><span style={{ color: "#16a34a" }}>FREE</span></div>
            <hr style={{ border: "none", borderTop: "1px solid #e5e7eb", margin: "12px 0" }} />
            <div style={{ ...styles.summaryRow, fontWeight: 700, fontSize: 18 }}>
              <span>Total</span><span>₹{totalAmount.toLocaleString()}</span>
            </div>
            <button
              style={styles.checkoutBtn}
              onClick={() => user ? navigate("/checkout") : navigate("/login")}
            >
              {user ? "Proceed to Checkout →" : "Login to Checkout"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Checkout.jsx — Stripe Payment Page
// ============================================================
// Note: useState/useApi are imported here; useCart, useAuth and
// useNavigate are already imported at the top of this file.

export function Checkout() {
  const { cart, totalAmount, clearCart } = useCart();
  const { user } = useAuth();
  const { apiFetch } = useApi();
  const toast = useToast();
  const navigate = useNavigate();

  const [address, setAddress] = useState({ street: "", city: "", pincode: "" });
  const [cardNo,  setCardNo]  = useState("");
  const [expiry,  setExpiry]  = useState("");
  const [cvv,     setCvv]     = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!address.street || !address.city || !address.pincode) {
      setError("Please fill in all address fields"); return;
    }
    setLoading(true); setError("");
    try {
      // Step 1: Create Stripe PaymentIntent on server
      const { clientSecret, id } = await apiFetch("/payment/create-intent", {
        method: "POST", body: JSON.stringify({ amount: totalAmount }),
      });

      // Step 2: In a real app, use Stripe.js to confirm payment with clientSecret
      // For demo we skip confirmation and treat clientSecret existence as success
      // In production: await stripe.confirmCardPayment(clientSecret, { payment_method: { card } })

      // Step 3: Save order in MongoDB
      const orderItems = cart.map((i) => ({
        product: i._id, name: i.name, image: i.image, price: i.price, quantity: i.quantity,
      }));
      await apiFetch("/orders", {
        method: "POST",
        body: JSON.stringify({ items: orderItems, shippingAddress: address, totalAmount, paymentIntentId: id }),
      });

      clearCart();
      toast?.success("Order placed successfully!", "🎉");
      navigate("/orders");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div style={cStyles.empty}>
        <p>Your cart is empty.</p>
        <button onClick={() => navigate("/")} style={cStyles.btn}>Go Shopping</button>
      </div>
    );
  }

  return (
    <div style={cStyles.page}>
      <div style={cStyles.container}>
        <h1 style={cStyles.title}>Checkout</h1>
        <div style={cStyles.layout}>
          {/* Checkout form */}
          <form onSubmit={handlePlaceOrder} style={cStyles.form}>
            <h3 style={cStyles.secTitle}>🏠 Shipping Address</h3>
            <input style={cStyles.input} placeholder="Street address" value={address.street}  onChange={(e) => setAddress({ ...address, street:  e.target.value })} />
            <div style={{ display: "flex", gap: 12 }}>
              <input style={cStyles.input} placeholder="City"    value={address.city}    onChange={(e) => setAddress({ ...address, city:    e.target.value })} />
              <input style={cStyles.input} placeholder="Pincode" value={address.pincode} onChange={(e) => setAddress({ ...address, pincode: e.target.value })} />
            </div>

            <h3 style={{ ...cStyles.secTitle, marginTop: 24 }}>💳 Card Details</h3>
            <div style={cStyles.testCard}>
              <b>Test Card:</b> 4242 4242 4242 4242 | Any future date | Any CVV
            </div>
            <input style={cStyles.input} placeholder="Card Number (4242 4242 4242 4242)" value={cardNo} onChange={(e) => setCardNo(e.target.value)} maxLength={19} />
            <div style={{ display: "flex", gap: 12 }}>
              <input style={cStyles.input} placeholder="MM/YY" value={expiry} onChange={(e) => setExpiry(e.target.value)} maxLength={5} />
              <input style={cStyles.input} placeholder="CVV"   value={cvv}    onChange={(e) => setCvv(e.target.value)}    maxLength={3} />
            </div>
            {error && <p style={cStyles.error}>{error}</p>}
            <button type="submit" style={cStyles.placeBtn} disabled={loading}>
              {loading ? "Processing payment..." : `Pay ₹${totalAmount.toLocaleString()}`}
            </button>
          </form>

          {/* Order summary */}
          <div style={cStyles.summary}>
            <h3 style={cStyles.secTitle}>Order Summary</h3>
            {cart.map((i) => (
              <div key={i._id} style={cStyles.summaryItem}>
                <span>{i.name} × {i.quantity}</span>
                <span>₹{(i.price * i.quantity).toLocaleString()}</span>
              </div>
            ))}
            <hr style={{ border: "none", borderTop: "1px solid #e5e7eb", margin: "14px 0" }} />
            <div style={{ ...cStyles.summaryItem, fontWeight: 700, fontSize: 18 }}>
              <span>Total</span><span>₹{totalAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Styles
const styles = {
  page: { minHeight: "100vh", background: "#f9fafb" },
  container: { maxWidth: 1000, margin: "0 auto", padding: "32px 20px" },
  title: { fontSize: 26, fontWeight: 800, marginBottom: 28, color: "#111827" },
  layout: { display: "flex", gap: 28, flexWrap: "wrap" },
  items: { flex: 2, display: "flex", flexDirection: "column", gap: 16, minWidth: 280 },
  item:  { background: "#fff", borderRadius: 14, padding: 16, display: "flex", gap: 16, alignItems: "flex-start", boxShadow: "0 1px 3px rgba(0,0,0,0.07)" },
  img:   { width: 90, height: 90, objectFit: "cover", borderRadius: 10 },
  itemName:  { fontSize: 15, fontWeight: 700, color: "#111827", marginBottom: 4 },
  itemPrice: { fontSize: 14, color: "#6b7280", marginBottom: 10 },
  qtyRow:    { display: "flex", alignItems: "center", gap: 10 },
  qtyBtn:    { width: 28, height: 28, borderRadius: 6, border: "1px solid #e5e7eb", background: "#f9fafb", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" },
  qty:       { fontSize: 15, fontWeight: 700, minWidth: 24, textAlign: "center" },
  removeBtn: { border: "none", background: "none", color: "#ef4444", fontSize: 13, cursor: "pointer" },
  subtotal:  { fontSize: 16, fontWeight: 700, color: "#111827", whiteSpace: "nowrap" },
  summary: { flex: 1, minWidth: 240, background: "#fff", borderRadius: 16, padding: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.07)", alignSelf: "flex-start" },
  summaryTitle: { fontSize: 18, fontWeight: 700, marginBottom: 18, color: "#111827" },
  summaryRow:   { display: "flex", justifyContent: "space-between", marginBottom: 12, fontSize: 15 },
  checkoutBtn:  { width: "100%", padding: "14px", marginTop: 20, background: "#16a34a", color: "#fff", border: "none", borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: "pointer" },
  empty: { minHeight: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 },
  shopBtn: { marginTop: 8, padding: "10px 24px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer" },
};

const cStyles = {
  page: { minHeight: "100vh", background: "#f9fafb" },
  container: { maxWidth: 900, margin: "0 auto", padding: "32px 20px" },
  title: { fontSize: 26, fontWeight: 800, marginBottom: 28, color: "#111827" },
  layout: { display: "flex", gap: 24, flexWrap: "wrap" },
  form:  { flex: 2, minWidth: 280, display: "flex", flexDirection: "column", gap: 12 },
  summary: { flex: 1, minWidth: 240, background: "#fff", borderRadius: 16, padding: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.07)", alignSelf: "flex-start" },
  secTitle: { fontSize: 16, fontWeight: 700, color: "#111827", marginBottom: 8 },
  input: { padding: "12px 14px", borderRadius: 10, border: "2px solid #e5e7eb", fontSize: 15, outline: "none", width: "100%" },
  testCard: { background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "#1e40af" },
  error:    { color: "#dc2626", fontSize: 13 },
  placeBtn: { padding: "14px", background: "#16a34a", color: "#fff", border: "none", borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: "pointer", marginTop: 8 },
  summaryItem: { display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: 14, color: "#374151" },
  empty: { minHeight: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 },
  btn:   { padding: "10px 24px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 10, cursor: "pointer" },
};
