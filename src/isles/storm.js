// De Stormkust, het eerste eiland over zee (level 32 tot 42). Zwarte rotsen, onweer, en een piratenvloot die niet wil
// blijven liggen. Dit bestand bevat alles van het eiland behalve de bouwwerken en de gevechten.
import { T } from '../gfx/textures.js';
import { fbm, lerp, noise, smooth } from '../core/util.js';
import { SITES, gate } from './storm_sites.js';

const H = (o) => ({ kind: 'humanoid', ...o });
const PIRATES = ['piraat', 'kanonnier'], DEAD = '#86b0a4';

/**
 * De vorm van het land. Van de haven in het zuiden klimt het in trappen van drie meter naar een bergkam, en daarachter
 * zakt het steil naar de baai waar de vloot ligt. Waar `ramp` hoog is, is een trap een gewone helling.
 */
const cove = (x, z) => smooth(66, 28, Math.hypot(x, z + 158));
const land = {
  size: 480, shore: 190, start: [0, 146], harbour: [0, 160], beach: T.SAND, chests: 9,
  outline(x, z, r) {
    const a = Math.atan2(z, x);
    return r * (1.1 + 0.1 * Math.cos(2 * a)) + 62 * smooth(45, 18, Math.hypot(x + 122, z - 42)) + 44 * smooth(40, 22, Math.hypot(x, z + 198));
  },
  height(x, z, r) {
    const n = noise(x * 0.03, z * 0.03, 203), ramp = smooth(0.42, 0.6, n), up = smooth(128, -40, z) * 5.4 * (1 - 0.94 * cove(x, z)) * smooth(196, 120, r);
    const raw = Math.max(0.06, up + (fbm(x * 0.016, z * 0.016, 201, 3) - 0.45) * 4.4 * (1 - 0.8 * cove(x, z))), step = Math.floor(raw);
    const stack = r > 128 && Math.abs(x) > 30 ? smooth(0.77, 0.8, noise(x * 0.075, z * 0.075, 207)) * 6 : 0; // losse rotsnaalden aan de kust
    return 1 + 3 * (step + ramp * (raw - step)) + (noise(x * 0.09, z * 0.09, 205) - 0.5) * 0.9 + stack;
  },
  surface: ({ y, steep, n, f }) => (y < 0 ? T.SAND : steep > 1.2 ? T.STONE : n > 0.8 || (n > 0.74 && f > 0.5) ? T.STONE : n > 0.66 ? T.DIRT : T.GRASS),
  roads: [
    { pts: [[0, 152], [0, 132], [-6, 112], [4, 88], [14, 62], [6, 34], [-14, 8], [-16, -18], [2, -44], [16, -72], [6, -98], [-8, -120], [0, -142]] },
    { pts: [[4, 88], [28, 90], [52, 98], [72, 100]], w: 1.6 }, // naar de vuurtoren
    { pts: [[6, 34], [-20, 38], [-52, 32], [-82, 22]], w: 1.6 }, // naar de smokkelaars
    { pts: [[14, 62], [46, 54], [84, 42], [106, 34], [116, 8], [120, -14]], w: 1.6 }, // naar het strand van Koning Krab
    { pts: [[2, -44], [34, -44], [62, -42], [82, -60], [88, -76]], w: 1.6 }, // naar de Bliksemsteen en de graven
  ],
  pois: [
    ['vuurtoren', 78, 96, { r: 9, chest: 1, rune: 1, name: 'De Blinde Vuurtoren' }], ['shipwreck', -96, 92, { r: 8, chest: 2, mobs: 3, name: 'Wrak van De Gouden Haring' }], ['camp', -92, 20, { r: 8, chest: 1, mobs: 4, name: 'Smokkelaarsbaai' }],
    ['orgel', 34, 24, { r: 8, chest: 1, rune: 1, name: 'Het Basaltorgel' }], ['skeleton', 118, 30, { r: 10, chest: 1, mobs: 3, name: 'Walvisbotten' }], ['ruin', -44, -30, { r: 7, chest: 1, rune: 1, mobs: 4, name: 'Fort van de Kustwacht' }],
    ['shrine', 72, -36, { r: 6, name: 'De Bliksemsteen' }], ['kraak', -112, -34, { r: 9, chest: 1, rune: 1, name: 'De Arm van de Kraak' }], ['graveyard', 90, -88, { r: 8, chest: 1, mobs: 3, name: 'Zeemansgraven' }],
    ['horst', -62, -98, { r: 7, chest: 1, mobs: 4, name: 'Het Harpijennest' }], ['shipwreck', 34, -152, { r: 8, chest: 2, mobs: 3, name: 'Wrak van De Zwarte Rog' }],
  ],
  giants: { koningkrab: [122, -26] },
  winds: [['kust', 'de Kustroute', 40, 122, 36], ['klif', 'de Klifduik', -22, -66, 40]],
};

export const storm = {
  id: 'storm', name: 'Stormkust', the: 'de ', land,
  camp: { name: 'Stormhaven', x: 0, z: 132 },
  /** Wat er op de zeekaart staat. pos = plek op de kaart, van 0 tot 1. */
  chart: { pos: [0.6, 0.66], text: 'Zwarte rotsen, onweer, en een piratenvloot die niet wil blijven liggen.', warn: 'Hier slaat de bliksem in waar je staat. Blijf bewegen als de grond oplicht.' },

  zone: {
    name: 'Stormkust', levels: [32, 40], deg: null, map: '#6f8068', fog: '#8c9aa8', sky: '#566a82',
    mobs: { piraat: 4, kanonnier: 2, pantserkrab: 2.4, sirene: 1.5, stormharpij: 2, bolbliksem: 1.4 }, night: { drenkeling: 4 },
    animals: ['krab', 'meeuw'],
    dungeon: { name: 'De Verzonken Vloot', levels: [40, 41], boss: 'zoutklauw', bossLevel: 42, x: 0, z: -150, q: 0, theme: 'wrak', wall: '#6a5540', floor: '#57432f', light: '#7affd8', mobs: { piraat: 4, kanonnier: 2, drenkeling: 2, sirene: 1.4, bolbliksem: 1 } },
  },

  look: {
    ground: { [T.GRASS]: ['#6c8656', '#8a925e'], [T.DIRT]: ['#7c6c5a', '#6c5e50'], [T.SAND]: ['#8d8880', '#7b776f'], [T.STONE]: ['#59606d', '#4a505d'], [T.COBBLE]: ['#7c8290', '#6c7280'], [T.SANDSTONE]: ['#6e6a64', '#5e5a56'] },
    tufts: ['#8f9c5e', '#a8a068'], lush: 0.3, far: { waaiden: ['#4a6b46', 2.6, 2] },
    // [helder tot, mist vanaf, bewolking, grondmist, in de lucht], wolken en weer
    place: [40, 240, 0.72, 0.16, {}], cloud: '#6c7888', weather: { onweer: 0.55, regen: 0.25 },
    flora: { trees: { waaiden: 6, dood: 1.4 }, density: 0.05, small: { donkerstruik: 3, steen: 3, droogstruik: 2, boomstam: 0.4 }, smallDensity: 0.07 },
    stone: ['#6e7686', T.BRICK], cloth: '#3f6f9a',
    ambient: [['gull', 'gull', 'creak', 'rumble'], ['howl', 'creak', 'rumble', 'whisper']], wind: 0.3, floor: [700, 0.17],
    song: { bpm: 96, root: 45, scale: 'dorisch', chords: [0, 0, 6, 0, 3, 0, 6, 4], pad: 0.5, arp: 'luit', arpV: 0.85, lead: 'fluit', leadV: 0.9, bass: 0.7, beat: 'hand' },
    indoor: 2.6,
  },
  sites: SITES, gate,
  theme: { wrak: {
    style: 'hout', wall: T.PLANK, floor: T.PLANK, ceil: T.PLANK, trim: '#54402e', trimT: T.BARK, torch: '#ffb060', sky: '#7fa8b8', cloth: ['#2a2a34', '#e8e0d0'], emblem: T.SKULLS, plans: { vlak: 1, kuil: 1.8, kloof: 1.6, balkon: 1.6, zuilen: 1 }, deep: 'zee',
    props: ['krat', 'ton', 'krat', 'ton', 'botten'], hazard: null, air: { stof: 0.7 },
    tiers: [{ name: 'Het Bovendek', wall: '#7a6450', floor: '#6a543e', dress: 'dek' }, { name: 'Het Kanonnendek', wall: '#6a5646', floor: '#584634', dress: 'kanonnen' }, { name: 'Het Ruim', wall: '#56605a', floor: '#465048', dress: 'ruim' }],
  } },

  // ---------- Wie er rondloopt ----------
  mobs: {
    piraat: { name: 'Verdronken Piraat', hp: 1.05, dmg: 1.15, speed: 4.2, range: 2.1, sound: 'moan', model: H({ skin: DEAD, cloth: '#8a3a34', legs: '#3a4256', hat: 'bandana', weapon: 'zwaard', slouch: true, eyes: '#7affd8' }), ai: { dodge: true, hit: 'slow' } },
    kanonnier: { name: 'Kanonnier', hp: 1.1, dmg: 1.2, speed: 2.9, range: 17, sound: 'grunt', model: H({ skin: DEAD, cloth: '#3f5a7a', legs: '#2a2e3a', hat: 'bandana', bulky: true, belly: true, bomb: true, beard: '#4a6a58', eyes: '#7affd8' }), ai: { shot: { color: '#4a4c58', speed: 13, splash: 2.4, size: 1.7 } } },
    pantserkrab: { name: 'Pantserkrab', hp: 1.9, dmg: 1.25, speed: 3.4, range: 2.4, sound: 'stone', model: { kind: 'spider', look: 'crab', skin: '#b8482e', cloth: '#e8a06a', scale: 1.5 }, ai: { shield: true, charge: { cd: 6, speed: 12, time: 0.8 } } },
    sirene: { name: 'Sirene', hp: 0.85, dmg: 1.1, speed: 3.4, range: 15, sound: 'ghost', model: H({ skin: '#a8d8d0', cloth: '#2f7f8a', hair: '#3f5fa8', robe: true, eyes: '#ffe95a', glow: '#8fe8ff' }), ai: { lure: true, shot: { color: '#8fe8ff', speed: 13, homing: true, hit: 'slow' } } },
    stormharpij: { name: 'Stormharpij', hp: 0.8, dmg: 1.15, speed: 6.4, range: 2, sound: 'screech', model: { kind: 'flyer', look: 'harpy', skin: '#c8c0d0', cloth: '#3a4a6a' }, ai: { fly: 2.8, swoop: true } },
    bolbliksem: { name: 'Bolbliksem', hp: 0.6, dmg: 1.5, speed: 4.8, range: 2, sound: 'buzz', model: { kind: 'wisp', skin: '#ffe95a' }, ai: { fly: 1.5, blink: true, behind: true, explode: 3.2 } },
    drenkeling: { name: 'Drenkeling', hp: 1.3, dmg: 1.2, speed: 3.6, range: 2, sound: 'moan', model: H({ skin: '#6f9a94', cloth: '#2f4a4e', slouch: true, wraps: true, eyes: '#8fe8ff', hair: '#3a5a48' }), ai: { burrow: true, hit: 'slow' } },
  },
  critters: { meeuw: { name: 'Meeuw', speed: 3.4, model: { kind: 'bird', skin: '#f2f5f8', cloth: '#ffb02e', scale: 0.62 } } },
  bosses: {
    zoutklauw: {
      name: 'Kapitein Zoutklauw', hp: 34, dmg: 1.7, speed: 4.2, range: 3.6, minion: 'piraat', guard: 'kanonnier', shot: '#7affd8', sound: 'roar', specials: ['slam', 'haak', 'summon'], phase2: ['golf', 'charge', 'bombs'],
      line: 'Nog een landrot aan boord? Bind hem aan het anker!',
      model: H({ skin: DEAD, cloth: '#7a1f2e', legs: '#2a2e3a', boots: '#1f1a18', hat: 'tricorn', beard: '#3f6a54', claw: '#c8502e', weapon: 'zwaard', weaponColor: '#cfe0e4', cape: '#4a1420', eyes: '#7affd8', patch: true, bulky: true, scale: 1.95 }),
    },
  },
  giants: { koningkrab: { name: 'Koning Krab', zone: 'storm', level: 40, base: 'pantserkrab', hp: 18, scale: 2.1, specials: ['slam', 'charge'] } },
  ways: {
    zoutklauw: {
      trick: 'kanon', hint: 'Aan drie wanden staat een scheepskanon. Steek de lont aan en lok Zoutklauw voor de loop.', hit: 'Vol in de roos! Zijn pantser vliegt aan stukken!',
      mercy: 'Genoeg... Ik ben al dertig jaar verdronken. Mag ik nu eindelijk liggen?', spared: 'Zoutklauw zet zijn hoed af, loopt langzaam het water in en zwaait nog één keer.', gift: { name: 'Zeebenen', text: '4% sneller lopen', bonus: { speed: 4 } },
    },
  },

  // ---------- Buit en gear ----------
  spoils: {
    natmunt: { name: 'Groen uitgeslagen munt', look: 'coin', c: '#6fae92', c2: '#c8e8c8', rare: 'gewoon', zone: 'storm' },
    kompas: { name: 'Kompas dat naar huis wijst', look: 'medal', c: '#e8bd4a', c2: '#c23a2e', rare: 'zeldzaam', zone: 'storm' },
    natbuskruit: { name: 'Nat buskruit', look: 'dust', c: '#3a3e4a', c2: '#7a8a96', rare: 'gewoon', zone: 'storm' },
    kanonskogel: { name: 'Kanonskogel met een naam erop', look: 'bomb', c: '#4a4c58', c2: '#ffcf5a', rare: 'zeldzaam', zone: 'storm' },
    krabpantser: { name: 'Krabbenpantser', look: 'plate', c: '#b8482e', c2: '#e8a06a', rare: 'ongewoon', zone: 'storm' },
    krabschaar: { name: 'Vergulde krabschaar', look: 'pincer', c: '#e8bd4a', c2: '#b8482e', rare: 'episch', zone: 'storm' },
    sirenelok: { name: 'Lok van een sirene', look: 'tuft', c: '#3f5fa8', c2: '#8fe8ff', rare: 'gewoon', zone: 'storm' },
    zangschelp: { name: 'Zingende schelp', look: 'horn', c: '#f4d8e0', c2: '#ff8ab0', rare: 'zeldzaam', zone: 'storm' },
    natteveer: { name: 'Natte veer', look: 'feather', c: '#3a4a6a', c2: '#a8b8d0', rare: 'gewoon', zone: 'storm' },
    donderveer: { name: 'Donderveer', look: 'feather', c: '#ffe95a', c2: '#3a4a6a', rare: 'zeldzaam', zone: 'storm', glow: 0.8 },
    bliksemglas: { name: 'Bliksemglas', look: 'shard', c: '#ffe95a', c2: '#ffffff', rare: 'ongewoon', zone: 'storm' },
    flesbliksem: { name: 'Bliksem in een fles', look: 'vial', c: '#ffe95a', c2: '#3f6f9a', rare: 'episch', zone: 'storm' },
    zeewier: { name: 'Sliert zeewier', look: 'wrap', c: '#3f7a54', c2: '#6fae7a', rare: 'gewoon', zone: 'storm' },
    flessenpost: { name: 'Flessenpost', look: 'scroll', c: '#e8dcc0', c2: '#3f8f8a', rare: 'zeldzaam', zone: 'storm' },
    krabkroon: { name: 'Kroon van Koning Krab', look: 'crown', c: '#ff8a5a', c2: '#ffe08a', rare: 'episch', zone: 'storm', trophy: 'koningkrab' },
    zoutanker: { name: 'Anker van Zoutklauw', look: 'claw', c: '#5f8fa0', c2: '#7affd8', rare: 'legendarisch', zone: 'storm', trophy: 'zoutklauw' },
  },
  drops: {
    piraat: ['natmunt', 'kompas'], kanonnier: ['natbuskruit', 'kanonskogel'], pantserkrab: ['krabpantser', 'krabschaar'], sirene: ['sirenelok', 'zangschelp'],
    stormharpij: ['natteveer', 'donderveer'], bolbliksem: ['bliksemglas', 'flesbliksem'], drenkeling: ['zeewier', 'flessenpost'],
  },
  crafts: {
    krabharnas: { name: 'Harnas van krabbenpantser', slot: 'armor', zone: 'storm', rare: 'episch', color: '#b8482e', trim: '#f0c890', affixes: { armorPct: 1.6, hpPct: 1.5, thorns: 1.6 }, need: { krabpantser: 8, krabschaar: 1 } },
    kompasring: { name: 'Ring van het eigenwijze kompas', slot: 'ring', zone: 'storm', rare: 'episch', color: '#e8bd4a', trim: '#c23a2e', affixes: { dmgPct: 1.5, crit: 1.4, magic: 1.9 }, need: { natmunt: 10, kompas: 1 } },
    stormwapen: { of: 'van bliksemglas', slot: 'weapon', zone: 'storm', rare: 'legendarisch', color: '#ffe95a', trim: '#3f6f9a', affixes: { dmgPct: 1.6, shock: 2, crit: 1.5, haste: 1.4 }, need: { krabkroon: 1, bliksemglas: 8, flesbliksem: 1 } },
    setstorm: { set: 'stormrijder', zone: 'storm', rare: 'episch', need: { zoutanker: 1, natteveer: 6, zeewier: 5 } },
  },
  sets: {
    stormrijder: { name: 'Stormrijder', of: 'van de Stormrijder', zone: 'storm', color: '#3f6f9a', trim: '#ffe95a', bonus: { 2: { speed: 6, haste: 6 }, 3: { dmgPct: 14 }, 5: { power: 'tempest' } }, text: { 2: '+6% loopsnelheid en +6% aanvalssnelheid', 3: '+14% schade', 5: 'Elke 5 seconden slaat de bliksem in op een vijand vlak bij je, en springt over op twee andere' } },
  },
  uniques: {
    ankerhamer: { name: 'Het Anker', type: 'weapon', kind: 'hamer', min: 38, power: 'anchor', color: '#5f8fa0', affixes: { dmgPct: 1.4, hpPct: 1 }, from: 'storm', text: 'Elke vierde klap trekt alles binnen 9 meter naar je toe.' },
    draaibas: { name: 'Draaibas', type: 'weapon', kind: 'kruisboog', min: 34, power: 'cannon', color: '#d8a85a', affixes: { dmgPct: 1.3, critdmg: 1.2 }, text: 'Elke derde bout is een kanonskogel: 160% schade aan alles binnen 4 meter.' },
    stormoog: { name: 'Oog van de Storm', type: 'amulet', min: 36, power: 'calm', color: '#8fe8ff', affixes: { hpPct: 1.4, cdr: 1.2 }, text: 'Sta je een seconde stil, dan doe je 15% meer schade en krijg je 15% minder.' },
    kapiteinshoed: { name: 'Hoed van Zoutklauw', type: 'helm', min: 41, power: 'crew', color: '#7a1f2e', affixes: { dmgPct: 1.4, hpPct: 1.4 }, from: 'storm', hard: true, text: '20% kans dat een vijand die je doodt, 8 seconden als piraat aan jouw kant opstaat.' },
  },

  // ---------- Wie er woont en wat ze willen ----------
  npcs: {
    kee: { name: 'Strandjutter Kee', role: 'Stormhaven', does: 'shop', zone: 'storm', lines: ['Alles wat aanspoelt, is van mij. Jij ook, eigenlijk. Maar je mag los.', 'Slecht weer? Dit is goed weer. Slecht weer ligt daar nog in zee.', 'Ik heb ook laarzen. Soms zit er nog een voet in, dan krijg je korting.'], look: { skin: '#d8a888', cloth: '#e0b02e', legs: '#e0b02e', hair: '#c8502e', hat: 'zuidwester' } },
    berend: { name: 'Vuurtorenwachter Berend', role: 'De Blinde Vuurtoren', poi: 'De Blinde Vuurtoren', lines: ['Dertig jaar heb ik dit licht aangehouden. Eén nacht viel ik in slaap. Eén.', 'De zee geeft alles terug. Alleen nooit in de goede volgorde.', 'Zie je dat licht daarboven? Nee. Precies.'], look: { skin: '#e0b898', cloth: '#2f4a6a', beard: '#e8e8e4', hair: '#e8e8e4', hat: 'zuidwester', hatColor: '#3a4a5e', slouch: true, chain: true } },
  },
  quests: {
    o1: { main: true, giver: 'mare', level: 30, name: 'De zee op', text: 'Vroeger brandden er zeven vuren over zee. Ze hielden de storm op afstand. Toen gingen ze uit, het ene na het andere, en nu vaart er niemand meer. Behalve ik, want ik kan niet rekenen. Ik breng je naar het eerste vuur, op de Stormkust. Neem een jas mee.', done: 'Droge voeten en al je tenen nog. Zo zie ik mijn passagiers graag. Zoek Berend op, bij de vuurtoren in het oosten. Hij bromt, maar hij bijt niet.', goals: [{ type: 'visit', zone: 'storm' }], reward: { xp: 0.8, gold: 5, potions: 5 } },
    o2: { main: true, giver: 'berend', after: 'o1', level: 32, name: 'De blinde vuurtoren', text: 'Dertig jaar hield ik dit vuur aan. Toen kwamen ze uit het water, de mannen van Zoutklauw. Dood, nat en met een rothumeur. Ze hebben mijn olie meegenomen, vat voor vat. Haal die terug, dan praten we verder.', done: 'Ja, dit is mijn olie. Er drijft een vinger in. Geeft niet, dat brandt ook.', goals: [{ type: 'kill', mobs: PIRATES, n: 12, label: 'Dood verdronken piraten' }], reward: { xp: 1.6, gold: 6, item: { type: 'boots', rarity: 'zeldzaam' } } },
    o3: { main: true, giver: 'berend', after: 'o2', level: 34, name: 'Alles wat glimt', text: 'Zonder lens is een vuurtoren gewoon een dure schoorsteen. De harpijen hebben hem. Alles wat glimt, slepen ze naar hun nest in het noordwesten. Ga maar kijken, en houd een hand voor je ogen. Die glimmen ook.', done: 'Een barst, een ei en een halve meeuw erin, maar het is mijn lens. Mooi werk.', goals: [{ type: 'kill', mobs: ['stormharpij'], n: 6, label: 'Dood stormharpijen' }, { type: 'find', land: 'storm', poi: 'Het Harpijennest', label: 'Doorzoek het Harpijennest' }], reward: { xp: 1.6, gold: 6, item: { type: 'helm', rarity: 'episch' } } },
    o4: { main: true, giver: 'berend', after: 'o3', level: 37, name: 'Vuur uit de lucht', text: 'Een gewone vlam waait hier uit voor je amen zegt. Wat wij nodig hebben, is bliksem. Op de heuvel in het oosten staat een steen waar hij graag inslaat. Vang er een paar van die rollende bollen, dan brandt mijn lamp tot het einde der tijden.', done: 'Voorzichtig... voorzichtig... Mijn baard staat recht overeind. Dan is hij goed.', goals: [{ type: 'kill', mobs: ['bolbliksem'], n: 5, label: 'Vang bolbliksems' }, { type: 'find', land: 'storm', poi: 'De Bliksemsteen', label: 'Zoek de Bliksemsteen' }], reward: { xp: 1.6, gold: 7, item: { type: 'amulet', rarity: 'episch' } } },
    o5: { main: true, giver: 'berend', after: 'o4', level: 40, name: 'Bedtijd, kapitein', text: 'Nu alleen hij nog. Kapitein Zoutklauw. Zolang hij daar beneden de baas is, blaast hij elk vuur weer uit. Zijn vloot ligt in de baai in het noorden, met de neus in de rotsen. Ga erheen en vertel hem dat het bedtijd is.', done: 'Stil eens. Hoor je dat? Niks. Voor het eerst in dertig jaar hoor ik niks. Nu het vuur nog.', goals: [{ type: 'boss', zone: 'storm' }], reward: { xp: 1.6, gold: 9, item: { type: 'armor', rarity: 'episch' } } },
    o6: { main: true, giver: 'berend', after: 'o5', level: 41, name: 'Het eerste vuur', text: 'Olie, glas en bliksem. Alles staat klaar, en nu beven mijn handen. Doe jij het maar. De hendel zit naast de deur. En kijk naar boven als je trekt, anders heb je er later spijt van.', done: 'Kijk nu toch. Kijk nu toch eens. En daar in de verte, zie je die donkere vlek? Daar hoort het volgende te branden. Nog zes, held.', goals: [{ type: 'vuur', zone: 'storm' }], reward: { xp: 1, gold: 18, skill: 2, item: { type: 'weapon', rarity: 'legendarisch' } } },

    os1: { giver: 'kee', level: 32, name: 'Strandjutten', text: 'Na elke storm spoelt er van alles aan, en mijn knie laat me weer in de steek. Maak jij de kisten open die hier liggen? Wat erin zit, mag je houden. Ik wil alleen de kisten.', done: 'Mooie kisten. Goed hout. Daar maak ik een kist van.', goals: [{ type: 'chest', land: 'storm', n: 5, label: 'Open kisten op de Stormkust' }], reward: { xp: 1.2, gold: 6, item: { type: 'pants', rarity: 'zeldzaam' } } },
    os2: { giver: 'kee', after: 'os1', level: 34, name: 'Krabbensoep', text: 'Weet je wat hier nooit opraakt? Honger. Weet je wat hier ook nooit opraakt? Krab. Alleen draagt die een harnas en slaat hij terug. Acht stuks, en jij krijgt de eerste kom.', done: 'Dat wordt soep voor een week. Voor een heel dorp. Of voor mij alleen, dat hangt van de avond af.', goals: [{ type: 'kill', mobs: ['pantserkrab'], n: 8, label: 'Dood pantserkrabben' }], reward: { xp: 1.2, gold: 6, item: { type: 'gloves', rarity: 'zeldzaam' }, potions: 3 } },
    os3: { giver: 'berend', after: 'o2', level: 35, name: 'Zing eens een liedje minder', text: 'Elke nacht hoor ik ze zingen, de sirenen. Prachtig is het. En dat is het probleem: gisteren stond ik tot mijn knieën in zee, in mijn nachthemd. Zorg dat het wat stiller wordt.', done: 'Vannacht heb ik geslapen. Met droge voeten. Ik was vergeten hoe dat voelt.', goals: [{ type: 'kill', mobs: ['sirene'], n: 6, label: 'Dood sirenen' }], reward: { xp: 1.2, gold: 6, item: { type: 'cape', rarity: 'zeldzaam' } } },
    os4: { giver: 'berend', after: 'o1', level: 36, name: 'Vier stemmen in de wind', text: 'Er staan hier vier runenstenen, en als het waait, neuriën ze. Mijn grootmoeder zei dat ze samen een liedje kennen. Raak ze alle vier aan, en vertel me hoe het gaat.', done: 'Dat is het. Dat is het liedje dat ze zong als het vuur aanging. Dank je wel, jongen. Of meisje. Mijn bril is ook weg.', goals: [{ type: 'rune', land: 'storm', n: 4 }], reward: { xp: 1.2, gold: 8, skill: 1, item: { type: 'ring', rarity: 'episch' } } },
    os5: { giver: 'mare', after: 'o1', level: 38, name: 'De krab die een schip at', text: 'Op het strand in het oosten woont een krab. Koning Krab, zeggen ze, en niemand durft hem tegen te spreken. Hij heeft mijn vorige schip opgegeten. Het hele schip. Met de kok. Het was een goede kok.', done: 'Heb je hem? Zat de kok er nog in? Nee, zeg maar niks. Neem dit, en een biertje van mij.', goals: [{ type: 'giant', id: 'koningkrab' }], reward: { xp: 1.4, gold: 9, item: { type: 'offhand', rarity: 'episch' } } },
  },
  pets: { meeuwtje: { name: 'Bootsman', from: 'storm', model: { kind: 'bird', skin: '#f2f5f8', cloth: '#ffb02e', scale: 0.5 } } },
};
