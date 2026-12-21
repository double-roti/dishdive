const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const h = require("./helpers");
const { app, request, ROLES } = h;

before(h.connect);
after(h.disconnect);
beforeEach(h.reset);

const loginToken = async (email, password) => (await request(app).post("/api/auth/login").send({ email, password })).body.token;

test("1. registers a Registered User", async () => {
  const res = await h.register();
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, ROLES.USER);
  assert.ok(res.body.token);
  assert.equal(res.body.user.password, undefined);
});

test("2. registers a Restaurant account (stored as DB role 'owner'; API role 'Restaurant')", async () => {
  const res = await h.register({ email: "r@example.com", role: ROLES.RESTAURANT, name: "Pasta Place" });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, ROLES.RESTAURANT);
  assert.equal((await h.User.findById(res.body.user.id)).role, "owner");
  assert.equal(await h.Restaurant.countDocuments(), 0); // profile creation belongs to the Owner module
});
test("3. rejects duplicate email (case-insensitive)", async () => {
  await h.register();
  const res = await h.register({ email: "PERSON@example.com" });
  assert.equal(res.status, 409);
});

test("4. stores a bcrypt hash, never the plain password", async () => {
  await h.register();
  const u = await h.User.findOne({ email: "person@example.com" }).select("+password");
  assert.notEqual(u.password, "Passw0rdOK");
  assert.match(u.password, /^\$2[aby]\$/);
});

test("5/6. logs in Registered User and Restaurant", async () => {
  await h.register();
  await h.register({ email: "r@example.com", role: ROLES.RESTAURANT });
  const a = await request(app).post("/api/auth/login").send({ email: "person@example.com", password: "Passw0rdOK" });
  const b = await request(app).post("/api/auth/login").send({ email: "r@example.com", password: "Passw0rdOK" });
  assert.equal(a.status, 200); assert.equal(a.body.user.role, ROLES.USER);
  assert.equal(b.status, 200); assert.equal(b.body.user.role, ROLES.RESTAURANT);
  assert.equal(jwt.decode(b.body.token).role, ROLES.RESTAURANT);
});

test("7. logs in an Admin that exists in the DB", async () => {
  const { email, password } = await h.createAdmin();
  const res = await request(app).post("/api/auth/login").send({ email, password });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, ROLES.ADMIN);
});

test("8. rejects wrong password and unknown email with the same message", async () => {
  await h.register();
  const bad = await request(app).post("/api/auth/login").send({ email: "person@example.com", password: "wrongpass1" });
  const unknown = await request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "wrongpass1" });
  assert.equal(bad.status, 401); assert.equal(unknown.status, 401);
  assert.equal(bad.body.message, unknown.body.message);
});

test("9. rejects missing token", async () => {
  assert.equal((await request(app).get("/api/auth/me")).status, 401);
});

test("10. rejects invalid JWT (garbage and wrong signature)", async () => {
  assert.equal((await request(app).get("/api/auth/me").set("Authorization", "Bearer abc.def.ghi")).status, 401);
  const forged = jwt.sign({ id: "x", role: ROLES.ADMIN }, "another-secret");
  assert.equal((await request(app).get("/api/auth/me").set("Authorization", `Bearer ${forged}`)).status, 401);
});

test("11. rejects an expired JWT with a clear message", async () => {
  const reg = await h.register();
  const expired = jwt.sign({ id: reg.body.user.id, role: ROLES.USER }, process.env.JWT_SECRET, { expiresIn: -10 });
  const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${expired}`);
  assert.equal(res.status, 401);
  assert.match(res.body.message, /expired/i);
});

test("12/18. protected route + profile returns safe user data", async () => {
  const reg = await h.register();
  const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${reg.body.token}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.user.email, "person@example.com");
  assert.equal(res.body.user.password, undefined);
});

test("13. role restrictions on dashboards (403 for wrong role)", async () => {
  const u = (await h.register()).body.token;
  const r = (await h.register({ email: "r@example.com", role: ROLES.RESTAURANT })).body.token;
  await h.createAdmin();
  const a = await loginToken("admin@example.com", "AdminPass1");
  const get = (p, t) => request(app).get(p).set("Authorization", `Bearer ${t}`);

  assert.equal((await get("/api/auth/access/user", u)).status, 200);
  assert.equal((await get("/api/auth/access/restaurant", r)).status, 200);
  assert.equal((await get("/api/auth/access/admin", a)).status, 200);

  assert.equal((await get("/api/auth/access/admin", u)).status, 403);
  assert.equal((await get("/api/auth/access/admin", r)).status, 403);
  assert.equal((await get("/api/auth/access/restaurant", u)).status, 403);
  assert.equal((await get("/api/auth/access/user", r)).status, 403);
  assert.equal((await get("/api/auth/access/admin", u)).status, 403);
  assert.equal((await request(app).get("/api/auth/access/admin")).status, 401);
});

test("14. Guest can use public endpoints without a token", async () => {
  assert.equal((await request(app).get("/api/auth/access/public")).status, 200);
});

test("15. public registration rejects Admin / Guest / unknown roles", async () => {
  for (const role of [ROLES.ADMIN, ROLES.GUEST, "admin", "Visitor", undefined]) {
    const res = await h.register({ role, email: `x${Math.random()}@example.com` });
    assert.equal(res.status, 400, `role ${role} should be rejected`);
  }
  assert.equal(await h.User.countDocuments({ role: "admin" }), 0);
});

test("registration validation: email, weak password, mismatch, missing fields", async () => {
  assert.equal((await h.register({ email: "not-an-email" })).status, 400);
  assert.equal((await h.register({ password: "short1", confirmPassword: "short1" })).status, 400);
  assert.equal((await h.register({ password: "allletters", confirmPassword: "allletters" })).status, 400);
  assert.equal((await h.register({ confirmPassword: "Different1" })).status, 400);
  assert.equal((await request(app).post("/api/auth/register").send({})).status, 400);
});

test("16. Restaurant ownership: authorizeOwner blocks other restaurants (403), allows owner and Admin", async () => {
  const express = require("express");
  const { protect, authorizeRoles, authorizeOwner } = require("../middleware/authMiddleware");
  const { errorHandler } = require("../middleware/errorMiddleware");
  const a = await h.register({ email: "a@example.com", role: ROLES.RESTAURANT, name: "A" });
  const b = await h.register({ email: "b@example.com", role: ROLES.RESTAURANT, name: "B" });
  await h.createAdmin();
  const adminTok = await loginToken("admin@example.com", "AdminPass1");

  // Tiny stand-in "resources": id -> owning user id. (Real routes load a Dish/Restaurant from MongoDB.)
  const owners = { dish1: a.body.user.id };
  const mini = express();
  mini.put("/things/:id", protect, authorizeRoles(ROLES.RESTAURANT, ROLES.ADMIN),
    authorizeOwner(async (req) => (owners[req.params.id] ? owners[req.params.id] === req.user.id : null)),
    (_req, res) => res.json({ ok: true }));
  mini.use(errorHandler);
  const put = (id, tok) => request(mini).put(`/things/${id}`).set("Authorization", `Bearer ${tok}`);

  assert.equal((await put("dish1", a.body.token)).status, 200);   // owner
  assert.equal((await put("dish1", b.body.token)).status, 403);   // other restaurant, same role
  assert.equal((await put("dish1", adminTok)).status, 200);       // admin moderation
  assert.equal((await put("nope", a.body.token)).status, 404);    // missing resource
  const u = await h.register({ email: "u@example.com" });
  assert.equal((await put("dish1", u.body.token)).status, 403);   // wrong role entirely
});
test("17. logout endpoint responds; token handling is client-side (stateless JWT)", async () => {
  const reg = await h.register();
  const res = await request(app).post("/api/auth/logout").set("Authorization", `Bearer ${reg.body.token}`);
  assert.equal(res.status, 200);
  // Documented limitation: a stateless token stays technically valid until it expires.
  assert.equal((await request(app).get("/api/auth/me").set("Authorization", `Bearer ${reg.body.token}`)).status, 200);
});

test("banned user cannot log in and an existing token stops working", async () => {
  const reg = await h.register();
  await h.User.updateOne({ _id: reg.body.user.id }, { isBanned: true });
  assert.equal((await request(app).get("/api/auth/me").set("Authorization", `Bearer ${reg.body.token}`)).status, 403);
  assert.equal((await request(app).post("/api/auth/login").send({ email: "person@example.com", password: "Passw0rdOK" })).status, 403);
});

test("seed-style plain-text password cannot be used to log in", async () => {
  await h.User.create({ name: "Seed", email: "seed@example.com", password: "password123", role: "user" });
  assert.equal((await request(app).post("/api/auth/login").send({ email: "seed@example.com", password: "password123" })).status, 401);
});

test("deleted user's token stops working", async () => {
  const reg = await h.register();
  await h.User.deleteOne({ _id: reg.body.user.id });
  assert.equal((await request(app).get("/api/auth/me").set("Authorization", `Bearer ${reg.body.token}`)).status, 401);
});



test("tokens from the team's demo login ({ userId }) are accepted like normal ones", async () => {
  const user = await h.User.create({ name: "Demo Admin", email: "demo-admin@example.com", password: "x", role: "admin" });
  const token = jwt.sign({ userId: String(user._id) }, process.env.JWT_SECRET, { expiresIn: "1h" });
  const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, ROLES.ADMIN);
  const bad = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${jwt.sign({ nothing: 1 }, process.env.JWT_SECRET)}`);
  assert.equal(bad.status, 401);
});
