// De gevechten van de eilanden over zee: aanvallen van eindbazen, hun kamers en listen, krachten van gear en gevaar uit
// de lucht. Elk eiland heeft er een eigen bestand voor. Alles wordt pas opgezocht op het moment dat het nodig is.
import * as mastery from '../game/mastery.js';
import * as storm from './storm_fight.js';
import * as zwam from './zwam_fight.js';
import * as koper from './koper_fight.js';
import * as zout from './zout_fight.js';
import * as wolk from './wolk_fight.js';
import * as diep from './diep_fight.js';
import * as einde from './einde_fight.js';

const BY = { storm, zwam, koper, zout, wolk, diep, einde }, ALL = [...Object.values(BY), mastery];
/** Zoekt iets op bij alle eilanden, zoals find('SPECIALS', 'golf'). */
export const find = (kind, key) => { for (const isle of ALL) { const o = isle[kind]?.[key]; if (o) return o; } return null; };

/** Laat elke bijzondere kracht die je hebt iets doen: bij raken, doden, geraakt worden, wegduiken, een vaardigheid of gewoon elke halve tel. */
export const powers = (g, hook, ...args) => { for (const k of g.d.powers) find('POWERS', k)?.[hook]?.(g, ...args); };
/** Hoeveel meer of minder schade door die krachten: 1 is gewoon. */
export const factor = (g, hook, ...args) => { let f = 1; for (const k of g.d.powers) f *= find('POWERS', k)?.[hook]?.(g, ...args) ?? 1; return f; };
/** Vangt een van die krachten deze klap helemaal op? */
export const ward = (g, o) => { for (const k of g.d.powers) if (find('POWERS', k)?.ward?.(g, o)) return true; return false; };
/** Wat er op het eiland zelf gebeurt, zoals bliksem die vlak bij je inslaat. */
export const air = (g, dt) => BY[g.world.land.id]?.air?.(g, dt);
/** Er is een vijand gestorven. Op sommige eilanden blijft hij dan niet altijd liggen. */
export const died = (g, m) => BY[g.world.land.id]?.died?.(g, m);
