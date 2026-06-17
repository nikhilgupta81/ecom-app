// ============================================================
// db.js — MongoDB Connection via Mongoose
// ============================================================
//
// WHY MONGOOSE?
// MongoDB stores raw JSON documents. Mongoose adds a SCHEMA on
// top — so we can define what fields each document must have,
// their types, validations, and default values.
//
// mongoose.connect() creates a connection pool — Node.js reuses
// the same connection for all requests (efficient).
// ============================================================

const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection failed: ${error.message}`);
    process.exit(1); // Stop server if DB not available
  }
};

module.exports = connectDB;
