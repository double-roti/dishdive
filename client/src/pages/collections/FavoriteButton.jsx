import { useEffect, useState } from 'react';
import api from '../../api/axios';
import {
  loadCollections,
  subscribeCollections,
  updateCachedFavorites,
} from './collectionsStore';

export default function FavoriteButton({ dishId, onChange, refreshKey = 0 }) {
  const [isFavorited, setIsFavorited] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    function syncFromList(list) {
      if (!active) return;
      const fav = list.find((c) => c.isDefaultFavorites);
      setIsFavorited(
        Boolean(fav?.dishes?.some((d) => String(d._id || d) === String(dishId)))
      );
    }

    loadCollections(refreshKey > 0).then(syncFromList);
    const unsub = subscribeCollections(syncFromList);
    return () => {
      active = false;
      unsub();
    };
  }, [dishId, refreshKey]);

  async function handleToggle(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!dishId || loading) return;
    setLoading(true);
    try {
      const res = await api.post('/collections/favorites/toggle', { dishId });
      setIsFavorited(res.data.isFavorited);
      if (res.data.collection) updateCachedFavorites(res.data.collection);
      else await loadCollections(true);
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
      className={`dd-icon-btn ${isFavorited ? 'is-favorited' : ''}`}
      onClick={handleToggle}
      disabled={loading}
      aria-label={isFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
      title={isFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
    >
      {isFavorited ? '★' : '☆'}
    </button>
  );
}