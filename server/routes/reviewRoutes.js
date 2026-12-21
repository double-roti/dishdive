const express = require('express');
const { protect, extractToken } = require('../middleware/authMiddleware');
const router = express.Router();
// Reading reviews is public; anything else (and any request that sends a token) is checked by protect.
router.use((req, res, next) => (req.method === 'GET' && !extractToken(req) ? next() : protect(req, res, next)));
const Review = require('../models/Review');
const Dish = require('../models/Dish');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const mongoose = require('mongoose');

// Same temporary user helper until Ayaan finishes Auth middleware
async function getActiveUserId(req) {
  return req.user ? req.user.id : null; // null for guests reading reviews
}

// Automatically recalculates avgRating & reviewCount on the Dish
async function recalculateDishRating(dishId) {
  const reviews = await Review.find({ dish: dishId }).select('rating');
  const reviewCount = reviews.length;
  const avgRating =
    reviewCount === 0
      ? 0
      : Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1));

  await Dish.findByIdAndUpdate(dishId, { avgRating, reviewCount });
  return { avgRating, reviewCount };
}

// 1. GET /api/reviews/dish/:dishId — dish summary + all reviews for that dish
router.get('/dish/:dishId', async (req, res) => {
  try {
    const currentUserId = await getActiveUserId(req);
    const dish = await Dish.findById(req.params.dishId).populate('restaurant', 'name location');

    if (!dish) {
      return res.status(404).json({ message: 'Dish not found.' });
    }

    const reviews = await Review.find({ dish: req.params.dishId })
      .populate('user', 'name username email')
      .sort({ createdAt: -1 });

    res.json({
      dish,
      reviews,
      currentUserId: currentUserId ? currentUserId.toString() : null
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. POST /api/reviews/dish/:dishId — create a review
router.post('/dish/:dishId', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);
    const dishId = req.params.dishId;
    const rating = Number(req.body.rating);
    const comment = req.body.comment ? req.body.comment.trim() : '';

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }

    if (!mongoose.isValidObjectId(dishId)) {
      return res.status(404).json({ message: 'Dish not found.' });
    }
    const dish = await Dish.findById(dishId).select('restaurant');
    if (!dish) {
      return res.status(404).json({ message: 'Dish not found.' });
    }

    // Owners cannot rate their own restaurant's dishes.
    const restaurant = await Restaurant.findById(dish.restaurant).select('owner');
    if (restaurant && restaurant.owner && restaurant.owner.toString() === String(userId)) {
      return res.status(403).json({ message: 'You cannot review a dish from your own restaurant.' });
    }

    const existing = await Review.findOne({ dish: dishId, user: userId });
    const alreadyReviewed = { message: 'You already reviewed this dish. Edit your existing review instead.' };
    if (existing) {
      return res.status(400).json(alreadyReviewed);
    }

    let review;
    try {
      review = await Review.create({
        user: userId,
        dish: dishId,
        rating,
        comment,
        photos: []
      });
    } catch (err) {
      // Two requests at the same moment: the unique index lets only one through.
      if (err && err.code === 11000) return res.status(400).json(alreadyReviewed);
      throw err;
    }

    await review.populate('user', 'name username email');
    const stats = await recalculateDishRating(dishId);

    res.status(201).json({ review, stats });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. PUT /api/reviews/:id — edit your own review
router.put('/:id', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }
    if (review.user.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'You can only edit your own review.' });
    }

    const rating = Number(req.body.rating);
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }

    review.rating = rating;
    review.comment = req.body.comment ? req.body.comment.trim() : '';
    await review.save();
    await review.populate('user', 'name username email');

    const stats = await recalculateDishRating(review.dish);
    res.json({ review, stats });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 4. DELETE /api/reviews/:id — delete your own review
router.delete('/:id', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }
    if (review.user.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'You can only delete your own review.' });
    }

    const dishId = review.dish;
    await review.deleteOne();
    const stats = await recalculateDishRating(dishId);

    res.json({ message: 'Review deleted.', stats });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 5. POST /api/reviews/:id/report — flag a review for Malaika's Admin panel
router.post('/:id/report', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);
    const reason = req.body.reason ? req.body.reason.trim() : 'Inappropriate content';

    const existing = await Review.findById(req.params.id).select('user');
    if (!existing) {
      return res.status(404).json({ message: 'Review not found.' });
    }
    // You cannot report your own review (edit or delete it instead).
    if (existing.user.toString() === String(userId)) {
      return res.status(403).json({ message: 'You cannot report your own review.' });
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isReported: true, reportReason: reason },
      { returnDocument: 'after' }
    ).populate('user', 'name username email');

    res.json(review);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;