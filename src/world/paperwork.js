// Wat er op Het Einde beweegt of van ver te zien moet zijn: de reuzenpotloden, de bureaulamp met zijn snoer en stekker, de
// schrijfmachine, het papieren vliegtuig, en de boekenkast aan de horizon.
import * as THREE from 'three';
import { mesh, shade } from '../gfx/build.js';
import { letters, spell } from '../gfx/letters.js';
import { glowing } from '../gfx/material.js';
import { T } from '../gfx/textures.js';
import { angleDiff, clamp, lerp } from '../core/util.js';
import { PEN_COLOR } from '../game/kleur.js';
import { oct } from '../isles/zout_sites.js';
import { route } from './deepwork.js';
import { hex } from './props_einde.js';
import { ride } from '../game/rides.js';

const { atan2, cos, hypot, min, sin, PI } = Math, PAPER = '#fbf6ea', INK = '#1c1a2c', STEEL = '#b8c4d4', WOOD = '#e8c490', YELLOW = '#ffc81e';
const kit = () => ({ parts: [], box(...p) { this.parts.push(p); return this; } });
const spin = (x, z, rot) => (a, b) => [x + a * cos(rot) + b * sin(rot), z - a * sin(rot) + b * cos(rot)];
function stand(world, g, x, y, z, rot = 0) { g.position.set(x, y, z); g.rotation.y = rot; world.group.add(g); world.moving.push(g); return g; }
/** Wat er op dit eiland al gebeurd is; isles/einde_stad.js houdt het bij. */
const state = (world) => (world.paper ||= { got: [], lit: [], plug: false });
export const NAMES = ['rode', 'gele', 'blauwe'];
const KEYS = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'];

/** De dienst van het papieren vliegtuig: een ronde langs alles wat je van boven wilt zien. */
function airline(world, x, y, z) {
  const { land, terrain } = world, list = land.plane.map(([n, a, b, h, w], i) => (i ? [n, a, b, n ? terrain.height(a, b) + 0.5 : terrain.height(a, b) + h, w] : [n, x, z, y + 0.34, w])), R = route(list, 12), s = kit();
  // Een vliegtuigje van één vel: twee vleugels, een vouw in het midden en een rand van inkt
  for (const k of [-1, 1]) for (let i = 0; i < 9; i++) s.box(0.24 + i * 0.27, 0.07, 0.66, k * (0.12 + i * 0.135), -0.06 + i * 0.02, 2.7 - i * 0.62, i % 2 ? PAPER : '#fffaf0', T.PAPER, { r: [0, 0, k * 0.07] });
  s.box(0.09, 0.7, 5, 0, -0.42, -0.2, '#efe6d2', T.PAPER).box(0.1, 0.07, 5.6, 0, 0.03, 0, INK, T.PLAIN);
  for (const k of [-1, 1]) s.box(0.09, 0.09, 6.1, k * 1.24, 0.06, 0, INK, T.PLAIN, { r: [0, k * 0.4, 0] });
  const m = mesh(s.parts), plane = (world.plane = { ...R, shift: 0, now: (t) => R.where(t + plane.shift) }), r = ride(world.space, { x: 0, z: 0, y: 0, rad: 2, thick: 0.4, at: (t) => { const [a, b, c] = plane.now(t).p; return [a, b, c]; }, mesh: world.group.add(m) && m });
  let yaw = null, roll = 0;
  r.sync = (t) => { const w = plane.now(t), want = atan2(...w.dir), d = yaw === null ? 0 : angleDiff(want, yaw); yaw = yaw === null || Math.abs(d) > 2.4 ? want : yaw + d * 0.06; roll += (clamp(-d * 1.4, -0.4, 0.4) - roll) * 0.08; m.rotation.set(0, yaw, w.v > 0.5 ? roll * 0.5 + sin(t * 1.7) * 0.03 : 0); };
  plane.call = (i, now) => { plane.shift = R.stops[i].at + 0.6 - now; };
  plane.ride = r;
  r.sync(0);
  world.rides.push(r);
  for (const q of R.stops) {
    const near = land.pois.reduce((a, b) => (hypot(a.x - q.x, a.z - q.z) < hypot(b.x - q.x, b.z - q.z) ? a : b)), a = q.i ? atan2(near.x - q.x, near.z - q.z) + 1 : -2.2, d = q.i ? 3.4 : 3.1, bx = q.x + sin(a) * d, bz = q.z + cos(a) * d, by = q.i ? terrain.height(bx, bz) : y, g = kit();
    g.box(0.12, 2.3, 0.12, 0, 1.15, 0, '#b07a48', T.PLANK).box(1.2, 0.9, 0.08, 0, 2.2, 0.06, '#ffe45a', T.PAPER).box(0.7, 0.1, 0.1, 0, 2.2, 0.1, INK, T.PLAIN, { r: [0, 0, 0.3] }).box(0.4, 0.1, 0.1, 0.2, 2.34, 0.1, INK, T.PLAIN, { r: [0, 0, -0.5] });
    const o = mesh(g.parts);
    o.position.set(bx, by, bz); o.rotation.y = a + PI;
    world.group.add(o);
    world.thing({ kind: 'eigen', use: 'opstap', stop: q.i, x: bx, y: by, z: bz, r: 2.5, around: true, label: `Wachten op het vliegtuig (${q.name})` });
  }
}

export const PAPERWORK = {
  /** Een kleurpotlood van acht meter, met de punt in het papier. Het enige met kleur op het hele eiland. */
  kleurpotlood(world, x, y, z, rot, { i }) {
    const g = new THREE.Group(), c = PEN_COLOR[i], S = state(world), wood = kit(), ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.8, 40).rotateX(-PI / 2), glowing(c, 1.3, 0.7));
    for (const [R, h, at] of [[0.3, 0.3, 0.5], [0.46, 0.34, 0.8], [0.62, 0.36, 1.14]]) wood.parts.push(...hex(R, h, at, WOOD, T.PLANK));
    wood.parts.push(...hex(0.72, 0.4, 7.4, STEEL, T.METAL), ...hex(0.7, 0.5, 7.8, '#ff9ab8'));
    g.add(mesh(wood.parts));
    [0, 1, 2].forEach((q) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7 * 1.155, 5.9, 1.4), glowing(shade(c, 1 - q * 0.12), 0.85)); b.position.y = 4.45; b.rotation.y = (q * PI) / 3; g.add(b); });
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.6, 0.34), glowing(c, 0.9));
    tip.position.y = 0.24;
    ringMesh.position.y = 0.06;
    g.add(tip, ringMesh);
    g.userData.tick = (dt, t) => { const on = S.got.includes(i); ringMesh.visible = !on; ringMesh.scale.setScalar(1 + sin(t * 2.4) * 0.08); g.rotation.x = on ? sin(t * 0.8) * 0.05 : 0; g.rotation.z = on ? cos(t * 0.8) * 0.05 : 0; };
    world.space.add({ x, z, r: 0.75, top: y + 8, bottom: y });
    world.thing({ kind: 'eigen', use: 'kleur', i, x, y, z, r: 3.2, around: true, label: `Teken met het ${NAMES[i]} potlood` });
    return stand(world, g, x, y, z, rot);
  },

  /** De stekker van de lamp, met het snoer erachteraan, dwars over het eiland. */
  stekker(world, x, y, z, rot, { from, to }) {
    const at = spin(x, z, rot), S = state(world), g = new THREE.Group(), [ax, az] = at(from[0], from[2]), [bx, bz] = at(to[0], to[2]), s = kit();
    g.add(mesh([[1.5, 1, 1.5, 0, 0.7, 0, INK, T.PLAIN], [1.1, 0.7, 1.1, 0, 1.4, 0, INK, T.PLAIN], [0.5, 0.6, 0.5, 0, 1.9, 0, INK, T.PLAIN], ...[-1, 1].map((k) => [0.2, 0.7, 0.2, k * 0.4, 0, 0, STEEL, T.METAL])]));
    let k = 0;
    g.userData.tick = (dt) => { k = clamp(k + (S.plug ? dt * 2.2 : -dt * 4), 0, 1); const e = k * k * (3 - 2 * k); g.position.set(lerp(ax, bx, e), y + lerp(from[1] + 0.55, to[1] + 0.3, e) + sin(e * PI) * 2.4, lerp(az, bz, e)); g.rotation.set(0, rot, lerp(1.5, 0, e)); };
    // Het snoer ligt los op de grond
    const pts = [[ax, az], ...world.land.cable], cable = kit(), { terrain } = world;
    for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.1)), P = (q) => { const px = lerp(x0, x1, q / n), pz = lerp(z0, z1, q / n), w = sin((q + i * 7) * 0.5) * 0.7 * min(1, q / 3, (n - q) / 3); return [px + ((z1 - z0) / L) * w, pz - ((x1 - x0) / L) * w]; }; for (let q = 0; q < n; q++) { const a = P(q), b = P(q + 1), ya = terrain.height(...a), yb = terrain.height(...b), d = hypot(b[0] - a[0], b[1] - a[1]); cable.box(0.3, 0.26, hypot(d, yb - ya) + 0.12, (a[0] + b[0]) / 2, (ya + yb) / 2 + 0.14, (a[1] + b[1]) / 2, INK, T.PLAIN, { r: [atan2(ya - yb, d) * Math.sign(b[1] - a[1] || 1), Math.asin((b[0] - a[0]) / (d || 1)), 0], c: 0 }); } }
    world.group.add(mesh(cable.parts, false));
    world.thing({ kind: 'eigen', use: 'stekker', x: ax, y, z: az, r: 3, around: true, label: 'Steek de stekker erin' });
    return stand(world, g, ax, y + 0.5, az, rot);
  },

  /** De Bureaulamp, dertig meter hoog. Brandt hij, dan valt er een kegel van licht over het papier. */
  bureaulamp(world, x, y, z, rot) {
    const g = new THREE.Group(), s = kit(), R = '#e8303a', D = shade(R, 0.82), limb = ([x0, y0, z0], [x1, y1, z1], w, c, t = T.PLAIN) => { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = hypot(dx, dy, dz); s.box(w, l, w, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, c, t, { r: [atan2(dz, dy), 0, -Math.asin(dx / l)] }); };
    const A = [0, 0.4, 0], B = [-5, 15, -2.4], C = [2.4, 26, 2];
    for (const k of [-0.5, 0.5]) { limb([A[0], A[1], k], [B[0], B[1], B[2] + k], 0.5, R); limb([B[0], B[1], B[2] + k], [C[0], C[1], C[2] + k], 0.44, R); }
    for (let i = 1; i < 12; i++) { const q = i / 12, w = 0.5 + (i % 2) * 0.2; s.box(w, 0.3, w, lerp(A[0], B[0], 0.15 + q * 0.5) + 0.9, lerp(A[1], B[1], 0.15 + q * 0.5), lerp(A[2], B[2], 0.15 + q * 0.5), STEEL, T.METAL); }
    for (const p of [A, B, C]) s.box(1.5, 1.5, 1.8, ...p, STEEL, T.METAL, { r: [0, 0, 0.6] }).box(0.7, 0.7, 2.1, ...p, INK, T.METAL);
    [[1, 1.4, 0.4], [1.7, 1.3, -0.9], [2.6, 1.2, -2.1], [3.5, 1.2, -3.2], [4.1, 0.7, -4]].forEach(([r, h, at], i) => oct(s, r, h, C[1] + at, i % 2 ? D : R, T.PLAIN, {}, C[0], C[2])); oct(s, 3.7, 0.12, C[1] - 4.06, '#fff6e0', T.PLAIN, {}, C[0], C[2]);
    g.add(mesh(s.parts));
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 2.2), glowing('#39414f', 0.2)), H = C[1] - 4.6, cone = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 15, H, 24, 1, true), glowing('#ffe6a8', 0.8, 0.13)), beacon = new THREE.Group();
    bulb.position.set(C[0], C[1] - 4.6, C[2]);
    cone.position.set(C[0], H / 2, C[2]);
    cone.material = cone.material.clone(); cone.material.side = THREE.DoubleSide; cone.material.depthWrite = false;
    cone.visible = false;
    g.add(bulb, cone);
    const [lx, lz] = spin(x, z, rot)(C[0], C[2]);
    beacon.position.set(lx, y + C[1] - 5, lz);
    beacon.userData.light = (on) => { cone.visible = on; bulb.material = on ? glowing('#fff0c0', 3) : glowing('#39414f', 0.2); };
    world.beacon = beacon;
    world.space.add({ x, z, r: 0.8, top: y + 14, bottom: y });
    return stand(world, g, x, y, z, rot);
  },

  /** Boeken zo groot als flatgebouwen. Op de ruggen staat waar je geweest bent. */
  boekenrij(world, x, y, z, rot) {
    const T_ = ['DUISTERDAL', 'STORMKUST', 'ZWAMWOUD', 'KOPERSTAD', 'SPIEGELS', 'WOLKENRIJK', 'VERDRONKEN', 'HET EINDE'], C = ['#5a8a3a', '#4a7a8a', '#8a4a9a', '#c8843a', '#d8e4f0', '#5a9ae0', '#2f9fb4', '#7a2030'], s = kit(), at = spin(x, z, rot);
    let px = -64;
    for (let i = 0; i < 16; i++) {
      const named = i % 2 === 0, k = i / 2, w = named ? 6.4 : 3.4 + ((i * 5) % 4) * 0.7, h = named ? 40 + ((i * 7) % 5) * 1.6 : 26 + ((i * 11) % 7) * 2, c = named ? C[k] : ['#a83a3a', '#3a5a9a', '#e8b84a', '#4a8a5a', '#7a4a9a', '#c86a3a', '#3a8a9a', '#5a4a3a'][(i - 1) / 2], cx = px + w / 2;
      s.box(w - 0.2, h, 12, cx, h / 2 - 5, 0, c, T.CLOTH).box(w, 0.8, 12.2, cx, h - 8, 0, '#e8b84a', T.METAL).box(w, 0.8, 12.2, cx, -1, 0, '#e8b84a', T.METAL).box(w - 0.8, 0.5, 11.4, cx, h - 4.9, -0.2, '#f6f0de', T.PAPER);
      if (named) s.parts.push(...letters(T_[k], { size: 2.5, depth: 0.3, color: k === 4 ? INK : '#ffe8a0', x: cx, y: h - 13, z: 6.1, stack: true }));
      px += w + 0.15;
    }
    const [bx, bz] = at((px - 64) / 2, 0);
    world.space.add({ x: bx, z: bz, hw: (px + 64) / 2, hd: 6, rot, top: y + 38, bottom: y - 6 });
    return stand(world, new THREE.Group().add(mesh(s.parts, false)), x, y, z, rot);
  },

  /** Een vlammetje op De Maquette: brandt als het echte vuur ook brandt. */
  vlammetje(world, x, y, z, rot, { id }) {
    const g = mesh([[0.2, 0.3, 0.2, 0, 0.15, 0, '#ff8a2a', T.PLAIN, { glow: 1.3 }], [0.12, 0.3, 0.12, 0, 0.36, 0, '#ffe08a', T.PLAIN, { glow: 1.8 }], [0.34, 0.12, 0.34, 0, 0, 0, '#5a4a3a', T.PLAIN]], false), S = state(world);
    g.userData.tick = (dt, t) => { const on = S.lit.includes(id), k = on ? 1 + sin(t * 9 + x) * 0.14 : 0.2; g.scale.set(on ? 1 : 0.6, k, on ? 1 : 0.6); };
    return stand(world, g, x, y, z, rot);
  },

  /** Een briefje van de Maker, op een speld. */
  briefje(world, x, y, z, rot, { i }) {
    const g = new THREE.Group(), n = mesh([[0.9, 0.9, 0.05, 0, 0, 0, '#ffe45a', T.PLAIN, { glow: 0.16 }], [0.9, 0.2, 0.06, 0, 0.35, 0, '#f0d040', T.PLAIN, { glow: 0.16 }], ...[0, 1, 2, 3].map((q) => [0.64 - (q % 2) * 0.18, 0.05, 0.06, -0.04 * (q % 2), 0.14 - q * 0.14, 0.01, INK, T.PLAIN])]);
    g.add(mesh([[0.06, 1.5, 0.06, 0, 0.75, -0.05, STEEL, T.METAL], [0.24, 0.16, 0.24, 0, 1.5, -0.02, '#e8303a', T.PLAIN]]), n);
    n.position.y = 1.1;
    g.userData.tick = (dt, t) => { n.rotation.set(0.05 + sin(t * 2.1 + i) * 0.07, 0, sin(t * 1.4 + i) * 0.04); };
    world.thing({ kind: 'eigen', use: 'briefje', i, x, y, z, r: 2.5, label: 'Lees het briefje' });
    return stand(world, g, x, y, z, rot);
  },
  slok(world, x, y, z) { return world.thing({ kind: 'eigen', use: 'slok', x, y, z, r: 5, around: true, label: 'Neem een slok koffie' }); },

  /** Een verrekijker waar geen muntje in hoeft. */
  kijker(world, x, y, z, rot) {
    const g = mesh([[0.7, 0.2, 0.7, 0, 0.1, 0, INK, T.METAL], [0.24, 1.3, 0.24, 0, 0.7, 0, STEEL, T.METAL], [0.9, 0.6, 0.7, 0, 1.55, 0, '#2f6ae8', T.PLAIN], ...[-1, 1].flatMap((k) => [[0.3, 0.3, 0.5, k * 0.22, 1.6, -0.5, INK, T.METAL], [0.22, 0.22, 0.2, k * 0.22, 1.6, 0.42, INK, T.METAL]])]);
    world.space.add({ x, z, r: 0.42, top: y + 1.9, bottom: y });
    world.thing({ kind: 'eigen', use: 'kijker', x, y, z, r: 2.4, around: true, label: 'Kijk door de verrekijker' });
    return stand(world, g, x, y, z, rot);
  },

  /** De toetsen van de schrijfmachine: AZERTY. Spring erop, en de letter verschijnt op het papier. */
  toetsen(world, x, y, z, rot) {
    const at = spin(x, z, rot), g = new THREE.Group(), keys = [], sheet = new THREE.Group();
    KEYS.forEach((row, r) => [...row].forEach((ch, i) => {
      const a = (i - (row.length - 1) / 2) * 2.12 + r * 0.3 - 0.3, b = [1.9, 4.6, 7.4][r], base = [1.5, 1, 0.5][r], s = kit(), [wx, wz] = at(a, b);
      oct(s, 0.3, 0.3, 0, STEEL, T.METAL); oct(s, 0.94, 0.22, 0.26, '#e8e0cc', T.PLAIN); oct(s, 0.82, 0.05, 0.47, INK, T.PLAIN); s.parts.push(...letters(ch, { size: 0.9, depth: 0.04, color: PAPER, y: 0.53, lying: true }));
      const m = mesh(s.parts);
      m.position.set(a, base, b);
      g.add(m);
      const body = world.space.add({ x: wx, z: wz, r: 0.95, top: y + base + 0.52, bottom: y + base });
      keys.push({ ch, x: wx, z: wz, top: y + base + 0.52, body, m, base, down: 0 });
    }));
    sheet.position.set(0, 9.4, -4.02);
    g.add(sheet);
    const typer = (world.typer = { keys, text: '', on: null, air: 0, x, z, show(text) { sheet.clear(); if (text) sheet.add(mesh(letters(text, { size: 1.9, depth: 0.1, color: INK }), false)); typer.text = text; } });
    g.userData.tick = (dt) => { for (const k of keys) { k.down = clamp(k.down + (typer.on === k ? dt * 10 : -dt * 5), 0, 1); k.m.position.y = k.base - k.down * 0.16; } };
    return stand(world, g, x, y, z, rot);
  },
  /** Op de kaft van het grote boek staat door wie het is. Zolang het verhaal niet uit is, weet niemand dat. */
  schrijver(world, x, y, z, rot) {
    const S = state(world), g = new THREE.Group();
    let was = null;
    g.userData.tick = () => {
      const t = `DOOR ${(S.lit.includes('einde') && spell(S.name)) || 'IEMAND'}`;
      if (t === was) return;
      S.cover = was = t;
      g.clear();
      g.add(mesh(letters(t, { size: min(0.56, 8.6 / t.length), depth: 0.1, color: '#e8b84a', tex: T.METAL, o: { glow: 0.2, c: 0 } }), false));
    };
    g.userData.tick();
    return stand(world, g, x, y, z, rot);
  },
  vliegveld(world, x, y, z) { airline(world, x, y, z); },
};
