// Bewaren in de browser: drie plekken voor een spel, plus je instellingen.
import { migrate } from '../game/rules.js';

export const SLOTS_N = 3;
const KEY = (n) => `duisterdal-2-spel-${n}`, OLD = 'duisterdal-save-1', OPTS = 'duisterdal-opties', SENS = 'duisterdal-sens';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };

/** Leest een spel; een spel uit versie 0.3 verschijnt op de eerste vrije plek. */
export function loadSlot(n) {
  const s = parse(get(KEY(n)));
  if (s?.level) return migrate(s);
  if (n === 1 && !get('duisterdal-2-overgezet')) { const old = parse(get(OLD)); if (old?.level > 1) return migrate(old); }
  return null;
}
export const saveSlot = (n, p) => { if (n === 1) set('duisterdal-2-overgezet', '1'); return set(KEY(n), JSON.stringify(p)); };
export function deleteSlot(n) { try { localStorage.removeItem(KEY(n)); if (n === 1) localStorage.setItem('duisterdal-2-overgezet', '1'); } catch { /* opslag geblokkeerd */ } }

const DEFAULTS = { volume: 0.7, music: 0.45, quality: 'auto', fov: 72, shake: 1, numbers: true, slot: 1 };
export function loadOptions() {
  return { ...DEFAULTS, ...parse(get(OPTS)), sens: Number(get(SENS)) || 1 };
}
export function saveOptions(o) {
  const { sens, ...rest } = o;
  set(OPTS, JSON.stringify(rest));
  set(SENS, sens);
}
