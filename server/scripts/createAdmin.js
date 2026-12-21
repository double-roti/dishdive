// Creates an Admin account, or promotes an existing one (Admins can never self-register on the website).
// Never deletes anything.
//
//   Make a NEW admin:        npm run create-admin -- you@example.com YourStrongPass123 "Your Name"
//   Promote a registered user: npm run create-admin -- you@example.com --promote
//
// (The env variables ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME still work too.)
// Afterwards just sign in on the normal /login page - an "Admin Panel" link appears in the top bar.
// Same DNS workaround as server.js: some networks cannot resolve the Atlas (mongodb+srv) address.
require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { ROLES, toDbRole } = require("../constants/roles");

(async () => {
  const args = process.argv.slice(2);
  const promote = args.includes("--promote");
  const [argEmail, argPassword, argName] = args.filter((a) => a !== "--promote");
  const email = (argEmail || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = argPassword || process.env.ADMIN_PASSWORD;
  const name = argName || process.env.ADMIN_NAME || "Admin";

  if (!email) {
    console.error("Usage: npm run create-admin -- <email> <password> [name]\n   or: npm run create-admin -- <email> --promote");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const existing = await User.findOne({ email });

  if (existing) {
    if (existing.role === toDbRole(ROLES.ADMIN)) {
      console.log(`${email} is already an Admin. Nothing changed.`);
    } else if (promote) {
      existing.role = toDbRole(ROLES.ADMIN);
      existing.isBanned = false;
      await existing.save();
      console.log(`${email} (${existing.name}) is now an Admin. Log out and back in, then open the Admin Panel.`);
    } else {
      console.log(`A user with ${email} already exists (role: ${existing.role}). Nothing changed.\nTo make that account an Admin, add --promote.`);
    }
  } else if (promote) {
    console.log(`No account found for ${email}. Register it on the website first, then run this again with --promote.`);
  } else if (!password || password.length < 8) {
    console.error("A new admin needs a password of at least 8 characters.");
    process.exitCode = 1;
  } else {
    await User.create({ name, email, password: await bcrypt.hash(password, 10), role: toDbRole(ROLES.ADMIN) });
    console.log(`Admin created: ${email}. Sign in at /login.`);
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
