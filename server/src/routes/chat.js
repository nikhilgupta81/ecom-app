const express = require("express");
const router = express.Router();
const { chat, chatStream } = require("../controllers/chatController");
const { optionalAuth } = require("../middleware/auth");

// Public; personalizes via order history when a valid token is present.
router.post("/", optionalAuth, chat);
router.post("/stream", optionalAuth, chatStream);

module.exports = router;
