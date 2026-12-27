// De gebieden van het eiland, van makkelijk naar levensgevaarlijk.
// deg = richting vanaf het dorp (0 = oost, 90 = noord). mobs = { soort: gewicht }.
import { polar } from '../core/util.js';
import { HOME, ISLES, landOf } from '../isles/index.js';

export const ZONES = {
  weide: {
    name: 'Groene Weide', levels: [1, 4], deg: null, map: '#74b84e', fog: '#bfe0f2', sky: '#4f9fe8',
    mobs: { slijm: 4, wolf: 3, goblin: 3, goblinschutter: 1.5, everzwijn: 1.5, wesp: 1.5 }, night: { skelet: 1, skeletkrijger: 2 },
    animals: ['schaap', 'koe', 'kip', 'konijn', 'hert'],
    dungeon: { name: 'Goblingrot', levels: [4, 5], boss: 'goblinkoning', bossLevel: 6, ...polar(248, 80), theme: 'cave', wall: '#7a6650', floor: '#5a4c3e', light: '#ffb060', mobs: { goblin: 4, goblinschutter: 2, bomgoblin: 1.5, slijm: 1 } },
  },
  bos: {
    name: 'Duisterwoud', levels: [6, 10], deg: 210, map: '#3a6a33', fog: '#7d9c8a', sky: '#4a86a8',
    mobs: { spin: 3, skelet: 1.5, ent: 2, beer: 2, wolf: 1.5, druide: 1 }, night: { dwaallicht: 3, skeletkrijger: 2 },
    animals: ['hert', 'konijn'],
    dungeon: { name: 'Spinnennest', levels: [9, 10], boss: 'spinnenkoningin', bossLevel: 11, ...polar(210, 268), theme: 'nest', wall: '#4a4058', floor: '#3a3244', light: '#b98aff', mobs: { spin: 5, skelet: 1.5, skeletkrijger: 1.5, dwaallicht: 1 } },
  },
  moeras: {
    name: 'Rottemoeras', levels: [10, 14], deg: 270, map: '#5f6b3a', fog: '#8a9a72', sky: '#7a9080',
    mobs: { kikker: 3, zompie: 2.5, heks: 1.5, krokodil: 2, mug: 2 }, night: { dwaallicht: 3, zompie: 2 },
    animals: ['krab'],
    dungeon: { name: 'Verzonken Tempel', levels: [13, 14], boss: 'moerasmoeder', bossLevel: 15, ...polar(270, 268), theme: 'temple', wall: '#5f7050', floor: '#46523c', light: '#9be88a', mobs: { zompie: 3, kikker: 3, heks: 1.5, mug: 1.5 } },
  },
  woestijn: {
    name: 'Zinderzand', levels: [14, 18], deg: 330, map: '#dcbf77', fog: '#f2dcae', sky: '#5fa8e0',
    mobs: { schorpioen: 3, mummie: 2, zandmagier: 1.5, cobra: 2, zandworm: 1.5, bandiet: 2 }, night: { mummie: 3 },
    animals: ['kameel'],
    dungeon: { name: 'Vergeten Tombe', levels: [17, 18], boss: 'farao', bossLevel: 19, ...polar(330, 268), theme: 'tomb', wall: '#c09a58', floor: '#8f7548', light: '#ffd070', mobs: { mummie: 4, zandmagier: 2, schorpioen: 2, cobra: 1 } },
  },
  sneeuw: {
    name: 'Vorsttoppen', levels: [18, 22], deg: 30, map: '#e4eef6', fog: '#d8e6f2', sky: '#7ab0e0',
    mobs: { ijswolf: 3, yeti: 2, ijsmagier: 1.5, vorstkrijger: 2, harpij: 2, ijsgolem: 1.5 }, night: { ijswolf: 3 },
    animals: ['pinguin', 'konijn'],
    dungeon: { name: 'IJskathedraal', levels: [21, 22], boss: 'ijskoningin', bossLevel: 23, ...polar(30, 268), theme: 'ice', wall: '#8fb8d8', floor: '#6f94b4', light: '#a8e0ff', mobs: { vorstkrijger: 3, ijsmagier: 2, ijsgolem: 1.5, ijswolf: 2 } },
  },
  vulkaan: {
    name: 'Asvlakte', levels: [22, 26], deg: 90, map: '#5a3f3c', fog: '#7a4a40', sky: '#6a4048',
    mobs: { duivel: 3, golem: 2, vuurmagier: 1.5, hellehond: 2.5, magmaslijm: 2, vuurgeest: 1.5 }, night: { duivel: 3 },
    animals: [],
    dungeon: { name: 'Vuurburcht', levels: [25, 26], boss: 'vuurdraak', bossLevel: 27, ...polar(90, 268), theme: 'fire', wall: '#5a3634', floor: '#3a2a2c', light: '#ff8a3e', mobs: { duivel: 4, vuurmagier: 2, golem: 1.5, magmaslijm: 1.5, hellehond: 1.5 } },
  },
  schaduw: {
    name: 'Schaduwvelden', levels: [26, 30], deg: 150, map: '#4a3a66', fog: '#54427a', sky: '#38285e',
    mobs: { ridder: 3, oog: 2, sluiper: 2, necromant: 1.2, nachtmerrie: 2, schim: 2 }, night: { schim: 3 },
    animals: [],
    dungeon: { name: 'Troon van het Duister', levels: [29, 30], boss: 'schaduwkoning', bossLevel: 32, ...polar(150, 268), theme: 'shadow', wall: '#4a3a68', floor: '#2e2444', light: '#c56bff', needs: 6, mobs: { ridder: 4, sluiper: 2, necromant: 1.2, oog: 1.5, schim: 1.5 } },
  },
};
for (const i of ISLES) ZONES[i.id] = i.zone;
export const ZONE_IDS = Object.keys(ZONES);
/** De volgorde van het verhaal in Duisterdal zelf. */
export const STORY = ['weide', 'bos', 'moeras', 'woestijn', 'sneeuw', 'vulkaan', 'schaduw'];

/** Kampen met een reissteen, een handelaar en iemand met opdrachten. */
export const OUTPOSTS = Object.fromEntries(STORY.filter((z) => z !== 'weide').map((z) => [z, { zone: z, ...polar(ZONES[z].deg, 138) }]));
OUTPOSTS.bos.name = 'Jagerskamp';
OUTPOSTS.moeras.name = 'Paaldorp';
OUTPOSTS.woestijn.name = 'Karavaankamp';
OUTPOSTS.sneeuw.name = 'Berghut';
OUTPOSTS.vulkaan.name = 'Askamp';
OUTPOSTS.schaduw.name = 'Laatste Wacht';
/** Alle gebieden, van licht naar zwaar: eerst thuis, dan de eilanden over zee. */
export const WORLD = [...STORY, ...ISLES.map((i) => i.id)];
for (const i of ISLES) OUTPOSTS[i.id] = { zone: i.id, ...i.camp };
/** Wat elk groot vuur dat over zee weer brandt je voor altijd geeft, in procenten. */
export const FIRE = { hpPct: 2, dmgPct: 2 };
/** De gebieden waar je nu heen kunt: heel Duisterdal, en elk eiland waar je al voet aan wal zette. */
export const reached = (p) => WORLD.filter((z) => landOf(z) !== z || p.visited.includes(z));
/** Hoeveel er in een lijst van gebieden bij Duisterdal zelf horen. */
export const atHome = (list) => list.filter((z) => STORY.includes(z)).length;
/** De runenstenen die je op één eiland vond. Thuis hebben ze een nummer, over zee staat de naam van het eiland ervoor. */
export const runesOf = (p, land = HOME) => p.runes.filter((r) => (land === HOME ? typeof r === 'number' : String(r).startsWith(land)));
