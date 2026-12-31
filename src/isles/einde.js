// Het Einde, het zevende en laatste eiland over zee (level 92 tot 100). Hier houdt de kaart op, want hier ligt het papier waar
// de hele wereld op getekend is: een bureau zo groot als een land, met losse vellen, potloden en een omgevallen pot inkt. Alles
// is wit, tot jij er weer kleur in brengt (game/kleur.js). Achteraan staat De Punt te wachten, al sinds de eerste zin.
// Dit bestand bevat alles van het eiland behalve de bouwwerken en de gevechten.
import { T } from '../gfx/textures.js';
import { clamp, hash, noise, smooth } from '../core/util.js';
import { SITES, gate } from './einde_sites.js';

const { abs, cbrt, cos, floor, hypot, max, sin } = Math, H = (o) => ({ kind: 'humanoid', ...o });
/** De vellen op het bureau: [x, z, halve breedte, halve diepte, draai, hoeveel blokken dik, soort papier]. */
const SHEETS = [
  [0, 126, 42, 40, 0.07, 1, 'lijn'], [2, 44, 46, 38, -0.05, 2, 'lijn'], [-76, 12, 38, 50, 0.22, 1, 'leeg'], [68, 8, 42, 40, -0.2, 1, 'ruit'], [0, -52, 54, 34, 0.1, 2, 'leeg'], [0, -128, 38, 34, -0.04, 3, 'leeg'],
  [-62, -110, 32, 28, 0.36, 2, 'lijn'], [62, -106, 34, 32, -0.34, 2, 'leeg'], [-108, 64, 32, 34, 0.3, 2, 'ruit'], [102, 62, 34, 34, 0.36, 2, 'lijn'], [118, -36, 28, 38, 0.12, 1, 'leeg'], [-46, 92, 26, 24, -0.26, 2, 'leeg'], [50, 98, 26, 24, 0.2, 3, 'ruit'],
];
/** Plakbriefjes: [x, z, halve breedte, draai, kleur]. */
const NOTES = [[-22, 72, 4, 0.3, 0], [30, 22, 4.5, -0.4, 1], [-40, -14, 4, 0.7, 2], [22, -92, 4, 0.2, 0], [88, -14, 5, -0.2, 2], [-92, -18, 4.5, 0.5, 1], [72, 84, 4, 0.1, 0], [-70, 116, 5, -0.5, 1], [-28, 132, 3.5, 0.2, 2], [104, 18, 4, 0.6, 0]];
const STICKY = [T.CARPET, T.CLOTH, T.MOSSY];
/** Op welk vel ligt deze plek? u en v zijn meters op dat vel. */
function sheet(x, z) {
  for (const [cx, cz, h, a, c] of NOTES) { const u = (x - cx) * cos(a) - (z - cz) * sin(a), v = (x - cx) * sin(a) + (z - cz) * cos(a); if (abs(u) < h && abs(v) < h) return { note: c, u, v, k: 0 }; }
  let best = null;
  for (const [cx, cz, hw, hd, a, k, kind] of SHEETS) { const u = (x - cx) * cos(a) - (z - cz) * sin(a), v = (x - cx) * sin(a) + (z - cz) * cos(a); if (abs(u) < hw && abs(v) < hd && !(best?.k > k)) best = { k, kind, u, v, hw }; }
  return best;
}
/** De Verfrommelde Berg: één groot vel dat iemand kwaad in elkaar geknepen heeft. */
const PEAK = [-112, -62], crumple = (x, z) => smooth(50, 8, hypot(x - PEAK[0], z - PEAK[1]) + (noise(x * 0.07, z * 0.07, 931) - 0.5) * 14);
const ruit = (v) => ((floor(v) % 6) + 6) % 6 === 0;

const land = {
  apart: [[-64, 5, 2], [-35, -47, 2], [69, -47, 2]], // kisten bovenop iets: test/einde.test.js klimt erheen
  size: 480, shore: 178, start: [0, 156], harbour: [0, 168], path: T.DIRT, chests: 11, soft: true, liquid: 4, beach: T.SAND, rock: T.PAPER, field: [0, -40], fray: 7,
  /** Een bureau heeft rechte randen en ronde hoeken. */
  outline: (x, z) => cbrt(abs(x) ** 3 + abs(z) ** 3) * 1.03,
  height(x, z) {
    const s = sheet(x, z), k = crumple(x, z), fold = abs(noise(x * 0.09, z * 0.09, 932) - 0.5) + abs(noise(x * 0.19, z * 0.19, 933) - 0.5) * 0.5;
    return 1.6 + (s ? (s.note !== undefined ? 1 : s.k * 0.5) : 0) + k * (15 - fold * 16) + (s ? 0 : (noise(x * 0.02, z * 0.02, 934) - 0.5) * 0.4);
  },
  surface({ x, z, y, steep, n, f }) {
    if (y < 0.8) return T.SAND;
    if (crumple(x, z) > 0.12) return steep > 2.4 ? T.ICE : T.SNOW;
    const d = abs(hypot(x - 84, z - 30) - 13);
    if (d < 0.9 || (d < 1.4 && f > 0.6)) return T.SANDSTONE; // hier heeft een kopje gestaan
    const s = sheet(x, z);
    if (!s) return T.PLANK;
    if (s.note !== undefined) return STICKY[s.note];
    if (s.kind === 'lijn' && abs(s.u + s.hw * 0.72) < 0.7) return T.COBBLE;
    if (s.kind === 'lijn' ? ruit(s.v) : s.kind === 'ruit' && (ruit(s.u) || ruit(s.v))) return T.MARBLE;
    if (noise(x * 0.05, z * 0.05, 935) > 0.7 && ((floor(x + z) % 3) + 3) % 3) return T.GRASS; // iemand heeft hier gras gekrast
    return hash(floor(x), floor(z), 936) > 0.997 ? T.MUD : T.PAPER;
  },
  roads: [
    { pts: [[0, 166], [0, 150], [0, 128], [0, 106], [0, 84], [0, 62]], w: 2.4 }, { pts: [[0, 28], [0, 6], [0, -20], [0, -52], [0, -84], [0, -112]], w: 2.4 },
    { pts: [[0, 92], [20, 95], [38, 96]] }, { pts: [[0, 90], [-20, 92], [-35, 92]] }, { pts: [[14, 48], [26, 54], [36, 56]] }, { pts: [[0, 8], [-26, 7], [-47, 6]] }, { pts: [[0, 6], [26, 4], [47, 4]] },
    { pts: [[72, 8], [92, 24], [102, 40]] }, { pts: [[-76, 10], [-96, 26], [-106, 40]] }, { pts: [[0, -34], [-10, -36], [-19, -37]] }, { pts: [[0, -44], [26, -47], [49, -48]] }, { pts: [[-46, -46], [-72, -54], [-94, -60], [-106, -62]] },
    { pts: [[0, -82], [-24, -98], [-47, -109]] }, { pts: [[0, -82], [20, -94], [41, -104]] }, { pts: [[74, -48], [98, -44], [117, -41]] },
  ],
  flat: [],
  side: Object.fromEntries([T.PAPER, T.MARBLE, T.COBBLE, T.GRASS, T.DIRT, T.SNOW, T.ICE, T.SANDSTONE, T.MUD, T.CARPET, T.CLOTH, T.MOSSY].map((k) => [k, T.PAPER])), // de zijkant van een stapel papier is papier
  distant: { [T.MARBLE]: T.PAPER, [T.MUD]: T.PAPER, [T.COBBLE]: T.PAPER }, // van ver zie je geen lijntjes
  pois: [
    ['kladblok', 0, 44, { r: 14, chest: 1, q: 0, name: 'Het Kladblok' }], ['boekentoren', 48, 96, { r: 9, chest: 1, rune: 1, q: 3, name: 'De Boekentoren' }], ['prullenbak', -46, 92, { r: 9, chest: 1, mobs: 4, q: 1, name: 'De Prullenbak' }],
    ['vouwwerf', 48, 56, { r: 11, q: 3, name: 'De Vouwwerf' }], ['potlodenbos', -61, 6, { r: 13, chest: 1, mobs: 4, q: 1, name: 'Het Potlodenbos' }], ['maquette', 60, 4, { r: 12, chest: 1, q: 3, name: 'De Maquette' }],
    ['koffie', 108, 52, { r: 10, chest: 1, rune: 1, q: 3, name: 'De Koffiekop' }], ['inktpot', -114, 52, { r: 12, chest: 1, mobs: 3, q: 1, name: 'De Omgevallen Inktpot' }], ['typemachine', -33, -38, { r: 13, chest: 1, q: 1, name: 'De Typemachine' }],
    ['gumberg', 62, -48, { r: 11, chest: 2, mobs: 4, q: 3, name: 'De Gumberg' }], ['berg', PEAK[0], PEAK[1], { r: 5, chest: 2, rune: 1, q: 0, flat: false, name: 'De Verfrommelde Berg' }], ['stekkerdoos', -58, -112, { r: 10, chest: 1, q: 1, name: 'De Stekkerdoos' }],
    ['bureaulamp', 54, -108, { r: 11, chest: 1, q: 3, name: 'De Bureaulamp' }], ['rand', 128, -40, { r: 10, rune: 1, q: 3, name: 'De Rand van het Papier' }],
  ],
  giants: { kat: [96, -92] },
  winds: [['vouwwind', 'de Vouwwind', -34, 140, 40], ['tochtwind', 'de Tochtwind', 38, 142, 38]],
  /** Het snoer van de lamp, vanaf de stekker. */
  cable: [[-50, -100], [-36, -90], [-16, -86], [8, -87], [26, -92], [40, -99], [48, -104]],
  /** Het papieren vliegtuig: [naam, x, z, hoogte boven de grond, zoveel tellen wachten]. Ertussen liggen bochten zonder naam. */
  plane: [
    ['De Vouwwerf', 53.6, 56, 0, 7], [null, 78, 74, 13], [null, 98, 88, 16], [null, 124, 70, 15], ['De Koffiekop', 122, 40, 0, 5], [null, 126, 14, 14], [null, 122, -14, 12], ['De Rand van het Papier', 113, -28, 0, 5], [null, 102, -58, 16], [null, 84, -82, 22],
    ['De Bureaulamp', 66, -92, 0, 6], [null, 40, -78, 16], [null, 14, -74, 22], [null, -18, -80, 20], ['De Stekkerdoos', -42, -96, 0, 5], [null, -64, -84, 18], [null, -80, -56, 22], [null, -84, -26, 22], ['Het Potlodenbos', -82, 22, 0, 5], [null, -80, 50, 16], [null, -68, 72, 16],
    ['De Prullenbak', -52, 108, 0, 5], [null, -26, 118, 15], [null, 8, 112, 18], [null, 26, 84, 16],
  ],
};

const kill = (mobs, n, label) => ({ type: 'kill', mobs, n, label }), it = (type, rarity) => ({ type, rarity });
export const einde = {
  id: 'einde', name: 'Het Einde', the: '', land,
  camp: { name: 'Kamp Voorwoord', x: 0, z: 143 },
  lit: 'Op de kaft van het grote boek is een naam doorgestreept. Er staat nu een andere. Ga maar eens kijken.',
  chart: { pos: [0.43, 0.77], text: 'Hier houdt de kaart op. Er staat alleen een pijltje, en de naam: Het Einde.', warn: 'Verder is er nog niets getekend. Neem iets mee om op terug te komen.' },

  zone: {
    name: 'Het Einde', levels: [92, 98], deg: null, map: '#e8dfc8', fog: '#f4ecdc', sky: '#6ab4f0',
    mobs: { propje: 2.4, schaar: 1.8, punaise: 1.9, nietmachine: 1.4, gummetje: 1.3, kladversie: 1.8, vliegtuigje: 2, passer: 1.5 }, night: { kladversie: 3.4, schaar: 2.6 },
    animals: ['papiervlinder', 'zilvervisje', 'papiervlinder'],
    dungeon: { name: 'Het Dikke Boek', levels: [98, 99], boss: 'punt', bossLevel: 100, x: 0, z: -122, q: 0, theme: 'einde', wall: '#e8dcc0', floor: '#e4d8bc', light: '#fff0c8', mobs: { boekenwurm: 2.4, zetduivel: 2.2, kladversie: 1.8, gummetje: 1.2, propje: 1.6, passer: 1.2 } },
  },

  look: {
    ground: {
      [T.PAPER]: ['#fbf6ea', '#f3ecdb'], [T.MARBLE]: ['#6fa4ec', '#6498e0'], [T.COBBLE]: ['#f06a6a', '#e45c5c'], [T.PLANK]: ['#b9834f', '#a87242'], [T.SAND]: ['#6a5a86', '#5a4c78'], [T.GRASS]: ['#86d060', '#74c050'], [T.DIRT]: ['#a29c96', '#948e88'],
      [T.SNOW]: ['#fffaf0', '#efe8d8'], [T.ICE]: ['#e4dcca', '#d8cfbb'], [T.SANDSTONE]: ['#a8703a', '#986230'], [T.MUD]: ['#2a2f58', '#22264a'], [T.CARPET]: ['#ffe45a', '#f8d848'], [T.CLOTH]: ['#ff9ac8', '#f48abc'], [T.MOSSY]: ['#a8e07a', '#98d46c'], [T.STONE]: ['#e4dcca', '#d8cfbb'],
    },
    tufts: ['#5ab848', '#1c1a2c'], lush: 0.045, gleam: 0, far: { potlood: ['#e8a04a', 6, 0.6, 0.6], schetsboom: ['#7ac85a', 3.4, 2, 1.6] },
    place: [70, 380, 0.3, 0, { pluis: 0.25 }], cloud: '#ffffff', weather: { regen: 0.16, onweer: 0.06 },
    flora: { trees: { potlood: 2.6, schetsboom: 3, letter: 0.8 }, density: 0.05, small: { streepjes: 1.2, bloempje: 2.4, prop: 1.1, krul: 1, clip: 0.6, punaisje: 0.6, kruimel: 0.7 }, smallDensity: 0.11 },
    stone: ['#efe6d2', T.PAPER], cloth: '#e8303a',
    ambient: [['krabbel', 'whisper', 'blad', 'krabbel'], ['whisper', 'krabbel', 'blad', 'whisper']], wind: 0.3, floor: [900, 0.12],
    song: { bpm: 72, root: 48, scale: 'majeur', chords: [0, 4, 5, 3, 0, 4, 3, 4], pad: 0.7, arp: 'harp', arpV: 0.6, lead: 'fluit', leadV: 0.7, bass: 0.4, beat: 'dans' },
    indoor: 1.5,
  },
  sites: SITES, gate,
  theme: { einde: {
    style: 'steen', cloth: ['#e8303a', '#e8b84a'], emblem: T.CLOTH, flame: '#ffe8a0', wall: T.PAPER, floor: T.PAPER, ceil: T.PAPER, trim: '#1c1a2c', trimT: T.PLAIN, torch: '#fff0c8', sky: '#f4ecd8', plans: { vlak: 1, zuilen: 1.4, balkon: 1.4, kloof: 1.2, kuil: 1.2 }, deep: 'water', frieze: [T.GLYPH, '#c8b88a'],
    props: ['boekje', 'inktpotje', 'pennen', 'prop', 'krat'], hazard: null, air: { stof: 0.5 },
    tiers: [{ name: 'De Kaft', wall: '#8a3040', floor: '#a8764a', dress: 'kaft', wallT: T.CLOTH, floorT: T.PLANK }, { name: 'De Kantlijn', wall: '#efe6d0', floor: '#e6dcc4', dress: 'kantlijn' }, { name: 'De Laatste Bladzijde', wall: '#fbf6ea', floor: '#f4eddc', dress: 'bladzijde' }],
  } },

  // ---------- Wie er rondloopt ----------
  mobs: {
    propje: { name: 'Propje', hp: 0.75, dmg: 0.95, speed: 5, range: 1.9, sound: 'prop', model: { kind: 'propje', skin: '#fffaf0', cloth: '#efe6d2' }, ai: { pack: true, charge: { cd: 5.5, range: 11, speed: 14, time: 0.8 }, ontvouw: true } },
    schaar: { name: 'Knipschaar', hp: 1.05, dmg: 1.25, speed: 5, range: 2.8, sound: 'knip', model: { kind: 'schaar', skin: '#c8d4e0', cloth: '#e8303a', scale: 1.1 }, ai: { knip: 5.5 } },
    punaise: { name: 'Punaise', hp: 0.95, dmg: 1.1, speed: 4, range: 2, sound: 'metal', model: { kind: 'punaise', skin: '#ffc81e', cloth: '#c8d4e0' }, ai: { prik: 5 } },
    nietmachine: { name: 'Nietmachine', hp: 1.35, dmg: 1.15, speed: 3.2, range: 2.8, sound: 'niet', model: { kind: 'nietmachine', skin: '#2f6ae8', cloth: '#3a3a4a', scale: 1.15 }, ai: { niet: 6 } },
    gummetje: { name: 'Gummetje', hp: 1, dmg: 0.9, speed: 4.2, range: 2.1, sound: 'krabbel', model: { kind: 'gummetje', skin: '#ff9ab8', cloth: '#2f6ae8' }, ai: { gumt: 6.5 } },
    kladversie: { name: 'Kladversie', hp: 1.1, dmg: 1.1, speed: 4.6, range: 2.3, sound: 'krabbel', model: { kind: 'kladversie', skin: '#fbf6ea', cloth: '#1c1a2c', scale: 1.1 }, ai: { overteken: 5.5 } },
    vliegtuigje: { name: 'Papieren Vliegtuigje', hp: 0.7, dmg: 1.1, speed: 5.4, range: 2, sound: 'whoosh', model: { kind: 'vliegtuigje', skin: '#fbf6ea', cloth: '#e8303a' }, ai: { fly: 1.6, pack: true, duikvlucht: 5 } },
    passer: { name: 'Passer', hp: 1.2, dmg: 1.2, speed: 4, range: 2.6, sound: 'metal', model: { kind: 'passer', skin: '#b8c4d4', cloth: '#5ab848', scale: 1.15 }, ai: { cirkel: 6 } },
    boekenwurm: { name: 'Boekenwurm', hp: 1.3, dmg: 1.2, speed: 4.4, range: 2.5, sound: 'krabbel', model: { kind: 'boekenwurm', skin: '#a8d85a', cloth: '#e8a02a', scale: 1.1 }, ai: { burrow: true } },
    zetduivel: { name: 'Zetduivel', hp: 0.9, dmg: 1, speed: 4.6, range: 12, sound: 'cackle', model: { kind: 'zetduivel', skin: '#d8303a', cloth: '#2a2434' }, ai: { drukfout: 7.5, shot: { color: '#e8404a', speed: 11.5 } } },
  },
  critters: {
    papiervlinder: { name: 'Papieren vlinder', speed: 1.6, model: { kind: 'papiervlinder', skin: '#ff9ac8', cloth: '#ffc81e' } },
    zilvervisje: { name: 'Zilvervisje', speed: 2.6, model: { kind: 'zilvervisje', skin: '#c8d0dc' } },
  },
  bosses: {
    punt: {
      name: 'De Punt', hp: 35, dmg: 2.1, speed: 3.8, range: 4.2, phases: 5, minion: 'propje', guard: 'zetduivel', shot: '#3a3850', sound: 'stempel', specials: ['stuiter', 'puntjes', 'dubbel', 'uitroep', 'vraag', 'beletsel', 'letters'],
      perPhase: [['stuiter', 'puntjes'], ['dubbel', 'stuiter', 'puntjes'], ['uitroep', 'dubbel', 'puntjes'], ['vraag', 'uitroep', 'stuiter'], ['beletsel', 'letters', 'vraag', 'uitroep']], // elke fase is een ander leesteken
      line: 'Tot hier. En niet verder. Punt.',
      model: { kind: 'punt', skin: '#16141f', cloth: '#ffffff', scale: 1.3 },
    },
  },
  giants: { kat: { name: 'De Kat', zone: 'einde', level: 98, base: 'schaar', hp: 21, scale: 1, specials: ['poot', 'haarbal', 'slam'], look: { kind: 'kat', skin: '#e8943a', cloth: '#fff4e4', scale: 1.9 }, sleeps: ['De Kat is moe', 'Ze gaat op haar zij liggen en begint te spinnen'] } },
  ways: {
    punt: {
      trick: 'hoofdstuk', hint: 'Slaat hij het grote boek open, dan komt er een hoofdstuk uit dat jij al kent. Doe wat je daar geleerd hebt.', hit: 'Hij heeft het boek nooit gelezen. Jij wel. Je was erbij.',
      mercy: 'Weet je wat er na een punt komt? Niets. Daar sta ik, al sinds de eerste zin. Naast niets. Niemand is ooit tot hier gekomen.', spared: 'Je pakt het potlood en tekent een staartje aan hem. Hij kijkt achterom. "Een komma," zegt hij zacht. En dan, voor het eerst: "En toen?"', gift: { name: 'Zijn staartje', text: '4% meer schade en 4% meer leven', bonus: { dmgPct: 4, hpPct: 4 } },
    },
  },

  // ---------- Buit en gear ----------
  spoils: {
    snippers: { name: 'Handvol snippers', look: 'dust', c: '#fffaf0', c2: '#e8dfc8', rare: 'gewoon', zone: 'einde' },
    ezelsoor: { name: 'Ezelsoor', look: 'scroll', c: '#f4ecd6', c2: '#c8b88a', rare: 'zeldzaam', zone: 'einde' },
    schaarpunt: { name: 'Punt van een schaar', look: 'fang', c: '#c8d4e0', c2: '#8a94a8', rare: 'gewoon', zone: 'einde' },
    knipsel: { name: 'Knipsel van een sterretje', look: 'star', c: '#e8303a', c2: '#ffb0b8', rare: 'ongewoon', zone: 'einde' },
    prikpunt: { name: 'Kopje van een punaise', look: 'medal', c: '#ffc81e', c2: '#c8941e', rare: 'gewoon', zone: 'einde' },
    nietjes: { name: 'Doosje nietjes', look: 'ingot', c: '#c8d4e0', c2: '#8a94a8', rare: 'gewoon', zone: 'einde' },
    nietveer: { name: 'Veer uit een nietmachine', look: 'ring', c: '#b8c4d4', c2: '#2f6ae8', rare: 'zeldzaam', zone: 'einde' },
    gumkruim: { name: 'Gumkruimels', look: 'dust', c: '#ff9ab8', c2: '#e87a9a', rare: 'gewoon', zone: 'einde' },
    gumrest: { name: 'Iets wat uitgegumd was', look: 'veil', c: '#f4f0e6', c2: '#ffffff', rare: 'zeldzaam', zone: 'einde', glow: 0.3 },
    krabbel: { name: 'Losse krabbel', look: 'web', c: '#3a3850', c2: '#1c1a2c', rare: 'gewoon', zone: 'einde' },
    slechtidee: { name: 'Slecht idee', look: 'orb', c: '#6a5a8a', c2: '#b8a8e0', rare: 'ongewoon', zone: 'einde', glow: 0.4 },
    vouwvleugel: { name: 'Gevouwen vleugel', look: 'wing', c: '#fbf6ea', c2: '#d8cfbb', rare: 'gewoon', zone: 'einde' },
    passerpunt: { name: 'Naald van een passer', look: 'sting', c: '#c8d4e0', c2: '#5ab848', rare: 'gewoon', zone: 'einde' },
    rondje: { name: 'Volmaakt rondje', look: 'pearl', c: '#ffffff', c2: '#b8c4d4', rare: 'episch', zone: 'einde', glow: 0.3 },
    leesbril: { name: 'Leesbril van een wurm', look: 'necklace', c: '#e8b84a', c2: '#a8e0f0', rare: 'zeldzaam', zone: 'einde' },
    loodletter: { name: 'Loden letter', look: 'tablet', c: '#8a8a9a', c2: '#c8c8d8', rare: 'gewoon', zone: 'einde' },
    drukfoutje: { name: 'Drukvout', look: 'book', c: '#d8303a', c2: '#fbf6ea', rare: 'ongewoon', zone: 'einde' },
    kattenbel: { name: 'Belletje van De Kat', look: 'goblet', c: '#ffd04a', c2: '#e8303a', rare: 'episch', zone: 'einde', trophy: 'kat', glow: 0.4 },
    laatstewoord: { name: 'Het laatste woord', look: 'crown', c: '#1c1a2c', c2: '#ffe8a0', rare: 'legendarisch', zone: 'einde', trophy: 'punt' },
  },
  drops: {
    propje: ['snippers', 'ezelsoor'], schaar: ['schaarpunt', 'knipsel'], punaise: ['prikpunt', 'knipsel'], nietmachine: ['nietjes', 'nietveer'], gummetje: ['gumkruim', 'gumrest'], kladversie: ['krabbel', 'slechtidee'], vliegtuigje: ['vouwvleugel', 'ezelsoor'],
    passer: ['passerpunt', 'rondje'], boekenwurm: ['leesbril', 'snippers'], zetduivel: ['loodletter', 'drukfoutje'],
  },
  crafts: {
    inktvingers: { name: 'Handschoenen met inktvingers', slot: 'gloves', zone: 'einde', rare: 'episch', color: '#fbf6ea', trim: '#2f3a8a', affixes: { crit: 1.5, haste: 1.4, dmgPct: 1.2 }, need: { krabbel: 8, nietveer: 1 } },
    kartonnen: { name: 'Kartonnen borstplaat', slot: 'armor', zone: 'einde', rare: 'episch', color: '#c89a62', trim: '#1c1a2c', affixes: { hpPct: 1.6, armorPct: 1.5, regen: 1.1 }, need: { snippers: 10, ezelsoor: 1 } },
    zinwapen: { of: 'van de mooiste zin', slot: 'weapon', zone: 'einde', rare: 'legendarisch', color: '#ffe8a0', trim: '#e8303a', affixes: { dmgPct: 1.8, critdmg: 1.5, leech: 1.2, crit: 1.4 }, need: { kattenbel: 1, passerpunt: 8, rondje: 1 } },
    setpalet: { set: 'palet', zone: 'einde', rare: 'episch', need: { laatstewoord: 1, prikpunt: 8, slechtidee: 4 } },
  },
  sets: {
    palet: { name: 'Palet', of: 'van het Palet', zone: 'einde', color: '#e8303a', trim: '#ffc81e', bonus: { 2: { crit: 4, hpPct: 9 }, 3: { dmgPct: 16 }, 5: { power: 'paint' } }, text: { 2: '+4% kritiek en +9% leven', 3: '+16% schade', 5: 'Je treffers verven een vijand rood, dan geel, dan blauw. Met alle drie de kleuren spat hij open: 90% schade op alles binnen 4,5 meter' } },
  },
  uniques: {
    vulpen: { name: 'De Vulpen', type: 'weapon', kind: 'speer', min: 93, power: 'ink', color: '#2f3a8a', affixes: { dmgPct: 1.4, crit: 1.3 }, text: 'Elke vierde treffer trekt een streep inkt van twaalf meter: 110% schade aan alles op de lijn, en wie erin staat, wordt traag.' },
    elastiek: { name: 'Het Elastiek', type: 'weapon', kind: 'boog', min: 94, power: 'stretch', color: '#e8a04a', affixes: { dmgPct: 1.4, critdmg: 1.3 }, text: 'Hoe langer je wacht, hoe strakker hij staat. Elke tel zonder treffer maakt je volgende treffer 25% sterker, tot 150%.' },
    gummetjering: { name: 'Het Gummetje', type: 'ring', min: 96, power: 'erase', color: '#ff9ab8', affixes: { hpPct: 1.4, leech: 1.2 }, text: 'Een op de zeven klappen die je krijgt, wordt uitgegumd. Die is dus nooit gebeurd.' },
    komma: { name: 'De Komma', type: 'amulet', min: 99, power: 'comma', color: '#1c1a2c', affixes: { crit: 1.4, cdr: 1.4 }, from: 'einde', hard: true, text: 'Het gaat altijd verder. Elke vijand die je verslaat, maakt al je tijdelijke bonussen drie tellen langer, en je vaardigheden zijn een tel eerder klaar.' },
  },

  // ---------- Wie er woont en wat ze willen ----------
  npcs: {
    voorwoord: { name: 'Meneer Voorwoord', role: 'Kamp Voorwoord', does: 'shop', zone: 'einde', lines: ['Dames en heren, beste lezer. Voor wij beginnen, zou ik graag eerst willen beginnen met een begin.', 'Ik kom straks ter zake. Maar niet nu. Nu kom ik eerst tot de aanleiding.', 'Ik verkoop ook dingen. Daarover later meer. Of nu, als het moet.'], look: { skin: '#e8b48a', cloth: '#5a4a6a', legs: '#3a3444', hair: '#f4f0e6', beard: true, glasses: '#e8b84a', hat: 'pet', hatColor: '#5a4a6a' } },
    schets: { name: 'Schets', role: 'Het Kladblok', poi: 'Het Kladblok', spot: [0, 3.4], lines: ['Niet bewegen! Je bent ingekleurd. Helemaal. Zelfs je schoenen.', 'Ik ben met potlood getekend. Als het regent, blijf ik binnen.', 'Ze zouden me later afmaken. Later, dat is hier een ander woord voor nooit.'], look: { skin: '#fbf6ea', cloth: '#f4eedd', legs: '#efe6d2', hair: '#d8cfbb', robe: true } },
    vouw: { name: 'Tante Vouw', role: 'De Vouwwerf', poi: 'De Vouwwerf', spot: [-1, 6], lines: ['Eén keer vouwen is een kaart. Vier keer vouwen is een boot. Zeven keer kan niet. Ik heb het geprobeerd.', 'Mijn vliegtuig is nog nooit neergestort. Het is wel eens geland op een plek die niet de bedoeling was.', 'Zit er een kreukel in je dag? Omdraaien en opnieuw vouwen.'], look: { skin: '#c8906a', cloth: '#ff9ac8', robe: true, hair: '#4a3444', hat: 'bandana', hatColor: '#fbf6ea', cheeks: '#e87a80' } },
    zetter: { name: 'Baas Zetter', role: 'De Typemachine', poi: 'De Typemachine', spot: [0, 11], lines: ['Hij wordt. Met dt. Daar lig ik dus wakker van.', 'De E is versleten. Iedereen wil altijd maar de E.', 'Een zin zonder werkwoord. Zoals deze.'], look: { skin: '#d8a078', cloth: '#3a4a5e', legs: '#2a3444', hair: '#6a4a2a', apron: true, beard: true, glasses: '#3a2a1e', bulky: true } },
    voetnoot: { name: 'De Voetnoot', role: 'De Rand van het Papier', poi: 'De Rand van het Papier', spot: [2.4, 4.4], lines: ['* Dat ben ik. Ik sta altijd helemaal onderaan.', '* Zie ook: hierboven.', '* Niemand leest mij ooit. Behalve jij, nu. Dank je wel.'], look: { skin: '#f0c4a0', cloth: '#8a8894', legs: '#5a5864', hair: '#c8c2b4', scale: 0.62 } },
  },
  quests: {
    ei1: { main: true, giver: 'mare', after: 'dp7', level: 91, name: 'Van de kaart af', text: 'Hier is mijn kaart. Zie je die rand? Daar houdt hij op. Ik ben er een keer langs gevaren, en toen heb ik gekeken. Er is geen waterval, en er zijn geen draken. Er is een bureau. Ik heb het niemand verteld, want wie gelooft dat nu? Jij wel, denk ik. Jij hebt in een walvis gezeten.', done: 'Zie je hoe wit alles is? En kijk naar het water aan je laarzen. Dat is geen water. Dat is inkt. We hebben al die tijd op inkt gevaren.', goals: [{ type: 'visit', zone: 'einde' }], reward: { xp: 0.8, gold: 7, potions: 5 } },
    ei2: { main: true, giver: 'schets', after: 'ei1', level: 92, name: 'Met potlood', text: 'Hoi. Ik ben Schets. Ik ben nooit afgemaakt, en mijn huis ook niet, dus het tocht. Weet je waarom hier niets af is? Het licht ging uit. De Maker zag niets meer en legde het potlood neer. En nu komen de gummetjes, die vegen ons uit, en de propjes rollen door de straat. Kun jij ze even tegenhouden?', done: 'Mijn linkervoet is terug! Ik was hem al kwijt. Kijk, hij beweegt nog.', goals: [kill(['propje'], 5, 'Versla propjes'), kill(['gummetje'], 4, 'Versla gummetjes')], reward: { xp: 1.4, gold: 7, item: it('pants', 'episch') } },
    ei3: { main: true, giver: 'schets', after: 'ei2', level: 93, name: 'Kleur bekennen', text: 'Er zijn drie potloden waar alles mee gemaakt is. Rood, geel en blauw. Meer had de Maker niet nodig, de rest mengde hij. Ze staan nog waar hij ze heeft laten vallen: eentje in Het Potlodenbos, eentje op De Gumberg, en eentje bij De Rand van het Papier. Ze zijn te groot voor mij. Maar jij bent ingekleurd. Naar jou luisteren ze vast.', done: 'Dus dat is blauw. Ik had het me heel anders voorgesteld. Lauwer. Kijk, mijn dak is rood! Ik heb een rood dak!', goals: [{ type: 'kleur', land: 'einde', n: 3, label: 'Geef Het Einde zijn drie kleuren terug' }], reward: { xp: 1.8, gold: 8, item: it('cape', 'episch') } },
    ei4: { main: true, giver: 'schets', after: 'ei3', level: 95, name: 'Van wie is die kat?', text: 'De grote lamp achteraan, dat is het zevende vuur. Hij brandt niet, want de stekker is eruit. En de stekker krijgen we er niet in, want er ligt een kat op het snoer. Niemand weet van wie ze is. Je kunt haar niet optillen, en ze luistert naar geen enkele naam. Speel met haar tot ze moe is. Pas op, ze speelt zoals katten spelen.', done: 'Ze slaapt? Heb je dat belletje van haar gekregen? Dan vindt ze je lief. Of ze denkt dat jij van haar bent. Dat is hetzelfde.', goals: [{ type: 'giant', id: 'kat' }], reward: { xp: 1.8, gold: 10, item: it('amulet', 'episch') } },
    ei5: { main: true, giver: 'schets', after: 'ei4', level: 96, name: 'De stekker', text: 'Het snoer is vrij! Volg het maar, van de lamp naar De Stekkerdoos, dwars over het papier. De stekker is ongeveer zo zwaar als jij. Tillen met je knieën, zegt Meneer Voorwoord. Hij zei het in veertig zinnen.', done: 'Hij flikkerde! Ik heb het gezien! En toen ging hij weer uit. Dat was de lamp niet. Dat was iemand. Er zit iemand in Het Dikke Boek, helemaal achteraan, en die wil niet dat het licht aangaat.', goals: [{ type: 'stekker', land: 'einde', poi: 'De Stekkerdoos', n: 1, label: 'Steek de stekker van de lamp erin' }], reward: { xp: 1.4, gold: 8, item: it('ring', 'episch') } },
    ei6: { main: true, giver: 'schets', after: 'ei5', level: 98, name: 'De laatste bladzijde', text: 'Hij heet De Punt. Hij is niet groot, en hij is niet kwaad. Hij is alleen heel erg klaar. Hij blies alle zeven vuren uit, want zonder licht kan niemand verder schrijven, en dan is het eindelijk zijn beurt. Hij kent elk hoofdstuk uit zijn hoofd, maar hij was er nooit bij. Jij wel. Ga naar de laatste bladzijde. En neem een potlood mee, voor als je iets wilt veranderen.', done: 'Hoorde je dat? Het was stil, en toen ging het gewoon verder. Ik wist het wel. Ik heb nooit van punten gehouden.', goals: [{ type: 'boss', zone: 'einde' }], reward: { xp: 1.6, gold: 10, item: it('armor', 'episch') } },
    ei7: { main: true, giver: 'schets', after: 'ei6', level: 99, name: 'Het zevende vuur', text: 'Nu jij. Het knopje zit onderaan de lamp. Weet je wat het gekke is? Ik wilde altijd ingekleurd worden. Ik heb er elke dag op gewacht. En nu alles kleur heeft, denk ik: wit past eigenlijk overal bij. Doe het licht maar aan. Dan kan iedereen zien wie ik ben.', done: 'Zeven vuren. Alle zeven. Kijk eens naar die stoel daar, achter het bureau. Zie je dat? Er is iemand gaan zitten. En hij pakt een nieuw vel,', goals: [{ type: 'vuur', zone: 'einde' }], reward: { xp: 1, gold: 24, skill: 3, item: it('weapon', 'legendarisch') } },
    ei8: { main: true, giver: 'mare', after: 'ei7', level: 99, name: 'Zeven lichten,', text: 'Daar ben je. Ik heb iets voor je bewaard. Kijk eens over het water, hier, naast mijn schip. Vroeger zag ik daar niets, elke avond weer niets, en toch bleef ik kijken. Kijk jij nu maar.', done: 'Zeven. Ik heb ze geteld, en ik kan niet eens rekenen. Weet je wat ik ga doen? Ik ga varen. Gewoon, omdat het kan. En jij, held? Dit is niet het einde. Daar zijn we al geweest,', goals: [{ type: 'lichten', n: 1, label: 'Kijk over zee, naast het schip van kapitein Mare in Duisterdal' }], reward: { xp: 1.2, gold: 20, skill: 2, item: it('amulet', 'legendarisch') } },

    eis1: { giver: 'voorwoord', level: 92, name: 'Ter zake', text: 'Beste lezer. Alvorens ik u vraag wat ik u wil vragen, een korte inleiding. Het begon op een maandag. Nee, een dinsdag. Hoe dan ook: kisten. Er staan er overal, en ik wil weten wat erin zit. Vijf stuks. Zo, dat was de korte versie. De lange krijgt u als u terugkomt.', done: 'Aha. Goed. Dan nu de lange versie. Waar gaat u heen? Hallo?', goals: [{ type: 'chest', land: 'einde', n: 5, label: 'Open kisten op Het Einde' }], reward: { xp: 1.2, gold: 8, item: it('boots', 'zeldzaam') } },
    eis2: { giver: 'vouw', after: 'ei1', level: 92, name: 'Eerste klas', text: 'Zin in een rondje? Mijn vliegtuig staat boven op de dozen. Eén vel, drie vouwen, en geen enkele schroef. Ga in het midden staan, en blijf van de vleugels af, die zijn van papier. Stap uit bij de volgende halte, en vertel me of het gewiebeld heeft.', done: 'Gewiebeld? Dat hoort. Als het niet meer wiebelt, is het nat.', goals: [{ type: 'vlucht', land: 'einde', poi: 'De Vouwwerf', n: 1, label: 'Vlieg mee met het papieren vliegtuig' }], reward: { xp: 1.1, gold: 7, item: it('cape', 'zeldzaam') } },
    eis3: { giver: 'zetter', after: 'ei1', level: 93, name: 'Zwart op wit', text: 'Deze machine is de oudste van het bureau. Wat zij typt, dat gebeurt. Vroeger typten ze hier hele zomers. Nu durft niemand meer, uit angst voor een spelfout. Spring jij eens op de toetsen. Begin klein. ZON, bijvoorbeeld. Dat is drie letters, en je kunt er weinig mis mee doen.', done: 'Geen enkele fout! Heb je enig idee hoe zeldzaam dat is? Ik moet even gaan zitten.', goals: [{ type: 'typ', land: 'einde', poi: 'De Typemachine', n: 1, label: 'Typ een woord dat de machine kent' }], reward: { xp: 1.2, gold: 8, item: it('gloves', 'episch') } },
    eis4: { giver: 'voetnoot', level: 94, name: '* Zie onder', text: '* Er staan vier stenen die licht geven. Ze staan overal behalve hier. * Nou ja, er staat er ook een hier. * Ik kan er niet bij, want ik mag de onderkant van de bladzijde niet verlaten. * Raak ze aan, alle vier. * Dit was een lange voetnoot. Sorry.', done: '* Bedankt. * Dat meen ik. * In het groot: BEDANKT.', goals: [{ type: 'rune', land: 'einde', n: 4, label: 'Raak de runestenen op Het Einde aan' }], reward: { xp: 1.3, gold: 8, item: it('helm', 'episch') } },
    eis5: { giver: 'schets', after: 'ei2', level: 95, name: 'Het handschrift van de Maker', text: 'Hij hing overal briefjes op, zodat hij niets zou vergeten. En toen vergat hij de briefjes. Er moeten er zeven zijn, geel, op een speld. Lees jij ze eens? Ik kan niet lezen. Ik ben vóór de letters getekend.', done: 'Dat stond er echt? Dat hij niet wilde dat het af was? Dan heeft hij ons niet vergeten. Dan heeft hij ons bewaard.', goals: [{ type: 'briefje', land: 'einde', n: 7, label: 'Lees de briefjes van de Maker' }], reward: { xp: 1.5, gold: 9, item: it('offhand', 'episch') } },
    eis6: { giver: 'vouw', after: 'eis2', level: 96, name: 'Niet rennen met scharen', text: 'Ik heb er niets op tegen dat iemand knipt. Knippen is ook een vak. Maar die scharen daarbuiten rennen, en dat mag niet, dat staat op elk doosje. Vorige week hebben ze mijn mooiste boot doormidden geknipt. Nu heb ik twee halve boten, en die zinken allebei.', done: 'Mooi zo. Dan vouw ik een nieuwe. Met een extra vouw erin, voor de zekerheid.', goals: [kill(['schaar'], 6, 'Versla knipscharen')], reward: { xp: 1.4, gold: 9, item: it('ring', 'episch') } },
  },
  pets: { kommaatje: { name: 'Kommaatje', from: 'einde', model: { kind: 'kommaatje', skin: '#16141f', scale: 0.55 } } },
};
