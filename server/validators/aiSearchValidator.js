// Allowed values mirror the team's Dish schema (server/models/Dish.js).
const SPICE_LEVELS = ["mild", "medium", "spicy", "extra-spicy"];

const MAX_QUERY_LENGTH = 300;

// Validates the user's raw craving text.
const validateSearchInput = (body = {}) => {
  const q = body.query;
  if (typeof q !== "string") return { error: "query is required and must be a string" };
  const query = q.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (!query) return { error: "query must not be empty" };
  if (query.length > MAX_QUERY_LENGTH) return { error: `query must be at most ${MAX_QUERY_LENGTH} characters` };
  return { query };
};

const cleanStrings = (v, max = 8) =>
  Array.isArray(v)
    ? [...new Set(
        v.filter((s) => typeof s === "string")
          .map((s) => s.toLowerCase().replace(/[^a-z0-9 \-]/g, "").replace(/\s+/g, " ").trim())
          .filter((s) => s.length >= 2 && s.length <= 40)
      )].slice(0, max)
    : [];

// Words about QUALITY that no menu or database can verify. They must never be required to match: they only rank
// (reviewers who say "authentic", then the weighted rating). "Rating words" additionally favour well-rated dishes.
const QUALITY_WORDS = new Set(["authentic", "traditional", "original", "genuine", "legit", "real", "proper", "best", "famous", "popular", "finest", "top", "greatest"]);
const RATING_WORDS = new Set(["best", "top", "famous", "popular", "finest", "greatest"]);
const isQuality = (w) => QUALITY_WORDS.has(w);

const cleanPhrase = (v) => (typeof v === "string" ? cleanStrings([v], 1)[0] || null : null);

const cleanNumber = (v, min, max) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

// Turns UNTRUSTED AI output into a safe, fixed-shape filter object.
// Anything unknown is dropped; throws if the input is not a JSON object at all.
//   mainDish : the dish/food type asked for (REQUIRED to match in search)
//   extras   : other food words (ingredient, taste, style) - used to rank, not to exclude
//   vibeTags : the craving translated into tag-like words ("greasy but satisfying" -> fried, cheesy, rich, filling).
//              Used to rank dishes by overlap with their tags; they only become required when nothing else was asked for.
const sanitizeFilters = (raw) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("AI response is not a JSON object");

  let minPrice = cleanNumber(raw.minPrice, 0, 1_000_000);
  let maxPrice = cleanNumber(raw.maxPrice, 0, 1_000_000);
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];

  // Quality words may arrive in qualityTags, extras or vibeTags: always sort them into qualityTags.
  const allExtras = cleanStrings(raw.extras);
  const allVibes = cleanStrings(raw.vibeTags, 8);
  const qualityTags = [...new Set([...cleanStrings(raw.qualityTags, 4), ...allExtras.filter(isQuality), ...allVibes.filter(isQuality)])].slice(0, 4);

  return {
    isFoodRelated: raw.isFoodRelated === true, // anything but a real `true` counts as "not food"
    mainDish: cleanPhrase(raw.mainDish),
    extras: allExtras.filter((w) => !isQuality(w)),
    vibeTags: allVibes.filter((w) => !isQuality(w)),
    qualityTags,
    cuisine: cleanPhrase(raw.cuisine),
    // The Dish schema has no dietary field, so these are matched as text (tags/description).
    dietaryPreferences: cleanStrings(raw.dietaryPreferences, 4),
    spiceLevel: cleanStrings(raw.spiceLevel).filter((s) => SPICE_LEVELS.includes(s)),
    minPrice,
    maxPrice,
    minRating: cleanNumber(raw.minRating, 0, 5),
  };
};

// Food gate helper: true if there is at least something concrete to search for.
// Prevents "no filters" from returning the whole menu.
const hasSearchableFilters = (f) =>
  !!(f.mainDish || f.extras.length || (f.vibeTags || []).length || (f.qualityTags || []).length || f.cuisine || f.dietaryPreferences.length || f.spiceLevel.length ||
     f.minPrice !== null || f.maxPrice !== null || f.minRating !== null);

// Normal form of a craving, used as the Alias cache key.
const normalizePhrase = (q) =>
  String(q).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

// People write prices many ways: "Rs500", "Rs. 500", "rs 500", "500 rs", "500Rs.", "500/-", "PKR 500",
// "500 rupees", "1,000", "1.5k". Rewrite them ALL to one canonical form ("Rs. 500") BEFORE the saved-search
// lookup and before Gemini, so every spelling is cached together and interpreted the same way.
// Plain numbers with no currency ("under 500") are left alone.
const CUR = "(?:rs\\.?|pkr|rupees?|rupay[ae]?|\u20a8)";
const NUM = "(\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)(k\\b)?";
const BEFORE = new RegExp(`(?<![\\p{L}\\p{N}])${CUR}\\s*[-:]?\\s*${NUM}(?:\\s*/-)?`, "giu"); // Rs500, Rs. 500, rs-500, PKR 500
const AFTER = new RegExp(`${NUM}\\s*(?:/-|${CUR}(?![\\p{L}\\p{N}]))`, "giu");                     // 500 rs, 500Rs., 500/-, 500 rupees
const money = (n, k) => {
  const v = Number(n.replace(/,/g, "")) * (k ? 1000 : 1);
  return `Rs. ${Number.isInteger(v) ? v : v.toFixed(2).replace(/\.?0+$/, "")}`;
};
const BARE_K = /(?<![\p{L}\p{N}.])(\d+(?:\.\d+)?)k\b/giu; // "1.5k" with no currency -> 1500
const normalizePrices = (q) =>
  String(q)
    .replace(BEFORE, (_m, n, k) => money(n, k))
    .replace(AFTER, (_m, n, k) => money(n, k))
    .replace(BARE_K, (_m, n) => String(Math.round(Number(n) * 1000)));

// Sanitises the tags Gemini writes for a dish (open-ended, but still cleaned and capped).
const sanitizeDishTags = (raw) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("AI response is not a JSON object");
  const tags = cleanStrings(raw.tags, 16);
  if (!tags.length) throw new Error("AI returned no tags");
  return { tags, ingredients: cleanStrings(raw.ingredients, 10), synonyms: cleanStrings(raw.synonyms, 8) };
};

module.exports = {
  QUALITY_WORDS, RATING_WORDS, validateSearchInput, sanitizeFilters, hasSearchableFilters, normalizePhrase, normalizePrices, sanitizeDishTags,
  cleanStrings, MAX_QUERY_LENGTH, SPICE_LEVELS,
};
