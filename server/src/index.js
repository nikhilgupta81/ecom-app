require("dotenv").config();
const express = require("express");
const cors    = require("cors");
const connectDB = require("./config/db");

const app = express();
connectDB();

// Allow the configured client URL, any localhost port (dev), and common
// hosting domains (Vercel/Netlify) so production + preview deploys work.
app.use(cors({
  origin: (origin, cb) => {
    const ok =
      !origin ||
      origin === process.env.CLIENT_URL ||
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
      /\.(vercel\.app|netlify\.app)$/.test(origin);
    cb(null, ok);
  },
}));
app.use(express.json());

app.use("/api/auth",     require("./routes/auth"));
app.use("/api/products", require("./routes/products"));
app.use("/api/orders",   require("./routes/orders"));
app.use("/api/payment",  require("./routes/payment"));
app.use("/api/recommendations", require("./routes/recommendations"));
app.use("/api/chat",            require("./routes/chat"));

app.get("/", (req, res) => res.json({ message: "E-Commerce API running!" }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log("Server running on http://localhost:" + PORT));
