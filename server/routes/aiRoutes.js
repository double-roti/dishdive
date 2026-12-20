const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { aiSearch } = require("../controllers/aiSearchController");
const { errorHandler } = require("../middleware/errorMiddleware");

// Mount in server.js with:  app.use("/api/ai-search", require("./routes/aiRoutes"));
const router = express.Router();
router.use(express.json({ limit: "20kb" }));

// Public (Guests may search) but rate-limited because each call costs a Gemini request.
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { success: false, message: "Too many searches, please slow down" },
});

router.post("/", limiter, aiSearch);
router.use(errorHandler);

module.exports = router;
