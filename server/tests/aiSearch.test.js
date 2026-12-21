const { test, before, after, beforeEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./helpers");
const { app, request } = h;
const gemini = require("../services/geminiService");
const { sanitizeFilters, hasSearchableFilters, normalizePhrase } = require("../validators/aiSearchValidator");
const { buildMongoFilter, requiredTerms } = require("../services/dishSearchService");
const { tagDish, tagUntaggedDishes } = require("../services/tagService");
const AppError = require("../utils/AppError");

const base = { isFoodRelated: true, mainDish: null, extras: [], cuisine: null, dietaryPreferences: [], spiceLevel: [], minPrice: null, maxPrice: null, minRating: null };
let restaurantId;

before(h.connect);
after(h.disconnect);
beforeEach(async () => {
  mock.restoreAll();
  gemini.setClientForTests(undefined);
  await h.reset();
  const owner = await h.User.create({ name: "Seed", email: "seed@example.com", password: "x", role: "owner" });
  restaurantId = (await h.Restaurant.create({ owner: owner._id, name: "Test Kitchen", location: "F-7" }))._id;
  const d = { restaurant: restaurantId, cuisine: "desi", category: "Breakfast" };
  await h.Dish.insertMany([
    { ...d, name: "Spicy Cheese Pizza", description: "hot and cheesy", price: 900, avgRating: 4.5, tags: ["spicy", "cheesy", "vegetarian"], spiceLevel: "spicy", category: "Pizza" },
    { ...d, name: "Creamy Pasta", description: "alfredo cream sauce", price: 800, avgRating: 4.2, tags: ["creamy", "vegetarian"], spiceLevel: "mild", category: "Pasta" },
    { ...d, name: "Pricey Cheese Platter", description: "cheesy", price: 2500, avgRating: 4.9, tags: ["cheesy"], category: "Platter" },
    { ...d, name: "Hidden Dish", description: "cheesy", price: 100, avgRating: 5, tags: ["cheesy"], isAvailable: false },
    { ...d, name: "Paratha Omelette", description: "crispy paratha folded with a masala omelette", price: 250, avgRating: 4.0, tags: ["breakfast"] },
    { ...d, name: "Egg Paratha", description: "paratha with fried egg", price: 200, avgRating: 4.6, tags: ["breakfast"] },
    { ...d, name: "Boiled Egg", description: "two hard boiled eggs", price: 80, avgRating: 4.9, tags: ["breakfast", "egg"] },
    { ...d, name: "Naan", description: "fresh tandoori bread", price: 50, avgRating: 4.4, tags: ["bread"], category: "Bread" },
    { ...d, name: "Egg Anda Burger", description: "burger with a fried egg", price: 400, avgRating: 4.1, tags: ["burger"], category: "Burger" },
  ]);
});

const stub = (f) => (mock.restoreAll(), mock.method(gemini, "interpretCraving", async () => ({ ...base, ...f })));
const search = (body) => request(app).post("/api/ai-search").send(body);
const names = (res) => res.body.dishes.map((x) => x.name);

// ---------------------------------------------------------------- basic flow
test("1. valid craving returns interpreted filters + DB dishes", async () => {
  stub({ mainDish: "pasta", extras: ["creamy"] });
  const res = await search({ query: "Find me creamy pasta" });
  assert.equal(res.status, 200);
  assert.equal(res.body.dishes[0].name, "Creamy Pasta");
  assert.deepEqual(res.body.filters.extras, ["creamy"]);
  assert.equal(res.body.source, "gemini");
});

test("2. maximum price is enforced", async () => {
  stub({ extras: ["cheesy"], maxPrice: 1000 });
  const res = await search({ query: "cheesy under Rs. 1000" });
  assert.ok(res.body.dishes.length >= 1);
  assert.ok(res.body.dishes.every((d) => d.price <= 1000));
  assert.ok(!names(res).includes("Pricey Cheese Platter"));
});

test("3. several preferences: best match ranks first", async () => {
  stub({ mainDish: "pizza", extras: ["spicy", "cheesy"], maxPrice: 1000 });
  assert.equal((await search({ query: "spicy cheesy pizza under Rs. 1000" })).body.dishes[0].name, "Spicy Cheese Pizza");
});

test("4. no matches -> empty list + message, nothing fabricated", async () => {
  stub({ mainDish: "sushi" });
  const res = await search({ query: "sushi" });
  assert.equal(res.status, 200);
  assert.equal(res.body.count, 0);
  assert.match(res.body.message, /no dishes/i);
});

test("5. invalid / empty input is rejected before Gemini is called", async () => {
  const spy = stub({});
  for (const body of [{}, { query: "" }, { query: "   " }, { query: 123 }, { query: { $ne: 1 } }, { query: "a".repeat(301) }])
    assert.equal((await search(body)).status, 400, JSON.stringify(body).slice(0, 40));
  assert.equal(spy.mock.callCount(), 0);
});

test("8. results are real DB records, never AI inventions", async () => {
  stub({ mainDish: "pizza" });
  const res = await search({ query: "pizza" });
  assert.ok(res.body.dishes.length > 0);
  for (const d of res.body.dishes) assert.ok(await h.Dish.exists({ _id: d._id }));
  stub({ mainDish: "unicorn burger" });
  assert.equal((await search({ query: "unicorn burger" })).body.count, 0);
});

test("spice + rating hard filters; unavailable dishes excluded", async () => {
  stub({ extras: ["cheesy"], spiceLevel: ["spicy"], minRating: 4 });
  assert.deepEqual(names(await search({ query: "hot cheesy, well rated" })), ["Spicy Cheese Pizza"]);
  stub({ extras: ["cheesy"] });
  assert.ok(!names(await search({ query: "cheesy" })).includes("Hidden Dish"));
});

test("dietary preference is matched against dish tags", async () => {
  stub({ dietaryPreferences: ["vegetarian"], maxPrice: 850 });
  assert.deepEqual(names(await search({ query: "vegetarian under 850" })), ["Creamy Pasta"]);
});

// ---------------------------------------------------------------- food gate
test("FOOD GATE: non-food query never queries or dumps the menu", async () => {
  stub({ isFoodRelated: false });
  const res = await search({ query: "what is the weather today" });
  assert.equal(res.status, 200);
  assert.equal(res.body.foodRelated, false);
  assert.equal(res.body.count, 0);
  assert.deepEqual(res.body.dishes, []);
  assert.match(res.body.message, /food search/i);
});

test("FOOD GATE: food-related but no concrete filters -> no menu dump", async () => {
  stub({ isFoodRelated: true });
  const res = await search({ query: "food" });
  assert.equal(res.body.foodRelated, false);
  assert.deepEqual(res.body.dishes, []);
});

test("FOOD GATE: only a price limit is still a valid search", async () => {
  stub({ maxPrice: 100 });
  const res = await search({ query: "anything under Rs. 100" });
  assert.equal(res.body.foodRelated, true);
  assert.ok(res.body.dishes.length > 0 && res.body.dishes.every((d) => d.price <= 100));
});

test("FOOD GATE: isFoodRelated must be a real boolean true", () => {
  for (const v of ["true", 1, "yes", undefined, null]) assert.equal(sanitizeFilters({ isFoodRelated: v }).isFoodRelated, false);
  assert.equal(sanitizeFilters({ isFoodRelated: true }).isFoodRelated, true);
  assert.equal(hasSearchableFilters(sanitizeFilters({ isFoodRelated: true })), false);
});

// ---------------------------------------------------------------- required main dish + extras
test("RANKING: 'paratha omelette' returns paratha dishes, never boiled egg; omelette ranks first", async () => {
  stub({ mainDish: "paratha", extras: ["omelette"] });
  const res = await search({ query: "paratha omelette" });
  assert.equal(res.body.dishes[0].name, "Paratha Omelette");
  assert.ok(names(res).includes("Egg Paratha"));
  assert.ok(!names(res).includes("Boiled Egg"));
});

test("RANKING: 'boiled egg' does not return paratha omelette", async () => {
  stub({ mainDish: "boiled egg" });
  assert.deepEqual(names(await search({ query: "boiled egg" })), ["Boiled Egg"]);
});

test("RANKING: 'anday waala burger' (main burger, extra egg) puts the egg burger first", async () => {
  stub({ mainDish: "burger", extras: ["egg"] });
  assert.equal((await search({ query: "anday waala burger" })).body.dishes[0].name, "Egg Anda Burger");
});

test("RANKING: relevance beats rating (4.9 boiled egg does not outrank the exact match)", async () => {
  stub({ mainDish: "paratha", extras: ["egg"] });
  const res = await search({ query: "egg paratha" });
  assert.equal(res.body.dishes[0].name, "Egg Paratha");
});

test("AI RENAMING: Gemini says 'naan bread' but the user typed 'naan' -> still finds Naan", async () => {
  stub({ mainDish: "naan bread", maxPrice: 200 });
  const res = await search({ query: "naan under 200" });
  assert.deepEqual(names(res), ["Naan"]);
  assert.deepEqual(requiredTerms({ ...base, mainDish: "naan bread" }, "naan under 200").sort(), ["naan", "naan bread"]);
});

// ---------------------------------------------------------------- Alias cache
test("ALIAS: a repeated craving is answered without calling Gemini again", async () => {
  const spy = stub({ mainDish: "burger", extras: ["egg"] });
  const first = await search({ query: "Anday waala burger" });
  assert.equal(first.body.source, "gemini");
  const second = await search({ query: "  anday  WAALA burger!! " }); // same after normalising
  assert.equal(second.body.source, "alias");
  assert.equal(spy.mock.callCount(), 1);
  assert.equal(second.body.dishes[0].name, "Egg Anda Burger");
  assert.equal((await h.Alias.findOne({ phrase: "anday waala burger" })).uses, 2);
});

test("ALIAS: dishes are NOT cached - a newly added dish appears on a cached search", async () => {
  stub({ mainDish: "burger" });
  await search({ query: "burger" });
  await h.Dish.create({ restaurant: restaurantId, name: "Zinger Burger", price: 500, cuisine: "fast", category: "Burger" });
  const res = await search({ query: "burger" });
  assert.equal(res.body.source, "alias");
  assert.ok(names(res).includes("Zinger Burger"));
});

test("ALIAS: non-food rejections are cached too", async () => {
  const spy = stub({ isFoodRelated: false });
  await search({ query: "tell me a joke" });
  const again = await search({ query: "tell me a joke" });
  assert.equal(again.body.source, "alias");
  assert.equal(again.body.foodRelated, false);
  assert.equal(spy.mock.callCount(), 1);
});

test("ALIAS: Gemini failures are never cached", async () => {
  mock.method(gemini, "interpretCraving", async () => { throw new AppError("down", 502); });
  assert.equal((await search({ query: "pizza" })).status, 502);
  assert.equal(await h.Alias.countDocuments(), 0);
});

test("ALIAS: entries from an older prompt version are ignored and replaced", async () => {
  await h.Alias.create({ phrase: "pizza", filters: { ...base, mainDish: "wrong" }, promptVersion: "search-v0" });
  const spy = stub({ mainDish: "pizza" });
  const res = await search({ query: "pizza" });
  assert.equal(res.body.source, "gemini");
  assert.equal(spy.mock.callCount(), 1);
  assert.equal((await h.Alias.findOne({ phrase: "pizza" })).promptVersion, gemini.PROMPT_VERSION);
});

test("ALIAS: tampered cache content is re-sanitised before use", async () => {
  await h.Alias.create({ phrase: "pizza", promptVersion: gemini.PROMPT_VERSION, filters: { isFoodRelated: true, mainDish: "pizza", extras: [{ $ne: 1 }], minPrice: "abc", $where: "1" } });
  const res = await search({ query: "pizza" });
  assert.equal(res.body.source, "alias");
  assert.equal(res.body.filters.$where, undefined);
  assert.deepEqual(res.body.filters.extras, []);
});

test("normalizePhrase: case, punctuation, spacing", () => {
  assert.equal(normalizePhrase("  Anday WAALA   burger!! Under Rs. 500 "), "anday waala burger under rs 500");
});

// ---------------------------------------------------------------- DishTags (dynamic tagging)
const fakeGemini = (obj) => gemini.setClientForTests({ models: { generateContent: async () => ({ text: JSON.stringify(obj) }) } });

test("TAGS: tagDish stores open-ended, sanitised tags in DishTags (Dish untouched)", async () => {
  fakeGemini({ tags: ["Slime", "jelly", "dessert", "x", "bad;tag!"], ingredients: ["gelatin"], synonyms: ["edible goo"], junk: 1 });
  const dish = await h.Dish.create({ restaurant: restaurantId, name: "Edible Slime Dessert", price: 300, cuisine: "dessert", category: "Dessert" });
  const r = await tagDish(dish._id);
  assert.equal(r.skipped, false);
  const doc = await h.DishTags.findOne({ dish: dish._id });
  assert.deepEqual(doc.tags, ["slime", "jelly", "dessert", "badtag"]);
  assert.deepEqual(doc.synonyms, ["edible goo"]);
  assert.equal(doc.junk, undefined);
  assert.deepEqual((await h.Dish.findById(dish._id)).tags.toObject(), []);
});

test("TAGS: a dish with a brand-new vocabulary word becomes searchable through its generated tags", async () => {
  fakeGemini({ tags: ["slime", "jelly", "dessert"], ingredients: [], synonyms: [] });
  const dish = await h.Dish.create({ restaurant: restaurantId, name: "Mystery Cup", price: 300, cuisine: "dessert", category: "Dessert" });
  stub({ mainDish: "slime" });
  assert.equal((await search({ query: "edible slime" })).body.count, 0); // not tagged yet
  await h.Alias.deleteMany({});
  await tagDish(dish._id);
  const res = await search({ query: "edible slime" });
  assert.deepEqual(names(res), ["Mystery Cup"]);
  assert.ok(res.body.dishes[0].autoTags.includes("slime"));
});

test("TAGS: tagUntaggedDishes only tags dishes without current tags and reports failures", async () => {
  let calls = 0;
  gemini.setClientForTests({ models: { generateContent: async () => { calls += 1; return { text: JSON.stringify({ tags: ["a1"], ingredients: [], synonyms: [] }) }; } } });
  const total = await h.Dish.countDocuments();
  const first = await tagUntaggedDishes({ limit: 100 });
  assert.equal(first.tagged, total);
  const second = await tagUntaggedDishes({ limit: 100 });
  assert.equal(second.tagged, 0);
  assert.equal(calls, total);
  gemini.setClientForTests({ models: { generateContent: async () => ({ text: "not json" }) } });
  await h.DishTags.deleteMany({});
  const failed = await tagUntaggedDishes({ limit: 2 });
  assert.equal(failed.failed, 2);
});

test("TAGS: unknown dish id -> 404 error", async () => {
  await assert.rejects(() => tagDish("000000000000000000000000"), /not found/i);
});

// ---------------------------------------------------------------- Gemini failure paths (real service code)
test("6. Gemini API failure -> 502, no internals leaked", async () => {
  mock.method(gemini, "interpretCraving", async () => { throw new AppError("The AI service is currently unavailable. Please try again.", 502); });
  const res = await search({ query: "pizza" });
  assert.equal(res.status, 502);
  assert.equal(res.body.success, false);
});

test("6b. missing API key -> 503", async () => {
  const saved = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try { assert.equal((await search({ query: "pizza" })).status, 503); } finally { process.env.GEMINI_API_KEY = saved; }
});

test("6c. SDK throws -> 502, details not leaked", async () => {
  gemini.setClientForTests({ models: { generateContent: async () => { throw new Error("quota exceeded secret-detail"); } } });
  const res = await search({ query: "pizza" });
  assert.equal(res.status, 502);
  assert.doesNotMatch(JSON.stringify(res.body), /secret-detail/);
});

test("7a. malformed / non-object Gemini text -> 502", async () => {
  for (const text of ["I think you want pizza!", "", "[1,2,3]", "null"]) {
    gemini.setClientForTests({ models: { generateContent: async () => ({ text }) } });
    assert.equal((await search({ query: "pizza" })).status, 502, `text: ${text}`);
  }
});

test("7c. real service: valid Gemini JSON flows through to MongoDB results", async () => {
  fakeGemini({ isFoodRelated: true, mainDish: "pasta", extras: ["creamy"], maxPrice: 1000, junk: 1 });
  const res = await search({ query: "creamy pasta under 1000" });
  assert.equal(res.status, 200);
  assert.equal(res.body.dishes[0].name, "Creamy Pasta");
  assert.equal(res.body.filters.junk, undefined);
});

test("7. parse + sanitize reject malformed AI output", () => {
  const { parseModelJson } = gemini;
  assert.throws(() => parseModelJson("not json at all"));
  assert.throws(() => parseModelJson(""));
  assert.deepEqual(parseModelJson("```json\n{\"extras\":[\"a1\"]}\n```"), { extras: ["a1"] });
  for (const bad of ["string", [1, 2], null]) assert.throws(() => sanitizeFilters(bad));
});

test("7b. sanitizer drops hostile / out-of-vocabulary content", () => {
  const f = sanitizeFilters({
    isFoodRelated: true, mainDish: "Pasta; DROP", extras: ["pasta", { $where: "1" }, 5, "a", "x".repeat(100)],
    cuisine: "Italian", dietaryPreferences: ["vegetarian"], spiceLevel: ["spicy", "nuclear"],
    minPrice: "900", maxPrice: 100, minRating: 99, $evil: { $ne: null },
  });
  assert.equal(f.mainDish, "pasta drop");
  assert.deepEqual(f.extras, ["pasta"]);
  assert.equal(f.cuisine, "italian");
  assert.deepEqual(f.spiceLevel, ["spicy"]);
  assert.equal(f.minPrice, 100); assert.equal(f.maxPrice, 900); // swapped
  assert.equal(f.minRating, null);
  assert.equal(f.$evil, undefined);
});

test("WHOLE WORD: egg matches egg/eggs but not eggplant; plural typed matches singular dish", async () => {
  await h.Dish.create({ restaurant: restaurantId, name: "Eggplant Curry", description: "roasted eggplant", price: 300, cuisine: "desi", category: "Curry", tags: ["vegetarian"] });
  stub({ extras: ["egg"] });
  const res = await search({ query: "egg" });
  assert.ok(names(res).includes("Boiled Egg") && names(res).includes("Egg Paratha"));
  assert.ok(!names(res).includes("Eggplant Curry"));
  stub({ mainDish: "burgers" });
  assert.deepEqual(names(await search({ query: "burgers" })), ["Egg Anda Burger"]);
});

test("SINGULAR RULE: both prompts ask for singular forms and prompt versions were bumped", () => {
  assert.match(gemini.SEARCH_INSTRUCTION, /SINGULAR/);
  assert.match(gemini.TAG_INSTRUCTION, /SINGULAR/);
  assert.equal(gemini.PROMPT_VERSION, "search-v6");
  assert.equal(gemini.TAG_PROMPT_VERSION, "tags-v3");
});

test("SINGULAR RULE: aliases from the old prompt version are ignored and re-asked", async () => {
  await h.Alias.create({ phrase: "burgers", filters: { ...base, mainDish: "burgers" }, promptVersion: "search-v2" });
  const spy = stub({ mainDish: "burger" });
  const res = await search({ query: "burgers" });
  assert.equal(res.body.source, "gemini");
  assert.equal(spy.mock.callCount(), 1);
  assert.deepEqual(names(res), ["Egg Anda Burger"]);
});

test("SINGULAR RULE: dishes tagged by the old tag prompt get re-tagged", async () => {
  const dish = await h.Dish.create({ restaurant: restaurantId, name: "Burgers Platter", price: 600, cuisine: "fast", category: "Platter" });
  await h.DishTags.create({ dish: dish._id, tags: ["burgers"], promptVersion: "tags-v1" });
  fakeGemini({ tags: ["burger", "platter"], ingredients: [], synonyms: [] });
  const r = await tagUntaggedDishes({ limit: 100 });
  assert.ok(r.tagged >= 1);
  assert.deepEqual((await h.DishTags.findOne({ dish: dish._id })).tags, ["burger", "platter"]);
});

test("regex special characters in terms are escaped", () => {
  const q = JSON.stringify(buildMongoFilter({ ...base, mainDish: "pi.*zza" }, ["pi.*zza"]), (_k, v) => (v instanceof RegExp ? v.source : v));
  assert.match(q, /pi\\\\\.\\\\\*zza/);
});




// ---------------------------------------------------------------- price spellings
const { normalizePrices } = require("../validators/aiSearchValidator");

test("PRICES: every way of writing 500 rupees becomes the same text", () => {
  for (const w of ["Rs500", "Rs. 500", "rs 500", "Rs.500", "500 Rs.", "500rs", "500 rs", "500/-", "PKR 500", "pkr500", "500 rupees", "500 rupay", "\u20a8500"]) {
    assert.equal(normalizePrices(`burger under ${w}`), "burger under Rs. 500", w);
  }
});

test("PRICES: thousands separators and k are expanded; plain numbers and look-alike words untouched", () => {
  assert.equal(normalizePrices("pizza 1,000 rupees"), "pizza Rs. 1000");
  assert.equal(normalizePrices("pizza under Rs 2k"), "pizza under Rs. 2000");
  assert.equal(normalizePrices("pizza under 1.5k"), "pizza under 1500");
  assert.equal(normalizePrices("Rs. 300 se Rs. 600 tak"), "Rs. 300 se Rs. 600 tak");
  assert.equal(normalizePrices("under 500"), "under 500");
  assert.equal(normalizePrices("bars 500"), "bars 500");
  assert.equal(normalizePrices("500 rs pizza and 200 rs fries"), "Rs. 500 pizza and Rs. 200 fries");
});

test("PRICES: different spellings of one price share ONE saved search and Gemini sees the same text", async () => {
  const spy = mock.method(gemini, "interpretCraving", async () => ({ ...base, mainDish: "burger", maxPrice: 500 }));
  await search({ query: "burger under Rs500" });
  const second = await search({ query: "burger under 500 Rs." });
  const third = await search({ query: "Burger under Rs. 500" });
  assert.equal(spy.mock.callCount(), 1);
  assert.equal(spy.mock.calls[0].arguments[0], "burger under Rs. 500");
  assert.equal(second.body.source, "alias");
  assert.equal(third.body.source, "alias");
});

// ---------------------------------------------------------------- spelling variants
test("VARIANTS: bbq / barbeque / barbecue find each other (both directions)", async () => {
  await h.Dish.insertMany([
    { restaurant: restaurantId, name: "Beef BBQ Platter", description: "grilled", price: 900, cuisine: "desi", category: "BBQ", avgRating: 4.5 },
    { restaurant: restaurantId, name: "Smoky Ribs", description: "slow cooked barbecue ribs", price: 1200, cuisine: "american", category: "Grill", avgRating: 4.2 },
    { restaurant: restaurantId, name: "Seekh Kabab", description: "minced beef", price: 500, cuisine: "desi", category: "Grill", avgRating: 4.1 },
  ]);
  for (const typed of ["bbq", "barbeque", "barbecue"]) {
    stub({ mainDish: typed });
    const res = await search({ query: typed });
    assert.deepEqual(names(res).sort(), ["Beef BBQ Platter", "Smoky Ribs"], typed);
  }
  stub({ mainDish: "kebab" });
  assert.deepEqual(names(await search({ query: "kebab" })), ["Seekh Kabab"]);
});

test("VARIANTS: a multi-word phrase maps each word; unrelated words are not widened", async () => {
  assert.ok(requiredTerms({ ...base, mainDish: "barbeque chicken" }, "barbeque chicken").length);
  const q = JSON.stringify(buildMongoFilter({ ...base, mainDish: "barbeque chicken" }, ["barbeque chicken"]), (_k, v) => (v instanceof RegExp ? v.source : v));
  assert.match(q, /bbq\|barbeque\|barbecue/);
  assert.doesNotMatch(q, /kebab/);
});


// ---------------------------------------------------------------- vibe tags (feelings -> tag words)
test("VIBE: vibeTags are sanitised (lowercase, capped, junk dropped) and count as something searchable", () => {
  const f = sanitizeFilters({ isFoodRelated: true, vibeTags: ["Fried", "CHEESY!!", 5, "", "rich", "a", "x".repeat(60), "loaded", "filling", "crispy", "juicy", "sweet", "salty"] });
  assert.deepEqual(f.vibeTags.slice(0, 3), ["fried", "cheesy", "rich"]);
  assert.ok(f.vibeTags.length <= 8);
  assert.equal(hasSearchableFilters(sanitizeFilters({ isFoodRelated: true, vibeTags: ["fried"] })), true);
  assert.deepEqual(sanitizeFilters({ isFoodRelated: true }).vibeTags, []);
});

test("VIBE: a feeling with no dish name matches dishes by their generated tags and ranks the best overlap first", async () => {
  const dishes = await h.Dish.find({ name: { $in: ["Spicy Cheese Pizza", "Creamy Pasta", "Naan"] } });
  const byName = Object.fromEntries(dishes.map((d) => [d.name, d._id]));
  await h.DishTags.create({ dish: byName["Spicy Cheese Pizza"], tags: ["fried", "cheesy", "rich", "comfort food"], promptVersion: gemini.TAG_PROMPT_VERSION });
  await h.DishTags.create({ dish: byName["Creamy Pasta"], tags: ["rich"], promptVersion: gemini.TAG_PROMPT_VERSION });
  stub({ vibeTags: ["fried", "cheesy", "rich", "comfort food"] });
  const res = await search({ query: "something really greasy but satisfying" });
  assert.equal(res.status, 200);
  assert.equal(res.body.foodRelated, true);
  assert.equal(names(res)[0], "Spicy Cheese Pizza");
  assert.ok(names(res).includes("Creamy Pasta"));
  assert.ok(!names(res).includes("Naan"), "a dish with none of the vibe tags must not appear");
});

test("VIBE: with a named dish the vibe tags only rank, they never exclude", async () => {
  stub({ mainDish: "paratha", vibeTags: ["crispy", "savory"] });
  const res = await search({ query: "crispy paratha" });
  assert.deepEqual(names(res).sort(), ["Egg Paratha", "Paratha Omelette"]);
});

test("VIBE: the search instruction explains vibeTags to the model", () => {
  assert.match(gemini.SEARCH_INSTRUCTION, /vibeTags/);
  assert.match(gemini.TAG_INSTRUCTION, /richness|greasy/);
});

test("TAGS: the tag prompt gets the restaurant name and sanitizeDishTags allows up to 16 tags", async () => {
  const sent = [];
  gemini.setClientForTests({ models: { generateContent: async (req) => { sent.push(req.contents); return { text: JSON.stringify({ tags: Array.from({ length: 20 }, (_, i) => "tag" + i), ingredients: [], synonyms: [] }) }; } } });
  const dish = await h.Dish.findOne({ name: "Naan" });
  const r = await tagDish(dish._id);
  assert.match(sent[0], /Test Kitchen/);
  assert.equal(r.tags.length, 16);
});


// ---------------------------------------------------------------- quality words + what reviewers say
const makeReviewers = async (n) => Promise.all(Array.from({ length: n }, (_, i) => h.User.create({ name: "Rev " + i, email: "rev" + i + "@example.com", password: "x", role: "user" })));
const review = (dish, user, rating, comment, extra = {}) => h.Review.create({ dish: dish._id, user: user._id, rating, comment, ...extra });

test("QUALITY: authentic / best / traditional are sorted into qualityTags and never stay in extras or vibeTags", () => {
  const f = sanitizeFilters({ isFoodRelated: true, mainDish: "pho", extras: ["Authentic", "beef"], vibeTags: ["traditional", "rich"], qualityTags: ["best"] });
  assert.deepEqual(f.extras, ["beef"]);
  assert.deepEqual(f.vibeTags, ["rich"]);
  assert.deepEqual(f.qualityTags.sort(), ["authentic", "best", "traditional"]);
  assert.equal(hasSearchableFilters(sanitizeFilters({ isFoodRelated: true, qualityTags: ["authentic"] })), true);
  assert.match(gemini.SEARCH_INSTRUCTION, /qualityTags/);
});

test("QUALITY: 'authentic' next to a dish only ranks: the dish is still found even if nothing says authentic", async () => {
  stub({ mainDish: "paratha", qualityTags: ["authentic"] });
  const res = await search({ query: "authentic paratha" });
  assert.deepEqual(names(res).sort(), ["Egg Paratha", "Paratha Omelette"]);
});

test("REVIEWS: with no dish named, a quality word brings the dishes that several different reviewers describe with it", async () => {
  const [a, b, c] = await makeReviewers(3);
  const paratha = await h.Dish.findOne({ name: "Egg Paratha" });
  const naan = await h.Dish.findOne({ name: "Naan" });
  await review(paratha, a, 5, "Truly authentic taste, just like home");
  await review(paratha, b, 4, "Feels authentic and fresh");
  await review(naan, c, 5, "authentic but only one person said so");
  stub({ qualityTags: ["authentic"] });
  const res = await search({ query: "something authentic" });
  assert.deepEqual(names(res), ["Egg Paratha"], "only the dish with 2+ different reviewers qualifies, never the whole menu");
  assert.deepEqual(res.body.dishes[0].reviewMentions, ["authentic"]);
});

test("REVIEWS: one person cannot make a dish match by repeating themselves; reported reviews are ignored", async () => {
  const [a, b] = await makeReviewers(2);
  const paratha = await h.Dish.findOne({ name: "Egg Paratha" });
  await review(paratha, a, 5, "authentic");
  await review(paratha, b, 5, "authentic", { isReported: true });
  stub({ qualityTags: ["authentic"] });
  const res = await search({ query: "authentic" });
  assert.equal(res.body.count, 0);
  assert.equal(res.body.message, "No dishes found for that search.");
});

test("REVIEWS: feeling words are found in reviews even when the dish has no tags (needs 2+ reviewers)", async () => {
  const [a, b] = await makeReviewers(2);
  const naan = await h.Dish.findOne({ name: "Naan" });
  await review(naan, a, 4, "So greasy but I loved it");
  await review(naan, b, 5, "greasy, buttery, filling");
  stub({ vibeTags: ["greasy"] });
  const res = await search({ query: "something greasy" });
  assert.deepEqual(names(res), ["Naan"]);
});

test("REVIEWS: when a dish is named, reviews rank but never add other dishes (a review about a burger cannot pull in a pizza)", async () => {
  const [a, b] = await makeReviewers(2);
  const pizza = await h.Dish.findOne({ name: "Spicy Cheese Pizza" });
  await review(pizza, a, 5, "better than any burger I have had");
  await review(pizza, b, 5, "this burger-style crust is great, burger lovers will agree");
  stub({ mainDish: "burger" });
  assert.deepEqual(names(await search({ query: "burger" })), ["Egg Anda Burger"]);
});

test("REVIEWS: higher-rated mentions rank a dish above one with low-rated mentions of the same word", async () => {
  const [a, b, c, d] = await makeReviewers(4);
  const egg = await h.Dish.findOne({ name: "Egg Paratha" });
  const omelette = await h.Dish.findOne({ name: "Paratha Omelette" });
  await review(egg, a, 5, "crispy and authentic"); await review(egg, b, 5, "authentic crispy");
  await review(omelette, c, 1, "supposedly authentic"); await review(omelette, d, 1, "not authentic at all, authentic claims");
  stub({ mainDish: "paratha", qualityTags: ["authentic"] });
  assert.equal(names(await search({ query: "authentic paratha" }))[0], "Egg Paratha");
});

test("QUALITY: 'best' with no dish returns only dishes rated clearly above the site average", async () => {
  await h.Dish.updateOne({ name: "Egg Paratha" }, { avgRating: 4.8, reviewCount: 20 });
  await h.Dish.updateOne({ name: "Boiled Egg" }, { avgRating: 2, reviewCount: 20 });
  stub({ qualityTags: ["best"] });
  const res = await search({ query: "the best food" });
  assert.ok(names(res).includes("Egg Paratha"));
  assert.ok(!names(res).includes("Boiled Egg"));
});
