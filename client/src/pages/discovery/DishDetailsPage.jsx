import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../axios';
import {
  dishPhoto,
  imageFallback,
  isDemoPhoto,
  priceText,
  ratingText,
} from './dishHelpers';
import FavoriteButton from '../collections/FavoriteButton';
import DishListMenu from '../collections/DishListMenu';
import DishReviews from '../reviews/DishReviews';
import './discovery.css';

export default function DishDetailsPage() {
  const { id } = useParams();
  const [dish, setDish] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/dishes/${id}`)
      .then((response) => setDish(response.data.dish))
      .catch(() => setError('Dish not found. Check that the backend is running.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <main className="dd-page dd-page-state">Loading dish details...</main>;
  if (error) {
    return (
      <main className="dd-page dd-page-state" role="alert">
        <p>{error}</p>
        <Link className="dd-back-link" to="/">← Back to discovery</Link>
      </main>
    );
  }
  if (!dish) return <main className="dd-page dd-page-state">Dish not found.</main>;

  return (
    <main className="dd-page dd-detail-page">
      <Link className="dd-back-link" to="/">← Back to discovery</Link>

      <div className="dd-detail-grid">
        <section className="dd-detail-image-box">
          <img
            className="dd-detail-main-image"
            src={dishPhoto(dish)}
            onError={imageFallback}
            alt={dish.name}
          />
          {isDemoPhoto(dish) && (
            <p className="dd-photo-disclaimer">
              Illustrative food photograph for preview.
            </p>
          )}
        </section>

        <section className="dd-detail-content">
          <div className="dd-detail-top-row">
            <div>
              <p className="dd-eyebrow">DISCOVER THE DISH</p>
              <p className="dd-detail-type">
                {dish.category} · {dish.cuisine}
              </p>
            </div>
            <div className="dd-detail-save-actions">
              <FavoriteButton dishId={dish._id} />
              <DishListMenu dishId={dish._id} />
            </div>
          </div>

          <h1>{dish.name}</h1>
          <p className="dd-detail-description">
            {dish.description || 'No description available yet.'}
          </p>

          <div className="dd-detail-price-row">
            <strong>{priceText(dish.price, dish.tags)}</strong>
            <span>★ {ratingText(dish.avgRating, dish.reviewCount)}</span>
          </div>

          <div className="dd-detail-divider" />

          <h2>Where to find it</h2>
          <p className="dd-detail-restaurant">{dish.restaurantName}</p>
          <p className="dd-detail-address">
            {dish.restaurantLocation || 'Location not specified'}
          </p>
          {dish.restaurantAddress && (
            <p className="dd-detail-address">{dish.restaurantAddress}</p>
          )}

          <div className="dd-detail-divider" />

          <h2>Dish details</h2>
          <div className="dd-attribute-grid">
            <div>
              <span>Cuisine</span>
              <strong>{dish.cuisine || 'Not specified'}</strong>
            </div>
            <div>
              <span>Category</span>
              <strong>{dish.category || 'Not specified'}</strong>
            </div>
            <div>
              <span>Spice level</span>
              <strong>{dish.spiceLevel || 'Not specified'}</strong>
            </div>
            <div>
              <span>Taste tags</span>
              <strong>{dish.tags?.join(', ') || 'None yet'}</strong>
            </div>
          </div>
        </section>
      </div>

      <section className="dd-detail-reviews-wrap dd-container">
        <DishReviews
          dishId={dish._id}
          onStatsChange={(stats) =>
            setDish((prev) => (prev ? { ...prev, ...stats } : prev))
          }
        />
      </section>
    </main>
  );
}