// ============================================================
// chatController.js — AI Shopping Assistant ("Shopa")
// ============================================================
// Two endpoints:
//   POST /api/chat         → non-streaming JSON { reply, products }
//   POST /api/chat/stream  → Server-Sent Events (token streaming +
//                            function-calling agent actions)
//
// The streaming endpoint is the advanced one:
//   • With an OpenAI key it streams the model's reply token-by-token
//     and uses FUNCTION CALLING — the model can call search_products,
//     add_to_cart, and start_checkout to take real actions.
//   • Without a key it falls back to a deterministic engine that
//     simulates streaming and the same actions, so the whole feature
//     is demoable offline.
//
// SSE event shapes (one JSON object per `data:` line):
//   { event: "delta",    text }            ← a chunk of the reply
//   { event: "products", products: [...] } ← product cards to render
//   { event: "action",   action: {...} }   ← client-side action
//   { event: "done" }                      ← stream finished
//   { event: "error",    message }
// ============================================================
const OpenAI = require("openai");
const Product = require("../models/Product");
const Order = require("../models/Order");

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const hasOpenAIKey = () => {
  const k = process.env.OPENAI_API_KEY;
  return Boolean(k && k.startsWith("sk-") && !k.includes("your-openai-key"));
};

// ------------------------------------------------------------
// Catalog search used by BOTH the fallback and the AI tool
// ------------------------------------------------------------
function searchCatalog(products, { query = "", category = "", maxPrice = null } = {}) {
  const t = (query || "").toLowerCase();
  const themes = {
    gym: ["Sports"], workout: ["Sports"], fitness: ["Sports", "Electronics"],
    gift: ["Accessories", "Apparel"], travel: ["Accessories", "Sports"],
    office: ["Electronics", "Accessories"], music: ["Electronics"], run: ["Footwear"],
  };
  const themeCats = Object.entries(themes).find(([k]) => t.includes(k))?.[1];

  let list = products;
  if (category) list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  else if (themeCats) list = list.filter((p) => themeCats.includes(p.category));

  if (t) {
    const words = t.split(/\W+/).filter((w) => w.length > 3);
    if (words.length) {
      const kw = products.filter((p) => {
        const hay = `${p.name} ${p.description} ${p.category}`.toLowerCase();
        return words.some((w) => hay.includes(w));
      });
      if (kw.length) list = category || themeCats ? list.filter((p) => kw.includes(p)) : kw;
    }
  }
  if (maxPrice) list = list.filter((p) => p.price <= maxPrice);

  return [...list].sort((a, b) => b.rating - a.rating).slice(0, 4);
}

// ------------------------------------------------------------
// Offline fallback "brain": returns { reply, products, action }
// ------------------------------------------------------------
function fallbackRespond(text, products) {
  const t = (text || "").toLowerCase().trim();

  if (!t || /^(hi|hello|hey|yo|help|start)\b/.test(t)) {
    return {
      reply: "Hi! I'm Shopa 🛍️ — your shopping assistant. Ask me to find products, add something to your cart, or take you to checkout.",
      products: [], action: null,
    };
  }

  // Intent: checkout
  if (/\b(checkout|check out|place( my)? order|buy now|pay now|proceed to pay)\b/.test(t)) {
    return { reply: "Taking you to checkout — let's get your order placed! 🧾", products: [], action: { type: "checkout" } };
  }

  // Intent: add to cart  ("add running shoes to cart", "add the yoga mat")
  if (/\badd\b/.test(t) && /\b(cart|basket|bag)\b/.test(t)) {
    const named = products.find((p) => t.includes(p.name.toLowerCase()))
      || products.find((p) => p.name.toLowerCase().split(/\s+/).some((w) => w.length > 3 && t.includes(w)));
    if (named) {
      return { reply: `Added ${named.name} to your cart 🛒 Anything else?`, products: [named], action: { type: "add_to_cart", product: named } };
    }
    return { reply: "Sure — which product would you like to add? You can say e.g. “add the yoga mat to cart”.", products: [], action: null };
  }

  // Price cap
  const priceMatch = t.match(/(?:under|below|less than|upto|up to|max)\s*₹?\s*(\d{3,6})/);
  const cap = priceMatch ? Number(priceMatch[1]) : null;
  const cats = ["electronics", "footwear", "accessories", "apparel", "sports"];
  const cat = cats.find((c) => t.includes(c)) || "";

  const matches = searchCatalog(products, { query: t, category: cat, maxPrice: cap });
  if (!matches.length) {
    return { reply: "I couldn't find a match for that. Try a category (Electronics, Footwear, Accessories, Apparel, Sports) or a budget like “under ₹2000”.", products: [], action: null };
  }
  const intro = cap ? `Here are some options under ₹${cap.toLocaleString()}:` : "Here are some picks you might like:";
  return { reply: `${intro} ${matches.map((p) => p.name).join(", ")}.`, products: matches, action: null };
}

async function getUserContext(req) {
  if (!req.user) return "";
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(3).lean();
  const bought = [...new Set(orders.flatMap((o) => o.items.map((i) => i.name)))];
  return bought.length ? `previously bought ${bought.join(", ")}` : "";
}

// ============================================================
// Non-streaming endpoint (kept for simplicity / API consumers)
// ============================================================
const chat = async (req, res) => {
  try {
    const messages = Array.isArray(req.body.messages) ? req.body.messages : [];
    const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content || "";
    const products = await Product.find({}).lean();
    const out = fallbackRespond(lastUser, products);
    res.json({ ...out, source: "fallback" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ============================================================
// Streaming endpoint (SSE)
// ============================================================
const chatStream = async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const send = (event, data = {}) => res.write(`data: ${JSON.stringify({ event, ...data })}\n\n`);

  try {
    const messages = Array.isArray(req.body.messages) ? req.body.messages : [];
    const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content || "";
    const products = await Product.find({}).lean();

    if (hasOpenAIKey()) {
      try {
        await streamWithOpenAI({ send, messages, products, userContext: await getUserContext(req) });
        send("done");
        return res.end();
      } catch (err) {
        console.error("OpenAI stream failed, using fallback:", err.message);
        // fall through to fallback below
      }
    }

    // ---- Fallback: simulate streaming of a computed response ----
    const { reply, products: recs, action } = fallbackRespond(lastUser, products);
    const words = reply.split(" ");
    for (let i = 0; i < words.length; i++) {
      send("delta", { text: (i ? " " : "") + words[i] });
      await sleep(28);
    }
    if (recs?.length) send("products", { products: recs });
    if (action)      send("action", { action });
    send("done");
    res.end();
  } catch (err) {
    send("error", { message: err.message });
    res.end();
  }
};

// ------------------------------------------------------------
// OpenAI streaming + function-calling agent
// (Activated only when a real OPENAI_API_KEY is set.)
// ------------------------------------------------------------
async function streamWithOpenAI({ send, messages, products, userContext }) {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const catalogBrief = products.map((p) => ({
    id: p._id.toString(), name: p.name, category: p.category, price: p.price, rating: p.rating,
  }));

  const tools = [
    { type: "function", function: { name: "search_products", description: "Search the store catalog for products to recommend.",
      parameters: { type: "object", properties: {
        query: { type: "string", description: "free-text keywords / theme" },
        category: { type: "string", enum: ["Electronics", "Footwear", "Accessories", "Apparel", "Sports"] },
        maxPrice: { type: "number", description: "maximum price in INR" },
      } } } },
    { type: "function", function: { name: "add_to_cart", description: "Add a catalog product to the shopper's cart.",
      parameters: { type: "object", properties: { productId: { type: "string" } }, required: ["productId"] } } },
    { type: "function", function: { name: "start_checkout", description: "Send the shopper to the checkout page.",
      parameters: { type: "object", properties: {} } } },
  ];

  const convo = [
    { role: "system", content:
      "You are Shopa, the friendly AI shopping assistant for ShopEasy. Help shoppers find products, " +
      "add them to the cart, and check out. Recommend ONLY products from the catalog (use search_products). " +
      "Never invent products or prices. Prices are in ₹. Keep replies warm and concise. " +
      (userContext ? `Shopper context: ${userContext}. ` : "") +
      `Catalog (id,name,category,price,rating): ${JSON.stringify(catalogBrief)}` },
    ...messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
  ];

  // Tool loop — at most 3 rounds
  for (let round = 0; round < 3; round++) {
    const stream = await client.chat.completions.create({
      model: MODEL, temperature: 0.5, tools, stream: true, messages: convo,
    });

    let content = "";
    const toolCalls = [];
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      if (delta?.content) { content += delta.content; send("delta", { text: delta.content }); }
      for (const tc of delta?.tool_calls || []) {
        const i = tc.index;
        toolCalls[i] = toolCalls[i] || { id: "", type: "function", function: { name: "", arguments: "" } };
        if (tc.id) toolCalls[i].id = tc.id;
        if (tc.function?.name) toolCalls[i].function.name += tc.function.name;
        if (tc.function?.arguments) toolCalls[i].function.arguments += tc.function.arguments;
      }
    }

    if (!toolCalls.length) return; // model produced a final text answer

    convo.push({ role: "assistant", content: content || null, tool_calls: toolCalls });

    for (const call of toolCalls) {
      let args = {};
      try { args = JSON.parse(call.function.arguments || "{}"); } catch { /* ignore */ }
      const name = call.function.name;
      let result = "ok";

      if (name === "search_products") {
        const found = searchCatalog(products, args);
        if (found.length) send("products", { products: found });
        result = JSON.stringify(found.map((p) => ({ id: p._id.toString(), name: p.name, price: p.price })));
      } else if (name === "add_to_cart") {
        const product = byId.get(String(args.productId));
        if (product) { send("action", { action: { type: "add_to_cart", product } }); result = `added ${product.name}`; }
        else result = "product not found";
      } else if (name === "start_checkout") {
        send("action", { action: { type: "checkout" } });
        result = "navigating to checkout";
      }

      convo.push({ role: "tool", tool_call_id: call.id, content: result });
    }
  }
}

module.exports = { chat, chatStream };
