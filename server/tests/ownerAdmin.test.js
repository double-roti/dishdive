const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./helpers");
const express = require("express");
const { request, ROLES } = h;
const Review = require("../models/Review");

const app = express();
app.use(express.json());
app.use("/api/auth", require("../routes/authRoutes"));
app.use("/api/owner", require("../routes/ownerRoutes"));

let adminToken, ownerAToken, ownerBToken, userToken, dishA, dishB, restA, restB;
const login = async (email, password) => (await request(app).post("/api/auth/login").send({ email, password })).body.token;
const reg = async (email, role) => (await h.register({ email, role, name: email.split("@")[0] })).body.token;
const as = (token) => ({ Authorization: `Bearer ${token}` });

before(h.connect);
after(async () => { await Review.deleteMany({}); await h.disconnect(); });
beforeEach(async () => {
  await h.reset();
  await Review.deleteMany({});
  const a = await h.createAdmin("boss@example.com", "AdminPass1");
  adminToken = await login(a.email, a.password);
  ownerAToken = await reg("ownera@example.com", ROLES.RESTAURANT);
  ownerBToken = await reg("ownerb@example.com", ROLES.RESTAURANT);
  userToken = await reg("user@example.com", ROLES.USER);
  const [oa, ob] = await Promise.all([h.User.findOne({ email: "ownera@example.com" }), h.User.findOne({ email: "ownerb@example.com" })]);
  restA = await h.Restaurant.create({ owner: oa._id, name: "Kitchen A", location: "F-7", isApproved: true });
  restB = await h.Restaurant.create({ owner: ob._id, name: "Kitchen B", location: "G-9", isApproved: true });
  dishA = await h.Dish.create({ restaurant: restA._id, name: "Alpha Burger", price: 500, cuisine: "fast food", category: "Burgers" });
  dishB = await h.Dish.create({ restaurant: restB._id, name: "Beta Biryani", price: 700, cuisine: "desi", category: "Main courses" });
});

test("OWNER/ADMIN: an admin can edit a dish from ANY restaurant", async () => {
  const res = await request(app).patch(`/api/owner/dishes/${dishB._id}`).set(as(adminToken)).send({ name: "Beta Biryani Special", price: 750 });
  assert.equal(res.status, 200);
  assert.equal(res.body.dish.name, "Beta Biryani Special");
  assert.equal((await h.Dish.findById(dishB._id)).price, 750);
});

test("OWNER/ADMIN: an owner still cannot touch another owner's dish", async () => {
  const res = await request(app).patch(`/api/owner/dishes/${dishB._id}`).set(as(ownerAToken)).send({ price: 1 });
  assert.equal(res.status, 404);
  assert.equal((await h.Dish.findById(dishB._id)).price, 700);
  assert.equal((await request(app).patch(`/api/owner/dishes/${dishA._id}`).set(as(ownerAToken)).send({ price: 520 })).status, 200);
});

test("OWNER/ADMIN: a Registered User and a guest are rejected", async () => {
  assert.equal((await request(app).patch(`/api/owner/dishes/${dishA._id}`).set(as(userToken)).send({ price: 1 })).status, 403);
  assert.equal((await request(app).patch(`/api/owner/dishes/${dishA._id}`).send({ price: 1 })).status, 401);
});

test("OWNER/ADMIN: admin overview lists every restaurant, owner overview only their own", async () => {
  const admin = await request(app).get("/api/owner/overview").set(as(adminToken));
  assert.equal(admin.body.restaurants.length, 2);
  assert.equal(admin.body.stats.dishes, 2);
  const owner = await request(app).get("/api/owner/overview").set(as(ownerAToken));
  assert.deepEqual(owner.body.restaurants.map((r) => r.name), ["Kitchen A"]);
});

test("OWNER/ADMIN: admin can list, add and hide dishes in any restaurant", async () => {
  assert.equal((await request(app).get(`/api/owner/restaurants/${restB._id}/dishes`).set(as(adminToken))).body.dishes.length, 1);
  const add = await request(app).post(`/api/owner/restaurants/${restB._id}/dishes`).set(as(adminToken)).send({ name: "Gamma Naan", price: 60, cuisine: "desi", category: "Sides" });
  assert.equal(add.status, 201);
  const hide = await request(app).patch(`/api/owner/dishes/${dishB._id}`).set(as(adminToken)).send({ isAvailable: false });
  assert.equal(hide.body.dish.isAvailable, false);
});

test("OWNER/ADMIN: admin edits to a restaurant keep its approval; an owner's identity change resets it", async () => {
  const byAdmin = await request(app).patch(`/api/owner/restaurants/${restB._id}`).set(as(adminToken)).send({ name: "Kitchen B Renamed" });
  assert.equal(byAdmin.status, 200);
  assert.equal(byAdmin.body.restaurant.isApproved, true);
  const byOwner = await request(app).patch(`/api/owner/restaurants/${restA._id}`).set(as(ownerAToken)).send({ name: "Kitchen A Renamed" });
  assert.equal(byOwner.body.restaurant.isApproved, false);
});

test("OWNER/ADMIN: deleting a dish that has reviews: owner is refused, admin may delete it with its reviews", async () => {
  await Review.create({ dish: dishA._id, user: (await h.User.findOne({ email: "user@example.com" }))._id, rating: 5, comment: "nice" });
  const owner = await request(app).delete(`/api/owner/dishes/${dishA._id}`).set(as(ownerAToken)).send({ confirmName: "Alpha Burger" });
  assert.equal(owner.status, 409);
  const wrong = await request(app).delete(`/api/owner/dishes/${dishA._id}`).set(as(adminToken)).send({ confirmName: "nope" });
  assert.equal(wrong.status, 400);
  const admin = await request(app).delete(`/api/owner/dishes/${dishA._id}`).set(as(adminToken)).send({ confirmName: "Alpha Burger" });
  assert.equal(admin.status, 200);
  assert.equal(await h.Dish.countDocuments({ _id: dishA._id }), 0);
  assert.equal(await Review.countDocuments({ dish: dishA._id }), 0);
});

test("OWNER/ADMIN: dish search by name - admin finds any dish, an owner only their own", async () => {
  const admin = await request(app).get("/api/owner/dishes/search?q=biryani").set(as(adminToken));
  assert.equal(admin.body.dishes[0].name, "Beta Biryani");
  assert.equal(admin.body.dishes[0].restaurant.name, "Kitchen B");
  assert.equal((await request(app).get("/api/owner/dishes/search?q=biryani").set(as(ownerAToken))).body.dishes.length, 0);
  assert.equal((await request(app).get("/api/owner/dishes/search?q=burger").set(as(ownerAToken))).body.dishes.length, 1);
  assert.equal((await request(app).get("/api/owner/dishes/search?q=b").set(as(adminToken))).body.dishes.length, 0, "one letter is ignored");
  assert.equal((await request(app).get("/api/owner/dishes/search?q=.*").set(as(adminToken))).body.dishes.length, 0, "regex characters are escaped");
});

// ---------------------------------------------------------------- admin "Dishes" tab endpoint
test("ADMIN: GET /api/admin/dishes groups every dish under its restaurant (admins only)", async () => {
  const adminApp = express();
  adminApp.use(express.json());
  adminApp.use("/api/admin", require("../routes/adminRoutes"));
  await h.Restaurant.create({ owner: restA.owner, name: "Empty Place", location: "I-8" });

  const res = await request(adminApp).get("/api/admin/dishes").set(as(adminToken));
  assert.equal(res.status, 200);
  const byName = Object.fromEntries(res.body.restaurants.map((r) => [r.name, r.dishes.map((d) => d.name)]));
  assert.deepEqual(byName["Kitchen A"], ["Alpha Burger"]);
  assert.deepEqual(byName["Kitchen B"], ["Beta Biryani"]);
  assert.deepEqual(byName["Empty Place"], []);
  assert.deepEqual(res.body.restaurants.map((r) => r.name), ["Empty Place", "Kitchen A", "Kitchen B"], "restaurants are sorted by name");

  const searched = await request(adminApp).get("/api/admin/dishes?search=biryani").set(as(adminToken));
  assert.deepEqual(searched.body.restaurants.map((r) => r.name), ["Kitchen B"], "a search hides restaurants with no match");

  assert.equal((await request(adminApp).get("/api/admin/dishes").set(as(ownerAToken))).status, 403);
  assert.equal((await request(adminApp).get("/api/admin/dishes").set(as(userToken))).status, 403);
  assert.equal((await request(adminApp).get("/api/admin/dishes")).status, 401);
});
