// Alle spelinhoud staat hier. Nieuwe mobs, zones of bazen toevoegen = hier een regel erbij.

export const RARITIES = {
  gewoon: { name: 'Gewoon', color: '#c9c9c9', mult: 1, affixes: 0, price: 1 },
  ongewoon: { name: 'Ongewoon', color: '#5fd35f', mult: 1.12, affixes: 1, price: 2 },
  zeldzaam: { name: 'Zeldzaam', color: '#4f9dff', mult: 1.25, affixes: 2, price: 4 },
  episch: { name: 'Episch', color: '#c56bff', mult: 1.42, affixes: 3, price: 8 },
  legendarisch: { name: 'Legendarisch', color: '#ff9a2e', mult: 1.65, affixes: 4, price: 18 },
};

export const LOOT = {
  mob: { gewoon: 62, ongewoon: 28, zeldzaam: 8, episch: 1.8, legendarisch: 0.2 },
  elite: { ongewoon: 55, zeldzaam: 35, episch: 9, legendarisch: 1 },
  chest: { ongewoon: 55, zeldzaam: 34, episch: 9, legendarisch: 2 },
  boss: { zeldzaam: 58, episch: 33, legendarisch: 9 },
  shop: { gewoon: 45, ongewoon: 42, zeldzaam: 13 },
};

export const SLOTS = {
  weapon: 'Wapen', helm: 'Helm', armor: 'Harnas', boots: 'Laarzen', ring: 'Ring',
};

export const WEAPONS = {
  zwaard: { name: 'Zwaard', dmg: 1, speed: 0.42, range: 2.7, arc: 2.2, icon: '🗡️' },
  bijl: { name: 'Bijl', dmg: 1.75, speed: 0.78, range: 2.9, arc: 2.8, icon: '🪓' },
  boog: { name: 'Boog', dmg: 0.85, speed: 0.55, range: 20, ranged: true, icon: '🏹' },
};
export const SLOT_ICONS = { helm: '🪖', armor: '🛡️', boots: '🥾', ring: '💍' };

export const STATS = {
  str: { name: 'Kracht', info: '+4% schade per punt' },
  vit: { name: 'Vitaliteit', info: '+10 leven per punt' },
  agi: { name: 'Behendigheid', info: '+0,6% kritieke kans en +0,5% loopsnelheid per punt' },
  def: { name: 'Verdediging', info: '+3 pantser per punt' },
};

export const TIERS = [
  { min: 1, name: 'Versleten', color: '#8a6a48' },
  { min: 4, name: 'Leren', color: '#a9713a' },
  { min: 8, name: 'IJzeren', color: '#aab4c0' },
  { min: 13, name: 'Vergulde', color: '#e8bd4a' },
  { min: 19, name: 'Obsidiaan', color: '#5a4a86' },
  { min: 25, name: 'Draken', color: '#d8432e' },
];

const H = (o) => ({ kind: 'humanoid', ...o });
export const MOBS = {
  slijm: { name: 'Slijm', hp: 0.8, dmg: 0.8, speed: 2.6, range: 1.5, model: { kind: 'slime', skin: '#58c94c' } },
  wolf: { name: 'Wolf', hp: 0.8, dmg: 1, speed: 5, range: 1.7, model: { kind: 'beast', skin: '#8b8f99', cloth: '#5f636e' } },
  goblin: { name: 'Goblin', hp: 1, dmg: 1, speed: 3.6, range: 1.8, model: H({ skin: '#6fae3d', cloth: '#7a4a28', scale: 0.8, weapon: 'zwaard' }) },
  spin: { name: 'Bosspin', hp: 0.8, dmg: 1.1, speed: 5, range: 1.8, model: { kind: 'spider', skin: '#33283f', cloth: '#c23b5a' } },
  skelet: { name: 'Skeletschutter', hp: 0.75, dmg: 0.9, speed: 3, range: 12, shot: '#e8e4d0', model: H({ skin: '#ded9c4', cloth: '#8d8872', scale: 0.95, weapon: 'boog' }) },
  ent: { name: 'Boomwachter', hp: 1.8, dmg: 1.3, speed: 2.3, range: 2.2, model: H({ skin: '#6b4a2b', cloth: '#3e7a35', scale: 1.25, bulky: true }) },
  schorpioen: { name: 'Schorpioen', hp: 1, dmg: 1.2, speed: 4.6, range: 1.9, model: { kind: 'spider', skin: '#b0702c', cloth: '#5e2f12', scale: 1.2 } },
  mummie: { name: 'Mummie', hp: 1.5, dmg: 1.1, speed: 2.7, range: 1.9, model: H({ skin: '#d8c89a', cloth: '#bfae7c' }) },
  zandmagier: { name: 'Zandmagiër', hp: 0.8, dmg: 1.1, speed: 3, range: 12, shot: '#ffd23e', model: H({ skin: '#8a5a3a', cloth: '#d99a2b', weapon: 'staf', hood: true }) },
  duivel: { name: 'Vuurduivel', hp: 1, dmg: 1.2, speed: 4.8, range: 1.9, model: H({ skin: '#d13b22', cloth: '#5c1410', horns: true, weapon: 'bijl' }) },
  golem: { name: 'Lavagolem', hp: 2.2, dmg: 1.5, speed: 2.2, range: 2.5, model: H({ skin: '#3b3236', cloth: '#ff6a1f', scale: 1.45, bulky: true }) },
  vuurmagier: { name: 'Vuurmagiër', hp: 0.8, dmg: 1.2, speed: 3.2, range: 13, shot: '#ff6a1f', model: H({ skin: '#2e2430', cloth: '#a3201c', weapon: 'staf', hood: true }) },
};

// Specials: slam = cirkel op de grond, ring = kogels rondom, charge = stormloop, summon = hulp roepen.
export const BOSSES = {
  goblinkoning: { name: 'Goblinkoning Grom', hp: 9, dmg: 1.35, speed: 3.4, range: 3, specials: ['slam', 'summon'], minion: 'goblin', shot: '#9be05a', model: H({ skin: '#5c9a30', cloth: '#a3201c', scale: 1.9, bulky: true, crown: true, weapon: 'bijl' }) },
  spinnenkoningin: { name: 'Spinnenkoningin Arax', hp: 10, dmg: 1.35, speed: 4.4, range: 3.2, specials: ['ring', 'summon', 'charge'], minion: 'spin', shot: '#d65cff', model: { kind: 'spider', skin: '#2a1f38', cloth: '#d65cff', scale: 2.9 } },
  farao: { name: 'Farao Nefkar', hp: 11, dmg: 1.4, speed: 3.2, range: 3, specials: ['ring', 'slam', 'summon'], minion: 'mummie', shot: '#ffd23e', model: H({ skin: '#cdb87a', cloth: '#1f6fb0', scale: 1.9, crown: true, weapon: 'staf' }) },
  vuurdraak: { name: 'Vuurheer Ignarok', hp: 13, dmg: 1.45, speed: 4, range: 3.4, specials: ['slam', 'ring', 'charge', 'summon'], minion: 'duivel', shot: '#ff6a1f', model: H({ skin: '#7a1a12', cloth: '#ff8a1f', scale: 2.2, bulky: true, horns: true, weapon: 'zwaard' }) },
};

export const ZONES = {
  weide: {
    name: 'Groene Weide', levels: [1, 4], ground: ['#6db34a', '#63a843'], fog: '#a9d6ee', map: '#6db34a', mobs: ['slijm', 'wolf', 'goblin'],
    dungeon: { name: 'Goblingrot', levels: [4, 5], boss: 'goblinkoning', bossLevel: 6, x: 14, z: 60, wall: '#6d5c4a', floor: '#4b4038' },
  },
  bos: {
    name: 'Duisterwoud', levels: [6, 10], ground: ['#3f7038', '#386532'], fog: '#5d7f75', map: '#37652f', mobs: ['spin', 'skelet', 'ent'],
    dungeon: { name: 'Spinnennest', levels: [9, 10], boss: 'spinnenkoningin', bossLevel: 11, x: -118, z: 68, wall: '#40384f', floor: '#2f2a38' },
  },
  woestijn: {
    name: 'Zinderzand', levels: [12, 16], ground: ['#dcbf77', '#d3b56c'], fog: '#f0d9a4', map: '#dcbf77', mobs: ['schorpioen', 'mummie', 'zandmagier'],
    dungeon: { name: 'Vergeten Tombe', levels: [15, 16], boss: 'farao', bossLevel: 17, x: 118, z: 68, wall: '#b08d4f', floor: '#7d6640' },
  },
  vulkaan: {
    name: 'Asvlakte', levels: [19, 24], ground: ['#4a4044', '#41383c'], fog: '#6b3a34', map: '#5a3a38', mobs: ['duivel', 'golem', 'vuurmagier'],
    dungeon: { name: 'Vuurburcht', levels: [22, 24], boss: 'vuurdraak', bossLevel: 25, x: 0, z: -138, wall: '#4a2a2c', floor: '#2b2023' },
  },
};
