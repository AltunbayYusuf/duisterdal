// De eilanden over zee, van licht naar zwaar. Elk eiland is één pakket met zijn eigen land, vijanden, buit, mensen en
// eindbaas. De gewone tabellen (vijanden, buit, opdrachten...) nemen hier hun deel uit mee met `all`.
import { storm } from './storm.js';
import { zwam } from './zwam.js';
import { koper } from './koper.js';
import { zout } from './zout.js';
import { wolk } from './wolk.js';
import { diep } from './diep.js';
import { einde } from './einde.js';

export const HOME = 'duisterdal';
export const ISLES = [storm, zwam, koper, zout, wolk, diep, einde];
export const ISLE = Object.fromEntries(ISLES.map((i) => [i.id, i]));
/** Alles van één soort van alle eilanden samen, zoals all('mobs'). */
export const all = (k) => Object.assign({}, ...ISLES.map((i) => i[k]));
/** Het uiterlijk van elk eiland: kleuren, planten, weer en geluid. */
export const looks = (k) => Object.fromEntries(ISLES.map((i) => [i.id, i.look[k]]));
/** Op welk eiland een gebied ligt. Over zee heten een eiland en zijn gebied hetzelfde. */
export const landOf = (zone) => (ISLE[zone] ? zone : HOME);
