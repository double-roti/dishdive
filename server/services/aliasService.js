const Alias = require("../models/Alias");

// Returns the saved interpretation for a phrase (and counts the use), or null.
// Entries made with an older prompt version are ignored.
const findAlias = (phrase, promptVersion) =>
  Alias.findOneAndUpdate(
    { phrase, promptVersion },
    { $inc: { uses: 1 }, $set: { lastUsedAt: new Date() } },
    { returnDocument: "after" }
  ).lean();

// Saves (or refreshes) the interpretation. Only already-sanitised filters should be passed in.
const saveAlias = (phrase, filters, promptVersion) =>
  Alias.findOneAndUpdate(
    { phrase },
    { $set: { filters, promptVersion, lastUsedAt: new Date() }, $setOnInsert: { uses: 1 } },
    { upsert: true }
  );

module.exports = { findAlias, saveAlias };
