const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./helpers");
const express = require("express");
const { request } = h;
const { weightedRating, siteAverageOf } = require("../utils/rating");

const app = express();
app.use("/api/dishes", require("../routes/dishRoutes"));

before(h.connect);
after(h.disconnect);

test("RATING: one 5-star review does not beat 100 reviews averaging 4.6", () => {
  const site = 4.2;
  assert.ok(weightedRating(5, 1, site) < weightedRating(4.6, 100, site));
});

test("RATING: with no reviews a dish sits at the site average; many reviews approach their own average", () => {
  assert.equal(weightedRating(0, 0, 4), 4);
  assert.ok(Math.abs(weightedRating(4.6, 100000, 4) - 4.6) < 0.01);
});

test("RATING: site average weights each dish by its review count", () => {
  assert.equal(siteAverageOf([{ avgRating: 5, reviewCount: 1 }, { avgRating: 4, reviewCount: 3 }]), (5 + 12) / 4);
  assert.equal(siteAverageOf([]), 3.5);
});

test("RATING: GET /api/dishes?sort=rating ranks by the weighted rating", async () => {
  await h.reset();
  const owner = await h.User.create({ name: "O", email: "o@example.com", password: "x", role: "owner" });
  const r = await h.Restaurant.create({ owner: owner._id, name: "R", location: "F-7" });
  const d = { restaurant: r._id, cuisine: "desi", category: "Burger", price: 500 };
  await h.Dish.insertMany([
    { ...d, name: "One Lucky Review", avgRating: 5, reviewCount: 1 },
    { ...d, name: "Proven Favourite", avgRating: 4.6, reviewCount: 100 },
    { ...d, name: "Unrated" },
    // the rest of the menu: ordinary dishes with a few reviews each, so the site average is realistic (~4.2)
    ...Array.from({ length: 20 }, (_, i) => ({ ...d, name: "Filler " + i, avgRating: 3.9, reviewCount: 5 })),
  ]);
  const res = await request(app).get("/api/dishes?sort=rating");
  assert.equal(res.status, 200);
  const order = res.body.dishes.map((x) => x.name);
  assert.equal(order[0], "Proven Favourite");
  assert.ok(order.indexOf("Proven Favourite") < order.indexOf("One Lucky Review"));
});
