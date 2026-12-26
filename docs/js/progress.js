/* Saved progress. It lives only in her own browser. */
import { N } from './util.js';

const KEY = 'tulips-22';
export const save = { open: [], end: false, read: false };

try {
  const o = JSON.parse(localStorage.getItem(KEY));
  if (o && Array.isArray(o.open)) Object.assign(save, o, { open: o.open.filter(i => Number.isInteger(i) && i >= 0 && i < N) });
} catch (e) {}

export const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
export const reset = () => { Object.assign(save, { open: [], end: false, read: false }); keep(); };
