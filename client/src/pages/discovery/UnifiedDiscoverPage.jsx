import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { catalogueDishes, catalogueRestaurants } from './catalogueData';
import { dishImage } from './cataloguePhotoLibrary';
import { readCatalogueSelection, saveCatalogueSelection } from './catalogueSelection';
import './catalogue.css';
import './cataloguePolish.css';
import './unifiedDiscovery.css';

function formatPrice(price) {
  return price == null ? 'See restaurant menu' : `Rs. ${Number(price).toLocaleString('en-PK')}`;
}

const ALL = 'All courses';

export default function UnifiedDiscoverPage() {
  const [search, setSearch] = useState('');
  const [restaurant, setRestaurant] = useState('all');
  const [course, setCourse] = useState(ALL);
  const [sort, setSort] = useState('default');
  const [selected, setSelected] = useState(readCatalogueSelection);
  const [openDish, setOpenDish] = useState(null);
  const [warning, setWarning] = useState('');

  useEffect(() => { saveCatalogueSelection(selected); }, [selected]);

  const courses = useMemo(() => [ALL, ...new Set(catalogueDishes.map(d => d.category))], []);
  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matched = catalogueDishes.filter(d =>
      (restaurant === 'all' || d.restaurantId === restaurant) &&
      (course === ALL || d.category === course) &&
      (!q || [d.name, d.description, d.restaurantName, d.category].join(' ').toLowerCase().includes(q))
    );
    if (sort === 'low') matched.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    if (sort === 'high') matched.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
    return matched;
  }, [search, restaurant, course, sort]);

  function toggle(id) {
    setWarning('');
    setSelected(prev => {
      if (prev.includes(id)) return prev.filter(value => value !== id);
      if (prev.length === 3) {
        setWarning('You can compare up to three dishes. Remove one to add another.');
        return prev;
      }
      return [...prev, id];
    });
  }

  return (
    <main className="dd-unified dd-catalogue-page">
      <section className="unified-hero">
        <span className="unified-eyebrow">DISH FIRST · ISLAMABAD</span>
        <h1>Discover food you'll actually crave.</h1>
        <p>Explore {catalogueDishes.length} dishes from {catalogueRestaurants.length} Islamabad restaurants. Search by dish, filter by course, or compare your favorites.</p>
        <Link className="unified-outline-link" to="/catalogue">Browse restaurant menus ↗</Link>
      </section>

      <section className="unified-filters" aria-label="Find dishes">
        <label className="unified-search">Search dishes
          <input type="search" placeholder="Try pasta, chocolate, fries, waffles..." value={search} onChange={e => setSearch(e.target.value)} />
        </label>
        <label>Restaurant
          <select value={restaurant} onChange={e => setRestaurant(e.target.value)}>
            <option value="all">All restaurants</option>
            {catalogueRestaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        <label>Sort
          <select value={sort} onChange={e => setSort(e.target.value)}>
            <option value="default">Menu order</option>
            <option value="low">Lowest price</option>
            <option value="high">Highest price</option>
          </select>
        </label>
      </section>
      <nav className="unified-courses" aria-label="Filter course">
        {courses.map(c => <button key={c} type="button" className={c === course ? 'selected' : ''} onClick={() => setCourse(c)}>{c}</button>)}
      </nav>
      <div className="unified-results">
        <span><b>{items.length}</b> dishes found</span>
        <span>{selected.length} of 3 selected for comparison</span>
      </div>
      {warning && <p className="unified-warning" role="alert">{warning}</p>}

      <div className="unified-grid">
        {items.map(d => <article key={d.id} className="unified-card">
          <button className="unified-photo-button" type="button" onClick={() => setOpenDish(d)} aria-label={`See ${d.name} details`}>
            <img src={dishImage(d)} alt={`Illustrative photo of ${d.name}`} loading="lazy" onError={e => {e.currentTarget.onerror = null;e.currentTarget.src='/images/catalogue-gallery/fallback.svg';}} />
          </button>
          <div className="unified-card-body">
            <div className="unified-card-meta"><span>{d.category}</span><strong>{formatPrice(d.price)}</strong></div>
            <h2>{d.name}</h2>
            <Link className="unified-restaurant-link" to={`/catalogue#${d.restaurantId}`}>{d.restaurantName} ↗</Link>
            <p>{d.description}</p>
            <div className="unified-card-bottom">
              <button type="button" className="unified-primary-button" onClick={() => setOpenDish(d)}>See dish ↗</button>
              <label><input type="checkbox" checked={selected.includes(d.id)} onChange={() => toggle(d.id)} /> Compare</label>
            </div>
          </div>
        </article>)}
      </div>
      {items.length === 0 && <p className="unified-empty">No matching dishes. Try a different search or course.</p>}
      <p className="unified-note">Student demo catalogue: menu prices may change. Dish photos are illustrative unless separately verified.</p>
      {selected.length > 0 && <aside className="unified-sticky-compare">
        <b>{selected.length}/3 dishes chosen</b>
        <button type="button" onClick={() => setSelected([])}>Clear</button>
        <Link aria-disabled={selected.length < 2} className={selected.length < 2 ? 'disabled' : ''} to={selected.length >= 2 ? '/compare' : '#'} onClick={e => {if (selected.length < 2)e.preventDefault();}}>Compare selected →</Link>
      </aside>}
      {openDish && <div className="unified-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setOpenDish(null); }}>
        <div className="unified-dialog" role="dialog" aria-modal="true" aria-label={openDish.name}>
          <button className="unified-close" type="button" onClick={() => setOpenDish(null)}>×</button>
          <img src={dishImage(openDish)} alt={`Illustrative photo of ${openDish.name}`} />
          <div className="unified-dialog-text">
            <span>{openDish.restaurantName} · {openDish.category}</span>
            <h2>{openDish.name}</h2><h3>{formatPrice(openDish.price)}</h3><p>{openDish.description}</p>
            <button className="unified-primary-button" type="button" onClick={() => toggle(openDish.id)}>{selected.includes(openDish.id) ? 'Remove from comparison' : 'Add to comparison'}</button>
            <Link to={`/catalogue#${openDish.restaurantId}`}>View restaurant menu ↗</Link>
          </div>
        </div>
      </div>}
    </main>
  );
}
