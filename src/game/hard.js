// Regels voor Heldhaftige en Mythische kerkers.
import { HARD, MODS } from '../data/hard.js';
import { ZONES } from '../data/zones.js';
import { shuffle } from '../core/util.js';

/** Hoogste moeilijkheid die je in dit gebied al gehaald hebt: 0 is alleen normaal, -1 nog niet. */
export const cleared = (p, zone) => (p.bosses.includes(zone) ? p.hard[zone]?.best || 0 : -1);
export const canEnter = (p, zone, hard) => hard <= cleared(p, zone) + 1 && hard < HARD.length;
export const countHard = (p, hard) => Object.values(p.hard).filter((r) => r.best >= hard).length;

/** De twee vloeken die nu in deze kerker klaarstaan. */
export function omens(p, zone) {
  if (!p.omens[zone]) p.omens[zone] = shuffle(Object.keys(MODS)).slice(0, 2);
  return p.omens[zone];
}
export const modsFor = (p, zone, hard) => omens(p, zone).slice(0, HARD[hard].mods || 0);

/** De kerker met levels die meegroeien met de speler. */
export function hardDef(p, zone, hard) {
  const def = ZONES[zone].dungeon, h = HARD[hard];
  if (!hard) return def;
  const L = Math.max(def.bossLevel + h.up[0], p.level + h.up[1]);
  return { ...def, levels: [L - 1, L], bossLevel: L + 1 };
}
/** Houdt bij wat je gehaald hebt. Geeft terug of het de eerste keer was en of je tijd een record is. */
export function finishHard(p, zone, hard, time) {
  const r = (p.hard[zone] ||= { best: 0 }), key = `t${hard}`, first = r.best < hard, record = !(r[key] <= time);
  r.best = Math.max(r.best, hard);
  if (record) r[key] = Math.round(time);
  delete p.omens[zone];
  return { first, record };
}
export const clockTime = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
