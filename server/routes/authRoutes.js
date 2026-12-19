const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { register, login, logout, me } = require("../controllers/authController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const { errorHandler } = require("../middleware/errorMiddleware");
const { ROLES } = require("../constants/roles");

// Mount in server.js with:  app.use("/api/auth", require("./routes/authRoutes"));
const router = express.Router();
router.use(express.json({ limit: "20kb" })); // harmless if server.js already parsed the body

// Brute-force protection on credential endpoints (off in tests).
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { success: false, message: "Too many attempts, try again later" },
});

router.post("/register", limiter, register);
router.post("/login", limiter, login);
router.post("/logout", logout);
router.get("/me", protect, me);

// ---- RBAC demonstration endpoints (one per role) ---------------------------
// Real teammate routes (owner/admin/etc.) should use the same protect + authorizeRoles pair.
const hello = (area) => (req, res) =>
  res.json({ success: true, message: `Welcome ${req.user.name}. This area is for ${area}.`, user: req.user });

router.get("/access/public", (_req, res) => res.json({ success: true, message: "Public: Guests and everyone may see this." }));
router.get("/access/user", protect, authorizeRoles(ROLES.USER), hello("Registered Users"));
router.get("/access/restaurant", protect, authorizeRoles(ROLES.RESTAURANT), hello("Restaurant accounts"));
router.get("/access/admin", protect, authorizeRoles(ROLES.ADMIN), hello("Admins"));

router.use(errorHandler); // keeps responses consistent whatever server.js does

module.exports = router;
