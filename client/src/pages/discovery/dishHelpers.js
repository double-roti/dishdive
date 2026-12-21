const demoPhotos = {
  pasta: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=1100&q=85',
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1100&q=85',
  wrap: 'https://images.pexels.com/photos/14639388/pexels-photo-14639388.jpeg?auto=compress&cs=tinysrgb&w=1100',
  biryani: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=1100&q=85',
  pizza: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1100&q=85',
  dessert: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=1100&q=85',
  sushi: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1100&q=85',
  rice: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=1100&q=85',
  food: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1100&q=85'
};

export function priceText(price, tags = []) {
  if (
    price === undefined ||
    price === null ||
    (Number(price) === 0 && Array.isArray(tags) && tags.includes('price-not-listed'))
  ) {
    return 'Check menu';
  }
  return `Rs. ${Number(price).toLocaleString('en-PK')}`;
}

// Weighted rating: a dish with one 5-star review must not outrank 100 reviews averaging 4.6.
// score = (v*R + m*C) / (v+m)  (R = dish average, v = review count, C = site average, m = reviews needed to be trusted)
const RATING_CONFIDENCE = 10;

export function siteAverageRating(dishes) {
  let sum = 0;
  let n = 0;
  for (const d of dishes) {
    const v = Number(d.reviewCount) || 0;
    sum += (Number(d.avgRating) || 0) * v;
    n += v;
  }
  return n ? sum / n : 3.5;
}

export function weightedRating(dish, siteAvg) {
  const v = Number(dish.reviewCount) || 0;
  const r = Number(dish.avgRating) || 0;
  return (v * r + RATING_CONFIDENCE * siteAvg) / (v + RATING_CONFIDENCE);
}

export function ratingText(rating, reviewCount) {
  if (!reviewCount) return 'Not rated yet';
  return `${Number(rating).toFixed(1)}/5 (${reviewCount} reviews)`;
}

export function photoUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  if (String(path).startsWith('/images/')) return path;
  return `http://localhost:5000/${String(path).replace(/^\//, '')}`;
}

export function isDemoPhoto(dish) {
  const first = dish?.photos?.[0] || '';
  return !first || /placehold\.co|placeholder\.com|dummyimage\.com/i.test(first);
}

export function dishPhoto(dish) {
  if (!isDemoPhoto(dish)) return photoUrl(dish.photos[0]);
  const name = `${dish?.name || ''} ${dish?.category || ''} ${dish?.cuisine || ''}`.toLowerCase();

  if (/pasta|alfredo|fettuccine|spaghetti|macaroni|penne/.test(name)) return demoPhotos.pasta;
  if (/seekh|naan|roll|wrap|kebab|kabob|shawarma/.test(name)) return demoPhotos.wrap;
  if (/burger|zinger|sandwich/.test(name)) return demoPhotos.burger;
  if (/biryani|pulao/.test(name)) return demoPhotos.biryani;
  if (/pizza/.test(name)) return demoPhotos.pizza;
  if (/brownie|dessert|cake|ice cream|sundae|sweet/.test(name)) return demoPhotos.dessert;
  if (/sushi/.test(name)) return demoPhotos.sushi;
  if (/rice|noodle/.test(name)) return demoPhotos.rice;
  return demoPhotos.food;
}

export function imageFallback(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = '/images/food-fallback.svg';
}