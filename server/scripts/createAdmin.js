// Creates an Admin account in a controlled way (Admins can never self-register).
// Usage (PowerShell, from server/):
//   $env:ADMIN_EMAIL="a@b.com"; $env:ADMIN_PASSWORD="Secret123"; node scripts/createAdmin.js
// Adds one user only; never deletes or changes existing data.
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { ROLES, toDbRole } = require("../constants/roles");

(async () => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = "Admin" } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in the environment.");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`A user with ${email} already exists (role: ${existing.role}). Nothing changed.`);
  } else {
    await User.create({ name: ADMIN_NAME, email, password: await bcrypt.hash(ADMIN_PASSWORD, 10), role: toDbRole(ROLES.ADMIN) });
    console.log(`Admin created: ${email}`);
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
