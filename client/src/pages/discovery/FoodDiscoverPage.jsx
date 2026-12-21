import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../axios';
import { searchErrorMessage } from '../../context/authHelpers';
import DishCard from '../../components/DishCard';
import { siteAverageRating, weightedRating } from './dishHelpers';

const COMPARE_KEY = 'dishdive.compare.ids';
const AI_EXAMPLES = [
  'Spicy cheesy burger under Rs. 1000',
  'Creamy chicken pasta',
  'Warm chocolate dessert',
  'Desi biryani or BBQ',
];

function readCompareIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]');
    return Array.isArray(raw) ? raw.slice(0, 3) : [];
  } catch {
    return [];
  }
}

function matchesAny(dish, regex) {
  const hay = [
    dish.name,
    dish.description,
    dish.category,
    dish.cuisine,
    ...(dish.tags || []),
  ]
    .join(' ')
    .toLowerCase();
  return regex.test(hay);
}

export default function FoodDiscoverPage() {
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Embedded AI Craving Search (calls Ayaan's /api/ai-search route)
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState(null);

  // Browse filters
  const [search, setSearch] = useState('');
  const [cuisine, setCuisine] = useState('all');
  const [category, setCategory] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('rating');

  // Compare selection
  const [selected, setSelected] = useState(readCompareIds);
  const [compareNotice, setCompareNotice] = useState('');

  useEffect(() => {
    localStorage.setItem(COMPARE_KEY, JSON.stringify(selected));
  }, [selected]);

  useEffect(() => {
    setLoading(true);
    api
      .get('/dishes')
      .then((res) => setDishes(res.data.dishes || []))
      .catch(() =>
        setLoadError('Could not load dishes. Make sure the backend server is running.')
      )
      .finally(() => setLoading(false));
  }, []);

  function toggleCompare(id) {
    setCompareNotice('');
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        setCompareNotice('You can compare up to 3 dishes at a time.');
        return prev;
      }
      return [...prev, id];
    });
  }

  async function runAiSearch(text) {
    const q = (text ?? aiQuery).trim();
    if (!q) return;
    setAiQuery(q);
    setAiError('');
    setAiResult(null);
    setAiLoading(true);
    try {
      const res = await api.post('/ai-search', { query: q });
      setAiResult(res.data);
    } catch (err) {
      setAiError(searchErrorMessage(err));
    } finally {
      setAiLoading(false);
    }
  }

  const cuisines = useMemo(
    () => [...new Set(dishes.map((d) => d.cuisine).filter(Boolean))].sort(),
    [dishes]
  );

  const categories = useMemo(
    () => [...new Set(dishes.map((d) => d.category).filter(Boolean))].sort(),
    [dishes]
  );

  const shelves = useMemo(() => {
    // Weighted rating: a single 5-star review cannot beat a dish with many reviews and a high average.
    const siteAvg = siteAverageRating(dishes);
    const byTop = (arr) =>
      [...arr].sort(
        (a, b) =>
          weightedRating(b, siteAvg) - weightedRating(a, siteAvg) ||
          (b.reviewCount || 0) - (a.reviewCount || 0)
      );

    const defs = [
      {
        id: 'top-rated',
        eyebrow: 'CROWD FAVORITES',
        title: 'Top Rated Dishes',
        // Only dishes with real reviews qualify: an average without any reviews behind it is not a rating.
        items: byTop(dishes.filter((d) => (d.reviewCount || 0) > 0 && (d.avgRating || 0) > 0)).slice(0, 4),
      },
      {
        id: 'burgers',
        eyebrow: 'SMASHED & CRISPY',
        title: 'Top Burgers & Sandwiches',
        items: byTop(
          dishes.filter((d) => matchesAny(d, /\bburger|smash|zinger|panini|sandwich\b/))
        ).slice(0, 4),
      },
      {
        id: 'pasta',
        eyebrow: 'CREAMY & CHEESY',
        title: 'Best Pastas & Italian',
        items: byTop(
          dishes.filter((d) =>
            matchesAny(d, /\bpasta|alfredo|fettuccine|penne|lasagna|spaghetti|parmesan\b/)
          )
        ).slice(0, 4),
      },
      {
        id: 'desi-asian',
        eyebrow: 'BOLD FLAVORS',
        title: 'Desi, Biryani & Pan-Asian Picks',
        items: byTop(
          dishes.filter((d) =>
            matchesAny(
              d,
              /\bbiryani|karahi|ramen|bbq|seekh|dumpling|wonton|kung pao|manchurian|mongolian|soup|asian\b/
            )
          )
        ).slice(0, 4),
      },
      {
        id: 'desserts',
        eyebrow: 'SWEET CRAVINGS',
        title: 'Best Brownies, Cakes & Desserts',
        items: byTop(
          dishes.filter((d) =>
            matchesAny(d, /\bdessert|brownie|cake|cheesecake|tiramisu|waffle|pastry|lava\b/)
          )
        ).slice(0, 4),
      },
    ];

    return defs.filter((s) => s.items.length > 0);
  }, [dishes]);

  const isFiltering =
    Boolean(search.trim()) ||
    cuisine !== 'all' ||
    category !== 'all' ||
    Boolean(maxPrice);

  const filteredDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const cap = maxPrice !== '' ? Number(maxPrice) : null;

    const list = dishes.filter((d) => {
      if (cuisine !== 'all' && d.cuisine !== cuisine) return false;
      if (category !== 'all' && d.category !== category) return false;
      if (cap !== null && Number.isFinite(cap) && (d.price || 0) > cap) return false;
      if (q) {
        const hay = [
          d.name,
          d.description,
          d.restaurantName,
          d.cuisine,
          d.category,
          ...(d.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'rating') {
      const siteAvg = siteAverageRating(dishes);
      list.sort((a, b) => weightedRating(b, siteAvg) - weightedRating(a, siteAvg));
    } else if (sort === 'low') {
      list.sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
    } else if (sort === 'high') {
      list.sort((a, b) => (b.price || 0) - (a.price || 0));
    }
    return list;
  }, [dishes, search, cuisine, category, maxPrice, sort]);

  return (
    <main className="dd-discover-page">
      <section className="dd-hero-banner">
        <span className="dd-eyebrow">DISCOVER FOOD, NOT RESTAURANTS</span>
        <h1>What are you craving right now?</h1>

        <form
          className="dd-ai-bar"
          onSubmit={(e) => {
            e.preventDefault();
            runAiSearch();
          }}
        >
          <input
            type="search"
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            maxLength={300}
            placeholder="Search for a dish or craving…"
            aria-label="Search for a dish"
          />
          <button type="submit" className="dd-btn-solid" disabled={aiLoading}>
            {aiLoading ? 'Searching…' : 'Search'}
          </button>
          {aiResult && (
            <button
              type="button"
              className="dd-btn-outline"
              onClick={() => {
                setAiResult(null);
                setAiQuery('');
                setAiError('');
              }}
            >
              Clear
            </button>
          )}
        </form>

        <div className="dd-ai-chips">
          {AI_EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              className="dd-chip-btn"
              disabled={aiLoading}
              onClick={() => runAiSearch(ex)}
            >
              {ex}
            </button>
          ))}
        </div>

        {aiError && <p className="dd-inline-alert">{aiError}</p>}
      </section>

      {aiResult && (
        <section className="dd-shelf dd-ai-results-box">
          <div className="dd-shelf-head">
            <div>
              <span className="dd-eyebrow">YOUR MATCHES</span>
              <h2>
                {aiResult.foodRelated === false
                  ? 'No match found'
                  : `${aiResult.count} matching dish${aiResult.count === 1 ? '' : 'es'} for "${aiResult.query}"`}
              </h2>
            </div>
            <button
              type="button"
              className="dd-btn-outline"
              onClick={() => setAiResult(null)}
            >
              Dismiss results
            </button>
          </div>

          {aiResult.foodRelated === false || aiResult.count === 0 ? (
            <p className="dd-muted-note">{aiResult.message}</p>
          ) : (
            <div className="dd-cards-grid">
              {aiResult.dishes.map((dish) => (
                <DishCard
                  key={dish._id}
                  dish={dish}
                  selected={selected.includes(dish._id)}
                  onToggleCompare={toggleCompare}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {loading && <p className="dd-state-box">Loading dishes from DishDive…</p>}
      {loadError && <p className="dd-inline-alert">{loadError}</p>}

      {!loading && !loadError && !isFiltering && (
        <div className="dd-shelves">
          {shelves.map((shelf) => (
            <section className="dd-shelf" key={shelf.id}>
              <div className="dd-shelf-head">
                <div>
                  <span className="dd-eyebrow">{shelf.eyebrow}</span>
                  <h2>{shelf.title}</h2>
                </div>
                <a href="#all-dishes" className="dd-text-action">
                  Browse all dishes ↓
                </a>
              </div>
              <div className="dd-cards-grid">
                {shelf.items.map((dish) => (
                  <DishCard
                    key={dish._id}
                    dish={dish}
                    selected={selected.includes(dish._id)}
                    onToggleCompare={toggleCompare}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {!loading && !loadError && (
        <section id="all-dishes" className="dd-all-section">
          <div className="dd-shelf-head">
            <div>
              <span className="dd-eyebrow">EXPLORE EVERY PLATE</span>
              <h2>All Dishes ({filteredDishes.length})</h2>
            </div>
            {isFiltering && (
              <button
                type="button"
                className="dd-btn-outline"
                onClick={() => {
                  setSearch('');
                  setCuisine('all');
                  setCategory('all');
                  setMaxPrice('');
                }}
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="dd-filter-bar">
            <input
              type="search"
              placeholder="Filter by dish name, ingredient, or restaurant…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
              <option value="all">All cuisines</option>
              {cuisines.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              placeholder="Max price (Rs.)"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="rating">Highest rated</option>
              <option value="low">Lowest price</option>
              <option value="high">Highest price</option>
            </select>
          </div>

          {compareNotice && <p className="dd-inline-alert">{compareNotice}</p>}

          {filteredDishes.length === 0 ? (
            <p className="dd-state-box">No dishes match those filters. Try clearing a filter.</p>
          ) : (
            <div className="dd-cards-grid">
              {filteredDishes.map((dish) => (
                <DishCard
                  key={dish._id}
                  dish={dish}
                  selected={selected.includes(dish._id)}
                  onToggleCompare={toggleCompare}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {selected.length > 0 && (
        <aside className="dd-compare-floating" role="status">
          <div>
            <strong>{selected.length} / 3 dishes selected</strong>
            <span>
              {selected.length < 2
                ? 'Pick 1 more dish to compare side by side'
                : 'Ready to compare'}
            </span>
          </div>
          <div className="dd-compare-floating-actions">
            <button
              type="button"
              className="dd-btn-outline"
              onClick={() => setSelected([])}
            >
              Clear
            </button>
            {selected.length >= 2 ? (
              <Link
                className="dd-btn-solid"
                to={`/compare?ids=${selected.join(',')}`}
              >
                Compare Dishes →
              </Link>
            ) : (
              <button type="button" className="dd-btn-solid" disabled>
                Compare Dishes →
              </button>
            )}
          </div>
        </aside>
      )}
    </main>
  );
}