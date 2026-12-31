// Het Verdronken Rijk, het zesde eiland over zee (level 82 tot 92). Van bovenaf zie je een dijk, de punt van een toren en een
// gouden kraan zo groot als een huis. De rest staat op de bodem: een hele stad, dertien meter diep. Je loopt over de weg het
// water in, en ademen gaat gewoon door. Er rijdt een bus. Het is een walvis.
// Dit bestand bevat alles van het eiland behalve de bouwwerken en de gevechten.
import { T } from '../gfx/textures.js';
import { clamp, fbm, lerp, noise, smooth } from '../core/util.js';
import { SITES, gate } from './diep_sites.js';

const { abs, atan2, hypot, max } = Math, H = (o) => ({ kind: 'humanoid', ...o });
/** Zo diep ligt de bodem van de stad. */
export const BED = -13;
/** Het enige echte eilandje: een duin met een palmboom. */
const ISLET = [84, -108];
const DIKE = { in: 134, out: 160, top: 3 };
/** Hoe sterk de dijk er op deze plek nog staat: 1 is heel, 0 is weggespoeld. */
const dike = (x, z) => smooth(1.05, 0.78, abs(atan2(x, z)) + (noise(x * 0.05, z * 0.05, 822) - 0.5) * 0.24);

const land = {
  size: 480, shore: 178, start: [0, 156], harbour: [0, 168], path: T.COBBLE, chests: 11, soft: true, deep: -19, rock: T.STONE, field: [0, -46],
  height(x, z, r) {
    const far = smooth(160, 192, r), bed = lerp(BED + (fbm(x * 0.024, z * 0.024, 823, 3) - 0.5) * 7 * smooth(30, 80, r) + (noise(x * 0.06, z * 0.06, 824) - 0.5) * 1.4, -19, far);
    const k = dike(x, z), side = r < DIKE.in ? clamp((DIKE.in - r) / 33, 0, 1) : r > DIKE.out ? clamp((r - DIKE.out) / 30, 0, 1) : 0;
    const y = lerp(bed, max(bed, lerp(DIKE.top, BED - 0.5, side)), k), d = hypot(x - ISLET[0], z - ISLET[1]) + (noise(x * 0.2, z * 0.2, 825) - 0.5) * 2;
    return d < 26 ? max(y, lerp(2.4, bed, clamp((d - 5) / 17, 0, 1) ** 0.8)) : y;
  },
  /** Op de zeekaart: de dijk is land, en de stad schemert er een beetje doorheen. */
  sketch(x, z) { const r = hypot(x, z); return r < 118 + (noise(x * 0.05, z * 0.05, 826) - 0.5) * 30 ? 0.6 : r < 172 && dike(x, z) > 0.5 ? 2 : -6; },
  surface({ x, z, y, steep, n, f }) {
    const r = hypot(x, z);
    if (y > 0.4) return n > 0.84 ? T.DIRT : T.GRASS;
    if (y > -3.5) return T.SAND;
    if (steep > 1.4) return T.STONE;
    if (hypot(x, z - 44) < 24 + (n - 0.5) * 10) return f > 0.14 ? T.COBBLE : T.SAND;
    if (x < -74) return n > 0.52 ? T.GRASS : T.MUD; // het Wierwoud
    if (hypot(x - 60, z - 6) < 20) return n > 0.5 ? T.SANDSTONE : T.SAND;
    return n > 0.7 && r < 130 ? T.GRASS : n < 0.16 ? T.STONE : T.SAND;
  },
  roads: [
    { pts: [[0, 166], [0, 150], [0, 128], [0, 106], [0, 84], [0, 60]], w: 2.5 }, { pts: [[0, 44], [0, 16], [0, -14], [0, -52], [0, -84], [0, -112]], w: 2.5 },
    { pts: [[-8, 48], [-24, 56], [-38, 62]] }, { pts: [[8, 48], [26, 56], [40, 62]] }, { pts: [[0, 2], [-26, 4], [-52, 6]] }, { pts: [[0, 0], [26, 2], [48, 5]] }, { pts: [[-52, 6], [-78, -8], [-94, -24]] },
    { pts: [[0, -48], [28, -50], [52, -50]] }, { pts: [[0, -78], [-24, -90], [-42, -97]] }, { pts: [[0, -80], [20, -90], [32, -96]] }, { pts: [[48, 5], [74, 20], [96, 36]] },
  ],
  flat: [],
  pois: [
    ['halte', 17, 121, { r: 5, y: 0, q: 0, flat: false, name: 'Halte Dijk' }], ['markt', 0, 44, { r: 13, chest: 1, q: 0, name: 'De Markt' }], ['kerk', -46, 64, { r: 11, chest: 1, rune: 1, q: 1, name: 'De Verdronken Kerk' }],
    ['school', 48, 64, { r: 10, chest: 1, q: 3, name: 'Het Schooltje' }], ['stolp', -62, 6, { r: 11, chest: 1, q: 1, name: 'De Stolp' }], ['koraal', 60, 6, { r: 12, chest: 1, rune: 1, mobs: 4, q: 3, name: 'De Koraaltuin' }],
    ['zwembad', -32, -34, { r: 11, chest: 1, mobs: 4, q: 1, name: 'Het Zwembad' }], ['bank', 62, -50, { r: 10, chest: 2, mobs: 3, q: 3, name: 'De Bank' }], ['wier', -102, -28, { r: 12, chest: 2, rune: 1, mobs: 4, q: 1, name: 'Het Wierwoud' }],
    ['duikboot', 104, 40, { r: 10, chest: 1, mobs: 3, q: 3, name: 'De Duikboot' }], ['vuur', -50, -98, { r: 9, chest: 1, q: 1, name: 'Het Vuur onder Water' }], ['stop', 40, -98, { r: 9, q: 3, name: 'De Stop' }],
    ['friet', 34, 94, { r: 8, y: -0.05, q: 0, name: 'Het Drijvend Frietkot' }], ['eilandje', 84, -108, { r: 5, chest: 1, rune: 1, q: 0, flat: false, name: 'Het Onbewoonde Eilandje' }],
  ],
  giants: { kluizenaar: [92, -18] },
  winds: [['zeewind', 'de Zeewind', -34, 142, 40], ['dijkwind', 'de Dijkwind', 40, 146, 38]],
  /** Lijn 12: [naam, x, z, hoogte van zijn rug (0: vlak boven de bodem), zoveel tellen wachten]. Ertussen staan bochten zonder naam. */
  bus: [
    ['Halte Dijk', 17, 108.8, -0.1, 7], [null, -8, 101, -3.4], [null, -24, 80, -6.6], [null, -27, 52, -8], [null, -24, 35, -8.4], ['De Markt', -12, 20, 0, 7], ['De Stolp', -44, -4, 0, 6], [null, -50, -34, -7], [null, -40, -66, -7.4], [null, -26, -86, -8], ['Het Badpaleis', -13, -101, 0, 7],
    [null, 12, -92, -8], [null, 30, -72, -6.4], [null, 38, -40, -6], [null, 30, -12, -7.6], ['De Koraaltuin', 38, 14, 0, 6], [null, 30, 42, -6.6], [null, 24, 70, -5], [null, 48, 92, -3.4], [null, 40, 106, -1.4],
  ],
  /** Kolommen van bellen: [x, z, straal, hoe hoog je eruit springt]. */
  bubbles: [[-32.5, 65, 1.5, 15.5], [27, 90, 1.5, 8.6], [-9, -92, 1.5, 9], [72, -98, 1.5, 9], [46, 24, 1.4, 9]],
  /** Scholen vissen: [soort, x, z, hoogte, straal van het rondje, aantal]. */
  schools: [['sardien', -46, 64, -4, 11, 46], ['sardien', 6, 40, -6.5, 15, 40], ['doktervis', 60, 6, -10, 9, 22], ['clown', 66, -2, -11.4, 5, 14], ['snoep', 52, 14, -9, 7, 20], ['goudvis', -62, 6, -9.4, 13, 24], ['sardien', 0, -70, -5, 18, 44], ['goudvis', 48, 64, -10.4, 11, 18], ['doktervis', -32, -34, -9, 10, 16], ['snoep', 10, 96, -5, 9, 18]],
};

const kill = (mobs, n, label) => ({ type: 'kill', mobs, n, label }), it = (type, rarity) => ({ type, rarity }), find = (poi, label) => ({ type: 'find', land: 'diep', poi, label });
export const diep = {
  id: 'diep', name: 'Verdronken Rijk', the: 'het ', land,
  camp: { name: 'Kamp Dijkbreuk', x: 0, z: 143 },
  chart: { pos: [0.85, 0.66], text: 'Een dijk, een torenspits en een gouden kraan. De rest van de stad staat op de bodem.', warn: 'Je kunt onder water gewoon ademen. Spatie is omhoog, en omlaag gaat vanzelf.' },

  zone: {
    name: 'Verdronken Rijk', levels: [82, 90], deg: null, map: '#3aa6b0', fog: '#cfeaf0', sky: '#3a9be0',
    mobs: { straathaai: 2.4, kwal: 2.2, kogelvis: 1.9, duiker: 1.6, murene: 1.2, inktklerk: 1.6, garnaal: 2, werpster: 1.7 }, night: { kwal: 4, duiker: 2.4 },
    animals: ['schildpad', 'krabbetje', 'schildpad'],
    dungeon: { name: 'Het Badpaleis', levels: [90, 91], boss: 'octaaf', bossLevel: 92, x: 0, z: -122, q: 0, theme: 'diep', wall: '#7fb8c4', floor: '#a8c8cc', light: '#ffe8b0', mobs: { badmeester: 2.6, kraanvogel: 2, inktklerk: 1.6, kogelvis: 1.6, murene: 1.4, kwal: 1.2 } },
  },

  look: {
    ground: { [T.SAND]: ['#f0dfae', '#e4d09a'], [T.GRASS]: ['#4fae74', '#439a68'], [T.COBBLE]: ['#8ea6b4', '#7c94a4'], [T.STONE]: ['#7a8ea0', '#687c90'], [T.DIRT]: ['#a08a62', '#8e7a56'], [T.MUD]: ['#6a8a7c', '#5c7a6e'], [T.SANDSTONE]: ['#f0b8a8', '#e8a898'], [T.SNOW]: ['#f4faff', '#e0ecf4'], [T.ASH]: ['#5a6a7a', '#4c5a68'] },
    tufts: ['#3fae6c', '#86d88a'], lush: 0.6, gleam: 0.12, far: { kelp: ['#3a9a5a', 7, 0.7, 0.7], koraalboom: ['#ff7a8a', 2.4, 1.8, 2] },
    place: [85, 420, 0.2, 0, { pluis: 0.35 }], cloud: '#ffffff', weather: { regen: 0.2, onweer: 0.12 },
    flora: { trees: { kelp: 3, koraalboom: 1.5 }, density: 0.075, small: { koraal: 2.6, anemoon: 1.6, wiertje: 2.6, zeester: 1, schelp: 1.1, kei: 0.8 }, smallDensity: 0.16, dry: { trees: { wilg: 1, waaiden: 1 }, density: 0.03, small: { helmgras: 3, schelp: 1, kei: 0.5 }, smallDensity: 0.12 } },
    stone: ['#a8bcc4', T.BLOCK], cloth: '#e8b84a',
    ambient: [['gull', 'blub', 'klank', 'gull'], ['blub', 'whisper', 'klank', 'blub']], wind: 0.12, floor: [700, 0.14],
    song: { bpm: 84, root: 50, scale: 'majeur', chords: [0, 5, 3, 4, 0, 2, 3, 4], pad: 0.6, arp: 'harp', arpV: 0.7, lead: 'fluit', leadV: 0.6, bass: 0.5, beat: 'dans' },
    indoor: 1.55,
  },
  sites: SITES, gate,
  theme: { diep: {
    style: 'steen', cloth: ['#e8f4f8', '#4ab0d0'], emblem: T.CLOTH, flame: '#ffe8a0', wall: T.TILE, floor: T.CHECK, ceil: T.PLAIN, trim: '#e8b84a', trimT: T.METAL, torch: '#ffe6b0', sky: '#bfeaf4', plans: { vlak: 0.9, zuilen: 1.5, balkon: 1.3, kloof: 1.1, kuil: 1.6 }, deep: 'water', frieze: [T.TILE, '#ffffff'],
    props: ['ton', 'emmer', 'pot', 'zeepje', 'eendje'], hazard: null, air: { stof: 0.3, luchtbel: 0.35 },
    tiers: [{ name: 'De Kleedhokjes', wall: '#d8ecf0', floor: '#cfe4ea', dress: 'kleedhokjes' }, { name: 'Het Ketelhuis', wall: '#a86e4c', floor: '#8a7a70', dress: 'ketelhuis', wallT: T.BRICK, floorT: T.GRATE }, { name: 'Het Grote Bad', wall: '#3f9fb4', floor: '#e8dcb8', dress: 'grootbad', wallT: T.TILE, floorT: T.MARBLE }],
  } },

  // ---------- Wie er rondzwemt ----------
  mobs: {
    kwal: { name: 'Discokwal', hp: 0.9, dmg: 1, speed: 3, range: 2, sound: 'blub', model: { kind: 'kwal', skin: '#ff8ad8', scale: 1.1 }, ai: { fly: 1.3, swim: true, zap: 4.6 } },
    straathaai: { name: 'Straathaai', hp: 1.05, dmg: 1.15, speed: 5.4, range: 2.4, sound: 'growl', model: { kind: 'haai', skin: '#6a8298', cloth: '#e8404a', scale: 1.1 }, ai: { fly: 0.8, swim: true, pack: true, bloed: true, charge: { cd: 6.5, range: 12, speed: 15, time: 0.75 } } },
    kogelvis: { name: 'Kogelvis', hp: 0.8, dmg: 1.05, speed: 3.6, range: 1.9, sound: 'blub', model: { kind: 'kogelvis', skin: '#f0c84a', cloth: '#fff4d0' }, ai: { fly: 1.2, swim: true, opblaas: 5 } },
    duiker: { name: 'Leeg Duikerspak', hp: 1.45, dmg: 1.2, speed: 3, range: 2.8, sound: 'metal', model: { kind: 'duiker', skin: '#c88a4a', cloth: '#8a7a5a', scale: 1.12 }, ai: { anker: 6.5 } },
    murene: { name: 'Murene in een kruik', hp: 1, dmg: 1.3, speed: 4.4, range: 3.3, sound: 'hiss', model: { kind: 'murene', skin: '#4a9a5a', cloth: '#c8784a' }, ai: { kruik: true, hit: 'poison' } },
    inktklerk: { name: 'Inktklerk', hp: 0.95, dmg: 1, speed: 3.8, range: 12, sound: 'blub', model: { kind: 'inktklerk', skin: '#8a6ac8', cloth: '#2a2438' }, ai: { fly: 0.9, swim: true, boete: 7.5, shot: { color: '#3a2c5e', speed: 11, hit: 'slow' } } },
    garnaal: { name: 'Garnaalruiter', hp: 1.15, dmg: 1.15, speed: 5, range: 2.8, sound: 'neigh', model: { kind: 'garnaal', skin: '#ff9a7a', cloth: '#5ac0b0', scale: 1.1 }, ai: { fly: 0.5, swim: true, charge: { cd: 6, range: 14, speed: 16, time: 0.9 }, zadel: true } },
    werpster: { name: 'Werpster', hp: 0.85, dmg: 1.1, speed: 4.2, range: 2, sound: 'whoosh', model: { kind: 'werpster', skin: '#ff8a4a', cloth: '#ffd84a' }, ai: { werp: 5 } },
    badmeester: { name: 'Badmeester', hp: 1.2, dmg: 1.05, speed: 4, range: 2.4, sound: 'fluitje', model: H({ skin: '#e8a878', cloth: '#e8404a', legs: '#e8a878', hair: '#ffe08a', hat: 'pet', hatColor: '#ffffff', weapon: 'staf', weaponColor: '#e8404a', bulky: true, scale: 1.08 }), ai: { fluit: 7 } },
    kraanvogel: { name: 'Kraanvogel', hp: 0.95, dmg: 1.05, speed: 5.2, range: 12, sound: 'screech', model: { kind: 'kraanvogel', skin: '#f4f8fa', cloth: '#e8b84a', scale: 1.1 }, ai: { fly: 1.6, heet: 6.5, shot: { color: '#a8e8ff', speed: 12 } } },
  },
  critters: {
    schildpad: { name: 'Zeeschildpad', speed: 1, model: { kind: 'schildpad', skin: '#6aa86a', cloth: '#a87a4a', scale: 0.8 } },
    krabbetje: { name: 'Krabbetje', speed: 1.8, model: { kind: 'krab', skin: '#ff8a6a', cloth: '#ffc8b0', scale: 0.4 } },
  },
  bosses: {
    octaaf: {
      name: 'Keizer Octaaf de Achtste', hp: 26.5, dmg: 1.75, speed: 3.6, range: 4.6, minion: 'kogelvis', guard: 'badmeester', shot: '#a8f0ff', sound: 'blub', specials: ['achtarmen', 'badeenden', 'vloedgolf'], phase2: ['warmekraan', 'draaikolk'],
      line: 'Er wordt geklopt! Je hoort te kloppen! Ik zit in bad!',
      model: { kind: 'octaaf', skin: '#a05ac8', cloth: '#f4f8ff', scale: 1.2 },
    },
  },
  giants: { kluizenaar: { name: 'De Kluizenaar', zone: 'diep', level: 90, base: 'garnaal', hp: 20, scale: 1, specials: ['kluis', 'slam', 'schietgeld'], look: { kind: 'kluizenaar', skin: '#e8683a', cloth: '#8a94a8', scale: 1.9 } } },
  ways: {
    octaaf: {
      trick: 'knoop', hint: 'Zijn arm volgt precies het pad dat jij loopt. Ren een heel rondje om een zuil, en hij legt zichzelf in de knoop.', hit: 'In de knoop! Hij trekt, hij wurmt, en hij glijdt uit over de zeep.',
      mercy: 'Al mijn vingertoppen zijn gerimpeld. Ik heb er tweeduizend. Ik zou er wel uit willen, echt waar... maar het is zo koud buiten het bad.', spared: 'Je houdt een warme handdoek op. Hij kijkt er lang naar, en dan stapt hij eruit, arm voor arm. Hij draait zelf de kraan dicht. Het was een halve slag.', gift: { name: 'Zijn badjas', text: '7% meer pantser', bonus: { armorPct: 7 } },
    },
  },

  // ---------- Buit en gear ----------
  spoils: {
    kwallengelei: { name: 'Potje kwallengelei', look: 'jar', c: '#ff8ad8', c2: '#ffd8f4', rare: 'gewoon', zone: 'diep', glow: 0.5 },
    discobol: { name: 'Lampje uit een discokwal', look: 'orb', c: '#6af0ff', c2: '#ff8ad8', rare: 'zeldzaam', zone: 'diep', glow: 1 },
    haaientand: { name: 'Haaientand', look: 'fang', c: '#f4f8ff', c2: '#c8d4e0', rare: 'gewoon', zone: 'diep' },
    halsband: { name: 'Halsband van een straathaai', look: 'buckle', c: '#e8404a', c2: '#e8b84a', rare: 'zeldzaam', zone: 'diep' },
    visstekel: { name: 'Stekel van een kogelvis', look: 'sting', c: '#f0c84a', c2: '#8a6a2a', rare: 'gewoon', zone: 'diep' },
    visszucht: { name: 'Laatste zucht van een kogelvis', look: 'vial', c: '#c8f4ff', c2: '#ffffff', rare: 'ongewoon', zone: 'diep' },
    klinknagel: { name: 'Klinknagels van een duikerspak', look: 'arrows', c: '#c88a4a', c2: '#8a5a2a', rare: 'gewoon', zone: 'diep' },
    helmglas: { name: 'Raampje van een duikhelm', look: 'medal', c: '#a8e0f0', c2: '#c88a4a', rare: 'zeldzaam', zone: 'diep' },
    kruikscherf: { name: 'Scherf van een oude kruik', look: 'shard', c: '#c8784a', c2: '#e8b88a', rare: 'gewoon', zone: 'diep' },
    aalhuid: { name: 'Glad vel', look: 'scales', c: '#4a9a5a', c2: '#c8f0a0', rare: 'ongewoon', zone: 'diep' },
    inktpot: { name: 'Potje eigen inkt', look: 'jar', c: '#2a2438', c2: '#8a6ac8', rare: 'gewoon', zone: 'diep' },
    boetebon: { name: 'Onbetaalde boete', look: 'scroll', c: '#fff4d8', c2: '#e8404a', rare: 'ongewoon', zone: 'diep' },
    garnaaltje: { name: 'Handje grijze garnalen', look: 'claw', c: '#ff9a7a', c2: '#ffd0b8', rare: 'gewoon', zone: 'diep' },
    zeezadel: { name: 'Zadel van een zeepaard', look: 'pouch', c: '#a8643a', c2: '#5ac0b0', rare: 'zeldzaam', zone: 'diep' },
    sterarm: { name: 'Arm van een zeester', look: 'star', c: '#ff8a4a', c2: '#ffd84a', rare: 'gewoon', zone: 'diep' },
    fluitje: { name: 'Fluitje van de badmeester', look: 'ring', c: '#e8b84a', c2: '#e8404a', rare: 'ongewoon', zone: 'diep' },
    kraanleertje: { name: 'Kraanleertje, precies de goede maat', look: 'earring', c: '#3a3a44', c2: '#8a94a8', rare: 'episch', zone: 'diep' },
    kluissleutel: { name: 'Reservesleutel van De Bank', look: 'ingot', c: '#ffd04a', c2: '#a87a2a', rare: 'episch', zone: 'diep', trophy: 'kluizenaar', glow: 0.4 },
    badkroon: { name: 'Gouden stop van de keizer', look: 'crown', c: '#ffd84a', c2: '#a05ac8', rare: 'legendarisch', zone: 'diep', trophy: 'octaaf' },
  },
  drops: {
    kwal: ['kwallengelei', 'discobol'], straathaai: ['haaientand', 'halsband'], kogelvis: ['visstekel', 'visszucht'], duiker: ['klinknagel', 'helmglas'], murene: ['kruikscherf', 'aalhuid'], inktklerk: ['inktpot', 'boetebon'],
    garnaal: ['garnaaltje', 'zeezadel'], werpster: ['sterarm', 'discobol'], badmeester: ['fluitje', 'halsband'], kraanvogel: ['fluitje', 'kraanleertje'],
  },
  crafts: {
    duikhelm: { name: 'Gepoetste duikhelm', slot: 'helm', zone: 'diep', rare: 'episch', color: '#c88a4a', trim: '#a8e0f0', affixes: { hpPct: 1.6, armorPct: 1.4, cdr: 1 }, need: { klinknagel: 8, helmglas: 1 } },
    haaienlaarzen: { name: 'Laarzen van haaienleer', slot: 'boots', zone: 'diep', rare: 'episch', color: '#6a8298', trim: '#e8404a', affixes: { speed: 1.6, dmgPct: 1.3, hpPct: 1.2 }, need: { haaientand: 10, halsband: 1 } },
    parelwapen: { of: 'van de diepste parel', slot: 'weapon', zone: 'diep', rare: 'legendarisch', color: '#ffe8f4', trim: '#8af0ff', affixes: { dmgPct: 1.7, ice: 1.8, leech: 1.2, crit: 1.4 }, need: { kluissleutel: 1, sterarm: 8, discobol: 1 } },
    setgetij: { set: 'getij', zone: 'diep', rare: 'episch', need: { badkroon: 1, kwallengelei: 8, boetebon: 4 } },
  },
  sets: {
    getij: { name: 'Getij', of: 'van het Getij', zone: 'diep', color: '#2f9fb8', trim: '#ffe8b0', bonus: { 2: { armorPct: 10, regen: 1.5 }, 3: { dmgPct: 16 }, 5: { power: 'tide' } }, text: { 2: '+10% pantser en +1,5 leven per tel', 3: '+16% schade', 5: 'Eb en vloed, om de acht tellen. Bij vloed doe je 30% meer schade. Bij eb krijg je 30% minder schade en genees je 1,5% per tel' } },
  },
  uniques: {
    zaagvis: { name: 'De Zaagvis', type: 'weapon', kind: 'zwaard', min: 83, power: 'nag', color: '#8ab0c8', affixes: { dmgPct: 1.4, haste: 1.3 }, text: 'Hij zaagt door. Elke volgende treffer op dezelfde vijand doet 5% meer schade, tot 50%. Sla je een ander, dan begint hij weer van voren af aan.' },
    zwemvliezen: { name: 'Zwemvliezen van Snorkel', type: 'boots', min: 82, power: 'fins', color: '#ffb02e', affixes: { speed: 1.4, hpPct: 1.4 }, text: 'Wegduiken laat een golf achter: 110% schade op alles binnen 3,5 meter, en het spoelt achteruit. Onder water zwem je de helft sneller.' },
    badeend: { name: 'De Badeend', type: 'offhand', min: 84, power: 'quack', color: '#ffd84a', affixes: { armorPct: 1.5, thorns: 1.5 }, text: 'Word je geraakt, dan kwaakt hij. Eén keer op de drie weet je aanvaller daar niets op te zeggen, en staat hij anderhalve tel stil. Bazen schrikken er alleen van.' },
    badmuts: { name: 'Badmuts van de Keizer', type: 'helm', min: 91, power: 'eight', color: '#ff8ab8', affixes: { crit: 1.4, cdr: 1.4 }, from: 'diep', hard: true, text: 'Elke achtste treffer slaat acht keer: zeven tikken van 22% schade erbij, verdeeld over wie er in de buurt staat.' },
  },

  // ---------- Wie er woont en wat ze willen ----------
  npcs: {
    snorkel: { name: 'Nonkel Snorkel', role: 'Kamp Dijkbreuk', does: 'shop', zone: 'diep', lines: ['Neus dicht, ogen open, en gewoon doorademen. Vraag me niet hoe het kan.', 'Ik geef hier al veertig jaar duikles. Er is nog nooit iemand gezakt. Nou ja, gezakt wel.', 'Die zwemvliezen? Maat tweeënvijftig. Dat is de enige maat.'], look: { skin: '#e0a07a', cloth: '#ffb02e', legs: '#2a3a5a', hair: '#e8e4dc', beard: true, hat: 'bandana', hatColor: '#2f9fb8', bulky: true } },
    sjaron: { name: 'Sjaron', role: 'Lijn 12', poi: 'Halte Dijk', spot: [1.6, 1.2], lines: ['Lijn 12 komt als hij komt. Dat staat ook op het bordje.', 'Eén muntje. Nee, laat maar. Hij heeft toch geen zakken.', 'Vroeger bracht ik de mensen naar de overkant. Toen zakte de overkant.', 'Achteraan instappen. Bij het spuitgat niet blijven staan.'], look: { skin: '#c8906a', cloth: '#2f5a8a', legs: '#24304a', hair: '#2a2438', hat: 'pet', hatColor: '#2f5a8a' } },
    frieda: { name: 'Frieda', role: 'Het Drijvend Frietkot', poi: 'Het Drijvend Frietkot', spot: [0, 1.9], lines: ['Een grote of een kleine? Er is alleen een grote.', 'Zout erbij? Kijk eens om je heen, jongen.', 'Blijf van die meeuw af. Nee, ik heb het tegen de meeuw. Blijf van zijn frieten af!'], look: { skin: '#f0c4a0', cloth: '#ffffff', robe: true, hair: '#c8643a', hat: 'hoofddoek', hatColor: '#e8404a', cheeks: '#f08a80', bulky: true } },
    schol: { name: 'Meester Schol', role: 'Het Schooltje', poi: 'Het Schooltje', lines: ['Ik geef les aan een school vissen. Ze luisteren niet. Ze hebben geen oren.', 'Wie niet stilzit, moet in de hoek. Er zit er al drie uur een in de hoek. Het is een zeester.', 'Vandaag leren we klokkijken. Het is halfnegen. Morgen ook.'], look: { skin: '#b8c8a8', cloth: '#5a6a4a', legs: '#4a4438', hair: '#8a9a7a', glasses: '#3a2a1e' } },
    loes: { name: 'Loes Loodgieter', role: 'De Stolp', poi: 'De Stolp', spot: [2.4, 3.2], lines: ['Ik kom voor de kraan. Driehonderd jaar geleden gebeld.', 'Voorrijkosten? Reken maar uit.', 'Een lek vind je altijd op het laagste punt. Dat is hier overal.'], look: { skin: '#d8a078', cloth: '#3a6ab8', legs: '#3a6ab8', hair: '#e8843a', hat: 'pet', hatColor: '#e8404a' } },
  },
  quests: {
    dp1: { main: true, giver: 'mare', after: 'wo7', level: 81, name: 'De torenspits', text: 'Ik ben er drie keer omheen gevaren, en toen zag ik het pas. Er staat een hele stad onder die toren. En er ligt een dijk, met een bushalte. Midden in zee. Er hing een bordje bij: lijn 12, komt als hij komt. Ga jij maar kijken. Ik stap niet in bij iets zonder zeil.', done: 'Zie je dat water bewegen? Dat is geen golf, dat is de bus. Er zit daarbeneden een loodgieter, zeggen ze op de dijk. In een glazen stolp. Die weet er alles van. En je kunt er gewoon ademen, zegt die man met de snorkel. Hij zegt wel meer.', goals: [{ type: 'visit', zone: 'diep' }], reward: { xp: 0.8, gold: 7, potions: 5 } },
    dp2: { main: true, giver: 'loes', after: 'dp1', level: 82, name: 'Lekkage', text: 'Goeiemorgen. Loes, loodgieter. Ik ben gebeld voor een kraan die openstaat. Dat was driehonderd jaar geleden, en ik ben er nog altijd niet bij geraakt. Er zwemmen haaien door de straten, en van die kwallen die denken dat het feest is. Maak eens wat ruimte, dan zoek ik mijn tang.', done: 'Kijk, zo kan een mens werken. Die kraan, die is van goud, en zo groot als een kerk. Je hebt hem vast gezien. Hij steekt boven het water uit, en het water komt eruit.', goals: [kill(['straathaai'], 5, 'Versla straathaaien'), kill(['kwal'], 4, 'Versla discokwallen')], reward: { xp: 1.4, gold: 7, item: it('gloves', 'episch') } },
    dp3: { main: true, giver: 'loes', after: 'dp2', level: 83, name: 'Drie klokken', text: 'Hoor je dat? Nee? Dat is het probleem. In de kerktoren hangen drie klokken. Vroeger luidden die als het tijd was om uit bad te gaan. Ze hangen stil sinds het water kwam. Eentje is naar beneden gevallen, eentje hangt halverwege, en eentje helemaal boven. Luid ze alle drie.', done: 'Hoe laat is het nu? Halfnegen. Het is hier al driehonderd jaar halfnegen. Maar hij heeft het gehoord, want het water is net iets warmer geworden. Hij heeft er heet bij gedaan.', goals: [{ type: 'klok', land: 'diep', poi: 'De Verdronken Kerk', n: 3, label: 'Luid de drie klokken' }], reward: { xp: 1.6, gold: 7, item: it('amulet', 'episch') } },
    dp4: { main: true, giver: 'loes', after: 'dp3', level: 85, name: 'De kluis is weg', text: 'De sleutel van het Badpaleis lag in De Bank, in de kluis. Dat leek iedereen veilig. Tot de kluis wegliep. Er was een heremietkreeft in gekropen, zie je. Zo\'n beest zoekt altijd een groter huis. Hij woont nu in achthonderd kilo staal, en hij betaalt geen huur.', done: 'Dat is hem. Er hangt nog een labeltje aan. Reservesleutel, niet kwijtraken. Tja.', goals: [{ type: 'giant', id: 'kluizenaar' }], reward: { xp: 1.8, gold: 10, item: it('ring', 'episch') } },
    dp5: { main: true, giver: 'loes', after: 'dp4', level: 87, name: 'Het goede gereedschap', text: 'Voor een kraan van die maat heb je een tang nodig van die maat. Ik heb er een. Hij ligt op Het Onbewoonde Eilandje, want ik was op vakantie. Zwem ernaartoe, of trek eens aan De Stop, dan ben je er zo. En onderweg zitten inktklerken. Die schrijven boetes. Verscheur er een paar.', done: 'Mijn tang! Er zit nog zand tussen. Dat was een goede vakantie. Het regende.', goals: [find('Het Onbewoonde Eilandje', 'Ga naar Het Onbewoonde Eilandje'), kill(['inktklerk'], 5, 'Versla inktklerken')], reward: { xp: 1.8, gold: 8, item: it('helm', 'episch') } },
    dp6: { main: true, giver: 'loes', after: 'dp5', level: 90, name: 'Nog vijf minuutjes', text: 'Dan nu het paleis. Keizer Octaaf de Achtste zit helemaal onderin, in het grote bad. Nog vijf minuutjes, riep hij. Dat was het laatste wat iemand van hem hoorde. Hij heeft acht armen, en hij kan er niet een bij zich houden. Krijg hem uit dat bad. Hoe je dat doet, moet jij weten. Maar er hangt een handdoek bij de deur.', done: 'Hij is eruit? Echt? Dan ga ik nu naar die kraan. Ik durf het bijna niet te zeggen. Hij was gewoon niet goed dichtgedraaid.', goals: [{ type: 'boss', zone: 'diep' }], reward: { xp: 1.6, gold: 10, item: it('armor', 'episch') } },
    dp7: { main: true, giver: 'loes', after: 'dp6', level: 91, name: 'Het zesde vuur', text: 'Naast het paleis staat een vuur. Onder water, ja. Het hield het badwater warm, al die jaren. Toen het uitging, werd het water koud, en toen zette hij de kraan open voor warm. De rest weet je. Steek het weer aan. Het brandt blauw, maar het brandt.', done: 'Mooi, hè? De walvis zingt ervan. Nog één vuur, zegt jullie kapitein. Het staat aan het einde. Ze zei het zo raar. Niet aan het einde van iets. Gewoon, aan Het Einde.', goals: [{ type: 'vuur', zone: 'diep' }], reward: { xp: 1, gold: 22, skill: 2, item: it('weapon', 'legendarisch') } },

    dps1: { giver: 'snorkel', level: 82, name: 'Gevonden voorwerpen', text: 'Alles wat ooit in zee gevallen is, ligt hier. Sleutels, ringen, een piano. Voor de duikles heb ik iets nodig om op te duiken, en mijn plastic ring is op. Maak eens vijf kisten open. Wat erin zit, mag je houden. Ik wil alleen weten of die piano erbij is.', done: 'Geen piano. Jammer. Mijn vrouw speelt al jaren op een krat.', goals: [{ type: 'chest', land: 'diep', n: 5, label: 'Open kisten in het Verdronken Rijk' }], reward: { xp: 1.2, gold: 8, item: it('pants', 'zeldzaam') } },
    dps2: { giver: 'sjaron', after: 'dp1', level: 82, name: 'Lijn 12', text: 'Jij moet zeker naar de stad? Neem de bus. Hij stopt hier aan de steiger, dan op De Markt, bij De Stolp, bij het paleis en in De Koraaltuin, en dan weer hier. Ga op zijn rug staan en blijf staan. Hij heeft in driehonderd jaar nog nooit iemand opgegeten. Niet met opzet.', done: 'Je bent niet eens nat geworden! Nou ja. Je begrijpt me wel.', goals: [{ type: 'lijn', land: 'diep', poi: 'Halte Dijk', n: 1, label: 'Rijd met lijn 12 naar De Markt' }], reward: { xp: 1.1, gold: 7, item: it('boots', 'episch') } },
    dps3: { giver: 'schol', after: 'dp1', level: 84, name: 'Speelkwartier', text: 'Ik geef les aan een school vissen. Vandaag is er niemand. Ze durven niet langs de speelplaats, want daar hangen kogelvissen rond. Je zegt er iets van, en ze blazen zich op. Letterlijk. Prik er zeven lek, dan kan ik beginnen met de tafel van acht. Voor de keizer is dat gewoon tellen.', done: 'Iedereen is er weer! Eenenveertig vissen en een zeester. Die zeester is overigens de beste van de klas.', goals: [kill(['kogelvis'], 7, 'Versla kogelvissen')], reward: { xp: 1.2, gold: 8, item: it('offhand', 'episch') } },
    dps4: { giver: 'frieda', after: 'dp1', level: 85, name: 'Garnaalkroketten', text: 'Vroeger reden de vissers hier te paard de zee in, om garnalen te vangen. Nu rijden de garnalen. Op zeepaarden. En ze vangen vissers. Breng daar eens orde in. Zes stuks is genoeg, dan bak ik er iets van, en jij krijgt de eerste.', done: 'Krokant vanbuiten, en vanbinnen heet als een draak. Voorzichtig. Blazen. Je luistert niet, hè?', goals: [kill(['garnaal'], 6, 'Versla garnaalruiters')], reward: { xp: 1.2, gold: 8, item: it('gloves', 'episch'), potions: 4 } },
    dps5: { giver: 'schol', after: 'dps3', level: 86, name: 'Schoolreis', text: 'We gaan op schoolreis. Er staan vier stenen op de bodem die licht geven, en eentje op een eilandje. Of drie en een, ik geef taal, geen rekenen. Raak jij ze vast aan? Dan weet ik of het veilig is. Vorig jaar kwamen we thuis met twee vissen minder en een haai.', done: 'En ze gloeien echt? Prachtig. Dan gaan we morgen. Iedereen aan het touw.', goals: [{ type: 'rune', land: 'diep', n: 4, label: 'Raak de runestenen in het Verdronken Rijk aan' }], reward: { xp: 1.3, gold: 8, item: it('cape', 'episch') } },
    dps6: { giver: 'sjaron', after: 'dps2', level: 88, name: 'Niemand thuis', text: 'Er lopen pakken rond met niemand erin. Duikerspakken, met een helm en een anker. Ze zoeken nog altijd de schat waarvoor ze gekomen zijn. Mijn voorganger had er ook zo een aan. Als je hem ziet: zijn dienst zit erop. Al negentig jaar.', done: 'Zat zijn pet erbij? Nee? Dan is hij vast gewoon naar huis. Fijn voor hem.', goals: [kill(['duiker'], 6, 'Versla lege duikerspakken')], reward: { xp: 1.4, gold: 9, item: it('ring', 'episch') } },
  },
  pets: { badeendje: { name: 'Badeendje', from: 'diep', model: { kind: 'badeend', skin: '#ffd84a', scale: 0.5 } } },
};
