// Wolkenrijk, het vijfde eiland over zee (level 72 tot 82). Vijftien stukken land die boven de wolken hangen, met bruggen
// ertussen. Wie valt, wordt eruit geniesd. Het weer kies je hier zelf: in het Weerhuis staan vier hendels. En boven alles
// staat een kasteel waar iemand al zestig jaar niet kan slapen.
// Dit bestand bevat alles van het eiland behalve de bouwwerken en de gevechten.
import { T } from '../gfx/textures.js';
import { hash, noise, smooth } from '../core/util.js';
import { SITES, gate } from './wolk_sites.js';

const { atan2, cos, hypot, max, sin } = Math, H = (o) => ({ kind: 'humanoid', ...o }), VOID = -6;
/** Elk eiland: [x, z, straal, hoogte]. */
const I = {
  haven: [0, 146, 30, 6], schaap: [-60, 108, 25, 9], ballon: [61, 106, 24, 8.5], weerhuis: [0, 40, 27, 14], molen: [-68, 48, 21, 13], post: [70, 44, 20, 13.5],
  waterval: [-112, 8, 19, 17], top: [-141, -8, 8, 43], maan: [114, 10, 19, 17], vlieger: [-42, -16, 21, 19], smidse: [44, -14, 21, 20], reus: [-92, -50, 23, 23],
  goud: [98, -58, 15, 25], nest: [60, -78, 23, 27], lamp: [-54, -92, 17, 28], kasteel: [0, -122, 29, 33],
}, LIST = Object.values(I);
/** In welk eiland een punt ligt, en hoe ver van de rand (0 = midden, 1 = rand). */
function where(x, z) {
  for (let i = 0; i < LIST.length; i++) {
    const [a, b, R] = LIST[i], dx = x - a, dz = z - b, d = hypot(dx, dz);
    if (d > R * 1.2) continue;
    const q = atan2(dx, dz), e = R * (0.86 + 0.28 * noise(cos(q) * 1.5 + i * 7, sin(q) * 1.5 + 9, 710));
    if (d < e) return [i, d / e, LIST[i]];
  }
  return null;
}
const OPEN = 168.4; // hier houdt het haveneiland op, want daar moet een schip kunnen aanleggen

const land = {
  size: 480, shore: 190, start: [0, 156], harbour: [0, 166], path: T.DIRT, chests: 9, soft: true, float: true, rock: T.STONE, field: [-16, 50], islets: I, top: [I.top[0], I.top[1]],
  height(x, z) {
    const w = z > OPEN ? null : where(x, z);
    if (!w) return VOID;
    const [i, k, [, , R, y]] = w, hill = i === 0 ? 0 : (noise(x * 0.075, z * 0.075, 711) - 0.5) * 3.4 * smooth(1, 0.75, k) * smooth(6, 20, R);
    return y + hill;
  },
  /** De onderkant: dun aan de rand, een punt van rots in het midden. */
  under(x, z, h) {
    const w = where(x, z);
    if (!w) return h - 1;
    const [, k, [, , R]] = w, spike = hash(Math.floor(x / 2), Math.floor(z / 2), 712) ** 3 * R * 0.22;
    return max(-5, h - 1.5 - R * 0.62 * (1 - k ** 1.6) - noise(x * 0.16, z * 0.16, 713) * 2.4 - spike * (1 - k * 0.6));
  },
  surface({ x, z, steep, n, f }) {
    const i = where(x, z)?.[0], g = Object.keys(I)[i];
    if (steep > 1.4) return T.STONE;
    if (g === 'smidse') return n > 0.6 ? T.ASH : T.COBBLE;
    if (g === 'maan') return n > 0.55 ? T.SAND : T.GRASS;
    if (g === 'kasteel' || g === 'top') return n > 0.5 - f * 0.1 ? T.SNOW : T.GRASS;
    return n > 0.8 ? T.DIRT : T.GRASS;
  },
  roads: [{ pts: [[0, 164], [0, 154], [0, 142]] }],
  flat: [],
  bridges: [
    ['haven', 'schaap', 'touw'], ['haven', 'ballon', 'touw'], ['schaap', 'molen', 'touw'], ['molen', 'weerhuis', 'touw'], ['ballon', 'post', 'touw'], ['post', 'weerhuis', 'touw'], ['molen', 'waterval', 'wolk'], ['post', 'maan', 'wolk'],
    ['weerhuis', 'vlieger', 'touw'], ['weerhuis', 'smidse', 'touw'], ['vlieger', 'reus', 'touw'], ['smidse', 'nest', 'touw'], ['reus', 'lamp', 'wolk'], ['lamp', 'kasteel', 'steen'], ['nest', 'kasteel', 'steen'],
    ['haven', 'weerhuis', 'veer'], ['haven', [5, 97, -0.35], 'wolk'],
  ],
  /** Hier kom je niet zomaar: losse kisten en kruiden horen er niet. */
  apart: [[98, -58, 24], [-141, -8, 16]],
  pois: [
    ['weer', 0, 40, { r: 13, chest: 1, rune: 1, q: 0, name: 'Het Weerhuis' }], ['schaap', -60, 106, { r: 11, chest: 1, q: 0, name: 'De Schaapskooi' }], ['ballon', 61, 106, { r: 12, chest: 2, mobs: 4, q: 0, name: 'Het Ballonveld' }],
    ['molen', -68, 48, { r: 9, chest: 1, q: 0, name: 'De Wolkenmolen' }], ['post', 70, 43, { r: 10, chest: 1, q: 0, name: 'De Windpost' }], ['waterval', -114, 7, { r: 8, chest: 1, q: 0, name: 'De Omgekeerde Waterval' }],
    ['topje', -141, -8, { r: 5, chest: 1, rune: 1, q: 0, name: 'Het Topje' }], ['maan', 114, 10, { r: 8, chest: 1, rune: 1, q: 0, name: 'De Maan aan een Touwtje' }], ['vlieger', -42, -16, { r: 10, chest: 1, mobs: 4, q: 0, name: 'Het Vliegerbos' }],
    ['smidse', 44, -14, { r: 10, chest: 1, mobs: 4, q: 0, name: 'De Dondersmidse' }], ['reus', -92, -48, { r: 16, chest: 1, q: 0, name: 'De Slapende Reus' }], ['goud', 98, -58, { r: 8, chest: 2, rune: 1, q: 0, name: 'De Pot Goud' }],
    ['nest', 62, -82, { r: 9, chest: 1, q: 0, name: 'Het Nest' }], ['lamp', -54, -92, { r: 9, chest: 1, q: 0, name: 'Het Nachtlampje' }],
  ],
  giants: { dondervogel: [54, -64] },
  winds: [['bovenwind', 'de Bovenwind', 14, 58, 44], ['kasteelwind', 'de Kasteelwind', -14, -104, 40]],
};

const kill = (mobs, n, label) => ({ type: 'kill', mobs, n, label }), it = (type, rarity) => ({ type, rarity });
export const wolk = {
  id: 'wolk', name: 'Wolkenrijk', the: 'het ', land,
  camp: { name: 'Kamp Wolkbreuk', x: 2, z: 138 },
  chart: { pos: [0.36, 0.13], text: 'Vijftien stukken land die niet meer weten dat ze moeten vallen.', warn: 'Val gerust. De wolken niezen je er weer uit. Alleen als het sneeuwt, worden ze hard, en dan kun je eroverheen lopen.' },

  zone: {
    name: 'Wolkenrijk', levels: [72, 80], deg: null, map: '#7ac86a', fog: '#cfe6ff', sky: '#2f86f0',
    mobs: { donderschaap: 3, windhoos: 1.7, dondervalk: 2, vonk: 1.6, hagelaar: 1.7, weerhaan: 1.5, ballonkobold: 2.2, merrie: 0.4 }, night: { merrie: 4, vonk: 2.4 },
    animals: ['wolkenlam', 'zwaluw', 'wolkenlam'],
    dungeon: { name: 'Het Luchtkasteel', levels: [80, 81], boss: 'bulder', bossLevel: 82, x: 0, z: -124, q: 0, theme: 'wolk', wall: '#8fa4d4', floor: '#a8b4d8', light: '#ffe0a0', mobs: { kindermeisje: 2.6, merrie: 2, donderschaap: 2, weerhaan: 1.6, hagelaar: 1.6, vonk: 1.4 } },
  },

  look: {
    ground: { [T.GRASS]: ['#5cc45a', '#46b050'], [T.DIRT]: ['#a8804e', '#94703f'], [T.STONE]: ['#a4b0d2', '#8c98c0'], [T.SNOW]: ['#f6faff', '#e2ecfb'], [T.SAND]: ['#f4e4b0', '#e4d098'], [T.ASH]: ['#6a7090', '#5a6080'], [T.COBBLE]: ['#8a94b4', '#76809f'], [T.SANDSTONE]: ['#d8c8a0', '#c8b48a'], [T.MUD]: ['#7a6a5a', '#6a5a4c'] },
    tufts: ['#6fd860', '#b8f0a4'], lush: 0.66, gleam: 0.12, far: { watboom: ['#f4f4ff', 3, 2.4, 2.6], windboom: ['#3a9a5a', 2.6, 2.6, 2] },
    place: [80, 400, 0.22, 0, { pluis: 0.9 }], cloud: '#ffffff', weather: { regen: 0.16, vorst: 0.1, onweer: 0.14 },
    skies: { vorst: { say: 'Het gaat sneeuwen. De wolken vriezen dicht: je kunt eroverheen lopen!', air: { sneeuw: 1 }, near: 0.7, far: 0.86, fog: '#e4f0ff', sky: '#9cc4f0' } },
    flora: { trees: { watboom: 3, windboom: 2.2 }, density: 0.06, small: { klokje: 3, pluizenbol: 2.4, wolkje: 1.4, kei: 1, ster: 0.5 }, smallDensity: 0.12 },
    stone: ['#c4cfe6', T.BLOCK], cloth: '#4a90dc',
    ambient: [['bird', 'gull', 'bird', 'klank'], ['cricket', 'klank', 'whisper', 'cricket']], wind: 0.16, floor: [900, 0.12],
    song: { bpm: 92, root: 55, scale: 'majeur', chords: [0, 4, 5, 3, 0, 4, 3, 4], pad: 0.5, arp: 'harp', arpV: 0.6, lead: 'fluit', leadV: 0.8, bass: 0.5, beat: 'dans' },
    indoor: 1.5,
  },
  sites: SITES, gate,
  theme: { wolk: {
    style: 'steen', cloth: ['#4a90dc', '#fff2dc'], emblem: T.CLOTH, flame: '#ffe8a0', wall: T.BLOCK, floor: T.TILE, ceil: T.PLAIN, trim: '#e8c46a', trimT: T.METAL, torch: '#ffe0a0', sky: '#c8dcff', up: true, plans: { vlak: 0.9, zuilen: 1.3, balkon: 1.6, kloof: 1.5, kuil: 1 }, deep: 'wolken', frieze: [T.CLOTH, '#f4f8ff'],
    props: ['krat', 'kruik', 'kussen', 'kruik', 'ton'], hazard: null, air: { pluis: 0.6 },
    tiers: [{ name: 'De Weerkelder', wall: '#5c6c9c', floor: '#8c98bc', dress: 'weerkelder' }, { name: 'De Reuzenkeuken', wall: '#d2a25e', floor: '#e0d4c0', dress: 'keuken', wallT: T.TILE, floorT: T.CHECK }, { name: 'De Slaapzaal', wall: '#46589e', floor: '#9a86c8', dress: 'slaapzaal', wallT: T.PAPER, floorT: T.CLOTH }],
  } },

  // ---------- Wie er rondloopt ----------
  mobs: {
    donderschaap: { name: 'Donderschaap', hp: 1.1, dmg: 1.05, speed: 4, range: 2, sound: 'beh', model: { kind: 'donderschaap', skin: '#ffffff', scale: 1.15 }, ai: { pack: true, storm: 4.5 } },
    windhoos: { name: 'Windhoos', hp: 1.2, dmg: 1, speed: 4.2, range: 2, sound: 'zucht', model: { kind: 'windhoos', skin: '#b4c8e8', scale: 1.05 }, ai: { pull: 6 } },
    dondervalk: { name: 'Dondervalk', hp: 0.75, dmg: 1.15, speed: 6.6, range: 2, sound: 'screech', model: { kind: 'valk', skin: '#4a62a8', cloth: '#e8eefc', scale: 1.15 }, ai: { fly: 2.4, swoop: true } },
    vonk: { name: 'Vonkenpaar', hp: 0.7, dmg: 1, speed: 5.2, range: 1.9, sound: 'zap', model: { kind: 'vonk', skin: '#ffe24a' }, ai: { wire: 8 } },
    hagelaar: { name: 'Boze bui', hp: 1, dmg: 1, speed: 3.6, range: 13, sound: 'grunt', model: { kind: 'bui', skin: '#9aa8cc', scale: 1.2 }, ai: { fly: 2.6, hail: 5.5, shot: { color: '#cfeaff', speed: 11, hit: 'slow' } } },
    weerhaan: { name: 'Weerhaan', hp: 1.25, dmg: 1.15, speed: 4.4, range: 2.4, sound: 'haan', model: { kind: 'weerhaan', skin: '#e8b04a' }, ai: { gust: 6 } },
    ballonkobold: { name: 'Ballonkobold', hp: 0.95, dmg: 0.95, speed: 3.8, range: 13, sound: 'gob', model: { kind: 'ballonkobold', skin: '#8ac05a', cloth: '#e8584a', scale: 1.1 }, ai: { fly: 3, ballon: true, shot: { color: '#ffb04a', speed: 9, splash: 1.8, arrow: false } } },
    merrie: { name: 'Nachtmerrie', hp: 1.4, dmg: 1.3, speed: 5, range: 2.6, sound: 'neigh', model: { kind: 'merrie', skin: '#241e38', cloth: '#6a5aff', scale: 1.05 }, ai: { charge: { cd: 7, range: 14, speed: 15, time: 0.9 }, hit: 'slow' } },
    kindermeisje: { name: 'Kindermeisje', hp: 1.05, dmg: 1, speed: 3.6, range: 12, sound: 'sst', model: H({ skin: '#ecd0c4', cloth: '#2f3a5e', robe: true, hair: '#8a8a9a', hat: 'hoofddoek', hatColor: '#f4f6fc', weapon: 'staf', weaponColor: '#e8584a', eyes: '#ffe8a0', scale: 1.08 }), ai: { sst: 7, shot: { color: '#ffffff', speed: 10, homing: 0.7 } } },
  },
  critters: {
    wolkenlam: { name: 'Wolkenlam', speed: 2.4, model: { kind: 'donderschaap', skin: '#ffffff', scale: 0.62 } },
    zwaluw: { name: 'Zwaluw', speed: 2, model: { kind: 'bird', skin: '#3a4a8a', cloth: '#f4f0f0', scale: 0.8 } },
  },
  bosses: {
    bulder: {
      name: 'Koning Bulder', hp: 27, dmg: 1.65, speed: 3.1, range: 4.2, minion: 'donderschaap', guard: 'kindermeisje', shot: '#cfe4ff', sound: 'thunder', specials: ['kussens', 'geeuw', 'donderklap'], phase2: ['schaapjes', 'woelen'],
      line: 'Wie maakt daar zo\'n herrie? Ik was er bijna! Ik was bíjna weg!',
      model: { kind: 'bulder', skin: '#f0c4a0', cloth: '#5a86d0', scale: 1.22 },
    },
  },
  giants: { dondervogel: { name: 'De Dondervogel', zone: 'wolk', level: 80, base: 'dondervalk', hp: 19, scale: 1, specials: ['donderklap', 'bliksems', 'nova'], look: { kind: 'valk', crest: true, skin: '#32488e', cloth: '#f0f4ff', scale: 3.1 } } },
  ways: {
    bulder: {
      trick: 'nachtlampje', hint: 'Bulder is bang in het donker. Af en toe waait de storm alle nachtlampjes uit, en dan kruipt hij weg onder zijn deken. Steek de vier lampjes snel weer aan.', hit: 'Licht! Hij kijkt, hij zucht, en hij gaat even zitten. Zó moe is hij.',
      mercy: 'Ik ben niet moe. Ik ben helemaal niet... Het is gewoon zo donker. Al zestig jaar. En als het donker is, komen ze...', spared: 'Je stopt hem in, zet een lampje naast zijn bed en neuriet een liedje. Bij het tweede couplet snurkt hij al. Buiten houdt het op met onweren.', gift: { name: 'Zijn knuffelbeer', text: '7% meer leven', bonus: { hpPct: 7 } },
    },
  },

  // ---------- Buit en gear ----------
  spoils: {
    wolkenwol: { name: 'Pluk wolkenwol', look: 'tuft', c: '#ffffff', c2: '#dce8fa', rare: 'gewoon', zone: 'wolk' },
    donderwol: { name: 'Geladen wol', look: 'tuft', c: '#6a6488', c2: '#ffe24a', rare: 'zeldzaam', zone: 'wolk', glow: 0.6 },
    potjewind: { name: 'Potje wind', look: 'jar', c: '#cfe4ff', c2: '#ffffff', rare: 'gewoon', zone: 'wolk' },
    koebel: { name: 'Bel van een vliegende koe', look: 'goblet', c: '#e8b84a', c2: '#a87a2a', rare: 'ongewoon', zone: 'wolk' },
    valkenveer: { name: 'Veer die knettert', look: 'feather', c: '#4a62a8', c2: '#ffe24a', rare: 'gewoon', zone: 'wolk' },
    valkenoog: { name: 'Oog van een dondervalk', look: 'eye', c: '#ffe24a', c2: '#2a2a4a', rare: 'zeldzaam', zone: 'wolk' },
    vonkje: { name: 'Vonkje in een doosje', look: 'core', c: '#ffe24a', c2: '#ffffff', rare: 'ongewoon', zone: 'wolk', glow: 1 },
    bliksemdraad: { name: 'Klosje bliksem', look: 'spindle', c: '#ffe24a', c2: '#a8d8ff', rare: 'episch', zone: 'wolk', glow: 1 },
    hagelsteen: { name: 'Hagelsteen zo groot als een ei', look: 'orb', c: '#dff4ff', c2: '#9ac8e8', rare: 'gewoon', zone: 'wolk' },
    slechthumeur: { name: 'Een slecht humeur', look: 'dust', c: '#6a7090', c2: '#3a4060', rare: 'zeldzaam', zone: 'wolk' },
    windwijzer: { name: 'Pijl van een windwijzer', look: 'arrow', c: '#e8b04a', c2: '#a87a2a', rare: 'gewoon', zone: 'wolk' },
    hanenkam: { name: 'Koperen hanenkam', look: 'crownshard', c: '#e8404a', c2: '#e8b04a', rare: 'zeldzaam', zone: 'wolk' },
    ballonlap: { name: 'Lap van een luchtballon', look: 'cloth', c: '#e8584a', c2: '#fff2dc', rare: 'gewoon', zone: 'wolk' },
    hoogtevrees: { name: 'Potje hoogtevrees', look: 'vial', c: '#8ac05a', c2: '#e8ffd0', rare: 'episch', zone: 'wolk', glow: 0.5 },
    manenvuur: { name: 'Lok uit een vurige maan', look: 'flame', c: '#6a5aff', c2: '#c8c0ff', rare: 'ongewoon', zone: 'wolk', glow: 0.8 },
    dromenvanger: { name: 'Halve droom', look: 'veil', c: '#a89aff', c2: '#f0ecff', rare: 'episch', zone: 'wolk', glow: 0.4 },
    slaapliedje: { name: 'Slaapliedje, één couplet', look: 'scroll', c: '#fff2dc', c2: '#e8584a', rare: 'ongewoon', zone: 'wolk' },
    stormei: { name: 'Ei van de Dondervogel', look: 'pearl', c: '#a8c8f0', c2: '#ffe24a', rare: 'episch', zone: 'wolk', trophy: 'dondervogel', glow: 0.5 },
    reuzentand: { name: 'Melktand van een reus', look: 'fang', c: '#fff8ea', c2: '#ffd84a', rare: 'legendarisch', zone: 'wolk', trophy: 'bulder' },
  },
  drops: {
    donderschaap: ['wolkenwol', 'donderwol'], windhoos: ['potjewind', 'koebel'], dondervalk: ['valkenveer', 'valkenoog'], vonk: ['vonkje', 'bliksemdraad'], hagelaar: ['hagelsteen', 'slechthumeur'],
    weerhaan: ['windwijzer', 'hanenkam'], ballonkobold: ['ballonlap', 'hoogtevrees'], merrie: ['manenvuur', 'dromenvanger'], kindermeisje: ['slaapliedje', 'dromenvanger'],
  },
  crafts: {
    haantjeshelm: { name: 'Helm van het haantje', slot: 'helm', zone: 'wolk', rare: 'episch', color: '#e8b04a', trim: '#e8404a', affixes: { cdr: 1.5, hpPct: 1.5, crit: 1.2 }, need: { windwijzer: 8, hanenkam: 1 } },
    ballonbroek: { name: 'Broek van ballondoek', slot: 'pants', zone: 'wolk', rare: 'episch', color: '#e8584a', trim: '#fff2dc', affixes: { hpPct: 1.6, armorPct: 1.4, regen: 1.3 }, need: { ballonlap: 10, donderwol: 1 } },
    bliksemwapen: { of: 'van ingeblikte bliksem', slot: 'weapon', zone: 'wolk', rare: 'legendarisch', color: '#ffe24a', trim: '#a8d8ff', affixes: { dmgPct: 1.6, shock: 1.8, haste: 1.4, crit: 1.4 }, need: { stormei: 1, vonkje: 8, bliksemdraad: 1 } },
    setherder: { set: 'herder', zone: 'wolk', rare: 'episch', need: { reuzentand: 1, wolkenwol: 8, slaapliedje: 4 } },
  },
  sets: {
    herder: { name: 'Herder', of: 'van de Herder', zone: 'wolk', color: '#f4f8ff', trim: '#5ac08a', bonus: { 2: { hpPct: 8, speed: 5 }, 3: { dmgPct: 15 }, 5: { power: 'flock' } }, text: { 2: '+8% leven en +5% loopsnelheid', 3: '+15% schade', 5: 'Er drijft een wolkje met je mee. Elke twee en een halve tel slaat het in op een vijand binnen 12 meter, voor 85% schade' } },
  },
  uniques: {
    rammelaar: { name: 'De Rammelaar', type: 'weapon', kind: 'hamer', min: 73, power: 'rattle', color: '#ffd84a', affixes: { crit: 1.4, dmgPct: 1.3 }, text: 'Elke vijfde treffer is een donderklap: 90% schade op alles binnen 5 meter, en iedereen staat even te suizebollen.' },
    slaapmuts: { name: 'Slaapmuts', type: 'helm', min: 74, power: 'nightcap', color: '#5a86d0', affixes: { hpPct: 1.5, regen: 1.6 }, text: 'Kom je onder een derde van je leven, dan valt iedereen binnen 9 meter vier tellen in slaap. Eindbazen worden alleen slaperig. Werkt hoogstens één keer per 45 tellen.' },
    wolkenlopers: { name: 'Wolkenlopers', type: 'boots', min: 72, power: 'cloudwalk', color: '#ffffff', affixes: { speed: 1.5, armorPct: 1.4 }, text: 'Loop over de rand en loop gewoon door: anderhalve tel lang ligt er een wolkje onder je voeten. En je springt een kwart hoger.' },
    paraplu: { name: 'Paraplu van het Kindermeisje', type: 'offhand', min: 81, power: 'umbrella', color: '#e8584a', affixes: { hpPct: 1.5, cdr: 1.4 }, from: 'wolk', hard: true, text: 'Eens per 12 tellen vangt je paraplu een klap helemaal op, en hij gaat open met een knal: alles binnen 4 meter vliegt achteruit.' },
  },

  // ---------- Wie er woont en wat ze willen ----------
  npcs: {
    tochtje: { name: 'Tante Tochtje', role: 'Kamp Wolkbreuk', does: 'shop', zone: 'wolk', lines: ['Doe je sjaal om. Nee, die is te dun. Koop een andere.', 'Het tocht hier. Het tocht hier al zolang er een hier is.', 'Niet zo dicht bij de rand! Ach, doe ook maar. Je komt vanzelf weer boven.'], look: { skin: '#e8b898', cloth: '#c85a7a', robe: true, hair: '#e8e4ec', hat: 'hoofddoek', hatColor: '#5a86d0', cheeks: '#f08a80', bulky: true } },
    ballot: { name: 'Juf Ballot', role: 'Het Weerhuis', poi: 'Het Weerhuis', lines: ['Vandaag is het maandag. Op maandag regent het, van tien tot vier.', 'Wie heeft er aan de hendels gezeten? O, jij. Dat mag. Als je het maar opschrijft.', 'Er bestaat geen slecht weer. Er bestaat alleen weer dat zijn huiswerk niet maakt.'], look: { skin: '#d8a078', cloth: '#3f8a6a', robe: true, hair: '#5a3a2a', hat: 'bolhoed', hatColor: '#2f5a48' } },
    pluis: { name: 'Pluis', role: 'De Schaapskooi', poi: 'De Schaapskooi', lines: ['Ik tel ze elke avond. Ik ben nog nooit verder gekomen dan drie.', 'Je moet erachter gaan staan. Niet ervoor. Ervoor is achter, voor een schaap.', 'Ze zijn niet boos. Ze zijn geladen.'], look: { skin: '#8a5f44', cloth: '#f0ece4', legs: '#6a7a9a', hair: '#f4f4fc', hat: 'straw', cape: '#5ac08a' } },
    pieter: { name: 'Postbode Pieter', role: 'De Windpost', poi: 'De Windpost', lines: ['Kruip er maar in. Voeten eerst. Nee, hoofd eerst. Maakt niet uit, eigenlijk.', 'Breekbaar? Dan schieten we het iets zachter.', 'In zestig jaar is er nog nooit een pakje teruggekomen. Dat is goed, toch?'], look: { skin: '#f0c8a0', cloth: '#d8443a', legs: '#2f3a5e', hair: '#d87a3a', hat: 'bolhoed', hatColor: '#2f3a5e', cheeks: '#f0a08a' } },
  },
  quests: {
    wo1: { main: true, giver: 'mare', after: 'zo7', level: 71, name: 'Boven de wolken', text: 'Zie je dat daar, in het noorden? Dat is geen berg. Dat is een eiland dat vergeten is dat het moet vallen. Er kan geen schip bij, zeggen ze. Nou, ik heb vannacht een ballon aan De Natte Meeuw genaaid. Van al mijn onderbroeken. Er staat er eentje bij van mijn oma. Stap in, en kijk niet naar beneden.', done: 'We hangen! We hangen aan een steiger, in de lucht! Zeg, hoor je dat gerommel? Dat houdt niet op. Volgens die mevrouw met de sjaal rommelt het hier al zestig jaar. In het midden staat een huis met hendels. Daar woont een juf. Vraag het haar maar.', goals: [{ type: 'visit', zone: 'wolk' }], reward: { xp: 0.8, gold: 6, potions: 5 } },
    wo2: { main: true, giver: 'ballot', after: 'wo1', level: 72, name: 'Strafwerk', text: 'Goedemorgen. Jij bent te laat. Ik ben Juf Ballot, en ik geef les aan het weer. Vroeger luisterde het. Zon op zondag, regen op maandag, en onweer alleen bij verjaardagen. Nu doet alles maar wat. De schapen donderen, de wind neemt koeien mee, en niemand steekt eerst zijn vinger op. Geef ze maar strafwerk. Veertien, graag.', done: 'Heel goed. Het is al iets stiller in de klas. Maar het gerommel blijft, hoor je wel? Dat komt niet uit mijn klas. Dat komt van boven.', goals: [kill(['donderschaap', 'windhoos'], 14, 'Dood donderschapen en windhozen')], reward: { xp: 1.6, gold: 6, item: it('boots', 'zeldzaam') } },
    wo3: { main: true, giver: 'ballot', after: 'wo2', level: 73, name: 'Vier soorten weer', text: 'Nu jouw les. Voor het Weerhuis staan vier hendels: zon, regen, sneeuw en onweer. Trek ze allemaal een keer over. Let op wat er gebeurt. Bij sneeuw worden de wolken hard. En komt de zon vlak na de regen, dan gebeurt er iets wat niet eens op mijn rooster staat.', done: 'Een tien. Je hebt zelfs opgelet. Zo ging het vroeger elke dag, tot het vijfde vuur uitging. Dat was geen gewoon vuur, moet je weten. Dat was een nachtlampje. Van een heel groot kind.', goals: [{ type: 'weer', land: 'wolk', poi: 'Het Weerhuis', n: 4, label: 'Maak alle vier de soorten weer' }], reward: { xp: 1.6, gold: 6, item: it('amulet', 'episch') } },
    wo4: { main: true, giver: 'ballot', after: 'wo3', level: 75, name: 'Praten in je slaap', text: 'In het westen ligt een reus te slapen. Hij slaapt al zo lang dat er bloemen op zijn deken staan. Maar hij praat. Ga eens naast zijn hoofd zitten en luister. Zijn kleinzoon woont in het kasteel, en ik denk dat die twee ergens ruzie over hebben. Neem de brug achter het Vliegerbos, of laat je schieten door de post.', done: '"Bulder, jongen, doe je ogen nou dicht." Zei hij dat? Zestig jaar, en dat arme kind heeft nog geen nacht geslapen. Geen wonder dat het dondert. Zo klinkt een reus die moe is.', goals: [{ type: 'find', land: 'wolk', poi: 'De Slapende Reus', label: 'Luister naar de Slapende Reus' }], reward: { xp: 1.6, gold: 6, item: it('helm', 'episch') } },
    wo5: { main: true, giver: 'ballot', after: 'wo4', level: 77, name: 'Het eind van de regenboog', text: 'Voor een nachtlampje heb je lampolie nodig, en de beste zit in de Pot Goud. Die staat aan het eind van de regenboog. Daar kom je zo: eerst regen, dan zon, en dan lopen. Doorlopen, bedoel ik. Een regenboog wacht op niemand. En onderweg zitten er merries. Die hebben het op zijn dromen voorzien, dus jaag er vier weg.', done: 'Dus hij bestaat echt. Ik heb het altijd in mijn lessen gezet, maar ik geloofde het zelf niet helemaal. Zet dat maar niet op je proefwerk.', goals: [{ type: 'find', land: 'wolk', poi: 'De Pot Goud', label: 'Loop over de regenboog naar De Pot Goud' }, kill(['merrie'], 4, 'Versla nachtmerries')], reward: { xp: 1.8, gold: 7, item: it('ring', 'episch') } },
    wo6: { main: true, giver: 'ballot', after: 'wo5', level: 80, name: 'Koning Bulder', text: 'Dan nu het kasteel. De voordeur krijg je niet open, die is voor reuzen. Maar er zit een luikje in, voor de kat. Bulder ligt boven, in de slaapkamer. Hij is niet slecht. Hij is op. Zestig jaar wakker, in het donker, met al die merries onder zijn bed. Maak er een eind aan. Hoe je dat doet, laat ik aan jou over. Maar ik ken een slaapliedje.', done: 'Luister eens. Hoor je dat? Niets. Helemaal niets. Zestig jaar heb ik daarop gewacht. Ik ga even zitten, geloof ik.', goals: [{ type: 'boss', zone: 'wolk' }], reward: { xp: 1.6, gold: 9, item: it('armor', 'episch') } },
    wo7: { main: true, giver: 'ballot', after: 'wo6', level: 81, name: 'Het vijfde vuur', text: 'Steek het Nachtlampje aan. Het staat naast het kasteel, net voor de brug, en het lijkt op een paddenstoel. Vraag niet waarom. Alle nachtlampjes lijken op een paddenstoel. Zolang het brandt, slaapt hij door, en dan slapen wij ook.', done: 'Wat een mooi licht. Je ziet het vast tot in Duisterdal. Kapitein Mare stond te zwaaien. Ze zegt dat ze door een gat in de wolken een toren zag, midden in zee. Alleen de punt. De rest staat onder water. Nog twee vuren. En welterusten.', goals: [{ type: 'vuur', zone: 'wolk' }], reward: { xp: 1, gold: 20, skill: 2, item: it('weapon', 'legendarisch') } },

    wos1: { giver: 'tochtje', level: 72, name: 'Weggewaaid', text: 'Alles waait hier weg. Mijn sjaals, mijn hoeden, mijn man. Die laatste kwam terug, met de post. Maar mijn kisten staan nog overal. Ga jij er vijf openmaken? Houd de inhoud maar. Ik wil alleen weten of mijn groene sjaal erin zit.', done: 'Geen groene sjaal. Nou ja. Dan heeft iemand anders het nu warm. Dat is ook wat waard.', goals: [{ type: 'chest', land: 'wolk', n: 5, label: 'Open kisten in het Wolkenrijk' }], reward: { xp: 1.2, gold: 7, item: it('pants', 'zeldzaam') } },
    wos2: { giver: 'pluis', after: 'wo1', level: 72, name: 'Schaapjes tellen', text: 'Drie heb ik er. En ze staan alle drie buiten. Ze lopen altijd weg van wie eraan komt, dus als jij aan de goede kant gaat staan, lopen ze vanzelf de kooi in. Dat klinkt makkelijk. Ik ben er al sinds dinsdag mee bezig.', done: 'Eén. Twee. Drie. Ik... ik word er... O nee. Zo gaat het nou altijd. Dank je wel. Ik ga even... Zzz.', goals: [{ type: 'schaap', land: 'wolk', poi: 'De Schaapskooi', n: 3, label: 'Drijf de schapen de kooi in' }], reward: { xp: 1.2, gold: 7, item: it('gloves', 'episch'), potions: 3 } },
    wos3: { giver: 'pieter', after: 'wo1', level: 74, name: 'Verkeerd bezorgd', text: 'Weet jij waarom er nooit een brief aankomt? Weerhanen. Ik schiet een pakje naar links, en zo\'n haan blaast het naar rechts. Kukeleku, zegt hij dan. Er ligt een taart op zee, ergens. Zet er zeven stil.', done: 'Rechtdoor! Hij vloog gewoon rechtdoor! Ik heb het pakje nagezwaaid. Er zat niks in, maar dat weet de ontvanger niet.', goals: [kill(['weerhaan'], 7, 'Versla weerhanen')], reward: { xp: 1.2, gold: 7, item: it('offhand', 'episch') } },
    wos4: { giver: 'pieter', after: 'wos3', level: 75, name: 'Post voor boven', text: 'Er is één adres waar ik niet kom. Boven de Omgekeerde Waterval hangt een eilandje. Het water valt ernaartoe. Ik heb een brief, maar ik heb ook een hekel aan natte sokken. Spring jij in de vijver? Je hoeft niets te doen. Het water doet het.', done: 'En, wie woont er? Niemand? Maar wie schrijft die brieven dan? Weet je wat, ik stuur gewoon een brief terug.', goals: [{ type: 'find', land: 'wolk', poi: 'Het Topje', label: 'Laat je omhoog vallen naar Het Topje' }], reward: { xp: 1.2, gold: 7, item: it('amulet', 'episch') } },
    wos5: { giver: 'pluis', after: 'wos2', level: 79, name: 'De grote schaduw', text: 'Soms wordt het midden op de dag donker, en dan ben ik er een kwijt. Dat is geen wolk. Dat is De Dondervogel. Ze zit op haar nest, ver in het oosten, en haar eieren knetteren al. Zij is ook maar een moeder. Maar ik ben ook maar een herder, met drie schapen.', done: 'Ik zag haar wegvliegen. Heel hoog, tot ze een stipje was. Ze komt vast terug, dat doen ze. Maar vannacht slaap ik.', goals: [{ type: 'giant', id: 'dondervogel' }], reward: { xp: 1.4, gold: 10, item: it('ring', 'episch') } },
    wos6: { giver: 'tochtje', after: 'wos1', level: 76, name: 'Tegen de kou', text: 'Er staan hier vier stenen die warm zijn. Zomaar, vanzelf. Ik ben te oud om erheen te gaan, en eentje schijnt helemaal boven een waterval te staan. Leg jij er even je handen op? Dan heb jij het tenminste warm. Dat is mij genoeg.', done: 'Je handen gloeien ervan. Zie je wel. Hier, een cape. En doe die dicht, van boven. Daar komt de kou binnen.', goals: [{ type: 'rune', land: 'wolk', n: 4 }], reward: { xp: 1.2, gold: 9, skill: 1, item: it('cape', 'episch') } },
  },
  pets: { wolkje: { name: 'Wolkje', from: 'wolk', model: { kind: 'bui', skin: '#ffffff', scale: 0.42 } } },
};
