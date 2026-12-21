const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  dish: { type: mongoose.Schema.Types.ObjectId, ref: 'Dish', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  photos: [{ type: String }],
  isReported: { type: Boolean, default: false },
  reportReason: { type: String, default: '' }
}, { timestamps: true });

// One review per person per dish, enforced by the database itself (parallel requests cannot sneak a second one in).
reviewSchema.index({ user: 1, dish: 1 }, { unique: true });

const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema);

// If old duplicate reviews already exist, MongoDB refuses to build the unique index. Say so instead of failing silently.
Review.on('index', (err) => {
  if (err) console.error('[reviews] could not build the one-review-per-user index (duplicate reviews exist?):', err.message);
});

module.exports = Review;