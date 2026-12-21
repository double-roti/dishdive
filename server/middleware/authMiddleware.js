const AppError = require("../utils/AppError");
const { verifyToken } = require("../utils/generateToken");
const User = require("../models/User");
const { ROLES, toApiRole } = require("../constants/roles");

// Pulls "Bearer <token>" from the Authorization header.
const extractToken = (req) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  return scheme === "Bearer" && token ? token : null;
};

// ---- Authentication: WHO are you? ------------------------------------------
// Requires a valid JWT. Sets req.user = { id, name, email, role } from the DATABASE
// (not from the token alone), so deleted/banned users and role changes are honoured.
// req.user.role is one of: "Registered User" | "Restaurant" | "Admin".
const protect = async (req, _res, next) => {
  try {
    const token = extractToken(req);
    if (!token) throw new AppError("Authentication required: no token provided", 401);

    let payload;
    try {
      payload = verifyToken(token);
    } catch (err) {
      if (err.name === "TokenExpiredError") throw new AppError("Token expired, please log in again", 401);
      throw new AppError("Invalid token", 401);
    }

    // Teammates' demo login signs { userId }, the real login signs { id }: accept both (same secret, same DB lookup).
    const user = await User.findById(payload.id || payload.userId);
    if (!user) throw new AppError("User no longer exists", 401);
    if (user.isBanned) throw new AppError("This account has been suspended", 403);
    const role = toApiRole(user.role);
    if (!role) throw new AppError("Account has an unsupported role", 403);

    req.user = { id: String(user._id), name: user.name, email: user.email, role };
    next();
  } catch (err) {
    next(err);
  }
};

// ---- Authorization: WHAT may you do? ---------------------------------------
// Usage (any teammate): router.get("/x", protect, authorizeRoles(ROLES.ADMIN), handler)
const authorizeRoles =
  (...allowed) =>
  (req, _res, next) => {
    if (!req.user) return next(new AppError("Authentication required", 401));
    if (!allowed.includes(req.user.role))
      return next(new AppError(`Forbidden: requires role ${allowed.join(" or ")}`, 403));
    next();
  };

// Ownership check helper. Having the Restaurant role is NOT enough to touch a resource;
// the resource must belong to the caller. `isOwner(req)` is supplied by the route author
// (loads the resource and returns true/false, or null/undefined if it does not exist).
// Admins pass through (moderation) unless { allowAdmin:false } is passed.
// Usage: router.put("/dishes/:id", protect, authorizeRoles(ROLES.RESTAURANT, ROLES.ADMIN),
//          authorizeOwner(async (req) => { const d = await Dish.findById(req.params.id).populate("restaurant");
//                                         return d ? String(d.restaurant.owner) === req.user.id : null; }), handler)
const authorizeOwner =
  (isOwner, { allowAdmin = true } = {}) =>
  async (req, _res, next) => {
    try {
      if (!req.user) throw new AppError("Authentication required", 401);
      if (allowAdmin && req.user.role === ROLES.ADMIN) return next();
      const result = await isOwner(req);
      if (result === null || result === undefined) throw new AppError("Resource not found", 404);
      if (!result) throw new AppError("Forbidden: you do not own this resource", 403);
      next();
    } catch (err) {
      next(err);
    }
  };

module.exports = { protect, authorizeRoles, authorizeOwner, extractToken };
