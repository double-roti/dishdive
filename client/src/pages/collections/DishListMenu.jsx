import { useState } from 'react';
import api from '../../api/axios';

// Drag-and-drop usage anywhere in the app:
// <DishListMenu dishId={dish._id} />
export default function DishListMenu({ dishId, onChange }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [customLists, setCustomLists] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [error, setError] = useState('');

  async function loadCustomLists() {
    try {
      const res = await api.get('/collections');
      // Filter out default Favorites since the Star button handles that
      setCustomLists(res.data.filter((c) => !c.isDefaultFavorites));
      setError('');
    } catch (err) {
      setError('Could not load your lists.');
    }
  }

  async function openSavePopup() {
    setMenuOpen(false);
    setPopupOpen(true);
    setShowCreateForm(false);
    await loadCustomLists();
  }

  async function handleToggleList(list) {
    const isAlreadyInList = list.dishes.some((d) => (d._id || d) === dishId);
    try {
      if (isAlreadyInList) {
        await api.delete(`/collections/${list._id}/dishes/${dishId}`);
      } else {
        await api.post(`/collections/${list._id}/dishes`, { dishId });
      }
      await loadCustomLists();
      if (onChange) onChange();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update list.');
    }
  }

  async function handleCreateAndAdd(e) {
    e.preventDefault();
    if (!newListName.trim()) return;
    try {
      // 1. Create the new custom list
      const createRes = await api.post('/collections', { name: newListName });
      // 2. Immediately save this dish into it
      await api.post(`/collections/${createRes.data._id}/dishes`, { dishId });
      setNewListName('');
      setShowCreateForm(false);
      await loadCustomLists();
      if (onChange) onChange();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create list.');
    }
  }

  return (
    <span>
      {/* Hamburger / options button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setMenuOpen((prev) => !prev);
        }}
        title="More options"
      >
        ☰
      </button>

      {/* Dropdown options */}
      {menuOpen && (
        <div>
          <button type="button" onClick={openSavePopup}>
            Add to List
          </button>
        </div>
      )}

      {/* YouTube-style Save to List popup */}
      {popupOpen && (
        <dialog open>
          <h3>Save dish to...</h3>

          {error && <p><strong>{error}</strong></p>}

          {customLists.length === 0 ? (
            <p>No custom lists yet.</p>
          ) : (
            <ul>
              {customLists.map((list) => {
                const checked = list.dishes.some((d) => (d._id || d) === dishId);
                return (
                  <li key={list._id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleList(list)}
                      />{' '}
                      {list.name}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          <hr />

          {!showCreateForm ? (
            <button type="button" onClick={() => setShowCreateForm(true)}>
              + Create new list
            </button>
          ) : (
            <form onSubmit={handleCreateAndAdd}>
              <input
                type="text"
                placeholder="Enter list name..."
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                autoFocus
              />{' '}
              <button type="submit">Create &amp; Save</button>{' '}
              <button type="button" onClick={() => setShowCreateForm(false)}>
                Cancel
              </button>
            </form>
          )}

          <p>
            <button type="button" onClick={() => setPopupOpen(false)}>
              Done
            </button>
          </p>
        </dialog>
      )}
    </span>
  );
}