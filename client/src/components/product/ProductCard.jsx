// ============================================================
// ProductCard.jsx — Single Product Card UI
// ============================================================
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useToast } from "../../context/ToastContext";
import { onImgError } from "../../utils/img";

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const toast         = useToast();
  const navigate      = useNavigate();
  const [added, setAdded] = useState(false);

  const stars = "★".repeat(Math.round(product.rating)) + "☆".repeat(5 - Math.round(product.rating));
  const goToDetail = () => navigate(`/product/${product._id}`);

  const handleAdd = (e) => {
    e.stopPropagation();
    addToCart(product);
    toast?.success(`${product.name} added to cart`, "🛒");
    setAdded(true);
    setTimeout(() => setAdded(false), 1300);
  };

  return (
    <div className="card-hover" style={styles.card}>
      {/* Product image */}
      <div style={styles.imgWrap} onClick={goToDetail}>
        <img src={product.image} alt={product.name} onError={onImgError} className="zoom-img" style={styles.img} />
        {product.stock === 0 && <div style={styles.outOfStock}>Out of Stock</div>}
      </div>

      <div style={styles.body}>
        <p style={styles.category}>{product.category}</p>
        <h3 style={styles.name} onClick={goToDetail}>
          {product.name}
        </h3>

        {/* Rating */}
        <div style={styles.rating}>
          <span style={styles.stars}>{stars}</span>
          <span style={styles.reviewCount}>({product.numReviews})</span>
        </div>

        {/* Price + Add to cart */}
        <div style={styles.footer}>
          <span style={styles.price}>₹{product.price.toLocaleString()}</span>
          <button
            className="btn"
            style={{
              ...styles.addBtn,
              background: added ? "#16a34a" : "#1d4ed8",
              opacity: product.stock === 0 ? 0.5 : 1,
            }}
            disabled={product.stock === 0}
            onClick={handleAdd}
          >
            {product.stock === 0 ? "Sold Out" : added ? "✓ Added" : "+ Add"}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  card: {
    background: "#fff", borderRadius: 16, overflow: "hidden",
    boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
    transition: "transform 0.2s, box-shadow 0.2s",
    cursor: "default",
  },
  imgWrap: {
    position: "relative", height: 200, overflow: "hidden", cursor: "pointer",
    background: "#f3f4f6",
  },
  img: { width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.3s" },
  outOfStock: {
    position: "absolute", top: 10, right: 10,
    background: "#ef4444", color: "#fff", borderRadius: 6,
    padding: "3px 8px", fontSize: 11, fontWeight: 700,
  },
  body:     { padding: "14px 16px 16px" },
  category: { fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 },
  name: {
    fontSize: 15, fontWeight: 700, color: "#111827",
    marginBottom: 8, cursor: "pointer", lineHeight: 1.3,
    display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
  },
  rating:      { display: "flex", alignItems: "center", gap: 6, marginBottom: 12 },
  stars:       { color: "#f59e0b", fontSize: 13 },
  reviewCount: { fontSize: 12, color: "#9ca3af" },
  footer:      { display: "flex", alignItems: "center", justifyContent: "space-between" },
  price: { fontSize: 18, fontWeight: 800, color: "#111827" },
  addBtn: {
    background: "#1d4ed8", color: "#fff", border: "none",
    borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600,
    transition: "background 0.2s",
  },
};
