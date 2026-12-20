import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../axios';
import { dishPhoto, imageFallback, isDemoPhoto, priceText, ratingText } from './dishHelpers';
import './discovery.css';

export default function ComparePage() {
  const [params] = useSearchParams();
  const ids = params.get('ids') || '';
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (ids.split(',').filter(Boolean).length < 2) {
      setError('Select at least two dishes from the discovery page to start a comparison.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api.get('/dishes/compare', { params: { ids } })
      .then(response => setDishes(response.data.dishes || []))
      .catch(() => setError('Could not compare the selected dishes.'))
      .finally(() => setLoading(false));
  }, [ids]);

  if (loading) return <main className="dd-page dd-page-state">Loading comparison...</main>;
  if (error) return <main className="dd-page dd-page-state"><h1>Compare dishes</h1><p role="alert">{error}</p><Link className="dd-back-link" to="/discover">← Back to discovery</Link></main>;

  const rows = [
    ['Restaurant', dish => dish.restaurantName],
    ['Price', dish => priceText(dish.price)],
    ['Rating', dish => ratingText(dish.avgRating, dish.reviewCount)],
    ['Cuisine', dish => dish.cuisine || 'Not specified'],
    ['Category', dish => dish.category || 'Not specified'],
    ['Location', dish => dish.restaurantLocation || 'Not specified'],
    ['Spice level', dish => dish.spiceLevel || 'Not specified'],
    ['Taste tags', dish => dish.tags?.join(', ') || 'None']
  ];

  return (
    <main className="dd-page dd-comparison-page">
      <Link className="dd-back-link" to="/discover">← Back to discovery</Link>
      <p className="dd-eyebrow">MAKE YOUR CHOICE</p>
      <h1>Compare your cravings.</h1>
      <p className="dd-intro-copy">Your selected dishes, side by side. Compare prices, ratings and flavors without switching tabs.</p>

      <div className="dd-comparison-scroll" role="region" tabIndex="0" aria-label="Side-by-side dish comparison">
        <table className="dd-comparison-table">
          <thead>
            <tr>
              <th scope="col" className="dd-label-column">Dishes</th>
              {dishes.map(dish => <th key={dish._id} scope="col">
                <img src={dishPhoto(dish)} onError={imageFallback} alt={dish.name} />
                <span className="dd-comparison-title">{dish.name}</span>
                {isDemoPhoto(dish) && <small>Sample photograph</small>}
              </th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => <tr key={label}>
              <th scope="row">{label}</th>
              {dishes.map(dish => <td key={dish._id}>{value(dish)}</td>)}
            </tr>)}
            <tr>
              <th scope="row">More</th>
              {dishes.map(dish => <td key={dish._id}><Link className="dd-text-link" to={`/dishes/${dish._id}`}>View details ↗</Link></td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="dd-comparison-footnote">Dish details and prices come from DISHDIVE's database; sample photographs are only for layout preview.</p>
    </main>
  );
}
