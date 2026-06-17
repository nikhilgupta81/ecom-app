// ============================================================
// paymentController.js — Stripe Payment Intent
// ============================================================
//
// HOW STRIPE WORKS (simplified):
//   1. Client sends cart total to server
//   2. Server calls stripe.paymentIntents.create() → gets clientSecret
//   3. Client uses clientSecret with Stripe.js to show card form
//   4. User fills card → Stripe processes payment
//   5. On success → client creates order in our DB
//
// We NEVER handle raw card numbers — Stripe does that safely.
// ============================================================
// Only treat the key as real if it's configured (not the placeholder).
const hasStripeKey = () => {
  const k = process.env.STRIPE_SECRET_KEY;
  return Boolean(k && k.startsWith("sk_") && !k.includes("your_key") && !k.includes("your_stripe"));
};

// POST /api/payment/create-intent
const createPaymentIntent = async (req, res) => {
  try {
    const { amount } = req.body; // amount in rupees

    // ---- Demo mode: no real Stripe key configured ----
    // Return a mock PaymentIntent so the order flow completes end-to-end
    // without contacting Stripe. Swap in a real STRIPE_SECRET_KEY to go live.
    if (!hasStripeKey()) {
      const id = "pi_demo_" + Date.now();
      return res.json({ clientSecret: `${id}_secret_demo`, id, demo: true });
    }

    // ---- Live mode: real Stripe PaymentIntent ----
    const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe expects the smallest unit (paise/cents)
      currency: "inr",
      metadata: { userId: req.user._id.toString() },
    });

    // clientSecret is sent to frontend — used to confirm payment with Stripe.js
    res.json({ clientSecret: paymentIntent.client_secret, id: paymentIntent.id, demo: false });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createPaymentIntent };
