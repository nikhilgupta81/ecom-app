# 🚀 Deploying ShopEasy (free, shareable live link)

This app is full-stack, so it needs three free services. **GitHub Pages can't host it** (Pages only serves static files — it can't run the Node backend or MongoDB).

```
MongoDB Atlas (database)  →  Render (backend API)  →  Vercel (frontend = your link)
```

Total time: ~20–30 min. All free tiers.

---

## 1️⃣ Database — MongoDB Atlas

1. Sign up at https://cloud.mongodb.com → create a **free M0 cluster**.
2. **Database Access** → add a user (username + password). Save them.
3. **Network Access** → Add IP → **Allow access from anywhere** (`0.0.0.0/0`).
4. **Connect → Drivers** → copy the connection string. It looks like:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/ecom?retryWrites=true&w=majority
   ```
   Replace `USER`/`PASSWORD`, and put `ecom` as the database name (before the `?`).

---

## 2️⃣ Backend — Render

1. Push this repo to GitHub (see step 4 if you haven't).
2. At https://render.com → **New → Web Service** → connect your GitHub repo.
3. Settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `node src/index.js`
   - **Instance Type:** Free
4. **Environment** → add variables:
   | Key | Value |
   |---|---|
   | `MONGO_URI` | your Atlas string from step 1 |
   | `JWT_SECRET` | any long random string |
   | `CLIENT_URL` | leave blank for now — fill after step 3 |
   | `STRIPE_SECRET_KEY` | *(optional — omit for demo mode)* |
   | `OPENAI_API_KEY` | *(optional — omit for fallback)* |
5. Create the service. When it's live you'll get a URL like
   `https://shopeasy-api.onrender.com`. Test it: open that URL → you should see
   `{"message":"E-Commerce API running!"}`.

   > ℹ️ Render free tier **sleeps after ~15 min idle**, so the first request after
   > a nap takes ~50s to wake. Normal for free hosting.

*(Alternatively: Render → New → **Blueprint** will auto-read the included `render.yaml`.)*

### Seed the cloud database (once)
From your laptop, point the seed script at Atlas:
```bash
cd server
MONGO_URI="<your-atlas-string>" node src/config/seed.js
```
This creates the admin user + 14 products in Atlas.

---

## 3️⃣ Frontend — Vercel (this is your shareable link)

1. At https://vercel.com → **Add New → Project** → import your GitHub repo.
2. Settings:
   - **Root Directory:** `client`
   - Framework preset: **Vite** (auto-detected)
3. **Environment Variables:**
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://shopeasy-api.onrender.com/api` (your Render URL + `/api`) |
   | `VITE_STRIPE_PUBLIC_KEY` | *(optional)* |
4. **Deploy.** You'll get a link like `https://shopeasy.vercel.app` — **that's the link you share.** 🎉

### Final wiring
- Back in **Render → Environment**, set `CLIENT_URL` to your Vercel URL and save
  (the backend already allows `*.vercel.app`, so this is just for exactness).
- Done. Open your Vercel link, log in with `admin@ecom.com` / `admin123`, and try Shopa.

---

## 4️⃣ Push to GitHub (if not already)
```bash
git add .
git commit -m "Add AI features, chatbot, and deployment config"
git push origin main
```
Render and Vercel auto-redeploy on every push.

---

## ✅ Post-deploy checklist
- [ ] Atlas IP allowlist = `0.0.0.0/0`
- [ ] Render `MONGO_URI`, `JWT_SECRET` set; backend root URL returns the API message
- [ ] Atlas seeded (products show on the home page)
- [ ] Vercel `VITE_API_URL` points at the Render `/api` URL
- [ ] Render `CLIENT_URL` = Vercel URL
- [ ] Open the Vercel link → products load, login works, Shopa replies

---

## 🧩 Want it to match your resume ("AWS EC2 + Nginx")?
The combo above is the fastest free path. To mirror the resume literally you'd instead:
run the backend on an **EC2** instance behind **Nginx** as a reverse proxy, serve the
built frontend from the same box (or S3 + CloudFront), and use Atlas (or Mongo on EC2)
for data. That's more setup but is the same app — ask and I'll write that guide too.
