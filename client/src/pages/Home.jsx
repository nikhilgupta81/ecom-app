// ============================================================
// Home.jsx — Product Listing Page (Search + Category Filter)
// ============================================================
import { useState, useEffect } from "react";
import { useApi } from "../hooks/useApi";
import ProductCard from "../components/product/ProductCard";
import Recommendations from "../components/product/Recommendations";

const CATEGORIES = ["All", "Electronics", "Footwear", "Accessories", "Apparel", "Sports"];

export default function Home() {
  const { apiFetch }  = useApi();
  const [products,   setProducts]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState(""); // immediate input value
  const [query,      setQuery]      = useState(""); // debounced — drives the fetch
  const [category,   setCategory]   = useState("All");
  const [page,       setPage]       = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total,      setTotal]      = useState(0);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 8 });
      if (query && query.trim())          params.set("search",   query.trim());
      if (category && category !== "All") params.set("category", category);

      const data = await apiFetch(`/products?${params}`);
      setProducts(data.products);
      setTotalPages(data.pages);
      setTotal(data.total);
    } catch (err) {
      console.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Debounce typing → only fetch 350ms after the user stops typing
  useEffect(() => {
    const t = setTimeout(() => { setQuery(search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  // Fetch whenever the debounced query, category, or page changes
  useEffect(() => { fetchProducts(); }, [query, category, page]);

  const handleSearch   = (val) => setSearch(val);
  const handleCategory = (cat) => { setCategory(cat); setPage(1); };
  const clearSearch    = () => { setSearch(""); setQuery(""); setCategory("All"); setPage(1); };

  // "Browsing" = no active search/filter → show recommendations.
  const isBrowsing = !query.trim() && category === "All";

  return (
    <div style={styles.page}>
      {/* Hero banner */}
      <div style={styles.hero}>
        <h1 style={styles.heroTitle}>Shop the Best Deals 🛒</h1>
        <p style={styles.heroSub}>Free delivery on orders above ₹999</p>
        {/* Search bar */}
        <div style={styles.searchWrap}>
          <input
            style={styles.searchInput}
            placeholder="Search products..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
          <span style={styles.searchIcon}>🔍</span>
        </div>
      </div>

      <div style={styles.container}>
        {/* AI-powered recommendations — only while browsing, hidden during search/filter */}
        {isBrowsing && <Recommendations />}

        {/* Category pills */}
        <div style={styles.categories}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className="btn"
              style={{
                ...styles.catBtn,
                background: category === cat ? "#1d4ed8" : "#fff",
                color:      category === cat ? "#fff"    : "#374151",
                borderColor: category === cat ? "#1d4ed8" : "#e5e7eb",
              }}
              onClick={() => handleCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Results header — shows search/filter is active */}
        {!isBrowsing && !loading && (
          <div style={styles.resultsBar}>
            <span style={styles.resultsText}>
              {total} result{total === 1 ? "" : "s"}
              {query.trim() && <> for “<b>{query.trim()}</b>”</>}
              {category !== "All" && <> in <b>{category}</b></>}
            </span>
            <button className="btn" style={styles.clearBtn} onClick={clearSearch}>✕ Clear</button>
          </div>
        )}

        {/* Product grid */}
        {loading ? (
          <div style={styles.grid}>
            {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : products.length === 0 ? (
          <div style={styles.empty}>🔍 No products found. Try a different search.</div>
        ) : (
          <div style={styles.grid}>
            {products.map((p, i) => (
              <div key={p._id} className="fade-in" style={{ animationDelay: `${i * 60}ms` }}>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={styles.pagination}>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                className="btn"
                style={{
                  ...styles.pageBtn,
                  background: page === p ? "#1d4ed8" : "#fff",
                  color:      page === p ? "#fff"    : "#374151",
                }}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Shimmer placeholder shown while products load
function SkeletonCard() {
  return (
    <div style={{ background: "#fff", borderRadius: 16, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}>
      <div className="skeleton" style={{ height: 200, borderRadius: 0 }} />
      <div style={{ padding: "14px 16px 16px" }}>
        <div className="skeleton" style={{ height: 10, width: "40%", marginBottom: 10 }} />
        <div className="skeleton" style={{ height: 14, width: "85%", marginBottom: 8 }} />
        <div className="skeleton" style={{ height: 12, width: "55%", marginBottom: 16 }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="skeleton" style={{ height: 18, width: 60 }} />
          <div className="skeleton" style={{ height: 30, width: 60, borderRadius: 8 }} />
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh" },
  hero: {
    background: "linear-gradient(135deg, #1e3a8a, #3b82f6)",
    padding: "48px 20px 40px",
    textAlign: "center",
    color: "#fff",
  },
  heroTitle: { fontSize: 36, fontWeight: 800, marginBottom: 8 },
  heroSub:   { fontSize: 16, opacity: 0.85, marginBottom: 28 },
  searchWrap: {
    position: "relative", maxWidth: 480, margin: "0 auto",
    display: "flex", alignItems: "center",
  },
  searchInput: {
    width: "100%", padding: "14px 48px 14px 20px",
    borderRadius: 40, border: "none", fontSize: 15,
    boxShadow: "0 4px 20px rgba(0,0,0,0.15)", outline: "none",
  },
  searchIcon: {
    position: "absolute", right: 18, fontSize: 18,
  },
  container:  { maxWidth: 1200, margin: "0 auto", padding: "28px 20px" },
  categories: { display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 28 },
  resultsBar: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 10 },
  resultsText: { fontSize: 15, color: "#374151" },
  clearBtn: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 20, padding: "6px 14px", fontSize: 13, fontWeight: 600, color: "#6b7280" },
  catBtn: {
    padding: "8px 18px", borderRadius: 20, border: "1px solid",
    fontSize: 13, fontWeight: 500, cursor: "pointer",
    transition: "all 0.15s",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
    gap: 20,
  },
  loadingMsg: { textAlign: "center", padding: 60, color: "#6b7280", fontSize: 16 },
  empty:      { textAlign: "center", padding: 60, color: "#9ca3af", fontSize: 16 },
  pagination: { display: "flex", gap: 8, justifyContent: "center", marginTop: 40 },
  pageBtn: {
    width: 38, height: 38, borderRadius: 8, border: "1px solid #e5e7eb",
    fontSize: 14, fontWeight: 600, cursor: "pointer",
  },
};
