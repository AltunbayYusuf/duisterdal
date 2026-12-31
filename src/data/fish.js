// Vissen, hengels, ingrediënten en recepten.
// in = waar je de vis vangt, w = hoe vaak, cm = kleinste en grootste maat, pull = hoe hard ze trekt (0 tot 1).
// look: l lengte, h hoogte, body/fin/belly kleuren, stripe, glow, whisker, horn, eel (slangachtig), sword, lamp.
export const FISH = {
  // Groene Weide
  voorn: { name: 'Blankvoorn', in: ['weide'], w: 46, rare: 0, cm: [12, 32], price: 6, pull: 0.12, look: { l: 0.7, h: 0.3, body: '#c8d4dc', fin: '#e0643a', belly: '#f2f6f8' } },
  baars: { name: 'Baars', in: ['weide', 'bos'], w: 30, rare: 0, cm: [18, 48], price: 10, pull: 0.25, look: { l: 0.75, h: 0.36, body: '#7a9a4a', fin: '#e8602e', belly: '#e0e0b8', stripe: '#3f5a2a' } },
  snoek: { name: 'Snoek', in: ['weide'], w: 13, rare: 1, cm: [50, 128], price: 30, pull: 0.55, look: { l: 1.35, h: 0.28, body: '#5f7a3a', fin: '#8a9a4a', belly: '#d8dca8', stripe: '#b8c070' } },
  goudkarper: { name: 'Gouden karper', in: ['weide'], w: 3.5, rare: 2, cm: [40, 92], price: 135, pull: 0.72, look: { l: 0.95, h: 0.46, body: '#ffc02e', fin: '#ff8a2e', belly: '#fff0a0', glow: 0.5 } },
  // Duisterwoud
  paling: { name: 'Paling', in: ['bos', 'moeras'], w: 26, rare: 0, cm: [35, 110], price: 17, pull: 0.38, look: { l: 1.5, h: 0.16, body: '#4a4a3a', fin: '#3a3a2c', belly: '#c8c090', eel: true } },
  schemervoorn: { name: 'Schemervoorn', in: ['bos'], w: 34, rare: 0, cm: [15, 40], price: 14, pull: 0.25, look: { l: 0.72, h: 0.3, body: '#6a5a9a', fin: '#b98aff', belly: '#c8b8e8' } },
  heksenmeerval: { name: 'Heksenmeerval', in: ['bos'], w: 7, rare: 2, cm: [70, 180], price: 110, pull: 0.68, look: { l: 1.4, h: 0.4, body: '#3a2f4a', fin: '#7a4fb8', belly: '#a898c0', whisker: true, glow: 0.2 } },
  // Rottemoeras
  modderkruiper: { name: 'Modderkruiper', in: ['moeras'], w: 38, rare: 0, cm: [10, 30], price: 13, pull: 0.15, look: { l: 0.8, h: 0.2, body: '#8a7a4a', fin: '#6a5a34', belly: '#d8c890', whisker: true } },
  meerval: { name: 'Grote meerval', in: ['moeras'], w: 14, rare: 1, cm: [80, 230], price: 50, pull: 0.62, look: { l: 1.5, h: 0.42, body: '#4a5a4a', fin: '#38463a', belly: '#c8ccb0', whisker: true } },
  kwakvis: { name: 'Kwakvis', in: ['moeras'], w: 4, rare: 2, cm: [25, 60], price: 160, pull: 0.6, look: { l: 0.8, h: 0.5, body: '#7ae04a', fin: '#ffcf3e', belly: '#e8ffb8', glow: 0.35, horn: true } },
  // Zinderzand
  zandgrondel: { name: 'Zandgrondel', in: ['woestijn'], w: 44, rare: 0, cm: [10, 28], price: 18, pull: 0.2, look: { l: 0.7, h: 0.24, body: '#d8b070', fin: '#b08a4a', belly: '#f4e4b8' } },
  zonnevis: { name: 'Zonnevis', in: ['woestijn'], w: 20, rare: 1, cm: [25, 70], price: 55, pull: 0.45, look: { l: 0.75, h: 0.62, body: '#ffb02e', fin: '#ff6a2e', belly: '#fff0b0', glow: 0.25 } },
  faraovis: { name: 'Vis van de Farao', in: ['woestijn'], w: 4, rare: 2, cm: [40, 100], price: 195, pull: 0.75, look: { l: 1.05, h: 0.44, body: '#2f8fd0', fin: '#ffcf3e', belly: '#e8f4ff', stripe: '#ffcf3e', horn: true } },
  // Vorsttoppen
  ijsforel: { name: 'IJsforel', in: ['sneeuw'], w: 42, rare: 0, cm: [20, 55], price: 20, pull: 0.35, look: { l: 0.95, h: 0.3, body: '#a8d8f0', fin: '#6fb0e0', belly: '#ffffff' } },
  zalm: { name: 'Bergzalm', in: ['sneeuw', 'bos'], w: 14, rare: 1, cm: [50, 120], price: 50, pull: 0.55, look: { l: 1.15, h: 0.36, body: '#e8805a', fin: '#b0502e', belly: '#f8d8c8', stripe: '#c0603a' } },
  kristalforel: { name: 'Kristalforel', in: ['sneeuw'], w: 5, rare: 2, cm: [30, 80], price: 230, pull: 0.74, look: { l: 0.95, h: 0.34, body: '#8fe8ff', fin: '#ffffff', belly: '#dff8ff', glow: 0.5 } },
  // Asvlakte: alleen met een magmahengel
  lavagrondel: { name: 'Lavagrondel', in: ['lava'], w: 44, rare: 0, cm: [15, 45], price: 40, pull: 0.4, look: { l: 0.75, h: 0.3, body: '#5a3a32', fin: '#ff7a1f', belly: '#ffb05a', glow: 0.3 } },
  vuurkoi: { name: 'Vuurkoi', in: ['lava'], w: 20, rare: 1, cm: [35, 90], price: 105, pull: 0.6, look: { l: 1, h: 0.42, body: '#ff5a1f', fin: '#ffcf3e', belly: '#ffe8b0', stripe: '#3a1a12', glow: 0.8 } },
  magmameerval: { name: 'Magmameerval', in: ['lava'], w: 5, rare: 2, cm: [90, 260], price: 340, pull: 0.85, look: { l: 1.6, h: 0.5, body: '#3a2420', fin: '#ff4a1f', belly: '#ff9a3e', whisker: true, glow: 0.6 } },
  // Schaduwvelden
  schimvis: { name: 'Schimvis', in: ['schaduw'], w: 42, rare: 0, cm: [20, 60], price: 40, pull: 0.42, look: { l: 0.95, h: 0.3, body: '#4a3a6a', fin: '#8a6ac0', belly: '#b8a8d8', glow: 0.25 } },
  oogvis: { name: 'Oogvis', in: ['schaduw'], w: 18, rare: 1, cm: [20, 50], price: 100, pull: 0.62, look: { l: 0.7, h: 0.56, body: '#e8d8f4', fin: '#c56bff', belly: '#ffffff', eye: '#ff3a6a', glow: 0.3 } },
  leegtevis: { name: 'Vis uit de Leegte', in: ['schaduw'], w: 4, rare: 2, cm: [60, 150], price: 360, pull: 0.88, look: { l: 1.3, h: 0.42, body: '#120c20', fin: '#c56bff', belly: '#2a1f3d', stripe: '#c56bff', glow: 0.8, horn: true } },
  // Zee
  makreel: { name: 'Makreel', in: ['zee'], w: 42, rare: 0, cm: [20, 50], price: 15, pull: 0.3, look: { l: 0.95, h: 0.28, body: '#3f7a9a', fin: '#2a5a7a', belly: '#e8f0f4', stripe: '#1f3f5a' } },
  zeebaars: { name: 'Zeebaars', in: ['zee'], w: 26, rare: 0, cm: [30, 90], price: 25, pull: 0.45, look: { l: 1, h: 0.36, body: '#8a9aa8', fin: '#5a6a78', belly: '#f0f4f8' } },
  tonijn: { name: 'Blauwe tonijn', in: ['zee'], w: 11, rare: 1, cm: [90, 260], price: 90, pull: 0.74, look: { l: 1.4, h: 0.54, body: '#2a4a8a', fin: '#ffcf3e', belly: '#d8e4f0' } },
  zwaardvis: { name: 'Zwaardvis', in: ['zee'], w: 5, rare: 2, cm: [150, 380], price: 250, pull: 0.86, look: { l: 1.6, h: 0.42, body: '#5a6ab0', fin: '#3a4a8a', belly: '#e0e8f8', sword: true } },
  lantaarnvis: { name: 'Lantaarnvis', in: ['zee'], w: 6, rare: 2, night: true, cm: [30, 90], price: 230, pull: 0.66, look: { l: 0.85, h: 0.6, body: '#2a2f4a', fin: '#4a5a8a', belly: '#6a7ab0', eye: '#ffe95a', lamp: true, glow: 0.15 } },
  // Boven het Wolkenrijk gooi je je lijn over de rand
  pluisvis: { name: 'Pluisvis', in: ['wolken'], w: 40, rare: 0, cm: [15, 45], price: 60, pull: 0.36, look: { l: 0.7, h: 0.5, body: '#f4f8ff', fin: '#b8d0f0', belly: '#ffffff' } },
  regenboogforel: { name: 'Echte regenboogforel', in: ['wolken'], w: 24, rare: 1, cm: [30, 80], price: 130, pull: 0.58, look: { l: 1, h: 0.32, body: '#6ab8ff', fin: '#ff6a8a', belly: '#ffe95a', stripe: '#7ae08a', glow: 0.25 } },
  donderpaling: { name: 'Donderpaling', in: ['wolken'], w: 14, rare: 1, cm: [70, 210], price: 160, pull: 0.72, look: { l: 1.6, h: 0.16, body: '#4a4f7a', fin: '#ffe24a', belly: '#c8ccf0', eel: true, glow: 0.35 } },
  zeppelinvis: { name: 'Zeppelinvis', in: ['wolken'], w: 5, rare: 2, cm: [180, 420], price: 390, pull: 0.86, look: { l: 1.5, h: 0.62, body: '#e8584a', fin: '#fff2dc', belly: '#f4e0b8', stripe: '#fff2dc' } },
  // Boven het Verdronken Rijk woont alles wat groot, oud of eigenwijs is
  blikvis: { name: 'Sardientje in blik', in: ['diepzee'], w: 38, rare: 0, cm: [8, 14], price: 75, pull: 0.3, look: { l: 0.6, h: 0.34, body: '#c8d0dc', fin: '#e8404a', belly: '#f0f4f8', stripe: '#ffd04a' } },
  hengelvis: { name: 'Hengelvis (hij vist terug)', in: ['diepzee'], w: 22, rare: 1, cm: [40, 110], price: 160, pull: 0.66, look: { l: 0.9, h: 0.66, body: '#6a3a4a', fin: '#4a2a3a', belly: '#b88a8a', eye: '#ffffff', lamp: true, glow: 0.2 } },
  rozekoi: { name: 'Keizerlijke koi', in: ['diepzee'], w: 14, rare: 1, cm: [50, 120], price: 190, pull: 0.7, look: { l: 1.1, h: 0.42, body: '#ffffff', fin: '#ff8ab8', belly: '#ffffff', stripe: '#ff5a5a' } },
  reuzenpaling: { name: 'Sidderaal van de Achtste', in: ['diepzee'], w: 5, rare: 2, cm: [220, 480], price: 460, pull: 0.88, look: { l: 1.8, h: 0.18, body: '#3a4a2a', fin: '#ffe24a', belly: '#d8e08a', eel: true, glow: 0.5 } },
  // De drie waar de verhalen over gaan
  oudesnoek: { name: 'Oude Koning Snoek', in: ['weide'], w: 0.6, rare: 3, cm: [160, 210], price: 1050, pull: 0.92, look: { l: 1.7, h: 0.4, body: '#3f5a2a', fin: '#ffcf3e', belly: '#e8e0a0', stripe: '#ffe08a', horn: true, glow: 0.3 } },
  inktvis: { name: 'Inktvis (helemaal van inkt)', in: ['inkt'], w: 38, rare: 0, cm: [20, 60], price: 90, pull: 0.4, look: { l: 0.9, h: 0.4, body: '#1f2a5a', fin: '#2f4ac8', belly: '#5a7ae8' } },
  vloeivis: { name: 'Vloeivis', in: ['inkt'], w: 22, rare: 1, cm: [30, 80], price: 190, pull: 0.62, look: { l: 0.8, h: 0.7, body: '#f4b8c8', fin: '#e88aa8', belly: '#fbe4ea', stripe: '#3a4a9a' } },
  vulpenvis: { name: 'Vulpenvis', in: ['inkt'], w: 14, rare: 1, cm: [60, 160], price: 230, pull: 0.74, look: { l: 1.5, h: 0.3, body: '#8a2030', fin: '#e8b84a', belly: '#e8b84a', sword: true } },
  schetswalvis: { name: 'Walvis in potlood (nog niet af)', in: ['inkt'], w: 5, rare: 2, cm: [300, 900], price: 540, pull: 0.9, look: { l: 1.7, h: 0.7, body: '#f4f0e4', fin: '#3a3850', belly: '#ffffff', stripe: '#3a3850' } },
  maanvis: { name: 'Maanvis', in: ['zee'], w: 1.6, rare: 3, night: true, cm: [120, 300], price: 1540, pull: 0.94, look: { l: 1.1, h: 1.05, body: '#dfe8ff', fin: '#8fb0ff', belly: '#ffffff', glow: 0.45 } },
  sterrensteur: { name: 'Sterrensteur', in: ['sneeuw', 'schaduw'], w: 0.9, rare: 3, night: true, cm: [150, 280], price: 1820, pull: 0.95, look: { l: 1.8, h: 0.36, body: '#1f2a5a', fin: '#ffe95a', belly: '#8fa8ff', stripe: '#ffe95a', glow: 0.9 } },
};
export const RARE = [['Gewoon', '#ffffff'], ['Zeldzaam', '#5fa8ff'], ['Episch', '#c56bff'], ['Legendarisch', '#ff9a2e']];

/** Hengels: hoe hoger, hoe trager de lijn spant. */
export const RODS = [
  null,
  { name: 'Wilgentak', slack: 1, color: '#8a6a3a', text: 'Van Teun gekregen. Buigt meer dan goed is.' },
  { name: 'Bamboehengel', slack: 1.16, color: '#c9a84a', price: 700, level: 7, text: 'De lijn houdt het een stuk langer vol en vissen bijten sneller.' },
  { name: 'Magmahengel', slack: 1.36, color: '#ff6a2e', price: 5200, level: 20, text: 'Gesmeed in de Vuurburcht. Hiermee kun je zelfs in lava vissen.' },
];

export const GOODS = { vlees: { name: 'Vlees', from: 'Van dieren in het wild' }, kruid: { name: 'Geurkruid', from: 'Groeit overal op het eiland, zoek de lichtjes' } };

/** Leven per seconde van een maaltijd: genoeg om op elk level te merken. */
const soak = (L) => 2 + Math.round(L * 0.15 + L * L * 0.02);
/** Recepten. need: vis = eender welke vis, anders een soort of een ingrediënt. Een gerecht werkt 20 minuten. */
export const RECIPES = {
  gebakken: { name: 'Gebakken visje', need: { vis: 1 }, text: (L) => `+${soak(L)} leven per seconde`, bonus: (L) => ({ regen: soak(L) }), color: '#e8b85a' },
  visstoof: { name: 'Visstoof', need: { vis: 2, kruid: 1 }, text: (L) => `+18% leven en ${Math.round(soak(L) / 2)} leven per seconde`, bonus: (L) => ({ hpPct: 18, regen: Math.round(soak(L) / 2) }), color: '#c9602e' },
  kruidenbout: { name: 'Kruidenbout', need: { vlees: 2, kruid: 1 }, text: () => '+11% schade', bonus: () => ({ dmgPct: 11 }), color: '#a8482e' },
  jagersspies: { name: 'Jagersspies', need: { vlees: 1, vis: 1 }, text: () => '+9% aanvalssnelheid en +4% kritieke kans', bonus: () => ({ haste: 9, crit: 4 }), color: '#c98f4a' },
  palingsoep: { name: 'Palingsoep', need: { paling: 1, kruid: 2 }, text: () => '+10% loopsnelheid en +5% kans om te ontwijken', bonus: () => ({ speed: 10, dodge: 5 }), color: '#7a8a4a' },
  zalmmoot: { name: 'Gerookte zalmmoot', need: { zalm: 1, kruid: 1 }, text: () => '+18% XP', bonus: () => ({ xp: 18 }), color: '#e8805a' },
  karperpastei: { name: 'Pastei van gouden karper', need: { goudkarper: 1, vlees: 1 }, text: () => '+45% goud en +45% betere buit', bonus: () => ({ gold: 45, magic: 45 }), color: '#ffcf3e' },
  ijstartaar: { name: 'IJstartaar', need: { ijsforel: 2, kruid: 1 }, text: () => '+22% pantser en 5% minder schade krijgen', bonus: () => ({ armorPct: 22, takenPct: 5 }), color: '#8fdcff' },
  zonnesalade: { name: 'Zonnesalade', need: { zonnevis: 1, kruid: 2 }, text: () => '+60% manaherstel en 8% kortere afkoeltijd', bonus: () => ({ manaPct: 60, cdr: 8 }), color: '#ffb02e' },
  vuurkoi: { name: 'Koi uit de vlammen', need: { vuurkoi: 1, vlees: 1 }, text: () => '+18% schade van vaardigheden en +30% brandschade', bonus: () => ({ spell: 18, burn: 30 }), color: '#ff5a1f' },
  schimmensoep: { name: 'Schimmensoep', need: { schimvis: 2, kruid: 2 }, text: () => '+8% kritieke kans en +30% kritieke schade', bonus: () => ({ crit: 8, critdmg: 30 }), color: '#8a6ac0' },
  koningsmaal: { name: 'Koningsmaal', need: { tonijn: 1, vlees: 2, kruid: 3 }, text: () => '+8% schade, +14% leven, +12% XP en 2% levensdiefstal', bonus: () => ({ dmgPct: 8, hpPct: 14, xp: 12, leech: 2 }), color: '#ffe08a' },
};
export const DISH_TIME = 1200;
