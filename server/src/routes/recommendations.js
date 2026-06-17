const express = require("express");
const router = express.Router();
const { getRecommendations } = require("../controllers/recommendationController");
const { optionalAuth } = require("../middleware/auth");

// Public, but personalizes when a valid token is present.
router.get("/", optionalAuth, getRecommendations);

module.exports = router;
