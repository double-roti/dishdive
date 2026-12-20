import api from '../../axios';
export {api};
export const messageOf = (err) => err?.response?.data?.message || err?.message || 'Request failed.';
export const currency = n => `Rs. ${Number(n ?? 0).toLocaleString('en-PK')}`;
export const toTags = text => text.split(',').map(x=>x.trim()).filter(Boolean);
export const fromTags = arr => Array.isArray(arr) ? arr.join(', ') : '';
export const fromPhotos = arr => Array.isArray(arr) ? arr.join('\n') : '';
export const toPhotos = text => text.split(/\n/).map(x=>x.trim()).filter(Boolean);
