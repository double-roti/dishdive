import { Link } from 'react-router-dom';
import { dishPhoto, imageFallback, isDemoPhoto, priceText, ratingText } from '../pages/discovery/dishHelpers';

export default function DishCard({ dish, selected, onToggleCompare }) {
  return (
    <article className="dd-dish-card">
      <Link className="dd-card-image-link" to={`/dishes/${dish._id}`} aria-label={`View ${dish.name}`}>
        <img className="dd-card-image" src={dishPhoto(dish)} onError={imageFallback} alt={dish.name} loading="lazy" />
        {isDemoPhoto(dish) && <span className="dd-photo-tag">Sample photo</span>}
      </Link>
      <div className="dd-card-content">
        <div className="dd-card-meta">
          <span>{dish.category || 'Dish'}</span>
          <span>{dish.cuisine || 'Cuisine not set'}</span>
        </div>
        <h3><Link to={`/dishes/${dish._id}`}>{dish.name}</Link></h3>
        <p className="dd-card-restaurant">{dish.restaurantName} {dish.restaurantLocation && `· ${dish.restaurantLocation}`}</p>
        <div className="dd-card-facts">
          <strong>{priceText(dish.price)}</strong>
          <span>{ratingText(dish.avgRating, dish.reviewCount)}</span>
        </div>
        <div className="dd-card-actions">
          <Link className="dd-btn dd-btn-primary" to={`/dishes/${dish._id}`}>View details <span aria-hidden="true">↗</span></Link>
          <label className={`dd-compare-checkbox ${selected ? 'dd-is-selected' : ''}`}>
            <input type="checkbox" checked={selected} onChange={() => onToggleCompare(dish._id)} />
            {selected ? 'Selected' : 'Compare'}
          </label>
        </div>
      </div>
    </article>
  );
}
