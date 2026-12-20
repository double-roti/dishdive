const Dish = require("../models/Dish");
const DishTags = require("../models/DishTags");
const AppError = require("../utils/AppError");
const gemini = require("./geminiService");

// Generates (or refreshes) the open-ended tags for ONE dish and stores them in DishTags.
// Teammates can optionally call this after saving a dish:  await tagDish(dish._id)
const tagDish = async (dishId, { force = false } = {}) => {
  const dish = await Dish.findById(dishId).lean();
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
