import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import UnifiedComparePage from './UnifiedComparePage';
import { readCatalogueSelection } from './catalogueSelection';
import api from '../../axios';
import {
  dishPhoto,
  imageFallback,
  isDemoPhoto,
  priceText,
  ratingText,
} from './dishHelpers';
import './discovery.css';

const COMPARE_KEY = 'dishdive.compare.ids';

function readSavedIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]');
    return Array.isArray(raw) ? raw.join(',') : '';
  } catch {
    return '';
  }
}

function DatabaseComparePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const ids = params.get('ids') || readSavedIds();
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (ids.split(',').filter(Boolean).length < 2) {
      setError('Select at least two dishes from Discover to start a comparison.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api
      .get('/dishes/compare', { params: { ids } })
      .then((response) => setDishes(response.data.dishes || []))
      .catch(() => setError('Could not compare the selected dishes.'))
      .finally(() => setLoading(false));
  }, [ids]);

  function clearComparison() {
    localStorage.setItem(COMPARE_KEY, '[]');
    setDishes([]);
    setError('Selection cleared. Pick two or three dishes from Discover to compare.');
    navigate('/compare', { replace: true });
  }

  if (loading) return <main className="dd-page dd-page-state">Loading comparison...</main>;
  if (error) {
    return (
      <main className="dd-page dd-page-state">
        <h1>Compare dishes</h1>
        <p role="alert">{error}</p>
        <Link className="dd-back-link" to="/">← Back to discovery</Link>
      </main>
    );
  }

  const rows = [
    ['Restaurant', (dish) => dish.restaurantName],
    ['Price', (dish) => priceText(dish.price, dish.tags)],
    ['Rating', (dish) => ratingText(dish.avgRating, dish.reviewCount)],
    ['Cuisine', (dish) => dish.cuisine || 'Not specified'],
    ['Category', (dish) => dish.category || 'Not specified'],
    ['Location', (dish) => dish.restaurantLocation || 'Not specified'],
    ['Spice level', (dish) => dish.spiceLevel || 'Not specified'],
    ['Taste tags', (dish) => dish.tags?.join(', ') || 'None'],
  ];

  return (
    <main className="dd-page dd-comparison-page">
      <Link className="dd-back-link" to="/">← Back to discovery</Link>
      <p className="dd-eyebrow">MAKE YOUR CHOICE</p>
      <h1>Compare your cravings.</h1>
      <p className="dd-intro-copy">
        Your selected dishes, side by side. Compare prices, ratings and flavors without switching tabs.
      </p>

      <div className="dd-comparison-scroll" role="region" tabIndex="0" aria-label="Side-by-side dish comparison">
        <table className="dd-comparison-table">
          <thead>
            <tr>
              <th scope="col" className="dd-label-column">Dishes</th>
              {dishes.map((dish) => (
                <th key={dish._id} scope="col">
                  <img src={dishPhoto(dish)} onError={imageFallback} alt={dish.name} />
                  <span className="dd-comparison-title">{dish.name}</span>
                  {isDemoPhoto(dish) && <small>Sample photograph</small>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {dishes.map((dish) => <td key={dish._id}>{value(dish)}</td>)}
              </tr>
            ))}
            <tr>
              <th scope="row">More</th>
              {dishes.map((dish) => (
                <td key={dish._id}>
                  <Link className="dd-text-link" to={`/dishes/${dish._id}`}>
                    View details ↗
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 18 }}>
        <button type="button" className="dd-btn-outline" onClick={clearComparison}>
          Clear comparison
        </button>
      </div>
    </main>
  );
}

// Keep both comparison modes on the same /compare URL:
// - Restaurant Menus: locally selected items from the 159-dish catalogue.
// - Discover (MongoDB): compare actual database dish IDs via ?ids=...
// The source parameter disambiguates the two without altering other routes.
export default function ComparePage() {
  const [params] = useSearchParams();
  const source = params.get('source');
  const hasDatabaseIds = Boolean(params.get('ids'));
  const showCatalogue = source === 'catalogue' ||
    (!hasDatabaseIds && source !== 'database' && readCatalogueSelection().length > 0);

  return showCatalogue ? <UnifiedComparePage /> : <DatabaseComparePage />;
}
