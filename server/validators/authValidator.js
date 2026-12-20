const { REGISTERABLE_ROLES } = require("../constants/roles");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Returns { errors: {field: msg}, value } - value is the cleaned input.
const validateRegister = (body = {}) => {
  const errors = {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const { password, confirmPassword, role } = body;

  if (!name) errors.name = "Full name is required";
  else if (name.length > 80) errors.name = "Full name must be at most 80 characters";

  if (!email) errors.email = "Email is required";
  else if (!EMAIL_RE.test(email) || email.length > 254) errors.email = "Email format is invalid";

  if (typeof password !== "string" || !password) errors.password = "Password is required";
  else if (password.length < 8 || password.length > 72)
    errors.password = "Password must be 8-72 characters";
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = "Password must contain at least one letter and one number";

  if (typeof confirmPassword !== "string" || !confirmPassword)
    errors.confirmPassword = "Please confirm your password";
  else if (password !== confirmPassword) errors.confirmPassword = "Passwords do not match";

  // Only Registered User / Restaurant may be self-selected. Admin/Guest/anything else is rejected.
  if (!REGISTERABLE_ROLES.includes(role))
    errors.role = `Account type must be one of: ${REGISTERABLE_ROLES.join(", ")}`;

  return { errors, value: { name, email, password, role } };
};

const validateLogin = (body = {}) => {
  const errors = {};
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = body.password;
  if (!email) errors.email = "Email is required";
  if (typeof password !== "string" || !password) errors.password = "Password is required";
  return { errors, value: { email, password } };
};

module.exports = { validateRegister, validateLogin };
