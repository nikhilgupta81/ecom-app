const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Verify JWT - attach user to req
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }
  if (!token) return res.status(401).json({ message: "Not authorized - no token" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-password");
    next();
  } catch {
    res.status(401).json({ message: "Not authorized - invalid token" });
  }
};

// Admin guard - use after protect
const adminOnly = (req, res, next) => {
  if (req.user?.isAdmin) return next();
  res.status(403).json({ message: "Admin access only" });
};

// Optional auth - attaches user if a valid token is present, but never blocks.
// Used by public endpoints that personalize results when the shopper is logged in.
const optionalAuth = async (req, res, next) => {
  if (req.headers.authorization?.startsWith("Bearer ")) {
    try {
      const token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select("-password");
    } catch {
      // Invalid token → treat as a guest, don't error out
    }
  }
  next();
};

module.exports = { protect, adminOnly, optionalAuth };
