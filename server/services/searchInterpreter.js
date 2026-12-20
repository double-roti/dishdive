const gemini = require("./geminiService"); // used via the module object so tests can stub it
const aliasService = require("./aliasService");
const { sanitizeFilters, normalizePhrase, normalizePrices } = require("../validators/aiSearchValidator");

// craving -> { filters, source }.
// 1) a saved Alias answers repeat cravings with NO Gemini call
// 2) otherwise Gemini interprets it and we save the result for next time
// Alias problems never break a search: they are logged and we fall back to Gemini.
const interpret = async (rawQuery) => {
  const query = normalizePrices(rawQuery); // "Rs500" / "500 rs" / "Rs. 500" all become "Rs. 500"
  const phrase = normalizePhrase(query);

  if (phrase) {
    try {
      const hit = await aliasService.findAlias(phrase, gemini.PROMPT_VERSION);
      if (hit) return { filters: sanitizeFilters(hit.filters), source: "alias" }; // re-validated: DB content is not blindly trusted
    } catch (err) {
      console.error("Alias lookup failed:", err.message);
    }
  }

  const filters = await gemini.interpretCraving(query); // throws AppError on failure -> nothing is cached

  if (phrase) {
    try {
      await aliasService.saveAlias(phrase, filters, gemini.PROMPT_VERSION);
    } catch (err) {
      console.error("Alias save failed:", err.message);
    }
  }
  return { filters, source: "gemini" };
};

module.exports = { interpret };
