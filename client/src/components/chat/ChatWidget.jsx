// ============================================================
// ChatWidget.jsx — "Shopa" AI Shopping Assistant
// ============================================================
// Floating chat assistant available on every page. Talks to
// POST /api/chat (catalog-grounded). Assistant replies can carry
// real product cards the shopper can view or add to cart inline.
// ============================================================
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useToast } from "../../context/ToastContext";
import { onImgError } from "../../utils/img";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const GREETING = {
  role: "assistant",
  content: "Hi! I'm Shopa 🛍️ — your shopping assistant. Ask me to find products, compare options, or suggest a gift.",
  products: [],
};
const QUICK = ["Electronics under ₹5000", "Something for the gym", "A gift under ₹1000", "Best rated products"];

export default function ChatWidget() {
  const { token, user } = useAuth();
  const { addToCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [open, setOpen]     = useState(false);
  const [messages, setMsgs] = useState([GREETING]);
  const [input, setInput]   = useState("");
  const [loading, setLoad]  = useState(false);
  const scrollRef = useRef(null);

  // Auto-scroll to the latest message
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, open]);

  // Execute an agent action the assistant decided to take
  const handleAction = (action) => {
    if (!action) return;
    if (action.type === "add_to_cart" && action.product) {
      addToCart(action.product, 1);
      toast?.success(`${action.product.name} added`, "🛒");
    } else if (action.type === "checkout") {
      setOpen(false);
      navigate(user ? "/checkout" : "/cart");
    }
  };

  const send = async (text) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    const history = [...messages, { role: "user", content }];
    setMsgs(history);
    setInput("");
    setLoad(true);

    // Add an empty assistant message we progressively fill as tokens stream in
    const idx = history.length;
    setMsgs((m) => [...m, { role: "assistant", content: "", products: [], streaming: true }]);
    const update = (fn) => setMsgs((m) => m.map((msg, i) => (i === idx ? fn(msg) : msg)));

    try {
      const payload = history.map(({ role, content }) => ({ role, content }));
      const res = await fetch(`${API_URL}/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ messages: payload }),
      });
      if (!res.ok || !res.body) throw new Error("stream failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let gotToken = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop();                 // keep the trailing partial chunk
        for (const part of parts) {
          const line = part.replace(/^data:\s?/, "").trim();
          if (!line) continue;
          let evt; try { evt = JSON.parse(line); } catch { continue; }

          if (evt.event === "delta") {
            if (!gotToken) { setLoad(false); gotToken = true; } // hide typing dots on first token
            update((a) => ({ ...a, content: a.content + evt.text }));
          } else if (evt.event === "products") {
            update((a) => ({ ...a, products: evt.products || [] }));
          } else if (evt.event === "action") {
            handleAction(evt.action);
          } else if (evt.event === "error") {
            update((a) => ({ ...a, content: a.content || "Sorry, something went wrong." }));
          }
        }
      }
      update((a) => ({ ...a, streaming: false, content: a.content || "Done!" }));
    } catch (err) {
      update((a) => ({ ...a, streaming: false, content: "Sorry, I had trouble responding. Please try again." }));
    } finally {
      setLoad(false);
    }
  };

  const openProduct = (id) => { setOpen(false); navigate(`/product/${id}`); };
  const quickAdd = (p) => { addToCart(p, 1); toast?.success(`${p.name} added`, "🛒"); };

  return (
    <>
      {/* Floating button */}
      <button
        className={open ? "" : "chat-fab"}
        style={{ ...s.fab, transform: open ? "scale(0.9)" : "scale(1)" }}
        onClick={() => setOpen((o) => !o)}
        aria-label="Open shopping assistant"
      >
        {open ? "✕" : "💬"}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="chat-panel" style={s.panel}>
          {/* Header */}
          <div style={s.header}>
            <div style={s.avatar}>🛍️</div>
            <div style={{ flex: 1 }}>
              <p style={s.title}>Shopa</p>
              <p style={s.subtitle}><span style={s.dot} /> AI Shopping Assistant</p>
            </div>
            <button style={s.headerClose} onClick={() => setOpen(false)}>✕</button>
          </div>

          {/* Messages */}
          <div style={s.body} ref={scrollRef}>
            {messages.map((m, i) => {
              // Don't render the empty assistant placeholder before tokens arrive
              if (m.role === "assistant" && !m.content && !m.products?.length) return null;
              return (
              <div key={i} className="chat-msg" style={{ ...s.row, justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                <div>
                  <div style={m.role === "user" ? s.userBubble : s.botBubble}>
                    {m.content}{m.streaming && m.content ? <span style={s.cursor}>▋</span> : null}
                  </div>

                  {/* Inline product cards */}
                  {m.products?.length > 0 && (
                    <div style={s.cards}>
                      {m.products.map((p) => (
                        <div key={p._id} style={s.miniCard}>
                          <img src={p.image} alt={p.name} onError={onImgError} style={s.miniImg} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={s.miniName}>{p.name}</p>
                            <p style={s.miniPrice}>₹{p.price.toLocaleString()}</p>
                            <div style={s.miniActions}>
                              <button className="btn" style={s.viewBtn} onClick={() => openProduct(p._id)}>View</button>
                              <button className="btn" style={s.addBtn} onClick={() => quickAdd(p)}>+ Add</button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              );
            })}

            {/* Typing indicator */}
            {loading && (
              <div className="chat-msg" style={s.row}>
                <div style={{ ...s.botBubble, display: "flex", gap: 5, alignItems: "center", padding: "14px 16px" }}>
                  <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
                </div>
              </div>
            )}

            {/* Quick replies (only before the first user message) */}
            {messages.length === 1 && !loading && (
              <div style={s.quickWrap}>
                {QUICK.map((q) => (
                  <button key={q} className="btn" style={s.quickChip} onClick={() => send(q)}>{q}</button>
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <form style={s.inputBar} onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input
              style={s.input}
              placeholder="Ask Shopa anything…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn" style={{ ...s.sendBtn, opacity: input.trim() && !loading ? 1 : 0.5 }} disabled={!input.trim() || loading}>➤</button>
          </form>
        </div>
      )}
    </>
  );
}

const s = {
  fab: {
    position: "fixed", bottom: 24, right: 24, zIndex: 1000,
    width: 60, height: 60, borderRadius: "50%", border: "none",
    background: "linear-gradient(135deg,#1d4ed8,#3b82f6)", color: "#fff",
    fontSize: 26, boxShadow: "0 8px 24px rgba(29,78,216,0.4)",
    display: "flex", alignItems: "center", justifyContent: "center",
    transition: "transform 0.2s ease",
  },
  panel: {
    position: "fixed", bottom: 96, right: 24, zIndex: 1000,
    width: "min(380px, calc(100vw - 32px))", height: "min(560px, calc(100vh - 130px))",
    background: "#fff", borderRadius: 20, overflow: "hidden",
    display: "flex", flexDirection: "column",
    boxShadow: "0 20px 50px rgba(0,0,0,0.25)", border: "1px solid #e5e7eb",
  },
  header: { display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: "linear-gradient(135deg,#1e3a8a,#3b82f6)", color: "#fff" },
  avatar: { width: 40, height: 40, borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 },
  title: { fontSize: 16, fontWeight: 800 },
  subtitle: { fontSize: 12, opacity: 0.9, display: "flex", alignItems: "center", gap: 6, marginTop: 2 },
  dot: { width: 7, height: 7, borderRadius: "50%", background: "#4ade80", display: "inline-block" },
  headerClose: { background: "rgba(255,255,255,0.15)", border: "none", color: "#fff", width: 28, height: 28, borderRadius: 8, fontSize: 13 },
  body: { flex: 1, overflowY: "auto", padding: 16, background: "#f9fafb", display: "flex", flexDirection: "column", gap: 12 },
  row: { display: "flex", width: "100%" },
  botBubble: { maxWidth: 268, background: "#fff", color: "#111827", padding: "11px 14px", borderRadius: "14px 14px 14px 4px", fontSize: 14, lineHeight: 1.5, boxShadow: "0 1px 2px rgba(0,0,0,0.08)" },
  userBubble: { maxWidth: 268, background: "linear-gradient(135deg,#1d4ed8,#3b82f6)", color: "#fff", padding: "11px 14px", borderRadius: "14px 14px 4px 14px", fontSize: 14, lineHeight: 1.5 },
  cursor: { opacity: 0.6, marginLeft: 1 },
  cards: { display: "flex", flexDirection: "column", gap: 8, marginTop: 8 },
  miniCard: { display: "flex", gap: 10, background: "#fff", border: "1px solid #eef1f4", borderRadius: 12, padding: 8, maxWidth: 268, boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  miniImg: { width: 56, height: 56, borderRadius: 8, objectFit: "cover", flexShrink: 0 },
  miniName: { fontSize: 13, fontWeight: 700, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  miniPrice: { fontSize: 13, fontWeight: 800, color: "#1d4ed8", margin: "2px 0 6px" },
  miniActions: { display: "flex", gap: 6 },
  viewBtn: { flex: 1, padding: "6px 0", background: "#eef2ff", color: "#1d4ed8", border: "none", borderRadius: 7, fontSize: 12, fontWeight: 700 },
  addBtn: { flex: 1, padding: "6px 0", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 7, fontSize: 12, fontWeight: 700 },
  quickWrap: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 },
  quickChip: { background: "#fff", border: "1px solid #dbe3ef", color: "#1d4ed8", borderRadius: 18, padding: "8px 12px", fontSize: 12.5, fontWeight: 600 },
  inputBar: { display: "flex", gap: 8, padding: 12, borderTop: "1px solid #eef1f4", background: "#fff" },
  input: { flex: 1, padding: "11px 14px", borderRadius: 22, border: "2px solid #e5e7eb", fontSize: 14, outline: "none" },
  sendBtn: { width: 42, height: 42, borderRadius: "50%", border: "none", background: "linear-gradient(135deg,#1d4ed8,#3b82f6)", color: "#fff", fontSize: 16, flexShrink: 0 },
};
