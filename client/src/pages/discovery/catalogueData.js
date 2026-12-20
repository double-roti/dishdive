import { videoCheckedFoodPhoto } from './dishPhotoCorrections';
import { verifiedMenuPhotos } from './verifiedMenuPhotos';
import { sampleFoodPhoto } from './sampleFoodPhotos';
import { curatedDishPhoto } from './curatedMenuPhotos';
// Read-only published-menu reference entries for the Web Technologies project.
// IMPORTANT: These entries are NOT official partner data, real customer reviews, or
// records from MongoDB. Prices are menu snapshots and may change by branch/date.
// Images with photoKind='official' came from that restaurant's public menu listings;
// others are representative food photographs, not exact restaurant dishes.
const unsplash = {
  shrimp: "https://images.unsplash.com/photo-1625944525533-473f1a3d54e7?auto=format&fit=crop&w=780&q=82",
  dumplings: "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=780&q=82",
  soup: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=780&q=82",
  pasta: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=780&q=82",
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=780&q=82',
  fried: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=780&q=82',
  fries: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=780&q=82',
  pizza: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=780&q=82',
  sandwich: 'https://images.unsplash.com/photo-1553909489-cd47e0ef937f?auto=format&fit=crop&w=780&q=82',
  wrap: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=780&q=82',
  cake: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=780&q=82',
  brownie: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=780&q=82',
  cheesecake: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=780&q=82',
  pastry: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=780&q=82',
  coffee: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=780&q=82',
  icedcoffee: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=780&q=82',
  drink: 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=780&q=82',
  lemonade: 'https://images.unsplash.com/photo-1513558161293-cdaf765edfd7?auto=format&fit=crop&w=780&q=82',
  salad: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=780&q=82',
  breakfast: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=780&q=82',
  chicken: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=780&q=82',
};

// Photos linked from Howdy's official published menu (Howdy retains image rights).
const hPhoto = (id) => `https://assets.ordrz.store/images/${id}/processed.webp`;
// Restaurant listing photographs published on foodpanda / deliveryhero.
const rPhoto = (id) => `https://images.deliveryhero.io/image/fd-pk/Products/${id}.jpg?height=750&width=750`;
const bPhoto = (id) => `https://foodpanda.dhmedia.io/image/global-menu-service/FP_PK/pos-chain/Cowlar_PK_Prod/${id}.webp?height=750&width=750`;

// Dishes: [title, publishedPrice, imageKey, description?, officialImageUrl?]
// Category sections reflect actual menu structure, rather than invented dishes.
const menus = [
  {
    id:'howdy', name:'Howdy', monogram:'H', tag:'Burgers · Grill · Shakes',
    area:'F-7/3, Islamabad', address:'Gol Market, F-7/3, Islamabad',
    site:'https://howdy.pk/menu', logo:'https://www.google.com/s2/favicons?domain=howdy.pk&sz=128',
    summary:'Bold burgers, loaded starters and indulgent shakes. Discover by dish, not by restaurant.',
    image: hPhoto('4f082c92-49e0-42b6-a166-6cba217ee25a'),
    sources:['https://howdy.pk/menu'],
    sections: [
      {name:'Starters', items:[
        ["Billy’s Chillies",995,'fried','Twisted chilli-cheese bites.',hPhoto('de19d7b7-9465-4103-9f81-4e62553e4c08')],
        ['Buckshots',1195,'fried','Chicken jalapeño poppers.',hPhoto('1391f3ea-b0d5-482e-b716-ac4f7e385d0d')],
        ['Chick Teasers',1195,'fried','Chicken cheese bites with fries.',hPhoto('42b034fb-3850-49e7-9068-aa63304bea1e')],
        ['Fried Wings',995,'chicken','Crispy seasoned chicken wings.',hPhoto('a76b60c0-f8dd-4ca9-a4da-fe97edc401f3')],
        ['Frizza',1245,'fries','Cheesy loaded fries with jalapeños.',hPhoto('ba466f3c-c7cb-4561-bc50-23466050b721')],
        ['Mooozarella',1095,'fried','Mozzarella sticks with marinara sauce.'],
      ]},
      {name:'Main courses',items:[
        ['Rango Tango',1045,'burger','Grilled chicken burger with jalapeños.',hPhoto('163d6b4b-1a13-45ed-bde0-92ecfc2fa5ba')],
        ['Wrangler',1045,'burger','Grilled chicken breast burger.',hPhoto('4560a040-6ce6-4d9b-9cda-69025a564a24')],
        ['Son Of A Bun',1495,'burger','Double steak beef burger with cheese.',hPhoto('4f082c92-49e0-42b6-a166-6cba217ee25a')],
        ['Shroom Boom',1295,'burger','Double beef patty with mushroom sauce.',hPhoto('29da8295-841d-45e8-b1e0-a201ec3fda12')],
        ['Stinger',995,'burger','Spicy crispy fried chicken burger.',hPhoto('e6939529-033e-4cab-9e22-d6289c02e3a7')],
        ['Nash',895,'burger','Nashville-style fried chicken burger.'],
        ['Classic Smash',999,'burger','Double-smash beef burger.'],
      ]},
      {name:'Sides',items:[
        ['Curly Fries',645,'fries','Curly seasoned fries.'],['Straight Fries',495,'fries','Classic straight-cut fries.'],
      ]},
      {name:'Desserts',items:[
        ['Chocaine',745,'cake','Chocolate-Nutella cake.'],['Lotus',995,'cake','Lotus three-milk cake.'],
        ['Mad-Tilda',795,'cake','Chocolate cake with chocolate sauce.'],['Tease Cake',1095,'cheesecake','San Sebastian-style cheesecake.'],
      ]},
      {name:'Drinks',items:[
        ['Chocolate Shake',695,'icedcoffee','Chocolate milkshake.',hPhoto('f44c204b-bef1-4d9a-a45d-08f7c65d9868')],
        ['Oreo Shake',895,'icedcoffee','Oreo milkshake.'],['Pina Colada',695,'drink','Pineapple-coconut cooler.'],
        ['Zippy Lemonade',445,'lemonade','Lemonade.'],
      ]},
    ]
  },
  {
    id:'ranchers',name:'Ranchers', monogram:'R',tag:'Burgers · Pizzas · Fries',
    area:'I-8 Markaz, Islamabad',address:'Time Square Plaza, I-8 Markaz, Islamabad',
    site:'https://rancherscafe.com/', logo:'https://www.google.com/s2/favicons?domain=rancherscafe.com&sz=128',
    summary:'A loaded fast-food menu of burgers, pizzas, quick bites and refreshing drinks.',
    image:rPhoto('4221720'),
    sources:['https://rancherscafe.com/','https://www.foodpanda.pk/restaurant/s0ty/ranchers','https://f9park.com/restaurants/ranchers-i8/'],
    sections:[
      {name:'Starters',items:[
        ['Messy Wings — Hot',574,'chicken','Six wings in hot sauce.',rPhoto('4221747')],
        ['Messy Wings — Buffalo',574,'chicken','Six wings coated in Buffalo sauce.'],
        ['Nuggets',524,'chicken','Crispy chicken nuggets.',rPhoto('4221743')],
        ['Chicken Piece',299,'chicken','Fried chicken piece.'],
      ]},
      {name:'Main courses',items:[
        ['Krunch Burger',299,'burger','Crunchy chicken fillet with mild sauce.',rPhoto('4221692')],
        ['Cowboy Burger',699,'burger','BBQ grilled chicken with cheese.',rPhoto('4221720')],
        ['Pablito Burger',699,'burger','Classic crispy chicken burger.'],
        ['Texas Jack Burger',999,'burger','Double beef patty with mushrooms.'],
        ['Butcher Burger',899,'burger','Double beef patty with cheese.'],
        ['Big Ben Burger',999,'burger','Crispy chicken with salad and sauce.'],
        ['Crown Pizza',1599,'pizza','Signature stuffed-corner pizza.',rPhoto('4221733')],
        ['Chicken Tikka Pan Pizza',649,'pizza','Chicken tikka pizza; starting price.'],
        ['Chicken Fajita Pan Pizza',649,'pizza','Chicken fajita pizza; starting price.'],
        ['Ranch Special Pizza',649,'pizza','Ranch special pizza; starting price.'],
        ['Mughlai Pizza',1499,'pizza','Mughlai chicken and stuffed-kebab pizza.'],
        ['Tandoori Pizza',1499,'pizza','Tandoori chicken stuffed-kebab pizza.'],
      ]},
      {name:'Sides',items:[
        ['Whackerrr Wrap',474,'wrap','Grilled chicken wrap with fresh vegetables.',rPhoto('4221612')],
        ['Frizza',624,'fries','Loaded fries with creamy sauce.',rPhoto('4221729')],
        ['Gun Smoked Fries',775,'fries','Signature loaded fries.'],
        ['Mac N Cheese Fries',999,'fries','Mac-and-cheese loaded fries.'],
        ['Masala Fries',349,'fries','Fries with chaat masala.'],
      ]},
      {name:'Drinks',items:[
        ['Gourmet Cola',110,'drink','Regular chilled cola.'],
        ['Gourmet Lemon',110,'lemonade','Regular chilled lemon drink.'],
      ]},
    ]
  },
  {
    id:'burning-brownie',name:'Burning Brownie',monogram:'BB',tag:'Cafe · Breakfast · Desserts',
    area:'Beverly Centre, Blue Area, Islamabad',address:'Beverly Centre, F-6/1, Blue Area, Islamabad',
    site:'https://burningbrownie.com/',logo:'https://www.google.com/s2/favicons?domain=burningbrownie.com&sz=128',
    summary:'Coffee dates, breakfast plates, warm brownies and beautiful little desserts.',
    image:unsplash.cake,
    sources:['https://kafes.pk/islamabad/blue-area/burning-brownie-beverly-centre-flagship','https://www.foodpanda.pk/restaurant/d0q9/burning-brownie-f-11'],
    sections:[
      {name:'Breakfast',items:[
        ['Morning Bowl',1300,'breakfast','Breakfast bowl.',bPhoto('794f775109246831e0a266afb54013e2')],['Mushroom Up',950,'breakfast','Breakfast with mushroom flavors.'],
        ['Waffle',1000,'breakfast','Fresh waffle.',bPhoto('c0d7c162a4ad91f611547b04da443a8b')],['Eggwich',1000,'sandwich','Egg breakfast sandwich.'],
      ]},
      {name:'Starters & salads',items:[
        ['Green & Healthy Salad',1100,'salad','Fresh greens and salad.',bPhoto('1f20f5b8f91dd72cc1fa338ef4862ea9')],
        ['Combo Salad Chicken',1100,'salad','Chicken salad.'],
      ]},
      {name:'Main courses',items:[
        ['Grilled Chicken Sandwich',1100,'sandwich','Grilled chicken sandwich.',bPhoto('2582d65d8fc1501856e3aed0e1c1ae11')],
        ['Steak & Cheese Sandwich',1200,'sandwich','Steak and melted cheese.',bPhoto('fbbf15380f67f2fab502adba18c9dbd1')],
        ['Cheese Melt 2.0',1300,'sandwich','Cheesy toasted sandwich.'],
        ['Deli Beef',1000,'sandwich','Deli-style beef sandwich.'],
      ]},
      {name:'Desserts',items:[
        ['Plain Brownie',375,'brownie','Classic chocolate brownie.',bPhoto('e4a4c5fc9b952d2fbcb1ee0aaa7aab5f')],
        ['Chocolate Tart',525,'cake','Rich chocolate tart.'],
        ['Baked Cheese Cake Slice',581,'cheesecake','Slice of baked cheesecake.',bPhoto('b9b9c6114bbcc3a04406416f805adfd3')],
        ['Nutella Pastry',482,'pastry','Nutella pastry.',bPhoto('761c0c9c0571a241be1cc1a9259fbd7a')],
        ['Eclair',320,'pastry','Filled choux pastry.'],
        ['Milk Cake',515,'cake','Milk cake.'],
        ['Chocolate Fudge Pastry',482,'cake','Chocolate fudge pastry.'],
      ]},
      {name:'Drinks',items:[
        ['Cappuccino',652,'coffee','Hot cappuccino.',bPhoto('cb0e49097a30600fc02907be1939028c')],
        ['Iced Spanish Latte',829,'icedcoffee','Chilled Spanish latte.',bPhoto('a1aa3ed2ad773889b2a900e77ca0f149')],
        ['Iced Latte',662,'icedcoffee','Classic iced latte.'],
        ['Mocha',829,'coffee','Chocolate-coffee drink.'],
        ['Chocolate Shake',810,'icedcoffee','Chocolate milkshake.',bPhoto('35e96cd8f0d6e0af627e65636ae3a142')],
        ['Mint & Lemon Soda Chiller',548,'lemonade','Mint and lemon soda.'],
        ['Doodh Patti',380,'coffee','Classic milk tea.'],
      ]},
    ]
  },
{
  "id": "sage",
  "name": "Sage Cafe & Grill",
  "monogram": "S",
  "tag": "Café & Grill · Pasta · Steaks",
  "area": "F-7 Markaz, Islamabad",
  "address": "Bhittai Road, F-7 Markaz, Islamabad, Pakistan",
  "site": "https://www.foodpanda.pk/restaurant/r5mb/sage-cafe-and-grill-f-7",
  "logo": null,
  "summary": "Comfort food, signature pastas and starters. Published Foodpanda listing used for reference.",
  "sources": [
    "https://www.foodpanda.pk/restaurant/r5mb/sage-cafe-and-grill-f-7"
  ],
  "sections": [
    {
      "name": "Starters",
      "items": [
        [
          "Mozzarella Cheese Sticks",
          1095,
          "fried",
          "Crispy cheese fingers."
        ],
        [
          "Buffalo Bites",
          1095,
          "chicken",
          "Chicken bites and buffalo sauce."
        ],
        [
          "Honey BBQ Chicken Bites",
          1095,
          "chicken",
          "Sweet barbecue-coated chicken bites."
        ],
        [
          "Sage Combo Platter",
          1395,
          "fried",
          "An assortment of starters."
        ],
        [
          "Dynamite Shrimps",
          1395,
          "shrimp",
          "Crispy spicy shrimps."
        ]
      ]
    },
    {
      "name": "Main courses",
      "items": [
        [
          "Sage Signature Chicken Pasta",
          1995,
          "pasta",
          "Chicken pasta in a creamy sauce."
        ],
        [
          "Chicken Fettuccine Alfredo",
          1995,
          "pasta",
          "Fettuccine in Alfredo sauce."
        ],
        [
          "Pesto Chicken Pasta",
          1995,
          "pasta",
          "Chicken pasta with basil pesto."
        ],
        [
          "Parmesan Chicken Pasta",
          1995,
          "pasta",
          "Creamy parmesan chicken pasta."
        ],
        [
          "Classic Beef Cheese Burger",
          1495,
          "burger",
          "Beef and cheese in a toasted bun."
        ],
        [
          "Tarragon Chicken",
          2195,
          "chicken",
          "Chicken with tarragon sauce."
        ],
        [
          "Chicken Chilli Dry",
          1795,
          "chicken",
          "Spiced chicken served with rice."
        ]
      ]
    },
    {
      "name": "Sides",
      "items": [
        [
          "French Fries",
          595,
          "fries",
          "French fries."
        ],
        [
          "Potato Wedges",
          495,
          "fries",
          "Golden wedges."
        ],
        [
          "Baked Potato",
          595,
          "fries",
          "Baked potato."
        ]
      ]
    }
  ]
},
{
  "id": "butlers",
  "name": "Butlers Chocolate Café",
  "monogram": "B",
  "tag": "Chocolate · Café Dining · Coffee",
  "area": "F-6 Markaz, Islamabad",
  "address": "24 School Road, F-6 Markaz, Islamabad, Pakistan",
  "site": "https://www.foodpanda.pk/restaurant/v1va/butlers-chocolate-cafe",
  "logo": "https://www.google.com/s2/favicons?domain=butlerschocolates.com&sz=128",
  "summary": "Chocolate, coffee, breakfast and savory café plates. Islamabad listing used for menu snapshots.",
  "sources": [
    "https://www.foodpanda.pk/restaurant/v1va/butlers-chocolate-cafe"
  ],
  "sections": [
    {
      "name": "Breakfast",
      "items": [
        [
          "Mediterranean Omelette",
          1450,
          "breakfast",
          "Omelette with feta, olives and sundried tomatoes."
        ],
        [
          "Chocolate Croissant",
          660,
          "pastry",
          "Flaky pastry filled with chocolate."
        ],
        [
          "French Toast with Chocolate and Berries",
          1390,
          "breakfast",
          "Brioche French toast with chocolate and berries."
        ]
      ]
    },
    {
      "name": "Starters",
      "items": [
        [
          "Mozzarella Sticks",
          1350,
          "fried",
          "Crispy mozzarella and dip."
        ],
        [
          "Dynamite Chicken",
          1300,
          "chicken",
          "Chicken bites in dynamite sauce."
        ],
        [
          "Garlic Bread",
          450,
          "sandwich",
          "Garlic butter toast."
        ]
      ]
    },
    {
      "name": "Main courses",
      "items": [
        [
          "Penne Arrabiata",
          1490,
          "pasta",
          "Spicy tomato penne, listed from this price."
        ],
        [
          "Smoked Chicken Penne",
          1520,
          "pasta",
          "Creamy smoked chicken penne, listed from this price."
        ],
        [
          "Pesto Chicken Panini",
          1450,
          "sandwich",
          "Chicken panini with basil pesto."
        ],
        [
          "Grilled Chicken Sandwich",
          1480,
          "sandwich",
          "Chicken on toasted focaccia."
        ]
      ]
    },
    {
      "name": "Desserts",
      "items": [
        [
          "Hot Chocolate Lava Cake",
          1190,
          "cake",
          "Warm chocolate cake with molten center."
        ],
        [
          "Triple Chocolate Brownie",
          1050,
          "brownie",
          "Three-chocolate fudge brownie."
        ],
        [
          "Classic Cheesecake",
          900,
          "cheesecake",
          "Traditional cheesecake."
        ]
      ]
    },
    {
      "name": "Drinks",
      "items": [
        [
          "Cappuccino",
          725,
          "coffee",
          "Espresso with steamed milk, listed from this price."
        ],
        [
          "Marshmallow Hot Chocolate - Milk",
          1050,
          "coffee",
          "Milk chocolate with marshmallows."
        ]
      ]
    }
  ]
},
{
  "id": "loafology",
  "name": "Loafology",
  "monogram": "L",
  "tag": "Artisan Bakery · Breakfast · Coffee",
  "area": "Blue Area, Islamabad",
  "address": "108-W Jinnah Avenue, G-7/2 Blue Area, Islamabad, Pakistan",
  "site": "https://loafology.com/pages/our-menu",
  "logo": "https://www.google.com/s2/favicons?domain=loafology.com&sz=128",
  "summary": "All-day bakery café menus from Loafology’s own website (prices exclude GST).",
  "sources": [
    "https://loafology.com/pages/our-menu"
  ],
  "sections": [
    {
      "name": "Breakfast",
      "items": [
        [
          "Loafology Omelette",
          1599,
          "breakfast",
          "Eggs, artisan cheese and sourdough."
        ],
        [
          "Khageena",
          695,
          "breakfast",
          "Spiced scrambled eggs on sourdough."
        ],
        [
          "French Toast",
          1599,
          "breakfast",
          "House brioche French toast."
        ],
        [
          "Spinach Benedict",
          1199,
          "breakfast",
          "Poached eggs and spinach on muffins."
        ],
        [
          "Poached Eggs & Paratha",
          1995,
          "breakfast",
          "Eggs, yogurt, halloumi and paratha."
        ]
      ]
    },
    {
      "name": "Main courses",
      "items": [
        [
          "Lasagna",
          1799,
          "pasta",
          "Beef lasagna with cheesy béchamel."
        ],
        [
          "Chicken Kiev",
          2449,
          "chicken",
          "Breaded chicken with garlic butter."
        ],
        [
          "Philly Cheese Stuffed Bagel",
          1499,
          "sandwich",
          "Philly cheese steak bagel."
        ],
        [
          "Hen Solo with Pesto",
          2449,
          "sandwich",
          "Grilled chicken and pesto on sourdough."
        ]
      ]
    },
    {
      "name": "Starters",
      "items": [
        [
          "Halloumi Fries",
          1549,
          "fries",
          "Halloumi fries with yogurt dip."
        ],
        [
          "Seasonal Soup",
          899,
          "soup",
          "Ask the branch for the soup of the day."
        ]
      ]
    },
    {
      "name": "Desserts",
      "items": [
        [
          "San Sebastián Cheese Cake",
          1129,
          "cheesecake",
          "Basque-style cheesecake."
        ],
        [
          "Caramel Crunch Cake",
          785,
          "cake",
          "Caramel cake."
        ],
        [
          "Cinnamon Scrolls",
          379,
          "pastry",
          "Cinnamon pastry."
        ]
      ]
    },
    {
      "name": "Drinks",
      "items": [
        [
          "Spanish Latte",
          1349,
          "coffee",
          "Sweet Spanish-style latte."
        ],
        [
          "Mint Margarita",
          399,
          "lemonade",
          "Mint and citrus cooler."
        ],
        [
          "Iced Coffee",
          999,
          "icedcoffee",
          "Chilled espresso and milk."
        ]
      ]
    }
  ]
},
{
  "id": "english-tea-house",
  "name": "English Tea House",
  "monogram": "ETH",
  "tag": "Tea Room · All-day Dining · Pastries",
  "area": "F-7/2, Islamabad",
  "address": "Street 16, F-7/2, Islamabad, Pakistan",
  "site": "https://englishteahouse.pk/menu",
  "logo": "https://www.google.com/s2/favicons?domain=englishteahouse.pk&sz=128",
  "summary": "Breakfast, tea, dessert and continental dining. Items verified on the published menu.",
  "sources": [
    "https://englishteahouse.pk/menu"
  ],
  "sections": [
    {
      "name": "Breakfast",
      "items": [
        [
          "Breakfast Wrap",
          1995,
          "wrap",
          "Egg and chicken breakfast wrap."
        ],
        [
          "Belgian Waffles",
          1675,
          "breakfast",
          "Waffles with maple syrup."
        ],
        [
          "Classic French Toast",
          1545,
          "breakfast",
          "Thick toast with sweet toppings."
        ]
      ]
    },
    {
      "name": "Starters",
      "items": [
        [
          "Nachos Fries",
          1395,
          "fries",
          "Nachos cheese, salsa and jalapeños."
        ],
        [
          "Croquettes",
          1875,
          "fried",
          "Chicken and mozzarella croquettes."
        ],
        [
          "Honey Mustard Glazed Wings",
          1795,
          "chicken",
          "Chicken wings glazed with mustard."
        ]
      ]
    },
    {
      "name": "Main courses",
      "items": [
        [
          "Chicken Parmesan",
          2395,
          "chicken",
          "Crusted chicken with cheese and spaghetti."
        ],
        [
          "Fettuccine Alfredo",
          2195,
          "pasta",
          "Chicken Alfredo and mushrooms."
        ],
        [
          "Fish & Chips",
          2695,
          "fried",
          "Battered fish and fries."
        ],
        [
          "Signature Burger",
          2145,
          "burger",
          "Grilled beef and cheese burger."
        ]
      ]
    },
    {
      "name": "Desserts",
      "items": [
        [
          "Skillet Brownie",
          1495,
          "brownie",
          "Brownie with warm chocolate sauce."
        ],
        [
          "Home Style Tiramisu",
          1495,
          "cake",
          "Creamy tiramisu."
        ],
        [
          "Matilda Cake Slice",
          1445,
          "cake",
          "Chocolate cake slice."
        ]
      ]
    },
    {
      "name": "Drinks",
      "items": [
        [
          "Spanish Latte",
          995,
          "coffee",
          "Spanish latte."
        ],
        [
          "Cold Coffee",
          975,
          "icedcoffee",
          "Cold coffee."
        ],
        [
          "Cappuccino",
          795,
          "coffee",
          "Classic cappuccino."
        ]
      ]
    }
  ]
},
{
  "id": "tuscany",
  "name": "Tuscany Courtyard",
  "monogram": "TC",
  "tag": "Italian · Continental · Courtyard Dining",
  "area": "Kohsar Market F-6, Islamabad",
  "address": "Kohsar Market, F-6/3, Islamabad, Pakistan",
  "site": "https://www.foodpanda.pk/restaurant/bjtm/tuscany-courtyard-bjtm",
  "logo": null,
  "summary": "Italian-style pastas, flatbreads and café drinks, as published for the Islamabad branch.",
  "sources": [
    "https://www.foodpanda.pk/restaurant/bjtm/tuscany-courtyard-bjtm"
  ],
  "sections": [
    {
      "name": "Starters",
      "items": [
        [
          "Starter Sampler (Serves 4)",
          null,
          "fried",
          "Selection of starters; check live menu price."
        ],
        [
          "Tuscany Special Nachos",
          null,
          "fries",
          "Tuscany-style nachos; check live menu price."
        ]
      ]
    },
    {
      "name": "Main courses",
      "items": [
        [
          "Tuscany Chicken Panini",
          1695,
          "sandwich",
          "Chicken panini in Tuscan sauce."
        ],
        [
          "Spicy Fettuccine Pasta",
          1895,
          "pasta",
          "Creamy chicken fettuccine with peppers."
        ],
        [
          "Fettuccine Alfredo Pasta",
          1975,
          "pasta",
          "Grilled chicken Alfredo fettuccine."
        ],
        [
          "Penne Arabiata Pasta",
          1875,
          "pasta",
          "Tomato penne with grilled chicken."
        ],
        [
          "Chicken Parmigiana",
          2345,
          "chicken",
          "Breaded chicken with tomato and cheese."
        ],
        [
          "California Chicken",
          1495,
          "pizza",
          "Chicken flatbread with avocado and greens."
        ]
      ]
    },
    {
      "name": "Desserts",
      "items": [
        [
          "Chocolate Fudge Brownie Skillet",
          1375,
          "brownie",
          "Chocolate fudge brownie on a skillet."
        ],
        [
          "Cheese Cake Slice",
          1145,
          "cheesecake",
          "Cheesecake slice."
        ],
        [
          "Tres Leches Cake Slice",
          1395,
          "cake",
          "Three-milk cake."
        ]
      ]
    },
    {
      "name": "Drinks",
      "items": [
        [
          "Tuscany Mint Margarita",
          725,
          "lemonade",
          "Mint-based house beverage."
        ],
        [
          "Peach Iced Tea",
          695,
          "drink",
          "Peach iced tea."
        ],
        [
          "Cappuccino",
          895,
          "coffee",
          "Espresso with steamed milk."
        ]
      ]
    }
  ]
},
{
  "id": "asian-wok",
  "name": "Asian Wok",
  "monogram": "AW",
  "tag": "Pan-Asian · Chinese · Thai",
  "area": "F-11 Markaz, Islamabad",
  "address": "Aura Square, F-11 Markaz, Islamabad, Pakistan",
  "site": "https://www.foodpanda.pk/restaurant/wy4q/asian-wok-f-11",
  "logo": null,
  "summary": "Dumplings, soups, wok dishes and sides from the F-11 branch listing.",
  "sources": [
    "https://www.foodpanda.pk/restaurant/wy4q/asian-wok-f-11"
  ],
  "sections": [
    {
      "name": "Starters",
      "items": [
        [
          "Chinese Spring Rolls (6 Pcs)",
          2195,
          "fried",
          "Chicken and vegetable spring rolls."
        ],
        [
          "Steamed Chicken Dumplings (8 Pcs)",
          2275,
          "dumplings",
          "Steamed chicken-filled dumplings."
        ],
        [
          "Fried Wonton (8 Pcs)",
          2895,
          "dumplings",
          "Crispy wontons with savory filling."
        ],
        [
          "Chilli Wings (8 Pcs)",
          2475,
          "chicken",
          "Spicy wok-fried chicken wings."
        ],
        [
          "Asian Wok Special Soup",
          2445,
          "soup",
          "Thick soup with chicken and prawns, listed from this price."
        ],
        [
          "Hot & Sour Soup",
          2175,
          "soup",
          "Hot and sour chicken soup, listed from this price."
        ]
      ]
    },
    {
      "name": "Main courses",
      "items": [
        [
          "Kung Pao Chicken",
          3195,
          "chicken",
          "Chicken with red chillies and peanuts."
        ],
        [
          "Chicken Manchurian",
          3195,
          "chicken",
          "Spicy tomato-sauce chicken."
        ],
        [
          "Mongolian Chicken",
          3195,
          "chicken",
          "Chicken with vegetables and Mongolian seasoning."
        ],
        [
          "Chicken in Garlic Sauce",
          3195,
          "chicken",
          "Garlic-seasoned chicken and vegetables."
        ]
      ]
    },
    {
      "name": "Sides",
      "items": [
        [
          "Masala Fries",
          1025,
          "fries",
          "Spiced fries, listed from this price."
        ],
        [
          "Cheese Fries",
          1045,
          "fries",
          "Cheesy fries, listed from this price."
        ]
      ]
    }
  ]
}
];

function slug(v) { return v.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }

export const catalogueRestaurants = menus.map(r => ({
  ...r,
  sections:r.sections.map((s, si) => ({...s, items:s.items.map((item,i) => ({
    id:`catalogue-${r.id}-${slug(item[0])}-${si}-${i}`,
    name:item[0], price:item[1],
    image:curatedDishPhoto(r.id, item[0]) || verifiedMenuPhotos[r.id]?.[item[0]] || sampleFoodPhoto(item[0], item[2], item[3], s.name).url,
    fallback:sampleFoodPhoto(item[0], item[2], item[3], s.name).url,
    photoKind:!curatedDishPhoto(r.id, item[0]) && verifiedMenuPhotos[r.id]?.[item[0]] ? 'Published menu photo' : 'Illustrative dish photo',
    description:item[3] || '', category:s.name,
    restaurantId:r.id, restaurantName:r.name, restaurantLocation:r.area,
    publishedMenuUrl:r.site,
  }))}))
}));
export const catalogueDishes = catalogueRestaurants.flatMap(r => r.sections.flatMap(s => s.items));


// DISHDIVE VIDEO PHOTO AUDIT PATCH START
// Exact-category local picture corrections; no MongoDB changes.
for (const restaurant of catalogueRestaurants) {
  for (const section of restaurant.sections) {
    for (const item of section.items) {
      const corrected = videoCheckedFoodPhoto(restaurant.id, item.name, section.name, item.description);
      if (corrected) {
        item.image = corrected;
        item.fallback = corrected;
        item.photoKind = 'Illustrative dish photo';
      }
    }
  }
}
// DISHDIVE VIDEO PHOTO AUDIT PATCH END
