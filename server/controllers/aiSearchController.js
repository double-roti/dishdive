const { interpret } = require("../services/searchInterpreter");
const { searchDishes } = require("../services/dishSearchService");
const { validateSearchInput, hasSearchableFilters } = require("../validators/aiSearchValidator");
const AppError = require("../utils/AppError");

const NOT_FOOD_MESSAGE = "That doesn't look like a food search.";

// POST /api/ai-search  { query }
// 1) validate input  2) interpret (saved Alias or Gemini)  3) FOOD GATE  4) controlled MongoDB query  5) real dishes
const aiSearch = async (req, res, next) => {
  try {
    const { query, error } = validateSearchInput(req.body);
    if (error) throw new AppError(error, 400);

    const { filters, source } = await interpret(query);
    const log = (note) => process.env.NODE_ENV !== "test" && console.log(`[search] "${query}" -> ${source}: ${note}`);

    // Food gate: not food, or nothing concrete to search for -> never dump the menu.
    if (!filters.isFoodRelated || !hasSearchableFilters(filters)) {
      log("not a food search");
      return res.json({ success: true, query, source, foodRelated: false, filters, count: 0, dishes: [], message: NOT_FOOD_MESSAGE });
    }

    const dishes = await searchDishes(filters, { query });
    log(`${dishes.length} dish${dishes.length === 1 ? "" : "es"} (${JSON.stringify({ main: filters.mainDish, extras: filters.extras, vibe: filters.vibeTags, quality: filters.qualityTags, maxPrice: filters.maxPrice })})`);
    res.json({
      success: true,
      query,
      source, // "alias" = answered from a saved earlier search, "gemini" = interpreted just now
      foodRelated: true,
      filters,
      count: dishes.length,
      message: dishes.length ? undefined : "No dishes found for that search.",
      dishes,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { aiSearch };
