// De indeling van het eiland: wegen, dorp, kampen en bezienswaardigheden. Alleen plekken, geen 3D.
import { ZONES, OUTPOSTS, STORY } from '../data/zones.js';
import { HOME, ISLES } from '../isles/index.js';
import { polar } from '../core/util.js';

const P = (o) => [o.x, o.z];
const at = (deg, r) => P(polar(deg, r));

/** Wegen als lijnen van punten; terrain.js maakt er vloeiende paden van. */
export const ROADS = [
  { pts: [[0, 6], [0, 24], [0, 38], [-4, 58], [6, 84], [3, 112], [0, 138], [-9, 168], [8, 204], [-5, 236], [0, 262]] },
  { pts: [[-2, 48], [-14, 62], at(248, 74)], w: 1.6 },
  { pts: [[-6, 0], [-24, 0], [-38, 0], [-60, 4], [-88, 34], at(210, 138), [-150, 70], [-176, 112], [-206, 112], at(210, 262)] },
  { pts: [[-60, 4], [-84, -26], at(150, 138), [-146, -96], [-184, -88], [-208, -126], at(150, 262)] },
  { pts: [[6, 0], [24, 0], [38, 0], [50, 0], [64, 0], [90, 30], at(330, 138), [150, 66], [172, 108], [208, 112], at(330, 262)] },
  { pts: [[64, 0], [92, -26], at(30, 138), [144, -98], [184, -92], [206, -128], at(30, 262)] },
  { pts: [[0, -6], [0, -24], [0, -38], [6, -62], [-7, -92], [2, -118], at(90, 138), [10, -170], [-9, -206], [6, -236], at(90, 262)] },
  // Zijpaden, pas na de hoofdwegen waar ze op uitkomen
  { pts: [[180, -92], [190, -74], [186, -60], [184, -54]], w: 1.4 }, // naar de iglo
  { pts: [[160, -96], [152, -112], [160, -124], [160, -133]], w: 1.4 }, // naar de ijskristallen
];

export const RIVER = [[176, -196], [150, -160], [112, -118], [84, -84], [62, -48], [51, -18], [50, 14], [56, 46], [44, 82], [36, 112], [44, 142], [30, 176], [40, 214], [24, 268], [30, 340]];
export const BRIDGE = { x: 50.5, z: 0, half: 8.5, y: 1 };

/** Meren en poelen: midden, straal en diepte. */
export const LAKES = [
  { x: -56, z: -44, r: 17, d: 3 }, { x: 74, z: 62, r: 9, d: 2 },
  { x: 214, z: 62, r: 11, d: 2.4 }, // oase
  { x: 180, z: -202, r: 15, d: 1.2, ice: true }, { x: 236, z: -72, r: 12, d: 1.2, ice: true },
  { x: -34, z: -196, r: 9, d: 1.4, lava: true }, { x: 42, z: -222, r: 11, d: 1.4, lava: true }, { x: 66, z: -164, r: 7, d: 1.4, lava: true }, { x: -62, z: -238, r: 8, d: 1.4, lava: true },
  { x: -196, z: 44, r: 11, d: 2.2 },
];
export const VOLCANO = { ...polar(76, 292), r: 62, h: 46 };

/**
 * Bezienswaardigheden. r = vlak gemaakte straal. chest/rune = staat er een kist of runensteen,
 * mobs = bewakers uit het gebied.
 */
export const poi = (type, deg, r, o = {}) => ({ type, ...polar(deg, r), r: 6, ...o });
export const POIS = [
  // Groene Weide
  poi('farm', 232, 62, { r: 13, name: 'De Gouden Akker' }), poi('windmill', 220, 78, { r: 6, name: 'Molen van Bas' }),
  poi('camp', 300, 82, { r: 8, chest: 1, mobs: 4, name: 'Goblinkamp' }), poi('camp', 128, 88, { r: 8, chest: 1, mobs: 4, name: 'Goblinkamp' }), poi('camp', 48, 84, { r: 8, chest: 1, mobs: 4, name: 'Goblinkamp' }),
  poi('ruin', 185, 88, { r: 7, chest: 1, rune: 1, mobs: 2, name: 'Oude Wachttoren' }), poi('shrine', 345, 92, { r: 6, name: 'Steencirkel' }), poi('graveyard', 112, 62, { r: 8, chest: 1, name: 'Kerkhof' }), poi('dock', 141, 58, { r: 4, name: 'Vissersteiger' }),
  // Duisterwoud
  poi('gianttree', 222, 196, { r: 9, chest: 1, rune: 1, name: 'De Oude Eik' }), poi('camp', 196, 186, { r: 8, chest: 1, mobs: 4, name: 'Berenkuil' }), poi('ruin', 226, 246, { r: 7, chest: 1, mobs: 3, name: 'Overwoekerde Ruïne' }),
  poi('shrine', 191, 236, { r: 6, rune: 1, name: 'Heksenkring' }), poi('hut', 236, 158, { r: 6, chest: 1, name: 'Verlaten Hut' }), poi('graveyard', 203, 300, { r: 8, chest: 1, mobs: 3, name: 'Vergeten Graven' }),
  // Rottemoeras
  poi('witchhut', 254, 196, { r: 7, chest: 1, rune: 1, mobs: 3, name: 'Heksenhut' }), poi('shipwreck', 262, 312, { r: 8, chest: 2, mobs: 3, name: 'Wrak van de Zeemeeuw' }), poi('ruin', 288, 206, { r: 7, chest: 1, rune: 1, mobs: 3, name: 'Gezonken Poort' }),
  poi('shrine', 283, 262, { r: 6, name: 'Drijvend Altaar' }), poi('camp', 256, 148, { r: 7, chest: 1, mobs: 4, name: 'Rottend Kamp' }),
  // Zinderzand
  poi('pyramid', 318, 212, { r: 19, chest: 1, rune: 1, mobs: 3, name: 'Piramide van Nefkar' }), poi('oasis', 343.8, 223, { r: 15, chest: 1, name: 'Oase', flat: false }), poi('skeleton', 306, 172, { r: 10, chest: 1, mobs: 3, name: 'Botten van de Reus' }),
  poi('ruin', 341, 296, { r: 7, chest: 1, rune: 1, mobs: 3, name: 'Begraven Tempel' }), poi('camp', 322, 300, { r: 8, chest: 1, mobs: 4, name: 'Bandietenkamp' }), poi('shrine', 312, 262, { r: 6, name: 'Zonnesteen' }),
  // Vorsttoppen
  poi('igloo', 14, 190, { r: 7, chest: 1, name: 'Iglo' }), poi('icecrystals', 42, 214, { r: 8, chest: 1, rune: 1, mobs: 3, name: 'IJskristallen' }), poi('camp', 18, 262, { r: 8, chest: 1, mobs: 4, name: 'Vorstkamp' }),
  poi('lighthouse', 4, 316, { r: 8, chest: 1, rune: 1, name: 'Vuurtoren' }), poi('ruin', 50, 280, { r: 7, chest: 1, mobs: 3, name: 'Bevroren Kapel' }), poi('shrine', 34, 176, { r: 6, name: 'Noorderlichtsteen' }),
  // Asvlakte
  poi('ruin', 108, 204, { r: 7, chest: 1, rune: 1, mobs: 3, name: 'Verbrande Burcht' }), poi('camp', 76, 196, { r: 8, chest: 1, mobs: 4, name: 'Duivelskamp' }), poi('skeleton', 104, 292, { r: 10, chest: 1, rune: 1, mobs: 3, name: 'Drakenbotten' }),
  poi('shrine', 116, 246, { r: 6, name: 'Vuuraltaar' }), poi('graveyard', 66, 232, { r: 8, chest: 1, mobs: 3, name: 'Asgraven' }),
  // Schaduwvelden
  poi('voidcrystals', 162, 204, { r: 8, chest: 1, rune: 1, mobs: 3, name: 'Leegtekristallen' }), poi('graveyard', 138, 210, { r: 8, chest: 1, mobs: 4, name: 'Slagveld' }), poi('ruin', 164, 284, { r: 7, chest: 1, mobs: 4, name: 'Gevallen Troonzaal' }),
  poi('camp', 134, 268, { r: 8, chest: 1, mobs: 4, name: 'Schaduwkamp' }), poi('shrine', 149, 306, { r: 6, name: 'Laatste Licht' }), poi('gianttree', 172, 246, { r: 8, chest: 1, name: 'De Dode Eik', dead: true }),
];

/** Warme lucht waar je met zweefvleugels in opstijgt: [id, naam van de route, x, z, hoogte]. */
export const WINDS = [
  ['molen', 'de Molenroute', -74, 64, 36], ['klaver', 'het Klaverrondje', 84, 38, 36], ['bos', 'de Boomtoppen', -204, 104, 38], ['moeras', 'de Mistbaan', 22, 238, 36],
  ['woestijn', 'de Zandbaan', 214, 108, 38], ['sneeuw', 'de IJspieken', 214, -104, 34], ['vulkaan', 'de Vulkaanring', 22, -268, 44], ['schaduw', 'de Schaduwvlucht', -214, -100, 38],
];

/** Vaste plekken in het dorp. rot = kijkrichting in radialen. */
export const VILLAGE = {
  radius: 36,
  npcs: { alva: [0, -13, 0], bram: [15.4, -8.5, -1.2], mira: [-14.6, -7.6, 1.2], olle: [-13.6, 9.8, 1.9], joris: [16.6, 11.4, -1.9], zeno: [-9.6, -20.5, 0.5], lyra: [11, -21, -0.5], dirk: [25.6, -20.6, -1.3], jet: [21.2, -20.8, 1.2], linde: [23.9, -17.4, 3.1], snik: [21.8, -23.6, 0.6] },
  mercs: [23.4, -20.4],
  // Nieuwe bewoners staan bij hun gebouw, zodra dat er is
  town: { nel: [8.4, -8.4, 0], anselm: [-24.1, -19.7, 1.57], roza: [7.6, -30.9, 0] },
  board: [5.6, -11, -0.3], cook: [-11.4, 5.2], own: [13.5, 23.5, 2], stash: [-9.4, 14.2, 2.4], stone: [-6.5, 3.5], fountain: [0, 0], spawn: [0, 9],
  houses: [ // x, z, breedte, diepte, soort, kwartslag
    [0, -19, 9, 7, 'hall', 0], [21, -11, 8, 7, 'smith', 3], [-20, -9, 7, 8, 'shop', 1], [-19, 13, 9, 9, 'inn', 1], [23, 13, 9, 7, 'stable', 3], [-13, -26, 6, 6, 'tower', 0], [15, -26, 6, 6, 'witch', 0],
    // Op de lege plekken staat jouw huis (own); de volgorde bepaalt hoe de andere huizen eruitzien.
    null, [-8, 27, 6, 6, 'home', 2], [28, 1.5 - 10, 5, 6, 'home', 3], [-28, 2, 6, 6, 'home', 1], null, [-21, 22.8, 5.4, 5.4, 'home', 2],
  ],
};
/** Punten waar bewoners langs wandelen, en de voordeuren waar ze 's avonds naar binnen gaan. */
export const SPOTS = [
  [0, 6], [4.6, 5], [-4.8, 4.6], [6.6, 0], [-6.8, 0], [4.6, -4.6], [-4.8, -4.6], [0, -6.4], [0, -10.6], [3.4, -12.6], [-4, -13],
  [11.4, 0], [17, 0], [23.6, 0], [30, 0], [-11.6, 0], [-17.4, 0], [-23, -1.8], [-26.2, -3.2], [0, 12], [0, 17.6], [0, 23.4], [0, 29.6],
  [6.6, -15], [6.8, -21.6], [3.6, -28.8], [-6.8, -15], [-7, -22.4], [-3.4, -28.8], [-15.4, -19.6], [-12.4, -15.4], [12.6, -13], [12.4, -16], [15.2, -21.2],
  [12, -5.4], [8.4, -4.8], [-8.2, -4.6], [-12, -4.6], [3.8, 12.6], [3.6, 8.8], [14.6, 6.6], [14.8, 14.2], [13.4, 17.8], [-11.4, 8], [-7.4, 11.6], [-6.8, 17.6], [-10.4, 19.4], [4, 26.8], [-3.6, 26.6], [25.2, 5.4], [31.4, 7],
];
export const DOORS = [[-8, 23.2], [26.2, -4.6], [-24.2, 2], [-21, 19.2], [-13.7, 13], [0, -14.8], [3.6, 31], [-29.5, -5.8]];
export const ABYSS = { x: 27, z: -52 };
/** De steiger van kapitein Mare, aan de brede rivier buiten de oostpoort. q = kwartslag, trail = het pad ernaartoe. */
const HARBOUR = { x: 47, z: 38, q: 1, trail: [[43, 1], [40, 12], [40.5, 26], [43, 34], [46, 38]] };
/** Reuzen zwerven rond deze plekken. */
export const GIANT_SPOTS = { knor: polar(330, 70), barg: polar(197, 208), krokomuil: polar(276, 212), sarluk: polar(334, 214), yetikoning: polar(22, 226), magmareus: polar(98, 238), alziend: polar(156, 232) };

/** Alles wat vlak gemaakt wordt: [x, z, straal, overgang]. */
const FLAT = [
  [0, 0, 41, 14, 0], [ABYSS.x, ABYSS.z, 9, 8],
  ...STORY.map((z) => [ZONES[z].dungeon.x, ZONES[z].dungeon.z, 9, 12]),
  ...STORY.filter((z) => OUTPOSTS[z]).map((z) => [OUTPOSTS[z].x, OUTPOSTS[z].z, 14, 12]),
  ...POIS.filter((p) => p.flat !== false).map((p) => [p.x, p.z, p.r, 9]),
];

/** Het eiland waar alles begint, in één pakketje voor terrain.js en overworld.js. */
export const MAINLAND = {
  id: HOME, name: 'Duisterdal', size: 720, shore: 336, start: VILLAGE.spawn, town: 43, zones: STORY,
  roads: ROADS, river: RIVER, lakes: LAKES, flat: FLAT, pois: POIS, winds: WINDS, giants: GIANT_SPOTS, chests: 14, harbour: HARBOUR,
};

/** Op zwevende eilanden loopt er een pad van elke bezienswaardigheid naar elke brug. */
const trails = (land, pois) => (land.bridges || []).flatMap(([a, b, kind]) => (kind === 'veer' ? [] : [[a, b], [b, a]])).filter(([q]) => land.islets[q]).map(([q, o]) => {
  const [x, z, R] = land.islets[q], [tx, tz] = land.islets[o] || o, L = Math.hypot(tx - x, tz - z), dx = (tx - x) / L, dz = (tz - z) / L, near = pois.find((p) => Math.hypot(p.x - x, p.z - z) < 7), from = near ? near.r * 0.92 : 3;
  return { pts: [[x + dx * from, z + dz * from], [x + dx * R * 1.16, z + dz * R * 1.16]], w: 1.7 };
});

/** Maakt van de tekening van een eiland over zee net zo'n pakketje. Afstanden zijn in meters vanaf het midden. */
function overseas(isle) {
  const { land, zone, id } = isle, d = zone.dungeon, o = OUTPOSTS[id], [hx, hz] = land.harbour, far = Math.hypot(d.x - land.start[0], d.z - land.start[1]);
  const pois = land.pois.map(([type, x, z, more]) => ({ type, x, z, r: 6, ...more }));
  return {
    town: 0, chests: 8, river: null, path: undefined, ...land, id, name: isle.name, zones: [id], far, pois, giants: Object.fromEntries(Object.entries(land.giants).map(([k, [x, z]]) => [k, { x, z }])),
    harbour: { x: hx, z: hz, q: 0 }, roads: [...land.roads, ...(land.float ? trails(land, pois) : [])],
    lakes: [...(land.float ? [] : [{ x: hx, z: hz + 24, r: 19, d: 3 }]), ...(land.lakes || [])],
    fairway: land.float ? null : [hx, hz + 22, hz + 80], // van de haven naar open zee
    flat: [[hx, hz, 11, 9, land.float ? undefined : 1], [o.x, o.z, 14, 12], [d.x, d.z, 9, 12], ...(land.flat || []), ...pois.filter((p) => p.flat !== false).map((p) => [p.x, p.z, p.r, 9])],
  };
}
/** Alle eilanden, op naam. */
export const LANDS = { [HOME]: MAINLAND, ...Object.fromEntries(ISLES.map((i) => [i.id, overseas(i)])) };
