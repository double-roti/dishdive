// Correct dish-type photographs for dishes that were previously visually mismatched.
// These are representative photographs, NOT photos from the named Islamabad restaurants.
// Wikimedia Commons file links and license notes: see PHOTO_SOURCES.md.
const commonsThumb = {
  waffles: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/Belgian_waffles_%26_fruit_-_Brewhouse_%26_Kitchen_2026-04-14.jpg/960px-Belgian_waffles_%26_fruit_-_Brewhouse_%26_Kitchen_2026-04-14.jpg',
  omelette: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Egg_and_spinach_breakfast_omelet.jpg/500px-Egg_and_spinach_breakfast_omelet.jpg',
  benedict: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Eggs_Benedict_Florentine_-_Pasadena%2C_CA.jpg/960px-Eggs_Benedict_Florentine_-_Pasadena%2C_CA.jpg',
  scrambled: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Scrambled_eggs_on_toast_-_Joe%27s_Cafe_2024-04-14.jpg/960px-Scrambled_eggs_on_toast_-_Joe%27s_Cafe_2024-04-14.jpg',
  frenchToast: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/35/French_toast_001.jpg/960px-French_toast_001.jpg',
  hotSoup: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Hot-and-Sour-Soup-Bowl.jpg/960px-Hot-and-Sour-Soup-Bowl.jpg',
  creamySoup: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Saizeriya_cream_of_mushroom_soup.jpg/960px-Saizeriya_cream_of_mushroom_soup.jpg',
};

const byRestaurant = {
  'burning-brownie': { 'Waffle': commonsThumb.waffles },
  butlers: { 'Mediterranean Omelette': commonsThumb.omelette },
  loafology: {
    'Loafology Omelette': commonsThumb.omelette,
    'Khageena': commonsThumb.scrambled,
    'French Toast': commonsThumb.frenchToast,
    'Spinach Benedict': commonsThumb.benedict,
    'Poached Eggs & Paratha': commonsThumb.benedict,
    'Seasonal Soup': commonsThumb.creamySoup,
  },
  'english-tea-house': {
    'Belgian Waffles': commonsThumb.waffles,
    'Classic French Toast': commonsThumb.frenchToast,
  },
  'asian-wok': {
    'Asian Wok Special Soup': commonsThumb.hotSoup,
    'Hot & Sour Soup': commonsThumb.hotSoup,
  },
};

export function curatedDishPhoto(restaurantId, dishName) {
  const exact = byRestaurant[restaurantId]?.[dishName];
  if (exact) return exact;
  // Guard against future menu entries being misclassified as a generic breakfast photo.
  if (/\bwaffles?\b/i.test(dishName)) return commonsThumb.waffles;
  if (/\b(?:omelette|omelet)\b/i.test(dishName)) return commonsThumb.omelette;
  if (/\b(?:benedict|poached eggs)\b/i.test(dishName)) return commonsThumb.benedict;
  if (/\b(?:french toast)\b/i.test(dishName)) return commonsThumb.frenchToast;
  if (/\b(?:hot.?&.?sour soup|hot and sour soup)\b/i.test(dishName)) return commonsThumb.hotSoup;
  if (/\bsoup\b/i.test(dishName)) return commonsThumb.creamySoup;
  return null;
}
