import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../axios';
import DishCard from '../../components/DishCard';
import './discovery.css';

const emptyFilters = {
  search: '', category: '', cuisine: '', location: '',
  taste: '', spiceLevel: '', maxPrice: '', sort: ''
};

export default function DiscoverPage() {
  const [dishes, setDishes] = useState([]);
  const [options, setOptions] = useState({ categories: [], cuisines: [], locations: [], tastes: [] });
  const [filters, setFilters] = useState(emptyFilters);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadDishes(nextFilters) {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/dishes', { params: nextFilters });
      setDishes(response.data.dishes || []);
    } catch {
      setError('Could not load dishes. Please check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDishes(emptyFilters);
    api.get('/dishes/meta')
      .then(response => setOptions(response.data))
      .catch(() => {});
  }, []);

  function changeFilter(event) {
    setFilters(current => ({ ...current, [event.target.name]: event.target.value }));
  }

  function toggleCompare(id) {
    if (selected.includes(id)) {
      setSelected(current => current.filter(item => item !== id));
      setNotice('');
    } else if (selected.length < 3) {
      setSelected(current => [...current, id]);
      setNotice('');
    } else {
      setNotice('You can compare a maximum of three dishes.');
    }
  }

  function submitSearch(event) {
    event.preventDefault();
    loadDishes(filters);
  }

  function resetSearch() {
    setFilters(emptyFilters);
    loadDishes(emptyFilters);
  }

  return (
    <main className="dd-page">
      <section className="dd-hero">
        <div>
          <p className="dd-eyebrow">GOOD FOOD STARTS HERE</p>
          <h1>Find food worth<br />craving.</h1>
          <p className="dd-hero-copy">Discover the dish first. Browse photos, compare prices and find what you're actually in the mood to eat.</p>
        </div>
        <div className="dd-hero-panel" aria-label="Food discovery highlight">
          <span className="dd-hero-panel-icon" aria-hidden="true">✳</span>
          <strong>Something delicious is waiting.</strong>
          <span>One craving. Plenty of possibilities.</span>
        </div>
      </section>

      <section className="dd-section-head">
        <div>
          <p className="dd-eyebrow">THE DISCOVERY FEED</p>
          <h2>Explore dishes</h2>
        </div>
        <p>Find your favorites without opening ten menus.</p>
      </section>

      <div className="dd-discovery-layout">
        <aside className="dd-filter-panel">
          <div className="dd-filter-heading">
            <h3>Find your food</h3>
            <p>Search and narrow down your choices.</p>
          </div>
          <form onSubmit={submitSearch} className="dd-filter-form">
            <label className="dd-field">
              <span>What are you craving?</span>
              <input name="search" value={filters.search} onChange={changeFilter} placeholder="Pasta, burger, biryani..." />
            </label>
            <label className="dd-field">
              <span>Category</span>
              <select name="category" value={filters.category} onChange={changeFilter}>
                <option value="">All categories</option>
                {options.categories.map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="dd-field">
              <span>Cuisine</span>
              <select name="cuisine" value={filters.cuisine} onChange={changeFilter}>
                <option value="">All cuisines</option>
                {options.cuisines.map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="dd-field">
              <span>Location</span>
              <select name="location" value={filters.location} onChange={changeFilter}>
                <option value="">All locations</option>
                {options.locations.map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="dd-field">
              <span>Taste</span>
              <select name="taste" value={filters.taste} onChange={changeFilter}>
                <option value="">All taste tags</option>
                {options.tastes.map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="dd-field">
              <span>Spice level</span>
              <select name="spiceLevel" value={filters.spiceLevel} onChange={changeFilter}>
                <option value="">Any spice level</option>
                {['mild', 'medium', 'spicy', 'extra-spicy'].map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="dd-field">
              <span>Maximum price (Rs.)</span>
              <input type="number" name="maxPrice" min="0" value={filters.maxPrice} onChange={changeFilter} placeholder="1500" />
            </label>
            <label className="dd-field">
              <span>Sort by</span>
              <select name="sort" value={filters.sort} onChange={changeFilter}>
                <option value="">Newest first</option>
                <option value="priceLow">Lowest price</option>
                <option value="priceHigh">Highest price</option>
                <option value="rating">Highest rating</option>
              </select>
            </label>
            <button type="submit" className="dd-btn dd-btn-primary dd-search-btn">Search dishes <span aria-hidden="true">→</span></button>
            <button type="button" className="dd-btn dd-btn-clear" onClick={resetSearch}>Clear filters</button>
          </form>
        </aside>

        <section className="dd-results" aria-label="Dish search results">
          <div className="dd-results-head">
            <div>
              <h3>Today's finds</h3>
              <p>{loading ? 'Loading dishes...' : `${dishes.length} dishes found`}</p>
            </div>
            <span className="dd-results-note">Photos · Prices · Reviews</span>
          </div>

          {notice && <p className="dd-message" role="status">{notice}</p>}
          {loading && <p className="dd-message" role="status">Loading dishes...</p>}
          {error && <p className="dd-message" role="alert">{error}</p>}
          {!loading && !error && dishes.length === 0 && (
            <div className="dd-empty-state">
              <h3>No dishes found</h3>
              <p>Try a different craving or clear the filters.</p>
            </div>
          )}
          {!loading && !error && <div className="dd-dish-grid">
            {dishes.map(dish => <DishCard
              key={dish._id}
              dish={dish}
              selected={selected.includes(dish._id)}
              onToggleCompare={toggleCompare}
            />)}
          </div>}
        </section>
      </div>

      {selected.length > 0 && (
        <div className="dd-compare-tray" role="status">
          <div>
            <strong>{selected.length} of 3 selected</strong>
            <span>Select at least two dishes to compare.</span>
          </div>
          <div className="dd-compare-tray-actions">
            <button type="button" className="dd-btn dd-btn-light" onClick={() => { setSelected([]); setNotice(''); }}>Clear selection</button>
            {selected.length >= 2 ? (
              <Link className="dd-btn dd-btn-primary" to={`/compare?ids=${selected.join(',')}`}>Compare dishes →</Link>
            ) : (
              <button type="button" className="dd-btn dd-btn-primary" disabled>Compare dishes →</button>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
