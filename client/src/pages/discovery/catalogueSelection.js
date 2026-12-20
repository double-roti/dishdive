// Shared selection for the 159-item demonstration catalogue.
// This is local to the browser and does not modify MongoDB.
const KEY = 'dishdive.catalogue.selection.v1';

export function readCatalogueSelection() {
  try {
    const data = JSON.parse(window.localStorage.getItem(KEY) || '[]');
    return Array.isArray(data) ? data.filter(id => typeof id === 'string').slice(0, 3) : [];
  } catch {
    return [];
  }
}

export function saveCatalogueSelection(ids) {
  try { window.localStorage.setItem(KEY, JSON.stringify(ids.slice(0, 3))); } catch { /* Private mode */ }
}
