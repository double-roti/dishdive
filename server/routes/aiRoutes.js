const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { aiSearch } = require("../controllers/aiSearchController");
const { errorHandler } = require("../middleware/errorMiddleware");

// Mount in server.js with:  app.use("/api/ai-search", require("./routes/aiRoutes"));
if (!process.env.GEMINI_API_KEY && process.env.NODE_ENV !== "test")
  console.warn("[ai] GEMINI_API_KEY is not set in .env - search will return 503 until it is added.");

const router = express.Router();
router.use(express.json({ limit: "20kb" }));

// Public (Guests may search) but rate-limited because each call costs a Gemini request.
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { success: false, message: "Too many searches. Give it a moment and try again." },
});

router.post("/", limiter, aiSearch);
router.use(errorHandler);

module.exports = router;
