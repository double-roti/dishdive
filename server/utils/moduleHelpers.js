const mongoose = require('mongoose');
const Review = require('../models/Review');
const Dish = require('../models/Dish');

const isId = value => typeof value === 'string' && mongoose.Types.ObjectId.isValid(value) && String(new mongoose.Types.ObjectId(value)) === value.toLowerCase();
const asText = (value, max=250) => typeof value === 'string' ? value.trim().slice(0,max) : '';
const strings = (value, max=20) => Array.isArray(value)
  ? [...new Set(value.filter(v => typeof v === 'string').map(v => v.trim()).filter(Boolean))].slice(0,max).map(v => v.slice(0,60))
  : [];
function url(value) {
  if (value === '' || value === null || value === undefined) return '';
  if (typeof value !== 'string' || value.length > 1500) return null;
  const cleaned = value.trim();
  if (cleaned.startsWith('/images/') || cleaned.startsWith('/uploads/')) return cleaned;
  try { const u = new URL(cleaned); return ['https:', 'http:'].includes(u.protocol) ? cleaned : null; }
  catch { return null; }
}
function invalid(res, message) { return res.status(400).json({ message }); }
function isPlainObject(v) { return v && typeof v === 'object' && !Array.isArray(v); }
async function refreshRating(dishId) {
  const [{total=0, count=0}={}] = await Review.aggregate([
    { $match: { dish: new mongoose.Types.ObjectId(dishId) } },
    { $group: { _id: null, total: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  await Dish.findByIdAndUpdate(dishId, { avgRating: total, reviewCount: count });
}
function safeAsync(fn) { return (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next); }
module.exports = { isId, asText, strings, url, invalid, isPlainObject, refreshRating, safeAsync };
