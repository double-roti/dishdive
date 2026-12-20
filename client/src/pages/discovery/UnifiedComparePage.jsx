import { useState } from 'react';
import { Link } from 'react-router-dom';
import { catalogueDishes } from './catalogueData';
import { dishImage } from './cataloguePhotoLibrary';
import { readCatalogueSelection, saveCatalogueSelection } from './catalogueSelection';
import './unifiedDiscovery.css';
import './comparePremium.css';

const money = (value) => value == null ? 'Check menu' : `Rs. ${Number(value).toLocaleString('en-PK')}`;
const fallback = '/images/catalogue-gallery/fallback.svg';

function DishPhoto({ dish }) {
  const [failed, setFailed] = useState(false);
  const url = dishImage(dish);
  return (
    <img
      src={failed ? fallback : url}
      alt={`Illustrative food photograph of ${dish.name}`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function SelectionCard({ dish, index, onRemove }) {
  return (
    <article className="ddc-selection-card">
      <div className="ddc-image-frame">
        <DishPhoto dish={dish} />
        <span className="ddc-image-index">0{index + 1}</span>
        <button type="button" className="ddc-remove-icon" onClick={() => onRemove(dish.id)} aria-label={`Remove ${dish.name} from comparison`} title="Remove this dish">×</button>
      </div>
      <div className="ddc-selection-body">
        <span className="ddc-card-kicker">{dish.category}</span>
        <h2>{dish.name}</h2>
        <p>{dish.restaurantName}</p>
        <strong>{money(dish.price)}</strong>
      </div>
    </article>
  );
}

export default function UnifiedComparePage() {
  const [selected, setSelected] = useState(readCatalogueSelection);
  const dishes = selected.map((id) => catalogueDishes.find((dish) => dish.id === id)).filter(Boolean);

  function updateSelection(next) {
    setSelected(next);
    saveCatalogueSelection(next);
  }

  function removeDish(id) {
    updateSelection(selected.filter((item) => item !== id));
  }

  const specs = [
    { label: 'Restaurant', title: 'Where to find it', render: (dish) => dish.restaurantName },
    { label: 'Price', title: 'What it costs', render: (dish) => money(dish.price), price: true },
    { label: 'Course', title: 'Menu category', render: (dish) => dish.category || 'Not specified' },
    { label: 'Area', title: 'Where it is', render: (dish) => dish.restaurantLocation || 'Islamabad' },
    { label: 'Description', title: 'What makes it special', render: (dish) => dish.description || 'See the restaurant menu' },
  ];

  return (
    <main className="dd-unified ddc-page">
      <div className="ddc-topline">
        <Link to="/catalogue" className="ddc-back">← BACK TO RESTAURANT MENUS</Link>
        <span>DISHDIVE · THE FOOD EDIT</span>
        <span>COMPARE {dishes.length} OF 3</span>
      </div>

      <section className="ddc-hero" aria-labelledby="ddc-title">
        <div className="ddc-hero-copy">
          <span className="ddc-eyebrow">✦ YOUR PERSONAL SHORTLIST</span>
          <h1 id="ddc-title">Good food. <em>Better choices.</em></h1>
          <p>Two cravings, one decision. Compare your favorite dishes side by side, then pick the one that feels right.</p>
          <div className="ddc-hero-actions">
            <Link to="/catalogue" className="ddc-button ddc-button-primary">+ Add or change dishes <span aria-hidden="true">↗</span></Link>
            {dishes.length > 0 && (
              <button type="button" className="ddc-button ddc-button-ghost" onClick={() => updateSelection([])}>Clear shortlist</button>
            )}
          </div>
        </div>
        <div className="ddc-hero-art" aria-hidden="true">
          <div className="ddc-art-photo ddc-art-photo-back"><img src="/images/catalogue-gallery/catalogue-hero-dessert.webp" alt="" /></div>
          <div className="ddc-art-photo ddc-art-photo-front"><img src="/images/catalogue-gallery/catalogue-hero-burger.webp" alt="" /></div>
          <span className="ddc-art-sticker">THE FOOD<br />EDIT ✦</span>
        </div>
      </section>

      {dishes.length < 2 ? (
        <section className="ddc-empty" aria-live="polite">
          <div className="ddc-empty-symbol" aria-hidden="true">✳</div>
          <span className="ddc-eyebrow">YOUR SHORTLIST IS WAITING</span>
          <h2>{dishes.length ? 'One more dish, please.' : 'Something delicious starts here.'}</h2>
          <p>Select at least two dishes using the Compare checkboxes in Discover or Restaurant Menus.</p>
          {dishes.length === 1 && <p className="ddc-empty-hint">Already selected: <strong>{dishes[0].name}</strong></p>}
          <Link to="/catalogue" className="ddc-button ddc-button-primary">Browse restaurant menus ↗</Link>
        </section>
      ) : (
        <>
          <section className="ddc-picked" aria-labelledby="ddc-picked-title">
            <div className="ddc-section-title">
              <div><span className="ddc-eyebrow">01 / YOUR PICKS</span><h2 id="ddc-picked-title">The contenders<span className="ddc-title-dot">.</span></h2></div>
              <span className="ddc-section-meta">{dishes.length} dishes · side by side</span>
            </div>
            <div className={`ddc-pick-grid ddc-pick-count-${dishes.length}`}>
              {dishes.map((dish, index) => <SelectionCard key={dish.id} dish={dish} index={index} onRemove={removeDish} />)}
            </div>
          </section>

          <section className="ddc-details" aria-labelledby="ddc-details-title">
            <div className="ddc-section-title">
              <div><span className="ddc-eyebrow">02 / THE DETAILS</span><h2 id="ddc-details-title">Let's break it <em>down.</em></h2></div>
              <span className="ddc-section-meta">Swipe across on smaller screens ↔</span>
            </div>
            <div className="ddc-table-scroller" role="region" tabIndex="0" aria-label="Dish comparison details; scroll horizontally on smaller screens">
              <table className="ddc-comparison-table">
                <thead>
                  <tr>
                    <th scope="col">COMPARISON GUIDE</th>
                    {dishes.map((dish, index) => <th scope="col" key={dish.id}><span>0{index + 1} / {dish.restaurantName}</span><strong>{dish.name}</strong></th>)}
                  </tr>
                </thead>
                <tbody>
                  {specs.map((item) => (
                    <tr key={item.label}>
                      <th scope="row"><span>{item.label}</span><small>{item.title}</small></th>
                      {dishes.map((dish) => <td key={dish.id} className={item.price ? 'ddc-price-cell' : ''}>{item.render(dish)}</td>)}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row"><span>What's next?</span><small>Check the restaurant</small></th>
                    {dishes.map((dish) => <td key={dish.id}>
                      {dish.publishedMenuUrl ? <a className="ddc-table-link" href={dish.publishedMenuUrl} target="_blank" rel="noopener noreferrer">View published menu ↗</a> : <span className="ddc-muted">Ask the restaurant</span>}
                    </td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
          <div className="ddc-bottom-cta">
            <div><span className="ddc-eyebrow">STILL DECIDING?</span><strong>There's always room for another craving.</strong></div>
            <Link to="/catalogue" className="ddc-button ddc-button-primary">Back to the menus ↗</Link>
          </div>
        </>
      )}

      <p className="ddc-disclaimer">Menu prices may change. Photos are illustrative and may differ from actual servings. This is a student-built discovery prototype, not a restaurant ordering service.</p>
    </main>
  );
}
