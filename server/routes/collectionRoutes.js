const express = require('express');
const router = express.Router();
const Collection = require('../models/Collection');
const Dish = require('../models/Dish');
const User = require('../models/User');
require('../models/Restaurant');

const dishPopulate = {
  path: 'dishes',
  select: 'name price cuisine category avgRating reviewCount photos description tags restaurant',
  populate: { path: 'restaurant', select: 'name location' }
};

// Temporary helper until Ayaan finishes Auth middleware
async function getActiveUserId(req) {
  if (req.user && req.user._id) return req.user._id;
  const testUser = await User.findOne({ email: 'foodie@dishdive.com' });
  if (!testUser) {
    throw new Error('Test user not found. Run "node seed.js" inside server/ first.');
  }
  return testUser._id;
}

// Makes sure the user always has a default "Favorites" list
async function getOrCreateFavorites(userId) {
  let favorites = await Collection.findOne({ user: userId, isDefaultFavorites: true });
  if (!favorites) {
    favorites = await Collection.create({
      user: userId,
      name: 'Favorites',
      isDefaultFavorites: true,
      dishes: []
    });
  }
  return favorites;
}

// 1. GET /api/collections
router.get('/', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);
    await getOrCreateFavorites(userId);

    const collections = await Collection.find({ user: userId })
      .populate(dishPopulate)
      .sort({ isDefaultFavorites: -1, createdAt: 1 });

    res.json(collections);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. GET /api/collections/dishes-preview
router.get('/dishes-preview', async (req, res) => {
  try {
    const dishes = await Dish.find()
      .select('name price cuisine category avgRating restaurant')
      .populate('restaurant', 'name location');
    res.json(dishes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. POST /api/collections
router.post('/', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);
    const name = req.body.name ? req.body.name.trim() : '';

    if (!name) {
      return res.status(400).json({ message: 'Collection name is required.' });
    }

    const exists = await Collection.findOne({ user: userId, name });
    if (exists) {
      return res.status(400).json({ message: 'You already have a list with that name.' });
    }

    const newCollection = await Collection.create({
      user: userId,
      name,
      isDefaultFavorites: false,
      dishes: []
    });

    res.status(201).json(newCollection);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 4. PUT /api/collections/:id
router.put('/:id', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);
    const name = req.body.name ? req.body.name.trim() : '';

    if (!name) {
      return res.status(400).json({ message: 'New name cannot be empty.' });
    }

    const collection = await Collection.findOne({ _id: req.params.id, user: userId });
    if (!collection) {
      return res.status(404).json({ message: 'Collection not found.' });
    }
    if (collection.isDefaultFavorites) {
      return res.status(400).json({ message: 'Cannot rename the default Favorites list.' });
    }

    collection.name = name;
    await collection.save();
    res.json(collection);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 5. DELETE /api/collections/:id
router.delete('/:id', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);
    const collection = await Collection.findOne({ _id: req.params.id, user: userId });

    if (!collection) {
      return res.status(404).json({ message: 'Collection not found.' });
    }
    if (collection.isDefaultFavorites) {
      return res.status(400).json({ message: 'Cannot delete the default Favorites list.' });
    }

    await collection.deleteOne();
    res.json({ message: 'Collection deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 6. POST /api/collections/favorites/toggle
router.post('/favorites/toggle', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);
    const { dishId } = req.body;

    if (!dishId) {
      return res.status(400).json({ message: 'dishId is required.' });
    }

    const favorites = await getOrCreateFavorites(userId);
    const alreadySaved = favorites.dishes.some((id) => id.toString() === dishId);

    if (alreadySaved) {
      favorites.dishes = favorites.dishes.filter((id) => id.toString() !== dishId);
    } else {
      favorites.dishes.push(dishId);
    }

    await favorites.save();
    await favorites.populate(dishPopulate);

    res.json({
      isFavorited: !alreadySaved,
      collection: favorites
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 7. POST /api/collections/:id/dishes
router.post('/:id/dishes', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);
    const { dishId } = req.body;

    const updated = await Collection.findOneAndUpdate(
      { _id: req.params.id, user: userId },
      { $addToSet: { dishes: dishId } },
      { returnDocument: 'after' }
    ).populate(dishPopulate);

    if (!updated) {
      return res.status(404).json({ message: 'Collection not found.' });
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 8. DELETE /api/collections/:id/dishes/:dishId
router.delete('/:id/dishes/:dishId', async (req, res) => {
  try {
    const userId = await getActiveUserId(req);

    const updated = await Collection.findOneAndUpdate(
      { _id: req.params.id, user: userId },
      { $pull: { dishes: req.params.dishId } },
      { returnDocument: 'after' }
    ).populate(dishPopulate);

    if (!updated) {
      return res.status(404).json({ message: 'Collection not found.' });
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;