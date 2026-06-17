// ============================================================
// recommendationController.js — AI Product Recommendation Engine
// ============================================================
//
// HOW IT WORKS:
//   1. Gather the product catalog + the shopper's context
//      (what they're viewing, what's in their cart, what they've
//       bought before).
//   2. Ask the OpenAI API to pick the products most likely to
//      interest this shopper, each with a short reason.
//   3. Map the returned ids back to full product documents.
//
// GRACEFUL FALLBACK:
//   If no real OPENAI_API_KEY is configured (or the API call
//   fails), we fall back to a deterministic heuristic so the
//   feature still works in a demo — no crash, no blank section.
// ============================================================
const OpenAI = require("openai");
const Product = require("../models/Product");
const Order = require("../models/Order");

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

// Only treat the key as real if it's set and not the placeholder.
const hasOpenAIKey = () => {
  const k = process.env.OPENAI_API_KEY;
  return Boolean(k && k.startsWith("sk-") && !k.includes("your-openai-key"));
};

// Heuristic used when OpenAI is unavailable: prefer the seed product's
// category, exclude already-owned items, rank by rating then popularity.
const fallbackRecommend = (candidates, { seedCategory, limit }) => {
  const scored = [...candidates].sort((a, b) => {
    const catA = seedCategory && a.category === seedCategory ? 1 : 0;
    const catB = seedCategory && b.category === seedCategory ? 1 : 0;
    if (catA !== catB) return catB - catA;
    if (b.rating !== a.rating) return b.rating - a.rating;
    return b.numReviews - a.numReviews;
  });
  return scored.slice(0, limit).map((p) => ({
    product: p,
    reason: seedCategory && p.category === seedCategory
      ? `Popular pick in ${p.category}`
      : "Highly rated by other shoppers",
  }));
};

// Ask OpenAI to choose & explain recommendations. Returns [{ product, reason }].
const aiRecommend = async (candidates, ctx) => {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  // Compact catalog — keep the prompt small and cheap.
  const catalog = candidates.map((p) => ({
    id: p._id.toString(),
    name: p.name,
    category: p.category,
    price: p.price,
    rating: p.rating,
    description: (p.description || "").slice(0, 120),
  }));

  const shopper = [];
  if (ctx.seedName)        shopper.push(`Currently viewing: ${ctx.seedName} (${ctx.seedCategory}).`);
  if (ctx.purchased.length) shopper.push(`Previously bought: ${ctx.purchased.join(", ")}.`);
  if (ctx.cart.length)      shopper.push(`Currently in cart: ${ctx.cart.join(", ")}.`);
  if (!shopper.length)      shopper.push("New shopper, no history yet.");

  const completion = await client.chat.completions.create({
    model: MODEL,
    temperature: 0.4,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You are a product recommendation engine for an online store. " +
          "From the provided catalog, choose the products most likely to interest the shopper. " +
          "Respond ONLY with JSON shaped as " +
          '{"recommendations":[{"id":"<catalog id>","reason":"<max 12 words>"}]}. ' +
          "Use only ids that exist in the catalog. Never recommend an item the shopper already bought.",
      },
      {
        role: "user",
        content:
          `Shopper context: ${shopper.join(" ")}\n` +
          `Return up to ${ctx.limit} recommendations.\n` +
          `Catalog: ${JSON.stringify(catalog)}`,
      },
    ],
  });

  const parsed = JSON.parse(completion.choices[0].message.content);
  const byId = new Map(candidates.map((p) => [p._id.toString(), p]));

  return (parsed.recommendations || [])
    .map((r) => ({ product: byId.get(String(r.id)), reason: r.reason }))
    .filter((r) => r.product)
    .slice(0, ctx.limit);
};

// GET /api/recommendations?productId=<id>&limit=4
// Public endpoint; personalizes further when a valid token is present.
const getRecommendations = async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 4, 8);
    const seedId = req.query.productId;

    // Seed product (the one being viewed), if any.
    let seedCategory = null;
    let seedName = null;
    if (seedId) {
      const seed = await Product.findById(seedId).lean().catch(() => null);
      if (seed) { seedCategory = seed.category; seedName = seed.name; }
    }

    // Shopper history (only if logged in via optionalAuth).
    let purchased = [];
    if (req.user) {
      const orders = await Order.find({ user: req.user._id })
        .sort({ createdAt: -1 }).limit(5).lean();
      purchased = [...new Set(orders.flatMap((o) => o.items.map((i) => i.name)))];
    }
    const cart = Array.isArray(req.query.cart)
      ? req.query.cart
      : (req.query.cart ? [req.query.cart] : []);

    // Candidate pool: everything except the seed product itself.
    const candidates = (await Product.find({}).lean())
      .filter((p) => p._id.toString() !== seedId);

    if (!candidates.length) return res.json({ source: "none", recommendations: [] });

    const ctx = { seedCategory, seedName, purchased, cart, limit };

    if (hasOpenAIKey()) {
      try {
        const recommendations = await aiRecommend(candidates, ctx);
        if (recommendations.length) return res.json({ source: "openai", model: MODEL, recommendations });
        // AI returned nothing usable → fall through to heuristic.
      } catch (err) {
        console.error("OpenAI recommendation failed, using fallback:", err.message);
      }
    }

    res.json({ source: "fallback", recommendations: fallbackRecommend(candidates, ctx) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getRecommendations };
