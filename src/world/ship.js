// Het schip van kapitein Mare en de steiger waar het ligt, in Duisterdal en op elk eiland over zee.
import * as THREE from 'three';
import { mesh } from '../gfx/build.js';
import { T } from '../gfx/textures.js';
import { solidsOf } from './space.js';
import { balloon } from '../gfx/balloon.js';
import { Site } from './buildings.js';
import { WATER } from './terrain.js';

export const SHIP = 'De Natte Meeuw';
const WOOD = '#7a5228', DARK = '#5a3a20', GOLD = '#e8bd4a', SAIL = '#efe6d2';

/** Een zeilschip van een meter of elf, met de boeg naar +x. Waterlijn op 0. */
export function shipParts() {
  const p = [
    [8.4, 0.6, 1.5, 0, -0.55, 0, DARK, T.PLANK], [9.4, 0.8, 2.6, -0.1, 0, 0, '#6b4526', T.PLANK], [9, 0.12, 2.5, -0.1, 0.58, 0, '#a8783e', T.PLANK],
    [1.1, 1, 1.9, 4.9, 0.3, 0, '#6b4526', T.PLANK, { c: 1 }], [0.9, 0.9, 1.1, 5.7, 0.55, 0, WOOD, T.PLANK], [0.14, 0.9, 0.2, 6.2, 0.7, 0, GOLD, T.METAL, { c: 0 }],
    [3, 0.16, 0.16, 7, 1.45, 0, DARK, T.BARK, { r: [0, 0, 0.3], c: 0 }],
    // Achterdek met een hut
    [2.3, 1.5, 2.7, -4.1, 0.9, 0, WOOD, T.PLANK], [2.7, 0.16, 3, -4.1, 1.72, 0, '#a8783e', T.PLANK], [0.08, 0.5, 0.56, -5.28, 1, 0.7, '#ffd27a', T.WINDOW, { glow: 0.7, fit: true }], [0.08, 0.5, 0.56, -5.28, 1, -0.7, '#ffd27a', T.WINDOW, { glow: 0.7, fit: true }],
    [0.1, 1.2, 0.7, -2.9, 1.2, 0, DARK, T.PLANK, { c: 0 }], [0.2, 0.9, 0.2, -3.3, 2.2, 0, DARK, T.BARK], [0.1, 0.8, 0.8, -3.42, 2.6, 0, DARK, T.PLANK, { r: [0.4, 0, 0], c: 0 }],
    // Masten, zeilen, kraaiennest en vlag
    [0.3, 6.6, 0.3, 0.8, 3.6, 0, '#6b4a2e', T.BARK], [0.16, 0.16, 4.8, 0.95, 5.9, 0, DARK, T.BARK, { c: 0 }], [0.16, 0.16, 4.4, 0.95, 2.5, 0, DARK, T.BARK, { c: 0 }],
    [0.1, 3.2, 4.2, 1.1, 4.2, 0, SAIL, T.CLOTH, { c: 0 }], [0.12, 0.42, 4.24, 1.12, 4.6, 0, '#3f7a9a', T.CLOTH, { c: 0 }], [0.12, 0.42, 4.24, 1.12, 3.6, 0, '#3f7a9a', T.CLOTH, { c: 0 }],
    [1, 0.5, 1, 0.8, 6.5, 0, WOOD, T.PLANK, { c: 0 }], [1.1, 0.5, 0.05, 0.2, 7.4, 0, '#c23a2e', T.CLOTH, { c: 0 }], [0.12, 1.2, 0.12, 0.8, 7.2, 0, DARK, T.BARK, { c: 0 }],
    [0.22, 4, 0.22, -2.3, 2.6, 0, '#6b4a2e', T.BARK], [0.1, 2, 2.6, -2.15, 3.3, 0, SAIL, T.CLOTH, { c: 0 }], [0.14, 0.14, 3, -2.25, 4.35, 0, DARK, T.BARK, { c: 0 }],
    [0.3, 0.36, 0.3, -5.1, 2.1, 1.2, '#ffcf6a', T.WINDOW, { glow: 0.8, fit: true, c: 0 }],
    [0.7, 0.7, 0.7, 2.6, 1, 0.6, '#a8783e', T.PLANK], [0.56, 0.7, 0.56, 3.2, 1, -0.5, '#8a5a30', T.PLANK],
  ];
  // De reling, met een opening in het midden waar je aan boord stapt
  for (const z of [-1.36, 1.36]) for (const [w, x] of [[2.6, 3.1], [1.6, -2]]) p.push([w, 0.6, 0.16, x, 0.92, z, WOOD, T.PLANK], [w + 0.1, 0.12, 0.2, x, 1.24, z, GOLD, T.METAL, { c: 0 }]);
  return p;
}

/** De steiger loopt van de kade (z = 0) naar het schip op z = 9,4. */
function pier(s) {
  for (let i = 0; i < 9; i++) s.box(2.6, 0.18, 0.96, 0, 0.44, -1 + i * 0.98, i % 2 ? '#a8783e' : '#9a6c36', T.PLANK, { c: 1 });
  for (let i = 0; i < 4; i++) for (const k of [-1, 1]) s.box(0.28, 3.8, 0.28, k * 1.28, -0.9, -0.6 + i * 2.6, DARK, T.BARK, { c: 0 });
  for (const [x, z] of [[-1.28, 7], [1.28, 7]]) s.box(0.26, 0.8, 0.26, x, 0.9, z, DARK, T.BARK).box(0.4, 0.16, 0.4, x, 1.1, z, '#c8a868', T.THATCH, { c: 0 });
  s.box(0.9, 1.5, 0.1, 2.6, 1.5, -1.6, '#a8783e', T.PLANK, { c: 0 }).box(0.16, 2.2, 0.16, 2.6, 1.1, -1.66, DARK, T.BARK);
  s.box(0.5, 0.3, 0.06, 2.6, 1.7, -1.54, '#3f7a9a', T.CLOTH, { c: 0 }).box(0.06, 0.6, 0.06, 2.6, 1.6, -1.52, DARK, T.BARK, { c: 0 });
  return s.put('krat', -2.6, -1.2).put('krat', -2.5, -2.2).put('ton', -3.5, -1.5).lamp(1.7, -1.4, 0);
}

/** Zet de steiger en het schip neer. Het schip deint, en je kunt erop staan. */
export function placeHarbour(world) {
  const { harbour } = world.land, { x, z, q } = harbour, b = world.build(pier(new Site(9)), x, z, q), rot = (q * Math.PI) / 2, [sx, sz] = b.at(0, 9.4), parts = shipParts(), ship = new THREE.Group();
  // Boven de wolken hangt het schip aan een ballon
  const Y = world.land.float ? b.y - 1.3 : WATER;
  if (world.land.float) parts.push(...balloon(0.4, 16.5, 0, 5.4, ['#e8584a', '#fff2dc']), ...[[3.4, 1.2], [3.4, -1.2], [-2.6, 1.2], [-2.6, -1.2]].map(([a, c]) => [0.06, 10.6, 0.06, 0.4 + (a - 0.4) * 0.72, 6.6, c * 1.1, '#c8a868', T.THATCH, { c: 0, r: [c * 0.03, 0, (a - 0.4) * 0.05] }]));
  ship.add(mesh(parts));
  ship.position.set(sx, Y, sz);
  ship.rotation.y = rot;
  ship.userData.tick = (dt, t) => { ship.position.y = Y + Math.sin(t * 1.1) * 0.05; ship.rotation.x = Math.sin(t * 0.8) * 0.018; ship.rotation.z = Math.sin(t * 0.63 + 1) * 0.01; };
  world.group.add(ship);
  world.moving.push(ship);
  for (const c of solidsOf(parts, sx, Y, sz, q)) world.space.add(c);
  const [lx, lz] = b.at(5.1, 10.6), [ex, ez] = b.at(0, 6.4), [nx, nz] = b.at(1.1, 1.2);
  world.lights.push({ x: lx, y: Y + 2.3, z: lz, color: '#ffcf6a', power: 10, range: 10 });
  harbour.npc = [nx, nz, rot + Math.PI];
  harbour.step = [...b.at(0, 2.6), rot]; // hier stap je aan wal
  world.thing({ kind: 'schip', x: ex, y: b.y + 0.5, z: ez, r: 2.6, label: 'Bekijk de zeekaart', around: true });
  return b;
}
