const mongoose = require("mongoose");

// NEW collection: cache of what Gemini understood for a search phrase (NOT the dishes).
// A repeated craving is answered from here with no Gemini call; dishes always come fresh from MongoDB.
const aliasSchema = new mongoose.Schema(
  {
    phrase: { type: String, required: true, unique: true }, // normalised: lowercase, no punctuation
    filters: { type: mongoose.Schema.Types.Mixed, required: true }, // already-sanitised filters
    promptVersion: { type: String, required: true }, // entries from an older prompt are ignored
    uses: { type: Number, default: 1 },
    lastUsedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Aliases nobody has used for 90 days expire automatically.
aliasSchema.index({ lastUsedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

module.exports = mongoose.models.Alias || mongoose.model("Alias", aliasSchema);
