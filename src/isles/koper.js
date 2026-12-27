// Koperstad, het derde eiland over zee (level 52 tot 62). Een stad van tandwielen en stoom, waar de klok al tweehonderd jaar
// op vijf voor twaalf staat. Wie een hart heeft, staat er stil. Wie een veer heeft, loopt gewoon door. Van boven is het
// eiland zelf een uurwerk: een rand met tanden, een ronde gracht, en op het plein twee wijzers van steen.
// Dit bestand bevat alles van het eiland behalve de bouwwerken en de gevechten.
import { T } from '../gfx/textures.js';
import { noise, smooth } from '../core/util.js';
import { SITES, gate } from './koper_sites.js';

const { abs, atan2, cos, floor, hypot, sin, PI } = Math, H = (o) => ({ kind: 'humanoid', ...o });
const GUARDS = ['opwinder', 'lantaarnman'], TIN = '#f0c8a8';

/** Hoe ver (x, z) van de lijn uit het midden ligt die naar het uur `h` wijst, en hoe ver langs die lijn. Twaalf uur is het noorden. */
const alongHour = (x, z, h) => { const a = (h / 12) * 2 * PI, s = sin(a), c = -cos(a); return [abs(x * c - z * s), x * s + z * c]; };
/** De wijzers op het plein: de grote op elf (vijf voor), de kleine bijna op twaalf. */
const onHands = (x, z) => [[11, 60, 1.5], [11.92, 42, 2.2]].some(([h, len, w]) => { const [off, on] = alongHour(x, z, h); return on > 11 && on < len && off < w * (on > len - 9 ? (len - on) / 5 : 1); });
/** Waar een plek zelf een vloer heeft, groeit er geen gras door de stenen: [halve breedte, halve diepte, wat er wel ligt]. */
const FLOORS = { poppen: [7.7, 7.2], tuin: [8.7, 8.7, T.BRICK], oven: [8.3, 8], sterren: [7, 7], kade: [9.8, 8.6], schroot: [9, 7.4, T.DIRT], wekkers: [7.6, 7, T.DIRT], rad: [8.2, 3.9, T.BRICK], station: [8.7, 5.4], straat: [8.3, 7.4] };
const floorOf = (x, z) => { for (const [type, px, pz, o] of land.pois) { const f = FLOORS[type]; if (f && abs(x - px) < f[o.q % 2] && abs(z - pz) < f[1 - (o.q % 2)]) return f[2] ?? T.COBBLE; } };
/** De twaalf uren rond het plein, van steen. */
const onHours = (x, z, r) => { const q = ((atan2(x, -z) / (2 * PI)) * 12 + 12.5) % 12, h = floor(q) || 12, off = abs(q - floor(q) - 0.5) * r * (PI / 6); return r > 66 && r < 80 && off < (h % 3 ? 0.9 : 2); };

const land = {
  size: 480, shore: 190, start: [0, 146], harbour: [0, 160], beach: T.SANDSTONE, path: T.BRICK, chests: 9, fray: 5,
  grows: { wekker: 20, stoom: 12 },
  /** Een tandwiel met twaalf tanden. De haven ligt op de tand van zes uur. */
  outline: (x, z, r) => 190 + r - (r < 60 ? 170 : 150 + 23 * smooth(-0.35, 0.35, cos(12 * atan2(x, z)))),
  /** Drie treden, met een ronde gracht eromheen. */
  height(x, z, r) {
    const ditch = smooth(90.5, 94, r) * smooth(103.5, 100, r);
    return 2 + 2.2 * smooth(91, 82, r) + 2.5 * smooth(46, 36, r) + (noise(x * 0.03, z * 0.03, 401) - 0.5) * 2.6 * smooth(20, 60, r) - ditch * 5;
  },
  surface: ({ x, z, y, steep, n }) => {
    const r = hypot(x, z);
    if (y < 0.4) return T.MUD;
    if (r < 23 || onHands(x, z) || onHours(x, z, r) || abs(r - 104.6) < 1 || abs(r - 89.4) < 1) return T.COBBLE;
    return floorOf(x, z) ?? (steep > 1 || n > 0.76 ? T.DIRT : T.GRASS);
  },
  roads: [
    { pts: [[0, 152], [0, 130], [0, 110], [0, 96], [0, 80], [0, 50], [10, 30], [19, 10], [19, -12], [9, -32], [0, -52], [0, -80], [0, -98], [0, -118], [0, -132]] },
    { pts: [[19, 10], [50, 4], [84, 0], [98, 0], [118, -2], [131, -3]] }, // oost, naar de kade
    { pts: [[0, 50], [-20, 34], [-30, 14], [-50, 4], [-84, 0], [-98, 0], [-114, 2]] }, // west, naar het reuzenrad
    { pts: [[0, 118], [30, 118], [63, 100], [98, 76], [112, 56], [118, 30], [118, -2]], w: 1.8 }, // buiten de gracht om
    { pts: [[0, 118], [-30, 118], [-63, 100], [-98, 76], [-118, 40], [-114, 2]], w: 1.8 },
    { pts: [[118, -2], [112, -50], [90, -82], [50, -112], [0, -118]], w: 1.8 },
    { pts: [[-114, 2], [-112, -50], [-90, -82], [-50, -112], [0, -118]], w: 1.8 },
    { pts: [[50, 4], [54, 14], [55, 23]], w: 1.5 }, // naar de Poppenfabriek
    { pts: [[-50, 4], [-53, 12], [-54, 23]], w: 1.5 }, // naar de IJzeren Tuin
    { pts: [[9, -32], [30, -27], [46, -30]], w: 1.5 }, // naar de Smeltoven
    { pts: [[0, -52], [-22, -40], [-45, -34]], w: 1.5 }, // naar de Sterrenwacht
  ],
  lakes: [{ x: 160, z: -2, r: 19, d: 2, sea: true }],
  flat: [[135, -3, 9, 3, 1], [139.6, -9, 5, 1.6, 1], [139.6, 3, 5, 1.6, 1]], // de kade: tot aan de rand vlak, en daarna meteen diep
  pois: [
    ['klok', 0, 0, { r: 12, chest: 2, rune: 1, q: 0, name: 'De Stilstaande Klok' }], ['poppen', 55, 34, { r: 10, chest: 1, mobs: 4, q: 2, name: 'De Poppenfabriek' }], ['tuin', -54, 33, { r: 9, chest: 1, q: 2, name: 'De IJzeren Tuin' }],
    ['oven', 57, -33, { r: 9, chest: 1, mobs: 4, q: 3, name: 'De Smeltoven' }], ['sterren', -56, -35, { r: 9, chest: 1, rune: 1, q: 1, name: 'De Sterrenwacht' }], ['kade', 138, -3, { r: 9, chest: 1, q: 1, flat: false, name: 'Het Schip dat Wacht' }],
    ['schroot', 64, 116, { r: 9, chest: 1, mobs: 4, q: 2, name: 'De Schroothoop' }], ['wekkers', -64, 116, { r: 9, chest: 1, mobs: 3, q: 2, name: 'Kerkhof van de Wekkers' }], ['rad', -132, 2, { r: 12, chest: 1, q: 1, name: 'Het Reuzenrad' }],
    ['theater', -98, -94, { r: 9, chest: 1, rune: 1, mobs: 3, q: 0, name: 'Het IJzeren Theater' }], ['shrine', 98, -94, { r: 6, name: 'Het Slingeraltaar' }], ['station', 124, 66, { r: 9, chest: 1, rune: 1, q: 3, name: 'Station Vijf voor Twaalf' }],
    ['straat', 24, -66, { r: 8, chest: 1, q: 3, name: 'De Stille Straat' }], ['straat', -26, 72, { r: 8, chest: 1, q: 1, name: 'De Wachtende Straat' }],
  ],
  giants: { trein1205: [104, 88] },
  winds: [['stoom', 'de Stoomstoot', 84, 48, 38], ['schoorsteen', 'de Schoorsteentocht', -84, -56, 40]],
};

export const koper = {
  id: 'koper', name: 'Koperstad', the: '', land,
  camp: { name: 'Perron Nul', x: 2, z: 128 },
  chart: { pos: [0.61, 0.3], text: 'Een stad van tandwielen waar het altijd vijf voor twaalf is.', warn: 'Koperen platen tussen twee buizen zijn liften: stap erop en wacht even. En sla eens op een wekker als er vijanden om je heen staan.' },

  zone: {
    name: 'Koperstad', levels: [52, 60], deg: null, map: '#a8895c', fog: '#d6b088', sky: '#c49a6c',
    mobs: { opwinder: 4, stoomhond: 2, vonkspin: 2, koperwesp: 1.8, porselein: 1.5, ketelaar: 1.5, lantaarnman: 1.3 }, night: { tijddief: 4, vonkspin: 2 },
    animals: ['opwindmuis', 'koperduif', 'opwindmuis'],
    dungeon: { name: 'Het Uurwerk', levels: [60, 61], boss: 'klokkenmaker', bossLevel: 62, x: 0, z: -138, q: 0, theme: 'koper', wall: '#7a5c48', floor: '#5a4a40', light: '#ffc86a', mobs: { opwinder: 4, vonkspin: 2, ketelaar: 1.5, lantaarnman: 1.5, porselein: 1.5 } },
  },

  look: {
    ground: { [T.GRASS]: ['#6aa58c', '#8a9f6c'], [T.DIRT]: ['#a8683e', '#8f5a3c'], [T.MUD]: ['#6a5a48', '#5a4e44'], [T.SAND]: ['#d0ab80', '#bd976e'], [T.SANDSTONE]: ['#c09468', '#a8805a'], [T.STONE]: ['#8a7a6c', '#746659'], [T.COBBLE]: ['#b49a80', '#9a826c'], [T.BRICK]: ['#b47e58', '#9c6a4a'] },
    tufts: ['#74b496', '#b8a45c'], lush: 0.24, gleam: 0.12, far: { koperboom: ['#6a9a80', 3, 1.8, 3.4], buisboom: ['#8a8a70', 1.4, 3.2, 0.4] },
    place: [32, 240, 0.46, 0.16, { goudstof: 1 }], cloud: '#dcc0a0', weather: { hapering: 0.42, regen: 0.14 },
    skies: { hapering: { say: 'De tijd hapert. Af en toe staan je vijanden zomaar even stil.', air: { hapering: 1 }, near: 0.6, far: 0.75, fog: '#e0c088', sky: '#cfa25c' } },
    flora: { trees: { koperboom: 4, buisboom: 2 }, density: 0.1, small: { draadstruik: 3, tandbloem: 3, veerplant: 2.4, tandsteen: 0.8, buis: 0.7 }, smallDensity: 0.13 },
    stone: ['#a88a70', T.BRICK], cloth: '#a83a3a',
    ambient: [['creak', 'tik', 'gull', 'tik'], ['tik', 'owl', 'creak', 'tik']], wind: 0.12, floor: [430, 0.14],
    song: { bpm: 92, root: 50, scale: 'dorisch', chords: [0, 3, 0, 4, 0, 3, 6, 4], pad: 0.45, arp: 'bel', arpV: 0.8, lead: 'luit', leadV: 0.8, bass: 0.55, beat: 'klok' },
    indoor: 2.1,
  },
  sites: SITES, gate,
  theme: { koper: {
    style: 'steen', cloth: ['#7a2430', '#ffd88a'], emblem: T.COG, flame: '#ffc06a', wall: T.RIVET, floor: T.SLAB, ceil: T.RIVET, trim: '#ac7a52', trimT: T.METAL, torch: '#ffc070', sky: '#8ea6b4', up: true, plans: { vlak: 0.8, zuilen: 1.4, balkon: 1.6, kloof: 1.6, kuil: 1 }, deep: 'raderen', frieze: [T.COG, '#b88a48'],
    props: ['krat', 'ton', 'buis', 'krat', 'pot'], hazard: null, air: { goudstof: 0.7 },
    tiers: [{ name: 'De Machinekamer', wall: '#8f6a50', floor: '#6a5a4e', dress: 'machine' }, { name: 'Het Raderwerk', wall: '#7d8a78', floor: '#66645a', dress: 'raderwerk' }, { name: 'Achter de Wijzerplaat', wall: '#8f7a64', floor: '#7a7468', dress: 'plaat', wallT: T.PLANK, floorT: T.MARBLE }],
  } },

  // ---------- Wie er rondloopt ----------
  mobs: {
    opwinder: { name: 'Opwindsoldaat', hp: 1.05, dmg: 1, speed: 4.4, range: 2.4, sound: 'metal', model: H({ skin: TIN, cloth: '#a8323e', legs: '#ece6da', boots: '#1e1a22', hat: 'sjako', cheeks: '#e87a6a', key: 1, metal: true, weapon: 'zwaard', weaponColor: '#d8dce4' }), ai: { wind: true, pack: true } },
    porselein: { name: 'Porseleinen Pop', hp: 0.75, dmg: 1.45, speed: 7.4, range: 1.9, sound: 'cackle', model: H({ skin: '#fff6f0', cloth: '#5a8fb8', robe: true, hair: '#4a2c20', cheeks: '#f09aa0', eyes: '#1c2440', key: 0.8, scale: 0.78 }), ai: { shy: true } },
    stoomhond: { name: 'Stoomhond', hp: 1.15, dmg: 1.2, speed: 6, range: 2.2, sound: 'growl', model: { kind: 'beast', look: 'hound', skin: '#a8683e', cloth: '#d8a24a', eyes: '#ffb04a', metal: true, stack: true, scale: 1.15 }, ai: { charge: { cd: 6.5, speed: 15, time: 0.8 }, pack: true } },
    ketelaar: { name: 'Ketelaar', hp: 1.65, dmg: 1.35, speed: 2.9, range: 2.8, sound: 'metal', model: { kind: 'ketel', skin: '#b0683c', glow: '#ff8a2e' }, ai: { leap: { cd: 7, range: 10, slam: true } } },
    vonkspin: { name: 'Vonkspin', hp: 0.9, dmg: 1.05, speed: 5.4, range: 2, sound: 'hiss', model: { kind: 'spider', skin: '#4a4e58', cloth: '#d8a24a', eyes: '#ff8a2e', dial: true, metal: true, scale: 1.1 }, ai: { leap: { cd: 5, range: 9 }, hit: 'slow' } },
    koperwesp: { name: 'Koperwesp', hp: 0.7, dmg: 1.1, speed: 6.4, range: 2, sound: 'buzz', model: { kind: 'flyer', skin: '#d8a24a', cloth: '#7a4a30', metal: true, scale: 1.2 }, ai: { fly: 2.2, swoop: true } },
    lantaarnman: { name: 'Lantaarnman', hp: 1, dmg: 0.88, speed: 3.3, range: 15, sound: 'chant', model: H({ skin: '#ffd88a', cloth: '#2e3a4a', robe: true, hat: 'lantaarn', weapon: 'staf', weaponColor: '#ffd88a' }), ai: { heal: true, shot: { color: '#ffd88a', speed: 10, homing: true, hit: 'burn' } } },
    tijddief: { name: 'Tijddief', hp: 1, dmg: 1.2, speed: 5, range: 2.1, sound: 'cackle', model: H({ skin: '#8a94a8', cloth: '#2a2438', hood: true, goggles: true, mask: '#3a3048', cape: '#4a3a6a', slouch: true, weapon: 'dolk', weaponColor: '#8ff0ff' }), ai: { blink: true, behind: true, hit: 'tijd' } },
  },
  critters: {
    opwindmuis: { name: 'Opwindmuisje', speed: 2.6, model: { kind: 'beast', look: 'rabbit', skin: '#c4744a', cloth: '#d8a24a', metal: true, scale: 0.42 } },
    koperduif: { name: 'Koperen duif', speed: 1.3, model: { kind: 'bird', skin: '#8ab8a0', cloth: '#c4744a', scale: 0.62 } },
  },
  bosses: {
    klokkenmaker: {
      name: 'De Klokkenmaker', hp: 28, dmg: 1.3, speed: 3.1, range: 3.9, minion: 'opwinder', guard: 'lantaarnman', shot: '#ffd86a', sound: 'gong', specials: ['messen', 'twaalf', 'summon'], phase2: ['gong', 'terug'],
      line: 'Het is vijf voor twaalf. En dat blijft het.',
      model: { kind: 'klokkenmaker', skin: '#ecd0b0', cloth: '#2c4a5e', eyes: '#ffd86a', scale: 1.3 },
    },
  },
  giants: { trein1205: { name: 'De Trein van 12:05', zone: 'koper', level: 60, base: 'ketelaar', hp: 19, scale: 1.7, specials: ['charge', 'slam', 'nova'], look: { kind: 'trein', skin: '#2f5a50', cloth: '#8a2e34', eyes: '#ffe08a' } } },
  ways: {
    klokkenmaker: {
      trick: 'sleutel', hint: 'De Klokkenmaker loopt op een veer. Als die afgelopen is, zakt hij even in elkaar. Ren dan om hem heen en draai de sleutel in zijn rug terug.', hit: 'Krrrrk! De veer schiet los! Alle klokken lopen achteruit!',
      mercy: 'Nog één minuut. Eén minuut maar... Ze staat al aan boord. Als het twaalf slaat, is ze weg...', spared: 'De Klokkenmaker kijkt heel lang naar zijn horloge. Dan doet hij het dicht, en geeft het aan jou.', gift: { name: 'Zijn horloge', text: 'Je vaardigheden zijn 2% sneller weer klaar', bonus: { cdr: 2 } },
    },
  },

  // ---------- Buit en gear ----------
  spoils: {
    tinnenknoop: { name: 'Tinnen knoop', look: 'buckle', c: '#d8dce4', c2: '#a8323e', rare: 'gewoon', zone: 'koper' },
    rugsleutel: { name: 'Sleutel uit een soldatenrug', look: 'spindle', c: '#d8a24a', c2: '#8a5a30', rare: 'zeldzaam', zone: 'koper' },
    popscherf: { name: 'Scherf met een halve glimlach', look: 'shard', c: '#fff6f0', c2: '#f09aa0', rare: 'ongewoon', zone: 'koper' },
    poppenoog: { name: 'Oog dat je blijft aankijken', look: 'eye', c: '#5a8fb8', c2: '#ffffff', rare: 'zeldzaam', zone: 'koper' },
    hondenkool: { name: 'Warm kooltje', look: 'rock', c: '#3a3236', c2: '#ff8a2e', rare: 'gewoon', zone: 'koper' },
    koperneus: { name: 'Koperen hondenneus', look: 'orb', c: '#c4744a', c2: '#ffd8b0', rare: 'zeldzaam', zone: 'koper' },
    drukmeter: { name: 'Drukmeter die op rood staat', look: 'medal', c: '#d8a24a', c2: '#c8281e', rare: 'ongewoon', zone: 'koper' },
    ketelhart: { name: 'Hart van een ketel', look: 'core', c: '#ff8a2e', c2: '#b0683c', rare: 'episch', zone: 'koper', glow: 0.8 },
    zakhorloge: { name: 'Zakhorloge met een deuk', look: 'medal', c: '#e8c86a', c2: '#f4ead0', rare: 'gewoon', zone: 'koper' },
    onrust: { name: 'Onrust uit een klok', look: 'ring', c: '#ffd88a', c2: '#5fa894', rare: 'zeldzaam', zone: 'koper' },
    schroefangel: { name: 'Angel met schroefdraad', look: 'sting', c: '#d8a24a', c2: '#5a5f68', rare: 'gewoon', zone: 'koper' },
    bladkoper: { name: 'Vleugel van bladkoper', look: 'wing', c: '#e8b06a', c2: '#fff0d0', rare: 'zeldzaam', zone: 'koper' },
    lampenglas: { name: 'Lampenglas zonder barst', look: 'jar', c: '#ffe8b8', c2: '#ffd88a', rare: 'gewoon', zone: 'koper' },
    stillevlam: { name: 'Vlam die niet beweegt', look: 'flame', c: '#ffd86a', c2: '#fff4d0', rare: 'episch', zone: 'koper', glow: 1 },
    secondezak: { name: 'Zakje gestolen seconden', look: 'pouch', c: '#4a3a6a', c2: '#8ff0ff', rare: 'gewoon', zone: 'koper' },
    helevrijdag: { name: 'Een hele vrijdagmiddag', look: 'vial', c: '#8ff0ff', c2: '#ffd88a', rare: 'episch', zone: 'koper', glow: 0.6 },
    treinfluit: { name: 'Stoomfluit van 12:05', look: 'horn', c: '#d8a24a', c2: '#8a2e34', rare: 'episch', zone: 'koper', trophy: 'trein1205' },
    grotewijzer: { name: 'De grote wijzer', look: 'arrow', c: '#2e2630', c2: '#d8a24a', rare: 'legendarisch', zone: 'koper', trophy: 'klokkenmaker' },
  },
  drops: {
    opwinder: ['tinnenknoop', 'rugsleutel'], porselein: ['popscherf', 'poppenoog'], stoomhond: ['hondenkool', 'koperneus'], ketelaar: ['drukmeter', 'ketelhart'],
    vonkspin: ['zakhorloge', 'onrust'], koperwesp: ['schroefangel', 'bladkoper'], lantaarnman: ['lampenglas', 'stillevlam'], tijddief: ['secondezak', 'helevrijdag'],
  },
  crafts: {
    stoomwanten: { name: 'Handschoenen op stoom', slot: 'gloves', zone: 'koper', rare: 'episch', color: '#b0683c', trim: '#ffd88a', affixes: { haste: 1.5, dmgPct: 1.5 }, need: { drukmeter: 8, koperneus: 1 } },
    knopenbroek: { name: 'Broek met te veel knopen', slot: 'pants', zone: 'koper', rare: 'episch', color: '#a8323e', trim: '#d8dce4', affixes: { hpPct: 1.6, armorPct: 1.5, thorns: 1.3 }, need: { tinnenknoop: 10, rugsleutel: 1 } },
    koperwapen: { of: 'van gloeiend koper', slot: 'weapon', zone: 'koper', rare: 'legendarisch', color: '#ffb06a', trim: '#5fa894', affixes: { dmgPct: 1.6, fire: 2.2, crit: 1.5, haste: 1.2 }, need: { treinfluit: 1, hondenkool: 8, ketelhart: 1 } },
    setklok: { set: 'klokwerk', zone: 'koper', rare: 'episch', need: { grotewijzer: 1, popscherf: 6, zakhorloge: 5 } },
  },
  sets: {
    klokwerk: { name: 'Klokwerk', of: 'van het Klokwerk', zone: 'koper', color: '#c4744a', trim: '#ffd88a', bonus: { 2: { haste: 8, hpPct: 8 }, 3: { dmgPct: 15 }, 5: { power: 'gears' } }, text: { 2: '+8% aanvalssnelheid en +8% leven', 3: '+15% schade', 5: 'Elke vaardigheid zet een tandwiel om je heen in beweging, tot drie tegelijk. Ze zagen door alles wat dichtbij komt' } },
  },
  uniques: {
    vijfvoortwaalf: { name: 'Vijf voor Twaalf', type: 'weapon', kind: 'hamer', min: 56, power: 'twelfth', color: '#d8a24a', affixes: { dmgPct: 1.4, crit: 1.3 }, from: 'koper', text: 'Elke twaalfde klap is de klokslag: 500% extra schade aan je doel, en alles binnen 6 meter is even versuft.' },
    ketser: { name: 'De Ketser', type: 'weapon', kind: 'kruisboog', min: 54, power: 'ricochet', color: '#5fa894', affixes: { dmgPct: 1.3, crit: 1.4 }, text: 'Je pijlen ketsen door naar twee andere vijanden binnen 9 meter, voor 50% schade.' },
    gestolenseconde: { name: 'De Gestolen Seconde', type: 'ring', min: 53, power: 'stolen', color: '#8ff0ff', affixes: { cdr: 1.4, speed: 1.4 }, text: 'Duik je weg, dan staan alle vijanden binnen 6 meter anderhalve tel stil. Werkt om de 10 tellen.' },
    klokkenmantel: { name: 'Mantel van de Klokkenmaker', type: 'cape', min: 61, power: 'rewind', color: '#2c4a5e', affixes: { hpPct: 1.6, cdr: 1.4 }, from: 'koper', hard: true, text: 'Zakt je leven onder een kwart, dan draai je de tijd terug: je krijgt het leven terug dat je vier tellen eerder had, en om je heen staat alles even stil. Werkt om de 60 tellen.' },
  },

  // ---------- Wie er woont en wat ze willen ----------
  npcs: {
    bout: { name: 'Bout', role: 'Perron Nul', does: 'shop', zone: 'koper', lines: ['Goedemorgen. Of goedemiddag. Het scheelt hier vijf minuten.', 'Ik ben Bout. Ik ben een winkel met benen.', 'Niet goed, geld terug. Dat zeg ik altijd. Doen doe ik het nooit.'], look: { skin: '#b8a890', cloth: '#c4744a', legs: '#5a5f68', boots: '#3a3e48', metal: true, bulky: true, dial: true, key: 1.1, hat: 'bolhoed', eyes: '#8ff0c8' } },
    minuut: { name: 'Mevrouw Minuut', role: 'De Stilstaande Klok', poi: 'De Stilstaande Klok', lines: ['Het is vijf voor twaalf. Het is al tweehonderd jaar vijf voor twaalf.', 'Ik roep elk uur hoe laat het is. Ik heb het nog nooit fout gehad.', 'Stilstaan is niet erg, held. Zolang je maar weet waar je op wacht.'], look: { skin: '#f0dcc0', cloth: '#5a3a6a', robe: true, dial: true, key: 1, hair: '#e8e0d4', cheeks: '#e89a90', hat: 'hoog', hatColor: '#5a3a6a' } },
    roestbaard: { name: 'Roestbaard', role: 'De IJzeren Tuin', poi: 'De IJzeren Tuin', lines: ['Ik geef ze elke dag olie. Dan glimmen ze zo mooi.', 'Rozen van koper verwelken nooit. Ze roesten. Dat is hetzelfde, maar langzamer.', 'Heb je een druppeltje voor mijn knie? Nee? Dan kraken we samen verder.'], look: { skin: '#8aa090', cloth: '#5a7a5a', legs: '#4a5a4a', metal: true, beard: '#b0582c', hat: 'straw', eyes: '#ffd88a', key: 1 } },
  },
  quests: {
    ko1: { main: true, giver: 'mare', after: 'zw7', level: 51, name: 'Waar het tikt', text: 'Hoor je dat? Tik. Tik. Tik. Het komt uit het noordoosten. Dat is Koperstad, de stad waar alles vanzelf ging. Mijn overgrootvader heeft daar ooit een schip besteld. Het zou over tweehonderd jaar klaar zijn, dachten wij. Dat is dus nu.', done: 'Alles staat er nog! De huizen, de lantaarns, zelfs de mensen. Alleen beweegt er niemand. Loop de grote weg af naar het plein, naar Mevrouw Minuut. Ik hoor haar tot hier tikken.', goals: [{ type: 'visit', zone: 'koper' }], reward: { xp: 0.8, gold: 6, potions: 5 } },
    ko2: { main: true, giver: 'minuut', after: 'ko1', level: 52, name: 'De wacht loopt door', text: 'Wie een hart heeft, staat hier stil. Wie een veer heeft, loopt door. Zo is het nu eenmaal. De soldaten op straat hadden één opdracht: bewaak de klok tot het twaalf slaat. En het slaat nooit twaalf. Ze zijn er raar van geworden. Haal er veertien uit de maat.', done: 'Dank je. Ze marcheerden al tweehonderd jaar door mijn geraniums. Van de geraniums weet ik niets meer. Van de laarzen alles.', goals: [{ type: 'kill', mobs: GUARDS, n: 14, label: 'Dood opwindsoldaten en lantaarnmannen' }], reward: { xp: 1.6, gold: 6, item: { type: 'gloves', rarity: 'zeldzaam' } } },
    ko3: { main: true, giver: 'minuut', after: 'ko2', level: 54, name: 'Zwart goud', text: 'Boven op deze klok hoort een vuur te branden. Daar zijn kolen voor nodig, en die hebben de ketelaars allemaal opgegeten. Klop ze er maar uit. En loop meteen even langs de Smeltoven. Ik wil weten of hij nog warm is.', done: 'Nog warm! Na tweehonderd jaar! Kijk, dat noem ik nou een oven. Mijn thee haalt nog geen tien minuten.', goals: [{ type: 'kill', mobs: ['ketelaar'], n: 6, label: 'Dood ketelaars' }, { type: 'find', land: 'koper', poi: 'De Smeltoven', label: 'Ga kijken bij de Smeltoven' }], reward: { xp: 1.6, gold: 6, item: { type: 'helm', rarity: 'episch' } } },
    ko4: { main: true, giver: 'minuut', after: 'ko3', level: 56, name: 'Niet knipperen', text: 'In de Poppenfabriek maakten ze poppen voor de kinderen. De kinderen staan stil, maar de machine niet, dus de poppen maken nu zichzelf. Ze bewegen alleen als je niet kijkt. Kijk dus. En als je moet knipperen, doe het dan snel.', done: 'Er heeft er ook een in mijn slaapkamer gestaan. Elke ochtend iets dichter bij het bed. Ik heb haar een kopje thee gegeven. Toen ging ze weg. Beledigd, denk ik. Het was koud.', goals: [{ type: 'kill', mobs: ['porselein'], n: 6, label: 'Dood porseleinen poppen' }, { type: 'find', land: 'koper', poi: 'De Poppenfabriek', label: 'Doorzoek de Poppenfabriek' }], reward: { xp: 1.6, gold: 7, item: { type: 'ring', rarity: 'episch' } } },
    ko5: { main: true, giver: 'minuut', after: 'ko4', level: 58, name: 'Wat er om twaalf uur zou gebeuren', text: 'Ga eens zitten. De klok is niet kapot. Iemand heeft hem vastgezet, en dat was de Klokkenmaker zelf. Om twaalf uur zou er een schip vertrekken, met zijn dochter erop. Ze wilde de wereld zien. Ga naar de kade in het oosten. Daar staan ze nog allemaal. Jaag onderweg die blaffende ketels weg.', done: 'Heb je haar gezien? Met de gele koffer, boven aan de loopplank? Ze zwaait. Ze zwaait al tweehonderd jaar naar haar vader. En hij is nog nooit komen kijken.', goals: [{ type: 'kill', mobs: ['stoomhond'], n: 7, label: 'Dood stoomhonden' }, { type: 'find', land: 'koper', poi: 'Het Schip dat Wacht', label: 'Zoek het schip dat wacht' }], reward: { xp: 1.6, gold: 8, item: { type: 'amulet', rarity: 'episch' } } },
    ko6: { main: true, giver: 'minuut', after: 'ko5', level: 60, name: 'De Klokkenmaker', text: 'Hij zit onder de stad, in Het Uurwerk. De ingang ligt in het noorden, waar de twaalf hoort te staan. Hij houdt de wijzers vast met zijn eigen handen. Praat met hem. Zeg hem dat dochters terugkomen. Meestal met een tas vol was.', done: 'Ik voelde het in al mijn veren. Tik. En toen, voor het eerst in tweehonderd jaar: tak.', goals: [{ type: 'boss', zone: 'koper' }], reward: { xp: 1.6, gold: 9, item: { type: 'armor', rarity: 'episch' } } },
    ko7: { main: true, giver: 'minuut', after: 'ko6', level: 61, name: 'Het derde vuur', text: 'Kolen uit een ketelaar, een vonk uit de oven, en een beetje tijd. Want een vlam heeft tijd nodig om te branden, en die was hier op. De hendel staat onder de klok. Trek eraan, en doe je oren dicht. Hij heeft tweehonderd jaar aan slagen gespaard.', done: 'Twaalf uur. TWAALF UUR! Hoor je de stoomfluit? Kijk, ze zwaait nog steeds, en nu beweegt haar hand echt! Ga jij ook maar, held. Kapitein Mare zegt dat er in het noordoosten iets schittert. Twee zeeën boven elkaar. Eén ervan is niet echt. Nog vier vuren.', goals: [{ type: 'vuur', zone: 'koper' }], reward: { xp: 1, gold: 20, skill: 2, item: { type: 'weapon', rarity: 'legendarisch' } } },

    kos1: { giver: 'bout', level: 52, name: 'Er zit een schroef los', text: 'Er zit een schroef bij mij los. Nee, echt. Hij is eruit gerold, ergens in de stad. Vast in een kist, want alles belandt uiteindelijk in een kist. Maak jij er een paar open? Ik blijf hier. Als ik ga lopen, verlies ik er nog een.', done: 'Gevonden! O. Nee. Dit is een andere schroef. Ook mooi. Ik draai hem erin en dan zien we wel.', goals: [{ type: 'chest', land: 'koper', n: 5, label: 'Open kisten in Koperstad' }], reward: { xp: 1.2, gold: 7, item: { type: 'boots', rarity: 'zeldzaam' } } },
    kos2: { giver: 'bout', after: 'kos1', level: 54, name: 'Wespen in de pijp', text: 'Er zit een nest koperwespen in mijn uitlaat. Het kietelt. Een robot hoort niet te kietelen, dat staat in de handleiding. Bladzijde vier, onder "alarm". Jaag ze weg, dan krijg je korting. Geen korting. Maar wel iets moois.', done: 'Geen gezoem meer. Alleen nog een tikje. O wacht, dat ben ik zelf.', goals: [{ type: 'kill', mobs: ['koperwesp'], n: 8, label: 'Dood koperwespen' }], reward: { xp: 1.2, gold: 7, item: { type: 'pants', rarity: 'zeldzaam' }, potions: 3 } },
    kos3: { giver: 'bout', after: 'ko1', level: 53, name: 'Goedemorgen!', text: 'Overal in de stad staan wekkers die nog nooit zijn afgegaan. Zielig, hè? Geef ze een tik. Rrrring! Alles wat erbij staat, verstijft van schrik. Behalve jij, want jij wist het. Daar kun je misbruik van maken. Dat heb je niet van mij.', done: 'Acht keer rrrring, ik hoorde het tot hier! Er lekt een beetje olie uit mijn oog. Dat is van blijdschap. Of van de pakking.', goals: [{ type: 'barst', land: 'koper', n: 8, label: 'Laat wekkers afgaan' }], reward: { xp: 1.2, gold: 7, item: { type: 'amulet', rarity: 'zeldzaam' }, potions: 3 } },
    kos4: { giver: 'roestbaard', after: 'ko1', level: 53, name: 'Boven in het rad', text: 'Mijn gieter staat nog in het Reuzenrad. Helemaal boven, op het platform. Stap beneden in een bakje, blijf staan, en stap boven weer uit. Niet halverwege. Dat deed mijn collega ook. Dat is nu een bankje.', done: 'Mijn gieter! Hij is wel leeg. Tja. Tweehonderd jaar, en ik had net bijgevuld.', goals: [{ type: 'find', land: 'koper', poi: 'Het Reuzenrad', high: 15, label: 'Ga helemaal naar boven in het Reuzenrad' }], reward: { xp: 1.2, gold: 7, item: { type: 'cape', rarity: 'zeldzaam' } } },
    kos5: { giver: 'roestbaard', after: 'ko1', level: 59, name: 'De trein van 12:05', text: 'De trein van 12:05 mag pas weg om vijf over twaalf. Dus wachtte ze. En wachtte ze. En toen kreeg ze benen. Vraag me niet hoe. Nu loopt ze zonder rails door mijn rozen. Zet haar eens stil. En pas op als ze fluit, want dan vertrekt ze.', done: 'Stil. Eindelijk. Weet je dat ze in al die jaren nooit te laat was? Vandaag wel. Dat zal ze vervelend vinden.', goals: [{ type: 'giant', id: 'trein1205' }], reward: { xp: 1.4, gold: 10, item: { type: 'ring', rarity: 'episch' } } },
    kos6: { giver: 'minuut', after: 'ko2', level: 55, name: 'Voor er klokken waren', text: 'Voor er klokken waren, hadden we stenen. Je keek naar de schaduw, en dan wist je: het is ongeveer nu. Vier van die stenen staan er nog in de stad. Raak ze eens aan. Ik wil weten hoe laat het toen was.', done: 'Er staat: "Het is later dan je denkt." Nou. Bij ons niet.', goals: [{ type: 'rune', land: 'koper', n: 4 }], reward: { xp: 1.2, gold: 9, skill: 1, item: { type: 'offhand', rarity: 'episch' } } },
  },
  pets: { boutje: { name: 'Boutje', from: 'koper', model: H({ skin: '#b8a890', cloth: '#c4744a', metal: true, bulky: true, dial: true, key: 1.6, eyes: '#8ff0c8', hat: 'bolhoed', scale: 0.4 }) } },
};
