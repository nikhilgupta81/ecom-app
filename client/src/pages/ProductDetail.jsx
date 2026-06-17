// ============================================================
// ProductDetail.jsx — Single Product Page
// ============================================================
// Fetches one product (GET /api/products/:id), lets the shopper
// pick a quantity and add to cart, read & write reviews, and see
// AI "Recommended for you" picks seeded by this product.
// ============================================================
import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { onImgError } from "../utils/img";
import Recommendations from "../components/product/Recommendations";

export default function ProductDetail() {
  const { id }       = useParams();
  const { apiFetch } = useApi();
  const { addToCart } = useCart();
  const { user }     = useAuth();
  const toast        = useToast();
  const navigate     = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty,     setQty]     = useState(1);
  const [activeImg, setActiveImg] = useState(0);

  const load = () =>
    apiFetch(`/products/${id}`)
      .then(setProduct)
      .catch((err) => toast?.error(err.message))
      .finally(() => setLoading(false));

  useEffect(() => { setLoading(true); setQty(1); setActiveImg(0); load(); }, [id]); // eslint-disable-line

  if (loading)   return <DetailSkeleton />;
  if (!product)  return <div style={s.center}><h2>Product not found</h2><Link to="/" style={s.backLink}>← Back to shop</Link></div>;

  const inStock = product.stock > 0;
  const stars   = "★".repeat(Math.round(product.rating)) + "☆".repeat(5 - Math.round(product.rating));
  const gallery = product.images?.length ? product.images : [product.image];
  const mainImg = gallery[activeImg] || gallery[0];

  const handleAdd = () => {
    addToCart(product, qty);
    toast?.success(`${qty} × ${product.name} added`, "🛒");
  };
  const handleBuyNow = () => { addToCart(product, qty); navigate("/cart"); };

  return (
    <div style={s.page}>
      <div style={s.container}>
        <button className="btn" style={s.back} onClick={() => navigate(-1)}>← Back</button>

        <div className="fade-in" style={s.layout}>
          {/* Image gallery */}
          <div style={s.gallery}>
            <div style={s.imgWrap}>
              <img key={mainImg} src={mainImg} alt={product.name} onError={onImgError} className="fade-in-soft" style={s.img} />
              {!inStock && <div style={s.soldOut}>Out of Stock</div>}
            </div>
            {gallery.length > 1 && (
              <div style={s.thumbs}>
                {gallery.map((src, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    style={{ ...s.thumb, borderColor: i === activeImg ? "#1d4ed8" : "#e5e7eb" }}
                  >
                    <img src={src} alt={`${product.name} ${i + 1}`} onError={onImgError} style={s.thumbImg} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div style={s.info}>
            <p style={s.category}>{product.category}</p>
            <h1 style={s.name}>{product.name}</h1>

            <div style={s.ratingRow}>
              <span style={s.stars}>{stars}</span>
              <span style={s.reviewCount}>
                {product.rating?.toFixed(1) || "0.0"} · {product.numReviews} review{product.numReviews === 1 ? "" : "s"}
              </span>
            </div>

            <p style={s.price}>₹{product.price.toLocaleString()}</p>
            <p style={s.desc}>{product.description}</p>

            <div style={s.stockRow}>
              <span style={{ ...s.stockDot, background: inStock ? "#16a34a" : "#ef4444" }} />
              <span style={{ color: inStock ? "#16a34a" : "#ef4444", fontWeight: 600, fontSize: 14 }}>
                {inStock ? `In stock (${product.stock} available)` : "Currently unavailable"}
              </span>
            </div>

            {inStock && (
              <div style={s.actions}>
                <div style={s.qtyBox}>
                  <button className="btn" style={s.qtyBtn} onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                  <span style={s.qtyVal}>{qty}</span>
                  <button className="btn" style={s.qtyBtn} onClick={() => setQty((q) => Math.min(product.stock, q + 1))}>+</button>
                </div>
                <button className="btn" style={s.addBtn} onClick={handleAdd}>🛒 Add to Cart</button>
                <button className="btn" style={s.buyBtn} onClick={handleBuyNow}>Buy Now</button>
              </div>
            )}
          </div>
        </div>

        {/* Reviews */}
        <Reviews product={product} user={user} apiFetch={apiFetch} toast={toast} onAdded={load} />

        {/* AI recommendations seeded by this product */}
        <Recommendations productId={id} title="You may also like" />
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// Reviews block (list + add form for logged-in shoppers)
// ------------------------------------------------------------
function Reviews({ product, user, apiFetch, toast, onAdded }) {
  const [rating, setRating]   = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy]       = useState(false);

  const alreadyReviewed = user && product.reviews?.some((r) => r.name === user.name);

  const submit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    try {
      await apiFetch(`/products/${product._id}/reviews`, {
        method: "POST", body: JSON.stringify({ rating, comment }),
      });
      toast?.success("Review added", "⭐");
      setComment("");
      onAdded();
    } catch (err) {
      toast?.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section style={s.reviews}>
      <h2 style={s.secTitle}>Reviews ({product.numReviews})</h2>

      {product.reviews?.length ? (
        <div style={s.reviewList}>
          {product.reviews.map((r, i) => (
            <div key={i} style={s.reviewCard}>
              <div style={s.reviewHead}>
                <span style={s.reviewName}>{r.name}</span>
                <span style={s.reviewStars}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
              </div>
              <p style={s.reviewText}>{r.comment}</p>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ color: "#9ca3af", fontSize: 14, marginBottom: 20 }}>No reviews yet — be the first!</p>
      )}

      {!user ? (
        <p style={s.loginHint}><Link to="/login" style={s.backLink}>Log in</Link> to leave a review.</p>
      ) : alreadyReviewed ? (
        <p style={{ color: "#6b7280", fontSize: 14 }}>✓ You've already reviewed this product.</p>
      ) : (
        <form onSubmit={submit} style={s.reviewForm}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Your rating:</span>
            <StarPicker value={rating} onChange={setRating} />
          </div>
          <textarea
            style={s.textarea}
            placeholder="Share your thoughts about this product..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
          />
          <button className="btn" style={s.submitBtn} disabled={busy}>
            {busy ? "Posting..." : "Post Review"}
          </button>
        </form>
      )}
    </section>
  );
}

function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}
          style={{ cursor: "pointer", fontSize: 24, color: (hover || value) >= n ? "#f59e0b" : "#d1d5db", transition: "color 0.15s" }}
        >★</span>
      ))}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.layout}>
          <div className="skeleton" style={{ flex: 1, minWidth: 280, height: 380, borderRadius: 18 }} />
          <div style={{ flex: 1, minWidth: 280 }}>
            <div className="skeleton" style={{ height: 14, width: "30%", marginBottom: 14 }} />
            <div className="skeleton" style={{ height: 28, width: "75%", marginBottom: 18 }} />
            <div className="skeleton" style={{ height: 16, width: "45%", marginBottom: 22 }} />
            <div className="skeleton" style={{ height: 26, width: "35%", marginBottom: 22 }} />
            <div className="skeleton" style={{ height: 60, width: "100%", marginBottom: 22 }} />
            <div className="skeleton" style={{ height: 46, width: "60%" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: "100vh", background: "#f9fafb" },
  container: { maxWidth: 1000, margin: "0 auto", padding: "28px 20px" },
  back: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "8px 16px", fontSize: 14, fontWeight: 600, color: "#374151", marginBottom: 22 },
  backLink: { color: "#1d4ed8", fontWeight: 600 },
  layout: { display: "flex", gap: 36, flexWrap: "wrap", alignItems: "flex-start" },
  gallery: { flex: 1, minWidth: 280 },
  imgWrap: { position: "relative", background: "#fff", borderRadius: 18, overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.08)" },
  img: { width: "100%", height: 420, objectFit: "cover", display: "block" },
  thumbs: { display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" },
  thumb: { width: 72, height: 72, borderRadius: 10, overflow: "hidden", border: "2px solid #e5e7eb", padding: 0, background: "#fff", transition: "border-color 0.15s" },
  thumbImg: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  soldOut: { position: "absolute", top: 16, right: 16, background: "#ef4444", color: "#fff", borderRadius: 8, padding: "5px 12px", fontSize: 12, fontWeight: 700 },
  info: { flex: 1, minWidth: 280 },
  category: { fontSize: 12, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 8 },
  name: { fontSize: 30, fontWeight: 800, color: "#111827", lineHeight: 1.2, marginBottom: 14 },
  ratingRow: { display: "flex", alignItems: "center", gap: 10, marginBottom: 18 },
  stars: { color: "#f59e0b", fontSize: 18 },
  reviewCount: { fontSize: 14, color: "#6b7280" },
  price: { fontSize: 32, fontWeight: 800, color: "#111827", marginBottom: 18 },
  desc: { fontSize: 15, color: "#4b5563", lineHeight: 1.7, marginBottom: 22 },
  stockRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 24 },
  stockDot: { width: 9, height: 9, borderRadius: "50%", display: "inline-block" },
  actions: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" },
  qtyBox: { display: "flex", alignItems: "center", gap: 14, background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "6px 12px" },
  qtyBtn: { width: 30, height: 30, borderRadius: 7, border: "1px solid #e5e7eb", background: "#f9fafb", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" },
  qtyVal: { fontSize: 16, fontWeight: 700, minWidth: 22, textAlign: "center" },
  addBtn: { background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 10, padding: "13px 22px", fontSize: 15, fontWeight: 700 },
  buyBtn: { background: "#16a34a", color: "#fff", border: "none", borderRadius: 10, padding: "13px 22px", fontSize: 15, fontWeight: 700 },
  center: { minHeight: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 },

  reviews: { marginTop: 44 },
  secTitle: { fontSize: 20, fontWeight: 800, color: "#111827", marginBottom: 18 },
  reviewList: { display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 },
  reviewCard: { background: "#fff", borderRadius: 12, padding: 16, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" },
  reviewHead: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  reviewName: { fontWeight: 700, fontSize: 14, color: "#111827" },
  reviewStars: { color: "#f59e0b", fontSize: 14 },
  reviewText: { fontSize: 14, color: "#4b5563", lineHeight: 1.6 },
  loginHint: { fontSize: 14, color: "#6b7280" },
  reviewForm: { background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.06)", display: "flex", flexDirection: "column", gap: 14, maxWidth: 520 },
  textarea: { padding: "12px 14px", borderRadius: 10, border: "2px solid #e5e7eb", fontSize: 14, outline: "none", resize: "vertical" },
  submitBtn: { alignSelf: "flex-start", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 10, padding: "11px 22px", fontSize: 14, fontWeight: 700 },
};
