import { useEffect, useState } from 'react';
import api from '../../api/axios';

// Reusable widget: Aimen can drop <SaveToCollectionButton dishId={dish._id} /> on any Dish page
export default function SaveToCollectionButton({ dishId, onChange, refreshKey = 0 }) {
  const [collections, setCollections] = useState([]);
  const [selectedListId, setSelectedListId] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    async function loadLists() {
      try {
        const res = await api.get('/collections');
        setCollections(res.data);

        const customLists = res.data.filter((c) => !c.isDefaultFavorites);
        if (customLists.length > 0) {
          setSelectedListId((prev) =>
            customLists.some((c) => c._id === prev) ? prev : customLists[0]._id
          );
        } else {
          setSelectedListId('');
        }
      } catch (err) {
        console.error('Failed to load collections:', err);
      }
    }
    loadLists();
  }, [refreshKey]);

  const favList = collections.find((c) => c.isDefaultFavorites);
  const isFavorited = favList
    ? favList.dishes.some((d) => (d._id || d) === dishId)
    : false;

  const customLists = collections.filter((c) => !c.isDefaultFavorites);

  async function handleToggleFavorite() {
    try {
      const res = await api.post('/collections/favorites/toggle', { dishId });
      setStatus(res.data.isFavorited ? 'Added to Favorites' : 'Removed from Favorites');
      // Update local state immediately
      setCollections((prev) =>
        prev.map((c) => (c.isDefaultFavorites ? res.data.collection : c))
      );
      if (onChange) onChange();
    } catch (err) {
      setStatus(err.response?.data?.message || 'Error toggling favorite');
    }
  }

  async function handleAddToList() {
    if (!selectedListId) return;
    try {
      const res = await api.post(`/collections/${selectedListId}/dishes`, { dishId });
      setStatus(`Saved to "${res.data.name}"`);
      if (onChange) onChange();
    } catch (err) {
      setStatus(err.response?.data?.message || 'Error adding to list');
    }
  }

  return (
    <div>
      <button type="button" onClick={handleToggleFavorite}>
        {isFavorited ? '★ Favorited' : '☆ Add to Favorites'}
      </button>

      {customLists.length > 0 && (
        <span>
          {' '}
          <select
            value={selectedListId}
            onChange={(e) => setSelectedListId(e.target.value)}
          >
            {customLists.map((list) => (
              <option key={list._id} value={list._id}>
                {list.name}
              </option>
            ))}
          </select>{' '}
          <button type="button" onClick={handleAddToList}>
            + Save to List
          </button>
        </span>
      )}

      {status && <small> ({status})</small>}
    </div>
  );
}