// Buit: wat vijanden, reuzen, bazen en schatkisten laten vallen naast gear en goud.
// Je kunt haar bij elke winkel verkopen, of er bij de smid gear van laten maken.
// look = vorm uit gfx/spoils.js, c en c2 = kleuren, rare = zeldzaamheid, glow = hoe sterk ze licht geeft.
import { ZONES } from './zones.js';
import { all } from '../isles/index.js';

const G = 'gewoon', O = 'ongewoon', Z = 'zeldzaam', E = 'episch', L = 'legendarisch', M = 'mythisch';

export const SPOILS = {
  // Groene Weide
  slijmklodder: { name: 'Slijmklodder', look: 'blob', c: '#58c94c', c2: '#a8f08a', rare: G, zone: 'weide' },
  slijmkern: { name: 'Slijmkern', look: 'core', c: '#b8ff7a', c2: '#3f9a3a', rare: Z, zone: 'weide' },
  wolvenvacht: { name: 'Wolvenvacht', look: 'pelt', c: '#8b8f99', c2: '#c8ccd4', rare: G, zone: 'weide' },
  wolventand: { name: 'Wolventand', look: 'fang', c: '#f0e8d4', c2: '#a85a5a', rare: Z, zone: 'weide' },
  goblinoorbel: { name: 'Goblinoorbel', look: 'earring', c: '#e8bd4a', c2: '#6fae3d', rare: G, zone: 'weide' },
  geluksbeentje: { name: 'Geluksbeentje', look: 'wishbone', c: '#f4ecd8', c2: '#c23a2e', rare: Z, zone: 'weide' },
  krommepijlen: { name: 'Kromme pijlen', look: 'arrows', c: '#c9a86a', c2: '#d8d0c0', rare: G, zone: 'weide' },
  gouden_pijl: { name: 'Vergulde pijl', look: 'arrow', c: '#e8bd4a', c2: '#c23a2e', rare: Z, zone: 'weide' },
  buskruit: { name: 'Buskruit', look: 'dust', c: '#3a3640', c2: '#a8784a', rare: G, zone: 'weide' },
  blindganger: { name: 'Blindganger', look: 'bomb', c: '#3a3a48', c2: '#ffb02e', rare: Z, zone: 'weide' },
  zwijnsleer: { name: 'Zwijnsleer', look: 'pelt', c: '#7a5238', c2: '#a8785a', rare: G, zone: 'weide' },
  slagtand: { name: 'Slagtand', look: 'tusk', c: '#f0e4c4', c2: '#6b4a34', rare: Z, zone: 'weide' },
  wespenangel: { name: 'Wespenangel', look: 'sting', c: '#2a1d12', c2: '#f0b429', rare: G, zone: 'weide' },
  koninginnegelei: { name: 'Koninginnegelei', look: 'jar', c: '#ffb52e', c2: '#8a5a34', rare: Z, zone: 'weide' },
  // Duisterwoud
  spinrag: { name: 'Spinrag', look: 'web', c: '#e8e4f0', c2: '#b8b0c8', rare: G, zone: 'bos' },
  gifklier: { name: 'Gifklier', look: 'gland', c: '#a03a8a', c2: '#9be05a', rare: Z, zone: 'bos' },
  oudbot: { name: 'Oud bot', look: 'bone', c: '#ded9c4', c2: '#b8b098', rare: G, zone: 'bos' },
  zilverpunt: { name: 'Zilveren pijlpunt', look: 'arrowhead', c: '#d8e4f0', c2: '#8a6a48', rare: Z, zone: 'bos' },
  schedel: { name: 'Gebarsten schedel', look: 'skull', c: '#ded9c4', c2: '#3a3228', rare: G, zone: 'bos' },
  riddergesp: { name: 'Riddergesp', look: 'buckle', c: '#aab4c0', c2: '#c23a2e', rare: Z, zone: 'bos' },
  levendhout: { name: 'Levend hout', look: 'wood', c: '#7a5432', c2: '#5fae4a', rare: O, zone: 'bos' },
  barnsteen: { name: 'Barnsteen', look: 'gem', c: '#ffa02e', c2: '#ffe08a', rare: Z, zone: 'bos' },
  berenvacht: { name: 'Berenvacht', look: 'pelt', c: '#6b4527', c2: '#a87a4a', rare: O, zone: 'bos' },
  berenklauw: { name: 'Berenklauw', look: 'claw', c: '#3a2c22', c2: '#6b4527', rare: Z, zone: 'bos' },
  lichtstof: { name: 'Lichtstof', look: 'dust', c: '#7affd8', c2: '#4a6a7a', rare: G, zone: 'bos', glow: 1.2 },
  dwaalvlam: { name: 'Gevangen dwaallicht', look: 'lantern', c: '#7affd8', c2: '#6b5a3a', rare: Z, zone: 'bos' },
  kruidenbuidel: { name: 'Kruidenbuidel', look: 'pouch', c: '#6a7a3a', c2: '#c9e08a', rare: G, zone: 'bos' },
  runensteen: { name: 'Gesneden rune', look: 'tablet', c: '#7a8a6a', c2: '#9be05a', rare: Z, zone: 'bos' },
  // Rottemoeras
  kikkerhuid: { name: 'Kikkerhuid', look: 'pelt', c: '#4aa35a', c2: '#e8d23e', rare: G, zone: 'moeras' },
  gifblaas: { name: 'Gifblaas', look: 'gland', c: '#b8d83e', c2: '#6a3f9a', rare: Z, zone: 'moeras' },
  veenlap: { name: 'Lap uit het veen', look: 'cloth', c: '#5a5a42', c2: '#7a7a5a', rare: O, zone: 'moeras' },
  goudenkies: { name: 'Gouden kies', look: 'molar', c: '#ffcf3e', c2: '#e8a02e', rare: Z, zone: 'moeras' },
  heksenbrouwsel: { name: 'Heksenbrouwsel', look: 'vial', c: '#b05ce0', c2: '#6a4a2a', rare: G, zone: 'moeras' },
  kristallenbol: { name: 'Kristallen bol', look: 'orb', c: '#c9a0ff', c2: '#7a5a2a', rare: E, zone: 'moeras' },
  krokoleer: { name: 'Krokodillenleer', look: 'scales', c: '#4f6b3a', c2: '#8fa05f', rare: O, zone: 'moeras' },
  krokotraan: { name: 'Krokodillentraan', look: 'tear', c: '#7ae0c8', c2: '#d8fff4', rare: Z, zone: 'moeras' },
  muggenvleugel: { name: 'Muggenvleugel', look: 'wing', c: '#d8d0e0', c2: '#8a4a4a', rare: G, zone: 'moeras' },
  bloedrobijn: { name: 'Bloedrobijn', look: 'gem', c: '#e8203a', c2: '#ff8a9a', rare: Z, zone: 'moeras' },
  // Zinderzand
  schaar: { name: 'Schorpioenschaar', look: 'pincer', c: '#b0702c', c2: '#5e2f12', rare: G, zone: 'woestijn' },
  gifstekel: { name: 'Gifstekel', look: 'sting', c: '#7a2f8a', c2: '#b0702c', rare: Z, zone: 'woestijn' },
  zwachtel: { name: 'Oude zwachtel', look: 'wrap', c: '#d8c89a', c2: '#b8a87a', rare: O, zone: 'woestijn' },
  scarabee: { name: 'Gouden scarabee', look: 'scarab', c: '#e8bd4a', c2: '#2f8fd0', rare: E, zone: 'woestijn' },
  toverzand: { name: 'Toverzand', look: 'dust', c: '#ffd23e', c2: '#b86a2e', rare: G, zone: 'woestijn', glow: 0.8 },
  kleitablet: { name: 'Kleitablet', look: 'tablet', c: '#c98f5a', c2: '#6a3a1a', rare: Z, zone: 'woestijn' },
  slangenhuid: { name: 'Slangenhuid', look: 'scales', c: '#c9a23e', c2: '#5e3a1c', rare: G, zone: 'woestijn' },
  cobratand: { name: 'Cobratand', look: 'fang', c: '#f4f0dc', c2: '#9be05a', rare: Z, zone: 'woestijn' },
  wormtand: { name: 'Wormtand', look: 'tusk', c: '#e8d0b0', c2: '#7a3a2a', rare: O, zone: 'woestijn' },
  zandparel: { name: 'Zandparel', look: 'pearl', c: '#ffe8c8', c2: '#c98f5a', rare: E, zone: 'woestijn' },
  beurs: { name: 'Gestolen beurs', look: 'pouch', c: '#7a2e2a', c2: '#ffcf3e', rare: G, zone: 'woestijn' },
  zilvermasker: { name: 'Zilveren masker', look: 'mask', c: '#d0dae6', c2: '#2a2a3a', rare: Z, zone: 'woestijn' },
  // Vorsttoppen
  wittevacht: { name: 'Witte vacht', look: 'pelt', c: '#dfeaf4', c2: '#a8c4dc', rare: G, zone: 'sneeuw' },
  ijstand: { name: 'IJstand', look: 'fang', c: '#a8e8ff', c2: '#5f8fb8', rare: Z, zone: 'sneeuw' },
  yetihaar: { name: 'Yetihaar', look: 'tuft', c: '#eef6fb', c2: '#4a7aa8', rare: O, zone: 'sneeuw' },
  yetihoorn: { name: 'Yetihoorn', look: 'horn', c: '#8a94a8', c2: '#dfe8f2', rare: E, zone: 'sneeuw' },
  vorststof: { name: 'Vorststof', look: 'dust', c: '#a8e8ff', c2: '#3f6fa8', rare: G, zone: 'sneeuw', glow: 0.9 },
  koudevlam: { name: 'Bevroren vlam', look: 'flame', c: '#7ad8ff', c2: '#e8faff', rare: Z, zone: 'sneeuw' },
  rijpijzer: { name: 'Rijpijzer', look: 'ingot', c: '#a8c8e0', c2: '#e8f6ff', rare: O, zone: 'sneeuw' },
  runenpenning: { name: 'Runenpenning', look: 'medal', c: '#c8d8e8', c2: '#3f8fd0', rare: Z, zone: 'sneeuw' },
  harpijveer: { name: 'Harpijveer', look: 'feather', c: '#6f8fb8', c2: '#d8e4f0', rare: G, zone: 'sneeuw' },
  stormveer: { name: 'Stormveer', look: 'feather', c: '#ffe95a', c2: '#ffffff', rare: Z, zone: 'sneeuw', glow: 0.7 },
  ijsscherf: { name: 'IJsscherf', look: 'shard', c: '#8fdcff', c2: '#dff8ff', rare: O, zone: 'sneeuw' },
  golemhart: { name: 'Hart van een ijsgolem', look: 'heart', c: '#5fc8ff', c2: '#dff8ff', rare: E, zone: 'sneeuw' },
  // Asvlakte
  duivelshoorn: { name: 'Duivelshoorn', look: 'horn', c: '#3a1a1c', c2: '#d13b22', rare: G, zone: 'vulkaan' },
  zielencontract: { name: 'Zielencontract', look: 'scroll', c: '#f0dcb0', c2: '#d13b22', rare: Z, zone: 'vulkaan' },
  gloeisteen: { name: 'Gloeiende steen', look: 'rock', c: '#4a3a3c', c2: '#ff6a1f', rare: O, zone: 'vulkaan' },
  magmahart: { name: 'Magmahart', look: 'heart', c: '#ff5a1f', c2: '#ffcf5a', rare: E, zone: 'vulkaan' },
  vuurpoeder: { name: 'Vuurpoeder', look: 'dust', c: '#ff5a2e', c2: '#5a2a24', rare: G, zone: 'vulkaan', glow: 1 },
  vonk: { name: 'Eeuwige vonk', look: 'flame', c: '#ff8a2e', c2: '#fff0a0', rare: Z, zone: 'vulkaan' },
  schroeivacht: { name: 'Geschroeide vacht', look: 'pelt', c: '#3a2628', c2: '#ff5a1f', rare: G, zone: 'vulkaan' },
  hellehondtand: { name: 'Hellehondtand', look: 'fang', c: '#4a3a3a', c2: '#ff6a1f', rare: Z, zone: 'vulkaan' },
  magmaklodder: { name: 'Magmaklodder', look: 'blob', c: '#ff6a1f', c2: '#ffcf5a', rare: G, zone: 'vulkaan', glow: 0.7 },
  vuuropaal: { name: 'Vuuropaal', look: 'gem', c: '#ff7a3e', c2: '#7affe0', rare: Z, zone: 'vulkaan' },
  warmeas: { name: 'Warme as', look: 'jar', c: '#8a7a7c', c2: '#3a2a2c', rare: G, zone: 'vulkaan' },
  flesgeest: { name: 'Geest in een fles', look: 'vial', c: '#ff9a3e', c2: '#3a2a2c', rare: Z, zone: 'vulkaan' },
  // Schaduwvelden
  zwartstaal: { name: 'Zwart staal', look: 'ingot', c: '#3a3450', c2: '#c56bff', rare: O, zone: 'schaduw' },
  zegelring: { name: 'Zegelring', look: 'ring', c: '#8a7ab0', c2: '#d65cff', rare: Z, zone: 'schaduw' },
  leegteglas: { name: 'Leegteglas', look: 'shard', c: '#8a4ad0', c2: '#e0b0ff', rare: G, zone: 'schaduw' },
  starendoog: { name: 'Starend oog', look: 'eye', c: '#d65cff', c2: '#5e2f7a', rare: E, zone: 'schaduw' },
  schaduwdoek: { name: 'Schaduwdoek', look: 'cloth', c: '#2a2140', c2: '#5a4a86', rare: G, zone: 'schaduw' },
  moordlijst: { name: 'Lijst met namen', look: 'scroll', c: '#d8d0e8', c2: '#ff4a6a', rare: Z, zone: 'schaduw' },
  grafkaars: { name: 'Grafkaars', look: 'candle', c: '#e8e4d0', c2: '#7aff9a', rare: G, zone: 'schaduw' },
  dodenboek: { name: 'Dodenboek', look: 'book', c: '#2f4a3a', c2: '#7aff9a', rare: E, zone: 'schaduw' },
  zwartemanen: { name: 'Zwarte manen', look: 'tuft', c: '#2a2140', c2: '#8a3fd0', rare: O, zone: 'schaduw' },
  nachthoef: { name: 'Nachthoef', look: 'hoof', c: '#3a3048', c2: '#d65cff', rare: Z, zone: 'schaduw' },
  sluier: { name: 'Schimmensluier', look: 'veil', c: '#8a6ac8', c2: '#d8c0ff', rare: G, zone: 'schaduw' },
  gefluister: { name: 'Flesje gefluister', look: 'vial', c: '#8f7aff', c2: '#2a2140', rare: Z, zone: 'schaduw' },
  // Van de zeven reuzen
  knortand: { name: 'Slagtand van Oude Knor', look: 'tusk', c: '#fff0c8', c2: '#e8bd4a', rare: E, zone: 'weide', trophy: 'knor' },
  bargklauw: { name: 'Klauw van Barg', look: 'claw', c: '#5a3a1c', c2: '#e8bd4a', rare: E, zone: 'bos', trophy: 'barg' },
  krokokies: { name: 'Kies van Krokomuil', look: 'molar', c: '#e8f0c8', c2: '#7a9a4a', rare: E, zone: 'moeras', trophy: 'krokomuil' },
  sarlukring: { name: 'Pantserring van Sarluk', look: 'plate', c: '#c98f5a', c2: '#ffcf8a', rare: E, zone: 'woestijn', trophy: 'sarluk' },
  hrungarvlecht: { name: 'Vlecht van Hrungar', look: 'braid', c: '#f4fbff', c2: '#e8bd4a', rare: E, zone: 'sneeuw', trophy: 'yetikoning' },
  tharnkern: { name: 'Smeulende kern van Tharn', look: 'core', c: '#ff5a1f', c2: '#3a2a2c', rare: E, zone: 'vulkaan', trophy: 'magmareus' },
  alzienpupil: { name: 'Pupil van het Alziend Oog', look: 'eye', c: '#ff4ad0', c2: '#1a1026', rare: E, zone: 'schaduw', trophy: 'alziend' },
  // Van de zeven eindbazen
  gromtand: { name: 'Gouden tand van Grom', look: 'molar', c: '#ffcf3e', c2: '#ff9a2e', rare: L, zone: 'weide', trophy: 'goblinkoning' },
  araxtol: { name: 'Spintol van Arax', look: 'spindle', c: '#d65cff', c2: '#4a3a5a', rare: L, zone: 'bos', trophy: 'spinnenkoningin' },
  sliborawrat: { name: 'Wrat van Slibora', look: 'gland', c: '#7ae04a', c2: '#ffe95a', rare: L, zone: 'moeras', trophy: 'moerasmoeder' },
  nefkarmasker: { name: 'Dodenmasker van Nefkar', look: 'mask', c: '#ffcf3e', c2: '#1f6fb0', rare: L, zone: 'woestijn', trophy: 'farao' },
  sylvatraan: { name: 'Bevroren traan van Sylva', look: 'tear', c: '#8fe8ff', c2: '#ffffff', rare: L, zone: 'sneeuw', trophy: 'ijskoningin' },
  ignarokhart: { name: 'Hart van Ignarok', look: 'heart', c: '#ff3a1f', c2: '#ffe08a', rare: L, zone: 'vulkaan', trophy: 'vuurdraak' },
  kroonscherf: { name: 'Scherf van Morvaths kroon', look: 'crownshard', c: '#c56bff', c2: '#3a2560', rare: M, zone: 'schaduw', trophy: 'schaduwkoning' },
  // Schatten uit kisten en van schatgoblins. value = vaste waarde.
  oudemunt: { name: 'Oude munt', look: 'coin', c: '#b88a4a', c2: '#e8c88a', rare: G, value: 12 },
  zilverlepel: { name: 'Zilveren lepel', look: 'spoon', c: '#d0dae6', c2: '#a8b4c4', rare: G, value: 26 },
  beeldje: { name: 'Bronzen beeldje', look: 'idol', c: '#b8743a', c2: '#e8b06a', rare: O, value: 55 },
  kandelaar: { name: 'Zilveren kandelaar', look: 'candelabra', c: '#d0dae6', c2: '#ffcf5a', rare: O, value: 105 },
  parelketting: { name: 'Parelketting', look: 'necklace', c: '#fff4e8', c2: '#e8bd4a', rare: Z, value: 190 },
  beker: { name: 'Gouden beker', look: 'goblet', c: '#ffcf3e', c2: '#e8203a', rare: Z, value: 330 },
  saffier: { name: 'Saffier zo groot als een ei', look: 'gem', c: '#2f6fff', c2: '#a8d0ff', rare: E, value: 620 },
  scepter: { name: 'Robijnen scepter', look: 'scepter', c: '#e8bd4a', c2: '#ff2e4a', rare: E, value: 1150 },
  koningskroon: { name: 'Verloren koningskroon', look: 'crown', c: '#ffcf3e', c2: '#3a8aff', rare: L, value: 2500 },
  ster: { name: 'Ster van Duisterdal', look: 'star', c: '#fff6c8', c2: '#ffcf3e', rare: M, value: 7500 },
  ...all('spoils'),
};
export const TREASURES = Object.keys(SPOILS).filter((id) => SPOILS[id].value);

/** Wat elke soort vijand laat vallen: [gewoon stuk, zeldzaam stuk]. */
export const DROPS = {
  slijm: ['slijmklodder', 'slijmkern'], wolf: ['wolvenvacht', 'wolventand'], goblin: ['goblinoorbel', 'geluksbeentje'], goblinschutter: ['krommepijlen', 'gouden_pijl'], bomgoblin: ['buskruit', 'blindganger'], everzwijn: ['zwijnsleer', 'slagtand'], wesp: ['wespenangel', 'koninginnegelei'],
  spin: ['spinrag', 'gifklier'], skelet: ['oudbot', 'zilverpunt'], skeletkrijger: ['schedel', 'riddergesp'], ent: ['levendhout', 'barnsteen'], beer: ['berenvacht', 'berenklauw'], dwaallicht: ['lichtstof', 'dwaalvlam'], druide: ['kruidenbuidel', 'runensteen'],
  kikker: ['kikkerhuid', 'gifblaas'], zompie: ['veenlap', 'goudenkies'], heks: ['heksenbrouwsel', 'kristallenbol'], krokodil: ['krokoleer', 'krokotraan'], mug: ['muggenvleugel', 'bloedrobijn'],
  schorpioen: ['schaar', 'gifstekel'], mummie: ['zwachtel', 'scarabee'], zandmagier: ['toverzand', 'kleitablet'], cobra: ['slangenhuid', 'cobratand'], zandworm: ['wormtand', 'zandparel'], bandiet: ['beurs', 'zilvermasker'],
  ijswolf: ['wittevacht', 'ijstand'], yeti: ['yetihaar', 'yetihoorn'], ijsmagier: ['vorststof', 'koudevlam'], vorstkrijger: ['rijpijzer', 'runenpenning'], harpij: ['harpijveer', 'stormveer'], ijsgolem: ['ijsscherf', 'golemhart'],
  duivel: ['duivelshoorn', 'zielencontract'], golem: ['gloeisteen', 'magmahart'], vuurmagier: ['vuurpoeder', 'vonk'], hellehond: ['schroeivacht', 'hellehondtand'], magmaslijm: ['magmaklodder', 'vuuropaal'], magmaslijmpje: ['magmaklodder', 'vuuropaal'], vuurgeest: ['warmeas', 'flesgeest'],
  ridder: ['zwartstaal', 'zegelring'], oog: ['leegteglas', 'starendoog'], sluiper: ['schaduwdoek', 'moordlijst'], necromant: ['grafkaars', 'dodenboek'], nachtmerrie: ['zwartemanen', 'nachthoef'], schim: ['sluier', 'gefluister'],
  ...all('drops'),
};
/** De trofee van een reus of eindbaas. */
export const TROPHY = Object.fromEntries(Object.entries(SPOILS).filter(([, s]) => s.trophy).map(([id, s]) => [s.trophy, id]));

const WORTH = { [G]: 0.8, [O]: 1.3, [Z]: 5, [E]: 11, [L]: 36, [M]: 80 };
/** Zoveel goud krijg je voor één stuk. In zwaardere gebieden is buit meer waard. */
export const spoilValue = (id) => {
  const s = SPOILS[id];
  if (s.value) return s.value;
  const [a, b] = ZONES[s.zone].levels;
  return Math.round((3 + 0.75 * (a + b)) * WORTH[s.rare] * (s.rare === E && s.trophy ? 1.6 : 1));
};
/** Waar je iets vandaan haalt, in één zin. */
export const spoilSource = (id) => Object.keys(DROPS).filter((m) => DROPS[m].includes(id));

/**
 * Wat smid Bram van je buit kan maken. Alles ligt vast, dus je ziet vooraf precies wat je krijgt.
 * affixes: bonus en hoe sterk; `main` is de hoofdeigenschap van je class.
 * Een recept met `set` maakt een deel van de set van dat gebied dat je nog niet hebt.
 */
export const CRAFTS = {
  wolvenmantel: { name: 'Mantel van wolvenvacht', slot: 'cape', zone: 'weide', rare: Z, color: '#8b8f99', trim: '#dfe2e8', affixes: { dmgPct: 1.2, hpPct: 1.2, crit: 1.1 }, need: { wolvenvacht: 8, wolventand: 1 } },
  slijmstappers: { name: 'Slijmstappers', slot: 'boots', zone: 'weide', rare: Z, color: '#58c94c', trim: '#7a5238', affixes: { speed: 1.4, hpPct: 1.2 }, need: { slijmklodder: 10, zwijnsleer: 2, slijmkern: 1 } },
  zwijnenkop: { name: 'Zwijnenkop', slot: 'helm', zone: 'weide', rare: Z, color: '#7a5238', trim: '#fff0c8', affixes: { dmgPct: 1.3, hpPct: 1.4, crit: 1.2 }, need: { knortand: 1, zwijnsleer: 6, slagtand: 1 } },
  gromgrijns: { name: 'Grijns van Grom', slot: 'amulet', zone: 'weide', rare: E, color: '#ffcf3e', trim: '#e8bd4a', affixes: { dmgPct: 1.4, hpPct: 1.3, gold: 2, magic: 1.6, crit: 1.2 }, need: { gromtand: 1, goblinoorbel: 8, geluksbeentje: 1 } },

  berenharnas: { name: 'Harnas van berenvacht', slot: 'armor', zone: 'bos', rare: Z, color: '#7a5030', trim: '#c9a06a', affixes: { hpPct: 1.4, dmgPct: 1.2 }, need: { berenvacht: 6, berenklauw: 1 } },
  webgrepen: { name: 'Webgrepen', slot: 'gloves', zone: 'bos', rare: Z, color: '#d8d0e8', trim: '#a03a8a', affixes: { dmgPct: 1.3, haste: 1.3, crit: 1.3 }, need: { spinrag: 10, gifklier: 2 } },
  levendwapen: { of: 'van levend hout', slot: 'weapon', zone: 'bos', rare: E, color: '#7ab85a', trim: '#ffa02e', affixes: { dmgPct: 1.5, crit: 1.3, leech: 1.4, poison: 1.6 }, need: { bargklauw: 1, levendhout: 8, barnsteen: 1 } },
  setbos: { set: 'wolf', zone: 'bos', rare: E, need: { araxtol: 1, spinrag: 6, wolvenvacht: 5 } },

  krokobroek: { name: 'Broek van krokodillenleer', slot: 'pants', zone: 'moeras', rare: Z, color: '#4f6b3a', trim: '#8fa05f', affixes: { armorPct: 1.4, hpPct: 1.4 }, need: { krokoleer: 6, krokotraan: 1 } },
  heksenring: { name: 'Ring van de heksenkring', slot: 'ring', zone: 'moeras', rare: E, color: '#8a5a9a', trim: '#c9a0ff', affixes: { dmgPct: 1.3, crit: 1.3, leech: 1.3, xp: 1.4 }, need: { heksenbrouwsel: 6, kristallenbol: 1 } },
  krokobeet: { name: 'Beet van Krokomuil', slot: 'gloves', zone: 'moeras', rare: L, color: '#6a8a4a', trim: '#f0e8c8', affixes: { dmgPct: 1.4, crit: 1.4, critdmg: 1.4, haste: 1.3 }, need: { krokokies: 1, kikkerhuid: 8, bloedrobijn: 1 } },
  setmoeras: { set: 'slang', zone: 'moeras', rare: E, need: { sliborawrat: 1, veenlap: 6, muggenvleugel: 5 } },

  slangenhelm: { name: 'Kap van slangenhuid', slot: 'helm', zone: 'woestijn', rare: Z, color: '#c9a23e', trim: '#5e3a1c', affixes: { dmgPct: 1.3, cdr: 1.3 }, need: { slangenhuid: 8, cobratand: 1 } },
  scarabeeamulet: { name: 'Amulet van de scarabee', slot: 'amulet', zone: 'woestijn', rare: E, color: '#e8bd4a', trim: '#2f8fd0', affixes: { dmgPct: 1.4, regen: 1.4, magic: 1.6, spell: 1.3 }, need: { scarabee: 1, zwachtel: 8, kleitablet: 1 } },
  wormwapen: { of: 'van wormtand', slot: 'weapon', zone: 'woestijn', rare: L, color: '#e8d0b0', trim: '#c9702e', affixes: { dmgPct: 1.5, critdmg: 1.5, haste: 1.3, poison: 1.7 }, need: { sarlukring: 1, wormtand: 6, gifstekel: 1 } },
  setwoestijn: { set: 'farao', zone: 'woestijn', rare: E, need: { nefkarmasker: 1, zwachtel: 6, toverzand: 5 } },

  sneeuwlaarzen: { name: 'Laarzen van witte vacht', slot: 'boots', zone: 'sneeuw', rare: E, color: '#dfeaf4', trim: '#7fa8c9', affixes: { speed: 1.4, hpPct: 1.3, dmgPct: 1.2 }, need: { wittevacht: 8, ijstand: 1 } },
  yetimantel: { name: 'Yetimantel', slot: 'cape', zone: 'sneeuw', rare: E, color: '#eef6fb', trim: '#5fa8d8', affixes: { hpPct: 1.5, dmgPct: 1.3, crit: 1.3, critdmg: 1.2 }, need: { yetihaar: 6, yetihoorn: 1 } },
  ijslinkerhand: { of: 'van eeuwig ijs', slot: 'offhand', zone: 'sneeuw', rare: L, color: '#a8e0ff', trim: '#f4fbff', affixes: { dmgPct: 1.4, hpPct: 1.4, crit: 1.3, cdr: 1.3 }, need: { hrungarvlecht: 1, ijsscherf: 6, golemhart: 1 } },
  setsneeuw: { set: 'vorst', zone: 'sneeuw', rare: E, need: { sylvatraan: 1, rijpijzer: 6, harpijveer: 5 } },

  hoornhelm: { name: 'Helm van duivelshoorn', slot: 'helm', zone: 'vulkaan', rare: E, color: '#5a1c1c', trim: '#ff8a3e', affixes: { dmgPct: 1.4, crit: 1.3, spell: 1.4 }, need: { duivelshoorn: 10, zielencontract: 1 } },
  helhanden: { name: 'Klauwen van de hellehond', slot: 'gloves', zone: 'vulkaan', rare: E, color: '#3a2628', trim: '#ff5a1f', affixes: { dmgPct: 1.4, haste: 1.4, critdmg: 1.4 }, need: { schroeivacht: 8, hellehondtand: 1 } },
  magmawapen: { of: 'van gloeiend gesteente', slot: 'weapon', zone: 'vulkaan', rare: L, color: '#ff6a2e', trim: '#4a3a3c', affixes: { dmgPct: 1.5, fire: 1.9, critdmg: 1.5, crit: 1.4 }, need: { tharnkern: 1, gloeisteen: 8, magmahart: 1 } },
  setvulkaan: { set: 'vuur', zone: 'vulkaan', rare: E, need: { ignarokhart: 1, vuurpoeder: 6, magmaklodder: 5 } },

  schaduwbroek: { name: 'Broek van schaduwdoek', slot: 'pants', zone: 'schaduw', rare: E, color: '#2a2140', trim: '#8a6ac8', affixes: { dmgPct: 1.4, hpPct: 1.5, regen: 1.4 }, need: { schaduwdoek: 6, sluier: 5, moordlijst: 1 } },
  gardering: { name: 'Zegelring van de Zwarte Garde', slot: 'ring', zone: 'schaduw', rare: E, color: '#4a3f6e', trim: '#d65cff', affixes: { dmgPct: 1.5, crit: 1.4, critdmg: 1.4, leech: 1.4 }, need: { zegelring: 2, zwartstaal: 6 } },
  zwartharnas: { name: 'Harnas van zwart staal', slot: 'armor', zone: 'schaduw', rare: L, color: '#3a3450', trim: '#d65cff', affixes: { dmgPct: 1.5, hpPct: 1.6, armorPct: 1.5, regen: 1.5 }, need: { alzienpupil: 1, zwartstaal: 10, starendoog: 1 } },
  setschaduw: { set: 'nacht', zone: 'schaduw', rare: E, need: { kroonscherf: 1, zwartemanen: 5, leegteglas: 6 } },
  duisterkroon: { name: 'Kroon van Duisterdal', slot: 'helm', zone: 'schaduw', rare: M, color: '#fff0b0', trim: '#c56bff', affixes: { dmgPct: 1.7, hpPct: 1.6, crit: 1.6, spell: 1.6, cdr: 1.5 }, need: { kroonscherf: 5, koningskroon: 1, dodenboek: 1 } },

  ...all('crafts'),
};

/** Bijzondere waren: wat je bij elke winkel voor je goud kunt krijgen, naast gear en drankjes. */
export const BAG_STEP = 8;
export const BAG_PRICES = [400, 1200, 3200, 7500, 16000];
export const FEATHER_MAX = 3;
export const ELIXIRS = {
  str: { name: 'Elixer van kracht', color: '#ff6a4a' },
  agi: { name: 'Elixer van behendigheid', color: '#7ae05a' },
  int: { name: 'Elixer van magie', color: '#6a8aff' },
  vit: { name: 'Elixer van vitaliteit', color: '#ff5ab0' },
  def: { name: 'Elixer van verdediging', color: '#ffcf5a' },
};
export const ELIXIR_POINTS = 1;
