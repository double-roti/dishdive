const express = require('express');
const mongoose = require('mongoose');
const Dish = require('../models/Dish');
const Restaurant = require('../models/Restaurant');
const { weightedRating, getSiteAverage } = require('../utils/rating');

const router = express.Router();

// Keep dish searches safe when users type characters like *, +, or [.
function escapeRegex(value) {
  return String(value || '').trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Convert a MongoDB dish into simple data that the React pages can display.
function formatDish(dish) {
  const restaurant = dish.restaurant || {};
  return {
    _id: String(dish._id),
    name: dish.name,
    description: dish.description || '',
    price: dish.price,
    cuisine: dish.cuisine,
    category: dish.category,
    tags: dish.tags || [],
    spiceLevel: dish.spiceLevel,
    photos: dish.photos || [],
    avgRating: dish.avgRating || 0,
    reviewCount: dish.reviewCount || 0,
    isAvailable: dish.isAvailable,
    restaurantName: restaurant.name || 'Unknown restaurant',
    restaurantLocation: restaurant.location || '',
    restaurantAddress: restaurant.address || ''
  };
}

// GET /api/dishes?search=pasta&category=Main Course&maxPrice=1200
router.get('/', async (req, res) => {
  try {
    const { search, category, cuisine, location, taste, spiceLevel, maxPrice, sort } = req.query;
    const filters = { isAvailable: true };

    if (search) {
      const word = new RegExp(escapeRegex(search), 'i');
      filters.$or = [
        { name: word }, { description: word },
        { category: word }, { cuisine: word }, { tags: word }
      ];
    }
    if (category) filters.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
    if (cuisine) filters.cuisine = new RegExp(`^${escapeRegex(cuisine)}$`, 'i');
    if (taste) filters.tags = new RegExp(`^${escapeRegex(taste)}$`, 'i');
    if (spiceLevel) filters.spiceLevel = String(spiceLevel);

    if (maxPrice !== undefined && maxPrice !== '') {
      const price = Number(maxPrice);
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ message: 'Enter a valid maximum price.' });
      }
      filters.price = { $lte: price };
    }

    if (location) {
      // Location belongs to Restaurant, not Dish, so find restaurant IDs first.
      const restaurants = await Restaurant.find({
        location: new RegExp(escapeRegex(location), 'i')
      }).select('_id').lean();
      filters.restaurant = { $in: restaurants.map(item => item._id) };
    }

    const sortOptions = {
      priceLow: { price: 1 },
      priceHigh: { price: -1 },
      newest: { createdAt: -1 }
    };

    let dishes;
    if (sort === 'rating') {
      // Weighted rating: one 5-star review must not beat 100 reviews averaging 4.6.
      const [found, siteAvg] = await Promise.all([
        Dish.find(filters).populate('restaurant', 'name location address').limit(1000).lean(),
        getSiteAverage()
      ]);
      dishes = found
        .map(d => ({ d, score: weightedRating(d.avgRating, d.reviewCount, siteAvg) }))
        .sort((a, b) => b.score - a.score || (b.d.reviewCount || 0) - (a.d.reviewCount || 0))
        .slice(0, 250)
        .map(x => x.d);
    } else {
      dishes = await Dish.find(filters)
        .populate('restaurant', 'name location address')
        .sort(sortOptions[sort] || { createdAt: -1 })
        .limit(250)
        .lean();
    }

    res.json({ dishes: dishes.map(formatDish) });
  } catch (error) {
    console.error('Dish search error:', error.message);
    res.status(500).json({ message: 'Could not load dishes.' });
  }
});

// GET /api/dishes/meta — provides dropdown choices for the discovery page.
router.get('/meta', async (req, res) => {
  try {
    const [categories, cuisines, tastes, locations] = await Promise.all([
      Dish.distinct('category'), Dish.distinct('cuisine'),
      Dish.distinct('tags'), Restaurant.distinct('location')
    ]);
    const clean = values => values.filter(Boolean).sort();
    res.json({
      categories: clean(categories),
      cuisines: clean(cuisines),
      tastes: clean(tastes),
      locations: clean(locations)
    });
  } catch (error) {
    console.error('Dish metadata error:', error.message);
    res.status(500).json({ message: 'Could not load filters.' });
  }
});

// GET /api/dishes/compare?ids=id1,id2 — fetches the exact selected dishes.
router.get('/compare', async (req, res) => {
  try {
    const ids = [...new Set(String(req.query.ids || '').split(',').filter(Boolean))];
    if (ids.length < 2 || ids.length > 3 || !ids.every(mongoose.isValidObjectId)) {
      return res.status(400).json({ message: 'Select 2 or 3 valid dishes.' });
    }

    const dishes = await Dish.find({ _id: { $in: ids } })
      .populate('restaurant', 'name location address')
      .lean();
    if (dishes.length !== ids.length) {
      return res.status(404).json({ message: 'One of the selected dishes was not found.' });
    }

    const byId = new Map(dishes.map(dish => [String(dish._id), formatDish(dish)]));
    res.json({ dishes: ids.map(id => byId.get(id)) });
  } catch (error) {
    console.error('Dish comparison error:', error.message);
    res.status(500).json({ message: 'Could not compare dishes.' });
  }
});

// GET /api/dishes/64... — opens one individual dish.
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid dish ID.' });
    }
    const dish = await Dish.findById(req.params.id)
      .populate('restaurant', 'name location address')
      .lean();
    if (!dish) return res.status(404).json({ message: 'Dish not found.' });
    res.json({ dish: formatDish(dish) });
  } catch (error) {
    console.error('Dish details error:', error.message);
    res.status(500).json({ message: 'Could not load dish details.' });
  }
});

module.exports = router;
