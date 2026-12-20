// DISHDIVE picture corrections after visually reviewing the 13 Dec screen recording.
// All local images are original illustrative food photos (NOT photos of the restaurant).
// These corrections take priority over inaccurate publisher links and generic guessed images.
const local = (name) => `/images/dish-photos/${name}.webp`;

const exact = {
  'burning-brownie': {
    'Morning Bowl': 'breakfast-bowl',
    'Mushroom Up': 'mushroom-eggs-toast',
    'Waffle': 'waffles',
    'Eggwich': 'egg-sandwich',
    'Plain Brownie': 'chocolate-brownie',
    'Chocolate Tart': 'chocolate-tart',
    'Baked Cheese Cake Slice': 'berry-cheesecake',
    'Nutella Pastry': 'chocolate-pastry',
    'Eclair': 'chocolate-pastry',
    'Chocolate Fudge Pastry': 'chocolate-brownie',
  },
  'butlers': {
    'Mediterranean Omelette': 'omelette',
    'Chocolate Croissant': 'chocolate-pastry',
    'French Toast with Chocolate and Berries': 'french-toast',
    'Triple Chocolate Brownie': 'chocolate-brownie',
    'Classic Cheesecake': 'berry-cheesecake',
    'Hot Chocolate Lava Cake': 'chocolate-brownie',
  },
  'loafology': {
    'Loafology Omelette': 'omelette',
    'Khageena': 'scrambled-eggs-toast',
    'French Toast': 'french-toast',
    'Spinach Benedict': 'eggs-benedict',
    'Poached Eggs & Paratha': 'eggs-benedict',
    'Seasonal Soup': 'mushroom-soup',
    'San Sebastián Cheese Cake': 'berry-cheesecake',
  },
  'english-tea-house': {
    'Breakfast Wrap': 'breakfast-wrap',
    'Belgian Waffles': 'waffles',
    'Classic French Toast': 'french-toast',
    'Skillet Brownie': 'chocolate-brownie',
    'Matilda Cake Slice': 'chocolate-brownie',
  },
  'tuscany': {
    'Chocolate Fudge Brownie Skillet': 'chocolate-brownie',
    'Cheese Cake Slice': 'berry-cheesecake',
  },
  'asian-wok': {
    'Steamed Chicken Dumplings (8 Pcs)': 'steamed-dumplings',
    'Fried Wonton (8 Pcs)': 'steamed-dumplings', // Same food family; illustration is not the exact fried item.
    'Asian Wok Special Soup': 'hot-sour-soup',
    'Hot & Sour Soup': 'hot-sour-soup',
  },
  'howdy': {
    'Mad-Tilda': 'chocolate-brownie',
    'Chocaine': 'chocolate-brownie',
    'Tease Cake': 'berry-cheesecake',
  },
};

export function videoCheckedFoodPhoto(restaurantId, dishName, section = '', description = '') {
  const name = String(dishName || '');
  const low = name.toLowerCase();
  const exactHit = exact[restaurantId]?.[name];
  if (exactHit) return local(exactHit);

  // Explicit food-name rules, rather than giving every breakfast item the same fried egg.
  if (/waffles?/.test(low)) return local('waffles');
  if (/french toast/.test(low)) return local('french-toast');
  if (/omelette|omelet/.test(low)) return local('omelette');
  if (/benedict|poached eggs/.test(low)) return local('eggs-benedict');
  if (/khageena|scrambled eggs/.test(low)) return local('scrambled-eggs-toast');
  if (/eggwich|egg sandwich/.test(low)) return local('egg-sandwich');
  if (/breakfast wrap|breakfast burrito/.test(low)) return local('breakfast-wrap');
  if (/breakfast platter/.test(low)) return local('breakfast-platter');
  if (/mushroom up/.test(low)) return local('mushroom-eggs-toast');
  if (/morning bowl|granola bowl|yogurt bowl/.test(low)) return local('breakfast-bowl');
  if (/waffle|pancake/.test(low)) return local(low.includes('waffle') ? 'waffles' : 'pancake-stack');
  if (/shakshuka/.test(low)) return local('shakshuka');
  if (/avocado toast/.test(low)) return local('avocado-toast');
  if (/cream of mushroom soup|mushroom soup|seasonal soup/.test(low)) return local('mushroom-soup');
  if (/hot.?&.?sour soup|hot and sour soup|asian wok special soup/.test(low)) return local('hot-sour-soup');
  if (/steamed.{0,25}dumpling|dumplings|wontons?/.test(low)) return local('steamed-dumplings');
  if (/chow mein|noodles/.test(low)) return local('stirfried-noodles');
  if (/chocolate tart/.test(low)) return local('chocolate-tart');
  if (/brownie|fudge pastry|matilda|mad-tilda/.test(low)) return local('chocolate-brownie');
  if (/cheesecake|cheese cake|san sebastian|san sebastián/.test(low)) return local('berry-cheesecake');
  if (/nutella pastry|chocolate croissant|eclair/.test(low)) return local('chocolate-pastry');
  return null;
}
