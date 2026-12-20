// Dish-type image references (Unsplash free-to-use photographs). They are illustrative,
// not claims about a particular restaurant's exact plating. No Google review content is copied.
// Specific published menu photos take priority via verifiedMenuPhotos.js.
const unsplash = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=78`;

const pics = {
  burger: [unsplash('photo-1568901346375-23c9450c58cd')],
  wings: [unsplash('photo-1624153064067-566cae78993d')],
  mozzarella: ['https://images.pexels.com/photos/37279725/pexels-photo-37279725.jpeg?auto=compress&cs=tinysrgb&w=900'],
  friedChicken: [unsplash('photo-1606755962773-d324e0a13086'), unsplash('photo-1562967914-608f82629710')],
  fries: [unsplash('photo-1573080496219-bb080dd4f877')],
  pizza: [unsplash('photo-1574071318508-1cdbab80d002')],
  pasta: [unsplash('photo-1473093295043-cdd812d0e601')],
  rice: [unsplash('photo-1512058564366-18510be2db19')],
  wrap: [unsplash('photo-1626700051175-6818013e1d4f')],
  seekhRoll: ['https://commons.wikimedia.org/wiki/Special:FilePath/Kebab_roll_-_chaiiwala_2024-02-10.jpg?width=900'],
  sandwich: [unsplash('photo-1553909489-cd47e0ef937f')],
  salad: [unsplash('photo-1512621776951-a57141f2eefd')],
  soup: [unsplash('photo-1547592180-85f173990554')],
  shrimp: [unsplash('photo-1625944525533-473f1a3d54e7')],
  dumplings: [unsplash('photo-1563245372-f21724e3856d')],
  eggs: [unsplash('photo-1525351484163-7529414344d8')],
  croissant: [unsplash('photo-1681072368184-a5a906887cf2')],
  brownie: [unsplash('photo-1606313564200-e75d5e30476c')],
  chocolateCake: [unsplash('photo-1578985545062-69928b1d9587')],
  cheesecake: [unsplash('photo-1533134242443-d4fd215305ad')],
  pastry: [unsplash('photo-1488477181946-6428a0291777')],
  coffee: [unsplash('photo-1461023058943-07fcbe16d735')],
  icedCoffee: [unsplash('photo-1517701604599-bb29b565090c')],
  hotChocolate: [unsplash('photo-1646388022965-2bfa12635f01')],
  chocolateShake: [unsplash('photo-1553787499-6f9133860278')],
  icedTea: [unsplash('photo-1709468602131-5a2fa980869d')],
  tea: [unsplash('photo-1461023058943-07fcbe16d735')],
  coldDrink: [unsplash('photo-1546173159-315724a31696')],
  lemonade: [unsplash('photo-1513558161293-cdaf765edfd7')],
  garlicBread: [unsplash('photo-1549931319-a545dcf3bc73')],
};
function hash(s) {let n=0;for (let i=0;i<s.length;i++) n=((n*31)+s.charCodeAt(i))|0;return Math.abs(n);}
function pick(key, name) {let opts=pics[key]||pics.sandwich; return opts[hash(name)%opts.length];}

// Order matters: specific foods are recognized before generic groups.
export function sampleFoodPhoto(name, categoryKey='', description='', menuSection='') {
  const n=String(name||'').toLowerCase();
  const d=String(description||'').toLowerCase();
  const kind=String(categoryKey||'').toLowerCase();
  const section=String(menuSection||'').toLowerCase();
  let key='sandwich';
  if (/seekh|kebab.*roll|naan.*roll/.test(n)) key='seekhRoll';
  else if (/shawarma|wrap|panini|bagel|eggwich|sandwich|philly/.test(n)) key='sandwich';
  else if (/wings/.test(n)) key='wings';
  else if (/mo+zarella|mozzarella|cheese sticks|cheese fingers/.test(n + ' ' + d)) key='mozzarella';
  else if (/shake|milkshake|oreo shake/.test(n)) key='chocolateShake';
  else if (/hot chocolate|chocolate drink/.test(n)) key='hotChocolate';
  else if (/lemonade|lemon soda|mint.*lemon|lime|pina colada|fruit cooler/.test(n)) key='lemonade';
  else if (/cola|gourmet lemon|soft drink|soda|mojito|chiller|sprite|7up|drink/.test(n) || (section==='drinks' && !/coffee|cappuccino|latte|mocha|chai|tea|shake/.test(n))) key='coldDrink';
  else if (/chai|doodh patti|tea/.test(n)) key='tea';
  else if (/hot coffee|espresso|cappuccino|americano|flat white|macchiato|mocha/.test(n)) key='coffee';
  else if (/iced|cold brew|latte|frapp/.test(n) && /coffee|latte|frapp/.test(n)) key='icedCoffee';
  else if (/coffee|latte/.test(n)) key='coffee';
  else if (/croissant/.test(n)) key='croissant';
  else if (/brownie|fudge slice/.test(n)) key='brownie';
  else if (/cheesecake|cheese cake|san sebastian/.test(n)) key='cheesecake';
  else if (/lava cake|chocolate tart|chocolate cake|milk cake|mad-tilda|chocaine/.test(n)) key='chocolateCake';
  else if (/pastry|eclair|puff|muffin|biscuit|cookie/.test(n)) key='pastry';
  else if (/cake|dessert|lotus/.test(n)) key='chocolateCake';
  else if (/french toast|waffle|omelette|omelet|poached|eggs|benedict|khageena|breakfast|morning bowl/.test(n) || (section==='breakfast' && !/croissant|pastry/.test(n))) key='eggs';
  else if (/garlic bread|toast|sourdough|focaccia/.test(n)) key='garlicBread';
  else if (/dumpling|wonton|momo/.test(n)) key='dumplings';
  else if (/soup/.test(n)) key='soup';
  else if (/dynamite shrimp|dynamite prawn|prawn|shrimp/.test(n)) key='shrimp';
  else if (/salad/.test(n)) key='salad';
  else if (/pizza/.test(n) || kind==='pizza') key='pizza';
  else if (/penne|pasta|fettuccine|alfredo|lasagna|arrabiata|pesto pasta/.test(n) || kind==='pasta') key='pasta';
  else if (/fries|frizza|potato|wedges|chips/.test(n) || kind==='fries') key='fries';
  else if (/burger|stinger|nash|son of a bun|shroom boom|wrangler|rango tango|cowboy|pablito|krunch/.test(n) || kind==='burger') key='burger';
  else if (/spring roll|moz+arella|cheese sticks|cheese fingers|bites|nuggets|buckshots|chick teasers/.test(n) || kind==='fried') key='friedChicken';
  else if (/chicken|tarragon|kung pao|manchurian|mongolian|garlic sauce|kiev|steak/.test(n) || kind==='chicken') key='friedChicken';
  else if (/rice|biryani/.test(n)) key='rice';
  else if (kind && pics[kind]) key=kind;
  else if (/salad/.test(d)) key='salad';
  else if (section==='drinks') key='coldDrink';
  else if (section==='desserts') key='pastry';
  else if (section==='starters') key='friedChicken';
  else if (section==='breakfast') key='eggs';
  return {url:pick(key,n), category:key};
}
