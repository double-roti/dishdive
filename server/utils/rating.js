const Dish = require("../models/Dish");

// A dish with one 5-star review must not outrank a dish with 100 reviews averaging 4.6.
// Weighted ("Bayesian") rating: pull a dish's average toward the site-wide average until it has enough reviews.
//   score = (v * R + m * C) / (v + m)
//   R = the dish's average, v = its review count, C = site-wide average, m = how many reviews it takes to be "trusted".
const CONFIDENCE = 10;
const FALLBACK_SITE_AVERAGE = 3.5; // used only while no dish has any review yet

const weightedRating = (avgRating, reviewCount, siteAvg = FALLBACK_SITE_AVERAGE) => {
  const v = Number(reviewCount) || 0;
  const r = Number(avgRating) || 0;
  return (v * r + CONFIDENCE * siteAvg) / (v + CONFIDENCE);
};

// Site-wide average = the average over ALL reviews (each dish counted by its number of reviews).
const siteAverageOf = (dishes) => {
  let sum = 0;
  let n = 0;
  for (const d of dishes) {
    const v = Number(d.reviewCount) || 0;
    sum += (Number(d.avgRating) || 0) * v;
    n += v;
  }
  return n ? sum / n : FALLBACK_SITE_AVERAGE;
};

let cached = null;
const getSiteAverage = async () => {
  if (process.env.NODE_ENV !== "test" && cached && Date.now() - cached.at < 5 * 60 * 1000) return cached.value;
  const [row] = await Dish.aggregate([
    { $match: { reviewCount: { $gt: 0 } } },
    { $group: { _id: null, weighted: { $sum: { $multiply: ["$avgRating", "$reviewCount"] } }, n: { $sum: "$reviewCount" } } },
  ]);
  const value = row && row.n ? row.weighted / row.n : FALLBACK_SITE_AVERAGE;
  cached = { value, at: Date.now() };
  return value;
};

module.exports = { weightedRating, siteAverageOf, getSiteAverage, CONFIDENCE };
