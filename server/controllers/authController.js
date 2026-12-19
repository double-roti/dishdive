const bcrypt = require("bcryptjs");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { generateToken } = require("../utils/generateToken");
const { validateRegister, validateLogin } = require("../validators/authValidator");
const { toDbRole, toApiRole } = require("../constants/roles");

// Compared against when the email is unknown so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("dishdive-dummy-password", 10);

// Explicit allow-list of fields: the password hash is never serialised.
const safeUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: toApiRole(u.role),
  preferences: u.preferences,
  createdAt: u.createdAt,
});

const authPayload = (u) => {
  const user = safeUser(u);
  return { success: true, token: generateToken(user.id, user.role), user };
};

// POST /api/auth/register
// NOTE: a Restaurant account only creates the User (role 'owner'). The Restaurant profile
// (name, location, ...) is created by the Owner module, because the shared schema requires fields we don't collect.
const register = async (req, res, next) => {
  try {
    const { errors, value } = validateRegister(req.body);
    if (Object.keys(errors).length) throw new AppError("Validation failed", 400, errors);

    if (await User.findOne({ email: value.email })) throw new AppError("An account with this email already exists", 409);

    const hash = await bcrypt.hash(value.password, 10);
    // Role comes from the validated whitelist (Registered User | Restaurant) - never Admin/Guest.
    const user = await User.create({ name: value.name, email: value.email, password: hash, role: toDbRole(value.role) });
    res.status(201).json(authPayload(user));
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { errors, value } = validateLogin(req.body);
    if (Object.keys(errors).length) throw new AppError("Validation failed", 400, errors);

    const user = await User.findOne({ email: value.email });
    // bcrypt.compare returns false (not throws) if the stored value is not a bcrypt hash,
    // e.g. seed.js accounts that still have plain-text passwords.
    const ok = await bcrypt.compare(value.password, user && user.password ? user.password : DUMMY_HASH);
    if (!user || !ok) throw new AppError("Invalid email or password", 401); // same message for both cases
    if (user.isBanned) throw new AppError("This account has been suspended", 403);
    if (!toApiRole(user.role)) throw new AppError("Account has an unsupported role", 403);

    res.json(authPayload(user));
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
// Bearer tokens are stateless: the server cannot invalidate one early. The client discards it.
const logout = (_req, res) => res.json({ success: true, message: "Logged out. Discard the token on the client." });

// GET /api/auth/me
const me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) throw new AppError("User no longer exists", 401);
    res.json({ success: true, user: safeUser(user) });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, logout, me };
