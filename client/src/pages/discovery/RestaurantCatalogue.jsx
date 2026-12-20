
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../axios';
import { dishPhoto, imageFallback, priceText } from './dishHelpers';
import './discovery.css';

export default function RestaurantCatalogue() {
  const [dishes, setDishes] = useState([]);
  const [selected, setSelected] = useState('All restaurants');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dishes')
      .then(res => setDishes(res.data.dishes || []))
      .catch(() => setError('Could not load restaurant menus.'))
      .finally(() => setLoading(false));
  }, []);

  const restaurants = {};

  dishes.forEach(dish => {
    const name = dish.restaurantName || 'Unknown restaurant';

    if (!restaurants[name]) {
      restaurants[name] = [];
    }

    restaurants[name].push(dish);
  });

  const names = Object.keys(restaurants).sort();

  const visibleNames = selected === 'All restaurants'
    ? names
    : names.filter(name => name === selected);

  return (
    <main className="dd-page">

      <section className="dd-section-head">
        <div>
          <h1>Restaurant Catalogue</h1>
          <p>Explore restaurant menus and discover their dishes.</p>
        </div>
      </section>

      <label>
        Choose a restaurant:{' '}
        <select
          value={selected}
          onChange={e => setSelected(e.target.value)}
        >
          <option>All restaurants</option>

          {names.map(name => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>

      {loading && <p>Loading menus...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && names.length === 0 && (
        <p>No restaurant dishes are available yet.</p>
      )}

      {visibleNames.map(name => (
        <section key={name} style={{ marginTop: 40 }}>

          <h2>{name}</h2>
          <p>{restaurants[name][0].restaurantLocation}</p>
          <p>{restaurants[name].length} dishes available</p>

          <div className="dd-dish-grid">
            {restaurants[name].map(dish => (
              <article className="dd-dish-card" key={dish._id}>

                <Link to={`/dishes/${dish._id}`}>
                  <img
                    className="dd-card-image"
                    src={dishPhoto(dish)}
                    onError={imageFallback}
                    alt={dish.name}
                    loading="lazy"
                  />
                </Link>

                <div className="dd-card-content">
                  <h3>{dish.name}</h3>
                  <p>{dish.category} · {dish.cuisine}</p>
                  <p>{dish.description}</p>
                  <h3>{priceText(dish.price)}</h3>

                  <Link
                    className="dd-btn dd-btn-primary"
                    to={`/dishes/${dish._id}`}
                  >
                    View Dish Details
                  </Link>
                </div>

              </article>
            ))}
          </div>

        </section>
      ))}
    </main>
  );
}
