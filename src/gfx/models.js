// Alle poppetjes en monsters, opgebouwd uit blokjes. Modellen kijken naar +z.
// makeModel(model) geeft een Rig: een groep met gewrichten en een animate-functie.
import * as THREE from 'three';
import { T } from './textures.js';
import { sharedGeo, shade, blend, rgb } from './build.js';
import { solid, flash, tinted, ghostly, glowing } from './material.js';
import { weaponParts, offhandParts } from './gear.js';
import { myceel, slak } from './models_zwam.js';
import { HATS_KOPER, keyParts, ketel, klokkenmaker, trein, watch } from './models_koper.js';
import { HATS_ZOUT, hannah, krab, niemand, prisma, vlinder, walvis } from './models_zout.js';
import { ballonkobold, bui, bulder, donderschaap, merrie, valk, vonk, weerhaan, windhoos } from './models_wolk.js';
import { badeend, duiker, garnaal, haai, inktklerk, kluizenaar, kogelvis, kraanvogel, kwal, murene, octaaf, schildpad, werpster } from './models_diep.js';
import { boekenwurm, gummetje, kat, kladversie, kommaatje, nietmachine, papiervlinder, passer, propje, punaise, punt, schaar, vliegtuigje, zetduivel, zilvervisje } from './models_einde.js';
import { clamp, lerp } from '../core/util.js';

const { sin, cos, PI, abs, max } = Math;

const SOFT = new Set([T.FUR, T.SKIN, T.SCALE]);

export class Rig {
  constructor(model) {
    this.model = model;
    this.scale = model.scale || 1;
    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.body.scale.setScalar(this.scale);
    this.group.add(this.body);
    this.j = {};
    this.meshes = [];
    this.base = solid;
    this.height = 1.9;
    this.radius = 0.45;
    this.phase = Math.random() * 10;
  }

  /** Gewricht met (optioneel) een mesh uit onderdelen eraan. */
  joint(name, x, y, z, parts, parent = this.body, mat) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    if (parts?.length) this.mesh(parts, g, mat);
    this.j[name] = g;
    return g;
  }

  mesh(parts, parent, mat) {
    if (this.model.metal) parts = parts.map((p) => (SOFT.has(p[7]) ? [...p.slice(0, 7), T.METAL, ...p.slice(8)] : p)); // van koper in plaats van vlees en bont
    const m = new THREE.Mesh(sharedGeo(parts), mat || this.base);
    m.castShadow = !mat || !mat.transparent;
    m.receiveShadow = !mat;
    if (!mat) this.meshes.push(m);
    parent.add(m);
    return m;
  }

  /** Verandert het uiterlijk: wit bij een klap, gekleurd bij ijs, gif of elite. */
  skin(mat) {
    const want = mat || this.base;
    if (want === this.current) return;
    this.current = want;
    for (const m of this.meshes) m.material = want;
  }
}

const HUMAN_EYE = '#2a1c14';

/** Hoofddeksels. s = de maat van het hoofd. */
const HATS = {
  ...HATS_KOPER,
  ...HATS_ZOUT,
  bandana: (s, c = '#a83a2e') => [[s + 0.05, 0.15, s + 0.05, 0, s * 0.88, 0, c, T.CLOTH], [s + 0.03, 0.07, s + 0.03, 0, s + 0.02, 0, c, T.CLOTH], [0.13, 0.11, 0.1, 0.05, s * 0.84, -s / 2 - 0.06, shade(c, 0.8), T.CLOTH], [0.08, 0.26, 0.05, 0.1, s * 0.6, -s / 2 - 0.07, c, T.CLOTH, { r: [0.15, 0, 0.3] }], [0.08, 0.2, 0.05, -0.02, s * 0.62, -s / 2 - 0.07, shade(c, 0.9), T.CLOTH, { r: [0.15, 0, -0.2] }]],
  tricorn: (s, c = '#2c2632') => [
    [s + 0.3, 0.05, s + 0.3, 0, s + 0.01, 0, c, T.CLOTH], [s + 0.02, 0.24, s + 0.02, 0, s + 0.13, -0.01, shade(c, 1.15), T.CLOTH],
    ...[-1, 1].flatMap((k) => [[0.05, 0.2, s + 0.46, k * (s / 2 + 0.06), s + 0.12, 0.07, c, T.CLOTH, { r: [0, k * -0.34, k * -0.16] }], [0.06, 0.05, s + 0.46, k * (s / 2 + 0.075), s + 0.22, 0.07, '#e8bd4a', T.METAL, { r: [0, k * -0.34, k * -0.16] }]]),
    [s + 0.32, 0.2, 0.05, 0, s + 0.12, -s / 2 - 0.13, c, T.CLOTH, { r: [-0.16, 0, 0] }], [s + 0.32, 0.05, 0.06, 0, s + 0.22, -s / 2 - 0.145, '#e8bd4a', T.METAL, { r: [-0.16, 0, 0] }],
  ],
  /** Een paddenstoel op je hoofd: brede rand, lichte lamellen en stippen. */
  zwam: (s, c = '#d0466c') => [
    [s + 0.34, 0.04, s + 0.34, 0, s - 0.01, 0, '#fff0d8', T.GILL, { glow: 0.4, fit: true }], [s + 0.5, 0.13, s + 0.28, 0, s + 0.06, 0, c, T.CAP], [s + 0.28, 0.13, s + 0.5, 0, s + 0.06, 0, c, T.CAP], [s + 0.4, 0.12, s + 0.4, 0, s + 0.06, 0, shade(c, 0.94), T.CAP],
    [s + 0.24, 0.13, s + 0.1, 0, s + 0.18, 0, blend(c, '#ffffff', 0.06), T.CAP], [s + 0.1, 0.13, s + 0.24, 0, s + 0.18, 0, blend(c, '#ffffff', 0.06), T.CAP], [s - 0.08, 0.1, s - 0.08, 0, s + 0.28, 0, blend(c, '#ffffff', 0.12), T.CAP],
    ...[[0.28, 0.12, 0.13], [-0.3, 0.02, 0.13], [0.06, -0.31, 0.13], [-0.08, 0.3, 0.13], [0.14, 0.17, 0.25], [-0.17, -0.12, 0.25], [0.02, 0.02, 0.34]].map(([x, z, y], i) => [0.09 + (i % 3) * 0.02, 0.03, 0.09 + (i % 2) * 0.03, x, s + y, z, '#fff2dc']),
  ],
  /** De pet van iemand die een fluitje heeft. */
  pet: (s, c = '#1e4a8a') => [[s + 0.1, 0.12, s + 0.1, 0, s + 0.05, 0, shade(c, 0.8), T.CLOTH], [s + 0.24, 0.12, s + 0.22, 0, s + 0.16, 0.02, c, T.CLOTH], [s + 0.12, 0.08, s + 0.1, 0, s + 0.25, 0, shade(c, 1.1), T.CLOTH], [s + 0.02, 0.05, 0.22, 0, s + 0.01, s / 2 + 0.12, '#14161e', T.PLAIN, { r: [0.22, 0, 0] }], [0.16, 0.14, 0.05, 0, s + 0.13, s / 2 + 0.12, '#ffc93a', T.METAL]],
  /** Een badmuts met stippen. */
  badmuts: (s, c = '#ff8ab8') => [[s + 0.07, 0.2, s + 0.07, 0, s - 0.03, 0, c, T.PLAIN], [s - 0.04, 0.14, s - 0.04, 0, s + 0.12, 0, c, T.PLAIN], [s + 0.1, 0.05, s + 0.1, 0, s - 0.11, 0, '#ffffff', T.PLAIN], ...[[-0.14, 0.02], [0.12, 0.05], [0, -0.05]].map(([x, y]) => [0.09, 0.09, 0.03, x, s + y, s / 2 + 0.035, '#ffffff', T.PLAIN])],
  zuidwester: (s, c = '#e8b02e') => [[s + 0.08, 0.22, s + 0.08, 0, s + 0.06, 0, c, T.CLOTH], [s - 0.08, 0.1, s - 0.08, 0, s + 0.2, 0, c, T.CLOTH], [s + 0.22, 0.05, 0.2, 0, s - 0.02, s / 2 + 0.1, shade(c, 0.9), T.CLOTH, { r: [0.25, 0, 0] }], [s + 0.3, 0.05, 0.42, 0, s - 0.1, -s / 2 - 0.17, shade(c, 0.9), T.CLOTH, { r: [-0.5, 0, 0] }], ...[-1, 1].map((k) => [0.2, 0.05, s + 0.16, k * (s / 2 + 0.1), s - 0.05, -0.02, shade(c, 0.9), T.CLOTH, { r: [0, 0, k * -0.4] }])],
};

function face(m, parts, s, z) {
  const glow = m.eyes ? 1.6 : 0, c = m.eyes || (m.bones ? '#1a1210' : HUMAN_EYE), y = s * 0.56, ex = s * 0.22;
  if (!m.eyes && !m.bones) for (const k of [-1, 1]) parts.push([0.1, 0.08, 0.02, k * (ex + 0.015), y, z, '#f4f0e8']);
  for (const k of [-1, 1]) parts.push([m.bones && !m.eyes ? 0.11 : 0.065, m.bones && !m.eyes ? 0.11 : 0.08, 0.03, k * ex, y, z + 0.004, c, T.PLAIN, { glow }]);
  if (m.cheeks) for (const k of [-1, 1]) parts.push([0.11, 0.08, 0.02, k * (ex + 0.05), s * 0.34, z + 0.002, m.cheeks]);
  if (m.glasses) { for (const k of [-1, 1]) parts.push([0.17, 0.15, 0.02, k * ex, y, z + 0.014, '#dff4ff', T.PLAIN, { glow: 0.3 }], [0.07, 0.08, 0.03, k * ex, y, z + 0.018, c], [0.19, 0.03, 0.03, k * ex, y + 0.08, z + 0.016, m.glasses, T.METAL], [0.19, 0.03, 0.03, k * ex, y - 0.08, z + 0.016, m.glasses, T.METAL], [0.03, 0.05, s * 0.5, k * (s / 2 + 0.01), y + 0.03, s * 0.22, m.glasses, T.METAL]); parts.push([0.08, 0.03, 0.03, 0, y + 0.02, z + 0.016, m.glasses, T.METAL]); }
  if (m.patch) parts.push([0.15, 0.14, 0.05, -ex, y, z + 0.012, '#14100e', T.CLOTH], [s + 0.04, 0.05, s + 0.04, 0, y + 0.09, 0, '#14100e', T.CLOTH, { r: [0, 0, -0.14] }]);
  if (m.bones) parts.push([0.05, 0.07, 0.03, 0, s * 0.36, z, '#1a1210'], [0.24, 0.025, 0.03, 0, s * 0.2, z, '#3a2f26']);
  else if (!m.mask && !m.beard) parts.push([0.14, 0.03, 0.02, 0, s * 0.22, z, shade(m.skin, 0.6)]);
}

function humanoid(r, m) {
  const b = m.bulky, w = b ? 0.86 : 0.56, th = b ? 0.82 : 0.66, d = b ? 0.5 : 0.3, hip = b ? 0.66 : 0.72, aw = b ? 0.3 : 0.19, s = b ? 0.5 : 0.46;
  const skinT = m.bones ? T.BONE : m.wraps ? T.CLOTH : T.SKIN, clothT = m.fur ? T.FUR : T.CLOTH;
  const legC = m.legs || (m.bones ? m.skin : shade(m.cloth, 0.6)), bootC = m.boots || (m.bones ? m.skin : '#3b2a1d'), trim = shade(m.cloth, 0.55);

  // Romp
  const torso = [];
  if (m.bones) {
    torso.push([0.1, th, 0.1, 0, th / 2, -0.04, m.skin, T.BONE], [0.42, 0.14, 0.24, 0, 0.08, 0, m.cloth, T.CLOTH]);
    for (const y of [0.26, 0.38, 0.5]) torso.push([0.46, 0.06, 0.26, 0, y, 0, m.skin, T.BONE]);
    torso.push([0.52, 0.09, 0.2, 0, th - 0.05, 0, m.skin, T.BONE]);
    if (m.robe) torso.push([0.6, th, 0.34, 0, th / 2, 0, m.cloth, T.CLOTH]);
  } else {
    torso.push([w, th, d, 0, th / 2, 0, m.cloth, m.wraps ? T.CLOTH : clothT]);
    if (!m.plate && !m.fur) torso.push([w + 0.02, 0.08, d + 0.02, 0, 0.1, 0, trim, T.CLOTH], [0.1, 0.1, 0.03, 0, 0.1, d / 2 + 0.02, '#e0b45a', T.METAL]);
    if (!m.robe && !m.plate && !m.wraps && !m.fur) torso.push([0.16, 0.12, 0.03, 0, th - 0.06, d / 2 + 0.005, m.skin, T.SKIN]);
  }
  if (m.wraps) for (const [y, x] of [[0.16, 0.02], [0.34, -0.03], [0.52, 0.03]]) torso.push([w + 0.04, 0.09, d + 0.04, x, y, 0, shade(m.skin, 0.86), T.CLOTH, { r: [0, 0, x * 3] }]);
  if (m.plate) torso.push([w + 0.08, th * 0.66, d + 0.1, 0, th * 0.64, 0, m.plate, T.METAL], [0.12, th * 0.5, 0.04, 0, th * 0.62, d / 2 + 0.06, shade(m.plate, 1.25), T.METAL], [w + 0.04, 0.14, d + 0.06, 0, 0.1, 0, trim, T.CLOTH]);
  if (m.belly) torso.push([w * 0.8, th * 0.62, 0.22, 0, th * 0.36, d / 2 + 0.06, shade(m.skin, 1.05), T.SKIN]);
  if (m.dial) torso.push([0.34, 0.34, 0.06, 0, th * 0.55, d / 2 + 0.03, '#d8a24a', T.METAL], [0.28, 0.28, 0.08, 0, th * 0.55, d / 2 + 0.03, '#f4ead0', T.DIAL, { fit: true, glow: 0.6 }]);
  if (m.chain) torso.push([0.34, 0.05, 0.03, 0, th - 0.12, d / 2 + 0.02, '#ffcf3e', T.METAL], [0.13, 0.13, 0.04, 0, th - 0.24, d / 2 + 0.03, '#ffcf3e', T.METAL]);
  if (m.robe) torso.push([w + 0.06, hip * 0.5, d + 0.08, 0, -hip * 0.22, 0, m.cloth, T.CLOTH], [w + 0.16, hip * 0.48, d + 0.18, 0, -hip * 0.7, 0, shade(m.cloth, 0.86), T.CLOTH], [w + 0.19, 0.06, d + 0.21, 0, -hip * 0.9, 0, m.plate || '#d8b45a', T.CLOTH]);
  if (m.sack) torso.push([0.62, 0.66, 0.46, 0, 0.42, -0.4, '#a8783e', T.CLOTH], [0.26, 0.14, 0.2, 0, 0.8, -0.38, '#7a5228', T.CLOTH], [0.14, 0.1, 0.1, 0.16, 0.78, -0.3, '#ffcf3e', T.METAL, { glow: 0.6 }]);
  if (m.spikes) for (const k of [-1, 1]) torso.push([0.1, 0.34, 0.1, k * (w / 2 + 0.16), th + 0.16, 0, shade(m.plate || m.cloth, 1.3), T.METAL, { r: [0, 0, k * -0.35] }]);
  r.joint('torso', 0, hip, 0, torso);

  // Hoofd
  const head = [[s, s, s, 0, s / 2, 0, m.skin, skinT]];
  face(m, head, s, s / 2);
  if (m.nose) head.push([0.09, 0.16, 0.16, 0, s * 0.42, s / 2 + 0.06, shade(m.skin, 0.9), T.SKIN]);
  if (m.wraps) for (const y of [0.12, 0.38]) head.push([s + 0.03, 0.08, s + 0.03, 0, y, 0, shade(m.skin, 0.85), T.CLOTH, { r: [0, 0, y - 0.2] }]);
  if (m.hair) head.push([s + 0.05, 0.12, s + 0.05, 0, s, 0, m.hair, T.FUR], [s + 0.05, s * 0.7, 0.1, 0, s * 0.66, -s / 2, m.hair, T.FUR], [0.06, s * 0.45, s * 0.6, -s / 2 - 0.01, s * 0.78, -0.08, m.hair, T.FUR], [0.06, s * 0.45, s * 0.6, s / 2 + 0.01, s * 0.78, -0.08, m.hair, T.FUR]);
  if (m.beard) head.push([s * 0.82, 0.2, 0.09, 0, 0.09, s / 2 + 0.03, m.beard, T.FUR], [s * 0.5, 0.14, 0.08, 0, -0.06, s / 2 + 0.03, m.beard, T.FUR]);
  if (m.mask) head.push([s + 0.05, s * 0.42, s + 0.05, 0, s * 0.2, 0, m.mask, T.CLOTH], [s + 0.06, 0.12, s + 0.06, 0, s, 0, m.mask, T.CLOTH], [0.12, 0.3, 0.06, 0.1, s * 0.6, -s / 2 - 0.04, m.mask, T.CLOTH]);
  if (m.goggles) head.push([s + 0.04, 0.07, s + 0.04, 0, s * 0.62, 0, '#4a3020', T.CLOTH], [0.15, 0.14, 0.06, -0.11, s * 0.6, s / 2 + 0.03, '#8fe8ff', T.METAL, { glow: 0.5 }], [0.15, 0.14, 0.06, 0.11, s * 0.6, s / 2 + 0.03, '#8fe8ff', T.METAL, { glow: 0.5 }]);
  if (m.hood) head.push([s + 0.1, 0.1, s + 0.1, 0, s + 0.02, -0.02, m.cloth, T.CLOTH], [s + 0.1, s, 0.1, 0, s / 2, -s / 2 - 0.03, m.cloth, T.CLOTH], [0.08, s, s + 0.06, -s / 2 - 0.02, s / 2, -0.02, m.cloth, T.CLOTH], [0.08, s, s + 0.06, s / 2 + 0.02, s / 2, -0.02, m.cloth, T.CLOTH], [0.2, 0.16, 0.2, 0, s + 0.08, -0.18, shade(m.cloth, 0.9), T.CLOTH]);
  if (m.helm) head.push([s + 0.09, s * 0.5, s + 0.09, 0, s * 0.86, 0, m.helm, T.METAL], [0.08, s * 0.5, 0.05, 0, s * 0.5, s / 2 + 0.05, m.helm, T.METAL], [0.08, 0.14, s + 0.12, 0, s * 1.16, 0, shade(m.helm, 1.25), T.METAL], [0.07, s * 0.5, s * 0.7, -s / 2 - 0.02, s * 0.4, -0.06, m.helm, T.METAL], [0.07, s * 0.5, s * 0.7, s / 2 + 0.02, s * 0.4, -0.06, m.helm, T.METAL]);
  if (m.hat === 'straw') head.push([0.86, 0.05, 0.86, 0, s, 0, '#e0c060', T.THATCH], [0.42, 0.18, 0.42, 0, s + 0.1, 0, '#d8b450', T.THATCH], [0.44, 0.06, 0.44, 0, s + 0.05, 0, '#a83a2a', T.CLOTH]);
  else if (HATS[m.hat]) head.push(...HATS[m.hat](s, m.hatColor));
  else if (m.hat) head.push([0.82, 0.05, 0.82, 0, s, 0, '#2a1c38', T.CLOTH], [0.42, 0.2, 0.42, 0, s + 0.12, 0, '#2a1c38', T.CLOTH], [0.28, 0.2, 0.28, 0.03, s + 0.3, -0.03, '#2a1c38', T.CLOTH], [0.15, 0.2, 0.15, 0.1, s + 0.47, -0.08, '#2a1c38', T.CLOTH], [0.44, 0.06, 0.44, 0, s + 0.06, 0, '#9be05a', T.CLOTH]);
  if (m.ears) for (const k of [-1, 1]) head.push([0.28, 0.13, 0.06, k * (s / 2 + 0.12), s * 0.56, 0, m.skin, T.SKIN, { r: [0, k * 0.4, k * 0.3] }]);
  if (m.horns) for (const k of [-1, 1]) head.push([0.1, 0.2, 0.1, k * (s / 2 - 0.02), s + 0.06, 0.04, '#e8dcc0', T.BONE, { r: [0, 0, k * -0.5] }], [0.07, 0.18, 0.07, k * (s / 2 + 0.06), s + 0.2, 0.04, '#cbbd9a', T.BONE, { r: [0, 0, k * 0.1] }]);
  if (m.crown) {
    head.push([s + 0.1, 0.12, s + 0.1, 0, s + 0.05, 0, '#ffcf3e', T.METAL, { glow: 0.15 }]);
    for (const [x, z] of [[-1, 1], [0, 1], [1, 1], [-1, -1], [1, -1], [-1, 0], [1, 0]]) head.push([0.09, x && z ? 0.2 : 0.14, 0.09, x * (s / 2), s + 0.17, z * (s / 2), '#ffcf3e', T.METAL, { glow: 0.15 }]);
    head.push([0.09, 0.09, 0.05, 0, s + 0.05, s / 2 + 0.06, '#ff3a5a', T.CRYSTAL, { glow: 0.8 }]);
  }
  if (m.iceCrown) for (let i = -2; i <= 2; i++) head.push([0.09, 0.42 - abs(i) * 0.09, 0.07, i * 0.12, s + 0.2 - abs(i) * 0.04, 0.08 - abs(i) * 0.06, '#bff0ff', T.CRYSTAL, { r: [0, 0, i * -0.2], glow: 0.5 }]);
  r.joint('head', 0, th, 0, head, r.j.torso);

  // Armen en benen
  const al = b ? 0.76 : 0.62, sleeve = m.bones ? m.skin : m.plate || m.cloth, sleeveT = m.bones ? T.BONE : m.plate ? T.METAL : clothT, ax = m.bones ? 0.32 : w / 2 + aw / 2;
  const armP = (k) => {
    const p = m.bones && !m.robe ? [[0.09, al, 0.09, 0, -al / 2 + 0.06, 0, m.skin, T.BONE]] : [[aw, al * 0.62, aw + 0.04, 0, -al * 0.22, 0, sleeve, sleeveT], [aw - 0.02, al * 0.42, aw, 0, -al * 0.72, 0, m.fur ? m.cloth : m.wraps ? shade(m.skin, 0.94) : m.skin, m.fur ? T.FUR : skinT]];
    if (m.plate) p.push([aw + 0.14, 0.2, aw + 0.16, k * 0.03, 0.02, 0, shade(m.plate, 1.12), T.METAL]);
    if (m.fur) p.push([aw + 0.02, 0.12, aw + 0.02, 0, -al * 0.94, 0.02, m.skin, T.SKIN]);
    return p;
  };
  r.joint('armL', -ax, th - 0.1, 0, armP(-1), r.j.torso);
  r.joint('armR', ax, th - 0.1, 0, armP(1), r.j.torso);
  const lw = b ? 0.32 : 0.24, lx = m.bones ? 0.13 : w * 0.25;
  const legP = m.bones && !m.robe ? [[0.1, hip, 0.1, 0, -hip / 2, 0, m.skin, T.BONE], [0.13, 0.08, 0.26, 0, -hip + 0.04, 0.06, m.skin, T.BONE]] : [[lw, hip * 0.72, lw + 0.03, 0, -hip * 0.36, 0, legC, m.fur ? T.FUR : T.CLOTH], [lw + 0.03, hip * 0.3, lw + 0.12, 0, -hip * 0.85, 0.03, bootC, m.fur ? T.FUR : T.BARK]];
  r.joint('legL', -lx, hip, 0, legP);
  r.joint('legR', lx, hip, 0, legP);

  // Losse spullen
  if (m.cape) r.joint('cape', 0, th - 0.02, -d / 2 - 0.05, [[w + 0.06, b ? 1.15 : 1, 0.05, 0, b ? -0.56 : -0.49, 0, m.cape, T.CLOTH], [w + 0.1, 0.1, 0.1, 0, 0, 0.02, shade(m.cape, 1.25), T.CLOTH]], r.j.torso);
  if (m.tail) r.joint('tail', 0, 0.1, -d / 2, [[0.09, 0.09, 0.4, 0, -0.04, -0.2, m.skin, T.SKIN], [0.08, 0.3, 0.08, 0, 0.1, -0.42, m.skin, T.SKIN], [0.2, 0.14, 0.08, 0, 0.3, -0.42, shade(m.skin, 0.7), T.SKIN]], r.j.torso);
  if (m.weapon) {
    const g = r.joint('weapon', 0, -al + 0.12, 0.06, weaponParts(m.weapon, m.gear || { color: m.weaponColor || '#aab4c0', trim: '#6a5030', glow: 0, orb: m.eyes || m.glow || m.cloth, fancy: 0 }), r.j.armR);
    const bow = m.weapon === 'boog' || m.weapon === 'kruisboog';
    g.rotation.set(m.weapon === 'staf' ? 0.1 : bow ? 0 : 1.35, bow ? PI / 2 : 0, 0);
    if (m.weapon === 'staf') g.position.y += 0.1;
    if (m.weapon === 'kruisboog') g.rotation.set(1.5, 0, 0);
    if (m.weapon === 'dolk') g.scale.setScalar(1.15);
  }
  if (m.shield) {
    const g = r.joint('shield', -0.1, -0.36, 0.16, offhandParts('schild', { color: m.shield, trim: shade(m.shield, 1.4), glow: 0, fancy: 1 }), r.j.armL);
    g.rotation.y = -0.25;
  }
  if (m.claw) r.joint('claw', -0.02, -al + 0.14, 0.02, [
    [0.4, 0.3, 0.42, 0, 0.02, 0, shade(m.claw, 0.8), T.SCALE], [0.54, 0.46, 0.34, 0, -0.32, 0.02, m.claw, T.SCALE], [0.62, 0.1, 0.4, 0, -0.14, 0.02, '#e8a06a', T.SCALE],
    [0.24, 0.62, 0.28, -0.17, -0.8, 0.02, m.claw, T.SCALE, { r: [0, 0, 0.12] }], [0.15, 0.46, 0.2, 0.2, -0.72, 0.02, shade(m.claw, 0.9), T.SCALE, { r: [0, 0, -0.22] }], ...[-0.62, -0.78, -0.94].map((y) => [0.09, 0.07, 0.16, -0.05, y, 0.02, '#f4e8d0', T.BONE]),
  ], r.j.armL);
  if (m.key) r.joint('key', 0, th * 0.6, -d / 2, keyParts(m.key), r.j.torso);
  if (m.bomb) r.joint('bomb', 0, 0.42, 0.42, [[0.42, 0.42, 0.42, 0, 0, 0, '#2a2a32', T.METAL], [0.12, 0.1, 0.12, 0, 0.25, 0, '#6a6a72', T.METAL], [0.05, 0.16, 0.05, 0, 0.36, 0, '#d8b878', T.CLOTH], [0.09, 0.09, 0.09, 0, 0.46, 0, '#ffb02e', T.PLAIN, { glow: 2.5 }]], r.j.torso);

  r.height = (hip + th + s + (m.helm || m.crown ? 0.15 : 0)) * r.scale;
  r.radius = (b ? 0.58 : 0.4) * r.scale;
  r.eye = (hip + th + s * 0.5) * r.scale;
  r.headBox = { y0: (hip + th - 0.05) * r.scale, r: 0.36 * r.scale };
  const caster = m.weapon === 'staf', shooter = m.weapon === 'boog' || m.weapon === 'kruisboog', slouch = m.slouch || m.wraps;
  r.animate = (a) => {
    const j = r.j, sw = sin(a.walk * (b ? 5 : 7)) * a.move, breathe = sin(a.t * 2 + r.phase);
    j.legL.rotation.x = sw * 0.85;
    j.legR.rotation.x = -sw * 0.85;
    j.torso.rotation.set(slouch ? 0.22 : a.move * 0.1, sw * 0.08, 0);
    r.body.position.y = abs(cos(a.walk * (b ? 5 : 7))) * a.move * 0.07 * r.scale + (a.hover || 0);
    j.head.rotation.set((slouch ? -0.1 : 0) + breathe * 0.02 - (a.look || 0), sin(a.t * 0.7 + r.phase) * 0.18 * (1 - a.move), slouch ? 0.12 : 0);
    j.armL.rotation.set(-sw * 0.7 + (slouch ? -1.15 : 0), 0, -0.06 - breathe * 0.02);
    j.armR.rotation.set(sw * 0.6 + (slouch ? -1.25 : m.weapon ? -0.35 : 0), 0, 0.06 + breathe * 0.02);
    if (m.shield) j.armL.rotation.set(-0.75 + sw * 0.1, 0.35, 0);
    if (m.bomb) { j.armL.rotation.set(-1.1, 0.5, 0); j.armR.rotation.set(-1.1, -0.5, 0); }
    if (j.key) { if (!a.slump) r.wound = a.t; j.key.rotation.z = (r.wound || 0) * 3.4; }
    if (a.slump) { j.torso.rotation.x = 0.44; j.head.rotation.set(0.6, 0, 0.12); j.armL.rotation.set(-0.46, 0, 0); j.armR.rotation.set(-0.46, 0, 0); return; }
    if (a.talk) { j.armR.rotation.x = -0.7 - sin(a.t * 6) * 0.25; j.head.rotation.x += sin(a.t * 7) * 0.05; }
    if (j.cape) j.cape.rotation.x = 0.1 + a.move * 0.55 + sin(a.t * 3 + r.phase) * 0.05 * (1 + a.move * 2);
    if (j.tail) j.tail.rotation.y = sin(a.t * 3 + r.phase) * 0.4;
    if (a.atk > 0) {
      const k = a.atk;
      if (caster) { const u = sin(min01(k * 1.3) * PI); j.armR.rotation.x = lerp(-0.35, -2.5, u); j.armL.rotation.x = lerp(0, -2.2, u); }
      else if (shooter) { j.armR.rotation.set(-1.5, 0, 0); j.armL.rotation.set(-1.5 + (k > 0.6 ? 0.3 : 0), 0.5, 0); }
      else {
        // Eerst uithalen, dan in één ruk naar beneden.
        const x = k < 0.6 ? lerp(-0.4, -2.7, ease(k / 0.6)) : lerp(-2.7, 0.35, ease((k - 0.6) / 0.25));
        j.armR.rotation.set(x, 0, 0.1);
        j.torso.rotation.y = k < 0.6 ? -0.35 * ease(k / 0.6) : lerp(-0.35, 0.4, ease((k - 0.6) / 0.25));
        if (slouch || b || !m.weapon) j.armL.rotation.x = x * 0.9;
        if (m.hold === 'thrust') { j.armR.rotation.x = -1.4; }
      }
    }
    if (a.block) { j.armL.rotation.set(-1.45, 0.75, 0); }
    if (a.sit) { j.legL.rotation.x = j.legR.rotation.x = -1.5; }
    if (a.kneel) { // op zijn knieën, met gebogen hoofd en open handen
      const q = a.kneel;
      r.body.position.y -= q * (hip - 0.12) * r.scale;
      j.legL.rotation.x = j.legR.rotation.x = 1.45 * q;
      j.torso.rotation.x += 0.28 * q;
      j.head.rotation.x += 0.45 * q;
      j.armL.rotation.set(lerp(j.armL.rotation.x, -0.7, q), 0, -0.5 * q);
      j.armR.rotation.set(lerp(j.armR.rotation.x, -0.7, q), 0, 0.5 * q);
    }
  };
}
const min01 = (v) => clamp(v, 0, 1);
const ease = (v) => { v = min01(v); return v * v * (3 - 2 * v); };

function slime(r, m) {
  const d = shade(m.skin, 0.62), l = blend(m.skin, '#ffffff', 0.35), tex = m.glow ? T.MAGMA : T.CRYSTAL, g = m.glow ? 0.35 : 0;
  const j = r.joint('blob', 0, 0, 0, [[0.62, 0.42, 0.62, 0, 0.36, 0, d, T.PLAIN, { glow: g }]]);
  for (const [i, k] of [-1, 1].entries()) r.mesh([[0.15, 0.2, 0.06, k * 0.2, 0.52, 0.47, '#fff', T.PLAIN], [0.08, 0.12, 0.07, k * 0.19 + 0.01, 0.5, 0.48, '#16202a', T.PLAIN], [0.03, 0.04, 0.075, k * 0.19 + 0.03, 0.54, 0.482, '#fff', T.PLAIN]], j).name = `eye${i}`;
  r.mesh([[0.2, 0.05, 0.05, 0, 0.32, 0.47, '#16202a', T.PLAIN]], j);
  // Doorzichtige gelei om de kern heen.
  r.mesh([[0.94, 0.72, 0.94, 0, 0.36, 0, m.skin, tex, { glow: g }], [0.72, 0.12, 0.72, 0, 0.77, 0, l, tex, { glow: g }]], j, m.glow ? undefined : ghostly(0.72));
  r.height = 0.9 * r.scale;
  r.radius = 0.5 * r.scale;
  r.eye = 0.5 * r.scale;
  r.animate = (a) => {
    const h = a.hop ?? 0, sq = h > 0 ? 1 + sin(h * PI) * 0.28 : 1 - max(0, sin(a.t * 3 + r.phase)) * 0.09, at = a.atk > 0 ? sin(min01(a.atk) * PI) * 0.3 : 0;
    j.scale.set(1 / Math.sqrt(sq) + at * 0.3, sq - at * 0.6, 1 / Math.sqrt(sq) + at);
    r.body.position.y = h > 0 ? sin(h * PI) * 0.75 * r.scale : 0;
  };
}

// Viervoeters: maten per soort. b = romp [breed, hoog, lang], l = pootlengte, h = kop, n = snuit.
const BEASTS = {
  wolf: { b: [0.42, 0.44, 1.05], l: 0.5, lw: 0.14, h: [0.38, 0.36, 0.36], n: [0.2, 0.18, 0.28], neck: 0.18, ears: 'point', tail: 0.55, belly: true },
  hound: { b: [0.46, 0.46, 1.05], l: 0.52, lw: 0.15, h: [0.4, 0.38, 0.38], n: [0.24, 0.2, 0.32], neck: 0.2, ears: 'point', tail: 0.5, fire: true, spine: true },
  boar: { b: [0.62, 0.62, 1.15], l: 0.36, lw: 0.17, h: [0.48, 0.46, 0.44], n: [0.24, 0.2, 0.18], neck: 0, ears: 'small', tail: 0.2, tusks: true, mane: true },
  bear: { b: [0.78, 0.76, 1.3], l: 0.5, lw: 0.26, h: [0.52, 0.48, 0.46], n: [0.26, 0.2, 0.22], neck: 0.05, ears: 'round', tail: 0.1 },
  sheep: { b: [0.74, 0.7, 1], l: 0.4, lw: 0.13, h: [0.34, 0.36, 0.4], n: [0.22, 0.2, 0.08], neck: 0.16, ears: 'side', tail: 0.12, wool: true },
  cow: { b: [0.7, 0.66, 1.2], l: 0.5, lw: 0.18, h: [0.42, 0.42, 0.42], n: [0.34, 0.2, 0.14], neck: 0.12, ears: 'side', tail: 0.6, horns: true, spots: true },
  deer: { b: [0.4, 0.46, 1], l: 0.72, lw: 0.1, h: [0.28, 0.3, 0.32], n: [0.17, 0.16, 0.2], neck: 0.5, ears: 'side', tail: 0.14, antlers: true, belly: true },
  rabbit: { b: [0.42, 0.42, 0.62], l: 0.18, lw: 0.13, h: [0.36, 0.34, 0.34], n: [0.16, 0.12, 0.05], neck: 0.12, ears: 'long', tail: 0.14 },
  camel: { b: [0.56, 0.56, 1.2], l: 0.8, lw: 0.14, h: [0.28, 0.28, 0.4], n: [0.2, 0.18, 0.2], neck: 0.6, ears: 'small', tail: 0.4, hump: true },
  horse: { b: [0.54, 0.56, 1.3], l: 0.78, lw: 0.15, h: [0.28, 0.34, 0.5], n: [0.22, 0.24, 0.24], neck: 0.6, ears: 'point', tail: 0.7, hair: true },
  cat: { b: [0.34, 0.34, 0.8], l: 0.34, lw: 0.1, h: [0.36, 0.34, 0.32], n: [0.16, 0.1, 0.06], neck: 0.14, ears: 'point', tail: 0.75, up: true },
};

function beast(r, m) {
  const o = BEASTS[m.look], [w, h, len] = o.b, by = o.l + h / 2, dark = m.cloth, eye = m.eyes || '#1a1210', glow = m.eyes ? 1.6 : 0;
  const coat = o.wool ? T.THATCH : T.FUR;
  const body = [[w, h, len, 0, 0, 0, m.skin, coat]];
  if (o.belly) body.push([w * 0.7, 0.08, len * 0.9, 0, -h / 2 - 0.02, 0, blend(m.skin, '#ffffff', 0.35), T.FUR]);
  if (o.spots) body.push([w + 0.02, h * 0.5, len * 0.3, 0, 0.08, 0.2, dark, T.FUR], [w + 0.02, h * 0.42, len * 0.22, 0, -0.04, -0.36, dark, T.FUR]);
  if (o.mane) body.push([w * 0.3, 0.16, len * 0.8, 0, h / 2 + 0.05, 0.05, dark, T.FUR]);
  if (o.hump) body.push([w * 0.7, 0.36, 0.42, 0, h / 2 + 0.14, -0.05, dark, T.FUR], [w * 0.5, 0.16, 0.26, 0, h / 2 + 0.36, -0.05, dark, T.FUR]);
  if (m.caps) for (const [x, z, s] of [[0.1, 0.3, 0.26], [-0.12, 0.02, 0.34], [0.08, -0.28, 0.22]]) body.push([0.07, 0.16, 0.07, x, h / 2 + 0.07, z, '#f0e6d8', T.SKIN], [s, 0.1, s, x, h / 2 + 0.18, z, m.caps, T.CAP, { glow: 0.7 }]);
  if (o.wool) body.push([w * 0.82, 0.12, len * 0.86, 0, h / 2 + 0.04, 0, '#ffffff', T.THATCH]);
  if (o.spine) for (let i = 0; i < 5; i++) body.push([0.1, 0.22 - abs(i - 2) * 0.03, 0.14, 0, h / 2 + 0.1, 0.36 - i * 0.2, dark, T.LAVA, { glow: 1, r: [-0.35, 0, 0] }]);
  if (m.stack) body.push([0.16, 0.44, 0.16, 0, h / 2 + 0.2, 0.26, '#5a5f68', T.METAL], [0.24, 0.08, 0.24, 0, h / 2 + 0.44, 0.26, '#c4744a', T.METAL], [w + 0.04, h * 0.7, 0.1, 0, 0, 0.34, '#d8a24a', T.METAL], [w + 0.04, h * 0.7, 0.1, 0, 0, -0.3, '#d8a24a', T.METAL], ...[-1, 1].map((k) => [0.03, 0.2, 0.3, k * (w / 2 + 0.01), 0, 0.02, '#ff8a2e', T.MAGMA, { glow: 1.4 }]));
  if (m.saddle) body.push([w + 0.08, 0.1, 0.52, 0, h / 2 + 0.03, 0, '#7a3a22', T.CLOTH], [w * 0.7, 0.14, 0.12, 0, h / 2 + 0.12, 0.26, '#5a2a18', T.BARK], [w * 0.8, 0.2, 0.1, 0, h / 2 + 0.14, -0.27, '#5a2a18', T.BARK], [w + 0.12, h * 0.7, 0.36, 0, 0, 0, '#a83a2a', T.CLOTH]);
  r.joint('trunk', 0, by, 0, body);

  // Nek en kop
  const [hw, hh, hl] = o.h, [nw, nh, nl] = o.n, up = o.neck;
  const nk = r.joint('neck', 0, h * 0.28, len / 2 - 0.06, up > 0.3 ? [[hw * 0.8, up + 0.2, hw * 0.95, 0, up / 2, 0.04, m.skin, coat]] : [[hw * 0.9, hh * 0.9, 0.3, 0, 0.02, 0.04, m.skin, coat]], r.j.trunk);
  if (o.hair) r.mesh([[0.1, up + 0.3, 0.2, 0, up / 2 + 0.1, -0.16, m.glow ? '#8a3fd0' : dark, m.glow ? T.LAVA : T.FUR, { glow: m.glow ? 0.5 : 0 }]], nk);
  if (up > 0.3) nk.rotation.x = o.hump ? 0.5 : 0.42;
  const head = [[hw, hh, hl, 0, 0, 0, o.wool ? dark : m.skin, o.wool ? T.FUR : coat], [nw, nh, nl, 0, -hh * 0.18, hl / 2 + nl / 2 - 0.02, o.wool ? dark : o.belly || o.fire ? blend(m.skin, '#ffffff', o.fire ? 0 : 0.3) : shade(m.skin, 0.88), T.FUR], [nw * 0.6, 0.07, 0.04, 0, -hh * 0.18 + nh / 2 - 0.03, hl / 2 + nl, '#1a1210']];
  for (const k of [-1, 1]) {
    head.push([0.05, 0.08, 0.05, k * (hw / 2 - 0.02), hh * 0.14, hl / 2 - 0.03, eye, T.PLAIN, { glow }]);
    if (o.ears === 'point') head.push([0.11, 0.17, 0.06, k * hw * 0.32, hh / 2 + 0.07, -0.06, dark, T.FUR]);
    if (o.ears === 'round') head.push([0.15, 0.14, 0.07, k * hw * 0.4, hh / 2 + 0.05, -0.04, dark, T.FUR]);
    if (o.ears === 'small') head.push([0.12, 0.12, 0.05, k * hw * 0.4, hh / 2 + 0.03, -0.06, dark, T.FUR]);
    if (o.ears === 'side') head.push([0.18, 0.1, 0.06, k * (hw / 2 + 0.08), hh * 0.26, -0.08, o.wool ? dark : m.skin, T.FUR, { r: [0, 0, k * -0.25] }]);
    if (o.ears === 'long') head.push([0.11, 0.46, 0.07, k * hw * 0.26, hh / 2 + 0.22, -0.06, m.skin, T.FUR, { r: [-0.15, 0, k * -0.1] }], [0.05, 0.34, 0.08, k * hw * 0.26, hh / 2 + 0.22, -0.05, '#e8a8a0', T.FUR, { r: [-0.15, 0, k * -0.1] }]);
    if (o.tusks) head.push([0.06, 0.18, 0.06, k * nw * 0.62, -hh * 0.1, hl / 2 + nl * 0.6, '#f0e6cc', T.BONE, { r: [-0.4, 0, 0] }]);
    if (o.horns) head.push([0.16, 0.08, 0.08, k * (hw / 2 + 0.04), hh / 2 + 0.02, 0, '#e8dcc0', T.BONE], [0.07, 0.16, 0.07, k * (hw / 2 + 0.12), hh / 2 + 0.1, 0, '#e8dcc0', T.BONE]);
    if (o.antlers) head.push([0.05, 0.42, 0.05, k * 0.12, hh / 2 + 0.2, -0.06, dark, T.BONE, { r: [-0.3, 0, k * -0.4], glow }], [0.04, 0.24, 0.04, k * 0.28, hh / 2 + 0.36, -0.02, dark, T.BONE, { r: [0.5, 0, k * -0.2], glow }], [0.04, 0.2, 0.04, k * 0.18, hh / 2 + 0.22, 0.06, dark, T.BONE, { r: [0.9, 0, 0], glow }], ...(m.glow ? [[0.04, 0.3, 0.04, k * 0.36, hh / 2 + 0.56, 0.02, dark, T.BONE, { r: [0.2, 0, k * 0.3], glow }], [0.04, 0.24, 0.04, k * 0.22, hh / 2 + 0.52, -0.1, dark, T.BONE, { r: [-0.5, 0, k * -0.1], glow }]] : []));
    if (o.fire || m.look === 'wolf' || m.look === 'bear') head.push([0.04, 0.08, 0.04, k * nw * 0.32, -hh * 0.18 - nh / 2 - 0.02, hl / 2 + nl * 0.75, '#fff8e8', T.BONE]);
  }
  r.joint('head', 0, up > 0.3 ? up + 0.14 : up + 0.02, up > 0.3 ? 0.12 : 0.24, head, nk);
  if (up > 0.3) r.j.head.rotation.x = -nk.rotation.x;

  const legP = [[o.lw, o.l + 0.08, o.lw + 0.02, 0, -o.l / 2 - 0.04, 0, m.look === 'cow' || m.look === 'sheep' ? (o.wool ? dark : m.skin) : shade(m.skin, 0.88), T.FUR], [o.lw + 0.03, 0.1, o.lw + 0.08, 0, -o.l - 0.02, 0.03, o.fire ? '#ff6a1f' : shade(dark, 0.7), o.fire ? T.LAVA : T.FUR, { glow: o.fire ? 0.6 : 0 }]];
  for (const [n, x, z] of [['fl', -1, 1], ['fr', 1, 1], ['bl', -1, -1], ['br', 1, -1]]) r.joint(n, x * (w / 2 - o.lw / 2), o.l + 0.06, z * (len / 2 - o.lw), legP);
  const tp = o.up ? [[0.09, o.tail, 0.09, 0, o.tail / 2, 0, m.skin, T.FUR], [0.1, 0.12, 0.1, 0, o.tail, 0, dark, T.FUR]] : [[o.hair ? 0.18 : 0.12, o.tail, o.hair ? 0.16 : 0.12, 0, -o.tail / 2, 0, o.fire ? '#ff6a1f' : o.wool ? '#ffffff' : dark, o.fire ? T.LAVA : T.FUR, { glow: o.fire || m.glow ? 0.6 : 0 }]];
  r.joint('tail', 0, h * 0.3, -len / 2, tp, r.j.trunk);

  const full = o.l + h + (up > 0.3 ? up + hh * 0.5 : up + hh * 0.3);
  r.height = full * r.scale;
  r.radius = max(w * 0.75, len * 0.38) * r.scale;
  r.eye = (o.l + h * 0.8 + up) * r.scale;
  r.back = (o.l + h) * r.scale;
  const gallop = m.look === 'rabbit' || m.look === 'deer' || m.look === 'horse' || m.look === 'cat';
  r.animate = (a) => {
    const j = r.j, f = a.walk * (len > 0.9 ? 5 : 8), mv = min01(a.move), run = max(0, a.move - 1);
    const p = gallop && a.move > 0.9 ? [0, 0.6, PI, PI + 0.6] : [0, PI, PI, 0];
    ['fl', 'fr', 'bl', 'br'].forEach((n, i) => { j[n].rotation.x = sin(f + p[i]) * (0.62 + run * 0.3) * mv; });
    r.body.position.y = abs(sin(f)) * 0.06 * mv * r.scale + (a.hover || 0);
    j.trunk.rotation.x = (a.lean || 0) + sin(f * (gallop ? 1 : 2)) * 0.04 * mv;
    const graze = a.graze || 0;
    j.neck.rotation.x = (up > 0.3 ? (o.hump ? 0.5 : 0.42) : 0) + graze * (up > 0.3 ? 1.5 : 0.6) + sin(f) * 0.05 * mv;
    j.head.rotation.set((up > 0.3 ? -0.42 : 0) + sin(a.t * 1.3 + r.phase) * 0.05, sin(a.t * 0.6 + r.phase) * 0.25 * (1 - mv), 0);
    j.tail.rotation.set(o.up ? -0.5 + sin(a.t * 2) * 0.1 : 0.5 + mv * 0.5, 0, sin(a.t * (a.happy ? 14 : 3) + r.phase) * 0.35);
    if (a.atk > 0) {
      const k = a.atk, lunge = k < 0.6 ? -ease(k / 0.6) : lerp(-1, 1, ease((k - 0.6) / 0.18)) * (1 - ease((k - 0.8) / 0.2));
      j.neck.rotation.x += lunge < 0 ? lunge * -0.25 : -lunge * 0.35;
      j.trunk.position.z = lunge * 0.22;
      if (m.look === 'bear') { j.trunk.rotation.x = -max(0, -lunge) * 0.5; j.fr.rotation.x = -max(0, -lunge) * 1.6; }
    } else j.trunk.position.z = 0;
  };
}

function spider(r, m) {
  const look = m.look || 'spider', crab = look === 'crab', scorp = look === 'scorpion', y = crab ? 0.34 : 0.42;
  const body = crab
    ? [[0.95, 0.3, 0.62, 0, 0, 0, m.skin, T.SCALE], [0.8, 0.08, 0.5, 0, 0.18, 0, m.cloth, T.SCALE], [0.06, 0.18, 0.06, -0.16, 0.26, 0.24, m.skin], [0.06, 0.18, 0.06, 0.16, 0.26, 0.24, m.skin], [0.1, 0.1, 0.1, -0.16, 0.38, 0.24, '#16121a'], [0.1, 0.1, 0.1, 0.16, 0.38, 0.24, '#16121a']]
    : [[0.46, 0.34, 0.5, 0, 0, 0.18, m.skin, scorp ? T.SCALE : T.FUR]];
  if (!crab) for (const [x, yy, s] of [[-0.12, 0.06, 0.09], [0.12, 0.06, 0.09], [-0.05, 0.13, 0.06], [0.05, 0.13, 0.06]]) body.push([s, s, 0.04, x, yy, 0.44, m.cloth, T.PLAIN, { glow: 1.6 }]);
  if (!crab && !scorp) body.push([0.07, 0.16, 0.08, -0.09, -0.2, 0.42, '#e8dcc0', T.BONE], [0.07, 0.16, 0.08, 0.09, -0.2, 0.42, '#e8dcc0', T.BONE]);
  if (scorp) body.push([0.5, 0.3, 0.5, 0, -0.02, -0.26, m.skin, T.SCALE], [0.42, 0.26, 0.3, 0, -0.02, -0.6, shade(m.skin, 0.85), T.SCALE]);
  const bd = r.joint('trunk', 0, y, 0, body);
  if (m.dial) r.joint('abdomen', 0, 0.06, -0.08, watch(m.cloth), bd);
  else if (!crab && !scorp) r.joint('abdomen', 0, 0.06, -0.08, [[0.7, 0.56, 0.74, 0, 0.12, -0.4, m.skin, T.FUR], [0.2, 0.1, 0.42, 0, 0.42, -0.4, m.cloth, T.CRYSTAL, { glow: m.queen ? 0.9 : 0.2 }], [0.5, 0.4, 0.1, 0, 0.12, -0.8, shade(m.skin, 0.75), T.FUR], ...(m.queen ? [-1, 0, 1].map((k) => [0.1, 0.3, 0.1, k * 0.2, 0.5, -0.5 - abs(k) * -0.12, m.cloth, T.CRYSTAL, { glow: 0.8, r: [-0.4, 0, k * -0.3] }]) : [])], bd);
  if (m.queen) r.mesh([[0.36, 0.08, 0.1, 0, 0.2, 0.36, '#ffcf3e', T.METAL], ...[-0.14, 0, 0.14].map((x) => [0.07, x ? 0.14 : 0.22, 0.07, x, 0.3, 0.36, '#ffcf3e', T.METAL, { glow: 0.3 }])], bd);
  if (scorp || crab) for (const k of [-1, 1]) r.joint(k < 0 ? 'clawL' : 'clawR', k * 0.3, 0, 0.36, [[0.12, 0.12, 0.42, k * 0.1, 0, 0.16, m.skin, T.SCALE], [0.28, 0.2, 0.3, k * 0.14, 0.02, 0.46, crab ? m.cloth : m.skin, T.SCALE], [0.08, 0.14, 0.26, k * 0.22, 0.02, 0.7, m.cloth, T.SCALE], [0.08, 0.14, 0.26, k * 0.06, 0.02, 0.7, m.cloth, T.SCALE]], bd);
  if (scorp) {
    let p = bd, z = -0.72, yy = 0.04;
    for (let i = 0; i < 4; i++) { p = r.joint(`t${i}`, 0, yy, z, [[0.24 - i * 0.03, 0.24 - i * 0.03, 0.34, 0, 0, -0.14, i % 2 ? shade(m.skin, 0.85) : m.skin, T.SCALE]], p); p.rotation.x = 0.62; z = -0.3; yy = 0; }
    r.mesh([[0.2, 0.2, 0.22, 0, 0, -0.38, m.cloth, T.SCALE], [0.08, 0.08, 0.22, 0, -0.08, -0.54, '#e8ff7a', T.PLAIN, { glow: 0.6, r: [-0.5, 0, 0] }]], p);
  }
  const n = crab ? 3 : 4;
  for (let i = 0; i < n * 2; i++) {
    const k = i < n ? -1 : 1, q = i % n, a0 = (q - (n - 1) / 2) * 0.42;
    const L = r.joint(`l${i}`, k * (crab ? 0.42 : 0.2), -0.02, crab ? 0.12 - q * 0.2 : 0.3 - q * 0.17, [[0.62, 0.08, 0.08, k * 0.28, 0.13, 0, m.skin, scorp || crab ? T.SCALE : T.FUR, { r: [0, 0, k * 0.5] }], [0.07, 0.62, 0.07, k * 0.6, -0.06, 0, shade(m.skin, 0.75), scorp || crab ? T.SCALE : T.FUR, { r: [0, 0, k * 0.28] }]], bd);
    L.rotation.y = -k * a0;
    if (crab) L.scale.setScalar(0.7);
  }
  r.height = (scorp ? 1.2 : crab ? 0.7 : 0.95) * r.scale;
  r.radius = (crab ? 0.5 : 0.62) * r.scale;
  r.eye = 0.55 * r.scale;
  r.animate = (a) => {
    const f = a.walk * 9;
    bd.position.y = y + sin(a.t * 2.2 + r.phase) * 0.02 + abs(sin(f)) * 0.03 * a.move + (a.hover || 0) / r.scale;
    for (let i = 0; i < n * 2; i++) {
      const k = i < n ? -1 : 1, q = i % n, L = r.j[`l${i}`], ph = f + q * 1.7 + (k > 0 ? PI : 0);
      L.rotation.y = -k * (q - (n - 1) / 2) * 0.42 + sin(ph) * 0.32 * a.move * k;
      L.rotation.z = max(0, cos(ph)) * 0.28 * a.move * k;
    }
    const at = a.atk > 0 ? (a.atk < 0.6 ? -ease(a.atk / 0.6) : lerp(-1, 1, ease((a.atk - 0.6) / 0.15)) * (1 - ease((a.atk - 0.8) / 0.2))) : 0;
    bd.rotation.x = at * 0.35 * (scorp ? 0.4 : 1) - (a.lean || 0);
    bd.position.z = at * 0.25;
    if (scorp) for (let i = 0; i < 4; i++) r.j[`t${i}`].rotation.x = 0.62 + sin(a.t * 1.6 + r.phase + i) * 0.04 + at * 0.18;
    if (r.j.clawL) { const c = sin(a.t * 2 + r.phase) * 0.12; r.j.clawL.rotation.y = 0.25 + c + max(0, at) * 0.4; r.j.clawR.rotation.y = -0.25 + c - max(0, at) * 0.4; }
    if (r.j.abdomen) r.j.abdomen.rotation.x = sin(a.t * 2 + r.phase) * 0.05;
  };
}

function flyer(r, m) {
  const harpy = m.look === 'harpy', mos = m.look === 'mosquito', moth = m.look === 'moth';
  if (moth) {
    const pale = blend(m.cloth, '#ffffff', 0.45);
    r.joint('trunk', 0, 0, 0, [[0.34, 0.34, 0.46, 0, 0, 0, m.skin, T.FUR], [0.5, 0.26, 0.24, 0, 0.05, 0.16, '#ffffff', T.FUR], [0.3, 0.28, 0.24, 0, 0.06, 0.34, m.skin, T.FUR], ...[-1, 1].flatMap((k) => [[0.13, 0.15, 0.09, k * 0.12, 0.08, 0.43, '#2a1a4a', T.CRYSTAL, { glow: 0.35 }], [0.03, 0.4, 0.13, k * 0.14, 0.34, 0.42, m.cloth, T.FEATHER, { r: [0.5, 0, k * -0.45] }]])]);
    r.joint('tail', 0, -0.02, -0.2, [[0.3, 0.3, 0.3, 0, -0.02, -0.12, m.skin, T.FUR], [0.27, 0.27, 0.14, 0, -0.05, -0.32, m.cloth, T.FUR], [0.23, 0.23, 0.16, 0, -0.08, -0.46, m.skin, T.FUR], [0.15, 0.15, 0.14, 0, -0.11, -0.59, m.cloth, T.FUR]], r.j.trunk);
    for (const k of [-1, 1]) r.joint(k < 0 ? 'wL' : 'wR', k * 0.12, 0.12, 0, [[0.98, 0.03, 0.62, k * 0.5, 0, 0.16, m.cloth, T.CAP], [0.3, 0.034, 0.7, k * 0.98, 0, 0.26, pale, T.CAP], [0.68, 0.03, 0.5, k * 0.4, -0.01, -0.38, pale, T.CAP], [0.2, 0.034, 0.34, k * 0.74, -0.01, -0.5, m.cloth, T.CAP], [0.3, 0.05, 0.3, k * 0.66, 0, 0.2, '#ffe08a', T.PLAIN, { glow: 1.3 }], [0.14, 0.06, 0.14, k * 0.66, 0, 0.2, '#3a1a5a'], [0.18, 0.05, 0.18, k * 0.46, -0.01, -0.4, '#8ff0e0', T.PLAIN, { glow: 1.2 }]], r.j.trunk);
    r.mesh([-1, 1].flatMap((k) => [0.14, 0, -0.14].map((z) => [0.04, 0.24, 0.04, k * 0.12, -0.22, z, m.cloth, T.PLAIN, { r: [z * 2, 0, k * 0.3] }])), r.j.trunk);
    r.light = '#c8a8ff';
  } else if (harpy) {
    r.joint('trunk', 0, 0, 0, [[0.4, 0.56, 0.3, 0, 0, 0, m.cloth, T.FEATHER], [0.32, 0.24, 0.32, 0, 0.2, 0.02, m.skin, T.SKIN], [0.36, 0.38, 0.36, 0, 0.52, 0.03, m.skin, T.SKIN], [0.42, 0.3, 0.2, 0, 0.6, -0.14, '#8a2f3a', T.FEATHER], [0.42, 0.12, 0.42, 0, 0.74, 0.02, '#8a2f3a', T.FEATHER], [0.07, 0.07, 0.03, -0.09, 0.54, 0.22, '#ffe14a', T.PLAIN, { glow: 1.2 }], [0.07, 0.07, 0.03, 0.09, 0.54, 0.22, '#ffe14a', T.PLAIN, { glow: 1.2 }], [0.08, 0.08, 0.12, 0, 0.44, 0.25, '#e8a03a', T.BONE], [0.5, 0.08, 0.5, 0, -0.34, -0.26, m.cloth, T.FEATHER, { r: [0.5, 0, 0] }]]);
    for (const k of [-1, 1]) {
      r.joint(k < 0 ? 'wL' : 'wR', k * 0.18, 0.2, -0.04, [[0.72, 0.07, 0.46, k * 0.38, 0, -0.04, m.cloth, T.FEATHER], [0.6, 0.05, 0.32, k * 0.92, 0, -0.1, blend(m.cloth, '#ffffff', 0.3), T.FEATHER]], r.j.trunk);
      r.joint(k < 0 ? 'fL' : 'fR', k * 0.12, -0.28, 0, [[0.08, 0.32, 0.08, 0, -0.14, 0, '#e8a03a', T.SCALE], [0.2, 0.06, 0.26, 0, -0.32, 0.06, '#e8a03a', T.SCALE], [0.04, 0.12, 0.04, -0.07, -0.38, 0.17, '#2a1c14'], [0.04, 0.12, 0.04, 0.07, -0.38, 0.17, '#2a1c14']], r.j.trunk);
    }
  } else {
    const g = mos ? 0.55 : 1;
    r.joint('trunk', 0, 0, 0, [[0.32 * g, 0.32 * g, 0.36, 0, 0, 0, m.cloth, T.FUR], [0.3, 0.28, 0.24, 0, 0.02, 0.28, m.skin, T.PLAIN], [0.12, 0.14, 0.08, -0.11, 0.06, 0.38, '#7a1c1c', T.CRYSTAL, { glow: 0.5 }], [0.12, 0.14, 0.08, 0.11, 0.06, 0.38, '#7a1c1c', T.CRYSTAL, { glow: 0.5 }], [0.03, 0.18, 0.03, -0.07, 0.22, 0.38, m.cloth, T.PLAIN, { r: [0.6, 0, 0] }], [0.03, 0.18, 0.03, 0.07, 0.22, 0.38, m.cloth, T.PLAIN, { r: [0.6, 0, 0] }], ...(mos ? [[0.04, 0.04, 0.46, 0, -0.06, 0.58, '#c8b8a8', T.BONE, { r: [0.25, 0, 0] }]] : [])]);
    r.joint('tail', 0, -0.02, -0.18, mos ? [[0.24, 0.24, 0.56, 0, -0.06, -0.26, m.cloth, T.CRYSTAL, { glow: 0.3, r: [-0.3, 0, 0] }]] : [[0.36, 0.36, 0.22, 0, 0, -0.1, m.skin], [0.38, 0.38, 0.12, 0, -0.03, -0.26, m.cloth], [0.33, 0.33, 0.14, 0, -0.06, -0.39, m.skin], [0.26, 0.26, 0.1, 0, -0.09, -0.5, m.cloth], [0.06, 0.06, 0.24, 0, -0.12, -0.64, '#1a1210', T.METAL]], r.j.trunk);
    for (const k of [-1, 1]) r.joint(k < 0 ? 'wL' : 'wR', k * 0.1, 0.16 * g, -0.02, [[0.66, 0.02, 0.26, k * 0.36, 0, -0.04, '#e8f4ff', T.ICE], [0.4, 0.02, 0.18, k * 0.26, 0, -0.24, '#d8e8f8', T.ICE]], r.j.trunk, ghostly(0.5));
    r.mesh([-1, 1].flatMap((k) => [0.1, 0, -0.1].map((z) => [0.04, 0.3, 0.04, k * 0.12, -0.24 * (mos ? 1.2 : 1), z, m.cloth, T.PLAIN, { r: [z * 2, 0, k * 0.3] }])), r.j.trunk);
  }
  r.height = (harpy ? 1.4 : 0.7) * r.scale;
  r.radius = 0.45 * r.scale;
  r.eye = 0.2 * r.scale;
  r.low = harpy ? 0.7 : 0.35;
  r.animate = (a) => {
    const flap = harpy ? sin(a.t * (a.dive ? 3 : 9) + r.phase) * 0.75 + (a.dive ? 0.5 : 0) : moth ? sin(a.t * (a.dive ? 5 : 15) + r.phase) * 0.8 + (a.dive ? 0.6 : 0.12) : sin(a.t * 70 + r.phase) * 0.6;
    r.j.wL.rotation.z = -flap;
    r.j.wR.rotation.z = flap;
    const at = a.atk > 0 ? sin(min01(a.atk) * PI) : 0;
    r.j.trunk.rotation.x = a.move * 0.3 + at * (harpy ? -0.6 : -0.7) + (a.dive ? 0.7 : 0);
    r.body.position.y = r.low * r.scale + sin(a.t * 2.4 + r.phase) * 0.1 + (a.hover || 0);
    if (r.j.tail) r.j.tail.rotation.x = -0.2 + at * 1.1;
    if (r.j.fL) r.j.fL.rotation.x = r.j.fR.rotation.x = 0.5 * a.move - at;
  };
}

function wisp(r, m) {
  const shade_ = m.look === 'shade';
  if (shade_) {
    const g = ghostly(0.62);
    r.joint('trunk', 0, 0, 0, [[0.6, 0.62, 0.4, 0, 0.9, 0, m.skin, T.CLOTH], [0.5, 0.5, 0.48, 0, 1.42, 0, m.skin, T.CLOTH], [0.52, 0.34, 0.34, 0, 0.46, -0.03, m.skin, T.CLOTH], [0.36, 0.3, 0.24, 0, 0.2, -0.08, m.skin, T.CLOTH], [0.18, 0.2, 0.14, 0, 0, -0.14, m.skin, T.CLOTH]], r.body, g);
    r.mesh([[0.36, 0.34, 0.06, 0, 1.4, 0.23, '#120c1c'], [0.09, 0.08, 0.05, -0.09, 1.44, 0.27, '#e8b8ff', T.PLAIN, { glow: 2.4 }], [0.09, 0.08, 0.05, 0.09, 1.44, 0.27, '#e8b8ff', T.PLAIN, { glow: 2.4 }]], r.j.trunk);
    for (const k of [-1, 1]) r.joint(k < 0 ? 'armL' : 'armR', k * 0.36, 1.1, 0.06, [[0.16, 0.16, 0.62, 0, 0, 0.28, m.skin, T.CLOTH], [0.04, 0.05, 0.2, -0.05, 0, 0.66, '#d8c8ff'], [0.04, 0.05, 0.2, 0.05, 0, 0.66, '#d8c8ff']], r.j.trunk, g);
    r.height = 1.75 * r.scale;
    r.eye = 1.4 * r.scale;
  } else {
    r.joint('trunk', 0, 0.3, 0, [[0.3, 0.3, 0.3, 0, 0, 0, '#ffffff']], r.body, glowing(blend(m.skin, '#ffffff', 0.55), 2.2));
    r.mesh([[0.5, 0.5, 0.5, 0, 0, 0, m.skin]], r.j.trunk, glowing(m.skin, 1.5, 0.4));
    r.mesh([[0.76, 0.76, 0.76, 0, 0, 0, m.skin]], r.j.trunk, glowing(m.skin, 1, 0.14));
    for (let i = 0; i < 4; i++) r.joint(`o${i}`, 0, 0, 0, [[0.09, 0.09, 0.09, 0, 0, 0, m.skin]], r.j.trunk, glowing(m.skin, 2));
    r.mesh([[0.001, 0.001, 0.001, 0, 0, 0, m.skin]], r.body); // onthoudt het gewone materiaal
    r.height = 0.8 * r.scale;
    r.eye = 0.3 * r.scale;
  }
  r.radius = 0.42 * r.scale;
  r.light = shade_ ? null : m.skin;
  r.animate = (a) => {
    r.body.position.y = sin(a.t * 2 + r.phase) * 0.14 + (a.hover || 0);
    const at = a.atk > 0 ? sin(min01(a.atk) * PI) : 0;
    if (shade_) {
      r.j.trunk.rotation.x = a.move * 0.28;
      for (const n of ['armL', 'armR']) r.j[n].rotation.x = -at * 1.2 + sin(a.t * 2 + r.phase) * 0.15;
    } else {
      r.j.trunk.rotation.set(a.t * 1.3, a.t * 1.7, 0);
      r.j.trunk.scale.setScalar(1 + sin(a.t * 6 + r.phase) * 0.08 + at * 0.5);
      for (let i = 0; i < 4; i++) { const q = a.t * 3 + (i * PI) / 2; r.j[`o${i}`].position.set(cos(q) * 0.55, sin(q * 1.3) * 0.3, sin(q) * 0.55); }
    }
  };
}

function treant(r, m) {
  const leaf = m.cloth, bark = m.skin;
  r.joint('torso', 0, 0.8, 0, [[0.72, 1.05, 0.6, 0, 0.5, 0, bark, T.BARK], [0.5, 0.24, 0.44, 0.06, 1.1, 0, bark, T.BARK], [0.13, 0.1, 0.05, -0.17, 0.72, 0.31, '#ffd23e', T.PLAIN, { glow: 1.6 }], [0.13, 0.1, 0.05, 0.17, 0.72, 0.31, '#ffd23e', T.PLAIN, { glow: 1.6 }], [0.36, 0.1, 0.05, 0, 0.44, 0.31, '#1a100a'], [0.2, 0.1, 0.06, -0.3, 0.2, 0.28, '#5f8f3e', T.GRASS], [0.16, 0.14, 0.06, 0.28, 0.9, 0.29, '#5f8f3e', T.GRASS]]);
  r.mesh([[1.3, 0.5, 1.2, 0, 1.45, 0, leaf, T.GRASS], [0.9, 0.42, 0.9, 0.05, 1.82, -0.04, blend(leaf, '#a8d060', 0.25), T.GRASS], [0.5, 0.36, 0.5, -0.5, 1.7, 0.3, leaf, T.GRASS], [0.46, 0.3, 0.46, 0.56, 1.3, -0.3, blend(leaf, '#a8d060', 0.2), T.GRASS]], r.j.torso);
  for (const k of [-1, 1]) {
    r.joint(k < 0 ? 'armL' : 'armR', k * 0.44, 0.9, 0, [[0.24, 0.72, 0.24, k * 0.06, -0.3, 0, bark, T.BARK], [0.3, 0.5, 0.3, k * 0.08, -0.84, 0.04, shade(bark, 0.86), T.BARK], [0.08, 0.26, 0.08, -0.06, -1.18, 0.1, bark, T.BARK], [0.08, 0.26, 0.08, 0.16, -1.18, 0.1, bark, T.BARK], [0.3, 0.2, 0.3, k * 0.1, 0.06, 0, leaf, T.GRASS]], r.j.torso);
    r.joint(k < 0 ? 'legL' : 'legR', k * 0.22, 0.84, 0, [[0.28, 0.66, 0.3, 0, -0.34, 0, shade(bark, 0.88), T.BARK], [0.42, 0.18, 0.5, 0, -0.75, 0.06, shade(bark, 0.75), T.BARK]]);
  }
  r.height = 2.6 * r.scale;
  r.radius = 0.62 * r.scale;
  r.eye = 1.55 * r.scale;
  stomper(r, 3.6);
}

function golem(r, m) {
  const tex = m.salt ? T.SALT : m.glow === '#ff6a1f' ? T.MAGMA : T.ICE, g = m.glow;
  r.joint('torso', 0, 0.74, 0, [[1.06, 0.86, 0.7, 0, 0.5, 0, m.skin, tex], [0.8, 0.3, 0.56, 0, 0, 0, shade(m.skin, 0.85), tex], [0.32, 0.32, 0.08, 0, 0.52, 0.35, g, T.CRYSTAL, { glow: 1.6 }], [0.5, 0.26, 0.5, -0.5, 0.96, 0, m.skin, tex], [0.5, 0.26, 0.5, 0.5, 0.96, 0, m.skin, tex], [0.12, 0.34, 0.12, -0.34, 1.12, -0.2, g, T.CRYSTAL, { glow: 0.8, r: [-0.4, 0, 0.3] }], [0.1, 0.26, 0.1, 0.36, 1.1, -0.2, g, T.CRYSTAL, { glow: 0.8, r: [-0.4, 0, -0.3] }]]);
  r.joint('head', 0, 0.92, 0.12, [[0.46, 0.4, 0.44, 0, 0.18, 0.04, m.skin, tex], [0.12, 0.08, 0.05, -0.11, 0.2, 0.26, g, T.PLAIN, { glow: 2.4 }], [0.12, 0.08, 0.05, 0.11, 0.2, 0.26, g, T.PLAIN, { glow: 2.4 }], [0.5, 0.1, 0.48, 0, 0.36, 0.03, shade(m.skin, 0.8), tex]], r.j.torso);
  for (const k of [-1, 1]) {
    r.joint(k < 0 ? 'armL' : 'armR', k * 0.7, 0.84, 0, [[0.34, 0.6, 0.36, k * 0.04, -0.24, 0, m.skin, tex], [0.46, 0.56, 0.48, k * 0.08, -0.78, 0.04, shade(m.skin, 0.9), tex], [0.48, 0.08, 0.5, k * 0.08, -0.62, 0.04, g, T.PLAIN, { glow: 0.9 }]], r.j.torso);
    r.joint(k < 0 ? 'legL' : 'legR', k * 0.28, 0.7, 0, [[0.36, 0.44, 0.38, 0, -0.2, 0, shade(m.skin, 0.85), tex], [0.46, 0.28, 0.54, 0, -0.56, 0.05, m.skin, tex]]);
  }
  r.height = 2.1 * r.scale;
  r.radius = 0.66 * r.scale;
  r.eye = 1.8 * r.scale;
  r.light = g;
  stomper(r, 3.6);
}

/** Zware tweevoeter: wiegt bij het lopen en slaat met beide vuisten. */
function stomper(r, rate) {
  r.animate = (a) => {
    const j = r.j, s = sin(a.walk * rate) * a.move;
    j.legL.rotation.x = s * 0.6;
    j.legR.rotation.x = -s * 0.6;
    j.torso.rotation.set(0.04, 0, s * 0.07);
    r.body.position.y = abs(cos(a.walk * rate)) * 0.07 * a.move * r.scale + (a.hover || 0);
    j.armL.rotation.set(-s * 0.5, 0, -0.08 - sin(a.t * 1.4) * 0.03);
    j.armR.rotation.set(s * 0.5, 0, 0.08 + sin(a.t * 1.4) * 0.03);
    if (a.atk > 0) {
      const x = a.atk < 0.6 ? lerp(0, -2.8, ease(a.atk / 0.6)) : lerp(-2.8, -0.2, ease((a.atk - 0.6) / 0.16));
      j.armL.rotation.x = j.armR.rotation.x = x;
      j.torso.rotation.x = a.atk < 0.6 ? -0.2 * ease(a.atk / 0.6) : lerp(-0.2, 0.4, ease((a.atk - 0.6) / 0.16));
    }
  };
}

function frog(r, m) {
  const c = m.skin, b = m.cloth;
  r.joint('trunk', 0, 0.34, 0, [[0.86, 0.46, 0.9, 0, 0.06, 0, c, T.SCALE], [0.7, 0.2, 0.8, 0, -0.18, 0.04, b, T.SKIN], [0.8, 0.26, 0.34, 0, 0.1, 0.52, c, T.SCALE], [0.76, 0.05, 0.36, 0, -0.02, 0.54, shade(c, 0.4)], [0.18, 0.08, 0.2, -0.22, 0.32, -0.2, b, T.CRYSTAL, { glow: 0.2 }], [0.14, 0.08, 0.16, 0.24, 0.32, 0.02, b, T.CRYSTAL, { glow: 0.2 }], [0.12, 0.07, 0.12, 0.05, 0.32, -0.3, b, T.CRYSTAL, { glow: 0.2 }]]);
  for (const k of [-1, 1]) r.mesh([[0.24, 0.24, 0.24, k * 0.26, 0.36, 0.44, c, T.SCALE], [0.16, 0.16, 0.05, k * 0.26, 0.38, 0.57, '#fff07a', T.PLAIN, { glow: 0.5 }], [0.05, 0.13, 0.06, k * 0.26, 0.38, 0.575, '#16121a']], r.j.trunk);
  if (m.queen) r.mesh([[0.5, 0.1, 0.4, 0, 0.34, 0.1, '#ffcf3e', T.METAL], ...[-0.18, 0, 0.18].map((x) => [0.09, x ? 0.16 : 0.24, 0.09, x, 0.46, 0.24, '#ffcf3e', T.METAL, { glow: 0.3 }]), [0.3, 0.3, 0.3, -0.3, 0.3, -0.4, '#7a5a3a', T.MUD], [0.24, 0.24, 0.24, 0.32, 0.28, -0.34, '#7a5a3a', T.MUD]], r.j.trunk);
  r.joint('sac', 0, -0.06, 0.6, [[0.44, 0.24, 0.2, 0, 0, 0, blend(b, '#ffffff', 0.3), T.SKIN]], r.j.trunk);
  // Een wijd open bek, alleen te zien als hij hapt
  r.joint('maw', 0, 0.05, 0.72, [[0.72, 0.5, 0.05, 0, 0, 0, '#3a0c1a', T.SKIN], [0.4, 0.12, 0.3, 0, -0.18, 0.08, '#ff7a9a', T.SKIN], [0.8, 0.09, 0.14, 0, 0.28, 0.02, c, T.SCALE], [0.8, 0.09, 0.14, 0, -0.28, 0.02, shade(c, 0.8), T.SCALE], ...[-0.26, -0.09, 0.09, 0.26].map((x) => [0.07, 0.12, 0.06, x, 0.19, 0.05, '#fff6d8', T.BONE])], r.j.trunk);
  r.j.maw.visible = false;
  for (const k of [-1, 1]) {
    r.joint(k < 0 ? 'bL' : 'bR', k * 0.44, 0.3, -0.24, [[0.26, 0.32, 0.56, 0, 0, 0, shade(c, 0.88), T.SCALE], [0.2, 0.12, 0.6, k * 0.06, -0.2, 0.16, shade(c, 0.78), T.SCALE], [0.3, 0.06, 0.2, k * 0.06, -0.26, 0.5, b, T.SKIN]]);
    r.joint(k < 0 ? 'fL' : 'fR', k * 0.4, 0.3, 0.34, [[0.15, 0.34, 0.16, 0, -0.12, 0, shade(c, 0.88), T.SCALE], [0.26, 0.06, 0.24, 0, -0.27, 0.08, b, T.SKIN]]);
  }
  r.height = 0.86 * r.scale;
  r.radius = 0.56 * r.scale;
  r.eye = 0.6 * r.scale;
  r.animate = (a) => {
    const h = a.hop ?? 0, up = h > 0 ? sin(h * PI) : abs(sin(a.walk * 3)) * a.move * 0.5, at = a.atk > 0 ? sin(min01(a.atk) * PI) : 0;
    r.body.position.y = up * (h > 0 ? 1.3 : 0.4) * r.scale + (a.hover || 0);
    r.j.trunk.rotation.x = -up * 0.4 - at * 0.35 - (a.lean || 0);
    r.j.trunk.position.z = at * 0.3;
    for (const n of ['bL', 'bR']) r.j[n].rotation.x = up * 1.3;
    for (const n of ['fL', 'fR']) r.j[n].rotation.x = -up * 0.8;
    r.j.sac.scale.setScalar(1 + max(0, sin(a.t * 1.7 + r.phase)) * 0.7);
    const br = a.breath || 0;
    r.j.maw.visible = br > 0.05;
    r.j.sac.visible = br <= 0.05;
    if (br > 0.05) { r.j.maw.scale.set(1 + br * 0.15, br * (1.5 + sin(a.t * 18) * 0.06), 1); r.j.trunk.rotation.x -= br * 0.22; }
  };
}

function croc(r, m) {
  const c = m.skin, b = m.cloth;
  const body = [[0.74, 0.36, 1.2, 0, 0, 0, c, T.SCALE], [0.6, 0.1, 1.1, 0, -0.2, 0, b, T.SKIN]];
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) body.push([0.09, 0.12, 0.14, k * 0.2, 0.22, 0.44 - i * 0.24, shade(c, 0.7), T.SCALE]);
  r.joint('trunk', 0, 0.38, 0, body);
  r.joint('head', 0, 0.04, 0.6, [[0.6, 0.18, 0.44, 0, 0.06, 0.2, c, T.SCALE], [0.42, 0.14, 0.6, 0, 0.04, 0.68, c, T.SCALE], [0.14, 0.14, 0.14, -0.18, 0.2, 0.18, c, T.SCALE], [0.14, 0.14, 0.14, 0.18, 0.2, 0.18, c, T.SCALE], [0.05, 0.08, 0.04, -0.18, 0.22, 0.26, '#ffe14a', T.PLAIN, { glow: 1.2 }], [0.05, 0.08, 0.04, 0.18, 0.22, 0.26, '#ffe14a', T.PLAIN, { glow: 1.2 }], ...[0.5, 0.66, 0.82, 0.94].flatMap((z) => [-1, 1].map((k) => [0.05, 0.08, 0.05, k * 0.18, -0.06, z, '#fff8e8', T.BONE]))], r.j.trunk);
  r.joint('jaw', 0, -0.05, 0.1, [[0.54, 0.1, 0.4, 0, -0.04, 0.14, b, T.SCALE], [0.36, 0.09, 0.58, 0, -0.04, 0.58, b, T.SCALE], [0.28, 0.04, 0.7, 0, 0.02, 0.42, '#c2485a', T.SKIN]], r.j.head);
  let p = r.j.trunk, z = -0.6;
  for (let i = 0; i < 3; i++) { p = r.joint(`t${i}`, 0, 0, z, [[0.5 - i * 0.14, 0.28 - i * 0.06, 0.5, 0, 0, -0.22, c, T.SCALE], [0.08, 0.14, 0.36, 0, 0.2 - i * 0.03, -0.22, shade(c, 0.7), T.SCALE]], p); z = -0.44; }
  for (const [n, x, zz] of [['fl', -1, 1], ['fr', 1, 1], ['bl', -1, -1], ['br', 1, -1]]) r.joint(n, x * 0.4, 0.32, zz * 0.4, [[0.2, 0.32, 0.22, x * 0.05, -0.12, 0, shade(c, 0.86), T.SCALE], [0.26, 0.08, 0.3, x * 0.08, -0.28, 0.06, shade(c, 0.8), T.SCALE]]);
  r.height = 0.78 * r.scale;
  r.radius = 0.7 * r.scale;
  r.eye = 0.6 * r.scale;
  r.animate = (a) => {
    const f = a.walk * 5, s = sin(f) * a.move;
    r.j.fl.rotation.x = r.j.br.rotation.x = s * 0.6;
    r.j.fr.rotation.x = r.j.bl.rotation.x = -s * 0.6;
    r.j.trunk.rotation.y = s * 0.08;
    for (let i = 0; i < 3; i++) r.j[`t${i}`].rotation.y = sin(a.t * 1.6 + r.phase - i * 0.8) * 0.18 - s * 0.14;
    r.j.jaw.rotation.x = a.atk > 0 ? (a.atk < 0.6 ? ease(a.atk / 0.6) * 0.75 : lerp(0.75, 0, ease((a.atk - 0.6) / 0.1))) : 0.06 + max(0, sin(a.t * 0.9 + r.phase)) * 0.14 + (a.charge ? 0.6 : 0);
    r.j.head.rotation.x = a.atk > 0 && a.atk < 0.6 ? -0.3 * ease(a.atk / 0.6) : 0;
    r.body.position.y = a.hover || 0;
  };
}

function snake(r, m) {
  const c = m.skin, d = m.cloth;
  // Opgerolde staart, omhoog staande hals en een kap.
  r.joint('coil', 0, 0, 0, [[0.9, 0.24, 0.26, 0, 0.12, -0.36, c, T.SCALE], [0.26, 0.24, 0.9, -0.36, 0.12, 0, d, T.SCALE], [0.9, 0.24, 0.26, 0, 0.12, 0.34, c, T.SCALE], [0.26, 0.24, 0.6, 0.36, 0.14, -0.1, d, T.SCALE], [0.56, 0.22, 0.24, 0, 0.34, -0.2, c, T.SCALE], [0.24, 0.22, 0.5, -0.2, 0.34, 0, d, T.SCALE], [0.16, 0.12, 0.4, 0.44, 0.08, 0.5, c, T.SCALE]]);
  r.joint('n0', 0, 0.38, 0, [[0.26, 0.56, 0.26, 0, 0.24, 0, c, T.SCALE], [0.18, 0.56, 0.06, 0, 0.24, 0.12, '#f0dcA0', T.SCALE]]);
  r.joint('n1', 0, 0.5, 0, [[0.24, 0.5, 0.24, 0, 0.2, 0, c, T.SCALE], [0.66, 0.5, 0.1, 0, 0.26, -0.06, c, T.SCALE], [0.5, 0.36, 0.06, 0, 0.28, 0, '#f0dca0', T.SCALE], [0.1, 0.14, 0.04, -0.18, 0.3, 0.02, d], [0.1, 0.14, 0.04, 0.18, 0.3, 0.02, d]], r.j.n0);
  r.joint('head', 0, 0.5, 0.02, [[0.32, 0.2, 0.44, 0, 0.04, 0.12, c, T.SCALE], [0.08, 0.07, 0.04, -0.13, 0.08, 0.3, '#ff5a2e', T.PLAIN, { glow: 1.6 }], [0.08, 0.07, 0.04, 0.13, 0.08, 0.3, '#ff5a2e', T.PLAIN, { glow: 1.6 }], [0.04, 0.12, 0.04, -0.08, -0.1, 0.28, '#fff8e8', T.BONE], [0.04, 0.12, 0.04, 0.08, -0.1, 0.28, '#fff8e8', T.BONE], [0.04, 0.02, 0.22, 0, -0.04, 0.42, '#d8283a']], r.j.n1);
  r.height = 1.6 * r.scale;
  r.radius = 0.5 * r.scale;
  r.eye = 1.4 * r.scale;
  r.animate = (a) => {
    const s = sin(a.t * 1.8 + r.phase), at = a.atk > 0 ? (a.atk < 0.6 ? -ease(a.atk / 0.6) : lerp(-1, 1, ease((a.atk - 0.6) / 0.12)) * (1 - ease((a.atk - 0.78) / 0.22))) : 0;
    r.j.n0.rotation.set(at * 0.5 + a.move * 0.2, 0, s * 0.14);
    r.j.n1.rotation.set(-0.1 + at * 0.6, 0, -s * 0.2);
    r.j.head.rotation.set(0.1 - at * 0.8, s * 0.1, 0);
    r.j.coil.rotation.y = sin(a.walk * 3) * 0.3 * a.move;
    r.body.position.y = a.hover || 0;
  };
}

function worm(r, m) {
  const c = m.skin, root = m.look === 'wortel', hide = root ? T.BARK : T.SCALE;
  let p = r.body, y = -0.5;
  for (let i = 0; i < 5; i++) {
    const w = 0.94 - i * 0.05;
    p = r.joint(`s${i}`, 0, y, 0, [[w, 0.62, w, 0, 0.28, 0, i % 2 ? shade(c, 0.88) : c, hide], [w + 0.08, 0.12, w + 0.08, 0, 0.5, 0, shade(c, 0.7), hide], ...(root ? [[0.12, 0.12, 0.5, (i % 2 ? 1 : -1) * w * 0.4, 0.3, -w * 0.5, shade(c, 0.8), T.BARK, { r: [0.5, i % 2 ? -0.7 : 0.7, 0] }], [0.34, 0.09, 0.34, (i % 2 ? -1 : 1) * w * 0.56, 0.38, 0.12 * i, ['#ff9ad8', '#8ff0e0', '#ffb86a'][i % 3], T.CAP, { glow: 0.7 }]] : [[0.1, 0.22, 0.1, 0, 0.34, -w / 2 - 0.05, m.cloth, T.BONE, { r: [-0.6, 0, 0] }]])], p);
    y = 0.56;
  }
  const mouth = [[0.66, 0.1, 0.66, 0, 0.56, 0, m.cloth, T.SKIN, { glow: root ? 0.5 : 0 }], [0.4, 0.06, 0.4, 0, 0.62, 0, root ? '#e8ffa8' : '#2a0c0c', T.PLAIN, { glow: root ? 1.5 : 0 }]];
  r.mesh(mouth, p);
  for (let i = 0; i < 8; i++) { const q = (i / 8) * PI * 2; r.joint(`m${i}`, cos(q) * 0.38, 0.56, sin(q) * 0.38, root ? [[0.17, 0.5, 0.17, 0, 0.2, 0, shade(c, 0.9), T.BARK], [0.1, 0.34, 0.1, cos(q) * -0.06, 0.56, sin(q) * -0.06, shade(c, 0.74), T.BARK, { r: [sin(q) * -0.35, 0, cos(q) * 0.35] }]] : [[0.12, 0.36, 0.12, 0, 0.16, 0, '#f4e8c8', T.BONE]], p); }
  r.height = 2.6 * r.scale;
  r.radius = 0.6 * r.scale;
  r.eye = 2 * r.scale;
  r.animate = (a) => {
    const at = a.atk > 0 ? (a.atk < 0.6 ? -ease(a.atk / 0.6) : lerp(-1, 1, ease((a.atk - 0.6) / 0.14)) * (1 - ease((a.atk - 0.8) / 0.2))) : 0;
    for (let i = 0; i < 5; i++) r.j[`s${i}`].rotation.set((i ? 0.12 : 0) + at * (at > 0 ? 0.34 : 0.12) + sin(a.t * 2 + r.phase - i * 0.7) * 0.06, 0, cos(a.t * 1.7 + r.phase - i * 0.8) * 0.09);
    const open = 0.3 + (at < 0 ? -at * 0.6 : 0) + sin(a.t * 3) * 0.08;
    for (let i = 0; i < 8; i++) { const q = (i / 8) * PI * 2; r.j[`m${i}`].rotation.set(sin(q) * open, 0, -cos(q) * open); }
    r.body.position.y = -(a.buried || 0) * 3.1 * r.scale;
  };
}

function eye(r, m) {
  r.joint('ball', 0, 0, 0, [[0.9, 0.9, 0.9, 0, 0, 0, '#f0e4ec', T.SKIN], [0.94, 0.94, 0.5, 0, 0, -0.26, m.skin, T.SCALE], [0.94, 0.2, 0.94, 0, 0.4, -0.02, m.skin, T.SCALE], [0.46, 0.46, 0.06, 0, -0.02, 0.44, m.cloth, T.CRYSTAL, { glow: 0.9 }], [0.18, 0.34, 0.08, 0, -0.02, 0.45, '#120818'], [0.05, 0.3, 0.03, -0.32, -0.1, 0.45, '#d8485a'], [0.05, 0.22, 0.03, 0.34, 0.06, 0.45, '#d8485a']]);
  for (let i = 0; i < 6; i++) {
    const q = (i / 6) * PI * 2, k = i % 2;
    r.joint(`t${i}`, cos(q) * 0.3, -0.4, sin(q) * 0.3 - 0.08, [[0.12, 0.5, 0.12, 0, -0.22, 0, m.skin, T.SCALE]], r.j.ball);
    r.joint(`u${i}`, 0, -0.44, 0, [[0.09, 0.5, 0.09, 0, -0.22, 0, k ? m.cloth : shade(m.skin, 0.8), T.SCALE, { glow: k ? 0.3 : 0 }]], r.j[`t${i}`]);
  }
  for (const [x, y, z] of [[-0.3, 0.5, 0], [0.3, 0.5, 0], [0, 0.6, -0.2]]) r.mesh([[0.08, 0.36, 0.08, x, y + 0.08, z, m.skin, T.SCALE, { r: [0, 0, -x] }], [0.16, 0.16, 0.16, x * 1.35, y + 0.28, z, m.cloth, T.CRYSTAL, { glow: 0.9 }]], r.j.ball);
  r.height = 1.3 * r.scale;
  r.radius = 0.56 * r.scale;
  r.eye = 0;
  r.low = 0.6;
  r.light = m.cloth;
  r.animate = (a) => {
    r.body.position.y = r.low * r.scale + sin(a.t * 1.6 + r.phase) * 0.16 + (a.hover || 0);
    const at = a.atk > 0 ? sin(min01(a.atk) * PI) : 0;
    r.j.ball.rotation.x = sin(a.t * 1.1 + r.phase) * 0.08 - (a.look || 0);
    r.j.ball.scale.setScalar(1 + at * 0.14);
    for (let i = 0; i < 6; i++) { const s = sin(a.t * 2.4 + i * 1.1); r.j[`t${i}`].rotation.set(s * 0.25 + a.move * 0.5, 0, cos(a.t * 2 + i) * 0.2); r.j[`u${i}`].rotation.x = s * 0.4 + a.move * 0.4; }
  };
}

function bird(r, m) {
  const pen = m.look === 'penguin', c = m.skin, d = m.cloth;
  if (pen) r.joint('trunk', 0, 0.1, 0, [[0.52, 0.74, 0.46, 0, 0.36, 0, c, T.FEATHER], [0.4, 0.6, 0.06, 0, 0.32, 0.22, d, T.FEATHER], [0.44, 0.38, 0.42, 0, 0.9, 0.01, c, T.FEATHER], [0.3, 0.18, 0.05, 0, 0.84, 0.21, d, T.FEATHER], [0.12, 0.08, 0.2, 0, 0.88, 0.3, '#f0a030', T.BONE], [0.06, 0.07, 0.03, -0.12, 0.96, 0.225, '#fff'], [0.06, 0.07, 0.03, 0.12, 0.96, 0.225, '#fff'], [0.03, 0.05, 0.035, -0.12, 0.95, 0.23, '#111'], [0.03, 0.05, 0.035, 0.12, 0.95, 0.23, '#111'], [0.24, 0.08, 0.16, 0, 0.04, -0.26, c, T.FEATHER], [0.2, 0.08, 0.04, 0, 0.7, 0.23, '#ffcf3e', T.FEATHER]]);
  else r.joint('trunk', 0, 0.34, 0, [[0.4, 0.38, 0.54, 0, 0.12, 0, c, T.FEATHER], [0.24, 0.42, 0.24, 0, 0.44, 0.26, c, T.FEATHER], [0.12, 0.08, 0.14, 0, 0.5, 0.44, '#f0a030', T.BONE], [0.06, 0.16, 0.2, 0, 0.72, 0.26, d, T.FEATHER], [0.1, 0.12, 0.06, 0, 0.38, 0.42, d, T.FEATHER], [0.05, 0.06, 0.03, -0.1, 0.56, 0.38, '#1a1210'], [0.05, 0.06, 0.03, 0.1, 0.56, 0.38, '#1a1210'], [0.3, 0.28, 0.12, 0, 0.28, -0.3, shade(c, 0.85), T.FEATHER, { r: [-0.4, 0, 0] }]]);
  for (const k of [-1, 1]) {
    r.joint(k < 0 ? 'wL' : 'wR', k * (pen ? 0.27 : 0.21), pen ? 0.66 : 0.24, 0, [[0.07, pen ? 0.52 : 0.26, pen ? 0.22 : 0.4, k * 0.03, pen ? -0.24 : -0.08, 0, shade(c, 0.9), T.FEATHER]], r.j.trunk);
    r.joint(k < 0 ? 'legL' : 'legR', k * 0.11, pen ? 0.1 : 0.32, 0, pen ? [[0.17, 0.08, 0.28, 0, -0.06, 0.08, '#f0a030', T.SCALE]] : [[0.06, 0.3, 0.06, 0, -0.14, 0, '#e8a03a', T.SCALE], [0.16, 0.04, 0.2, 0, -0.3, 0.05, '#e8a03a', T.SCALE]]);
  }
  r.height = (pen ? 1.2 : 0.95) * r.scale;
  r.radius = 0.32 * r.scale;
  r.eye = 0.9 * r.scale;
  r.animate = (a) => {
    const s = sin(a.walk * 10) * a.move;
    r.j.legL.rotation.x = s * 0.7;
    r.j.legR.rotation.x = -s * 0.7;
    r.j.trunk.rotation.set(a.graze ? 0.6 : 0, 0, pen ? s * 0.16 : 0);
    const f = pen ? 0.12 + abs(s) * 0.4 : a.move > 1 ? abs(sin(a.t * 24)) * 1.2 : 0;
    r.j.wL.rotation.z = -f;
    r.j.wR.rotation.z = f;
    r.body.position.y = a.hover || 0;
  };
}

function dragon(r, m) {
  const c = m.skin, b = m.cloth, d = shade(c, 0.7);
  const body = [[1, 0.94, 1.8, 0, 0, 0, c, T.SCALE], [0.76, 0.12, 1.7, 0, -0.5, 0, b, T.SCALE]];
  for (let i = 0; i < 5; i++) body.push([0.12, 0.3, 0.2, 0, 0.58, 0.72 - i * 0.36, b, T.BONE, { r: [-0.4, 0, 0] }]);
  r.joint('trunk', 0, 1.25, 0, body);
  let p = r.j.trunk, y = 0.3, z = 0.86;
  for (let i = 0; i < 3; i++) { p = r.joint(`n${i}`, 0, y, z, [[0.54 - i * 0.06, 0.54 - i * 0.05, 0.62, 0, 0, 0.24, c, T.SCALE], [0.38, 0.08, 0.56, 0, -0.27 + i * 0.03, 0.24, b, T.SCALE], [0.09, 0.2, 0.14, 0, 0.32, 0.2, b, T.BONE, { r: [-0.5, 0, 0] }]], p); y = 0; z = 0.5; }
  r.joint('head', 0, 0.04, 0.52, [[0.6, 0.42, 0.56, 0, 0.08, 0.16, c, T.SCALE], [0.42, 0.24, 0.56, 0, 0.04, 0.68, c, T.SCALE], [0.1, 0.08, 0.06, -0.1, 0.2, 0.94, '#2a0c08'], [0.1, 0.08, 0.06, 0.1, 0.2, 0.94, '#2a0c08'], ...[-1, 1].flatMap((k) => [[0.12, 0.12, 0.1, k * 0.27, 0.18, 0.36, '#ffe14a', T.PLAIN, { glow: 2 }], [0.13, 0.13, 0.5, k * 0.2, 0.34, -0.24, b, T.BONE, { r: [0.35, k * -0.15, 0] }], [0.09, 0.1, 0.24, k * 0.32, 0.02, -0.12, b, T.BONE], ...[0.5, 0.68, 0.86].map((zz) => [0.06, 0.12, 0.06, k * 0.17, -0.12, zz, '#fff8e8', T.BONE])])], p);
  r.joint('jaw', 0, -0.12, 0.16, [[0.42, 0.1, 0.78, 0, -0.04, 0.36, d, T.SCALE], [0.28, 0.04, 0.66, 0, 0.02, 0.36, '#ff7a2e', T.LAVA, { glow: 0.5 }]], r.j.head);
  p = r.j.trunk; z = -0.86;
  for (let i = 0; i < 5; i++) { p = r.joint(`t${i}`, 0, i ? 0 : 0.05, z, [[0.6 - i * 0.1, 0.54 - i * 0.09, 0.66, 0, 0, -0.28, c, T.SCALE], [0.09, 0.22 - i * 0.02, 0.2, 0, 0.36 - i * 0.05, -0.3, b, T.BONE, { r: [-0.4, 0, 0] }]], p); z = -0.56; }
  r.mesh([[0.5, 0.08, 0.4, 0, 0, -0.72, b, T.BONE], [0.2, 0.09, 0.3, 0, 0, -0.96, b, T.BONE]], p);
  for (const k of [-1, 1]) {
    r.joint(k < 0 ? 'wL' : 'wR', k * 0.42, 0.42, 0.36, [[1.5, 0.14, 0.16, k * 0.74, 0, 0, d, T.SCALE], [1.4, 0.04, 1.1, k * 0.72, -0.02, -0.56, shade(b, 0.55), T.CLOTH], [0.1, 0.1, 1.1, k * 1.1, 0, -0.52, d, T.SCALE]], r.j.trunk);
    r.joint(k < 0 ? 'xL' : 'xR', k * 1.46, 0, 0, [[1.3, 0.1, 0.12, k * 0.62, 0, 0, d, T.SCALE], [1.2, 0.03, 0.92, k * 0.58, -0.02, -0.46, shade(b, 0.55), T.CLOTH], [0.08, 0.08, 0.9, k * 0.7, 0, -0.44, d, T.SCALE], [0.1, 0.1, 0.24, 0, 0, 0.16, '#f4e8c8', T.BONE]], r.j[k < 0 ? 'wL' : 'wR']);
    for (const [n, zz] of [['f', 0.6], ['b', -0.6]]) r.joint(n + (k < 0 ? 'l' : 'r'), k * 0.5, 1.1, zz, [[0.34, 0.66, 0.42, k * 0.04, -0.22, 0, c, T.SCALE], [0.26, 0.5, 0.28, k * 0.06, -0.72, 0.02, d, T.SCALE], [0.38, 0.14, 0.48, k * 0.06, -1.02, 0.1, d, T.SCALE], ...[-0.1, 0.06, 0.2].map((x) => [0.07, 0.08, 0.14, k * 0.06 + x - 0.04, -1.04, 0.38, '#f4e8c8', T.BONE])]);
  }
  r.height = 2.6 * r.scale;
  r.radius = 1.15 * r.scale;
  r.eye = 2.2 * r.scale;
  r.mouth = { y: 1.9 * r.scale, z: 2.6 * r.scale };
  r.animate = (a) => {
    const f = a.walk * 2.6, s = sin(f) * a.move, at = a.atk > 0 ? (a.atk < 0.6 ? -ease(a.atk / 0.6) : lerp(-1, 1, ease((a.atk - 0.6) / 0.14)) * (1 - ease((a.atk - 0.8) / 0.2))) : 0;
    r.j.fl.rotation.x = r.j.br.rotation.x = s * 0.5;
    r.j.fr.rotation.x = r.j.bl.rotation.x = -s * 0.5;
    const fly = a.hover > 0.3 ? 1 : 0, flap = sin(a.t * (fly ? 7 : 1.6) + r.phase);
    for (const [n, x, k] of [['wL', 'xL', -1], ['wR', 'xR', 1]]) {
      r.j[n].rotation.set(0, k * (fly ? 0 : 0.5), k * (fly ? flap * 0.7 : 0.75 + flap * 0.06 + max(0, -at) * 0.4));
      r.j[x].rotation.z = k * (fly ? flap * 0.5 : -1.5 + max(0, -at) * 0.9);
    }
    const br = a.breath || 0;
    r.j.n0.rotation.set(-0.62 + at * 0.3 + br * 0.35, sin(a.t * 0.9 + r.phase) * 0.12, 0);
    r.j.n1.rotation.set(-0.1 + at * 0.25, sin(a.t * 0.9 + r.phase + 0.6) * 0.12, 0);
    r.j.n2.rotation.set(0.32 + at * 0.1, 0, 0);
    r.j.head.rotation.set(0.36 - at * 0.3 - br * 0.2, 0, 0);
    r.j.jaw.rotation.x = 0.08 + max(0, sin(a.t * 1.1)) * 0.08 + (at < 0 ? -at * 0.5 : 0) + br * 0.6;
    for (let i = 0; i < 5; i++) r.j[`t${i}`].rotation.set(i ? 0.05 : -0.14, sin(a.t * 1.3 + r.phase - i * 0.7) * 0.2, 0);
    r.body.position.y = abs(s) * 0.05 * r.scale + (a.hover || 0);
  };
}

const KINDS = { boekenwurm, gummetje, kat, kladversie, kommaatje, nietmachine, papiervlinder, passer, propje, punaise, punt, schaar, vliegtuigje, zetduivel, zilvervisje, badeend, duiker, garnaal, haai, inktklerk, kluizenaar, kogelvis, kraanvogel, kwal, murene, octaaf, schildpad, werpster, ballonkobold, bui, bulder, donderschaap, merrie, valk, vonk, weerhaan, windhoos, hannah, krab, niemand, prisma, vlinder, walvis, klokkenmaker, ketel, trein, myceel, slak, humanoid, slime, beast, spider, flyer, wisp, treant, golem, frog, croc, snake, worm, eye, bird, dragon };

export function makeModel(model) {
  const r = new Rig(model);
  KINDS[model.kind || 'humanoid'](r, model);
  r.headBox ||= { y0: Math.max(0, r.eye - 0.16 * r.scale), r: 0.34 * r.scale };
  return r;
}
/** Standbeeld van een model: alles in één stuk metaal, hoogstens h hoog en w breed, met de voeten op nul. side draait lange dieren half opzij. */
export function statue(model, color, h = 1, w = 99, side = 0) {
  const rig = makeModel(model), pos = [], norm = [], col = [], uv = [], mat = [], idx = [], v = new THREE.Vector3(), turn = new THREE.Matrix3(), [r, g, b] = color ? [...rgb(color)] : [1, 1, 1];
  rig.animate({ t: 0.6, walk: 0, move: 0, atk: 0, hover: 0 });
  rig.group.updateMatrixWorld(true);
  rig.group.traverseVisible((o) => {
    if (!o.isMesh || o.material.transparent || !o.geometry.attributes.color) return;
    const { position: P, normal: N, uv: U, color: C } = o.geometry.attributes, base = pos.length / 3;
    turn.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(turn).normalize();
      norm.push(v.x, v.y, v.z);
      const k = 0.4 + Math.min(0.75, (C.getX(i) + C.getY(i) + C.getZ(i)) * 0.4), M = o.geometry.attributes.aMat;
      if (color) col.push(r * k, g * k, b * k); else col.push(C.getX(i), C.getY(i), C.getZ(i)); // zonder kleur houdt het beeld zijn eigen kleuren
      uv.push(U.getX(i), U.getY(i));
      if (color || !M) mat.push(T.METAL, 0, 0); else mat.push(M.getX(i), M.getY(i), 0);
    }
    for (const i of o.geometry.index.array) idx.push(base + i);
  });
  const geo = new THREE.BufferGeometry();
  for (const [k, a, n] of [['position', pos, 3], ['normal', norm, 3], ['color', col, 3], ['uv', uv, 2], ['aMat', mat, 3]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  geo.setIndex(pos.length > 65535 * 3 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  geo.computeBoundingBox();
  let { min, max: top } = geo.boundingBox;
  if (side && top.z - min.z > (top.x - min.x) * 1.2) { geo.rotateY(side * 1.8); geo.computeBoundingBox(); ({ min, max: top } = geo.boundingBox); }
  const s = Math.min(h / (top.y - min.y), w / Math.max(top.x - min.x, top.z - min.z));
  geo.translate(-(min.x + top.x) / 2, -min.y, -(min.z + top.z) / 2).scale(s, s, s);
  const out = new THREE.Mesh(geo, solid);
  out.castShadow = out.receiveShadow = true;
  return out;
}
export { solid, flash, tinted };
