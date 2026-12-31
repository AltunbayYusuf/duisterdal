// Zwamwoud, het tweede eiland over zee (level 42 tot 52). Paddenstoelen zo hoog als huizen, hoeden die je de lucht in
// schieten, en onder de grond een moeder die het licht niet verdraagt. Van boven heeft het eiland zelf ook de vorm van
// een paddenstoel. Dit bestand bevat alles van het eiland behalve de bouwwerken en de gevechten.
import { T } from '../gfx/textures.js';
import { fbm, hash, noise, smooth } from '../core/util.js';
import { SITES, gate } from './zwam_sites.js';

const H = (o) => ({ kind: 'humanoid', ...o });
const FOLK = ['zwammerik', 'sporengooier'], PALE = '#f0dcc4';

/** Ronde heuvels, als hoeden die nog onder het mos zitten. */
const CELL = 46;
function domes(x, z) {
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
  let y = 0;
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
    const R = 11 + 10 * hash(a, b, 311), q = Math.hypot(x - (a + 0.2 + 0.6 * hash(a, b, 312)) * CELL, z - (b + 0.2 + 0.6 * hash(a, b, 313)) * CELL) / R;
    if (q < 1) y = Math.max(y, (2 + 4 * hash(a, b, 314)) * (1 - q * q));
  }
  return y;
}
const land = {
  size: 480, shore: 190, start: [0, 146], harbour: [0, 160], beach: T.SAND, chests: 9,
  soft: true, // op dit dikke mos val je zacht
  grows: { veer: 13, stuif: 20 },
  /** Een brede hoed in het noorden en een steel naar de haven in het zuiden. */
  outline(x, z) {
    const v = z + 46, hat = (Math.hypot(x / 182, v / (v < 0 ? 126 : 82)) - 1) * 150, stalk = Math.max(Math.abs(x) - 60 - 9 * smooth(110, 170, z), z - 176, -z);
    return 188 + Math.min(hat, stalk);
  },
  height(x, z) {
    const up = smooth(24, -118, z) * 5.5 + smooth(0.52, 0.6, noise(x * 0.017, z * 0.017, 303)) * 3.2;
    return 1.5 + up + (fbm(x * 0.02, z * 0.02, 301, 3) - 0.45) * 4 + domes(x, z) * 0.85;
  },
  surface: ({ y, steep, n, f }) => (y < 0.4 ? T.MUD : steep > 1.2 ? T.DIRT : n > 0.78 || (n > 0.72 && f > 0.5) ? T.DIRT : T.GRASS),
  roads: [
    { pts: [[0, 152], [0, 132], [-4, 108], [6, 84], [0, 58], [-6, 34], [4, 8], [2, -20], [-10, -46], [-4, -76], [-20, -104], [-30, -126], [-34, -140]] },
    { pts: [[6, 84], [-10, 90], [-22, 88]], w: 1.6 }, // naar de Holle Reus
    { pts: [[6, 84], [22, 92], [34, 95]], w: 1.6 }, // naar waar het huis stond
    { pts: [[4, 8], [34, 0], [66, -4], [98, -8]], w: 1.6 }, // naar De Drie Zussen
    { pts: [[-6, 34], [-34, 18], [-62, 4], [-92, -16], [-110, -30]], w: 1.6 }, // langs de Heksenkring naar het dorp van de zwammeriken
    { pts: [[-4, -76], [30, -92], [62, -92], [92, -84], [110, -80]], w: 1.6 }, // langs de Lantaarnboom naar het klooster
  ],
  lakes: [{ x: 58, z: -44, r: 18, d: 1.7 }, { x: -38, z: -40, r: 12, d: 1.5 }, { x: -100, z: -120, r: 9, d: 1.4 }],
  flat: [[58, -44, 4.4, 3, 1]], // het eilandje in de vijver
  pois: [
    ['hollereus', -34, 86, { r: 11, chest: 2, rune: 1, name: 'De Holle Reus' }], ['wandelhuis', 42, 97, { r: 8, chest: 1, name: 'Het Weggelopen Huis' }], ['zusters', 112, -10, { r: 11, chest: 2, name: 'De Drie Zussen' }],
    ['vijver', 58, -44, { r: 5, chest: 1, flat: false, name: 'De Gloeivijver' }], ['heksenkring', -70, 2, { r: 8, chest: 1, rune: 1, mobs: 3, name: 'De Heksenkring' }], ['zwamkamp', -120, -36, { r: 9, chest: 1, mobs: 5, name: 'Dorp van de Zwammeriken' }],
    ['slakken', -140, -88, { r: 10, chest: 1, mobs: 3, name: 'Slakkenkerkhof' }], ['shrine', -70, -90, { r: 6, name: 'Het Maanaltaar' }], ['ruin', 118, -80, { r: 8, chest: 1, rune: 1, mobs: 4, name: 'Klooster van de Kaarsenmakers' }],
    ['lantaarnboom', 42, -112, { r: 8, chest: 1, rune: 1, mobs: 3, name: 'De Lantaarnboom' }], ['graveyard', 84, -134, { r: 8, chest: 1, mobs: 3, name: 'Het Stille Veld' }],
  ],
  giants: { slomesjaan: [148, -42] },
  winds: [['hoed', 'de Hoedenvlucht', 24, 62, 36], ['kring', 'de Kringloop', -96, -62, 40]],
};

export const zwam = {
  id: 'zwam', name: 'Zwamwoud', the: '', land,
  camp: { name: 'Hoedenhoek', x: 2, z: 124 },
  chart: { pos: [0.83, 0.42], text: 'Paddenstoelen zo hoog als huizen, en iets onder de grond dat het licht niet verdraagt.', warn: 'Roze hoeden schieten je de lucht in. Paarse bollen ontploffen in een gifwolk: sla erop als je vijand ernaast staat.' },

  zone: {
    name: 'Zwamwoud', levels: [42, 50], deg: null, map: '#7a6a9c', fog: '#8f86b8', sky: '#6a62a4',
    mobs: { zwammerik: 4, sporengooier: 2, wortelgrijper: 1.6, zwamhert: 1.6, gloeimot: 2, pantserslak: 1.7, sporenheks: 1.3 }, night: { zwamloper: 4, gloeimot: 2 },
    animals: ['slakje', 'kikkertje', 'slakje'],
    dungeon: { name: 'Het Wortelrijk', levels: [50, 51], boss: 'myceel', bossLevel: 52, x: -34, z: -146, q: 0, theme: 'zwam', wall: '#6a5650', floor: '#50443e', light: '#c8ff8a', mobs: { zwammerik: 4, sporengooier: 2, wortelgrijper: 1.6, zwamloper: 2, sporenheks: 1.3 } },
  },

  look: {
    ground: { [T.GRASS]: ['#4f957a', '#77609f'], [T.DIRT]: ['#6e5668', '#5c4a5e'], [T.MUD]: ['#5a5566', '#4a4a60'], [T.SAND]: ['#cbbcc4', '#b4a4b2'], [T.STONE]: ['#7a7288', '#686078'], [T.COBBLE]: ['#8a8298', '#7a7288'], [T.SANDSTONE]: ['#8f8296', '#7c7088'] },
    tufts: ['#5fb890', '#9a7ad0'], lush: 0.36, gleam: 0.1, far: { reuzenzwam: ['#8a4ac8', 4.4, 1.4, 4.6], slankzwam: ['#4fd8c8', 1.6, 1, 2.6], plaatboom: ['#54424e', 0.9, 3.4, 0] },
    place: [26, 215, 0.5, 0.34, { zwamstof: 1 }], cloud: '#a89cc8', weather: { sporen: 0.42, regen: 0.14 },
    /** Weer dat je alleen hier hebt. */
    skies: { sporen: { say: 'De zwammen laten hun sporen los. Wat je nu doodt, blijft niet altijd liggen.', air: { sporen: 1 }, near: 0.45, far: 0.62, fog: '#b07fc0', sky: '#8a5aa8' } },
    flora: { trees: { reuzenzwam: 4, slankzwam: 3, plaatboom: 1.6 }, density: 0.15, thick: true, small: { gloeipaddo: 1.6, veervaren: 4, mosbult: 2.4, lichtbloem: 1.6, krulwortel: 0.7, paddo: 1 }, smallDensity: 0.17 },
    stone: ['#8a8298', T.MOSSY], cloth: '#7a4a9a',
    ambient: [['cricket', 'drip', 'frog', 'creak'], ['cricket', 'owl', 'whisper', 'drip']], wind: 0.12, floor: [520, 0.13],
    song: { bpm: 70, root: 48, scale: 'lydisch', chords: [0, 1, 0, 4, 2, 1, 5, 4], pad: 0.75, arp: 'bel', arpV: 0.6, lead: 'fluit', leadV: 0.65, bass: 0.45 },
    indoor: 2.5,
  },
  sites: SITES, gate,
  theme: { zwam: {
    style: 'rots', cloth: ['#5a3a7a', '#c8ff8a'], emblem: T.GILL, flame: '#8ff0e0', wall: T.BARK, floor: T.MUD, ceil: T.BARK, trim: '#5e4a56', trimT: T.BARK, torch: '#9af0c8', sky: '#928cc4', rough: true, plans: { vlak: 1, kuil: 1.8, kloof: 1.8, balkon: 1.4, zuilen: 0.6 }, deep: 'gif',
    props: ['gloeipaddo', 'pot', 'gloeipaddo', 'stronk', 'botten'], hazard: 'gif', pool: '#33682c', air: { zwamstof: 0.8, spoor: 0.4 },
    tiers: [{ name: 'De Natte Kelder', wall: '#8a6e5e', floor: '#64503f', dress: 'stronk' }, { name: 'De Zwamtuin', wall: '#6f8272', floor: '#4e6050', dress: 'tuin' }, { name: 'Het Witte Web', wall: '#968ea6', floor: '#6a6078', dress: 'draden', wallT: T.MYCEL, floorT: T.MYCEL }],
  } },

  // ---------- Wie er rondloopt ----------
  mobs: {
    zwammerik: { name: 'Zwammerik', hp: 0.85, dmg: 1, speed: 4.7, range: 2.2, sound: 'gob', model: H({ skin: PALE, cloth: '#7a5a3a', legs: '#5a4430', hat: 'zwam', hatColor: '#d0466c', nose: true, weapon: 'speer', scale: 0.82 }), ai: { pack: true, dodge: true } },
    sporengooier: { name: 'Sporengooier', hp: 1.05, dmg: 1.05, speed: 2.9, range: 16, sound: 'grunt', model: H({ skin: '#e4d0b0', cloth: '#5a7a4a', legs: '#3f5236', hat: 'zwam', hatColor: '#de8a3c', bulky: true, belly: true, bomb: true }), ai: { shot: { color: '#b8ff6a', speed: 12, splash: 2.5, size: 1.6, hit: 'poison' } } },
    wortelgrijper: { name: 'Wortelgrijper', hp: 1.4, dmg: 1.25, speed: 3.6, range: 2.8, sound: 'creak', model: { kind: 'worm', look: 'wortel', skin: '#7a5e50', cloth: '#c8e08a' }, ai: { burrow: true, hit: 'slow' } },
    zwamhert: { name: 'Bezeten Hert', hp: 1.3, dmg: 1.3, speed: 5.4, range: 2.2, sound: 'neigh', model: { kind: 'beast', look: 'deer', skin: '#5a5a7c', cloth: '#8ff0e0', eyes: '#8ff0e0', glow: true, caps: '#ff9ad8', scale: 1.4 }, ai: { charge: { cd: 6, speed: 14, time: 0.9 } } },
    gloeimot: { name: 'Gloeimot', hp: 0.75, dmg: 1.15, speed: 6, range: 2, sound: 'buzz', model: { kind: 'flyer', look: 'moth', skin: '#efe2f4', cloth: '#8f6ad8', scale: 1.15 }, ai: { fly: 2.4, swoop: true } },
    pantserslak: { name: 'Pantserslak', hp: 1.9, dmg: 1.3, speed: 2.6, range: 2.6, sound: 'blub', model: { kind: 'slak', skin: '#d8b890', cloth: '#a8687a', scale: 1.35 }, ai: { shield: true, pool: true } },
    sporenheks: { name: 'Sporenheks', hp: 0.98, dmg: 1.1, speed: 3.3, range: 15, sound: 'cackle', model: H({ skin: '#c8d8a8', cloth: '#5a3a7a', robe: true, hat: 'zwam', hatColor: '#8a4ac8', hair: '#4a6a4a', nose: true, eyes: '#c8ff6a', weapon: 'staf', weaponColor: '#c8ff6a' }), ai: { heal: true, shot: { color: '#c8ff6a', speed: 12, homing: true, hit: 'poison' } } },
    zwamloper: { name: 'Zwamloper', hp: 1.2, dmg: 1.2, speed: 3.7, range: 2, sound: 'moan', model: H({ skin: '#a8a494', cloth: '#5e5a4c', slouch: true, hat: 'zwam', hatColor: '#ff7ac8', eyes: '#ff9ad8' }), ai: { leech: true, hit: 'poison' } },
  },
  critters: {
    slakje: { name: 'Slakje', speed: 0.6, model: { kind: 'slak', skin: '#e0c8a0', cloth: '#c87a5a', scale: 0.4 } },
    kikkertje: { name: 'Lichtkikker', speed: 3, model: { kind: 'frog', skin: '#5fc8b0', cloth: '#d8ff9a', scale: 0.36 } },
  },
  bosses: {
    myceel: {
      name: 'Moeder Myceel', hp: 29, dmg: 1.4, speed: 2.7, range: 4.4, minion: 'zwammerik', guard: 'sporengooier', shot: '#c8ff6a', sound: 'zucht', specials: ['wortels', 'summon', 'slam'], phase2: ['heksenkring', 'nevel', 'pools'],
      line: 'Doe... dat licht... uit.',
      model: { kind: 'myceel', skin: '#efe0ca', cloth: '#8a3aa8', eyes: '#c8ff6a', scale: 1.5 },
    },
  },
  giants: { slomesjaan: { name: 'Slome Sjaan', zone: 'zwam', level: 50, base: 'pantserslak', hp: 19, scale: 2.5, specials: ['slam', 'pools'], look: { house: true, skin: '#c8a880' } } },
  ways: {
    myceel: {
      trick: 'wortel', hint: 'Vier wortels voeden Moeder Myceel, en er loopt telkens een lichtpuls doorheen. Sla op de knoop in een wortel op het moment dat het licht er is.', hit: 'De puls slaat op hol! Haar hele hoed trilt!',
      mercy: 'Stop... Ik wilde het alleen maar donker houden. Mijn kinderen zijn zo bang voor vuur...', spared: 'Moeder Myceel trekt haar hoed over haar ogen en zakt zachtjes in de grond. Overal om je heen schieten kleine zwammen op.', gift: { name: 'Zwamdraden', text: '1% van je schade komt terug als leven', bonus: { leech: 1 } },
    },
  },

  // ---------- Buit en gear ----------
  spoils: {
    zwamhoedje: { name: 'Hoedje van een zwammerik', look: 'spindle', c: '#d0466c', c2: '#f0dcc4', rare: 'gewoon', zone: 'zwam' },
    zwamfluit: { name: 'Fluitje dat alleen zwammeriken horen', look: 'horn', c: '#c9a878', c2: '#d0466c', rare: 'zeldzaam', zone: 'zwam' },
    sporenzak: { name: 'Zak vol sporen', look: 'pouch', c: '#8aa85a', c2: '#d8ff9a', rare: 'gewoon', zone: 'zwam' },
    stinkbom: { name: 'Stinkbom met een strik erom', look: 'bomb', c: '#6a8a3a', c2: '#ff9ad8', rare: 'zeldzaam', zone: 'zwam' },
    wortelknol: { name: 'Wortelknol', look: 'blob', c: '#8a6a50', c2: '#c8a07a', rare: 'gewoon', zone: 'zwam' },
    wortelhart: { name: 'Kloppend wortelhart', look: 'heart', c: '#c8504a', c2: '#c8ff8a', rare: 'episch', zone: 'zwam' },
    lichtgewei: { name: 'Tak van een lichtend gewei', look: 'horn', c: '#8ff0e0', c2: '#ffffff', rare: 'ongewoon', zone: 'zwam', glow: 0.6 },
    hertenoog: { name: 'Oog vol sterren', look: 'eye', c: '#3a3a6a', c2: '#8ff0e0', rare: 'zeldzaam', zone: 'zwam' },
    motstof: { name: 'Mottenstof', look: 'dust', c: '#c8b0f0', c2: '#ffffff', rare: 'gewoon', zone: 'zwam' },
    maanvleugel: { name: 'Vleugel die licht geeft', look: 'wing', c: '#b89aff', c2: '#ffffff', rare: 'zeldzaam', zone: 'zwam', glow: 0.7 },
    slakkenhuis: { name: 'Stuk van een slakkenhuis', look: 'plate', c: '#a8687a', c2: '#f0d0b8', rare: 'ongewoon', zone: 'zwam' },
    slakkenparel: { name: 'Slakkenparel', look: 'pearl', c: '#f0e0f8', c2: '#ff9ad8', rare: 'episch', zone: 'zwam' },
    heksenkruid: { name: 'Bosje heksenkruid', look: 'braid', c: '#4a7a5a', c2: '#c8ff6a', rare: 'gewoon', zone: 'zwam' },
    heksenrecept: { name: 'Recept dat niemand durft te koken', look: 'scroll', c: '#e8dcc0', c2: '#8a4ac8', rare: 'zeldzaam', zone: 'zwam' },
    zwambot: { name: 'Bot met een zwam erop', look: 'bone', c: '#e4d8bc', c2: '#ff7ac8', rare: 'gewoon', zone: 'zwam' },
    natdagboek: { name: 'Doorweekt dagboek', look: 'book', c: '#5e5a4c', c2: '#ff9ad8', rare: 'zeldzaam', zone: 'zwam' },
    huissleutel: { name: 'Vensterbank van Sjaan', look: 'tablet', c: '#c23a4a', c2: '#ffe08a', rare: 'episch', zone: 'zwam', trophy: 'slomesjaan' },
    moederkroon: { name: 'Krans van Moeder Myceel', look: 'crown', c: '#8a3aa8', c2: '#c8ff6a', rare: 'legendarisch', zone: 'zwam', trophy: 'myceel' },
  },
  drops: {
    zwammerik: ['zwamhoedje', 'zwamfluit'], sporengooier: ['sporenzak', 'stinkbom'], wortelgrijper: ['wortelknol', 'wortelhart'], zwamhert: ['lichtgewei', 'hertenoog'],
    gloeimot: ['motstof', 'maanvleugel'], pantserslak: ['slakkenhuis', 'slakkenparel'], sporenheks: ['heksenkruid', 'heksenrecept'], zwamloper: ['zwambot', 'natdagboek'],
  },
  crafts: {
    motmantel: { name: 'Mantel van motvleugels', slot: 'cape', zone: 'zwam', rare: 'episch', color: '#8f6ad8', trim: '#efe2f4', affixes: { dmgPct: 1.6, hpPct: 1.5 }, need: { motstof: 10, maanvleugel: 1 } },
    geweihelm: { name: 'Helm met lichtend gewei', slot: 'helm', zone: 'zwam', rare: 'episch', color: '#5a5a7c', trim: '#8ff0e0', affixes: { crit: 1.5, hpPct: 1.4, cdr: 1.4 }, need: { lichtgewei: 8, hertenoog: 1 } },
    zwamwapen: { of: 'van levend hout', slot: 'weapon', zone: 'zwam', rare: 'legendarisch', color: '#8ff0a0', trim: '#8a4ac8', affixes: { dmgPct: 1.6, poison: 2.2, crit: 1.5, leech: 1.2 }, need: { huissleutel: 1, wortelknol: 8, wortelhart: 1 } },
    setzwam: { set: 'sporendrager', zone: 'zwam', rare: 'episch', need: { moederkroon: 1, sporenzak: 6, slakkenhuis: 5 } },
  },
  sets: {
    sporendrager: { name: 'Sporendrager', of: 'van de Sporendrager', zone: 'zwam', color: '#7a4a9a', trim: '#c8ff6a', bonus: { 2: { hpPct: 10, crit: 4 }, 3: { dmgPct: 15 }, 5: { power: 'burst' } }, text: { 2: '+10% leven en +4% kritieke kans', 3: '+15% schade', 5: 'Elke vijand die je doodt, barst open: gif voor alles binnen 5 meter, en jij geneest 4% leven' } },
  },
  uniques: {
    wortelstaf: { name: 'De Wortelstaf', type: 'weapon', kind: 'staf', min: 46, power: 'roots', color: '#8ff0a0', affixes: { spell: 1.5, dmgPct: 1.2 }, from: 'zwam', text: 'Je vaardigheden laten wortels uit de grond schieten: de drie dichtste vijanden zitten even vast en krijgen 80% schade. Werkt om de 3 tellen.' },
    angelensteel: { name: 'Angel en Steel', type: 'weapon', kind: 'dolk', min: 44, power: 'toxin', color: '#c8ff6a', affixes: { poison: 1.9, crit: 1.3 }, text: 'Elke klap vergiftigt. Vergiftigde vijanden krijgen 20% meer schade van jou.' },
    springlaarzen: { name: 'Springlaarzen', type: 'boots', min: 43, power: 'bounce', color: '#ff5fa8', affixes: { speed: 1.5, hpPct: 1.2 }, text: 'Je springt twee keer zo hoog. Kom je tussen vijanden neer, dan krijgt alles binnen 3 meter 120% schade. Werkt om de 2,5 tellen.' },
    myceelhoed: { name: 'Hoed van Myceel', type: 'helm', min: 51, power: 'share', color: '#8a3aa8', affixes: { hpPct: 1.6, cdr: 1.4 }, from: 'zwam', hard: true, text: 'Alles is verbonden. Zijn er vijanden binnen 8 meter, dan krijg je 25% minder schade, en bij elke klap die je krijgt, krijgen zij allemaal 60% schade.' },
  },

  // ---------- Wie er woont en wat ze willen ----------
  npcs: {
    truffel: { name: 'Truffel', role: 'Hoedenhoek', does: 'shop', zone: 'zwam', lines: ['Mijn neus liegt nooit. Jij hebt goud bij je. En kaas.', 'Alles in mijn kraam is vers uit de grond. Ook de zwaarden.', 'Niet aan die rode likken. Aan die blauwe ook niet. Eigenlijk: gewoon niet likken.'], look: { skin: '#c8a088', cloth: '#6a4a3a', legs: '#4a3428', belly: true, bulky: true, nose: true, hat: 'zwam', hatColor: '#4a3a34' } },
    morel: { name: 'Opa Morel', role: 'De Holle Reus', poi: 'De Holle Reus', lines: ['Honderdvier ben ik. Of vierhonderdeen. Ik schreef het ergens op.', 'Praat niet te hard. De boom slaapt licht.', 'Ik heb geen kaars in huis. Dat is een lang verhaal, en ik kom er slecht uit.'], look: { skin: '#e8c8a8', cloth: '#4a6a5a', robe: true, beard: '#e8e4d8', hair: '#e8e4d8', hat: 'zwam', hatColor: '#c9a878', slouch: true, weapon: 'staf', weaponColor: '#8ff0e0' } },
    hanne: { name: 'Hanne', role: 'Het Weggelopen Huis', poi: 'Het Weggelopen Huis', lines: ['Kom binnen! De deur is op slot, maar er zitten geen muren meer naast.', 'Vannacht regende het in bed. Dat is wel eens anders geweest.', 'Als je een huis ziet lopen: rood dak, blauwe gordijnen, een beetje slijm.'], look: { skin: '#f0c8a8', cloth: '#c23a4a', hair: '#e8a03a', legs: '#f4ecd8', robe: true } },
  },
  quests: {
    zw1: { main: true, giver: 'mare', after: 'o6', level: 41, name: 'Waar het licht groeit', text: 'Kijk nu eens op de kaart! Nu het vuur op de Stormkust brandt, zie ik land in het oosten. Zwamwoud. Mijn grootvader zei dat de paddenstoelen daar groter zijn dan mijn schip. Mijn grootvader zei ook dat hij met een walvis getrouwd was. Dus we gaan zelf kijken.', done: 'Hij had gelijk! Over de paddenstoelen. Zoek de Holle Reus op, net voorbij het kamp. Daar woont Opa Morel, en die weet alles van het tweede vuur. Als hij het nog weet.', goals: [{ type: 'visit', zone: 'zwam' }], reward: { xp: 0.8, gold: 6, potions: 5 } },
    zw2: { main: true, giver: 'morel', after: 'zw1', level: 42, name: 'De koude schaal', text: 'Tweehonderd jaar brandde het vuur boven op deze boom. Nu ligt er alleen nog een natte sok in de schaal. Van mij. Wil je het vuur terug, dan moet je eerst langs de zwammeriken. Kleine ventjes, grote hoeden, scherpe speren. Vroeger dronken we samen thee.', done: 'Veertien stuks. Ik kende ze allemaal bij naam. Dat was niet moeilijk, ze heten allemaal Harm.', goals: [{ type: 'kill', mobs: FOLK, n: 14, label: 'Dood zwammeriken en sporengooiers' }], reward: { xp: 1.6, gold: 6, item: { type: 'boots', rarity: 'zeldzaam' } } },
    zw3: { main: true, giver: 'morel', after: 'zw2', level: 44, name: 'Een kaars zo dik als een koe', text: 'Zonder lont geen vuur. De monniken van het klooster in het oosten maakten kaarsen zo dik als een koe. Ze zijn al lang weg, maar hun laatste kaars moet daar nog liggen. Pas op voor de herten. Eerst kijken ze dwars door je heen, en dan lopen ze dwars door je heen.', done: 'Kijk eens aan. De monniken schreven er nog iets op. "Niet aansteken in huis." Verstandige mensen.', goals: [{ type: 'kill', mobs: ['zwamhert'], n: 6, label: 'Dood bezeten herten' }, { type: 'find', land: 'zwam', poi: 'Klooster van de Kaarsenmakers', label: 'Doorzoek het klooster' }], reward: { xp: 1.6, gold: 6, item: { type: 'helm', rarity: 'episch' } } },
    zw4: { main: true, giver: 'morel', after: 'zw3', level: 46, name: 'Slakkenolie', text: 'Niets brandt zo lang als het slijm van een pantserslak. Het ruikt alleen naar natte hond die kool heeft gegeten. Schep een emmer vol, en ga dan eens kijken op het Slakkenkerkhof. Daar halen wij altijd de emmer.', done: 'Bah. Precies goed. Zet maar buiten. Verder. Nog verder.', goals: [{ type: 'kill', mobs: ['pantserslak'], n: 6, label: 'Dood pantserslakken' }, { type: 'find', land: 'zwam', poi: 'Slakkenkerkhof', label: 'Ga naar het Slakkenkerkhof' }], reward: { xp: 1.6, gold: 7, item: { type: 'amulet', rarity: 'episch' } } },
    zw5: { main: true, giver: 'morel', after: 'zw4', level: 48, name: 'Wat Morel niet vertelde', text: 'Blijf nog even staan, want dit moet eruit. De zwammeriken hebben het vuur uitgeblazen, omdat ze er doodsbang voor waren. En ik heb de emmer vastgehouden. Wat kan er gebeuren in een beetje donker, dachten wij. Maar in het donker is Zij wakker geworden. Haar heksen zingen bij het Maanaltaar. Ga kijken, en kom terug als je nog durft.', done: 'Je bent teruggekomen. Dat had ik niet verdiend. Goed. Dan zal ik je vertellen waar ze ligt.', goals: [{ type: 'kill', mobs: ['sporenheks'], n: 5, label: 'Dood sporenheksen' }, { type: 'find', land: 'zwam', poi: 'Het Maanaltaar', label: 'Ga kijken bij het Maanaltaar' }], reward: { xp: 1.6, gold: 8, item: { type: 'offhand', rarity: 'episch' } } },
    zw6: { main: true, giver: 'morel', after: 'zw5', level: 50, name: 'Moeder Myceel', text: 'Alles wat hier groeit, is één ding. Elke hoed, elke steel, elk draadje onder je voeten. En dat ding heeft een naam. Moeder Myceel. Ze ligt onder de grote stronk in het noorden, en ze laat geen vonk meer door. Praat met haar, als dat lukt. Lukt het niet, neem dan iets scherps mee.', done: 'Ik voelde het. De hele grond zuchtte, en toen werd het stil. De boom snurkt weer.', goals: [{ type: 'boss', zone: 'zwam' }], reward: { xp: 1.6, gold: 9, item: { type: 'armor', rarity: 'episch' } } },
    zw7: { main: true, giver: 'morel', after: 'zw6', level: 51, name: 'Het tweede vuur', text: 'Een kaars zo dik als een koe, een emmer slakkenslijm, en een oude dwaas met spijt. Meer is er niet nodig. De hendel staat naast mijn deur. De zwammeriken weten ervan. Ze staan achter de bomen te kijken, met natte doeken. Voor het geval dat.', done: 'Zie je ze? Ze komen dichterbij. Ze warmen hun handjes. Zeg maar niets, anders schrikken ze. En hoor eens, daar achter de horizon. Tik. Tik. Tik. Daar draait iets heel groots. Nog vijf vuren, held.', goals: [{ type: 'vuur', zone: 'zwam' }], reward: { xp: 1, gold: 20, skill: 2, item: { type: 'weapon', rarity: 'legendarisch' } } },

    zws1: { giver: 'truffel', level: 42, name: 'Een neus voor goud', text: 'Ik kan goud ruiken. Nee, echt! Er ligt hier van alles in kisten, maar mijn benen zijn te kort voor dit mos. Jij maakt ze open, ik blijf hier en ruik of het gelukt is. De helft is voor jou. De andere helft ook, ik wil alleen de geur.', done: 'Ooh. Dat ruikt naar vijf kisten. En een beetje naar slak.', goals: [{ type: 'chest', land: 'zwam', n: 5, label: 'Open kisten in Zwamwoud' }], reward: { xp: 1.2, gold: 7, item: { type: 'pants', rarity: 'zeldzaam' } } },
    zws2: { giver: 'truffel', after: 'zws1', level: 44, name: 'Motten in de tent', text: 'Er zitten motten in mijn tent. Zo groot als honden. Ze hebben mijn wol opgegeten, mijn touw, en gisteren mijn lunch. Van mijn vorige klant weet ik het niet zeker.', done: 'Geen gezoem meer. Nu hoor ik alleen mijn maag. Dankjewel!', goals: [{ type: 'kill', mobs: ['gloeimot'], n: 8, label: 'Dood gloeimotten' }], reward: { xp: 1.2, gold: 7, item: { type: 'gloves', rarity: 'zeldzaam' }, potions: 3 } },
    zws3: { giver: 'hanne', after: 'zw1', level: 49, name: 'Mijn huis is weggelopen', text: 'Ik ging even water halen. Eén emmer! Toen ik terugkwam, stond mijn voordeur er nog, en de rest was vertrokken. Op de rug van een slak zo groot als een kerk. Slome Sjaan heet ze. Je haalt haar makkelijk in. Dat is het probleem niet. Het probleem is wat er dan gebeurt.', done: 'Heb je haar? Zat de kat er nog in? Ja? Gelukkig! Weet je, laat het huis maar daar. Het tochtte toch.', goals: [{ type: 'giant', id: 'slomesjaan' }], reward: { xp: 1.4, gold: 10, item: { type: 'ring', rarity: 'episch' } } },
    zws4: { giver: 'hanne', after: 'zw1', level: 43, name: 'De hoogste zus', text: 'Mijn huis liep langs De Drie Zussen, en mijn beste pan is eruit gevallen. Boven op de hoogste hoed! Vraag niet hoe. Zoek een roze hoed op de grond en ga erop staan, dan leer je vanzelf vliegen. Landen moet je zelf uitvinden.', done: 'Mijn pan! Met een deuk erin. En een nest. Laat maar, het is nu hun pan.', goals: [{ type: 'find', land: 'zwam', poi: 'De Drie Zussen', high: 15, label: 'Sta boven op de hoogste van De Drie Zussen' }], reward: { xp: 1.2, gold: 7, item: { type: 'cape', rarity: 'zeldzaam' } } },
    zws5: { giver: 'morel', after: 'zw2', level: 45, name: 'Vier stenen, één verhaal', text: 'Voor er vuur was, waren er stenen. Vier staan er nog, en op elke steen staat een stukje van hetzelfde verhaal. Mijn ogen zijn te oud, en mijn knieën zijn nog ouder. Raak jij ze aan, dan hoor ik het hier wel.', done: 'Aha. Dus zó ging het. Zij was er eerder dan het eiland. Het eiland is gewoon haar hoed.', goals: [{ type: 'rune', land: 'zwam', n: 4 }], reward: { xp: 1.2, gold: 9, skill: 1, item: { type: 'ring', rarity: 'episch' } } },
    zws6: { giver: 'truffel', after: 'zw1', level: 43, name: 'Poef!', text: 'Zie je die paarse bollen? Stuifzwammen. Eén tik en poef, een wolk gif. Ik wil weten hoe ze ruiken, maar mijn dokter vindt dat geen goed idee. Laat jij er een paar barsten? Het liefst als er iemand naast staat die je niet mag. Zelf even achteruit.', done: 'En? Hoe roken ze? Naar oude sokken? Dat dacht ik al. Schrijf ik op.', goals: [{ type: 'barst', land: 'zwam', n: 8, label: 'Laat stuifzwammen barsten' }], reward: { xp: 1.2, gold: 7, item: { type: 'amulet', rarity: 'zeldzaam' }, potions: 3 } },
  },
  pets: { harm: { name: 'Harm', from: 'zwam', model: H({ skin: PALE, cloth: '#7a5a3a', hat: 'zwam', hatColor: '#d0466c', nose: true, scale: 0.42 }) } },
};
