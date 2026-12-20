const jwt = require("jsonwebtoken");

const getSecret = () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
  return process.env.JWT_SECRET;
};

// Token carries identity + API role name. The auth middleware still re-reads the user from
// the DB, so the DB remains the source of truth for the role.
const generateToken = (id, role) =>
  jwt.sign({ id: String(id), role }, getSecret(), { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });

const verifyToken = (token) => jwt.verify(token, getSecret());

module.exports = { generateToken, verifyToken };
