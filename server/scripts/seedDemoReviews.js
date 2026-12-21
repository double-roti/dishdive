// Adds a small set of clearly-labelled DEMO reviews so ratings, ranking and review-based search have data to show.
//
//   node scripts/seedDemoReviews.js                 dry run: shows which dishes and how many reviews, changes nothing
//   node scripts/seedDemoReviews.js --apply         writes them
//   node scripts/seedDemoReviews.js --remove        deletes every demo account and its reviews, then fixes the ratings
//
// - Reviewers are accounts named "Demo Reviewer N" with emails demo-reviewer-N@dishdive.invalid (.invalid can never
//   receive mail) and a random password nobody knows, so nobody can log in as them.
// - 8 dishes x 6 reviews, plus 10 more dishes x 2 hand-written reviews (68 in all). Safe to re-run: a demo reviewer never reviews the same dish twice.
// - Refuses to touch a remote database (Atlas) unless you also pass --allow-remote. Never run it against the team's
//   shared database without telling the team: it adds demo data everyone will see.
const crypto = require("crypto");
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Dish = require("../models/Dish");
const Review = require("../models/Review");
require("../models/Restaurant");

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const REMOVE = args.includes("--remove");
const ALLOW_REMOTE = args.includes("--allow-remote");

const DOMAIN = "dishdive.invalid";
const REVIEWERS = 8;
const REVIEWS_PER_DISH = 6;

// One dish per kind of food, picked by name so the script works on any copy of the catalogue.
const WANTED = [
  { kind: "burger", match: /burger/i },
  { kind: "pasta", match: /pasta|fettuccine|penne|alfredo/i },
  { kind: "wings", match: /wing|nugget|popper|bite/i },
  { kind: "dessert", match: /brownie|cake|tart|pastry|fudge/i },
  { kind: "drink", match: /shake|latte|coffee|cooler|lemonade|mojito/i },
  { kind: "breakfast", match: /egg|omelette|pancake|waffle|toast|paratha/i },
  { kind: "roll", match: /roll|wrap|shawarma|sandwich|naan/i },
  { kind: "noodles", match: /noodle|rice|chowmein|manchurian|wonton|dumpling|kung/i },
];

// Rating pattern per dish (6 each): the mix differs so some dishes look loved and some just fine.
const PATTERNS = [
  [5, 4, 5, 4, 5, 4],
  [4, 4, 3, 5, 4, 3],
  [5, 5, 4, 5, 3, 4],
  [3, 4, 2, 4, 3, 4],
  [5, 4, 4, 5, 5, 3],
  [4, 3, 4, 2, 4, 5],
  [5, 5, 5, 4, 5, 4],
  [4, 5, 3, 4, 4, 3],
];

// Short, varied, dish-appropriate comments. Plain words people actually use (greasy, filling, crispy...).
const COMMENTS = {
  burger: {
    high: ["Juicy patty and the bun held up well. Really filling.", "Cheesy, loaded and properly satisfying.", "Best burger I've had in a while, sauce was spot on.", "Crispy outside, juicy inside. Worth the price."],
    mid: ["Good flavour but a bit greasy for me.", "Decent burger, fries on the side saved it.", "Tasty, though the portion could be bigger."],
    low: ["Too oily and the bun went soggy.", "Bland patty, expected more for the price."],
  },
  pasta: {
    high: ["Creamy sauce, cooked just right. Very comforting.", "Rich and cheesy, a big portion too.", "Proper comfort food. Would order again."],
    mid: ["Nice taste but slightly too salty.", "Good, though the sauce was a little thin."],
    low: ["Overcooked pasta and not much flavour.", "Too heavy and bland for the price."],
  },
  wings: {
    high: ["Crispy, hot and well seasoned. Great for sharing.", "Fried perfectly, the dip made it.", "Spicy kick and super crunchy."],
    mid: ["Tasty but a bit greasy.", "Good starter, portion is small for the price."],
    low: ["Came out lukewarm and soggy.", "Too oily, not worth it."],
  },
  dessert: {
    high: ["Rich, chocolatey and not too sweet. Loved it.", "Soft, melts in your mouth. Perfect with coffee.", "The best sweet end to a meal."],
    mid: ["Good but very sweet.", "Nice, though a smaller slice than expected."],
    low: ["Dry and too sugary.", "Underwhelming for the price."],
  },
  drink: {
    high: ["Thick, cold and properly sweet. Refreshing.", "Smooth and not watery at all.", "Great on a hot day."],
    mid: ["Tasty, a little too sweet.", "Good flavour but arrived quickly melting."],
    low: ["Watery and tasteless.", "Way too sugary for me."],
  },
  breakfast: {
    high: ["Fresh and filling, a great way to start the day.", "Crispy edges, soft inside. Really satisfying.", "Perfect breakfast, generous portion."],
    mid: ["Good but a little oily.", "Nice flavour, service was slow."],
    low: ["Cold by the time it arrived.", "Greasy and bland."],
  },
  roll: {
    high: ["Smoky, juicy and packed with filling. Loved it.", "Spicy, well wrapped, great street-food taste.", "Generous portion and full of flavour."],
    mid: ["Tasty but a bit messy and oily.", "Good flavour, could use more filling."],
    low: ["Dry meat and too much bread.", "Not as good as it looks."],
  },
  noodles: {
    high: ["Hot, well seasoned and full of flavour.", "Crispy bits and fresh veg, very filling.", "Tastes properly homemade. Big portion."],
    mid: ["Good but a little salty.", "Tasty, though a bit oily."],
    low: ["Bland and the portion was small.", "Overcooked and too salty."],
  },
};

// A second batch spread over other restaurants: exactly 2 hand-written reviews per dish. Both reviewers of a dish use some of
// the same words (authentic, spicy, greasy...), so review-based search has something real to find.
const EXTRA = [
  { name: "Doodh Patti", reviews: [[5, "Tastes authentic, just like the chai at home."], [4, "Authentic doodh patti, strong and creamy."]] },
  { name: "Khageena", reviews: [[5, "Authentic desi breakfast, spicy and filling."], [5, "Proper authentic khageena, great with paratha."]] },
  { name: "Poached Eggs & Paratha", reviews: [[4, "Crispy paratha, eggs poached perfectly, very filling."], [4, "Filling breakfast, though the paratha was a bit oily."]] },
  { name: "Mughlai Pizza", reviews: [[5, "Spicy and full of desi flavour, loved the topping."], [3, "Spicy kick and a smoky desi twist."]] },
  { name: "Tandoori Pizza", reviews: [[4, "Smoky tandoori flavour, very satisfying."], [5, "Smoky and juicy, a little greasy."]] },
  { name: "Hot & Sour Soup", reviews: [[4, "Warming, tangy and comforting on a cold day."], [3, "Tangy and spicy, perfect comfort food."]] },
  { name: "Kung Pao Chicken", reviews: [[5, "Spicy and authentic Chinese flavour."], [4, "Tastes authentic, nice heat and crunch."]] },
  { name: "Chicken Parmesan", reviews: [[3, "Cheesy and greasy in the best way, very filling."], [4, "Rich, cheesy comfort food but quite greasy."]] },
  { name: "Fish & Chips", reviews: [[4, "Crispy batter, a bit greasy but filling."], [3, "Crispy fish and thick chips, greasy for me."]] },
  { name: "Hot Chocolate Lava Cake", reviews: [[5, "Rich, gooey and chocolatey. Absolutely worth it."], [5, "Gooey centre, rich and sweet, perfect to share."]] },
];

const pick = (arr, i) => arr[i % arr.length];
const bucket = (r) => (r >= 4 ? "high" : r === 3 ? "mid" : "low");

const recalc = async (dishId) => {
  const reviews = await Review.find({ dish: dishId }).select("rating");
  const reviewCount = reviews.length;
  const avgRating = reviewCount ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviewCount).toFixed(1)) : 0;
  await Dish.findByIdAndUpdate(dishId, { avgRating, reviewCount });
};

const main = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");
  const local = /^mongodb:\/\/(127\.0\.0\.1|localhost)/.test(uri);
  if (!local && !ALLOW_REMOTE) {
    throw new Error("MONGO_URI is not a local database. Refusing to write demo data to a shared/remote database. Add --allow-remote only if your team agreed.");
  }
  await mongoose.connect(uri);
  console.log(`Database: ${mongoose.connection.name}${local ? " (local)" : " (REMOTE)"}`);

  const demoUsers = await User.find({ email: new RegExp(`^demo-reviewer-\\d+@${DOMAIN.replace(".", "\\.")}$`) }).select("_id");

  if (REMOVE) {
    const ids = demoUsers.map((u) => u._id);
    const reviews = await Review.find({ user: { $in: ids } }).select("dish");
    const dishIds = [...new Set(reviews.map((r) => String(r.dish)))];
    if (!APPLY) {
      console.log(`Dry run: would delete ${reviews.length} demo review(s) and ${ids.length} demo account(s). Add --apply to do it.`);
      return;
    }
    await Review.deleteMany({ user: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
    for (const d of dishIds) await recalc(d);
    console.log(`Removed ${reviews.length} demo review(s) and ${ids.length} demo account(s); fixed ${dishIds.length} dish rating(s).`);
    return;
  }

  // Choose the dishes (available, not already reviewed by demo reviewers).
  const chosen = [];
  const usedIds = new Set();
  for (const w of WANTED) {
    const dish = await Dish.findOne({ isAvailable: true, name: w.match, _id: { $nin: [...usedIds] } }).populate("restaurant", "name owner").lean();
    if (dish) { chosen.push({ ...w, dish }); usedIds.add(dish._id); }
  }
  if (!chosen.length) throw new Error("No matching dishes found. Import the catalogue first (node scripts/importCatalogue.cjs --apply).");

  console.log(`\nWill add ${REVIEWS_PER_DISH} demo review(s) to each of ${chosen.length} dish(es):`);
  chosen.forEach((c, i) => console.log(`  - ${c.dish.name} (${c.dish.restaurant?.name || "?"}) ratings ${PATTERNS[i % PATTERNS.length].join(",")}`));

  // The second batch: find each dish by its exact name.
  const extraDishes = [];
  for (const e of EXTRA) {
    const dish = await Dish.findOne({ isAvailable: true, name: new RegExp("^" + e.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i") }).populate("restaurant", "name owner").lean();
    if (dish) extraDishes.push({ ...e, dish });
    else console.log(`  (skipping "${e.name}": not found in this database)`);
  }
  console.log(`\nAnd 2 hand-written demo review(s) each on ${extraDishes.length} more dish(es):`);
  extraDishes.forEach((e) => console.log(`  - ${e.dish.name} (${e.dish.restaurant?.name || "?"})`));

  if (!APPLY) {
    console.log("\nDry run: nothing written. Add --apply to create the demo accounts and reviews.");
    return;
  }

  // Demo reviewer accounts (unusable random password).
  const reviewers = [];
  for (let n = 1; n <= REVIEWERS; n += 1) {
    const email = `demo-reviewer-${n}@${DOMAIN}`;
    let u = await User.findOne({ email });
    if (!u) {
      u = await User.create({
        name: `Demo Reviewer ${n}`,
        email,
        password: await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10),
        role: "user",
      });
    }
    reviewers.push(u);
  }

  let created = 0;
  for (const [i, c] of chosen.entries()) {
    const ownerId = String(c.dish.restaurant?.owner || "");
    const eligible = reviewers.filter((r) => String(r._id) !== ownerId);
    const pattern = PATTERNS[i % PATTERNS.length];
    for (let k = 0; k < REVIEWS_PER_DISH; k += 1) {
      const user = eligible[(i + k) % eligible.length];
      if (await Review.exists({ dish: c.dish._id, user: user._id })) continue;
      const rating = pattern[k];
      const pool = COMMENTS[c.kind][bucket(rating)];
      const daysAgo = 3 + ((i * 7 + k * 9) % 55);
      await Review.create({
        dish: c.dish._id,
        user: user._id,
        rating,
        comment: pick(pool, i + k),
        createdAt: new Date(Date.now() - daysAgo * 86400000),
      });
      created += 1;
    }
    await recalc(c.dish._id);
  }
  for (const [i, e] of extraDishes.entries()) {
    const ownerId = String(e.dish.restaurant?.owner || "");
    const eligible = reviewers.filter((r) => String(r._id) !== ownerId);
    for (const [k, [rating, comment]] of e.reviews.entries()) {
      const user = eligible[(i * 2 + k + 3) % eligible.length];
      if (await Review.exists({ dish: e.dish._id, user: user._id })) continue;
      await Review.create({ dish: e.dish._id, user: user._id, rating, comment, createdAt: new Date(Date.now() - (2 + ((i * 5 + k * 11) % 50)) * 86400000) });
      created += 1;
    }
    await recalc(e.dish._id);
  }
  console.log(`\nCreated ${created} demo review(s) from ${reviewers.length} demo account(s). Ratings updated.`);
  console.log("Undo any time with:  node scripts/seedDemoReviews.js --remove --apply");
};

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
