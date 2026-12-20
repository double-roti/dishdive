import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import FavoriteButton from './FavoriteButton';
import DishListMenu from './DishListMenu';

export default function MyCollections() {
  const [collections, setCollections] = useState([]);
  const [allDishes, setAllDishes] = useState([]);
  const [activeCollectionId, setActiveCollectionId] = useState(null);

  // Create-list popup state
  const [showCreatePopup, setShowCreatePopup] = useState(false);
  const [newListName, setNewListName] = useState('');

  // Delete confirmation popup state
  const [listToDelete, setListToDelete] = useState(null);

  // Rename state inside detail view
  const [isRenaming, setIsRenaming] = useState(false);
  const [editName, setEditName] = useState('');

  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  async function fetchCollections() {
    try {
      const res = await api.get('/collections');
      setCollections(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load collections.');
    }
  }

  async function fetchDishes() {
    try {
      const res = await api.get('/collections/dishes-preview');
      setAllDishes(res.data);
    } catch (err) {
      console.error('Could not load dishes preview:', err);
    }
  }

  useEffect(() => {
    fetchCollections();
    fetchDishes();
  }, []);

  function syncAll() {
    fetchCollections();
    setRefreshKey((k) => k + 1);
  }

  async function handleCreateList(e) {
    e.preventDefault();
    if (!newListName.trim()) return;
    try {
      await api.post('/collections', { name: newListName });
      setNewListName('');
      setShowCreatePopup(false);
      syncAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create list.');
    }
  }

  async function handleRenameList(id) {
    if (!editName.trim()) return;
    try {
      await api.put(`/collections/${id}`, { name: editName });
      setIsRenaming(false);
      setEditName('');
      syncAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not rename list.');
    }
  }

  async function confirmDeleteList() {
    if (!listToDelete) return;
    try {
      await api.delete(`/collections/${listToDelete._id}`);
      if (activeCollectionId === listToDelete._id) {
        setActiveCollectionId(null);
      }
      setListToDelete(null);
      syncAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete list.');
      setListToDelete(null);
    }
  }

  async function handleRemoveDish(collectionId, dishId) {
    try {
      await api.delete(`/collections/${collectionId}/dishes/${dishId}`);
      syncAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not remove dish.');
    }
  }

  const activeCollection = collections.find((c) => c._id === activeCollectionId);

  return (
    <div>
      {error && <p><strong>Error:</strong> {error}</p>}

      {/* Delete Confirmation Popup (works from both Card View and Detail View) */}
      {listToDelete && (
        <dialog open>
          <h3>Delete List</h3>
          <p>
            Are you sure you want to delete <strong>&quot;{listToDelete.name}&quot;</strong>?
          </p>
          <button type="button" onClick={confirmDeleteList}>
            Yes, Delete
          </button>{' '}
          <button type="button" onClick={() => setListToDelete(null)}>
            Cancel
          </button>
        </dialog>
      )}

      {/* VIEW 1: COLLECTION CARDS GRID */}
      {!activeCollection ? (
        <div>
          <h1>
            My Collections{' '}
            <button
              type="button"
              onClick={() => {
                setNewListName('');
                setShowCreatePopup(true);
              }}
              title="Create new collection"
            >
              +
            </button>
          </h1>

          {/* Popup triggered by the "+" button */}
          {showCreatePopup && (
            <dialog open>
              <h3>New Custom Collection</h3>
              <form onSubmit={handleCreateList}>
                <input
                  type="text"
                  placeholder="e.g. Late Night Cravings"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  autoFocus
                />{' '}
                <button type="submit">Create</button>{' '}
                <button type="button" onClick={() => setShowCreatePopup(false)}>
                  Cancel
                </button>
              </form>
            </dialog>
          )}

          {/* Clickable Collection Cards */}
          <div>
            {collections.map((col) => (
              <fieldset
                key={col._id}
                onClick={() => {
                  setActiveCollectionId(col._id);
                  setIsRenaming(false);
                }}
              >
                <legend>{col.isDefaultFavorites ? '★ Default' : 'Custom List'}</legend>
                <h2>{col.name}</h2>
                <p>{col.dishes.length} {col.dishes.length === 1 ? 'dish' : 'dishes'}</p>
                <button type="button">Open List →</button>
                {!col.isDefaultFavorites && (
                  <>
                    {' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation(); // don't open the card when clicking Delete
                        setListToDelete(col);
                      }}
                    >
                      Delete
                    </button>
                  </>
                )}
              </fieldset>
            ))}
          </div>
        </div>
      ) : (
        /* VIEW 2: SINGLE COLLECTION DETAIL VIEW */
        <div>
          <button type="button" onClick={() => setActiveCollectionId(null)}>
            ← Back to All Collections
          </button>

          {isRenaming ? (
            <div>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                autoFocus
              />{' '}
              <button type="button" onClick={() => handleRenameList(activeCollection._id)}>
                Save Name
              </button>{' '}
              <button type="button" onClick={() => setIsRenaming(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <h1>
              {activeCollection.isDefaultFavorites ? '★ ' : ''}
              {activeCollection.name}{' '}
              {!activeCollection.isDefaultFavorites && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRenaming(true);
                      setEditName(activeCollection.name);
                    }}
                  >
                    Rename
                  </button>{' '}
                  <button type="button" onClick={() => setListToDelete(activeCollection)}>
                    Delete List
                  </button>
                </>
              )}
            </h1>
          )}

          {activeCollection.dishes.length === 0 ? (
            <p>No dishes saved in this list yet.</p>
          ) : (
            <ul>
              {activeCollection.dishes.map((dish) => (
                <li key={dish._id}>
                  <strong>{dish.name}</strong> — Rs. {dish.price} | {dish.cuisine} | ★ {dish.avgRating}
                  {dish.restaurant && (
                    <span> — at <em>{dish.restaurant.name}</em> ({dish.restaurant.location})</span>
                  )}

                  <div>
                    <Link to={`/dishes/${dish._id}`}>View Dish</Link> |{' '}
                    {dish.restaurant && (
                      <>
                        <Link to={`/restaurants/${dish.restaurant._id}`}>
                          View in Restaurant
                        </Link>{' '}
                        |{' '}
                      </>
                    )}
                    <FavoriteButton
                      dishId={dish._id}
                      onChange={syncAll}
                      refreshKey={refreshKey}
                    />{' '}
                    <DishListMenu dishId={dish._id} onChange={syncAll} />{' '}
                    <button
                      type="button"
                      onClick={() => handleRemoveDish(activeCollection._id, dish._id)}
                    >
                      Remove from List
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <hr />

      {/* Temporary Sandbox so you can test the modular buttons before Aimen's feed exists */}
      <details open>
        <summary>
          <strong>Test Sandbox: Simulated Food Feed (Delete once Aimen&apos;s Feed is done)</strong>
        </summary>
        <ul>
          {allDishes.map((dish) => (
            <li key={dish._id}>
              <strong>{dish.name}</strong> — Rs. {dish.price}
              {dish.restaurant && <span> ({dish.restaurant.name})</span>}{' '}
              <FavoriteButton
                dishId={dish._id}
                onChange={syncAll}
                refreshKey={refreshKey}
              />{' '}
              <DishListMenu dishId={dish._id} onChange={syncAll} />
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}