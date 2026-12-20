import { useEffect, useState } from 'react';
import api from '../../api/axios';

// Drag-and-drop usage anywhere in the app:
// <FavoriteButton dishId={dish._id} />
export default function FavoriteButton({ dishId, onChange, refreshKey = 0 }) {
  const [isFavorited, setIsFavorited] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function checkFavorite() {
      try {
        const res = await api.get('/collections');
        const favList = res.data.find((c) => c.isDefaultFavorites);
        if (!ignore && favList) {
          setIsFavorited(favList.dishes.some((d) => (d._id || d) === dishId));
        }
      } catch (err) {
        console.error('Could not check favorite status:', err);
      }
    }

    checkFavorite();
    return () => {
      ignore = true;
    };
  }, [dishId, refreshKey]);

  async function handleToggle(e) {
    e.stopPropagation(); // prevents triggering parent card clicks
    setLoading(true);
    try {
      const res = await api.post('/collections/favorites/toggle', { dishId });
      setIsFavorited(res.data.isFavorited);
      if (onChange) onChange();
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      title={isFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
    >
      {isFavorited ? '★' : '☆'}
    </button>
  );
}