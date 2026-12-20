import { useState } from 'react';
import { Link } from 'react-router-dom';
import { catalogueDishes } from './catalogueData';
import { dishImage } from './cataloguePhotoLibrary';
import { readCatalogueSelection, saveCatalogueSelection } from './catalogueSelection';
import './catalogue.css';
import './cataloguePolish.css';
import './unifiedDiscovery.css';

function price(value) { return value == null ? 'See menu' : `Rs. ${Number(value).toLocaleString('en-PK')}`; }

export default function UnifiedComparePage() {
  const [selected, setSelected] = useState(readCatalogueSelection);
  const dishes = selected.map(id => catalogueDishes.find(d => d.id === id)).filter(Boolean);

  function update(next) {
    setSelected(next);
    saveCatalogueSelection(next);
  }

  return <main className="dd-unified dd-catalogue-page unified-compare-page">
    <section className="unified-hero unified-hero-small">
      <span className="unified-eyebrow">YOUR SHORTLIST</span>
      <h1>Compare dishes.</h1>
      <p>Choose two or three dishes from Discover or Restaurant menus, then see their prices and details side by side.</p>
      <Link className="unified-outline-link" to="/discover">Find dishes ↗</Link>
    </section>
    {dishes.length < 2 ? <div className="unified-empty"><h2>No comparison yet</h2><p>Select at least two dishes using the Compare checkboxes.</p><Link to="/discover">Browse all {catalogueDishes.length} dishes →</Link></div> :
    <div className="unified-compare-wrap"><table className="unified-compare-table"><thead><tr><th>Compare</th>{dishes.map(d => <th key={d.id}>{d.name}</th>)}</tr></thead><tbody>
      <tr><th>Dish photo</th>{dishes.map(d => <td key={d.id}><img src={dishImage(d)} alt={`Illustrative photo of ${d.name}`} /></td>)}</tr>
      <tr><th>Restaurant</th>{dishes.map(d => <td key={d.id}>{d.restaurantName}</td>)}</tr>
      <tr><th>Course</th>{dishes.map(d => <td key={d.id}>{d.category}</td>)}</tr>
      <tr><th>Price</th>{dishes.map(d => <td key={d.id}><b>{price(d.price)}</b></td>)}</tr>
      <tr><th>Description</th>{dishes.map(d => <td key={d.id}>{d.description}</td>)}</tr>
      <tr><th>Remove</th>{dishes.map(d => <td key={d.id}><button type="button" onClick={() => update(selected.filter(id => id !== d.id))}>Remove</button></td>)}</tr>
    </tbody></table></div>}
    {dishes.length > 0 && <button className="unified-clear-all" type="button" onClick={() => update([])}>Clear comparison</button>}
    <p className="unified-note">This compares the 159-item demonstration catalogue, not the separate five-dish MongoDB seed data.</p>
  </main>;
}
