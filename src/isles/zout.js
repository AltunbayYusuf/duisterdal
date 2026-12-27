// Spiegelvlakte, het vierde eiland over zee (level 62 tot 72). Een vlakte van zout onder een laagje water dat zo stil is dat
// alles erin op zijn kop staat. Het eiland is zelf ook zijn eigen spiegelbeeld: links en rechts zijn gelijk. Wat niet echt is,
// heeft hier geen spiegelbeeld, en sommige dingen zijn alleen in de spiegel te zien.
// Dit bestand bevat alles van het eiland behalve de bouwwerken en de gevechten.
import { T } from '../gfx/textures.js';
import { noise, smooth } from '../core/util.js';
import { SITES, gate } from './zout_sites.js';

const { abs, atan2, cos, sin } = Math, H = (o) => ({ kind: 'humanoid', ...o });
/** Zo diep ligt de spiegel: net niet diep genoeg om je af te remmen. */
const FLAT = -0.5;
/** Hoe ver de kust van het midden ligt. Links en rechts gelijk. */
const edge = (x, z) => { const a = atan2(abs(x), z); return 164 + 14 * sin(a) ** 2 + 8 * cos(a) ** 8 + (noise(abs(x) * 0.024 + 3, z * 0.024, 610) - 0.5) * 22 * smooth(0.1, 0.5, a); };

/** Plekken die in de spiegel zelf staan. */
const WET = [
  ['zuster', 96, 6, { r: 7, rune: 1, q: 3, name: 'De Rechterzuster' }], ['zuster', -96, 6, { r: 7, chest: 1, q: 1, name: 'De Linkerzuster' }],
  ['herberg', 60, -46, { r: 9, chest: 1, q: 0, name: 'De Herberg die er niet is' }], ['doolhof', -60, -46, { r: 12, chest: 1, rune: 1, q: 0, name: 'Het Glazen Doolhof' }],
  ['trap', 0, -62, { r: 6, chest: 1, q: 0, name: 'De Trap naar Niets' }],
  ['vloot', 108, 74, { r: 10, chest: 1, mobs: 4, q: 0, name: 'De Vloot op het Droge' }], ['markt', -108, 74, { r: 10, chest: 1, mobs: 3, q: 0, name: 'De Markt van Twee Kanten' }],
];
const DRY = [
  ['spiegel', 0, 0, { r: 12, chest: 2, rune: 1, q: 0, name: 'De Zonnespiegel' }],
  ['pannen', 58, 54, { r: 10, chest: 1, q: 0, name: 'De Zoutpannen' }], ['licht', -58, 54, { r: 10, chest: 1, q: 0, name: 'De Lichttuin' }],
  ['glasbos', 104, -80, { r: 10, chest: 1, mobs: 4, q: 0, name: 'Het Glasbos' }], ['orgel', -104, -80, { r: 9, chest: 1, rune: 1, q: 0, name: 'Het Windorgel' }],
  ['berg', 44, 104, { r: 9, chest: 1, mobs: 4, q: 0, name: 'De Zoutbergen' }], ['shrine', -44, 104, { r: 6, name: 'Het Dubbele Altaar' }],
];

const land = {
  size: 480, shore: 190, start: [0, 146], harbour: [0, 160], beach: T.SAND, path: T.SANDSTONE, chests: 9, fray: 0, mirror: true,
  outline: (x, z, r) => 190 + r - edge(x, z),
  /** Een spiegel met platen zout erin, en een rand van zoutduinen. */
  height(x, z, r) {
    const q = abs(x), rim = smooth(148, 172, 190 + r - edge(x, z)), n = noise(q * 0.026 + 7, z * 0.026, 611), dune = noise(q * 0.07, z * 0.07, 612);
    return (FLAT + smooth(0.66, 0.71, n) + smooth(0.77, 0.83, n)) * (1 - rim) + (0.9 + dune * 2.8) * rim;
  },
  surface: ({ y, steep, n }) => (y <= FLAT ? T.CRUST : steep > 1.4 ? T.SANDSTONE : n > 0.74 ? T.SAND : T.SALT),
  roads: [{ pts: [[0, 152], [0, 138], [0, 124], [0, 114]] }],
  /** Palen met een lampje erop, door de spiegel: van en naar de plekken waar je heen wilt. */
  marks: [[0, 106, 0, 18], [0, -18, 0, -52], [0, -72, 0, -100], [15, 4, 88, 6], [-15, 4, -88, 6], [12, 14, 48, 46], [-12, 14, -48, 46], [14, -10, 52, -36], [-14, -10, -50, -34]],
  flat: [[0, -122, 24, 8, FLAT], ...WET.map(([, x, z, { r }]) => [x, z, r + 4, 8, FLAT])],
  pois: [...DRY, ...WET.map(([type, x, z, o]) => [type, x, z, { flat: false, ...o }])],
  giants: { walvis: [30, -98] },
  winds: [['spiegelwind', 'de Spiegelwind', 46, 18, 42], ['wolkenwind', 'de Wolkenwind', -46, 18, 42]],
};

export const zout = {
  id: 'zout', name: 'Spiegelvlakte', the: 'de ', land,
  camp: { name: 'Kamp Pmak', x: 2, z: 128 },
  chart: { pos: [0.86, 0.15], text: 'Twee zeeën boven elkaar. Eén ervan is niet echt.', warn: 'Kijk in het water. Wat geen spiegelbeeld heeft, is niet echt. En wat je alleen in het water ziet, is er juist wel.' },

  zone: {
    name: 'Spiegelvlakte', levels: [62, 70], deg: null, map: '#e4dcec', fog: '#ffbfd6', sky: '#4f86ee',
    mobs: { zoutkrab: 3, zoutklomp: 1.6, glasvlinder: 2, spiegelridder: 2.4, evenbeeld: 2, prisma: 1.6, glasblazer: 1.3, niemand: 0.8 }, night: { niemand: 4, evenbeeld: 2 },
    animals: ['flamingo', 'zouthaas', 'flamingo'],
    dungeon: { name: 'Het Spiegelpaleis', levels: [70, 71], boss: 'hannah', bossLevel: 72, x: 0, z: -122, q: 0, theme: 'zout', wall: '#cdbfd8', floor: '#c4b8d4', light: '#ffd8ec', mobs: { spiegelridder: 3, evenbeeld: 2.4, prisma: 2, glasblazer: 1.5, glasvlinder: 1.5 } },
  },

  look: {
    ground: { [T.SALT]: ['#f4f2f6', '#e6e2ee'], [T.CRUST]: ['#a99fc6', '#978cb8'], [T.SAND]: ['#f0e0d8', '#e4d0cc'], [T.SANDSTONE]: ['#e4c8c8', '#d0b0b8'], [T.STONE]: ['#c8c0d0', '#b4acc0'], [T.COBBLE]: ['#e0d4dc', '#ccc0cc'], [T.MUD]: ['#c4b4bc', '#b0a0ac'], [T.DIRT]: ['#d8c4c4', '#c4b0b4'], [T.GRASS]: ['#e8dce8', '#d8ccdc'] },
    tufts: ['#f0d8e8', '#d8e8f4'], lush: 0, gleam: 0.1, far: { glasboom: ['#e8c0d8', 2.6, 2.2, 2.4], zoutzuil: ['#ece6f2', 1.3, 3, 0.2] },
    place: [90, 380, 0.3, 0, { glinster: 1 }], cloud: '#fff2f8', weather: { schittering: 0.36, regen: 0.08 },
    skies: { schittering: { say: 'Het licht wordt scherp. Ergens brandt een brandglas een vlek in het zout, en hij komt je kant op.', air: { schittering: 1 }, near: 0.8, far: 0.9, fog: '#ffe6d8', sky: '#8ab8f4' } },
    flora: { trees: { glasboom: 3, zoutzuil: 2 }, density: 0.05, small: { zoutbrok: 3, zoutroos: 2.4, glasriet: 2.6, scherf: 1.4 }, smallDensity: 0.1 },
    stone: ['#efe6f0', T.BLOCK], cloth: '#e87aa8',
    ambient: [['klank', 'gull', 'schitter', 'klank'], ['klank', 'whisper', 'schitter', 'ghost']], wind: 0.07, floor: [2100, 0.1],
    song: { bpm: 68, root: 53, scale: 'lydisch', chords: [0, 1, 0, 4, 5, 1, 0, 4], pad: 0.6, arp: 'bel', arpV: 0.7, lead: 'harp', leadV: 0.8, bass: 0.4, beat: 'hand' },
    indoor: 1.4,
  },
  sites: SITES, gate,
  theme: { zout: {
    style: 'steen', cloth: ['#e87aa8', '#fff2c8'], emblem: T.FACET, flame: '#ffd8f0', wall: T.PAPER, floor: T.CHECK, ceil: T.TILE, trim: '#dcb25e', trimT: T.METAL, torch: '#ffe0f0', sky: '#d8e4ff', up: true, plans: { vlak: 0.8, zuilen: 1.5, balkon: 1.6, kloof: 1.4, kuil: 0.9 }, deep: 'spiegels', frieze: [T.FACET, '#f0b8d0'],
    props: ['krat', 'pot', 'vaas', 'pot', 'vaas'], hazard: null, air: { glinster: 0.7 },
    tiers: [{ name: 'De Hal die Twee Keer Bestaat', wall: '#7f9fd0', floor: '#dce4f2', dress: 'spiegelhal' }, { name: 'De Balzaal', wall: '#aa4a72', floor: '#f0d6e0', dress: 'balzaal' }, { name: 'Achter de Spiegel', wall: '#3c4888', floor: '#8a94c8', dress: 'achter', wallT: T.FACET, ceilT: T.FACET }],
  } },

  // ---------- Wie er rondloopt ----------
  mobs: {
    zoutkrab: { name: 'Zoutkrab', hp: 1, dmg: 1, speed: 4.6, range: 2, sound: 'rattle', model: { kind: 'krab', skin: '#f2ecf4', cloth: '#f0a8c8', scale: 1.15 }, ai: { burrow: true, hit: 'slow' } },
    zoutklomp: { name: 'Zoutklomp', hp: 1.65, dmg: 1.3, speed: 2.8, range: 2.8, sound: 'stone', model: { kind: 'golem', salt: true, skin: '#f2edf6', cloth: '#f4ecf4', glow: '#ff9ac8' }, ai: { leap: { cd: 7, range: 10, slam: 3 } } },
    glasvlinder: { name: 'Glasvlinder', hp: 0.7, dmg: 1.1, speed: 6.4, range: 2, sound: 'klank', model: { kind: 'vlinder', skin: '#ffb8d8', cloth: '#a8e0ff', scale: 1.25 }, ai: { fly: 2.1, swoop: true, twins: 2 } },
    spiegelridder: { name: 'Spiegelridder', hp: 1.3, dmg: 1.1, speed: 3.6, range: 2.5, sound: 'metal', model: H({ skin: '#2a2438', cloth: '#8a9ac8', plate: '#dfeaf6', helm: '#eef5fc', eyes: '#8fe0ff', cape: '#e87aa8', weapon: 'zwaard', weaponColor: '#eaf6ff', shield: '#cfe4f6', mirror: true, scale: 1.06 }), ai: { shield: true, mirror: true } },
    evenbeeld: { name: 'Evenbeeld', hp: 1.05, dmg: 1.25, speed: 5, range: 2.3, sound: 'ghost', model: H({ self: true, skin: '#c8d6ee', cloth: '#8aa6d8', eyes: '#f4fbff', weapon: 'zwaard', weaponColor: '#dcecff' }), ai: { copy: true } },
    prisma: { name: 'Prisma', hp: 0.95, dmg: 1.1, speed: 3.4, range: 14, sound: 'schitter', model: { kind: 'prisma', skin: '#e8f0ff', cloth: '#ffffff' }, ai: { ray: 5 } },
    glasblazer: { name: 'Glasblazer', hp: 1, dmg: 0.9, speed: 3.3, range: 14, sound: 'grunt', model: H({ skin: '#d89a78', cloth: '#7a5a8a', robe: true, goggles: true, beard: '#6a3a2a', hat: 'hoofddoek', hatColor: '#e8a04a', weapon: 'staf', weaponColor: '#c8a070', eyes: undefined, glow: '#ffa04a' }), ai: { bubble: 7, shot: { color: '#ffa04a', speed: 9, hit: 'burn', splash: 1.6 } } },
    niemand: { name: 'Niemand', hp: 0.95, dmg: 1.25, speed: 4.8, range: 2.2, sound: 'whisper', model: { kind: 'niemand', skin: '#cfc6da', cloth: '#2c2838' }, ai: { unseen: true } },
  },
  critters: {
    flamingo: { name: 'Flamingo', speed: 1.1, model: { kind: 'bird', skin: '#f4a0b8', cloth: '#f8c8d4', scale: 1.15 } },
    zouthaas: { name: 'Witte haas', speed: 3, model: { kind: 'beast', look: 'rabbit', skin: '#fbf6fa', cloth: '#f0c8d8', scale: 0.72 } },
  },
  bosses: {
    hannah: {
      name: 'Koningin Hannah', hp: 25, dmg: 1.5, speed: 3.2, range: 3.7, minion: 'evenbeeld', guard: 'spiegelridder', shot: '#ffb8dc', sound: 'klank', specials: ['beelden', 'lichtstraal', 'summon'], phase2: ['scherven', 'helften'],
      line: 'Anna? Ben jij dat? Je bent laat. De soep is al zestig jaar klaar.',
      model: { kind: 'hannah', skin: '#f4dccc', cloth: '#c8b4e4', eyes: '#ff8ac0', scale: 1.22 },
    },
  },
  giants: { walvis: { name: 'De Droge Walvis', zone: 'zout', level: 70, base: 'zoutklomp', hp: 19, scale: 1.75, specials: ['duik', 'slam', 'nova'], look: { kind: 'walvis', skin: '#a4b8d2', cloth: '#ece2ee', trim: '#f6b8d4', eyes: '#8fe8ff' } } },
  ways: {
    hannah: {
      trick: 'lijst', hint: 'Hannah stapt soms in een van haar spiegels en wandelt van lijst naar lijst. Waar ze even blijft staan, gaat de lijst gloeien. Sla dan die spiegel stuk.', hit: 'KRRRINKEL! Zeven jaar ongeluk, en ze valt zo de kamer in!',
      mercy: 'Anna? Zeg eens iets. Jij zegt nooit iets terug. Is de soep koud geworden? Ik kan hem opwarmen...', spared: 'Je zegt dat de soep nog warm is, en dat er alleen een snufje zout bij moet. Hannah legt haar spiegel weg. Voor het eerst in zestig jaar kijkt ze op.', gift: { name: 'Haar handspiegel', text: '8% meer schade bij een voltreffer', bonus: { critdmg: 8 } },
    },
  },

  // ---------- Buit en gear ----------
  spoils: {
    grofzout: { name: 'Zak grof zout', look: 'pouch', c: '#f4f0f8', c2: '#c8b0d0', rare: 'gewoon', zone: 'zout' },
    zoutschaar: { name: 'Schaar van zoutkristal', look: 'pincer', c: '#f6ecf4', c2: '#f0a8c8', rare: 'zeldzaam', zone: 'zout' },
    likzout: { name: 'Blok likzout, al half op', look: 'ingot', c: '#f8dce6', c2: '#ffffff', rare: 'ongewoon', zone: 'zout' },
    zouthart: { name: 'Hart van zout', look: 'heart', c: '#ff9ac8', c2: '#fff0f8', rare: 'episch', zone: 'zout', glow: 0.7 },
    vleugelstof: { name: 'Vleugelstof', look: 'dust', c: '#ffc8e4', c2: '#a8e0ff', rare: 'gewoon', zone: 'zout' },
    glasvleugel: { name: 'Vleugel van glas', look: 'wing', c: '#ffb8d8', c2: '#dff4ff', rare: 'zeldzaam', zone: 'zout' },
    schildscherf: { name: 'Scherf van een spiegelschild', look: 'shard', c: '#dfeaf6', c2: '#8a9ac8', rare: 'gewoon', zone: 'zout' },
    linkerhand: { name: 'Twee linkerhandschoenen', look: 'cloth', c: '#8a9ac8', c2: '#dfeaf6', rare: 'zeldzaam', zone: 'zout' },
    eigenglimlach: { name: 'Jouw glimlach', look: 'mask', c: '#f0d0c0', c2: '#e87a8a', rare: 'ongewoon', zone: 'zout' },
    eigenschaduw: { name: 'Jouw schaduw, opgevouwen', look: 'veil', c: '#2c2838', c2: '#6a5a86', rare: 'episch', zone: 'zout' },
    doosjeniets: { name: 'Een doosje niets', look: 'plate', c: '#3a3448', c2: '#c8bcd8', rare: 'gewoon', zone: 'zout' },
    brilniemand: { name: 'De bril van Niemand', look: 'buckle', c: '#e8bf6a', c2: '#dff4ff', rare: 'zeldzaam', zone: 'zout' },
    regenbooghoek: { name: 'Hoekje van een regenboog', look: 'gem', c: '#ff8ab0', c2: '#8ae0ff', rare: 'gewoon', zone: 'zout' },
    zonnestraal: { name: 'Gevangen zonnestraal', look: 'vial', c: '#ffe27a', c2: '#fffbe0', rare: 'episch', zone: 'zout', glow: 1 },
    knikker: { name: 'Glazen knikker', look: 'orb', c: '#8ad8f0', c2: '#ffb070', rare: 'gewoon', zone: 'zout' },
    zeepbel: { name: 'Bel die niet knapt', look: 'pearl', c: '#e8f4ff', c2: '#ffc8e8', rare: 'zeldzaam', zone: 'zout', glow: 0.3 },
    walvistraan: { name: 'Traan van een walvis', look: 'tear', c: '#8fd8ff', c2: '#e8f8ff', rare: 'episch', zone: 'zout', trophy: 'walvis' },
    soeplepel: { name: 'De soeplepel', look: 'spoon', c: '#ffd86a', c2: '#f07aa8', rare: 'legendarisch', zone: 'zout', trophy: 'hannah' },
  },
  drops: {
    zoutkrab: ['grofzout', 'zoutschaar'], zoutklomp: ['likzout', 'zouthart'], glasvlinder: ['vleugelstof', 'glasvleugel'], spiegelridder: ['schildscherf', 'linkerhand'],
    evenbeeld: ['eigenglimlach', 'eigenschaduw'], niemand: ['doosjeniets', 'brilniemand'], prisma: ['regenbooghoek', 'zonnestraal'], glasblazer: ['knikker', 'zeepbel'],
  },
  crafts: {
    zoutkroon: { name: 'Kroon van zoutkristal', slot: 'helm', zone: 'zout', rare: 'episch', color: '#f0b0cc', trim: '#fff6fa', affixes: { spell: 1.5, hpPct: 1.5, cdr: 1.3 }, need: { likzout: 8, zoutschaar: 1 } },
    stillelaarzen: { name: 'Laarzen die geen rimpel maken', slot: 'boots', zone: 'zout', rare: 'episch', color: '#a8c8e8', trim: '#ffffff', affixes: { speed: 1.6, armorPct: 1.5, gold: 1.3 }, need: { grofzout: 10, glasvleugel: 1 } },
    lichtwapen: { of: 'van gebroken licht', slot: 'weapon', zone: 'zout', rare: 'legendarisch', color: '#e8f4ff', trim: '#ff9ac8', affixes: { dmgPct: 1.6, crit: 1.6, critdmg: 2, spell: 1.3 }, need: { walvistraan: 1, regenbooghoek: 8, zonnestraal: 1 } },
    setbeeld: { set: 'evenbeeld', zone: 'zout', rare: 'episch', need: { soeplepel: 1, eigenglimlach: 6, knikker: 5 } },
  },
  sets: {
    evenbeeld: { name: 'Evenbeeld', of: 'van het Evenbeeld', zone: 'zout', color: '#cfe4f8', trim: '#f0b0d0', bonus: { 2: { crit: 5, hpPct: 8 }, 3: { dmgPct: 15 }, 5: { power: 'doppel' } }, text: { 2: '+5% kans op een voltreffer en +8% leven', 3: '+15% schade', 5: 'Na elke derde klap stapt je spiegelbeeld naar voren en slaat het nog eens, voor 60% schade op alles bij je doel' } },
  },
  uniques: {
    spiegelharnas: { name: 'Harnas van Spiegelglas', type: 'armor', min: 63, power: 'splinter', color: '#dfeaf6', affixes: { hpPct: 1.4, thorns: 1.6 }, text: 'Word je geraakt, dan springen er scherven van je harnas: 90% schade op alles binnen 5 meter. Werkt hoogstens één keer per tel.' },
    hoedvanniemand: { name: 'Hoed van Niemand', type: 'helm', min: 64, power: 'veil', color: '#2c2838', affixes: { crit: 1.5, hpPct: 1.3 }, text: 'Sta je twee tellen stil, dan ziet niemand je meer, tot je weer iets doet. Je eerste klap daarna doet 150% extra schade.' },
    hetprisma: { name: 'Het Prisma', type: 'weapon', kind: 'staf', min: 66, power: 'prism', color: '#ffffff', affixes: { spell: 1.5, crit: 1.3 }, text: 'Elke vierde treffer breekt in drie stralen, die elk 50% schade doen aan alles op hun weg.' },
    spiegelvanhannah: { name: 'De Andere Kant', type: 'offhand', min: 71, power: 'again', color: '#ffb8dc', affixes: { cdr: 1.5, spell: 1.4 }, from: 'zout', hard: true, text: 'Een halve tel na elke vaardigheid doet je spiegelbeeld haar over: een golf van licht raakt alles voor je binnen 10 meter voor 140% schade.' },
  },

  // ---------- Wie er woont en wat ze willen ----------
  npcs: {
    otto: { name: 'Otto', role: 'Kamp Pmak', does: 'shop', zone: 'zout', lines: ['Ik ben Otto. Van de andere kant ook.', 'Alles in mijn winkel is echt. Kijk maar in het water. Nee, dat kistje niet, dat is van iemand anders.', 'Je mag ruilen. Je mag altijd ruilen. Zo komen dingen aan de andere kant.'], look: { skin: '#e8bc98', cloth: '#6a9ad0', legs: '#4a5a86', hair: '#d8a24a', beard: '#d8a24a', hat: 'bolhoed', hatColor: '#4a5a86' } },
    anna: { name: 'Anna', role: 'De Zoutpannen', poi: 'De Zoutpannen', lines: ['Even een snufje zout halen, zei ik. Zestig jaar geleden.', 'Als ik in het water kijk, zie ik altijd een ander dan ik verwacht.', 'Tomatensoep, kind. Met balletjes. En er moest alleen nog een beetje zout bij.'], look: { skin: '#e8c4a8', cloth: '#6a86c0', robe: true, hair: '#f4f0f6', hat: 'hoofddoek', hatColor: '#e87aa8', slouch: true, cheeks: '#f0a8a0' } },
    bob: { name: 'Bob', role: 'De Herberg die er niet is', poi: 'De Herberg die er niet is', lines: ['Ze hebben hier heerlijke pannenkoeken. Als ze er zijn.', 'Ik wacht op een tafel bij het raam. Ik ben als eerste aan de beurt. Al veertig jaar.', 'Je moet er niet naar kijken. Dan wordt hij verlegen.'], look: { skin: '#f0c8a8', cloth: '#8a5a7a', legs: '#3a3448', hat: 'bolhoed', hatColor: '#2c2838', bulky: true, cheeks: '#f09a90' } },
    ada: { name: 'Ada', role: 'De Lichttuin', poi: 'De Lichttuin', lines: ['Planten hebben licht nodig. En licht heeft een duwtje nodig.', 'Glas groeit heel langzaam. Je moet er vriendelijk tegen praten, en niet te hard.', 'Voorzichtig met die struik. Die is ouder dan ik, en hij breekt sneller.'], look: { skin: '#b07a58', cloth: '#7ab890', legs: '#5a7a68', hat: 'straw', hair: '#3a2820', cheeks: '#d88a70' } },
  },
  quests: {
    zo1: { main: true, giver: 'mare', after: 'ko7', level: 61, name: 'Twee zeeën', text: 'Kijk daar, in het noordoosten. Twee zeeën, en de ene staat op zijn kop. Dat is de Spiegelvlakte. Het water is er maar een paar duim diep, en zo stil dat de wolken erin blijven liggen. Onthoud één ding. Zie je iets, maar zie je het niet in het water? Dan is het er niet. En zie je het alleen in het water? Dan is het er juist wel.', done: 'Zo stil. Ik durfde het anker bijna niet te laten zakken. Ik was bang dat er iets zou breken. Er woont hier nog iemand, zeggen ze. Een oude vrouw bij de Zoutpannen, rechts van de grote toren. Ze schept al zestig jaar.', goals: [{ type: 'visit', zone: 'zout' }], reward: { xp: 0.8, gold: 6, potions: 5 } },
    zo2: { main: true, giver: 'anna', after: 'zo1', level: 62, name: 'Een snufje zout', text: 'Dag kind. Ik ben Anna. Ik kwam hier een snufje zout halen. Ik was negen, mijn zusje Hannah kookte soep, en ik zou zo terug zijn. Maar toen ik me omdraaide, was ons huis weg. Dat is nu zestig jaar geleden. Sindsdien schep ik maar door. Er lopen alleen steeds krabben en klompen met mijn zout weg. Doe daar eens iets aan.', done: 'Kijk, dat ligt weer netjes op een hoop. Zestig jaar, en ik weet nog precies hoe die soep rook. Tomaat. Met balletjes.', goals: [{ type: 'kill', mobs: ['zoutkrab', 'zoutklomp'], n: 14, label: 'Dood zoutkrabben en zoutklompen' }], reward: { xp: 1.6, gold: 6, item: { type: 'boots', rarity: 'zeldzaam' } } },
    zo3: { main: true, giver: 'anna', after: 'zo2', level: 63, name: 'De twee zusters', text: 'Iemand heeft beelden van ons neergezet, van mij en van Hannah. Eentje links op de vlakte en eentje rechts. Ik snap er niets van. Het zijn twee oude vrouwen, en wij waren negen. Ga jij eens kijken? Maar kijk niet naar boven. Kijk naar beneden, in het water.', done: 'Twee meisjes met een strik. Natuurlijk. In de spiegel zijn we nooit ouder geworden. Dan is Hannah daar dus nog. En dan staat ons huis daar ook nog.', goals: [{ type: 'find', land: 'zout', poi: 'De Rechterzuster', label: 'Ga kijken bij de Rechterzuster' }, { type: 'find', land: 'zout', poi: 'De Linkerzuster', label: 'Ga kijken bij de Linkerzuster' }], reward: { xp: 1.6, gold: 6, item: { type: 'amulet', rarity: 'episch' } } },
    zo4: { main: true, giver: 'anna', after: 'zo3', level: 65, name: 'De herberg die er niet is', text: 'Bob zit al veertig jaar voor een herberg die er niet is. Ik dacht altijd dat hij in de war was. Maar nu denk ik: misschien is die herberg net als ons huis. Hij staat er wel, alleen niet als je kijkt. Er ligt een rode loper. Ga daarop staan, draai je om, en loop achteruit naar binnen.', done: 'Dus zo werkt het. Het is er, zolang je niet kijkt. Zestig jaar lang heb ik elke dag omgekeken of ons huis er weer stond. Elke dag, kind. Had ik maar één keer niet gekeken.', goals: [{ type: 'fata', land: 'zout', poi: 'De Herberg die er niet is', label: 'Loop achteruit de herberg in' }], reward: { xp: 1.6, gold: 6, item: { type: 'helm', rarity: 'episch' } } },
    zo5: { main: true, giver: 'anna', after: 'zo4', level: 67, name: 'Wie is daar?', text: 'Er loopt hier iemand rond zonder gezicht. Hij houdt de weg naar ons huis in de gaten. Vraag je wie daar is, dan is het antwoord: Niemand. Je ziet hem alleen in het water, en je ziet de kringen van zijn voeten. In het donker zijn er meer. Versla er drie. Klim daarna de Trap naar Niets op. Die zie je ook alleen in het water, maar hij houdt je wel.', done: 'Een paleis? Het was een huisje met twee kamers! Maar ja. Zestig jaar alleen, met niets dan spiegels om je heen. Dan bouw je er wel een kamer bij. En nog een. En nog een.', goals: [{ type: 'kill', mobs: ['niemand'], n: 3, label: 'Versla Niemand' }, { type: 'find', land: 'zout', poi: 'De Trap naar Niets', high: 10, label: 'Klim de Trap naar Niets op' }], reward: { xp: 1.8, gold: 7, item: { type: 'ring', rarity: 'episch' } } },
    zo6: { main: true, giver: 'anna', after: 'zo5', level: 70, name: 'Koningin Hannah', text: 'Het is ons huis. Het is altijd ons huis gebleven. De deur staat in het noorden, helemaal alleen. Boven zit er niets achter, maar in de spiegel wel. Daar zit Hannah, en ze kijkt in haar spiegeltje. Ze denkt dat ik dat ben, kind. Ze ziet een oude vrouw met mijn gezicht, die nooit iets terugzegt. Haal haar daar weg. En doe het voorzichtig, als je kunt. Ze is eigenlijk nog negen.', done: 'Vanmorgen keek ik in het water, en er keek iemand terug die ik niet was. Twee meisjes met een strik, kind. Ze zwaaiden. En toen ik terugzwaaide, ging het precies gelijk.', goals: [{ type: 'boss', zone: 'zout' }], reward: { xp: 1.6, gold: 9, item: { type: 'armor', rarity: 'episch' } } },
    zo7: { main: true, giver: 'anna', after: 'zo6', level: 71, name: 'Het vierde vuur', text: 'Nu het vuur. Daar heb je een zon voor nodig, een grote spiegel, en iemand die aan de hendel trekt. De eerste twee hebben we hier al zestig jaar. Ga naar de Zonnespiegel, midden op de vlakte. De hendel zit onderaan, bij de deur. En kijk er daarna niet recht in.', done: 'Moet je zien! Twee vuren! Eentje boven en eentje beneden, en deze keer zijn ze allebei echt. Kapitein Mare staat de hele tijd naar de lucht te wijzen. Ze zegt dat er in het noorden iets boven de wolken hangt. Rotsen, met gras erop. Nog drie vuren, kind. Neem een trui mee.', goals: [{ type: 'vuur', zone: 'zout' }], reward: { xp: 1, gold: 20, skill: 2, item: { type: 'weapon', rarity: 'legendarisch' } } },

    zos1: { giver: 'otto', level: 62, name: 'Aan de andere kant', text: 'De helft van mijn voorraad ligt in de spiegel. Zo gaat dat hier. Je zet iets neer, je kijkt even weg, en hup. Maak jij vijf kisten open op de vlakte? Wat van jou is, mag je houden. Wat van mij is ook, want dat weet ik toch niet meer.', done: 'Dank je. Het was niet van mij, maar het had van mij kunnen zijn. Dat is bijna hetzelfde, in spiegelschrift.', goals: [{ type: 'chest', land: 'zout', n: 5, label: 'Open kisten op de Spiegelvlakte' }], reward: { xp: 1.2, gold: 7, item: { type: 'pants', rarity: 'zeldzaam' } } },
    zos2: { giver: 'otto', after: 'zos1', level: 64, name: 'Breekbaar', text: 'Glasvlinders. Prachtig, hè? Ze vliegen door mijn winkel, en alles wat ze raken valt om, en alles wat omvalt is van glas. Je ziet er steeds drie, maar er is er maar eentje echt. De andere twee zie je niet in het water. Ik heb al op zoveel lucht gemept dat ik er spierpijn van heb.', done: 'Stilte. Geen gerinkel. Ik heb nog precies één kopje over. Het is een mooi kopje.', goals: [{ type: 'kill', mobs: ['glasvlinder'], n: 9, label: 'Dood glasvlinders' }], reward: { xp: 1.2, gold: 7, item: { type: 'gloves', rarity: 'episch' }, potions: 3 } },
    zos3: { giver: 'bob', after: 'zo1', level: 64, name: 'Mooi weer', text: 'Ze gooien alles terug, die spiegelridders. Pijlen, vuurballen, opmerkingen. Ik zei "mooi weer", en ik kreeg het zo weer in mijn gezicht. Maar van achteren zijn ze gewoon van blik. Dat zag ik toen ze wegliepen. Haal er zes weg, dan kan ik weer eens iets zeggen.', done: 'Zes stuks! Knap hoor. Hoor je dat? Er kwam niets terug. Heerlijk.', goals: [{ type: 'kill', mobs: ['spiegelridder'], n: 6, label: 'Dood spiegelridders' }], reward: { xp: 1.2, gold: 7, item: { type: 'offhand', rarity: 'episch' } } },
    zos4: { giver: 'ada', after: 'zo1', level: 63, name: 'Een duwtje licht', text: 'Dit is een zonnebloem. Echt waar. Ze heeft alleen nog nooit zon gehad, want de hagen staan ervoor. Mijn grootvader zette er spiegels neer om het licht de hoek om te sturen, en iemand heeft ze verdraaid. Niemand, denk ik. Zet jij ze goed? Het licht komt van links, en het moet naar de bloem.', done: 'Ze is open! O, kijk nou toch. En ze draait haar hoofd naar jou, niet naar de zon. Dat doet ze anders nooit. Nou ja. Dit was de eerste keer.', goals: [{ type: 'straal', land: 'zout', poi: 'De Lichttuin', label: 'Stuur het licht naar de bloem' }], reward: { xp: 1.2, gold: 7, item: { type: 'amulet', rarity: 'episch' } } },
    zos5: { giver: 'bob', after: 'zo1', level: 69, name: 'Eb en vloed', text: 'Vroeger was dit een echte zee, en in die zee zwom een walvis. Toen ging het water weg. De walvis vond dat geen reden om te stoppen. Hij zwemt nog steeds, alleen nu onder het zout door. Elke nacht komt hij onder mijn stoel langs. Zeg hem dat het tijd is om te rusten. Dat mag hard. Hij is een beetje doof.', done: 'Het glas in mijn hand trilt niet meer. Rustig is dat. Ik mis hem nu al. Gek, hè? Je mist altijd wat er niet meer is. Of wat er nog niet is, zoals die herberg.', goals: [{ type: 'giant', id: 'walvis' }], reward: { xp: 1.4, gold: 10, item: { type: 'ring', rarity: 'episch' } } },
    zos6: { giver: 'anna', after: 'zo2', level: 65, name: 'Van twee kanten', text: 'Er staan vier stenen op de vlakte, met letters die ik nooit heb kunnen lezen. Hannah wel. Ze las altijd alles achterstevoren, ook boeken. Dan kon het niet slecht aflopen, zei ze, want dan was je aan het eind weer bij het begin. Raak jij ze eens aan, en vertel me wat er staat.', done: '"Negen. Lepel. Neven. Redder." Dat was ons spelletje. Woorden die je van twee kanten kunt lezen. Die laatste ben jij, kind.', goals: [{ type: 'rune', land: 'zout', n: 4 }], reward: { xp: 1.2, gold: 9, skill: 1, item: { type: 'cape', rarity: 'episch' } } },
  },
  pets: { pip: { name: 'Pip', from: 'zout', model: { kind: 'krab', skin: '#ffe8f2', cloth: '#ff9ac8', bow: true, scale: 0.5 } } },
};
