// Generates Gemini tags for every dish that has none yet (adds to the DishTags collection only).
// Safe to re-run: dishes that already have current tags are skipped. Never changes Dish documents.
// Usage (from server/):  node scripts/tagDishes.js        (needs GEMINI_API_KEY and MONGO_URI)
require("dotenv").config();
const mongoose = require("mongoose");
const { tagUntaggedDishes } = require("../services/tagService");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const r = await tagUntaggedDishes({ limit: Number(process.env.TAG_LIMIT) || 50 });
  console.log(`Tagged ${r.tagged} dish(es), ${r.failed} failed.`);
  r.failures.forEach((f) => console.log(" -", f));
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
