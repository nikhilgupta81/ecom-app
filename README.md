# 🛒 ShopEasy — AI-Powered E-Commerce Platform

A full-stack e-commerce app with JWT auth, cart, Stripe checkout, an admin dashboard, and **two AI features** built on the OpenAI API: a product-recommendation engine and **Shopa**, a streaming, catalog-grounded shopping assistant that can take real actions (add to cart, start checkout) via function calling.

**Stack:** React (Vite) · Node.js / Express · MongoDB (Mongoose) · Stripe · OpenAI API

---

## ✨ Highlights

| Feature | What's interesting about it |
|---|---|
| 🧠 **AI recommendation engine** | Personalised "Recommended for you" picks. Grounded in the live catalog + the shopper's order history. |
| 💬 **Shopa — AI shopping assistant** | **Streaming** chat (token-by-token over SSE), grounded in the product catalog (RAG-style), returns **structured output** so replies surface real, clickable product cards. |
| 🛠️ **Agentic / function calling** | Shopa can call tools — `search_products`, `add_to_cart`, `start_checkout` — to take real actions, not just talk. |
| ♻️ **Graceful degradation** | Every AI feature has a deterministic fallback, so the app fully works **without an OpenAI key** (great for demos). |
| 💳 **Stripe checkout** | Real PaymentIntent flow with a **demo mode** that completes orders end-to-end when no Stripe key is configured. |
| 🔐 **JWT auth + RBAC** | Token auth with `protect`, `adminOnly`, and `optionalAuth` (personalises public endpoints when a token is present). |

---

## 🏗️ Architecture

```
┌──────────────────────────── client (React + Vite) ────────────────────────────┐
│  Pages: Home · ProductDetail · Cart/Checkout · Auth · Orders/Admin              │
│  Global state (Context): Auth · Cart · Toast                                    │
│  ChatWidget ── streams from /api/chat/stream and executes agent actions         │
└───────────────┬─────────────────────────────────────────────────────────────────┘
                │  REST + Server-Sent Events (JWT in Authorization header)
┌───────────────▼──────────────────────── server (Express) ──────────────────────┐
│  Routes → Controllers → Mongoose models (User · Product · Order)                 │
│  Middleware: protect · adminOnly · optionalAuth                                  │
│  AI: recommendationController · chatController ──► OpenAI API (+ fallback)        │
└───────────────┬─────────────────────────────────────────────────────────────────┘
                │
        ┌───────▼───────┐        ┌─────────────┐
        │   MongoDB     │        │  OpenAI API │  (optional — fallback if absent)
        └───────────────┘        └─────────────┘
```

### How the AI features work

**1. Catalog grounding (RAG-lite).** Before calling the model, the server loads the current product catalog from MongoDB and passes a compact version of it as context. The model is instructed to recommend **only** products that exist in the catalog — so it can't invent products, prices, or specs.

**2. Structured output → real UI.** The recommendation engine asks the model to return JSON (`{ productIds, reason }`); the server maps those IDs back to full product documents. This bridges free-form LLM output to deterministic, clickable product cards in the UI.

**3. Streaming (SSE).** `POST /api/chat/stream` streams the assistant's reply token-by-token as Server-Sent Events. The client reads the response body as a stream (`fetch` + `ReadableStream`) and renders a live typewriter effect.

**4. Function calling (agentic).** In the chat endpoint the model is given tools (`search_products`, `add_to_cart`, `start_checkout`). When it calls one, the server runs it (e.g. searches the DB) and emits an SSE `action` event the client executes — so Shopa can actually add items to the cart or move the shopper to checkout.

**5. Graceful fallback.** If no real `OPENAI_API_KEY` is set (or a call fails), both AI features fall back to deterministic engines (keyword / category / price / theme matching, with simulated streaming for chat). The product still demonstrates every behaviour offline.

### Notable engineering decisions
- **`optionalAuth` middleware** lets public endpoints (recommendations, chat) personalise results when a token is present, without forcing login.
- **Cart persistence** reads `localStorage` in the `useState` initializer (not a mount effect) to avoid a React-StrictMode race that would otherwise clobber the saved cart on reload.
- **CORS** accepts any `localhost` port so a shifting Vite dev port never silently breaks API calls.
- **Image fallback**: every `<img>` degrades to an inline SVG placeholder if its URL 404s.

---

## 🗂️ Project Structure

```
ecom-app/
├── server/                                  ← Node.js / Express API
│   └── src/
│       ├── index.js                         ← Express app + route mounting + CORS
│       ├── config/{db,seed}.js              ← Mongo connection · sample data
│       ├── models/{User,Product,Order}.js   ← Mongoose schemas
│       ├── middleware/auth.js               ← protect · adminOnly · optionalAuth
│       ├── routes/                          ← auth · products · orders · payment · recommendations · chat
│       └── controllers/
│           ├── authController.js
│           ├── productController.js         ← CRUD + reviews + search (name/desc/category)
│           ├── orderController.js
│           ├── paymentController.js         ← Stripe PaymentIntent (+ demo mode)
│           ├── recommendationController.js  ← AI recommendations (+ fallback)
│           └── chatController.js            ← Shopa: streaming + function calling (+ fallback)
│
└── client/                                  ← React (Vite) frontend
    └── src/
        ├── App.jsx                          ← Providers + routes + ChatWidget
        ├── context/{Auth,Cart,Toast}Context.jsx
        ├── hooks/useApi.js                  ← fetch wrapper (auto JWT header)
        ├── utils/img.js                     ← broken-image fallback
        ├── pages/
        │   ├── Home.jsx                      ← listing: search · filter · recommendations
        │   ├── ProductDetail.jsx            ← gallery · reviews · "you may also like"
        │   ├── Auth.jsx                      ← Login + Register
        │   ├── CartCheckout.jsx             ← Cart + Checkout
        │   └── OrdersAdmin.jsx              ← Orders + Admin dashboard/products
        └── components/
            ├── layout/Navbar.jsx
            ├── product/{ProductCard,Recommendations}.jsx
            ├── chat/ChatWidget.jsx          ← Shopa assistant UI
            └── auth/ProtectedRoute.jsx
```

---

## ⚙️ Prerequisites
1. **Node.js** v18+ — https://nodejs.org
2. **MongoDB** (local or [Atlas](https://cloud.mongodb.com))
3. *(Optional)* **OpenAI API key** — enables live AI; without it the app uses fallbacks
4. *(Optional)* **Stripe test key** — enables live payments; without it checkout runs in demo mode

---

## 🔧 Environment

**`server/.env`**
```
PORT=5001
MONGO_URI=mongodb://localhost:27017/ecom
JWT_SECRET=change_this_in_production
CLIENT_URL=http://localhost:5173
STRIPE_SECRET_KEY=sk_test_your_key_here       # optional → demo mode if unset
OPENAI_API_KEY=sk-your-openai-key-here         # optional → fallback if unset
OPENAI_MODEL=gpt-4o-mini                        # optional
```

**`client/.env`**
```
VITE_API_URL=http://localhost:5001/api
VITE_STRIPE_PUBLIC_KEY=pk_test_your_public_key_here
```

> **Port note:** the app uses **5001**, not 5000 — macOS reserves port 5000 for AirPlay Receiver.

---

## 🚀 Run

```bash
# 1. Backend
cd server && npm install && npm run dev      # → http://localhost:5001

# 2. Seed sample data (admin + 14 products)
node src/config/seed.js                       # admin@ecom.com / admin123

# 3. Frontend
cd client && npm install && npm run dev       # → http://localhost:5173
```

---

## 📡 API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` · `/login` | — | Register / login (returns JWT) |
| GET | `/api/auth/profile` | user | Current user |
| GET | `/api/products` | — | List (search `name/desc/category`, filter, paginate) |
| GET | `/api/products/:id` | — | Single product |
| POST/PUT/DELETE | `/api/products[/:id]` | admin | Create / update / delete |
| POST | `/api/products/:id/reviews` | user | Add a review |
| POST | `/api/orders` | user | Create order |
| GET | `/api/orders/my` | user | My orders |
| GET | `/api/orders` · PUT `/:id/status` | admin | All orders · update status |
| POST | `/api/payment/create-intent` | user | Stripe PaymentIntent (or demo intent) |
| GET | `/api/recommendations` | optional | AI recommendations |
| POST | `/api/chat` | optional | Assistant (non-streaming JSON) |
| POST | `/api/chat/stream` | optional | Assistant (SSE streaming + actions) |

---

## 💳 Stripe Test Cards
| Card | Result |
|---|---|
| 4242 4242 4242 4242 | Payment succeeds |
| 4000 0000 0000 9995 | Insufficient funds |
| 4000 0025 0000 3155 | Requires 3D Secure |

Any future expiry, any 3-digit CVC. *(In demo mode the order completes without contacting Stripe.)*

---

## 👤 Demo Login
**Admin:** `admin@ecom.com` / `admin123` — dashboard, product management, order status updates.
