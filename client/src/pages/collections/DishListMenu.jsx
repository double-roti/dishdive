import { useState } from 'react';
import api from '../../api/axios';
import { loadCollections } from './collectionsStore';

export default function DishListMenu({ dishId, onChange }) {
  const [popupOpen, setPopupOpen] = useState(false);
  const [customLists, setCustomLists] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [error, setError] = useState('');

  async function refreshLists() {
    try {
      const all = await loadCollections(true);
      setCustomLists(all.filter((c) => !c.isDefaultFavorites));
      setError('');
    } catch {
      setError('Could not load your lists.');
    }
  }

  async function openPopup(e) {
    e.preventDefault();
    e.stopPropagation();
    setPopupOpen(true);
    setShowCreateForm(false);
    await refreshLists();
  }

  async function handleToggleList(list) {
    const isAlreadyInList = list.dishes.some(
      (d) => String(d._id || d) === String(dishId)
    );
    try {
      if (isAlreadyInList) {
        await api.delete(`/collections/${list._id}/dishes/${dishId}`);
      } else {
        await api.post(`/collections/${list._id}/dishes`, { dishId });
      }
      await refreshLists();
      if (onChange) onChange();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update list.');
    }
  }

  async function handleCreateAndAdd(e) {
    e.preventDefault();
    if (!newListName.trim()) return;
    try {
      const createRes = await api.post('/collections', { name: newListName });
      await api.post(`/collections/${createRes.data._id}/dishes`, { dishId });
      setNewListName('');
      setShowCreateForm(false);
      await refreshLists();
      if (onChange) onChange();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create list.');
    }
  }

  return (
    <>
      <button
        type="button"
        className="dd-icon-btn"
        onClick={openPopup}
        aria-label="Save to collection"
        title="Save to collection"
      >
        ☰
      </button>

      {popupOpen && (
        <div
          className="dd-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPopupOpen(false);
          }}
        >
          <div className="dd-modal-card" role="dialog" aria-modal="true">
            <div className="dd-modal-head">
              <h3>Save dish to list</h3>
              <button
                type="button"
                className="dd-icon-btn"
                onClick={() => setPopupOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {error && <p className="dd-modal-error">{error}</p>}

            {customLists.length === 0 ? (
              <p className="dd-modal-muted">No custom lists yet.</p>
            ) : (
              <ul className="dd-modal-list">
                {customLists.map((list) => {
                  const checked = list.dishes.some(
                    (d) => String(d._id || d) === String(dishId)
                  );
                  return (
                    <li key={list._id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleList(list)}
                        />
                        <span>{list.name}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="dd-modal-footer">
              {!showCreateForm ? (
                <button
                  type="button"
                  className="dd-btn-outline"
                  onClick={() => setShowCreateForm(true)}
                >
                  + Create new list
                </button>
              ) : (
                <form className="dd-modal-create" onSubmit={handleCreateAndAdd}>
                  <input
                    type="text"
                    placeholder="e.g. Weekend Cravings"
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    autoFocus
                  />
                  <div className="dd-modal-create-btns">
                    <button type="submit" className="dd-btn-solid">
                      Create &amp; Save
                    </button>
                    <button
                      type="button"
                      className="dd-btn-outline"
                      onClick={() => setShowCreateForm(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              <button
                type="button"
                className="dd-btn-solid"
                onClick={() => setPopupOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}