import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import FavoriteButton from '../collections/FavoriteButton';
import DishListMenu from '../collections/DishListMenu';
import DishReviews from './DishReviews';

export default function DishDetailPreview() {
  const { id } = useParams();
  const [dish, setDish] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDish() {
      try {
        const res = await api.get(`/reviews/dish/${id}`);
        setDish(res.data.dish);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load dish.');
      }
    }
    loadDish();
  }, [id]);

  if (error) return <p><strong>Error:</strong> {error}</p>;
  if (!dish) return <p>Loading dish...</p>;

  return (
    <div>
      <p><Link to="/collections">← Back to My Collections</Link></p>

      <h1>
        {dish.name}{' '}
        <FavoriteButton dishId={dish._id} />{' '}
        <DishListMenu dishId={dish._id} />
      </h1>

      <p>
        <strong>Rs. {dish.price}</strong> | {dish.cuisine} ({dish.category}) | ★ {dish.avgRating} ({dish.reviewCount} reviews)
      </p>
      {dish.restaurant && (
        <p>
          Restaurant: <strong>{dish.restaurant.name}</strong> ({dish.restaurant.location})
        </p>
      )}
      {dish.description && <p>{dish.description}</p>}

      <hr />

      <DishReviews
        dishId={dish._id}
        onStatsChange={(stats) =>
          setDish((prev) => (prev ? { ...prev, ...stats } : prev))
        }
      />
    </div>
  );
}