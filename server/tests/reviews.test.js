const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./helpers");
const express = require("express");
const { request, ROLES } = h;
const Review = require("../models/Review");

const app = express();
app.use(express.json());
app.use("/api/auth", require("../routes/authRoutes"));
app.use("/api/reviews", require("../routes/reviewRoutes"));

let dish, ownerToken, aliceToken, bobToken;
const tokenFor = async (email, role) => (await h.register({ email, role, name: email.split("@")[0] })).body.token;
const post = (token, id, body = { rating: 5, comment: "great" }) =>
  request(app).post(`/api/reviews/dish/${id}`).set("Authorization", `Bearer ${token}`).send(body);

before(async () => { await h.connect(); await Review.init(); });
after(async () => { await Review.deleteMany({}); await h.disconnect(); });
beforeEach(async () => {
  await h.reset();
  await Review.deleteMany({});
  ownerToken = await tokenFor("owner@example.com", ROLES.RESTAURANT);
  aliceToken = await tokenFor("alice@example.com", ROLES.USER);
  bobToken = await tokenFor("bob@example.com", ROLES.USER);
  const owner = await h.User.findOne({ email: "owner@example.com" });
  const r = await h.Restaurant.create({ owner: owner._id, name: "Owner Kitchen", location: "F-7" });
  dish = await h.Dish.create({ restaurant: r._id, name: "Burger", price: 500, cuisine: "fast food", category: "Burger" });
});

test("REVIEWS: a user can review a dish once and the dish rating updates", async () => {
  const res = await post(aliceToken, dish._id, { rating: 4, comment: "good" });
  assert.equal(res.status, 201);
  assert.equal(res.body.stats.reviewCount, 1);
  const again = await post(aliceToken, dish._id);
  assert.equal(again.status, 400);
  assert.match(again.body.message, /already reviewed/i);
});

test("REVIEWS: two simultaneous reviews by the same user create only one (unique index)", async () => {
  const results = await Promise.all(Array.from({ length: 6 }, () => post(aliceToken, dish._id)));
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  assert.ok(results.filter((r) => r.status === 400).length >= 5);
  assert.equal(await Review.countDocuments({ dish: dish._id }), 1);
});

test("REVIEWS: an owner cannot review a dish from their own restaurant", async () => {
  const res = await post(ownerToken, dish._id);
  assert.equal(res.status, 403);
  assert.match(res.body.message, /own restaurant/i);
  assert.equal(await Review.countDocuments({}), 0);
});

test("REVIEWS: reviewing an unknown dish is a 404, not a server error", async () => {
  assert.equal((await post(aliceToken, "000000000000000000000000")).status, 404);
  assert.equal((await post(aliceToken, "not-an-id")).status, 404);
});

test("REVIEWS: you cannot report your own review, but someone else can", async () => {
  const created = await post(aliceToken, dish._id);
  const id = created.body.review._id;
  const own = await request(app).post(`/api/reviews/${id}/report`).set("Authorization", `Bearer ${aliceToken}`).send({ reason: "x" });
  assert.equal(own.status, 403);
  assert.equal((await Review.findById(id)).isReported, false);
  const other = await request(app).post(`/api/reviews/${id}/report`).set("Authorization", `Bearer ${bobToken}`).send({ reason: "Spam or fake review" });
  assert.equal(other.status, 200);
  assert.equal((await Review.findById(id)).isReported, true);
});

test("REVIEWS: reporting needs a login", async () => {
  const created = await post(aliceToken, dish._id);
  assert.equal((await request(app).post(`/api/reviews/${created.body.review._id}/report`).send({})).status, 401);
});
