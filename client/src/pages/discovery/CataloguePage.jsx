import './unifiedDiscovery.css';
import { readCatalogueSelection, saveCatalogueSelection } from './catalogueSelection';
import './cataloguePolish.css';
import { dishImage } from './cataloguePhotoLibrary';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { catalogueRestaurants, catalogueDishes } from './catalogueData';
import './catalogue.css';

const allSections = ['All', 'Starters', 'Main courses', 'Sides', 'Breakfast', 'Desserts', 'Drinks'];
const money = number => number == null ? 'Check menu' : `Rs. ${Number(number).toLocaleString('en-PK')}`;

function matchesSection(section, category) {
  if (category === 'All') return true;
  if (category === 'Starters') return /starter/i.test(section);
  return section === category;
}

function FoodPhoto({ dish, large = false }) {
  const local = dishImage(dish);
  const [src, setSrc] = useState(local);
  useEffect(() => { setSrc(local); }, [local]);
  return (
    <div className={`menu-photo ${large ? 'is-large' : ''}`}>
      <img src={src} alt={`Illustrative photo: ${dish.name}`} loading="lazy"
        onError={() => { if (!src.endsWith('/fallback.svg')) setSrc('/images/catalogue-gallery/fallback.svg'); }} />
      <span className="menu-photo-credit">Illustrative food photo</span>
    </div>
  );
}

function RestaurantMark({ r }) {
  const [failed, setFailed] = useState(false);
  return <div className="menu-restaurant-mark">
    {r.logo && !failed ? <img src={r.logo} alt={`${r.name} website icon`} onError={() => setFailed(true)}/> : <span>{r.monogram}</span>}
  </div>;
}

function MenuCard({ dish, selected, onToggle, onOpen }) {
  return <article className="menu-card">
    <button type="button" className="menu-card-photo-trigger" onClick={() => onOpen(dish)} aria-label={`View ${dish.name}`}>
      <FoodPhoto dish={dish}/>
    </button>
    <div className="menu-card-body">
      <div className="menu-card-eyebrow"><span>{dish.category}</span><strong>{money(dish.price)}</strong></div>
      <h4>{dish.name}</h4>
      <p>{dish.description}</p>
      <div className="menu-card-actions">
        <button className="menu-link" onClick={() => onOpen(dish)} type="button">See dish ↗</button>
        <label className="menu-compare-control"><input type="checkbox" checked={selected} onChange={() => onToggle(dish.id)}/> Compare</label>
      </div>
    </div>
  </article>;
}

export default function CataloguePage() {
  const [query, setQuery] = useState('');
  const [restaurant, setRestaurant] = useState('all');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('recommended');
  const [selected, setSelected] = useState(readCatalogueSelection);
  useEffect(() => { saveCatalogueSelection(selected); }, [selected]);
  const [openDish, setOpenDish] = useState(null);
  const [showCompare, setShowCompare] = useState(false);
  const [notice, setNotice] = useState('');

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return catalogueRestaurants.filter(r => restaurant === 'all' || r.id === restaurant).map(r => ({
      ...r,
      sections:r.sections.map(s => ({
        ...s,
        items:s.items.filter(d => matchesSection(s.name, category)
          && (!term || `${d.name} ${d.description} ${r.name} ${r.area} ${s.name}`.toLowerCase().includes(term)))
          .sort((a,b) => sort === 'low' ? (a.price ?? Infinity)-(b.price ?? Infinity) : sort === 'high' ? (b.price ?? -1)-(a.price ?? -1) : 0)
      })).filter(s => s.items.length > 0)
    })).filter(r => r.sections.length > 0);
  }, [query, restaurant, category, sort]);

  const count = visible.reduce((n,r) => n + r.sections.reduce((m,s) => m + s.items.length,0),0);
  const picked = selected.map(id => catalogueDishes.find(d => d.id === id)).filter(Boolean);

  function toggle(id) {
    setNotice('');
    setSelected(old => {
      if (old.includes(id)) return old.filter(a => a !== id);
      if (old.length >= 3) { setNotice('Select up to 3 dishes. Remove one to add another.'); return old; }
      return [...old, id];
    });
  }

  return <main className="dd-catalogue-page">
    <div className="menu-topbar">
      <Link to="/discover">← Back to discovery</Link>
      <span>DISHDIVE · ISLAMABAD MENU EDITION</span>
      <span>{catalogueRestaurants.length} restaurants / {catalogueDishes.length} dishes</span>
    </div>
    <header className="menu-intro">
      <div>
        <div className="menu-kicker">THE FOOD EDIT · ISLAMABAD</div>
        <h1>Islamabad, by <em>the plate.</em></h1>
        <p>Discover dishes by restaurant and course, browse real published menu items, then compare your favorites. Nine local favorites, from appetisers to the last sip.</p>
        <div className="menu-intro-quicklinks">
          <span>✦ Curated restaurant menus</span><span>✦ Photo-led discovery</span><span>✦ Side-by-side comparison</span>
        </div>
      </div>
      <div className="menu-hero-photos" aria-hidden="true">
        <div className="menu-hero-main"><img src="/images/catalogue-gallery/catalogue-hero-burger.webp" alt=""/></div>
        <div className="menu-hero-small"><img src="/images/catalogue-gallery/catalogue-hero-dessert.webp" alt=""/></div>
      </div>
    </header>

    <nav className="menu-restaurant-jump" aria-label="Jump to a restaurant">
      {catalogueRestaurants.map(r => <a href={`#${r.id}`} key={r.id} onClick={() => setRestaurant('all')}>{r.name} <span>↗</span></a>)}
    </nav>

    <section className="menu-controls" aria-label="Catalogue filters">
      <label className="menu-search"><span>Search dishes</span><input type="search" placeholder="Try: cheese, brownie, burger, fries..." value={query} onChange={e => setQuery(e.target.value)}/></label>
      <label><span>Restaurant</span><select value={restaurant} onChange={e => setRestaurant(e.target.value)}><option value="all">All restaurants</option>{catalogueRestaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
      <label><span>Sort</span><select value={sort} onChange={e => setSort(e.target.value)}><option value="recommended">Menu order</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
      <button className="menu-reset" onClick={() => {setQuery('');setRestaurant('all');setCategory('All');setSort('recommended');}}>Clear</button>
    </section>
    <nav className="menu-course-pills" aria-label="Filter by menu course">
      {allSections.map(s => <button key={s} type="button" className={category===s?'active':''} onClick={() => setCategory(s)}>{s}</button>)}
    </nav>
    <div className="menu-result-caption">Showing <strong>{count}</strong> menu items · Published prices may change · Illustrative images for all menu items</div>

    {visible.length === 0 && <div className="menu-empty"><h2>No dishes found</h2><p>Try another search or choose All categories.</p></div>}
    {visible.map(r => <section className="menu-restaurant" key={r.id} id={r.id}>
      <div className="menu-restaurant-heading">
        <div className="menu-restaurant-heading-main"><RestaurantMark r={r}/><div><span className="menu-restaurant-tag">RESTAURANT MENU</span><h2>{r.name}</h2><p>{r.tag} <span aria-hidden="true">·</span> {r.area}</p></div></div>
        <a href={r.site} target="_blank" rel="noopener noreferrer" className="menu-restaurant-website">Published menu ↗</a>
      </div>
      <div className="menu-restaurant-note"><span>{r.summary}</span><span>{r.sections.reduce((sum,s)=>sum+s.items.length,0)} dishes</span></div>
      {r.sections.map(s => <div className="menu-course" key={`${r.id}-${s.name}`}>
        <div className="menu-course-heading"><div><span className="menu-course-rule"/><h3>{s.name}</h3></div><span>{s.items.length} dishes</span></div>
        <div className="menu-masonry">{s.items.map((dish,i) => <MenuCard key={dish.id} dish={dish} selected={selected.includes(dish.id)} onToggle={toggle} onOpen={setOpenDish}/>)}</div>
      </div>)}
    </section>)}
    <div className="menu-disclaimer">This is a student-built menu-discovery prototype, not an ordering service or an official partnership. Menu names and snapshot prices are based on publicly listed menus; availability and prices can vary. Cards show local illustrative food photographs matched by dish type. Photos may differ from the restaurant serving or plating. Published photos remain property of their publishers. Visit the linked restaurant menus for current details.</div>

    {selected.length>0 && <div className="menu-compare-bar"><div><b>{selected.length} / 3 selected</b><small>{notice || (selected.length<2?'Choose one more dish to compare':'Ready to compare your choices')}</small></div><div><button type="button" onClick={()=>setSelected([])} className="menu-secondary-btn">Clear</button><button className="menu-primary-btn" type="button" disabled={selected.length<2} onClick={()=>setShowCompare(true)}>Compare dishes →</button></div></div>}
    {openDish && <div className="menu-modal-backdrop" role="presentation" onMouseDown={e => { if(e.target===e.currentTarget)setOpenDish(null); }}>
      <div className="menu-modal" role="dialog" aria-modal="true" aria-label={openDish.name}>
        <button className="menu-modal-close" type="button" onClick={()=>setOpenDish(null)} aria-label="Close">×</button>
        <FoodPhoto dish={openDish} large/>
        <div className="menu-modal-body"><span className="menu-kicker">{openDish.restaurantName} · {openDish.category}</span><h2>{openDish.name}</h2><h3>{money(openDish.price)}</h3><p>{openDish.description}</p><p className="menu-muted">{openDish.restaurantLocation}</p><a target="_blank" rel="noopener noreferrer" href={openDish.publishedMenuUrl}>See restaurant's current menu ↗</a><button type="button" className="menu-primary-btn" onClick={()=>toggle(openDish.id)}>{selected.includes(openDish.id)?'Remove from comparison':'Add to comparison'}</button></div>
      </div>
    </div>}
    {showCompare && <div className="menu-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setShowCompare(false);}}><div className="menu-compare-modal" role="dialog" aria-modal="true" aria-label="Dish comparison"><button className="menu-modal-close" onClick={()=>setShowCompare(false)} aria-label="Close">×</button><span className="menu-kicker">YOUR SHORTLIST</span><h2>Dish battle</h2><div className="menu-table-wrap"><table><thead><tr><th>Compare</th>{picked.map(d=><th key={d.id}>{d.name}</th>)}</tr></thead><tbody><tr><th>Photo</th>{picked.map(d=><td key={d.id}><FoodPhoto dish={d}/></td>)}</tr><tr><th>Restaurant</th>{picked.map(d=><td key={d.id}>{d.restaurantName}</td>)}</tr><tr><th>Course</th>{picked.map(d=><td key={d.id}>{d.category}</td>)}</tr><tr><th>Listed price</th>{picked.map(d=><td key={d.id}><strong>{money(d.price)}</strong></td>)}</tr><tr><th>Details</th>{picked.map(d=><td key={d.id}>{d.description}</td>)}</tr></tbody></table></div><p className="menu-muted">Prices are published-menu snapshots, not live quotes.</p></div></div>}
  </main>;
}
