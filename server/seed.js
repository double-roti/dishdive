const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');
const Restaurant = require('./models/Restaurant');
const Dish = require('./models/Dish');
const Review = require('./models/Review');
const Collection = require('./models/Collection');

async function seedDatabase() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected for seeding...');

  // Clear old test data so running this twice won't make duplicates
  await Promise.all([
    User.deleteMany({}),
    Restaurant.deleteMany({}),
    Dish.deleteMany({}),
    Review.deleteMany({}),
    Collection.deleteMany({})
  ]);

  // 1. Fake Users (passwords are bcrypt-hashed so these accounts can log in; password is still 'password123')
  const hashedPassword = await bcrypt.hash('password123', 10);
  const [normalUser, ownerUser, adminUser] = await User.create([
    { name: 'Test Foodie', email: 'foodie@dishdive.com', password: hashedPassword, role: 'user' },
    { name: 'Test Owner', email: 'owner@dishdive.com', password: hashedPassword, role: 'owner' },
    { name: 'Test Admin', email: 'admin@dishdive.com', password: hashedPassword, role: 'admin' }
  ]);

  // 2. Fake Restaurants
  const [spiceHouse, pastaLab] = await Restaurant.create([
    {
      owner: ownerUser._id,
      name: 'Karachi Spice House',
      description: 'Authentic desi karahi, biryani, and BBQ.',
      location: 'F-7, Islamabad',
      address: 'Jinnah Super Market, F-7',
      isApproved: true
    

    },
    {
      owner: ownerUser._id,
      name: 'The Melt & Pasta Lab',
      description: 'Loaded burgers and creamy comfort pastas.',
      location: 'F-10, Islamabad',
      address: 'F-10 Markaz',
      isApproved: true
    }
  ]);

  // 3. Fake Dishes
  const dishes = await Dish.create([
    {
      restaurant: spiceHouse._id,
      name: 'Double Masala Chicken Biryani',
      description: 'Fragrant basmati rice layered with spicy tender chicken and raita.',
      price: 550,
      cuisine: 'Desi',
      category: 'Biryani',
      tags: ['spicy', 'filling', 'desi'],
      spiceLevel: 'spicy',
      photos: ['https://placehold.co/600x400?text=Chicken+Biryani'],
      avgRating: 4.5,
      reviewCount: 1
    },
    {
      restaurant: pastaLab._id,
      name: 'Creamy Alfredo Fettuccine',
      description: 'Rich parmesan garlic cream sauce tossed with grilled chicken.',
      price: 950,
      cuisine: 'Italian',
      category: 'Pasta',
      tags: ['creamy', 'cheesy', 'comfort'],
      spiceLevel: 'mild',
      photos: ['https://placehold.co/600x400?text=Creamy+Pasta'],
      avgRating: 4.8,
      reviewCount: 0
    },
    {
      restaurant: pastaLab._id,
      name: 'Jalapeno Smash Cheese Burger',
      description: 'Double smashed beef patty with melted cheddar and spicy jalapeno sauce.',
      price: 890,
      cuisine: 'Fast Food',
      category: 'Burger',
      tags: ['spicy', 'cheesy', 'crispy'],
      spiceLevel: 'spicy',
      photos: ['https://placehold.co/600x400?text=Cheese+Burger'],
      avgRating: 4.2,
      reviewCount: 0
    },
    {
      restaurant: spiceHouse._id,
      name: 'Loaded Cheese Naan & Seekh Roll',
      description: 'Charcoal-grilled seekh kabab wrapped in molten cheese naan.',
      price: 650,
      cuisine: 'Desi',
      category: 'BBQ',
      tags: ['spicy', 'cheesy', 'street-food'],
      spiceLevel: 'medium',
      photos: ['https://placehold.co/600x400?text=Cheese+Roll'],
      avgRating: 4.6,
      reviewCount: 0
    },
    {
      restaurant: pastaLab._id,
      name: 'Fiery Arrabbiata Penne',
      description: 'Tangy chili tomato sauce pasta topped with mozzarella.',
      price: 850,
      cuisine: 'Italian',
      category: 'Pasta',
      tags: ['spicy', 'cheesy', 'tangy'],
      spiceLevel: 'extra-spicy',
      photos: ['https://placehold.co/600x400?text=Spicy+Pasta'],
      avgRating: 4.0,
      reviewCount: 0
    }
  ]);

  // 4. One sample Review & Collection for testing your modules
  await Review.create({
    dish: dishes[0]._id,
    user: normalUser._id,
    rating: 5,
    comment: 'Super spicy and huge portion for Rs. 550!'
  });

  await Collection.create({
    user: normalUser._id,
    name: 'Late Night Cravings',
    isDefaultFavorites: false,
    dishes: [dishes[0]._id, dishes[2]._id]
  });

  console.log('Database seeded!');
  console.log('Test User ID:', normalUser._id.toString());
  console.log('Test Dish ID:', dishes[0]._id.toString());
  process.exit();
}

seedDatabase().catch((err) => {
  console.error(err);
  process.exit(1);
});