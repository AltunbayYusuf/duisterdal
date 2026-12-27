// Pictogrammen: voorwerpen, vaardigheden en je personage, gerenderd uit dezelfde blokjes als het spel.
import * as THREE from 'three';
import { mesh, dispose, shade, sharedGeo } from './build.js';
import { itemLook, itemParts } from './gear.js';
import { fishParts, rodParts } from './fishes.js';
import { SPOIL_TURN, spoilParts } from './spoils.js';
import { makeModel, statue } from './models.js';
import { solid } from './material.js';
import { T } from './textures.js';
import { FISH, RECIPES, RODS } from '../data/fish.js';
import { ELIXIRS, SPOILS } from '../data/spoils.js';
import { BOSSES } from '../data/mobs.js';
import { PETS } from '../data/quests.js';
import { ZONES } from '../data/zones.js';
import { FURNITURE } from '../world/home.js';
import { Site, ownHouse } from '../world/buildings.js';
import { KEEPS, PIECES } from '../world/projects.js';
import { herbModel } from '../world/objects.js';

const SIZE = 56;
let r, scene, cam;
const cache = new Map();

function setup() {
  if (r) return;
  r = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  r.setPixelRatio(1);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.15;
  scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#fff4e0', 3.4), rim = new THREE.DirectionalLight('#8fb8ff', 1.4);
  sun.position.set(-1.5, 2.4, 3);
  rim.position.set(3, 1, -2);
  scene.add(new THREE.HemisphereLight('#e8f0ff', '#5a4a3a', 1.9), sun, rim);
  cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
}

/** Past het model precies in beeld en maakt er een plaatje van. */
function snap(obj, size, w = size) {
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), s = box.getBoundingSphere(new THREE.Sphere()).radius;
  scene.add(obj);
  r.setSize(w, size, false);
  cam.aspect = w / size;
  cam.updateProjectionMatrix();
  // Een breed plaatje mag dichterbij: daar bepaalt de breedte hoe ver de camera moet staan.
  cam.position.set(c.x, c.y, c.z + (s / Math.sin(Math.atan(Math.tan((12 * Math.PI) / 180) * Math.max(1, cam.aspect)))) * 0.9);
  cam.lookAt(c);
  r.render(scene, cam);
  scene.remove(obj);
  return r.domElement;
}
const TILT = { zwaard: [0.1, 0.5, -0.78, 0.1], bijl: [0.05, 0.4, -0.6, 0.3], hamer: [0.05, 0.5, -0.6, 0.3], speer: [0.1, 0.5, -0.78, 0.5], dolk: [0.1, 0.4, -0.78, 0.2], boog: [0, 0.35, -0.5, 0], kruisboog: [0.5, 0.5, -0.5, 0.2], staf: [0, 0.4, -0.7, 0.3], schild: [0, -0.4, 0, 0], boek: [0, -0.45, -0.1, 0], koker: [0, 0.4, -0.25, 0.1] };

/** Plaatje (data-URL) van een voorwerp; gelijke voorwerpen delen hetzelfde plaatje. */
export function itemIcon(item) {
  const l = itemLook(item), key = `${item.kind || item.slot}|${l.color}|${l.trim}|${l.orb}|${l.fancy}|${l.tier > 1}|${l.glow}`;
  if (cache.has(key)) return cache.get(key);
  setup();
  const g = new THREE.Group(), m = mesh(itemParts(item), false), t = TILT[item.kind] || [0.2, -0.45, 0, 0];
  m.rotation.set(t[0], t[1], 0);
  g.add(m);
  g.rotation.z = t[2];
  const url = snap(g, SIZE).toDataURL();
  dispose(g);
  cache.set(key, url);
  return url;
}

const sword = (x, a, c = '#c8d4e4', s = 1) => [[0.1 * s, 1 * s, 0.05, x, 0.15, 0, c, T.METAL, { r: [0, 0, a] }], [0.34 * s, 0.09, 0.09, x + Math.sin(a) * 0.4, 0.15 - Math.cos(a) * 0.4, 0, '#e8bd4a', T.METAL, { r: [0, 0, a] }], [0.08, 0.26, 0.08, x + Math.sin(a) * 0.55, 0.15 - Math.cos(a) * 0.55, 0, '#5a3a22', T.CLOTH, { r: [0, 0, a] }]];
const arrow = (x, y, a, l = 1) => { const s = Math.sin(a), c = Math.cos(a); return [[0.05, l, 0.05, x, y, 0, '#d8c8a0', T.PLAIN, { r: [0, 0, a] }], [0.16, 0.16, 0.08, x - s * l * 0.52, y + c * l * 0.52, 0, '#dfe8f2', T.METAL, { r: [0, 0, a + 0.785] }], [0.17, 0.2, 0.04, x + s * l * 0.42, y - c * l * 0.42, 0, '#e8503a', T.FEATHER, { r: [0, 0, a] }]]; };
const glow = (c, k = 1.4) => [c, T.PLAIN, { glow: k }];
const ring = (r, n, c, k = 1) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return [0.16, 0.16, 0.12, Math.cos(a) * r, Math.sin(a) * r, 0, c, T.PLAIN, { r: [0, 0, a], glow: k }]; });
const SKILL = {
  wervel: ['#7a2f1c', [...ring(0.62, 16, '#ffb05a').slice(2, 14), ...sword(0, -0.7)]],
  storm: ['#7a3a1c', [[0.6, 0.7, 0.12, 0.2, 0.05, 0, '#c8402e', T.METAL], [0.2, 0.2, 0.16, 0.2, 0.05, 0.04, '#ffcf3e', T.METAL], ...[0.3, 0, -0.3].map((y) => [0.5, 0.08, 0.06, -0.5, y, 0, ...glow('#ffd9a0')])]],
  kreet: ['#6a1c1c', [[0.3, 0.34, 0.3, -0.36, 0, 0, '#e8bd4a', T.METAL], [0.3, 0.6, 0.4, -0.06, 0, 0, '#e8bd4a', T.METAL], ...[0.34, 0.54, 0.74].map((x, i) => [0.07, 0.4 + i * 0.26, 0.07, x, 0, 0, ...glow('#ff6a4a')])]],
  schok: ['#5a3a1c', [[0.7, 0.36, 0.36, 0, 0.42, 0, '#aab4c0', T.METAL], [0.1, 0.5, 0.1, 0, 0, 0, '#6b4526', T.BARK], [1.5, 0.16, 0.3, 0, -0.42, 0, '#8a7258', T.STONE], [0.12, 0.4, 0.34, -0.42, -0.24, 0, ...glow('#ffb05a')], [0.12, 0.4, 0.34, 0.42, -0.24, 0, ...glow('#ffb05a')]]],
  waaier: ['#2a5a26', [-0.9, -0.45, 0, 0.45, 0.9].flatMap((a) => arrow(-Math.sin(a) * 0.45, Math.cos(a) * 0.45 - 0.3, a, 0.9))],
  bom: ['#5a4a1c', [...arrow(0, 0, -0.785, 1.2), [0.46, 0.46, 0.46, 0.26, 0.26, 0.1, '#2a2a32', T.METAL], [0.14, 0.14, 0.14, 0.5, 0.52, 0.16, ...glow('#ffb02e', 2)]]],
  roedel: ['#3a4a5a', [[0.7, 0.6, 0.5, 0, 0.05, 0, '#aeb8c8', T.FUR], [0.36, 0.28, 0.4, 0, -0.14, 0.4, '#d8e0ea', T.FUR], [0.12, 0.1, 0.08, 0, -0.04, 0.62, '#1a1a22'], [0.2, 0.36, 0.14, -0.26, 0.5, -0.05, '#8a94a8', T.FUR], [0.2, 0.36, 0.14, 0.26, 0.5, -0.05, '#8a94a8', T.FUR], [0.12, 0.1, 0.05, -0.2, 0.14, 0.26, ...glow('#7affd8', 2)], [0.12, 0.1, 0.05, 0.2, 0.14, 0.26, ...glow('#7affd8', 2)]]],
  regen: ['#2a5a3a', [[-0.45, 0.2], [0, 0.4], [0.45, 0.1], [-0.2, -0.3], [0.25, -0.35]].flatMap(([x, y]) => arrow(x, y, Math.PI - 0.25, 0.62))],
  vuurbal: ['#6a1c10', [[0.6, 0.6, 0.6, 0.1, -0.05, 0, '#ff7a1f', T.PLAIN, { glow: 1.2, r: [0.4, 0.6, 0.3] }], [0.36, 0.36, 0.5, 0.12, -0.05, 0.16, '#ffe08a', T.PLAIN, { glow: 1.8, r: [0.4, 0.6, 0.3] }], [0.34, 0.34, 0.3, -0.36, 0.34, -0.1, ...glow('#ff5a1f')], [0.22, 0.22, 0.2, -0.62, 0.56, -0.1, ...glow('#d8301a')], [0.18, 0.18, 0.18, 0.02, 0.56, -0.1, ...glow('#ff9a2e')]]],
  ijsnova: ['#1c4a6a', [0, 1, 2, 3, 4, 5].flatMap((i) => { const a = (i / 6) * 6.283; return [[0.13, 0.9, 0.13, Math.sin(a) * 0.34, Math.cos(a) * 0.34, 0, '#a8e8ff', T.ICE, { r: [0, 0, -a], glow: 0.7 }], [0.3, 0.09, 0.09, Math.sin(a) * 0.52, Math.cos(a) * 0.52, 0, '#e8faff', T.ICE, { r: [0, 0, -a], glow: 0.9 }]]; })],
  bliksem: ['#2a2a6a', [[0.2, 0.56, 0.14, 0.14, 0.42, 0, '#fff0a0', T.PLAIN, { r: [0, 0, -0.5], glow: 1.8 }], [0.5, 0.14, 0.14, 0, 0.08, 0, ...glow('#ffe95a', 1.8)], [0.2, 0.7, 0.14, -0.1, -0.32, 0, '#ffe95a', T.PLAIN, { r: [0, 0, -0.45], glow: 1.8 }]]],
  meteoor: ['#5a1c1c', [[0.6, 0.6, 0.6, -0.16, -0.2, 0, '#5a3a32', T.MAGMA, { r: [0.4, 0.5, 0.2], glow: 0.5 }], ...[[0.2, 0.12, 0.34], [0.42, 0.38, 0.26], [0.62, 0.62, 0.18], [0.02, 0.34, 0.22], [0.46, 0.08, 0.2]].map(([x, y, s], i) => [s, s, s, x, y, -0.1, ...glow(['#ff9a2e', '#ff6a1f', '#ffcf5a'][i % 3])])]],
  messen: ['#3a1c5a', [0, 1, 2, 3, 4, 5].flatMap((i) => { const a = (i / 6) * 6.283, x = Math.sin(a) * 0.42, y = Math.cos(a) * 0.42; return [[0.12, 0.4, 0.05, x * 1.2, y * 1.2, 0, '#c8d4e4', T.METAL, { r: [0, 0, -a] }], [0.09, 0.2, 0.09, x * 0.5, y * 0.5, 0, '#5a2f7a', T.CLOTH, { r: [0, 0, -a] }]]; })],
  stap: ['#2a1c4a', [[0.3, 0.6, 0.3, 0.2, 0.1, 0, '#6a4a9a', T.CLOTH], [0.34, 0.2, 0.6, 0.2, -0.28, 0.12, '#6a4a9a', T.CLOTH], [0.36, 0.1, 0.36, 0.2, 0.4, 0, '#c56bff', T.METAL], ...[0, 1, 2].map((i) => [0.22 - i * 0.04, 0.5 - i * 0.12, 0.2, -0.18 - i * 0.26, 0.02, -0.1, '#c56bff', T.PLAIN, { glow: 0.9 - i * 0.28 }])]],
  rook: ['#2a2a3a', [[-0.3, -0.1, 0.5], [0.25, -0.15, 0.6], [0, 0.25, 0.56], [-0.42, 0.3, 0.3], [0.46, 0.32, 0.28]].map(([x, y, s], i) => [s, s, s, x, y, i * -0.05, ['#8a86a0', '#6a6680', '#a8a4bc'][i % 3], T.FUR, { r: [0.2, i, 0.1] }])],
  dans: ['#4a1c4a', [...sword(0, 0.785, '#e8b8ff'), ...sword(0, -0.785, '#e8b8ff'), ...ring(0.7, 8, '#c56bff')]],
  // Wapenvaardigheden
  maansikkel: ['#1c3a6a', [...Array.from({ length: 9 }, (_, i) => { const k = (i - 4) / 4, a = 0.785 + k * 1.3; return [0.13 + 0.17 * (1 - k * k), 0.3, 0.12, Math.cos(a) * 0.62 - 0.1, Math.sin(a) * 0.62 - 0.1, 0, k * k < 0.3 ? '#ffffff' : '#8fd0ff', T.PLAIN, { r: [0, 0, a], glow: 1.5 }]; }), ...sword(-0.36, -0.785, '#c8d4e4', 0.62).map(([w, h, d, x, y, z, ...rest]) => [w, h, d, x, y - 0.42, z, ...rest])]],
  boemerang: ['#6a3a1c', [[0.09, 0.95, 0.09, 0, -0.05, 0, '#6b4526', T.BARK, { r: [0, 0, 0.5] }], [0.42, 0.5, 0.1, -0.36, 0.28, 0, '#c8d4e4', T.METAL, { r: [0, 0, 0.5] }], [0.12, 0.72, 0.08, -0.56, 0.18, 0, '#ffffff', T.METAL, { r: [0, 0, 0.5] }], ...ring(0.8, 18, '#ffd9a0').filter((_, i) => i < 5 || (i > 8 && i < 14))]],
  donderslag: ['#3a3a7a', [[0.78, 0.4, 0.4, 0, -0.1, 0, '#aab4c0', T.METAL], [0.12, 0.44, 0.44, -0.34, -0.1, 0, '#e8bd4a', T.METAL], [0.12, 0.44, 0.44, 0.34, -0.1, 0, '#e8bd4a', T.METAL], [0.12, 0.6, 0.12, 0, -0.55, 0, '#6b4526', T.BARK], [0.13, 0.36, 0.13, 0.1, 0.72, 0.06, '#fff0a0', T.PLAIN, { r: [0, 0, -0.5], glow: 1.9 }], [0.34, 0.1, 0.12, 0, 0.52, 0.06, ...glow('#ffe95a', 1.9)], [0.13, 0.4, 0.13, -0.08, 0.3, 0.06, '#ffe95a', T.PLAIN, { r: [0, 0, -0.45], glow: 1.9 }]]],
  harpoen: ['#1c5a5a', [[0.09, 0.9, 0.09, 0.18, 0.18, 0, '#6b4526', T.BARK, { r: [0, 0, -0.785] }], [0.22, 0.34, 0.08, 0.56, 0.56, 0, '#dfe8f2', T.METAL, { r: [0, 0, -0.785] }], [0.34, 0.1, 0.08, 0.42, 0.42, 0, '#dfe8f2', T.METAL, { r: [0, 0, -0.785] }], ...[0, 1, 2, 3].map((i) => [0.2, 0.1, i % 2 ? 0.05 : 0.14, -0.24 - i * 0.15, -0.24 - i * 0.14 + (i % 2 ? 0.05 : 0), 0, '#c8d4e4', T.METAL, { r: [0, 0, 0.785 + (i % 2 ? 0.5 : -0.3)], glow: 0.25 }])]],
  flitsworp: ['#4a1c5a', [[0.15, 0.62, 0.06, 0.3, 0.3, 0, '#e8d8ff', T.METAL, { r: [0, 0, -0.785], glow: 0.4 }], [0.36, 0.09, 0.1, 0.06, 0.06, 0, '#e8bd4a', T.METAL, { r: [0, 0, -0.785] }], [0.1, 0.24, 0.1, -0.05, -0.05, 0, '#5a2f7a', T.CLOTH, { r: [0, 0, -0.785] }], ...[0, 1, 2].map((i) => [0.09, 0.44 - i * 0.08, 0.06, -0.3 - (i % 2) * 0.18, -0.36 + (i - 1) * 0.24 + 0.1, -0.05, '#c56bff', T.PLAIN, { r: [0, 0, -0.785], glow: 1.5 }])]],
  drakenpijl: ['#7a2a10', [...arrow(0.05, 0.05, -0.785, 1.25), ...[[-0.12, 0.3, 0.32], [0.3, -0.12, 0.32], [-0.36, 0.06, 0.26], [0.06, -0.36, 0.26], [-0.5, -0.2, 0.2], [-0.2, -0.5, 0.2]].map(([x, y, s], i) => [s, s, 0.12, x, y, -0.08, ['#ffcf5a', '#ffcf5a', '#ff9a2e', '#ff9a2e', '#ff5a1f', '#ff5a1f'][i], T.PLAIN, { r: [0, 0, 0.785], glow: 1.5 }]), [0.3, 0.3, 0.16, 0.5, 0.5, 0.04, '#fff0b0', T.PLAIN, { r: [0, 0, 0], glow: 1.7 }]]],
  ballista: ['#4a3a22', [[0.12, 0.7, 0.12, -0.26, -0.44, 0, '#7a5230', T.BARK, { r: [0, 0, -0.45] }], [0.12, 0.7, 0.12, 0.26, -0.44, 0, '#7a5230', T.BARK, { r: [0, 0, 0.45] }], [0.16, 0.9, 0.16, 0, 0.12, 0, '#8a5a34', T.PLANK], [0.62, 0.12, 0.12, -0.3, 0.36, 0.05, '#aab4c0', T.METAL, { r: [0, 0, 0.32] }], [0.62, 0.12, 0.12, 0.3, 0.36, 0.05, '#aab4c0', T.METAL, { r: [0, 0, -0.32] }], [0.07, 0.8, 0.07, 0, 0.36, 0.12, '#ffe0a0', T.PLAIN, { glow: 0.6 }], [0.2, 0.2, 0.1, 0, 0.78, 0.12, '#dfe8f2', T.METAL, { r: [0, 0, 0.785] }]]],
  toverstraal: ['#2a1c6a', [[0.1, 0.8, 0.1, -0.42, -0.42, 0, '#6b4526', T.BARK, { r: [0, 0, -0.785] }], [0.3, 0.3, 0.3, -0.12, -0.12, 0, '#c9a0ff', T.CRYSTAL, { r: [0.3, 0.3, 0.785], glow: 1.5 }], [0.3, 1, 0.16, 0.36, 0.36, -0.05, '#9a7aff', T.PLAIN, { r: [0, 0, -0.785], glow: 1.1 }], [0.13, 1.04, 0.2, 0.37, 0.37, 0, '#ffffff', T.PLAIN, { r: [0, 0, -0.785], glow: 1.8 }]]],
  // Meesterschap
  m_hand: ['#6a2a1c', [[0.74, 0.6, 0.5, 0, 0.12, 0, '#e0ac80', T.SKIN], [0.26, 0.32, 0.3, 0.38, -0.02, 0.2, '#c8946a', T.SKIN], [0.56, 0.4, 0.46, 0, -0.4, 0, '#8a5a34', T.CLOTH], ...[-0.24, 0, 0.24].map((x) => [0.18, 0.18, 0.1, x, 0.2, 0.28, '#ffcf3e', T.METAL])]],
  m_oog: ['#5a4a1c', [[1.1, 0.34, 0.2, 0, 0, 0, '#ffffff', T.PLAIN], [0.8, 0.56, 0.2, 0, 0, 0, '#ffffff', T.PLAIN], [0.42, 0.42, 0.14, 0, 0, 0.08, ...glow('#ff9a2e', 0.7)], [0.18, 0.2, 0.12, 0, 0, 0.14, '#1a1a22'], ...[-0.44, 0, 0.44].map((x) => [0.08, 0.28, 0.08, x, 0.46 - Math.abs(x) * 0.3, 0, '#e8bd4a', T.METAL, { r: [0, 0, -x * 0.9] }])]],
  m_vlug: ['#1c5a4a', [[0.42, 0.5, 0.36, 0.1, -0.02, 0, '#8a5a34', T.CLOTH], [0.8, 0.26, 0.38, 0.26, -0.36, 0, '#8a5a34', T.CLOTH], [0.86, 0.1, 0.4, 0.26, -0.52, 0, '#4a3020', T.BARK], ...[0, 1, 2].map((i) => [0.52 - i * 0.12, 0.14, 0.1, -0.36 - i * 0.04, 0.3 - i * 0.17, 0, '#ffffff', T.FEATHER, { r: [0, 0, -0.5 + i * 0.16] }])]],
  m_geest: ['#1c3a7a', [[0.6, 0.6, 0.5, 0, 0.06, 0, '#8fd0ff', T.CRYSTAL, { r: [0.5, 0.78, 0], glow: 0.9 }], [0.3, 0.3, 0.3, 0, 0.06, 0.18, ...glow('#ffffff', 1.4)], ...ring(0.7, 10, '#8fe8ff')]],
  m_hart: ['#6a1c2e', [[0.42, 0.42, 0.3, -0.2, 0.2, 0, ...glow('#ff4a5a', 0.6)], [0.42, 0.42, 0.3, 0.2, 0.2, 0, ...glow('#ff4a5a', 0.6)], [0.58, 0.58, 0.3, 0, -0.02, 0, '#ff4a5a', T.PLAIN, { r: [0, 0, 0.785], glow: 0.6 }], [0.14, 0.14, 0.1, -0.22, 0.26, 0.16, ...glow('#ffffff', 1)]]],
  m_huid: ['#3a4a5a', [[0.9, 0.7, 0.24, 0, 0.14, 0, '#aab4c0', T.METAL], [0.62, 0.5, 0.24, 0, -0.32, 0, '#aab4c0', T.METAL], [0.3, 0.3, 0.24, 0, -0.62, 0, '#8a94a0', T.METAL], [0.12, 1, 0.1, 0, -0.06, 0.14, '#e8bd4a', T.METAL], [0.8, 0.12, 0.1, 0, 0.16, 0.14, '#e8bd4a', T.METAL], ...[[-0.36, 0.4], [0.36, 0.4]].map(([x, y]) => [0.1, 0.1, 0.1, x, y, 0.14, '#ffffff', T.METAL])]],
  m_jacht: ['#4a1c3a', [[0.62, 0.5, 0.46, 0, 0.14, 0, '#f4ecd8', T.BONE], [0.4, 0.24, 0.4, 0, -0.2, 0.02, '#e8dcc0', T.BONE], [0.17, 0.17, 0.1, -0.15, 0.12, 0.22, ...glow('#ff4a3a', 1.4)], [0.17, 0.17, 0.1, 0.15, 0.12, 0.22, ...glow('#ff4a3a', 1.4)], [0.7, 0.14, 0.5, 0, 0.44, 0, '#ffcf3e', T.METAL], ...[-0.26, 0, 0.26].map((x) => [0.13, 0.24, 0.13, x, 0.58, 0.14, '#ffcf3e', T.METAL])]],
  m_neus: ['#4a5a1c', [[0.9, 0.5, 0.56, 0, -0.18, 0, '#8a5a34', T.PLANK], [0.94, 0.26, 0.6, 0, 0.2, -0.08, '#a8703f', T.PLANK, { r: [-0.4, 0, 0] }], [0.98, 0.1, 0.62, 0, 0.04, 0, '#ffcf3e', T.METAL], [0.2, 0.24, 0.1, 0, -0.06, 0.32, '#ffcf3e', T.METAL], ...[[-0.24, 0.3], [0.06, 0.36], [0.28, 0.28]].map(([x, y]) => [0.18, 0.18, 0.14, x, y, 0.16, ...glow('#ffe95a', 0.9)])]],
};
export const skillColor = (id) => SKILL[id][0];
export function skillIcon(id) {
  if (cache.has(id)) return cache.get(id);
  setup();
  const g = new THREE.Group(), m = mesh(SKILL[id][1], false);
  m.rotation.set(0.12, -0.2, 0);
  g.add(m);
  const url = snap(g, SIZE).toDataURL();
  dispose(g);
  cache.set(id, url);
  return url;
}

const THINGS = {
  vuist: [[0.7, 0.56, 0.5, 0, 0.1, 0, '#e0ac80', T.SKIN], [0.24, 0.3, 0.3, 0.34, -0.02, 0.2, '#c8946a', T.SKIN], [0.5, 0.4, 0.44, 0, -0.38, -0.02, '#8a5a34', T.CLOTH]],
  hp: [[0.6, 0.62, 0.6, 0, -0.14, 0, '#ff3a4a', T.CRYSTAL, { glow: 0.7 }], [0.28, 0.24, 0.28, 0, 0.28, 0, '#d8e8f0', T.ICE], [0.34, 0.14, 0.34, 0, 0.46, 0, '#8a5a30', T.BARK]],
  mana: [[0.6, 0.62, 0.6, 0, -0.14, 0, '#4f7aff', T.CRYSTAL, { glow: 0.7 }], [0.28, 0.24, 0.28, 0, 0.28, 0, '#d8e8f0', T.ICE], [0.34, 0.14, 0.34, 0, 0.46, 0, '#8a5a30', T.BARK]],
  goud: [[0.84, 0.5, 0.16, 0, 0, 0, '#ffcf3e', T.METAL, { glow: 0.3 }], [0.5, 0.84, 0.16, 0, 0, 0, '#ffcf3e', T.METAL, { glow: 0.3 }], [0.68, 0.68, 0.15, 0, 0, 0, '#f0b42e', T.METAL, { glow: 0.3 }], [0.24, 0.42, 0.22, 0, 0, 0, '#fff0a0', T.METAL, { glow: 0.4 }]],
  essentie: [[0.5, 0.8, 0.5, 0, 0, 0, '#7affe0', T.CRYSTAL, { r: [0.3, 0.6, 0.35], glow: 0.9 }]],
  vlees: [[0.7, 0.56, 0.4, -0.1, 0.08, 0, '#b8462e', T.SKIN, { r: [0, 0.2, 0.5] }], [0.4, 0.3, 0.42, -0.16, 0.14, 0.02, '#e88a6a', T.SKIN, { r: [0, 0.2, 0.5] }], [0.5, 0.14, 0.14, 0.4, -0.34, 0, '#f4ecd8', T.BONE, { r: [0, 0, -0.7] }], [0.2, 0.2, 0.18, 0.6, -0.48, 0, '#f4ecd8', T.BONE, { r: [0, 0, 0.1] }]],
  kruid: [[0.08, 0.7, 0.08, 0, -0.2, 0, '#4f8a3a', T.BARK], [0.4, 0.08, 0.24, -0.2, -0.2, 0, '#6fb84a', T.LEAVES, { r: [0, 0, -0.5] }], [0.4, 0.08, 0.24, 0.2, -0.06, 0, '#6fb84a', T.LEAVES, { r: [0, 0, 0.5] }], ...[0, 1, 2, 3, 4].map((i) => [0.26, 0.26, 0.14, Math.sin(i * 1.257) * 0.24, 0.3 + Math.cos(i * 1.257) * 0.24, 0, '#ff9ad8', T.PLAIN, { glow: 0.6 }]), [0.22, 0.22, 0.2, 0, 0.3, 0.04, '#fff0a8', T.PLAIN, { glow: 1.2 }]],
  vis: fishParts(FISH.baars.look),
  veer: [[0.07, 1.5, 0.07, 0, -0.06, 0, '#fff0b0', T.PLAIN, { r: [0, 0, -0.4], glow: 0.6 }], ...[0, 1, 2, 3, 4, 5].map((i) => { const y = -0.24 + i * 0.17; return [0.5 - Math.abs(i - 2) * 0.09, 0.2, 0.08, y * 0.42, y, 0, ['#d8301a', '#ff5a1f', '#ff7a1f', '#ff9a2e', '#ffc02e', '#ffe95a'][i], T.FEATHER, { r: [0, 0, -0.4], glow: 0.5 }]; })],
  tas: [[0.86, 0.72, 0.42, 0, -0.12, 0, '#8a5a34', T.CLOTH], [0.9, 0.34, 0.48, 0, 0.18, 0, '#a8703f', T.CLOTH], [0.14, 0.2, 0.06, 0, 0, 0.25, '#e8bd4a', T.METAL], ...[-1, 1].flatMap((k) => [[0.26, 0.3, 0.16, k * 0.26, -0.24, 0.24, '#7a4a28', T.CLOTH], [0.1, 0.5, 0.08, k * 0.3, 0.08, 0.25, '#5a3a22', T.BARK]]), [0.4, 0.1, 0.1, 0, 0.44, 0, '#5a3a22', T.BARK], [1, 0.22, 0.26, 0, 0.52, -0.06, '#c23a2e', T.CLOTH]],
  kaart: [[1.24, 0.9, 0.05, 0, 0, 0, '#e8d4a0', T.CLOTH], [0.12, 0.98, 0.12, -0.62, 0, 0.02, '#c8a870', T.CLOTH], [0.12, 0.98, 0.12, 0.62, 0, 0.02, '#c8a870', T.CLOTH], [0.46, 0.12, 0.04, 0.24, 0.12, 0.04, '#e0302a', T.PLAIN, { r: [0, 0, 0.785], glow: 0.3 }], [0.46, 0.12, 0.04, 0.24, 0.12, 0.05, '#e0302a', T.PLAIN, { r: [0, 0, -0.785], glow: 0.3 }], ...[[-0.42, -0.28], [-0.24, -0.22], [-0.1, -0.1], [0.02, -0.18]].map(([x, y]) => [0.1, 0.08, 0.04, x, y, 0.04, '#7a5a34', T.PLAIN])],
  sleutel: [[0.5, 0.5, 0.14, 0, 0.4, 0, '#ffcf3e', T.METAL, { glow: 0.4 }], [0.2, 0.2, 0.16, 0, 0.4, 0.01, '#6a4a1c'], [0.14, 0.9, 0.14, 0, -0.2, 0, '#ffcf3e', T.METAL, { glow: 0.4 }], [0.3, 0.12, 0.14, 0.16, -0.56, 0, '#ffcf3e', T.METAL, { glow: 0.4 }], [0.22, 0.12, 0.14, 0.14, -0.34, 0, '#ffcf3e', T.METAL, { glow: 0.4 }]],
};
export function thingIcon(id) {
  if (cache.has(id)) return cache.get(id);
  setup();
  const g = new THREE.Group(), m = new THREE.Mesh(sharedGeo(THINGS[id]), solid);
  m.rotation.set(0.15, id === 'goud' ? 0.6 : 0.5, id === 'sleutel' ? -0.6 : 0);
  g.add(m);
  const url = snap(g, SIZE).toDataURL();
  cache.set(id, url);
  return url;
}

/** Plaatje van losse blokken, met onthouden resultaat. more = losse modellen die erbij horen. */
function shot(key, parts, turn, w = SIZE, h = SIZE, more = []) {
  if (cache.has(key)) return cache.get(key);
  setup();
  const g = new THREE.Group(), m = mesh(parts, false);
  m.rotation.set(turn[0], turn[1], turn[2] || 0);
  if (more.length) m.add(...more);
  g.add(m);
  const url = snap(g, h, w).toDataURL();
  dispose(g);
  cache.set(key, url);
  return url;
}
export const fishIcon = (id) => shot(`vis${id}`, fishParts(FISH[id].look), [0.12, -0.35, 0.06], 112);
/** Een elixer: een rond flesje in de kleur van de eigenschap. */
export const elixirIcon = (k) => { const c = ELIXIRS[k].color; return shot(`elixer${k}`, [[0.66, 0.44, 0.6, 0, -0.18, 0, c, T.CRYSTAL, { glow: 0.45 }], [0.46, 0.66, 0.46, 0, -0.16, 0, c, T.CRYSTAL, { glow: 0.45 }], [0.2, 0.36, 0.2, 0, 0.3, 0, '#d8e8f0', T.ICE], [0.3, 0.1, 0.3, 0, 0.44, 0, '#e8bd4a', T.METAL], [0.22, 0.2, 0.22, 0, 0.56, 0, '#b8834a', T.BARK], [0.26, 0.26, 0.05, 0, -0.16, 0.31, '#ffffff', T.PLAIN, { r: [0, 0, 0.785], glow: 0.5 }]], [0.15, -0.35]); };
/** Een stuk buit: vacht, tand, schat of trofee. */
export const spoilIcon = (id) => shot(`buit${id}`, spoilParts(id), SPOIL_TURN[SPOILS[id].look] || [0.15, -0.4]);
/** Voor een plaatje is een echte hengel te lang en te dun. */
export const rodIcon = (n) => shot(`hengel${n}`, rodParts(RODS[n].color).map(([w, h, d, x, y, z, ...rest]) => [w * 2.4, h * 2.4, d * 0.55, x * 2.4, y * 2.4, z * 0.55, ...rest]), [0.75, -0.9, 0.2]);
const VIEW = { boekenkast: [0.2, -1.15], haard: [0.2, 1.05], keuken: [0.4, 2.45], aquarium: [0.2, 2.75], werkbank: [0.35, -0.5], tuin: [0.6, -0.7], mand: [0.6, -0.5], standbeeld: [0.15, -0.4], trofeeen: [0.15, -0.35] };
/** Een stuk inrichting voor in je huis, met wat er later op of in komt te staan. */
export function homeIcon(id) {
  const parts = [...FURNITURE[id]], more = [];
  if (id === 'aquarium') { parts.push([2.06, 0.8, 0.5, -3.3, 1.24, 3.42, '#3f9ad8', T.PLAIN, { glow: 0.35 }]); for (const [k, x, y, turn] of [['goudkarper', -3.7, 1.36, 0], ['baars', -2.8, 1.2, Math.PI]]) { const m = mesh(fishParts(FISH[k].look), false); m.scale.setScalar(0.62); m.position.set(x, y, 3.1); m.rotation.y = turn; more.push(m); } }
  if (id === 'tuin') for (const z of [-1.6, 0, 1.6]) { const m = herbModel(); m.visible = true; m.position.set(7.1, 0.2, z); more.push(m); }
  if (id === 'mand') { const m = makeModel(PETS.vosje?.model || Object.values(PETS)[0].model).group; m.position.set(3.1, 0.16, -1.1); m.rotation.y = 0.5; more.push(m); }
  if (id === 'trofeeen') ['weide', 'bos', 'moeras', 'woestijn', 'sneeuw', 'vulkaan', 'schaduw'].forEach((z, i) => { const m = statue(BOSSES[ZONES[z].dungeon.boss].model, '#ffc23a', 0.8, 0.66); m.position.set(-2.4 + i * 0.735, 0.97, -3.42); more.push(m); });
  if (id === 'standbeeld') { const m = statue({ kind: 'humanoid', skin: '#f0c090', cloth: '#808080', weapon: 'zwaard' }, '#ffc23a', 2.1); m.position.set(3.5, 0.87, 5.6); more.push(m); }
  return shot(`huis${id}`, parts, VIEW[id], 116, 76, more);
}
/** Het huis zelf, voor op het bordje. */
export const houseIcon = () => shot('huis', ownHouse(new Site(4)).parts, [0.32, -0.6], 300, 220);
const LOT_VIEW = { tuin: [0.55, -0.5], markt: [0.3, -0.5], huizen: [0.32, -0.6], oven: [0.2, -0.6], kapel: [0.25, -0.65], toren: [0.12, -0.6], school: [0.28, -0.6], muur: [0.3, -KEEPS[0] + 0.3], beeld: [0.15, -0.4] };
/** Een bouwwerk van het dorp zoals het eruitziet als het klaar is. */
export function projectIcon(id) {
  const s = new Site(7), more = [];
  PIECES[id][0][0](s);
  // Van de muur alleen een toren met een stuk aan elke kant
  if (id === 'muur') { const x = Math.sin(KEEPS[0]) * 36, z = Math.cos(KEEPS[0]) * 36; s.parts = s.parts.filter((b) => Math.hypot(b[3] - x, b[5] - z) < 8.5); }
  if (id === 'beeld') { s.parts = [[1.8, 1.5, 1.8, 0, 0.75, 0, '#c4c0b8', T.STONE], [2.6, 0.3, 2.6, 0, 0.15, 0, '#a8a49c', T.STONE]]; const m = statue({ kind: 'humanoid', skin: '#f0c090', cloth: '#808080', weapon: 'zwaard' }, '#ffc23a', 3.3); m.position.y = 1.5; more.push(m); }
  return shot(`dorp${id}`, s.parts, LOT_VIEW[id], 116, 76, more);
}
/** Een kommetje met wat erin zit. */
export const dishIcon = (id) => { const c = RECIPES[id].color; return shot(`eten${id}`, [[1.1, 0.14, 1.1, 0, 0.16, 0, '#c9a070', T.BARK], [1, 0.3, 1, 0, -0.04, 0, '#a8784a', T.BARK], [0.76, 0.2, 0.76, 0, -0.26, 0, '#8a5a34', T.BARK], [0.9, 0.12, 0.9, 0, 0.2, 0, c, T.MUD], [0.4, 0.34, 0.4, -0.18, 0.36, 0.1, shade(c, 1.3), T.SKIN, { r: [0.3, 0.5, 0.2] }], [0.36, 0.3, 0.36, 0.22, 0.32, -0.08, shade(c, 0.7), T.SKIN, { r: [0.1, 1, 0.3] }], [0.22, 0.1, 0.3, 0.16, 0.42, 0.26, '#6fb84a', T.LEAVES, { r: [0.5, 0.6, 0.3] }], [0.12, 0.12, 0.12, -0.3, 0.46, 0.3, '#ffe0a0', T.PLAIN, { r: [0.4, 0.4, 0] }]], [0.5, 0.55, 0]); };

let portrait;
/** Draaiend beeld van je personage (of een vijand) op een 2D-canvas. */
export function drawModel(canvas, model, key, angle, o = {}) {
  setup();
  if (portrait?.key !== key) { if (portrait) dispose(portrait.rig.group); portrait = { key, rig: makeModel(model) }; }
  const { rig } = portrait;
  rig.animate({ t: performance.now() / 1000, walk: 0, move: 0, atk: 0, hover: 0, ...o });
  rig.group.rotation.y = angle;
  scene.add(rig.group);
  r.setSize(canvas.width, canvas.height, false);
  const H = Math.max(rig.height, rig.radius * 2.6) * 1.18, flat = canvas.width / canvas.height, D = (Math.max(H, (rig.radius * 3.2) / flat) / 2 / Math.tan((12 * Math.PI) / 180));
  cam.aspect = flat;
  cam.updateProjectionMatrix();
  cam.position.set(0, rig.height * 0.62, D);
  cam.lookAt(0, rig.height * 0.5, 0);
  r.render(scene, cam);
  scene.remove(rig.group);
  const x = canvas.getContext('2d');
  x.clearRect(0, 0, canvas.width, canvas.height);
  x.drawImage(r.domElement, 0, 0);
}
