const Dish = require("../models/Dish");
const DishTags = require("../models/DishTags");
require("../models/Restaurant"); // registers the model so populate("restaurant") works when this runs on its own (scripts)
const AppError = require("../utils/AppError");
const gemini = require("./geminiService");

// Generates (or refreshes) the open-ended tags for ONE dish and stores them in DishTags.
// Teammates can optionally call this after saving a dish:  await tagDish(dish._id)
const tagDish = async (dishId, { force = false } = {}) => {
  const dish = await Dish.findById(dishId).populate("restaurant", "name description").lean();
  if (!dish) throw new AppError("Dish not found", 404);

  if (!force && (await DishTags.exists({ dish: dish._id, promptVersion: gemini.TAG_PROMPT_VERSION })))
    return { skipped: true };

  const result = await gemini.describeDish(dish);
  await DishTags.findOneAndUpdate(
    { dish: dish._id },
    { $set: { ...result, promptVersion: gemini.TAG_PROMPT_VERSION, generatedAt: new Date() } },
    { upsert: true }
  );
  return { skipped: false, ...result };
};

// Tags every dish that has no (current) tags yet. One Gemini call per dish, run one after another.
const tagUntaggedDishes = async ({ limit = 50 } = {}) => {
  const current = await DishTags.find({ promptVersion: gemini.TAG_PROMPT_VERSION }).select("dish").lean();
  const dishes = await Dish.find({ _id: { $nin: current.map((t) => t.dish) } }).select("_id name").limit(limit).lean();

  const summary = { tagged: 0, failed: 0, failures: [] };
  for (const d of dishes) {
    try {
      await tagDish(d._id);
      summary.tagged += 1;
    } catch (err) {
      summary.failed += 1;
      summary.failures.push(`${d.name}: ${err.message}`);
    }
  }
  return summary;
};

module.exports = { tagDish, tagUntaggedDishes };

// ---- Automatic tagging -----------------------------------------------------------------------------
// New dishes (added by owners or imported) get their tags without anyone running a script:
// shortly after the server starts, and then every few minutes, dishes with no current tags are tagged in small batches.
// Only runs when a Gemini key exists. Turn it off with AUTO_TAG=false. Never changes Dish documents.
let autoTimer = null;
let running = false;
let backoff = 0;

const autoTagOnce = async (batch) => {
  if (running) return;
  if (backoff > 0) { backoff -= 1; return; }
  running = true;
  try {
    const r = await tagUntaggedDishes({ limit: batch });
    if (r.tagged || r.failed) console.log(`[tags] tagged ${r.tagged} dish(es)${r.failed ? `, ${r.failed} failed (will retry later)` : ""}`);
    if (r.failed && !r.tagged) backoff = 4; // e.g. quota used up: pause a few rounds instead of hammering Gemini
  } catch (err) {
    console.error("[tags] automatic tagging stopped this round:", err.message);
  } finally {
    running = false;
  }
};

const startAutoTagging = ({ batch = 10, everyMs = 3 * 60 * 1000 } = {}) => {
  if (autoTimer || process.env.AUTO_TAG === "false" || !process.env.GEMINI_API_KEY || process.env.NODE_ENV === "test") return false;
  setTimeout(() => autoTagOnce(batch), 15 * 1000).unref(); // first pass shortly after start
  autoTimer = setInterval(() => autoTagOnce(batch), everyMs);
  autoTimer.unref();
  return true;
};

module.exports.startAutoTagging = startAutoTagging;
module.exports.autoTagOnce = autoTagOnce;
