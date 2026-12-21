import { Link } from 'react-router-dom';
import {
  dishPhoto,
  imageFallback,
  priceText,
} from '../pages/discovery/dishHelpers';
import FavoriteButton from '../pages/collections/FavoriteButton';
import DishListMenu from '../pages/collections/DishListMenu';

export default function DishCard({ dish, selected = false, onToggleCompare }) {
  const restaurantName = dish.restaurantName || dish.restaurant?.name || '';
  const restaurantLocation =
    dish.restaurantLocation || dish.restaurant?.location || '';

  const ratingLabel =
    dish.reviewCount > 0
      ? `★ ${Number(dish.avgRating).toFixed(1)} (${dish.reviewCount})`
      : dish.avgRating > 0
      ? `★ ${Number(dish.avgRating).toFixed(1)}`
      : 'No reviews yet';

  return (
    <article className="dd-food-card">
      <div className="dd-food-card-media">
        <Link to={`/dishes/${dish._id}`} aria-label={`View ${dish.name}`}>
          <img
            src={dishPhoto(dish)}
            onError={imageFallback}
            alt={dish.name}
            loading="lazy"
          />
        </Link>
        <div className="dd-food-card-quick">
          <FavoriteButton dishId={dish._id} />
          <DishListMenu dishId={dish._id} />
        </div>
      </div>

      <div className="dd-food-card-body">
        <div className="dd-food-card-meta">
          <span className="dd-pill">{dish.category || 'Dish'}</span>
          <strong>{priceText(dish.price, dish.tags)}</strong>
        </div>

        <h3>
          <Link to={`/dishes/${dish._id}`}>{dish.name}</Link>
        </h3>

        <p className="dd-food-card-where">
          {restaurantName}
          {restaurantLocation ? ` · ${restaurantLocation}` : ''}
        </p>

        {dish.description && (
          <p className="dd-food-card-desc">{dish.description}</p>
        )}

        {dish.reviewMentions?.length > 0 && (
          <p className="dd-food-card-desc">
            <em>Reviewers mention: {dish.reviewMentions.join(", ")}</em>
          </p>
        )}

        <div className="dd-food-card-rating">
          <span>{ratingLabel}</span>
          {dish.cuisine && <span>{dish.cuisine}</span>}
        </div>

        <div className="dd-food-card-actions">
          <Link className="dd-btn-solid" to={`/dishes/${dish._id}`}>
            View Dish →
          </Link>
          {onToggleCompare && (
            <label className={`dd-compare-pill ${selected ? 'is-selected' : ''}`}>
              <input
                type="checkbox"
                checked={selected}
                onChange={() => onToggleCompare(dish._id)}
              />
              {selected ? 'Selected' : 'Compare'}
            </label>
          )}
        </div>
      </div>
    </article>
  );
}