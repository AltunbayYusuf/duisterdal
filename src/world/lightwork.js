// Licht, glas en spiegelbeelden van de Spiegelvlakte. Elk ding is een functie (world, x, y, z, rot, o) die zichzelf neerzet.
// Drie regels: wat in laag GHOST staat, zie je alleen in de spiegel. Wat in laag PLAIN staat, heeft geen spiegelbeeld.
// En de herberg is er alleen zolang je er niet naar kijkt.
import * as THREE from 'three';
import { GHOST, PLAIN, layer } from '../gfx/mirror.js';
import { glowing, shared, solid } from '../gfx/material.js';
import { Builder, mesh, shade } from '../gfx/build.js';
import { makeModel, statue } from '../gfx/models.js';
import { T } from '../gfx/textures.js';
import { GLASS, GOLD, LAMP, PINK, SALT, SHADE, SKY, cottage, oct } from '../isles/zout_sites.js';
import { TINTS } from './props_zout.js';
import { solidsOf } from './space.js';
import { Site } from './buildings.js';
import { angleDiff, angleTo, clamp, lerp, mulberry, pick } from '../core/util.js';

const { abs, asin, atan2, cos, hypot, max, min, sin, PI } = Math, free = { c: 0 };
const group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };
function stand(world, g, x, y, z, rot = 0) {
  g.position.set(x, y, z);
  g.rotation.y = rot;
  world.group.add(g);
  world.moving.push(g);
  return g;
}
/** Is dit ding dichtbij genoeg om moeite voor te doen? */
const near = (world, x, z, r) => !!world.eye && abs(world.eye.x - x) + abs(world.eye.z - z) < r;

// ---------- Het paleis ----------
/** Het Spiegelpaleis: witte muren, blauwe daken, en achter elk raam brandt licht. De deur staat op (0, 0). */
function palace() {
  const s = new Site(9), W = '#fff6fb', B = '#7ea6e6', win = (x, y, z, w = 1.1, h = 2) => s.box(w, h, 0.24, x, y, z, '#ffd890', T.WINDOW, { fit: true, glow: 1.2 }).box(w + 0.4, 0.22, 0.4, x, y - h / 2 - 0.1, z, GOLD, T.METAL).box(w * 0.6, 0.6, 0.24, x, y + h / 2 + 0.24, z, '#ffd890', T.FACET, { glow: 0.9 });
  const spire = (x, z, R, y, h, c = B) => { for (let i = 0; i < 7; i++) oct(s, R * (1.16 - i * 0.16), h / 7 + 0.05, y + (i * h) / 7, i % 2 ? c : shade(c, 0.92), T.ROOF, free, x, z); s.box(0.24, 2.6, 0.24, x, y + h + 1, z, GOLD, T.METAL).box(0.7, 0.7, 0.7, x, y + h + 2.4, z, '#ffe9b0', T.FACET, { r: [0.6, 0.78, 0], glow: 1.4 }); };
  const tower = (x, z, R, h, roof, c) => { oct(s, R, h, 0, W, T.BLOCK, free, x, z); for (let y = 4; y < h - 1; y += 4.4) { oct(s, R + 0.2, 0.36, y + 2.2, GOLD, T.METAL, free, x, z); win(x, y, z + R + 0.06, 0.9, 1.7); win(x - R * 0.72, y + 0.8, z + R * 0.72, 0.5, 1.2); win(x + R * 0.72, y + 0.8, z + R * 0.72, 0.5, 1.2); } oct(s, R + 0.5, 0.6, h - 0.3, SHADE, T.BLOCK, free, x, z); spire(x, z, R, h + 0.3, roof, c); };
  // Middenstuk
  s.box(27, 12, 11, 0, 6, -7.4, W, T.BLOCK).box(28, 0.6, 12, 0, 12.2, -7.4, GOLD, T.METAL).box(27.4, 0.4, 11.4, 0, 6.4, -7.4, GOLD, T.METAL);
  for (let i = 0; i < 5; i++) s.box(26 - i * 4.4, 1.3, 10 - i * 1.4, 0, 13.1 + i * 1.24, -7.4, i % 2 ? B : shade(B, 0.92), T.ROOF);
  for (const x of [-11, -8.4, -5.8, 5.8, 8.4, 11]) for (const y of [3.4, 9.4]) win(x, y, -1.8, 1.3, 2.5);
  for (const x of [-3, 0, 3]) win(x, 9.6, -1.8, 1.6, 3);
  for (const x of [-12.4, -9.7, -7.1, -4.4, 4.4, 7.1, 9.7, 12.4]) s.box(0.5, 12, 0.5, x, 6, -1.7, '#fdeaf4', T.BLOCK).box(0.8, 0.4, 0.8, x, 11.6, -1.7, GOLD, T.METAL).box(0.5, 1.2, 0.5, x, 13, -1.7, W, T.BLOCK).box(0.6, 0.6, 0.6, x, 13.9, -1.7, PINK, T.FACET, { glow: 1 });
  // De koepel boven de deur
  oct(s, 5, 6, 12, W, T.BLOCK, free, 0, -5); for (let q = -1; q < 2; q++) win(q * 2.6, 15.2, 0.06, 1.3, 3);
  for (let i = 0; i < 8; i++) oct(s, 5.3 * cos(i * 0.19), 0.86, 18 + i * 0.8, i % 2 ? '#f4b8d4' : '#f8cce0', T.FACET, free, 0, -5);
  s.box(0.5, 5, 0.5, 0, 26.6, -5, GOLD, T.METAL).box(1.6, 1.6, 1.6, 0, 29.4, -5, '#fff0c0', T.FACET, { r: [0.6, 0.78, 0], glow: 1.8 });
  // Torens, links en rechts gelijk
  for (const k of [-1, 1]) {
    tower(k * 14.4, -4, 2.6, 19, 7, B); tower(k * 20, -9, 2.2, 14.6, 6, '#f0a8c8'); tower(k * 8.6, -14, 2.8, 24, 8, B); tower(k * 25.4, -5, 1.9, 9.6, 4.6, B);
    s.box(9, 7, 5, k * 20.6, 3.5, -5.6, W, T.BLOCK).box(9.4, 0.5, 5.4, k * 20.6, 7.1, -5.6, GOLD, T.METAL); for (let i = 0; i < 4; i++) { s.box(1, 1, 0.5, k * (17.4 + i * 2.2), 7.9, -3.2, W, T.BLOCK); win(k * (17.6 + i * 2), 3.4, -3, 1, 2); }
    s.box(0.12, 5, 2.4, k * 14.4, 28.4, -2.8, k > 0 ? '#f08ab0' : '#8ac0f0', T.CLOTH, { r: [0, 0.4, 0] });
    for (let i = 0; i < 4; i++) s.box(0.5, 1.4, 0.5, k * 4.6, 0.8, 2 + i * 2.4, SALT, T.BLOCK).box(0.5, 0.5, 0.5, k * 4.6, 1.8, 2 + i * 2.4, LAMP, T.FACET, { glow: 1.8 });
  }
  return s.parts;
}

// ---------- De herberg ----------
/** Alles van de herberg, van binnen en van buiten. De deur zit aan +z. */
function inn() {
  const s = new Site(21);
  cottage(s, 0, 0, 10, 8, 3.4, { open: 2.6, roof: '#d87a9c', wall: '#fff4ec', wood: '#a87c5c' });
  s.box(9.4, 0.3, 7.4, 0, 0.2, 0, '#c89a72', T.PLANK).box(3.2, 0.06, 5.4, 0, 0.38, 0.6, '#c84a5a', T.CARPET, free);
  // Toonbank, haard, bed en tafel
  s.box(0.9, 1, 3.4, -3.4, 0.85, -0.8, '#a87048', T.PLANK).box(1.1, 0.12, 3.6, -3.4, 1.4, -0.8, '#d8a878', T.PLANK, free);
  for (let i = 0; i < 4; i++) s.box(0.26, 0.4, 0.26, -3.3, 1.66, -2.1 + i * 0.8, ['#f08ab0', '#8ac8f0', '#ffd86a', '#a8e0c0'][i], T.FACET, { glow: 0.5, c: 0 });
  s.box(2.2, 2.2, 0.7, 3, 1.4, -3.5, SALT, T.BLOCK).box(1.4, 1.1, 0.4, 3, 0.95, -3.3, '#241c22', T.PLAIN, free).box(0.7, 0.5, 0.4, 3, 0.7, -3.2, '#ff9a3a', T.LAVA, { glow: 1.6, c: 0 }).box(2.6, 0.2, 0.9, 3, 2.6, -3.5, '#a87048', T.PLANK, free);
  s.box(1.5, 0.5, 2.5, 3.8, 0.6, 1.8, '#a87048', T.PLANK).box(1.4, 0.24, 2.4, 3.8, 0.94, 1.8, '#fff6fa', T.CLOTH, free).box(1.42, 0.1, 1.5, 3.8, 1.08, 2.2, '#8ab0e8', T.CLOTH, free).box(0.9, 0.2, 0.5, 3.8, 1.12, 0.9, '#ffffff', T.CLOTH, free);
  s.box(0.06, 1.2, 1.6, -4.62, 2.2, 1.6, GOLD, T.METAL, free).box(0.08, 0.96, 1.36, -4.6, 2.2, 1.6, '#a8c8f0', T.MIRROR, { fit: true, c: 0 });
  s.box(1.6, 0.12, 0.12, 0, 3.1, 0, GOLD, T.METAL, free).box(0.12, 0.12, 1.6, 0, 3.1, 0, GOLD, T.METAL, free);
  for (const [a, b] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) s.box(0.16, 0.24, 0.16, a, 3.26, b, LAMP, T.PLAIN, { glow: 2, c: 0 });
  return s.parts;
}
/** De schijn van de herberg: hij is er zolang je er niet naar kijkt, en hij blijft zolang je binnen bent. */
function makeInn(world, x, y, z, rot) {
  const parts = inn(), q = Math.round(rot / (PI / 2)) & 3, solids = solidsOf(parts, x, y, z, q), real = layer(mesh(parts), PLAIN), ghost = layer(mesh(parts, false), GHOST), g = stand(world, group(real, ghost), x, y, z, rot);
  const bodies = [], lamp = { x, y: y + 2.8, z, color: '#ffb870', power: 0, range: 13 }, co = cos(rot), si = sin(rot), local = (o) => { const dx = o.x - x, dz = o.z - z; return [dx * co - dz * si, dx * si + dz * co]; };
  const chest = world.addChest(...[-3.6, 2.4].reduce((a, v, i) => (i ? [x + a * co + v * si, z - a * si + v * co] : v), 0), rot + PI / 2, y + 0.35);
  world.lights.push(lamp);
  const at = chest.y, I = { x, z, rot, there: false, inside: false, chest, lamp, g, ghost, seenT: 0, local };
  /** Zet hem neer of haalt hem weg. */
  I.set = (on) => {
    I.there = on;
    real.visible = chest.mesh.visible = on;
    lamp.power = on ? 18 : 0;
    chest.y = on ? at : -999;
    if (on) for (const c of solids) bodies.push(world.space.add({ ...c })); else for (const b of bodies.splice(0)) world.space.remove(b);
    if (on) world.space.add(chest.body); else world.space.remove(chest.body);
  };
  /** Kijkt `hero` nu naar de plek waar hij hoort te staan? */
  I.seen = (hero) => { const d = hypot(hero.x - x, hero.z - z); return abs(angleDiff(angleTo(hero, I), hero.yaw + PI)) < 0.95 + atan2(5.6, d); };
  /** Geeft 'weg', 'daar' of 'binnen' terug op het moment dat er iets verandert. */
  I.update = (hero) => {
    const [a, b] = local(hero), inside = abs(a) < 4.7 && abs(b) < 3.8, under = abs(a) < 5.9 && abs(b) < 5.2, d = hypot(a, b);
    if (I.there) {
      if (inside && !I.inside) { I.inside = true; return 'binnen'; }
      if (!under) I.inside = false;
      if (!I.inside && (d > 60 || I.seen(hero))) { I.set(false); return 'weg'; }
    } else if (!under && d < 40 && !I.seen(hero)) { I.set(true); return 'daar'; }
    return null;
  };
  I.set(false);
  world.inn = I;
  return g;
}

// ---------- De Lichttuin ----------
/** Plekken in de tuin: vier spiegels die meedoen en eentje die alleen maar in de weg staat. good = de stand die klopt. */
const TURNS = [[-3.2, 0, 1], [-3.2, -4.8, 1], [3.2, -4.8, 3], [3.2, 3.6, 1], [-3.2, 4.4]], BUD = [-1.4, 3.6], SOURCE = [-7.6, 0];
/** Volgt de straal van spiegel naar spiegel. Geeft de hoekpunten terug, en of hij de bloem raakt. */
export function trace(turns, from = SOURCE) {
  const pts = [from];
  let [x, z] = from, dx = 1, dz = 0;
  for (let i = 0; i < 9; i++) {
    let best = 16, hit = null;
    for (const [j, [mx, mz]] of [...TURNS, BUD].entries()) { const along = (mx - x) * dx + (mz - z) * dz, off = abs((mx - x) * dz - (mz - z) * dx); if (along > 0.4 && off < 0.3 && along < best) { const k = turns[j] * (PI / 4), face = j < TURNS.length ? dx * sin(k) + dz * cos(k) : 1; if (abs(face) > 0.05) { best = along; hit = [j, k]; } } }
    if (!hit) { const far = max(0, min(...[dx ? (dx > 0 ? 8.4 - x : x + 8.4) : 99, dz ? (dz > 0 ? 8.4 - z : z + 8.4) : 99])); pts.push([x + dx * far, z + dz * far]); return { pts, done: false }; }
    x += dx * best; z += dz * best;
    pts.push([x, z]);
    if (hit[0] === TURNS.length) return { pts, done: true };
    const nx = sin(hit[1]), nz = cos(hit[1]), f = 2 * (dx * nx + dz * nz);
    dx = Math.round((dx - f * nx) * 100) / 100; dz = Math.round((dz - f * nz) * 100) / 100;
  }
  return { pts, done: false };
}
function makeGarden(world, x, y, z, rot) {
  const co = cos(rot), si = sin(rot), at = (a, b) => [x + a * co + b * si, z - a * si + b * co], ray = new THREE.Group(), root = group(ray), plates = [], bud = new THREE.Group(), H = 1.5;
  const G = { x, y, z, turns: [0, 3, 1, 2, 0], open: 0, done: false, knobs: [] };
  // De bron: een lens die altijd licht vangt, ook van de maan
  root.add(mesh([[1.2, 0.9, 1.2, SOURCE[0], 0.45, 0, SALT, T.BLOCK], [0.8, 0.24, 0.8, SOURCE[0], 1, 0, GOLD, T.METAL], [0.5, 1, 1, SOURCE[0], H, 0, '#fff0c8', T.FACET, { r: [0.78, 0, 0], glow: 1.3 }], [0.24, 1.7, 0.3, SOURCE[0], H, 0, GOLD, T.METAL, { r: [0.78, 0, 0] }], [0.24, 0.3, 1.7, SOURCE[0], H, 0, GOLD, T.METAL, { r: [0.78, 0, 0] }]]));
  TURNS.forEach(([a, b], i) => {
    const m = group(mesh([[1.6, 1.7, 0.12, 0, 0, 0, '#e4f0fb', T.MIRROR, { fit: true }], [1.8, 0.14, 0.2, 0, 0.9, 0, GOLD, T.METAL], [1.8, 0.14, 0.2, 0, -0.9, 0, GOLD, T.METAL], [0.14, 1.9, 0.2, 0.86, 0, 0, GOLD, T.METAL], [0.14, 1.9, 0.2, -0.86, 0, 0, GOLD, T.METAL], [0.24, 0.24, 0.24, 0, 1.08, 0, TINTS[i % 4][1], T.FACET, { glow: 1.2 }]])), [px, pz] = at(a, b);
    m.position.set(a, H, b);
    plates.push(m);
    root.add(m, mesh([[1.1, 0.5, 1.1, a, 0.25, b, SALT, T.BLOCK], [0.3, 0.3, 0.3, a, 0.56, b, GOLD, T.METAL]]));
    world.space.add({ x: px, z: pz, r: 0.6, top: y + 2.3, bottom: y - 0.2 });
    G.knobs.push(world.thing({ kind: 'eigen', use: 'spiegel', i, x: px, y, z: pz, r: 2.5, label: 'Draai de spiegel' }));
  });
  { const [px, pz] = at(...SOURCE); world.space.add({ x: px, z: pz, r: 0.75, top: y + 2.2, bottom: y - 0.2 }); }
  // De bloem: acht blaadjes die pas opengaan als er licht op valt
  root.add(mesh([[1.4, 0.4, 1.4, BUD[0], 0.2, BUD[1], SALT, T.BLOCK], [0.2, 1, 0.2, BUD[0], 0.8, BUD[1], '#8ad0b0', T.ICE]]));
  const petal = mesh([[0.6, 1.2, 0.08, 0, 0.6, 0, '#ffb0d4', T.CRYSTAL, { glow: 0.3 }], [0.34, 0.4, 0.09, 0, 1.3, 0, '#ffe0f0', T.FACET, { glow: 0.5 }]]), heart = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), glowing('#fff0b0', 3));
  for (let i = 0; i < 8; i++) { const p = group(petal.clone()); p.rotation.y = (i * PI) / 4; bud.add(p); }
  heart.position.y = 0.4;
  bud.add(heart);
  bud.position.set(BUD[0], 1.2, BUD[1]);
  root.add(bud);
  { const [px, pz] = at(...BUD); world.space.add({ x: px, z: pz, r: 0.7, top: y + 1.6, bottom: y - 0.2 }); }
  const [cx, cz] = at(1.2, 0.4), chest = world.addChest(cx, cz, rot, y), top = chest.y;
  const show = (on) => { chest.mesh.visible = on; chest.y = on ? top : -999; if (on) world.space.add(chest.body); else world.space.remove(chest.body); };
  show(false);
  const beam = (list) => {
    ray.clear();
    for (let i = 1; i < list.length; i++) { const [a, b] = list[i - 1], [c, d] = list[i], l = hypot(c - a, d - b); if (l < 0.05) continue; for (const [w, mat] of [[0.1, glowing('#fffbe8', 3)], [0.3, glowing('#ffe9a0', 1.4, 0.3)]]) { const m = new THREE.Mesh(BOX, mat); m.scale.set(w, w, l); m.position.set((a + c) / 2, H, (b + d) / 2); m.rotation.y = atan2(c - a, d - b); ray.add(m); } }
  };
  G.aim = () => { const { pts, done } = trace(G.turns); beam(pts); plates.forEach((m, i) => { m.userData.want = G.turns[i] * (PI / 4); }); if (done && !G.done) { G.done = true; for (const o of G.knobs) o.off = true; show(true); return true; } return false; };
  /** Draait spiegel i een kwart van een halve slag. Geeft true terug als de bloem net opengaat. */
  G.turn = (i) => { if (G.done) return false; G.turns[i] = (G.turns[i] + 1) % 4; return G.aim(); };
  G.solve = () => { G.turns = TURNS.map(([, , good], i) => good ?? G.turns[i]); G.aim(); };
  G.chest = chest;
  root.userData.tick = (dt, t) => {
    for (const m of plates) { let d = (m.userData.want - m.rotation.y) % PI; if (d < -PI / 2) d += PI; if (d > PI / 2) d -= PI; m.rotation.y += d * min(1, dt * 9); }
    G.open = clamp(G.open + (G.done ? dt * 0.7 : -dt), 0, 1);
    const e = G.open * G.open * (3 - 2 * G.open);
    bud.children.forEach((p, i) => { if (i < 8) p.children[0].rotation.x = lerp(0.06, 1.05, e) + sin(t * 1.4 + i) * 0.03 * e; });
    heart.scale.setScalar(0.2 + e * (1 + sin(t * 3) * 0.1));
    heart.rotation.set(t, t * 0.7, 0);
    bud.rotation.y = t * 0.1;
  };
  stand(world, root, x, y, z, rot);
  plates.forEach((m, i) => { m.rotation.y = G.turns[i] * (PI / 4); });
  G.aim();
  world.garden = G;
  return root;
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
BOX.userData.shared = true;

// ---------- Mensen die alleen in de spiegel wonen ----------
const FOLK = ['#e8708a', '#6a90d0', '#e0a84a', '#7ab890', '#a880c8', '#d88a6a', '#8898a8'], HAIR = ['#4a3020', '#c89a4a', '#2a2430', '#b0583a', '#e8e0e0'], SKIN = ['#f0c8a0', '#c89470', '#8a5f44', '#f4d8bc'];

/** Hoe hoog de deur van de Trap naar Niets hangt. */
export const STAIR_TOP = 11.2;
const FLIGHT = { n: 24, R: 3.3, from: 0.2, step: 0.4, first: 0.36 };

export const LIGHTWORK = {
  /** Iets dat alleen in de spiegel bestaat. o.parts = de onderdelen. */
  schim(world, x, y, z, rot, { parts }) { const m = layer(mesh(parts, false), GHOST); m.position.set(x, y, z); m.rotation.y = rot; world.group.add(m); return m; },
  paleis: (world, x, y, z, rot) => LIGHTWORK.schim(world, x, y, z, rot, { parts: palace() }),
  herberg: makeInn,
  lichttuin: makeGarden,

  /** De schotel van de Zonnespiegel. Hij draait langzaam met de zon mee, en 's nachts met de maan. */
  schotel(world, x, y, z) {
    const p = [], R = 4.2;
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const u = i * 0.98, v = j * 0.98, d = hypot(u, v);
      if (d > R) continue;
      const nx = -u / 8, ny = -v / 8, l = hypot(nx, ny, 1), r = [atan2(-ny / l, 1 / l), asin(nx / l), 0], w = (d * d) / 16;
      p.push([0.96, 0.96, 0.1, u, v, w, '#eef6ff', T.MIRROR, { r, fit: true, glow: 0.06 }], [1.04, 1.04, 0.12, u, v, w - 0.12, GOLD, T.METAL, { r }]);
    }
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; p.push([1.4, 0.3, 0.4, cos(a) * (R + 0.3), sin(a) * (R + 0.3), 1.14, i % 5 ? GOLD : '#fff0c0', T.METAL, { r: [0, 0, a + PI / 2], glow: i % 5 ? 0 : 0.7 }]); }
    for (const k of [-1, 1]) p.push([0.4, 0.4, 3, k * 1.6, -1, -1.4, SHADE, T.METAL, { r: [0.4, 0, 0] }]);
    const dish = mesh(p), arm = mesh([[1.1, 4, 1.1, 0, 2, -3.7, SALT, T.BLOCK], [1.4, 0.4, 1.4, 0, 4, -3.7, GOLD, T.METAL], [0.7, 1.6, 0.7, 0, 4.9, -3.9, GOLD, T.METAL]]), g = group(dish, arm);
    dish.position.set(0, 5.4, -2.6);
    dish.rotation.x = -0.42;
    g.userData.tick = (dt) => { const d = shared.uSunDir.value, a = atan2(d.x, d.z) + (d.y < 0 ? PI : 0); g.rotation.y += angleDiff(a, g.rotation.y) * min(1, dt * 0.4); };
    return stand(world, g, x, y, z);
  },

  /** Een zuster: boven een oude vrouw met een stok, in de spiegel een meisje van negen. */
  zuster(world, x, y, z, rot) {
    const old = statue({ kind: 'humanoid', skin: '#fff', cloth: '#ddd', robe: true, hood: true, slouch: true, weapon: 'staf', weaponColor: '#fff' }, '#efe4f0', 8.4), young = statue({ kind: 'humanoid', skin: '#fff', cloth: '#eee', robe: true, hair: '#ccc', weapon: undefined }, '#ffd0e4', 7), bow = mesh([[1.1, 0.7, 0.4, -0.7, 6.9, -0.4, '#f07aa8', T.CLOTH, { r: [0, 0, 0.4] }], [1.1, 0.7, 0.4, 0.7, 6.9, -0.4, '#f07aa8', T.CLOTH, { r: [0, 0, -0.4] }]], false);
    layer(old, PLAIN);
    layer(young, GHOST);
    layer(bow, GHOST);
    world.space.add({ x, z, r: 1.5, top: y + 8, bottom: y - 1 });
    const g = group(old, young, bow);
    g.position.set(x, y, z);
    g.rotation.y = rot;
    world.group.add(g);
    return g;
  },

  /** De Trap naar Niets: je ziet hem alleen in de spiegel, maar je kunt hem gewoon oplopen. Boven hangt een deur. */
  trap(world, x, y, z, rot) {
    const { n, R, from, step, first } = FLIGHT, steps = [], ghost = [], geo = new THREE.BoxGeometry(2.3, 0.2, 1.7), g = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const a = from + i * step, sx = sin(a) * R, sz = cos(a) * R, top = first + (i + 1) * ((STAIR_TOP - first) / (n + 0.5)), turn = a - PI / 2, co = cos(rot), si = sin(rot);
      const px = x + sx * co + sz * si, pz = z - sx * si + sz * co, m = new THREE.Mesh(geo, glowing('#e8f6ff', 0.9, 0.16));
      ghost.push([2.3, 0.26, 1.7, sx, top - 0.13, sz, i % 2 ? '#fff4fa' : '#ffe0ee', T.MARBLE, { r: [0, turn, 0] }], [2.36, 0.1, 0.16, sx - cos(a) * 0.8, top - 0.02, sz + sin(a) * 0.8, GOLD, T.METAL, { r: [0, turn, 0], glow: 0.5 }], [0.12, 1.1, 0.12, sin(a) * (R + 1.1), top + 0.5, cos(a) * (R + 1.1), GOLD, T.METAL], [0.24, 0.24, 0.24, sin(a) * (R + 1.1), top + 1.1, cos(a) * (R + 1.1), i % 2 ? PINK : SKY, T.FACET, { glow: 1.6 }]);
      world.space.add({ x: px, z: pz, hw: 1.15, hd: 0.85, rot: turn + rot, top: y + top, bottom: y + top - 0.3 });
      m.position.set(px, y + top - 0.1, pz);
      m.rotation.y = turn + rot;
      m.visible = false;
      layer(m, PLAIN);
      world.group.add(m);
      steps.push(m);
    }
    const s = new Site(3), H = STAIR_TOP;
    oct(s, 2.1, 0.4, H - 0.4, SHADE, T.MARBLE); oct(s, 2.2, 0.16, H - 0.34, GOLD, T.METAL, free);
    for (const k of [-1, 1]) s.box(0.3, 3, 0.4, k * 0.9, H + 1.5, -1.2, '#fbf5f8', T.BLOCK).box(0.42, 0.42, 0.42, k * 0.9, H + 3.4, -1.2, k > 0 ? PINK : SKY, T.FACET, { glow: 1.2, c: 0 });
    s.box(2.2, 0.36, 0.5, 0, H + 3, -1.2, GOLD, T.METAL, free).box(1.5, 2.7, 0.12, 0, H + 1.4, -1.24, '#6a90d0', T.PLANK).box(0.14, 0.14, 0.2, 0.5, H + 1.3, -1.14, GOLD, T.METAL, free);
    const top = mesh(s.parts);
    top.position.set(x, y, z);
    top.rotation.y = rot;
    world.group.add(top, layer(new THREE.Mesh(new Builder().parts(ghost).geometry(), solid), GHOST));
    world.group.children.at(-1).position.set(x, y, z);
    world.group.children.at(-1).rotation.y = rot;
    for (const c of solidsOf(s.parts, x, y, z, Math.round(rot / (PI / 2)) & 3)) world.space.add(c);
    world.addChest(x, z - 0.3, rot, y + H);
    // Vlak bij je voeten zie je net een glimp van het glas
    g.userData.tick = (dt, t) => { const e = world.eye; if (!e || abs(e.x - x) + abs(e.z - z) > 16) { if (steps[0].visible) for (const m of steps) m.visible = false; return; } for (const [i, m] of steps.entries()) m.visible = hypot(m.position.x - e.x, m.position.z - e.z) < 2.7 && abs(m.position.y - e.y) < 1.3 && sin(t * 5 + i * 1.7) > -0.6; };
    world.stair = { x, z, steps, top: y + H };
    return stand(world, g, x, y, z);
  },

  /** De pijpen van het Windorgel. Ze lichten op als de wind eroverheen gaat. */
  orgel(world, x, y, z, rot) {
    const p = [], glows = [], g = new THREE.Group(), n = 15;
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2, h = 7.6 - abs(k) * 0.66 + (i % 2) * 0.5, px = k * 0.72, pz = -abs(k) * 0.12, [a, b] = TINTS[abs(k) % 4], w = 0.52 - abs(k) * 0.02;
      p.push([w, h, w, px, h / 2, pz, a, T.CRYSTAL], [w + 0.12, 0.2, w + 0.12, px, h, pz, GOLD, T.METAL], [w + 0.1, 0.16, w + 0.1, px, 0.3, pz, GOLD, T.METAL], [w * 0.6, 0.4, 0.1, px, 1.1, pz + w / 2, '#5a4a6a', T.PLAIN]);
      const m = new THREE.Mesh(BOX, glowing(b, 2.2));
      m.scale.set(w * 0.5, h * 0.7, 0.1);
      m.position.set(px, h * 0.56, pz + w / 2 + 0.02);
      glows.push(m);
    }
    g.add(mesh(p), ...glows);
    const co = cos(rot), si = sin(rot);
    world.space.add({ x, z, hw: 5.2, hd: 0.6, rot, top: y + 6, bottom: y - 1 });
    world.organ = { x: x + 3.4 * si, z: z + 3.4 * co, playing: 0 };
    g.userData.tick = (dt, t) => { const on = world.organ.playing > 0; glows.forEach((m, i) => { const v = sin(t * (on ? 5 : 1.1) - abs(i - 7) * (on ? 1.3 : 0.5)); m.visible = v > (on ? 0.1 : 0.72); }); };
    return stand(world, g, x, y, z, rot);
  },

  /** De bezoekers van De Markt van Twee Kanten. Boven is het stil, beneden is het stampvol. */
  spoken(world, x, y, z, rot) {
    const r = mulberry(88), g = new THREE.Group(), folk = [];
    for (let i = 0; i < 12; i++) {
      const rig = makeModel({ kind: 'humanoid', skin: pick(SKIN, r), cloth: FOLK[i % FOLK.length], robe: i % 3 === 0, hair: i % 4 ? pick(HAIR, r) : undefined, hat: i % 4 ? undefined : 'straw', cheeks: '#f0a0a0', bulky: i % 7 === 3, scale: i % 5 === 4 ? 0.66 : 1 }), seller = i < 6;
      const f = { rig, x: seller ? [-5.6, 0, 5.6][i % 3] + 0.4 : (r() - 0.5) * 14, z: seller ? (i < 3 ? -1 : 1) * 5.9 : (r() - 0.5) * 4, yaw: seller ? (i < 3 ? 0 : PI) : 0, walk: 0, seller, to: null, wait: r() * 3 };
      layer(rig.group, GHOST);
      g.add(rig.group);
      folk.push(f);
    }
    g.userData.tick = (dt, t) => {
      g.visible = near(world, x, z, 80);
      if (!g.visible) return;
      for (const f of folk) {
        let move = 0;
        if (!f.seller) {
          if (!f.to) { if ((f.wait -= dt) < 0) f.to = [(Math.random() - 0.5) * 14, (Math.random() - 0.5) * 4.6]; } else {
            const dx = f.to[0] - f.x, dz = f.to[1] - f.z, d = hypot(dx, dz);
            f.yaw += angleDiff(atan2(dx, dz), f.yaw) * min(1, dt * 6);
            if (d < 0.2) { f.to = null; f.wait = Math.random() * 4; f.yaw = f.z > 0 ? 0 : PI; } else { move = 0.8; f.x += (dx / d) * dt * 1.5; f.z += (dz / d) * dt * 1.5; f.walk += dt * 1.5; }
          }
        }
        f.rig.group.position.set(f.x, 0.26, f.z);
        f.rig.group.rotation.y = f.yaw;
        f.rig.animate({ t: t + f.x, walk: f.walk, move, atk: 0, talk: f.seller || (!move && f.wait > 1.5) });
      }
    };
    return stand(world, g, x, y, z, rot);
  },

  /** Zeilen en lichtjes van de Vloot op het Droge. In de spiegel varen ze nog. */
  zeilen(world, x, y, z, rot) {
    const s = new Site(4);
    for (const [sx, sz, r, k, c] of [[-1.6, -3.6, 0.3, 1, '#ffd0e4'], [3.6, 5.2, -0.5, 0.82, '#cfe4ff'], [-7.4, 6.6, 1.9, 0.62, '#fff0c8']]) {
      const co = cos(r), si = sin(r), put = (w, h, d, a, py, b, ...m) => { const o = m[2] || {}; s.box(w * k, h * k, d * k, sx + (a * co + b * si) * k, py * k, sz + (-a * si + b * co) * k, m[0], m[1], { ...o, r: [0, r, 0] }); };
      put(0.12, 3.6, 4.4, 1.1, 5.2, 0, c, T.CLOTH, { glow: 0.3 }); put(0.12, 1.7, 3.2, 1.05, 7.9, 0, c, T.CLOTH, { glow: 0.3 }); put(0.14, 0.5, 4.44, 1.14, 5.4, 0, '#f08ab0', T.CLOTH, { glow: 0.3 });
      put(1.4, 0.7, 0.08, 0.1, 9.2, 0, '#f08ab0', T.CLOTH, { glow: 0.4 });
      for (let i = 0; i < 9; i++) put(0.2, 0.2, 0.2, -5 + i * 1.3, 3.4 + abs(i - 4) * 0.5, 1.5, ['#ffe9a0', '#ffb0d4', '#a8dcff'][i % 3], T.PLAIN, { glow: 2.4 });
    }
    return LIGHTWORK.schim(world, x, y, z, rot, { parts: s.parts });
  },
};
/** Een kleine bol glas, voor losse lampjes langs het pad. */
export const BAUBLE = [[0.3, 0.3, 0.3, 0, 0, 0, GLASS, T.FACET, { glow: 1 }]];
