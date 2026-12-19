const mongoose = require("mongoose");

// NEW collection (does not touch the team's Dish schema).
// Open-ended tags that Gemini writes for each dish from the dish's OWN name/description.
// There is no fixed tag list: the vocabulary grows as dishes are added.
const dishTagsSchema = new mongoose.Schema(
  {
    dish: { type: mongoose.Schema.Types.ObjectId, ref: "Dish", required: true, unique: true },
    tags: { type: [String], default: [] }, // e.g. "paratha", "omelette", "breakfast", "savory"
    ingredients: { type: [String], default: [] }, // e.g. "egg", "flour" (used for ranking only)
    synonyms: { type: [String], default: [] }, // other names/spellings of THIS dish, e.g. "anda paratha"
    promptVersion: { type: String, default: "" }, // lets us re-tag when the tagging prompt changes
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

dishTagsSchema.index({ tags: 1 });
dishTagsSchema.index({ synonyms: 1 });

module.exports = mongoose.models.DishTags || mongoose.model("DishTags", dishTagsSchema);
