import api from '../../api/axios';

let cache = null;
let cacheToken = null;
let pending = null;
const listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn(cache || []));
}

export function subscribeCollections(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function loadCollections(force = false) {
  const token = localStorage.getItem('token') || '';
  if (token !== cacheToken) {
    cache = null;
    cacheToken = token;
  }
  if (!force && cache) return cache;
  if (!force && pending) return pending;

  pending = api
    .get('/collections')
    .then((res) => {
      cache = Array.isArray(res.data) ? res.data : [];
      notify();
      return cache;
    })
    .catch(() => {
      cache = [];
      return cache;
    })
    .finally(() => {
      pending = null;
    });

  return pending;
}

export function updateCachedFavorites(updatedFavCollection) {
  if (!cache || !updatedFavCollection) return;
  cache = cache.map((c) => (c.isDefaultFavorites ? updatedFavCollection : c));
  notify();
}