// Vijanden, dieren en bazen.
// hp en dmg zijn factoren op de basiswaarden van het level. `ai` beschrijft het gedrag:
//   shot = schiet, fly = vliegt op die hoogte, charge = stormt, leap = springt naar je toe,
//   hit = effect bij een klap, split = splitst bij de dood, explode = blaast zichzelf op,
//   heal = geneest vrienden, summon = roept hulp, blink = teleporteert, burrow = graaft zich in,
//   shield = schild vooraan, dodge = springt opzij, pack = valt in groep aan.
import { all } from '../isles/index.js';

const H = (o) => ({ kind: 'humanoid', ...o });

export const MOBS = {
  // Groene Weide
  slijm: { name: 'Slijm', hp: 0.75, dmg: 0.75, speed: 2.8, range: 1.6, sound: 'blub', model: { kind: 'slime', skin: '#58c94c' }, ai: { hop: true } },
  wolf: { name: 'Wolf', hp: 0.8, dmg: 0.9, speed: 5.2, range: 1.8, sound: 'growl', model: { kind: 'beast', look: 'wolf', skin: '#8b8f99', cloth: '#5f636e' }, ai: { pack: true, leap: { cd: 5, range: 7 } } },
  goblin: { name: 'Goblin', hp: 0.95, dmg: 1, speed: 3.8, range: 1.9, sound: 'gob', model: H({ skin: '#6fae3d', cloth: '#7a4a28', scale: 0.8, weapon: 'zwaard', ears: true }) },
  goblinschutter: { name: 'Goblinschutter', hp: 0.65, dmg: 0.8, speed: 3.4, range: 15, sound: 'gob', model: H({ skin: '#7dbb45', cloth: '#8a7a35', scale: 0.76, weapon: 'boog', ears: true, hood: true }), ai: { shot: { color: '#e8dcc0', speed: 17, arrow: true } } },
  bomgoblin: { name: 'Bomgoblin', hp: 0.6, dmg: 1.7, speed: 4.8, range: 2.2, sound: 'gob', model: H({ skin: '#8fc04a', cloth: '#b5402a', scale: 0.78, ears: true, bomb: true }), ai: { explode: 3.4 } },
  everzwijn: { name: 'Everzwijn', hp: 1.25, dmg: 1.05, speed: 3.6, range: 1.9, sound: 'grunt', model: { kind: 'beast', look: 'boar', skin: '#6b4a34', cloth: '#3f2a1c' }, ai: { charge: { cd: 6, speed: 13, time: 0.8 } } },
  wesp: { name: 'Reuzenwesp', hp: 0.5, dmg: 0.7, speed: 5.6, range: 1.7, sound: 'buzz', model: { kind: 'flyer', look: 'wasp', skin: '#f0b429', cloth: '#2a1d12' }, ai: { fly: 1.5, hit: 'poison' } },
  // Duisterwoud
  spin: { name: 'Bosspin', hp: 0.8, dmg: 1, speed: 4.8, range: 1.9, sound: 'hiss', model: { kind: 'spider', skin: '#33283f', cloth: '#c23b5a' }, ai: { hit: 'slow', leap: { cd: 6, range: 7 } } },
  skelet: { name: 'Skeletschutter', hp: 0.7, dmg: 0.85, speed: 3, range: 17, sound: 'rattle', model: H({ skin: '#ded9c4', cloth: '#6b6552', scale: 0.98, weapon: 'boog', bones: true }), ai: { shot: { color: '#e8e4d0', speed: 20, arrow: true } } },
  skeletkrijger: { name: 'Skeletkrijger', hp: 0.95, dmg: 1.05, speed: 3.7, range: 2.1, sound: 'rattle', model: H({ skin: '#ded9c4', cloth: '#574a3a', weapon: 'zwaard', shield: '#6b4a2b', bones: true, helm: '#6f7680' }), ai: { shield: true } },
  ent: { name: 'Boomwachter', hp: 1.8, dmg: 1.3, speed: 2.4, range: 2.6, sound: 'creak', model: { kind: 'treant', skin: '#6b4a2b', cloth: '#3e7a35', scale: 1.2 } },
  beer: { name: 'Bruine Beer', hp: 1.6, dmg: 1.3, speed: 4.4, range: 2.3, sound: 'roar', model: { kind: 'beast', look: 'bear', skin: '#6b4527', cloth: '#4a2e18', scale: 1.35 }, ai: { charge: { cd: 8, speed: 11, time: 0.7 } } },
  dwaallicht: { name: 'Dwaallicht', hp: 0.55, dmg: 0.9, speed: 3.6, range: 13, sound: 'ghost', model: { kind: 'wisp', skin: '#7affd8' }, ai: { fly: 1.3, shot: { color: '#7affd8', speed: 10, homing: true } } },
  druide: { name: 'Gevallen Druïde', hp: 0.8, dmg: 0.8, speed: 3, range: 13, sound: 'chant', model: H({ skin: '#c9a37a', cloth: '#3f5a2a', hood: true, weapon: 'staf', robe: true, beard: '#d8d2c0' }), ai: { shot: { color: '#9be05a', speed: 12, hit: 'poison' }, heal: true } },
  // Rottemoeras
  kikker: { name: 'Gifkikker', hp: 0.8, dmg: 0.95, speed: 3.4, range: 1.9, sound: 'frog', model: { kind: 'frog', skin: '#4aa35a', cloth: '#e8d23e' }, ai: { leap: { cd: 3, range: 9 }, hit: 'poison' } },
  zompie: { name: 'Veenlijk', hp: 1.6, dmg: 1.15, speed: 2.3, range: 2, sound: 'moan', model: H({ skin: '#6f8a5f', cloth: '#4a4a35', eyes: '#d8ff6a', slouch: true }), ai: { hit: 'poison' } },
  heks: { name: 'Moerasheks', hp: 0.8, dmg: 1, speed: 3.2, range: 14, sound: 'cackle', model: H({ skin: '#8fae7a', cloth: '#4a2f5e', hat: true, weapon: 'staf', robe: true, nose: true }), ai: { shot: { color: '#b05ce0', speed: 13, hit: 'poison' }, pool: 'poison' } },
  krokodil: { name: 'Krokodil', hp: 1.6, dmg: 1.45, speed: 3.4, range: 2.4, sound: 'roar', model: { kind: 'croc', skin: '#4f6b3a', cloth: '#8fa05f' }, ai: { charge: { cd: 5, speed: 14, time: 0.5 } } },
  mug: { name: 'Bloedmug', hp: 0.45, dmg: 0.7, speed: 6, range: 1.7, sound: 'buzz', model: { kind: 'flyer', look: 'mosquito', skin: '#5a4a4a', cloth: '#c2283a' }, ai: { fly: 1.6, leech: true, pack: true } },
  // Zinderzand
  schorpioen: { name: 'Schorpioen', hp: 1, dmg: 1.1, speed: 4.6, range: 2.1, sound: 'hiss', model: { kind: 'spider', look: 'scorpion', skin: '#b0702c', cloth: '#5e2f12', scale: 1.2 }, ai: { hit: 'poison' } },
  mummie: { name: 'Mummie', hp: 1.45, dmg: 1.1, speed: 2.9, range: 2, sound: 'moan', model: H({ skin: '#d8c89a', cloth: '#bfae7c', wraps: true, eyes: '#7affd8' }), ai: { hit: 'slow' } },
  zandmagier: { name: 'Zandmagiër', hp: 0.8, dmg: 1.05, speed: 3, range: 15, sound: 'chant', model: H({ skin: '#8a5a3a', cloth: '#d99a2b', weapon: 'staf', hood: true, robe: true }), ai: { shot: { color: '#ffd23e', speed: 14, count: 3 } } },
  cobra: { name: 'Koningscobra', hp: 0.85, dmg: 1.1, speed: 3.6, range: 11, sound: 'hiss', model: { kind: 'snake', skin: '#c9a23e', cloth: '#5e3a1c' }, ai: { shot: { color: '#9be05a', speed: 15, hit: 'poison' } } },
  zandworm: { name: 'Zandworm', hp: 1.5, dmg: 1.5, speed: 5, range: 2.6, sound: 'roar', model: { kind: 'worm', skin: '#c98f5a', cloth: '#7a3a2a' }, ai: { burrow: true } },
  bandiet: { name: 'Woestijnbandiet', hp: 0.95, dmg: 1.15, speed: 4.8, range: 2, sound: 'grunt', model: H({ skin: '#a8703f', cloth: '#7a2e2a', mask: '#e8dcc0', weapon: 'dolk', cape: '#4a2018' }), ai: { dodge: true } },
  // Vorsttoppen
  ijswolf: { name: 'IJswolf', hp: 0.85, dmg: 1, speed: 5.6, range: 1.9, sound: 'growl', model: { kind: 'beast', look: 'wolf', skin: '#cfe4f2', cloth: '#7fa8c9', eyes: '#4fd0ff', scale: 1.15 }, ai: { pack: true, leap: { cd: 5, range: 8 } } },
  yeti: { name: 'Yeti', hp: 1.8, dmg: 1.4, speed: 3.8, range: 2.6, sound: 'roar', model: H({ skin: '#8fb4d0', cloth: '#eef6fb', legs: '#dfeaf2', boots: '#b8cddb', scale: 1.4, bulky: true, fur: true, horns: true }), ai: { leap: { cd: 6, range: 10, slam: 3 } } },
  ijsmagier: { name: 'IJsmagiër', hp: 0.8, dmg: 1.05, speed: 3.1, range: 16, sound: 'chant', model: H({ skin: '#b8d4e8', cloth: '#3f6fa8', weapon: 'staf', hood: true, robe: true, eyes: '#8fe8ff' }), ai: { shot: { color: '#8fe8ff', speed: 14, hit: 'slow' }, blink: true } },
  vorstkrijger: { name: 'Vorstkrijger', hp: 1.3, dmg: 1.2, speed: 3.6, range: 2.2, sound: 'grunt', model: H({ skin: '#9fc0d8', cloth: '#4a5f78', plate: '#a8d8f0', helm: '#c8e8f8', weapon: 'bijl', shield: '#6fa8cc', beard: '#e8f4fb' }), ai: { shield: true, hit: 'slow' } },
  harpij: { name: 'Harpij', hp: 0.75, dmg: 1.1, speed: 6, range: 2, sound: 'screech', model: { kind: 'flyer', look: 'harpy', skin: '#d8b8a0', cloth: '#5f7fa8' }, ai: { fly: 2.6, swoop: true } },
  ijsgolem: { name: 'IJsgolem', hp: 2.2, dmg: 1.45, speed: 2.3, range: 2.8, sound: 'stone', model: { kind: 'golem', skin: '#a8d8f0', cloth: '#5fb8e8', glow: '#7fe8ff', scale: 1.3 }, ai: { hit: 'slow' } },
  // Asvlakte
  duivel: { name: 'Vuurduivel', hp: 1, dmg: 1.15, speed: 4.8, range: 2.1, sound: 'cackle', model: H({ skin: '#d13b22', cloth: '#5c1410', horns: true, tail: true, weapon: 'bijl', eyes: '#ffe14a' }), ai: { hit: 'burn' } },
  golem: { name: 'Lavagolem', hp: 2.2, dmg: 1.45, speed: 2.3, range: 2.8, sound: 'stone', model: { kind: 'golem', skin: '#3b3236', cloth: '#ff6a1f', glow: '#ff6a1f', scale: 1.4 }, ai: { hit: 'burn' } },
  vuurmagier: { name: 'Vuurmagiër', hp: 0.8, dmg: 1.15, speed: 3.2, range: 16, sound: 'chant', model: H({ skin: '#2e2430', cloth: '#a3201c', weapon: 'staf', hood: true, robe: true, eyes: '#ffb02e' }), ai: { shot: { color: '#ff6a1f', speed: 14, hit: 'burn', splash: 1.6 } } },
  hellehond: { name: 'Hellehond', hp: 0.95, dmg: 1.15, speed: 5.8, range: 2, sound: 'growl', model: { kind: 'beast', look: 'hound', skin: '#2a1a1c', cloth: '#ff5a1f', eyes: '#ffb02e', scale: 1.15 }, ai: { pack: true, charge: { cd: 6, speed: 15, time: 0.6 }, hit: 'burn' } },
  magmaslijm: { name: 'Magmaslijm', hp: 1.2, dmg: 1.1, speed: 3, range: 1.9, sound: 'blub', model: { kind: 'slime', skin: '#ff6a1f', glow: true, scale: 1.4 }, ai: { hop: true, split: 'magmaslijmpje', hit: 'burn' } },
  magmaslijmpje: { name: 'Klein Magmaslijm', hp: 0.4, dmg: 0.7, speed: 3.8, range: 1.5, sound: 'blub', model: { kind: 'slime', skin: '#ff8a2e', glow: true, scale: 0.75 }, ai: { hop: true, hit: 'burn' } },
  vuurgeest: { name: 'Vuurgeest', hp: 0.6, dmg: 1.6, speed: 5, range: 2, sound: 'ghost', model: { kind: 'wisp', skin: '#ff8a2e' }, ai: { fly: 1.4, explode: 3.2 } },
  // Schaduwvelden
  ridder: { name: 'Schaduwridder', hp: 1.5, dmg: 1.3, speed: 3.7, range: 2.4, sound: 'metal', model: H({ skin: '#1c1826', cloth: '#2a2440', plate: '#4a3f6e', helm: '#5a4a86', weapon: 'zwaard', shield: '#4a3f6e', cape: '#5e1f7a', eyes: '#d65cff', scale: 1.12 }), ai: { shield: true } },
  oog: { name: 'Leegteoog', hp: 0.9, dmg: 1.15, speed: 3.2, range: 17, sound: 'ghost', model: { kind: 'eye', skin: '#5e2f7a', cloth: '#d65cff' }, ai: { fly: 2.2, shot: { color: '#d65cff', speed: 16, count: 3, burst: true } } },
  sluiper: { name: 'Sluiper', hp: 0.85, dmg: 1.4, speed: 5.2, range: 2, sound: 'hiss', model: H({ skin: '#241c33', cloth: '#1a1526', hood: true, cape: '#2e2244', weapon: 'dolk', eyes: '#ff4a6a' }), ai: { blink: true, behind: true } },
  necromant: { name: 'Dodenbezweerder', hp: 1, dmg: 1.05, speed: 2.9, range: 16, sound: 'chant', model: H({ skin: '#c9c2b0', cloth: '#241a38', hood: true, robe: true, weapon: 'staf', eyes: '#7aff9a', bones: true }), ai: { shot: { color: '#7aff9a', speed: 12, homing: true }, summon: 'skeletkrijger' } },
  nachtmerrie: { name: 'Nachtmerrie', hp: 1.3, dmg: 1.35, speed: 5.8, range: 2.3, sound: 'neigh', model: { kind: 'beast', look: 'horse', skin: '#1a1526', cloth: '#8a3fd0', eyes: '#d65cff', glow: true, scale: 1.15 }, ai: { charge: { cd: 5, speed: 17, time: 0.8 } } },
  schim: { name: 'Schim', hp: 0.8, dmg: 1.2, speed: 4.4, range: 2, sound: 'ghost', model: { kind: 'wisp', look: 'shade', skin: '#6a4aa8' }, ai: { fly: 0.7, leech: true } },
  // Overal
  schatgoblin: { name: 'Schatgoblin', hp: 2.6, dmg: 0.5, speed: 6.6, range: 1.8, sound: 'gob', model: H({ skin: '#d8b83e', cloth: '#8a2f6a', scale: 0.85, ears: true, sack: true, glow: '#ffcf3e' }), ai: { flee: true } },
  ...all('mobs'),
};

/** Vreedzame dieren. Ze lopen rond, vluchten en laten vlees achter dat geneest. */
export const CRITTERS = {
  schaap: { name: 'Schaap', speed: 2.6, model: { kind: 'beast', look: 'sheep', skin: '#efe9dc', cloth: '#4a3f3a', scale: 0.9 } },
  koe: { name: 'Koe', speed: 2.2, model: { kind: 'beast', look: 'cow', skin: '#e8e0d4', cloth: '#5a3a28', scale: 1.15 } },
  kip: { name: 'Kip', speed: 3, model: { kind: 'bird', skin: '#f4f0e6', cloth: '#d8402e', scale: 0.7 } },
  hert: { name: 'Hert', speed: 7, model: { kind: 'beast', look: 'deer', skin: '#a8703f', cloth: '#e8d8bc' } },
  konijn: { name: 'Konijn', speed: 6, model: { kind: 'beast', look: 'rabbit', skin: '#b8a48a', cloth: '#efe6d8', scale: 0.5 } },
  krab: { name: 'Krab', speed: 2.8, model: { kind: 'spider', look: 'crab', skin: '#d8502e', cloth: '#f08a5a', scale: 0.45 } },
  kameel: { name: 'Kameel', speed: 3, model: { kind: 'beast', look: 'camel', skin: '#c9a06a', cloth: '#9a7040', scale: 1.3 } },
  pinguin: { name: 'Pinguïn', speed: 2.2, model: { kind: 'bird', look: 'penguin', skin: '#22283a', cloth: '#f4f4f0', scale: 0.95 } },
  ...all('critters'),
};

/**
 * Bazen in kerkers. Ze vechten in drie fases: vanaf 2/3 en vanaf 1/3 van hun leven. specials zijn aanvallen uit
 * game/bosses.js, `phase2` komt er in de tweede fase bij. Wat de kamer zelf doet, staat in game/bossroom.js.
 */
export const BOSSES = {
  goblinkoning: { name: 'Goblinkoning Grom', hp: 21, dmg: 1.65, speed: 3.5, range: 3.4, minion: 'goblin', shot: '#9be05a', sound: 'roar', specials: ['slam', 'summon', 'shock'], phase2: ['bombs'], line: 'Wie durft er in MIJN grot te komen?!', model: H({ skin: '#5c9a30', cloth: '#a3201c', scale: 1.9, bulky: true, crown: true, ears: true, weapon: 'hamer', belly: true }) },
  spinnenkoningin: { name: 'Spinnenkoningin Arax', hp: 22, dmg: 1.4, speed: 4.4, range: 3.8, minion: 'spin', shot: '#d65cff', sound: 'hiss', hit: 'poison', specials: ['ring', 'summon', 'charge'], phase2: ['webs', 'spiral'], line: 'Ssss... vers vlees voor mijn kinderen.', model: { kind: 'spider', skin: '#2a1f38', cloth: '#d65cff', scale: 2.7, queen: true } },
  moerasmoeder: { name: 'Moerasmoeder Slibora', hp: 23, dmg: 1.35, speed: 3.2, range: 4, minion: 'kikker', shot: '#9be05a', sound: 'frog', hit: 'poison', specials: ['leap', 'pools', 'summon'], phase2: ['ring', 'shock'], line: 'KWAAAAK! Jij blijft hier. Voor altijd.', model: { kind: 'frog', skin: '#3f7a4a', cloth: '#b8e05a', scale: 3, queen: true } },
  farao: { name: 'Farao Nefkar', hp: 24, dmg: 1.4, speed: 3.4, range: 3.4, minion: 'mummie', shot: '#ffd23e', sound: 'chant', specials: ['ring', 'slam', 'summon'], phase2: ['beams', 'blink'], line: 'Drieduizend jaar heb ik geslapen. En jij maakt me wakker.', model: H({ skin: '#cdb87a', cloth: '#1f6fb0', scale: 1.8, crown: true, weapon: 'staf', plate: '#e8bd4a', cape: '#1f4f90', eyes: '#7affd8' }) },
  ijskoningin: { name: 'IJskoningin Sylva', hp: 25, dmg: 1.35, speed: 3.6, range: 3.4, minion: 'ijswolf', shot: '#8fe8ff', sound: 'screech', hit: 'slow', specials: ['spikes', 'ring', 'blink'], phase2: ['spiral', 'summon', 'nova'], line: 'Jouw hart is nog warm. Dat verhelp ik.', model: H({ skin: '#d8ecf8', cloth: '#5fa8d8', scale: 1.7, robe: true, iceCrown: true, hair: '#f4fbff', weapon: 'staf', cape: '#a8d8f0', eyes: '#4fd0ff' }) },
  vuurdraak: { name: 'Vuurdraak Ignarok', hp: 23, dmg: 1.05, speed: 4, range: 5, minion: 'duivel', shot: '#ff6a1f', sound: 'roar', hit: 'burn', specials: ['breath', 'slam', 'charge'], phase2: ['meteors', 'ring'], line: 'ROOOAAAR! Nog een hapje dat zichzelf een held noemt.', model: { kind: 'dragon', skin: '#a3281c', cloth: '#ffb02e', scale: 1.7 } },
  schaduwkoning: { name: 'Koning Morvath', hp: 32, dmg: 1.35, speed: 4.2, range: 3.8, minion: 'ridder', shot: '#d65cff', sound: 'metal', specials: ['slam', 'spiral', 'blink', 'shock'], phase2: ['beams', 'meteors', 'summon', 'charge'], line: 'Duisterdal is van mij. Dat was het altijd al.', model: H({ skin: '#1c1826', cloth: '#2a1a40', plate: '#5a2f8a', helm: '#3a2560', crown: true, weapon: 'zwaard', cape: '#8a1f5a', eyes: '#ff4a6a', scale: 2.1, bulky: true, spikes: true }) },
  ...all('bosses'),
};

/** Zeldzame reuzen in de open wereld: één per gebied. */
export const GIANTS = {
  knor: { name: 'Oude Knor', zone: 'weide', level: 5, base: 'everzwijn', hp: 6, scale: 2.1, specials: ['charge', 'shock'] },
  barg: { name: 'Oerbeer Barg', zone: 'bos', level: 10, base: 'beer', hp: 10, scale: 1.9, specials: ['slam', 'charge'] },
  krokomuil: { name: 'Krokomuil', zone: 'moeras', level: 14, base: 'krokodil', hp: 11, scale: 2.1, specials: ['charge', 'pools'] },
  sarluk: { name: 'Wormheer Sarluk', zone: 'woestijn', level: 18, base: 'zandworm', hp: 12, scale: 2, specials: ['shock', 'ring'] },
  yetikoning: { name: 'Yetikoning Hrungar', zone: 'sneeuw', level: 22, base: 'yeti', hp: 12, scale: 1.8, specials: ['leap', 'spikes'] },
  magmareus: { name: 'Magmareus Tharn', zone: 'vulkaan', level: 26, base: 'golem', hp: 13, scale: 1.9, specials: ['slam', 'meteors'] },
  alziend: { name: 'Het Alziend Oog', zone: 'schaduw', level: 30, base: 'oog', hp: 20, scale: 2.4, specials: ['spiral', 'beams'] },
  ...all('giants'),
};

/** Bijzondere eigenschappen van elites. */
export const ELITE = {
  snel: { name: 'Snelle', color: '#8fe8ff', speed: 1.35 },
  taai: { name: 'Taaie', color: '#c9c9c9', hp: 1.5 },
  vurig: { name: 'Vurige', color: '#ff7a2e', hit: 'burn', aura: true },
  ijzig: { name: 'IJzige', color: '#8fdcff', hit: 'slow' },
  giftig: { name: 'Giftige', color: '#9be05a', hit: 'poison' },
  bloedig: { name: 'Bloeddorstige', color: '#ff3a4a', leech: true },
  boos: { name: 'Woeste', color: '#ff5ad0', dmg: 1.35 },
  bom: { name: 'Explosieve', color: '#ffcf3e', bomb: true },
};
