// ============================================================
// seed.js — Populate DB with sample products & admin user
// Run once: node src/config/seed.js
// ============================================================
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/ecom");

const User = require("../models/User");
const Product = require("../models/Product");

// Helper: build an Unsplash URL from a photo id
const img = (id, w = 600) => `https://images.unsplash.com/${id}?w=${w}&q=80`;

const products = [
  { name: "Wireless Headphones", price: 2999, category: "Electronics", stock: 50, rating: 4.6, numReviews: 214,
    description: "Premium wireless headphones with active noise cancellation and 30hr battery life.",
    images: ["photo-1505740420928-5e560c06d30e", "photo-1583394838336-acd977736f90"] },

  { name: "Running Shoes", price: 3499, category: "Footwear", stock: 30, rating: 4.4, numReviews: 156,
    description: "Lightweight running shoes with a cushioned sole for long-distance comfort.",
    images: ["photo-1542291026-7eec264c27ff", "photo-1491553895911-0055eca6402d"] },

  { name: "Laptop Backpack", price: 1499, category: "Accessories", stock: 100, rating: 4.7, numReviews: 342,
    description: "Waterproof 30L backpack with a padded laptop compartment and USB charging port.",
    images: ["photo-1553062407-98eeb64c6a62", "photo-1581605405669-fcdf81165afa"] },

  { name: "Smart Watch", price: 8999, category: "Electronics", stock: 20, rating: 4.5, numReviews: 198,
    description: "Fitness smartwatch with heart-rate monitor, built-in GPS, and a 7-day battery.",
    images: ["photo-1523275335684-37898b6baf30", "photo-1546868871-7041f2a55e12", "photo-1434056886845-dac89ffe9b56"] },

  { name: "Polarised Sunglasses", price: 1299, category: "Accessories", stock: 75, rating: 4.2, numReviews: 89,
    description: "UV400 polarised sunglasses with a lightweight frame and scratch-resistant lenses.",
    images: ["photo-1511499767150-a48a237f0083", "photo-1572635196237-14b3f281503f"] },

  { name: "Yoga Mat", price: 799, category: "Sports", stock: 60, rating: 4.8, numReviews: 271,
    description: "Non-slip 6mm thick yoga mat with a carrying strap — perfect for home workouts.",
    images: ["photo-1591291621164-2c6367723315", "photo-1544367567-0f2fcb009e0b"] },

  { name: "Bluetooth Speaker", price: 2499, category: "Electronics", stock: 40, rating: 4.3, numReviews: 134,
    description: "Portable waterproof speaker with deep bass and 12 hours of playtime.",
    images: ["photo-1608043152269-423dbba4e7e1", "photo-1594223274512-ad4803739b7c"] },

  { name: "Mechanical Keyboard", price: 4599, category: "Electronics", stock: 25, rating: 4.7, numReviews: 167,
    description: "RGB backlit mechanical keyboard with hot-swappable tactile switches.",
    images: ["photo-1622434641406-a158123450f9"] },

  { name: "Classic Sneakers", price: 4299, category: "Footwear", stock: 45, rating: 4.5, numReviews: 203,
    description: "Everyday casual sneakers with a breathable knit upper and memory-foam insole.",
    images: ["photo-1556906781-9a412961c28c", "photo-1560769629-975ec94e6a86"] },

  { name: "Cotton T-Shirt", price: 999, category: "Apparel", stock: 120, rating: 4.1, numReviews: 76,
    description: "Soft 100% organic-cotton crew-neck tee — pre-shrunk and tagless.",
    images: ["photo-1517836357463-d25dfeac3438"] },

  { name: "Slim-Fit Jeans", price: 1899, category: "Apparel", stock: 80, rating: 4.3, numReviews: 112,
    description: "Stretch-denim slim-fit jeans with a comfortable mid-rise and tapered leg.",
    images: ["photo-1542272604-787c3835535d"] },

  { name: "Insulated Water Bottle", price: 699, category: "Sports", stock: 150, rating: 4.6, numReviews: 188,
    description: "Vacuum-insulated stainless steel bottle — keeps drinks cold 24h, hot 12h.",
    images: ["photo-1576566588028-4147f3842f27"] },

  { name: "Digital Camera", price: 15999, category: "Electronics", stock: 15, rating: 4.8, numReviews: 95,
    description: "24MP mirrorless camera with 4K video, kit lens, and Wi-Fi transfer.",
    images: ["photo-1526170375885-4d8ecf77b99f", "photo-1572569511254-d8f925fe2cbb"] },

  { name: "Ceramic Travel Mug", price: 599, category: "Accessories", stock: 90, rating: 4.0, numReviews: 54,
    description: "Leak-proof double-walled ceramic travel mug with a bamboo lid.",
    images: ["photo-1602143407151-7111542de6e8"] },
];

async function seed() {
  await User.deleteMany({});
  await Product.deleteMany({});

  const hashed = await bcrypt.hash("admin123", 10);
  await User.create({ name: "Admin User", email: "admin@ecom.com", password: hashed, isAdmin: true });

  // Expand each product's image ids into full URLs; primary image = first id.
  const docs = products.map((p) => ({
    ...p,
    image: img(p.images[0]),
    images: p.images.map((id) => img(id)),
  }));
  await Product.insertMany(docs);

  console.log(`✅ Seeded: 1 admin user + ${docs.length} products`);
  console.log("   Admin login → admin@ecom.com / admin123");
  process.exit();
}

seed();
