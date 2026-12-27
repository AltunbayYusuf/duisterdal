// Bewaren in de browser: drie plekken voor een spel, plus je instellingen.
import { MAX_LEVEL, derive, itemStats, migrate } from '../game/rules.js';
import { CLASSES } from '../data/classes.js';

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

// ---------- Reservekopie ----------
// Een spel staat alleen in deze browser. Met een kopie in een bestand raak je het niet kwijt en kun je op een andere computer verder.
const KIND = 'duisterdal-kopie';
export const copyText = (p) => JSON.stringify({ soort: KIND, versie: 1, gemaakt: new Date().toISOString(), spel: p });
export const copyName = (p) => `duisterdal-${p.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') || 'held'}-level-${p.level}.json`;
/** Leest een kopie terug; null als het geen heel spel van Duisterdal is. Opmaak uit een vreemd bestand gaat eruit. */
export function readCopy(text) {
  const o = parse(String(text).replace(/[<>]/g, '')), s = o?.soort === KIND ? o.spel : o;
  if (s?.v !== 2 || !(s.level >= 1 && s.level <= MAX_LEVEL) || !CLASSES[s.cls] || !Array.isArray(s.bag)) return null;
  try {
    const p = migrate(s);
    derive(p);
    for (const i of [...p.bag, ...p.stash, ...Object.values(p.gear)]) if (i) itemStats(i);
    return p;
  } catch { return null; }
}
/** Zet tekst als bestand bij de downloads. */
export function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
/** Maakt een kopie en onthoudt op welk moment van het spel dat was. */
export function saveCopy(p) {
  p.copied = { at: Date.now(), time: p.time };
  download(copyName(p), copyText(p));
}
/** Van wanneer de laatste kopie is, in woorden. */
export function copyAge(p, now = Date.now()) {
  const days = Math.floor((now - p.copied.at) / 864e5);
  return days < 1 ? 'van vandaag' : days < 2 ? 'van gisteren' : `van ${days} dagen geleden`;
}
/** Anderhalf uur gespeeld zonder kopie? Dan is een herinnering op zijn plaats. */
export const copyDue = (p) => p.level > 4 && p.time - (p.copied?.time || 0) > 5400;

const DEFAULTS = { volume: 0.7, music: 0.45, quality: 'auto', fov: 72, shake: 1, numbers: true, slot: 1 };
export function loadOptions() {
  return { ...DEFAULTS, ...parse(get(OPTS)), sens: Number(get(SENS)) || 1 };
}
export function saveOptions(o) {
  const { sens, ...rest } = o;
  set(OPTS, JSON.stringify(rest));
  set(SENS, sens);
}
