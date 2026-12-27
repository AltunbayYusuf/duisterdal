// Jouw huis in het dorp: de muren staan er altijd, de deur en de inrichting hangen af van wat je gekocht hebt.
import * as THREE from 'three';
import { T } from '../gfx/textures.js';
import { mesh, dispose, shade } from '../gfx/build.js';
import { glowing } from '../gfx/material.js';
import { makeModel, statue } from '../gfx/models.js';
import { heroModel } from '../gfx/gear.js';
import { fishParts } from '../gfx/fishes.js';
import { FISH } from '../data/fish.js';
import { BOSSES, GIANTS, MOBS } from '../data/mobs.js';
import { PETS } from '../data/quests.js';
import { allStars, stars } from '../data/ways.js';
import { ZONES, STORY, WORLD } from '../data/zones.js';
import { ISLE, ISLES } from '../isles/index.js';
import { chestModel, herbModel } from './objects.js';
import { solidsOf } from './space.js';
import { OWN } from './buildings.js';
import { lerp } from '../core/util.js';

const WOOD = '#8a5a30', DARK = '#5a3a22', LIGHT = '#a8783e';
const BOOKS = ['#a83a2e', '#2f5a8a', '#3f7a3a', '#c9943a', '#6a3a7a', '#8a8478'];

/** Meubels als blokken, in de maten van het huis: x naar rechts, z naar de voordeur, y vanaf de vloer. */
export const FURNITURE = {
  basis: [
    // Bed met nachtkastje
    [1.5, 0.34, 2.3, -4.35, 0.2, -2.45, '#6b4526', T.PLANK], [1.4, 0.2, 2.2, -4.35, 0.46, -2.45, '#f0ece0', T.CLOTH, { c: 0 }], [1.46, 0.2, 1.5, -4.35, 0.5, -2.06, '#a8442e', T.CLOTH, { c: 0 }], [1.48, 0.06, 0.24, -4.35, 0.6, -2.8, '#f4ecd8', T.CLOTH, { c: 0 }], [0.96, 0.16, 0.42, -4.35, 0.62, -3.26, '#ffffff', T.CLOTH, { c: 0 }], [1.6, 1.1, 0.14, -4.35, 0.55, -3.62, DARK, T.PLANK],
    [0.46, 0.5, 0.46, -3.24, 0.25, -3.4, WOOD, T.PLANK], [0.09, 0.2, 0.09, -3.24, 0.6, -3.4, '#f4ecd8', T.PLAIN, { c: 0 }], [0.06, 0.09, 0.06, -3.24, 0.74, -3.4, '#ffcf5a', T.PLAIN, { glow: 2.2, c: 0 }],
    // Kleed, tafel met tekeningen, stoelen
    [3.6, 0.02, 2.6, -1.7, 0.012, 0.8, '#d8a83e', T.CARPET, { c: 0 }], [3.3, 0.03, 2.3, -1.7, 0.018, 0.8, '#7a2f3a', T.CARPET, { c: 0 }],
    [1.7, 0.1, 1, -1.9, 0.78, 0.8, LIGHT, T.PLANK, { c: 1 }], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [0.12, 0.76, 0.12, -1.9 + a * 0.72, 0.38, 0.8 + b * 0.38, DARK, T.BARK, { c: 0 }]),
    [0.8, 0.015, 0.6, -1.95, 0.84, 0.8, '#cfe0f4', T.PLAIN, { c: 0 }], [0.5, 0.017, 0.03, -1.95, 0.842, 0.7, '#4a6a9a', T.PLAIN, { c: 0 }], [0.03, 0.017, 0.3, -2.1, 0.842, 0.8, '#4a6a9a', T.PLAIN, { c: 0 }], [0.1, 0.18, 0.1, -1.3, 0.92, 0.6, '#e8bd4a', T.METAL, { c: 0 }], [0.06, 0.09, 0.06, -1.3, 1.05, 0.6, '#ffcf5a', T.PLAIN, { glow: 2.2, c: 0 }],
    ...[[-3.2, 1], [-0.6, -1]].flatMap(([x, k]) => [[0.5, 0.08, 0.5, x, 0.46, 0.8, WOOD, T.PLANK], [0.44, 0.44, 0.44, x, 0.22, 0.8, DARK, T.BARK, { c: 0 }], [0.08, 0.6, 0.5, x - k * 0.22, 0.8, 0.8, WOOD, T.PLANK, { c: 0 }]]),
    // Kroonluchter
    [0.05, 0.7, 0.05, 0, 2.85, 0.2, DARK, T.METAL, { c: 0 }], [1.1, 0.08, 0.1, 0, 2.5, 0.2, DARK, T.BARK, { c: 0 }], [0.1, 0.08, 1.1, 0, 2.5, 0.2, DARK, T.BARK, { c: 0 }], ...[[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].flatMap(([a, b]) => [[0.08, 0.16, 0.08, a, 2.62, 0.2 + b, '#f4ecd8', T.PLAIN, { c: 0 }], [0.06, 0.1, 0.06, a, 2.75, 0.2 + b, '#ffcf5a', T.PLAIN, { glow: 2.4, c: 0 }]]),
    // Schilderij en mat
    [0.05, 0.9, 1.3, 5.2, 1.7, -3, DARK, T.PLANK, { c: 0 }], [0.06, 0.74, 1.14, 5.18, 1.7, -3, '#7ab0d8', T.PLAIN, { c: 0 }], [0.07, 0.3, 1.14, 5.18, 1.48, -3, '#5f9a48', T.GRASS, { c: 0 }], [0.08, 0.34, 0.3, 5.18, 1.7, -2.9, '#8a4a3a', T.PLAIN, { c: 0 }], [1.4, 0.03, 0.8, 0, 0.018, 3.2, '#8a6a4a', T.THATCH, { c: 0 }],
  ],
  keuken: [
    [2.7, 0.9, 0.66, 3.8, 0.45, 3.4, WOOD, T.PLANK], [2.8, 0.08, 0.76, 3.8, 0.94, 3.38, '#b0aca4', T.STONE, { c: 0 }], ...[2.9, 3.8, 4.7].flatMap((x) => [[0.78, 0.66, 0.04, x, 0.46, 3.05, LIGHT, T.PLANK, { c: 0 }], [0.06, 0.06, 0.06, x + 0.26, 0.5, 3.02, '#ffcf5a', T.METAL, { c: 0 }]]),
    [0.9, 0.96, 1.1, 4.9, 0.48, 2.3, '#8a7468', T.BRICK], [1, 0.08, 1.2, 4.88, 1, 2.3, '#4a4a54', T.METAL, { c: 0 }], [0.05, 0.34, 0.6, 4.43, 0.36, 2.3, '#ff7a1f', T.LAVA, { glow: 1.4, c: 0 }], [0.52, 0.36, 0.52, 4.9, 1.2, 2.45, '#3a3a46', T.METAL, { c: 0 }], [0.46, 0.05, 0.46, 4.9, 1.38, 2.45, '#c98f4a', T.MUD, { c: 0 }], [0.34, 0.07, 0.34, 4.9, 1.08, 1.98, '#4a4a54', T.METAL, { c: 0 }],
    [0.6, 0.04, 0.4, 3.3, 1, 3.35, '#c9a070', T.PLANK, { c: 0 }], [0.3, 0.14, 0.14, 3.24, 1.08, 3.35, '#e8805a', T.SKIN, { c: 0 }], [0.18, 0.18, 0.18, 2.75, 1.07, 3.5, '#c8402e', T.LEAVES, { c: 0 }], [0.18, 0.18, 0.18, 2.95, 1.07, 3.45, '#8fb84c', T.LEAVES, { c: 0 }], ...[['#a83a2e', 4.1], ['#c9943a', 4.35], ['#5f8a4a', 4.6]].flatMap(([c, x]) => [[0.18, 0.28, 0.18, x, 1.12, 3.55, c, T.PLAIN, { c: 0 }], [0.2, 0.05, 0.2, x, 1.28, 3.55, '#5a3a22', T.BARK, { c: 0 }]]),
  ],
  haard: [
    [1.1, 0.14, 2.3, 4.75, 0.07, -1.1, '#8f8b84', T.COBBLE, { c: 0 }], [0.8, 1.5, 0.36, 4.95, 0.75, -2.02, '#9a7a68', T.BRICK], [0.8, 1.5, 0.36, 4.95, 0.75, -0.18, '#9a7a68', T.BRICK], [0.14, 1.5, 1.5, 5.28, 0.75, -1.1, '#2a1f1c', T.BRICK, { c: 1 }], [1, 0.18, 2.5, 4.86, 1.56, -1.1, DARK, T.PLANK, { c: 1 }], [0.7, 1.56, 1.5, 5, 2.42, -1.1, '#9a7a68', T.BRICK, { c: 1 }],
    [0.3, 0.16, 1.1, 4.86, 0.22, -1.1, '#5a3a22', T.BARK, { c: 0, r: [0, 0.3, 0] }], [0.3, 0.16, 1.1, 4.94, 0.3, -1.1, '#6b4526', T.BARK, { c: 0, r: [0, -0.35, 0] }], [0.34, 0.5, 0.62, 4.95, 0.5, -1.1, '#ff8a1f', T.LAVA, { glow: 1.3, c: 0, r: [0, 0.4, 0] }], [0.2, 0.6, 0.3, 4.93, 0.68, -1.1, '#ffd24a', T.PLAIN, { glow: 1.8, c: 0, r: [0, 0.8, 0] }],
    [0.14, 0.24, 0.14, 4.66, 1.77, -1.9, '#e8bd4a', T.METAL, { c: 0 }], [0.3, 0.34, 0.08, 4.7, 1.82, -1.1, '#f4ecd8', T.PLAIN, { c: 0, r: [0, 1.57, 0] }], [0.14, 0.24, 0.14, 4.66, 1.77, -0.3, '#e8bd4a', T.METAL, { c: 0 }],
  ],
  mand: [
    [1.3, 0.08, 1.1, 3.1, 0.05, -1.1, '#a8783e', T.THATCH, { c: 0 }], [1.4, 0.3, 0.14, 3.1, 0.15, -1.66, '#b88a4a', T.THATCH, { c: 0 }], [1.4, 0.3, 0.14, 3.1, 0.15, -0.54, '#b88a4a', T.THATCH, { c: 0 }], [0.14, 0.3, 1.1, 3.8, 0.15, -1.1, '#b88a4a', T.THATCH, { c: 0 }], [0.14, 0.2, 1.1, 2.4, 0.1, -1.1, '#b88a4a', T.THATCH, { c: 0 }], [1.16, 0.12, 0.96, 3.1, 0.13, -1.1, '#c8504a', T.CLOTH, { c: 0 }],
    [0.34, 0.12, 0.34, 2.1, 0.06, -0.2, '#5f8ab8', T.STONE, { c: 0 }], [0.26, 0.05, 0.26, 2.1, 0.12, -0.2, '#8a5a3a', T.MUD, { c: 0 }],
  ],
  trofeeen: [
    [5, 0.9, 0.56, -0.2, 0.45, -3.42, '#6b4526', T.PLANK], [5.1, 0.07, 0.64, -0.2, 0.93, -3.4, DARK, T.PLANK, { c: 0 }], ...[-2, -0.8, 0.4, 1.6].flatMap((x) => [[1.04, 0.66, 0.04, x, 0.46, -3.12, WOOD, T.PLANK, { c: 0 }], [0.06, 0.06, 0.06, x + 0.36, 0.5, -3.08, '#ffcf5a', T.METAL, { c: 0 }]]),
    [5, 0.08, 0.5, -0.2, 1.92, -3.48, DARK, T.PLANK, { c: 1 }], ...[-2.3, 1.9].map((x) => [0.1, 0.3, 0.36, x, 1.74, -3.52, DARK, T.BARK, { c: 0 }]), [5, 1.9, 0.05, -0.2, 1.95, -3.66, '#5a2f3a', T.CLOTH, { c: 0 }],
  ],
  tuin: [
    [2, 0.36, 5, 7.1, 0.02, 0, '#7a5230', T.PLANK, { c: 1 }], [1.7, 0.38, 4.7, 7.1, 0.03, 0, '#6b4a30', T.DIRT, { c: 0 }], ...[-2.4, 2.4].flatMap((z) => [-0.9, 0.9].map((x) => [0.18, 0.8, 0.18, 7.1 + x, 0.2, z, DARK, T.BARK, { c: 0 }])), ...[-1.9, -1, -0.4, 0.8, 1.2, 2].map((z, i) => [0.14, 0.2, 0.14, 7.1 + (i % 2 ? 0.6 : -0.6), 0.28, z, ['#5fa048', '#6fb84a'][i % 2], T.LEAVES, { c: 0 }]),
  ],
  aquarium: [
    [2.2, 0.72, 0.7, -3.3, 0.36, 3.36, WOOD, T.PLANK], [2.3, 0.06, 0.8, -3.3, 0.75, 3.36, DARK, T.PLANK, { c: 0 }], [2.04, 0.1, 0.58, -3.3, 0.82, 3.36, '#e0cc98', T.SAND, { c: 0 }], [2.2, 0.06, 0.72, -3.3, 1.68, 3.36, DARK, T.PLANK, { c: 1 }], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [0.05, 0.9, 0.05, -3.3 + a * 1.05, 1.22, 3.36 + b * 0.31, DARK, T.METAL, { c: 0 }]),
    ...[[-4.1, 0.5, '#4f9a48'], [-3.95, 0.34, '#6fb84a'], [-2.5, 0.56, '#3f8a5a'], [-2.65, 0.36, '#5fa86a']].map(([x, h, c]) => [0.06, h, 0.14, x, 0.86 + h / 2, 3.44, c, T.LEAVES, { c: 0, glow: 0.12 }]), [0.36, 0.3, 0.26, -3, 0.98, 3.42, '#8a8a94', T.STONE, { c: 0, r: [0, 0.4, 0] }], [0.16, 0.16, 0.12, -3.02, 0.94, 3.29, '#1a2030', T.PLAIN, { c: 0 }],
  ],
  boekenkast: [
    [0.5, 2.5, 2.3, -5.05, 1.25, 1.75, '#6b4526', T.PLANK], [0.56, 0.1, 2.44, -5.03, 2.52, 1.75, DARK, T.PLANK, { c: 0 }], ...[0.12, 0.72, 1.32, 1.92].flatMap((y, j) => [[0.1, 0.5, 2.1, -4.82, y + 0.27, 1.75, '#2a1a12', T.PLAIN, { c: 0 }], [0.2, 0.05, 2.2, -4.77, y, 1.75, DARK, T.PLANK, { c: 0 }], ...Array.from({ length: 9 }, (_, i) => { const h = 0.3 + ((i * 7 + j * 3) % 5) * 0.035; return (i + j * 2) % 8 === 5 ? [0.16, 0.18, 0.18, -4.74, y + 0.12, 0.84 + i * 0.226, '#e8bd4a', T.METAL, { c: 0 }] : [0.18, h, 0.16, -4.76, y + 0.03 + h / 2, 0.84 + i * 0.226, BOOKS[(i * 5 + j * 2) % 6], T.CLOTH, { c: 0, r: [(i + j) % 7 === 3 ? 0.16 : 0, 0, 0] }]; })]),
  ],
  werkbank: [
    [2, 0.12, 0.8, 4.1, 0.9, -3.3, LIGHT, T.PLANK, { c: 1 }], ...[3.24, 4.96].map((x) => [0.16, 0.86, 0.7, x, 0.43, -3.3, DARK, T.BARK]), [1.7, 0.08, 0.6, 4.1, 0.3, -3.3, WOOD, T.PLANK, { c: 0 }], [1.9, 1, 0.05, 4.1, 1.95, -3.66, '#7a5230', T.PLANK, { c: 0 }],
    [0.08, 0.6, 0.05, 3.5, 1.9, -3.6, '#6b4526', T.BARK, { c: 0 }], [0.3, 0.16, 0.1, 3.5, 2.2, -3.6, '#8a8f9a', T.METAL, { c: 0 }], [0.06, 0.7, 0.05, 4, 1.95, -3.6, '#c8d0d8', T.METAL, { c: 0 }], [0.2, 0.06, 0.06, 4, 1.7, -3.6, '#e8bd4a', T.METAL, { c: 0 }], [0.08, 0.6, 0.05, 4.5, 1.9, -3.6, '#6b4526', T.BARK, { c: 0 }], [0.26, 0.3, 0.05, 4.6, 2.1, -3.6, '#a8b0bc', T.METAL, { c: 0 }],
    [0.6, 0.62, 0.6, 2.75, 0.31, -2.5, '#6b4a30', T.LOG], [0.96, 0.14, 0.4, 2.75, 0.9, -2.5, '#4a4e58', T.METAL, { c: 0 }], [0.5, 0.2, 0.34, 2.75, 0.74, -2.5, '#3a3e48', T.METAL, { c: 0 }], [0.4, 0.05, 0.1, 4, 0.99, -3.2, '#ff8a3e', T.METAL, { c: 0, glow: 0.8 }], [0.3, 0.2, 0.3, 4.6, 1.06, -3.4, '#5a5a64', T.METAL, { c: 0 }],
  ],
  standbeeld: [[1.5, 0.3, 1.5, 3.5, -0.15, 5.6, '#a09a90', T.STONE, { c: 1 }], [1.1, 0.8, 1.1, 3.5, 0.35, 5.6, '#b8b4ac', T.STONE], [1.3, 0.14, 1.3, 3.5, 0.8, 5.6, '#a09a90', T.STONE, { c: 0 }], [0.7, 0.3, 0.05, 3.5, 0.4, 6.17, '#e8bd4a', T.METAL, { c: 0 }]],
};
/** Blokletters op een bord, met (x, y) in het midden van het woord. */
const GLYPH = { T: '111010010010010', E: '111100110100111', K: '101101110101101', O: '111101101101111', P: '111101111100100' }, DOT = 0.07;
const letters = (word, x, y, z) => [...word].flatMap((c, i) => [...GLYPH[c]].flatMap((on, k) => (on === '1' ? [[DOT, DOT, 0.03, x + ((i - (word.length - 1) / 2) * 4 + (k % 3) - 1) * DOT, y + (2 - Math.floor(k / 3)) * DOT, z, '#7a2f1c', T.PLAIN, { c: 0 }]] : [])));
const PET_SPOTS = [[3.1, -1.1, 2.6], [2.3, -1.8, 1.2], [1.5, -0.6, 2.4], [3.4, 0.4, 3.4], [0.9, -2, 0.3], [-0.6, -1.6, 0.9], [2.2, 1.2, 2.2]];

export class Home {
  constructor(world, x, z, q) {
    Object.assign(this, { world, x, z, q, y: world.terrain.height(x, z), solids: [], things: [], lights: [], pets: [], fish: [], open: 0, key: null });
    this.co = [1, 0, -1, 0][q];
    this.si = [0, 1, 0, -1][q];
    this.root = new THREE.Group();
    this.root.position.set(x, this.y + OWN.f, z);
    this.root.rotation.y = (q * Math.PI) / 2;
    world.group.add(this.root);
    // Deur aan een scharnier
    this.door = new THREE.Group();
    this.door.position.set(-OWN.gap / 2, 0, OWN.d / 2 - 0.05);
    const W = OWN.gap;
    this.door.add(mesh([[W - 0.04, 2.3, 0.1, W / 2, 1.16, 0, '#7a3a2a', T.PLANK], [W - 0.04, 0.12, 0.14, W / 2, 0.4, 0, '#4a4a54', T.METAL], [W - 0.04, 0.12, 0.14, W / 2, 1.9, 0, '#4a4a54', T.METAL], [0.1, 0.1, 0.24, W - 0.2, 1.1, 0, '#ffcf5a', T.METAL]]));
    this.root.add(this.door);
    this.inner = new THREE.Group();
    this.root.add(this.inner);
    const [dx, dz] = this.at(0, OWN.d / 2);
    this.front = { x: dx, z: dz };
    this.set({ house: null });
  }

  at(px, pz) { return [px * this.co + pz * this.si + this.x, -px * this.si + pz * this.co + this.z]; }
  local(x, z) { const dx = x - this.x, dz = z - this.z; return [dx * this.co - dz * this.si, dx * this.si + dz * this.co]; }
  /** Sta je binnen? */
  inside(x, z, extra = 0) { const [a, b] = this.local(x, z); return Math.abs(a) < OWN.w / 2 + extra && Math.abs(b) < OWN.d / 2 + extra; }
  /** Hier groeit geen gras: onder het huis, op de stoep, in de tuin en onder het standbeeld. */
  bare(x, z) { const [a, b] = this.local(x, z); return (Math.abs(a) < OWN.w / 2 + 0.7 && Math.abs(b) < OWN.d / 2 + 0.7) || (Math.abs(a) < 1.6 && b > 0 && b < OWN.d / 2 + 1.7) || (Math.abs(a - 7.1) < 1.4 && Math.abs(b) < 2.9) || (Math.abs(a - 3.5) < 1.1 && Math.abs(b - 5.6) < 1.1); }

  thing(kind, px, pz, r, label, o = {}) {
    const [x, z] = this.at(px, pz), t = { kind, x, y: this.y + OWN.f + (o.up || 0), z, r, label, home: true, ...o };
    this.things.push(t);
    this.world.interact.push(t);
    return t;
  }
  light(px, y, pz, color, power, range, fire) {
    const [x, z] = this.at(px, pz), l = { x, y: this.y + OWN.f + y, z, color, power, range, fire, flicker: fire };
    this.lights.push(l);
    this.world.lights.push(l);
    if (fire) this.world.fires.push(l);
  }
  put(parts) {
    this.inner.add(mesh(parts));
    for (const c of solidsOf(parts, this.x, this.y + OWN.f, this.z, this.q)) this.solids.push(this.world.space.add(c));
  }
  clear() {
    const { world } = this;
    for (const c of this.solids) world.space.remove(c);
    for (const [list, own] of [[world.interact, this.things], [world.lights, this.lights], [world.fires, this.lights]]) for (const o of own) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); }
    if (this.smoke) world.smoke.splice(world.smoke.indexOf(this.smoke), 1);
    this.smoke = null;
    dispose(this.inner);
    this.inner.clear();
    this.solids = []; this.things = []; this.lights = []; this.pets = []; this.fish = [];
  }

  /** Wat bepaalt hoe het huis eruitziet; verandert dit, dan wordt het opnieuw ingericht. */
  static key(p) {
    const h = p.house?.items;
    return h ? JSON.stringify([h, h.trofeeen && [p.bosses, p.giants, allStars(p)], h.aquarium && Object.keys(p.fishBook), h.mand && [p.pets, p.pet], h.standbeeld && [p.cls, ...Object.values(p.gear).map((i) => i?.id)]]) : 'te koop';
  }
  set(p) {
    const key = Home.key(p);
    if (key === this.key) return;
    this.key = key;
    this.owned = !!p.house;
    this.clear();
    if (!p.house) {
      this.put([[0.14, 1.9, 0.14, 1.9, 0.6, 5.2, DARK, T.BARK, { c: 0 }], [1.34, 1, 0.1, 1.9, 1.4, 5.28, '#f0d8a8', T.PLAIN, { c: 0 }], ...[0.93, 1.87].map((y) => [1.44, 0.1, 0.14, 1.9, y, 5.28, '#8a5a30', T.PLANK, { c: 0 }]), ...letters('TE', 1.9, 1.62, 5.34), ...letters('KOOP', 1.9, 1.18, 5.34)]);
      const [x, z] = this.at(0, OWN.d / 2);
      this.solids.push(this.world.space.add({ x, z, hw: this.co ? OWN.gap / 2 : 0.15, hd: this.co ? 0.15 : OWN.gap / 2, top: this.y + OWN.f + 2.4, bottom: this.y }));
      this.thing('huis', 0.9, 5, 2.6, 'Huis te koop');
      return;
    }
    const has = p.house.items;
    this.put(FURNITURE.basis);
    this.light(0, 2.3, 0.2, '#ffcf8a', 15, 12);
    this.thing('huis', -1.9, 0.8, 2.5, 'Huis inrichten');
    this.thing('bed', -4.2, -2.3, 2.1, 'Ga slapen');
    {
      const g = chestModel('goud');
      g.position.set(-4.9, 0, -0.55);
      g.rotation.y = Math.PI / 2;
      this.inner.add(g);
      const [x, z] = this.at(-4.9, -0.55);
      this.solids.push(this.world.space.add({ x, z, hw: this.co ? 0.4 : 0.6, hd: this.co ? 0.6 : 0.4, top: this.y + OWN.f + 0.8, bottom: this.y }));
      this.thing('stash', -4.7, -0.55, 2, 'Open je opslagkist', { mesh: g });
    }
    for (const id of Object.keys(has)) if (FURNITURE[id]) { this.put(FURNITURE[id]); this[id]?.(p); }
  }

  keuken() { this.thing('kook', 4.1, 2.6, 2.1, 'Koken'); this.light(3.9, 0.7, 2.2, '#ff9a3e', 4, 5); }
  haard() { this.light(3.7, 0.9, -1.1, '#ff8a2e', 11, 10, true); const [x, z] = this.at(5.15, -1.1); this.world.smoke.push((this.smoke = [x, this.y + OWN.f + 6.8, z])); }
  werkbank() { this.thing('werkbank', 4, -2.9, 2, 'Aan de werkbank'); this.light(3.9, 2, -2, '#ffcf8a', 4, 5); }
  tuin() {
    [-1.6, 0, 1.6].forEach((z, i) => { const m = herbModel(); m.position.set(7.1, 0.2, z); m.rotation.y = i * 2; this.inner.add(m); this.thing('kruid', 7.1, z, 1.9, 'Pluk het geurkruid', { id: `tuin${i}`, mesh: m }); });
  }
  trofeeen(p) {
    const row = (ids, y, def, won, color, h) => ids.forEach((id, i) => {
      const x = -2.4 + i * 0.735, on = won.includes(id);
      this.inner.add(mesh([[0.46, 0.09, 0.4, x, y + 0.045, -3.42, on ? '#2a2430' : '#4a3a30', T.STONE]], false));
      if (!on) return;
      const m = statue(def(id), color, h, 0.78, 0.45);
      m.position.set(x, y + 0.09, -3.42);
      this.inner.add(m);
      if (stars(p, id) === 3) this.inner.add(mesh([0, 0.785].map((r) => [0.13, 0.13, 0.03, x, y + 0.13, -3.2, '#ffe95a', T.METAL, { glow: 1, r: [0, 0, r] }]), false)); // op alle manieren verslagen
    });
    row(STORY, 0.965, (z) => BOSSES[ZONES[z].dungeon.boss].model, p.bosses, '#ffc23a', 0.72);
    row(Object.keys(GIANTS).filter((id) => STORY.includes(GIANTS[id].zone)), 1.96, (id) => MOBS[GIANTS[id].base].model, p.giants, '#d8804a', 0.62);
    // Van over zee: per eiland een beeldje van de eindbaas, met de reus ernaast
    if (p.bosses.some((z) => ISLE[z]) || p.giants.some((id) => ISLE[GIANTS[id].zone])) {
      this.put([[5, 0.07, 0.42, -0.2, 2.72, -3.46, DARK, T.PLANK, { c: 0 }]]);
      ISLES.forEach((isle, i) => {
        const x = -2.4 + i * 0.735, show = (model, dx, color, h) => { const m = statue(model, color, h, 0.5, 0.45); m.position.set(x + dx, 2.755, -3.44); this.inner.add(m); };
        if (p.bosses.includes(isle.id)) show(BOSSES[isle.zone.dungeon.boss].model, -0.1, '#ffc23a', 0.42);
        for (const id of Object.keys(isle.giants)) if (p.giants.includes(id)) show(MOBS[GIANTS[id].base].model, 0.22, '#d8804a', 0.26);
      });
    }
    this.thing('trofee', -0.2, -3.1, 2.3, `Trofeeën: ${p.bosses.length + p.giants.length} van ${WORLD.length + Object.keys(GIANTS).length}`);
    this.light(-0.2, 2.4, -1.7, '#ffe0a8', 6, 6);
  }
  standbeeld(p) {
    const m = statue(heroModel(p), '#ffc23a', 2.1);
    m.position.set(3.5, 0.87, 5.6);
    this.inner.add(m);
  }
  aquarium(p) {
    const water = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.82, 0.6), glowing('#4fb4e8', 0.8, 0.3));
    water.position.set(-3.3, 1.24, 3.36);
    water.renderOrder = 2;
    this.inner.add(water);
    this.light(-3.3, 1.5, 2.5, '#6fd0ff', 5, 5);
    Object.keys(p.fishBook).filter((k) => FISH[k]).sort((a, b) => FISH[b].rare - FISH[a].rare || FISH[b].price - FISH[a].price).slice(0, 7).forEach((id, i) => {
      const m = mesh(fishParts(FISH[id].look), false);
      m.scale.setScalar(0.3 / FISH[id].look.l * (0.85 + Math.min(1, FISH[id].cm[1] / 220) * 0.6));
      this.inner.add(m);
      this.fish.push({ m, y: 1 + ((i * 3) % 7) * 0.085, z: 3.36 + ((i % 3) - 1) * 0.15, v: 0.25 + (i % 4) * 0.08, at: i * 1.7 });
    });
  }
  mand(p) {
    p.pets.filter((id) => PETS[id] && id !== p.pet).forEach((id, i) => {
      const [x, z, yaw] = PET_SPOTS[i % PET_SPOTS.length], rig = makeModel(PETS[id].model);
      rig.group.position.set(x, i ? 0 : 0.16, z);
      rig.group.rotation.y = yaw;
      this.inner.add(rig.group);
      this.pets.push({ rig, t: i * 3, yaw });
    });
  }

  update(dt, t, cam) {
    const D = Math.hypot(cam.x - this.x, cam.z - this.z);
    this.inner.visible = D < 60;
    if (D > 40) return;
    const near = this.owned && Math.hypot(cam.x - this.front.x, cam.z - this.front.z) < 2.9, was = this.wide;
    this.wide = near;
    if (near && !was) this.creak?.();
    this.open = lerp(this.open, near ? 1 : 0, Math.min(1, dt * 5));
    this.door.rotation.y = this.open * 1.75;
    for (const f of this.fish) {
      f.at += dt * f.v;
      const k = Math.sin(f.at), going = Math.cos(f.at);
      f.m.position.set(-3.3 + k * 0.72, f.y + Math.sin(f.at * 2.3) * 0.03, f.z);
      f.m.rotation.y = lerp(f.m.rotation.y, going > 0 ? 0 : Math.PI, Math.min(1, dt * 3));
    }
    for (const q of this.pets) {
      q.t += dt;
      q.rig.animate({ t: q.t, walk: 0, move: 0, atk: 0, hover: 0, graze: Math.max(0, Math.sin(q.t * 0.35)) });
      q.rig.group.rotation.y = q.yaw + Math.sin(q.t * 0.23) * 0.5;
    }
  }
}
