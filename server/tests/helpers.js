// Test setup: uses a SEPARATE local database (never the MONGO_URI in .env).
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-not-for-production";
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || "test-key";

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const request = require("supertest");
const express = require("express");
const User = require("../models/User");
const Restaurant = require("../models/Restaurant");
const Dish = require("../models/Dish");
const DishTags = require("../models/DishTags");
const Alias = require("../models/Alias");
const Review = require("../models/Review");
const { ROLES, toDbRole } = require("../constants/roles");

// Minimal app that mounts ONLY my two routers (the team's server.js is not needed for tests).
const app = express();
app.use("/api/auth", require("../routes/authRoutes"));
app.use("/api/ai-search", require("../routes/aiRoutes"));

const TEST_URI = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/dishdive_test";

const connect = async () => { await mongoose.connect(TEST_URI); };
const reset = async () => { await Promise.all([User.deleteMany({}), Restaurant.deleteMany({}), Dish.deleteMany({}), DishTags.deleteMany({}), Alias.deleteMany({}), Review.deleteMany({})]); };
const disconnect = async () => { await mongoose.disconnect(); };

const registerBody = (over = {}) => ({
  name: "Test Person", email: "person@example.com", password: "Passw0rdOK", confirmPassword: "Passw0rdOK", role: ROLES.USER, ...over,
});

const register = (over) => request(app).post("/api/auth/register").send(registerBody(over));

const createAdmin = async (email = "admin@example.com", password = "AdminPass1") => {
  await User.create({ name: "Admin", email, password: await bcrypt.hash(password, 10), role: toDbRole(ROLES.ADMIN) });
  return { email, password };
};

module.exports = { app, request, mongoose, toDbRole, connect, reset, disconnect, register, registerBody, createAdmin, User, Restaurant, Dish, DishTags, Alias, Review, ROLES };



