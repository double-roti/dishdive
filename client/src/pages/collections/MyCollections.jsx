import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import FavoriteButton from './FavoriteButton';
import DishListMenu from './DishListMenu';
import { loadCollections } from './collectionsStore';
import { dishPhoto, imageFallback, priceText } from '../discovery/dishHelpers';
import './collections.css';

export default function MyCollections() {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCollectionId, setActiveCollectionId] = useState(null);

  // Create-list modal state
  const [showCreatePopup, setShowCreatePopup] = useState(false);
  const [newListName, setNewListName] = useState('');

  // Delete confirmation modal state
  const [listToDelete, setListToDelete] = useState(null);

  // Rename state inside detail view
  const [isRenaming, setIsRenaming] = useState(false);
  const [editName, setEditName] = useState('');

  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  async function fetchCollections() {
    try {
      const data = await loadCollections(true);
      setCollections(data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load collections.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCollections();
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

  async function handleRenameList(e, id) {
    e.preventDefault();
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
      {error && <p className="alert" role="alert">{error}</p>}

      {/* Create New Collection Modal */}
      {showCreatePopup && (
        <div
          className="dd-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowCreatePopup(false);
          }}
        >
          <div className="dd-modal-card" role="dialog" aria-modal="true">
            <div className="dd-modal-head">
              <h3>New Custom Collection</h3>
              <button
                type="button"
                className="dd-icon-btn"
                onClick={() => setShowCreatePopup(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateList}>
              <label>
                Collection name
                <input
                  type="text"
                  placeholder="e.g. Late Night Cravings, Best Pastas"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  autoFocus
                />
              </label>
              <div className="dd-modal-create-btns" style={{ marginTop: 14 }}>
                <button type="submit" className="dd-btn-solid">Create List</button>
                <button
                  type="button"
                  className="dd-btn-outline"
                  onClick={() => setShowCreatePopup(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {listToDelete && (
        <div
          className="dd-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setListToDelete(null);
          }}
        >
          <div className="dd-modal-card" role="dialog" aria-modal="true">
            <div className="dd-modal-head">
              <h3>Delete Collection</h3>
              <button
                type="button"
                className="dd-icon-btn"
                onClick={() => setListToDelete(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <p style={{ margin: '0 0 18px', fontSize: 14 }}>
              Are you sure you want to delete <strong>&quot;{listToDelete.name}&quot;</strong>?
              Your saved dishes themselves won&apos;t be affected.
            </p>
            <div className="dd-modal-create-btns">
              <button
                type="button"
                className="dd-col-danger-btn"
                onClick={confirmDeleteList}
              >
                Yes, Delete
              </button>
              <button
                type="button"
                className="dd-btn-outline"
                onClick={() => setListToDelete(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <p className="dd-state-box">Loading your collections…</p>
      ) : !activeCollection ? (
        /* VIEW 1: COLLECTION CARDS GRID */
        <>
          <div className="dd-col-header">
            <div>
              <span className="dd-eyebrow">YOUR SAVED PLATES</span>
              <h1>My Collections</h1>
              <p>Organize your favorite dishes into custom craving lists.</p>
            </div>
            <button
              type="button"
              className="dd-col-plus-btn"
              onClick={() => {
                setNewListName('');
                setShowCreatePopup(true);
              }}
            >
              <span>+</span> New Collection
            </button>
          </div>

          <div className="dd-col-grid">
            {collections.map((col) => {
              const thumbs = (col.dishes || []).slice(0, 4);
              return (
                <article
                  key={col._id}
                  className="dd-col-card"
                  onClick={() => {
                    setActiveCollectionId(col._id);
                    setIsRenaming(false);
                  }}
                >
                  <div className={`dd-col-cover count-${Math.min(thumbs.length, 4)}`}>
                    {thumbs.length === 0 ? (
                      <div className="dd-col-cover-empty">
                        {col.isDefaultFavorites ? '★' : '🍽️'}
                      </div>
                    ) : (
                      thumbs.map((dish) => (
                        <img
                          key={dish._id}
                          src={dishPhoto(dish)}
                          onError={imageFallback}
                          alt={dish.name}
                          loading="lazy"
                        />
                      ))
                    )}
                  </div>

                  <div className="dd-col-card-body">
                    <span
                      className={`dd-col-badge ${col.isDefaultFavorites ? 'is-default' : ''}`}
                    >
                      {col.isDefaultFavorites ? '★ Default Favorites' : 'Custom List'}
                    </span>
                    <h2>{col.name}</h2>
                    <p className="dd-col-count">
                      {col.dishes.length} {col.dishes.length === 1 ? 'dish' : 'dishes'}
                    </p>

                    <div className="dd-col-card-actions">
                      <span className="dd-col-open-label">Open list →</span>
                      {!col.isDefaultFavorites && (
                        <button
                          type="button"
                          className="dd-col-danger-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setListToDelete(col);
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Dashed "+" Card to create a new collection */}
            <button
              type="button"
              className="dd-col-create-card"
              onClick={() => {
                setNewListName('');
                setShowCreatePopup(true);
              }}
            >
              <span className="dd-col-create-plus">+</span>
              <strong>Create new collection</strong>
            </button>
          </div>
        </>
      ) : (
        /* VIEW 2: SINGLE COLLECTION DETAIL VIEW */
        <>
          <button
            type="button"
            className="dd-col-back"
            onClick={() => {
              setActiveCollectionId(null);
              setIsRenaming(false);
            }}
          >
            ← Back to My Collections
          </button>

          <div className="dd-col-detail-bar">
            {isRenaming ? (
              <form
                className="dd-col-rename-form"
                onSubmit={(e) => handleRenameList(e, activeCollection._id)}
              >
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="dd-btn-solid">Save Name</button>
                <button
                  type="button"
                  className="dd-btn-outline"
                  onClick={() => setIsRenaming(false)}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div>
                <span className="dd-eyebrow">
                  {activeCollection.isDefaultFavorites ? 'DEFAULT COLLECTION' : 'CUSTOM COLLECTION'}
                </span>
                <h1>
                  {activeCollection.isDefaultFavorites ? '★ ' : ''}
                  {activeCollection.name}
                </h1>
                <p className="muted small">
                  {activeCollection.dishes.length}{' '}
                  {activeCollection.dishes.length === 1 ? 'dish saved' : 'dishes saved'}
                </p>
              </div>
            )}

            {!activeCollection.isDefaultFavorites && !isRenaming && (
              <div className="dd-col-detail-actions">
                <button
                  type="button"
                  className="dd-btn-outline"
                  onClick={() => {
                    setIsRenaming(true);
                    setEditName(activeCollection.name);
                  }}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className="dd-col-danger-btn"
                  onClick={() => setListToDelete(activeCollection)}
                >
                  Delete List
                </button>
              </div>
            )}
          </div>

          {activeCollection.dishes.length === 0 ? (
            <div className="dd-col-empty-box">
              <h3>No dishes saved here yet</h3>
              <p>
                Tap the ☆ or ☰ button on any dish across DishDive to add it to this list.
              </p>
              <Link to="/" className="dd-btn-solid">
                Discover Dishes →
              </Link>
            </div>
          ) : (
            <div className="dd-col-dishes-grid">
              {activeCollection.dishes.map((dish) => (
                <article className="dd-food-card" key={dish._id}>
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
                      <FavoriteButton
                        dishId={dish._id}
                        onChange={syncAll}
                        refreshKey={refreshKey}
                      />
                      <DishListMenu dishId={dish._id} onChange={syncAll} />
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

                    {dish.restaurant && (
                      <p className="dd-food-card-where">
                        {dish.restaurant.name}
                        {dish.restaurant.location ? ` · ${dish.restaurant.location}` : ''}
                      </p>
                    )}

                    <div className="dd-food-card-rating">
                      <span>
                        {dish.avgRating > 0
                          ? `★ ${Number(dish.avgRating).toFixed(1)}`
                          : 'No reviews yet'}
                      </span>
                      {dish.cuisine && <span>{dish.cuisine}</span>}
                    </div>

                    <div className="dd-food-card-actions">
                      <Link className="dd-btn-solid" to={`/dishes/${dish._id}`}>
                        View Dish →
                      </Link>
                      <button
                        type="button"
                        className="dd-col-danger-btn"
                        onClick={() => handleRemoveDish(activeCollection._id, dish._id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}