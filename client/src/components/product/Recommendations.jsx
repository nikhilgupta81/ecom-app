// ============================================================
// Recommendations.jsx — "Recommended for you" section
// ============================================================
//
// Calls the AI recommendation engine (/api/recommendations).
// - Passes the current cart so suggestions adapt to it.
// - useApi attaches the JWT automatically, so logged-in shoppers
//   get recommendations personalized to their order history.
// - Renders nothing while loading or if there's nothing to show.
// ============================================================
import { useState, useEffect } from "react";
import { useApi } from "../../hooks/useApi";
import { useCart } from "../../context/CartContext";
import ProductCard from "./ProductCard";

export default function Recommendations({ productId, title = "Recommended for you" }) {
  const { apiFetch } = useApi();
  const { cart } = useCart();
  const [recs, setRecs]       = useState([]);
  const [source, setSource]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams({ limit: "4" });
    if (productId) params.set("productId", productId);
    cart.forEach((i) => params.append("cart", i.name));

    apiFetch(`/recommendations?${params}`)
      .then((d) => { setRecs(d.recommendations || []); setSource(d.source); })
      .catch((err) => console.error("recommendations:", err.message))
      .finally(() => setLoading(false));
    // Re-fetch when the seed product changes (cart kept intentionally simple).
  }, [productId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading || recs.length === 0) return null;

  return (
    <section style={styles.section}>
      <div style={styles.header}>
        <h2 style={styles.title}>✨ {title}</h2>
        <span style={styles.badge}>
          {source === "openai" ? "Powered by OpenAI" : "Smart picks"}
        </span>
      </div>
      <div style={styles.grid}>
        {recs.map(({ product, reason }) => (
          <div key={product._id} style={styles.cardWrap}>
            <ProductCard product={product} />
            {reason && (
              <p style={styles.reason}>
                <span style={styles.spark}>✨</span> {reason}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

const styles = {
  section: {
    background: "linear-gradient(135deg, #faf5ff, #eff6ff)",
    border: "1px solid #e9d5ff",
    borderRadius: 18,
    padding: "22px 22px 26px",
    marginBottom: 32,
  },
  header: { display: "flex", alignItems: "center", gap: 12, marginBottom: 18, flexWrap: "wrap" },
  title:  { fontSize: 20, fontWeight: 800, color: "#111827" },
  badge: {
    fontSize: 11, fontWeight: 700, color: "#6d28d9",
    background: "#ede9fe", border: "1px solid #ddd6fe",
    borderRadius: 20, padding: "4px 12px", textTransform: "uppercase", letterSpacing: 0.5,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
    gap: 18,
  },
  cardWrap: { display: "flex", flexDirection: "column" },
  reason: {
    marginTop: 8, fontSize: 12.5, lineHeight: 1.4,
    color: "#6d28d9", fontStyle: "italic", padding: "0 4px",
  },
  spark: { fontStyle: "normal" },
};
