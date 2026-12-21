const Dish = require("../models/Dish");
const DishTags = require("../models/DishTags");
require("../models/Restaurant"); // registers the model so populate("restaurant") works on its own
const { normalizePhrase } = require("../validators/aiSearchValidator");
const { weightedRating, getSiteAverage } = require("../utils/rating");

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Whole-word match with an optional plural ending: "egg" matches "egg", "eggs", "Egg Paratha"
// but NOT "eggplant" or "beggar".
// A typed plural ("burgers") is reduced to its base first, so it matches "Burger" too.
// SPELLING variants of the SAME word (not meanings): a search for any one finds dishes written with any other.
// Everything beyond plain spelling (synonyms, new vocabulary) is handled by Gemini + the generated DishTags.
const VARIANT_GROUPS = [
  ["bbq", "barbeque", "barbecue", "barbq", "bar-b-q"],
  ["kebab", "kabab", "kebap", "kabob", "kebob"],
  ["karahi", "karai", "kadai", "kadhai", "karhai"],
  ["biryani", "biriyani", "briyani", "biryiani"],
  ["paratha", "parantha", "parata", "parathas"],
  ["tikka", "tika"],
  ["omelette", "omelet"],
  ["doughnut", "donut"],
  ["yogurt", "yoghurt"],
  ["chili", "chilli"],
  ["mayo", "mayonnaise"],
  ["noodle", "noodles"],
  ["haleem", "daleem"],
  ["nihari", "nehari"],
  ["falooda", "faluda"],
  ["gulab jamun", "gulabjamun"],
];
const VARIANTS = new Map();
for (const g of VARIANT_GROUPS) for (const w of g) VARIANTS.set(w, g);

const wordPattern = (w) => {
  const group = VARIANTS.get(w);
  return group ? "(?:" + group.map(escapeRegex).join("|") + ")" : escapeRegex(w);
};

const rx = (t) => {
  const base = t.length > 3 && /[^s]s$/.test(t) ? t.slice(0, -1) : t;
  const whole = VARIANTS.get(base) ? wordPattern(base) : base.split(" ").map(wordPattern).join(" ");
  return new RegExp("\\b" + whole + "(?:e?s)?\\b", "i");
};
const has = (text, term) => rx(term).test(text);

// Fields of the team's Dish schema that terms are matched against.
const TEXT_FIELDS = ["name", "description", "cuisine", "category", "tags"];

// The terms a dish MUST match (any one of them). Everything else only affects ranking.
//  - mainDish present: it (plus any of its words the user literally typed) is required.
//    Typing the original words guards against the AI renaming a dish ("naan" -> "naan bread").
//  - otherwise the first non-empty of: extras, dietary preferences, cuisine.
const requiredTerms = (f, query = "") => {
  if (f.mainDish) {
    const typed = new Set(normalizePhrase(query).split(" "));
    const parts = f.mainDish.split(" ");
    // Only widen when the AI CHANGED the name (some of its words were never typed, e.g. "naan" -> "naan bread").
    // If the user typed every word ("boiled egg", "unicorn burger"), keep the phrase exactly.
    const changed = parts.some((w) => !typed.has(w));
    const words = changed ? parts.filter((w) => w.length >= 3 && typed.has(w)) : [];
    return [...new Set([f.mainDish, ...words])];
  }
  if (f.extras.length) return f.extras;
  if (f.dietaryPreferences.length) return f.dietaryPreferences;
  if (f.cuisine) return [f.cuisine];
  // Only a feeling was described ("something greasy but satisfying"): a dish must match at least one of the vibe tags.
  if ((f.vibeTags || []).length) return f.vibeTags;
  return [];
};

// Builds a Mongo filter from ALREADY-SANITIZED filters using fixed, controlled logic.
// No AI-provided text is ever used as an operator or field name.
const buildMongoFilter = (f, required = [], tagDishIds = []) => {
  const and = [{ isAvailable: true }];

  if (f.minPrice !== null || f.maxPrice !== null) {
    const price = {};
    if (f.minPrice !== null) price.$gte = f.minPrice;
    if (f.maxPrice !== null) price.$lte = f.maxPrice;
    and.push({ price });
  }
  if (f.minRating !== null) and.push({ avgRating: { $gte: f.minRating } });
  if (f.spiceLevel.length) and.push({ spiceLevel: { $in: f.spiceLevel } });

  if (required.length) {
    const or = [];
    for (const t of required) for (const field of TEXT_FIELDS) or.push({ [field]: rx(t) });
    if (tagDishIds.length) or.push({ _id: { $in: tagDishIds } }); // dishes whose Gemini-written tags match
    and.push({ $or: or });
  }
  return { $and: and };
};

// Ids of dishes whose generated tags/synonyms match any term.
const dishIdsByGeneratedTags = async (terms) => {
  if (!terms.length) return [];
  const regexes = terms.map(rx);
  const docs = await DishTags.find({ $or: [{ tags: { $in: regexes } }, { synonyms: { $in: regexes } }] }).select("dish").lean();
  return docs.map((d) => d.dish);
};

// Relevance score. Main-dish match counts most (name > elsewhere); extras/cuisine/dietary add on top.
const scoreDish = (dish, gen, f, required) => {
  const name = (dish.name || "").toLowerCase();
  const hay = [dish.description, dish.cuisine, dish.category, ...(dish.tags || []), ...gen.tags, ...gen.synonyms, ...gen.ingredients]
    .join(" ").toLowerCase();

  let score = 0;
  // Vibe tags (the craving translated into tag words) only RANK; each overlap adds a little, capped so it cannot dominate.
  const vibes = (f.vibeTags || []).filter((t) => !required.includes(t));
  score += Math.min(3, vibes.reduce((s, t) => s + (has(name, t) ? 0.75 : has(hay, t) ? 0.5 : 0), 0));
  if (f.mainDish) score += Math.max(0, ...required.map((t) => (has(name, t) ? 3 : has(hay, t) ? 1.5 : 0)));
  const soft = [...f.extras, ...f.dietaryPreferences, ...(f.cuisine ? [f.cuisine] : [])].filter((t) => !required.includes(t));
  for (const t of soft) score += has(name, t) ? 2 : has(hay, t) ? 1 : 0;
  if (!f.mainDish) score += required.reduce((s, t) => s + (has(name, t) ? 2 : has(hay, t) ? 1 : 0), 0);
  return score;
};

const searchDishes = async (filters, { query = "", limit = 20 } = {}) => {
  const required = requiredTerms(filters, query);
  const tagIds = await dishIdsByGeneratedTags(required);
  const siteAvg = await getSiteAverage();

  const candidates = await Dish.find(buildMongoFilter(filters, required, tagIds))
    .populate("restaurant", "name location address")
    .limit(200)
    .lean();

  const genDocs = await DishTags.find({ dish: { $in: candidates.map((d) => d._id) } }).lean();
  const genById = new Map(genDocs.map((g) => [String(g.dish), g]));

  return candidates
    .map((d) => {
      const g = genById.get(String(d._id)) || {};
      const gen = { tags: g.tags || [], synonyms: g.synonyms || [], ingredients: g.ingredients || [] };
      return { d: { ...d, autoTags: gen.tags }, s: scoreDish(d, gen, filters, required) };
    })
    // best match first; the weighted rating (not the raw average) only breaks ties
    .sort((a, b) => b.s - a.s || weightedRating(b.d.avgRating, b.d.reviewCount, siteAvg) - weightedRating(a.d.avgRating, a.d.reviewCount, siteAvg))
    .slice(0, limit)
    .map(({ d }) => d);
};

module.exports = { buildMongoFilter, searchDishes, requiredTerms, escapeRegex };


