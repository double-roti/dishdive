const mongoose = require('mongoose');

const dishSchema = new mongoose.Schema({
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  cuisine: { type: String, required: true },
  category: { type: String, required: true },
  tags: [String],
  spiceLevel: { type: String, enum: ['mild', 'medium', 'spicy', 'extra-spicy'], default: 'medium' },
  photos: [String],
  avgRating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  isAvailable: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Dish', dishSchema);