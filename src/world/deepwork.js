// Alles wat beweegt op de bodem van het Verdronken Rijk: de glazen stolp, de klokken, de grote kraan, de badstop, kolommen
// van bellen, en lijn 12. Elk ding is een functie (world, x, y, z, rot, o) die zichzelf neerzet.
import * as THREE from 'three';
import { ghostly, glowing } from '../gfx/material.js';
import { mesh, shade } from '../gfx/build.js';
import { school } from '../gfx/deepsea.js';
import { T } from '../gfx/textures.js';
import { ride } from '../game/rides.js';
import { oct } from '../isles/zout_sites.js';
import { WATER } from './terrain.js';
import { angleDiff, hash, lerp } from '../core/util.js';

const { atan2, cos, floor, hypot, max, min, sin, PI } = Math, free = { c: 0 }, GOLD = '#f0c04a', BRASS = '#c88a4a', SKIN = '#4a86c0', BELLY = '#e4eef4', YELLOW = '#ffd400', DARK = '#1c1826';
const kit = () => ({ parts: [], box(...p) { this.parts.push(p); return this; } });
const spin = (x, z, rot) => (a, b) => [x + a * cos(rot) + b * sin(rot), z - a * sin(rot) + b * cos(rot)];
function stand(world, g, x, y, z, rot = 0) { g.position.set(x, y, z); g.rotation.y = rot; world.group.add(g); world.moving.push(g); return g; }
const box = new THREE.BoxGeometry(1, 1, 1);
/** Een kolom van bellen: ze stijgen, wiebelen en worden groter. */
function foam(R, h, n = Math.round(h * 2.4)) {
  const m = new THREE.InstancedMesh(box, glowing('#dff8ff', 1, 0.5), n), o = new THREE.Object3D();
  m.frustumCulled = false;
  m.renderOrder = 2;
  m.userData.tick = (dt, t) => {
    for (let i = 0; i < n; i++) {
      const k = (hash(i, 1, 831) + t * (0.16 + hash(i, 2, 831) * 0.1)) % 1, a = hash(i, 3, 831) * 6.28 + t * 0.7, r = R * Math.sqrt(hash(i, 4, 831));
      o.position.set(sin(a) * r, k * h, cos(a) * r);
      o.scale.setScalar((0.08 + hash(i, 5, 831) * 0.2) * (0.5 + k * 0.8));
      o.rotation.set(t + i, t * 0.7 + i, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  m.userData.tick(0, 0);
  return m;
}
const NUMBER = [[-0.5, 0, 0.16, 1], [0.1, 0.44, 0.5, 0.14], [0.28, 0.22, 0.14, 0.44], [0.1, 0, 0.5, 0.14], [-0.08, -0.22, 0.14, 0.44], [0.1, -0.44, 0.5, 0.14]]; // 12
const twelve = (x, y, z, k, side) => NUMBER.map(([a, b, w, h]) => (side ? [0.06, h * k, w * k, x, y + b * k, z - side * a * k, DARK, T.PLAIN] : [w * k, h * k, 0.06, x + a * k, y + b * k, z, DARK, T.PLAIN]));

/** Lijn 12: een walvis met een houten dek, twee banken en een belletje. (0, 0, 0) is het dek, hij zwemt naar +z. */
function whale() {
  const g = new THREE.Group(), s = kit();
  s.box(4.6, 2.5, 6.8, 0, -1.6, 0, SKIN, T.PLAIN).box(4.2, 0.9, 6.4, 0, -3.1, 0.2, BELLY, T.GILL).box(4.2, 2.3, 2.6, 0, -1.7, 4.5, SKIN, T.PLAIN).box(3.8, 1.1, 2.7, 0, -2.9, 4.6, BELLY, T.GILL).box(3.4, 1.7, 1, 0, -1.9, 6.1, shade(SKIN, 1.05), T.PLAIN).box(3.5, 0.08, 1.1, 0, -2.4, 6.12, '#2a4a70', T.PLAIN);
  s.box(3.4, 1.9, 2.4, 0, -1.6, -4.4, SKIN, T.PLAIN).box(3, 0.7, 2.2, 0, -2.7, -4.2, BELLY, T.GILL);
  for (const k of [-1, 1]) {
    s.box(0.16, 0.6, 0.6, k * 2.12, -1.7, 5, '#ffffff', T.PLAIN).box(0.18, 0.4, 0.34, k * 2.14, -1.72, 5.1, DARK, T.PLAIN).box(0.2, 0.12, 0.12, k * 2.15, -1.6, 5.2, '#ffffff', T.PLAIN, { glow: 0.8 }).box(0.12, 0.14, 0.9, k * 2.12, -1.24, 5, shade(SKIN, 0.8), T.PLAIN);
    s.box(0.5, 0.4, 0.16, k * 1.2, -1.6, 6.66, '#fff4c0', T.PLAIN, { glow: 2.2 }); // koplampen
    s.box(0.1, 1.1, 5.2, k * 2.33, -1.3, -0.4, YELLOW, T.CLOTH).box(0.1, 0.16, 5.3, k * 2.34, -1.92, -0.4, '#ffffff', T.CLOTH); s.parts.push(...twelve(k * 2.42, -1.3, 1.2, 0.8, k), ...twelve(k * 2.42, -1.3, -2, 0.8, k));
  }
  s.box(1.8, 0.8, 0.12, 0, 0.5, 2.6, YELLOW, T.PLAIN, { glow: 0.5 }); s.parts.push(...twelve(0, 0.5, 2.68, 0.7, 0)); s.box(0.1, 1, 0.1, -0.8, 0.1, 2.5, '#8a94a8', T.METAL).box(0.1, 1, 0.1, 0.8, 0.1, 2.5, '#8a94a8', T.METAL);
  // Het dek, met banken, lussen om aan te hangen en een bel
  oct(s, 2.5, 0.2, -0.2, '#b88a50', T.PLANK); oct(s, 2.6, 0.12, -0.36, '#7a5230', T.PLANK);
  for (const k of [-1, 1]) { s.box(1.7, 0.1, 0.5, 0, 0.46, k * 1.9, '#c89a5e', T.PLANK).box(1.7, 0.5, 0.1, 0, 0.8, k * 2.12, '#c89a5e', T.PLANK); for (const a of [-1, 1]) s.box(0.1, 0.46, 0.4, a * 0.74, 0.22, k * 1.9, '#5a6478', T.METAL).box(0.1, 2.5, 0.1, a * 2.2, 1.2, k * 0.8, YELLOW, T.METAL); s.box(0.1, 0.1, 1.7, k * 2.2, 2.4, 0, YELLOW, T.METAL).box(0.05, 0.4, 0.05, k * 2.2, 2.16, 0, '#ffffff', T.CLOTH).box(0.05, 0.24, 0.24, k * 2.2, 1.9, 0, '#ffffff', T.PLAIN); }
  s.box(0.3, 0.3, 0.3, 2.2, 2.62, 0.8, GOLD, T.METAL);
  g.add(mesh(s.parts));
  const tail = new THREE.Group(), fluke = new THREE.Group(), fins = [-1, 1].map((k) => { const f = new THREE.Group(); f.add(mesh([[2.6, 0.26, 1.3, k * 1.3, 0, 0, shade(SKIN, 0.9), T.PLAIN, { r: [0, k * 0.3, 0] }], [1.2, 0.22, 0.9, k * 2.8, 0, -0.5, shade(SKIN, 0.9), T.PLAIN, { r: [0, k * 0.5, 0] }]])); f.position.set(k * 2.2, -2.4, 2.6); g.add(f); return f; });
  tail.position.set(0, -1.5, -5.4); fluke.position.set(0, 0, -2.6);
  tail.add(mesh([[2.2, 1.3, 2, 0, 0, -0.9, SKIN, T.PLAIN], [1.4, 0.8, 1.4, 0, 0.05, -2.1, SKIN, T.PLAIN]]), fluke);
  fluke.add(mesh([[1.2, 0.4, 1, 0, 0, -0.4, SKIN, T.PLAIN], ...[-1, 1].flatMap((k) => [[2, 0.26, 1.2, k * 1.1, 0, -1, SKIN, T.PLAIN, { r: [0, k * 0.5, 0] }], [1.1, 0.22, 0.8, k * 2.2, 0, -1.6, shade(SKIN, 0.9), T.PLAIN, { r: [0, k * 0.7, 0] }]])]));
  g.add(tail);
  g.userData.swim = (t, v) => { const w = sin(t * (1.6 + v * 0.16)) * (0.12 + min(0.3, v * 0.03)); tail.rotation.x = w; fluke.rotation.x = w * 1.5; fins.forEach((f, i) => { f.rotation.z = (i ? 1 : -1) * (sin(t * 1.3) * 0.2 - 0.12); }); };
  g.userData.swim(0, 0);
  return g;
}

/**
 * De dienstregeling: een lus door alle punten, met wachttijd bij elke halte. De plek hangt alleen van de tijd af, en van `shift`
 * voor wie bij een halte gaat staan wachten.
 */
export function route(list, speed = 10) {
  const n = list.length, P = (i) => list[((i % n) + n) % n], legs = [], stops = [];
  const at = (i, k) => [1, 3, 2].map((c) => { const [a, b, d, e] = [P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c]]; return 0.5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k * k * k); });
  let T0 = 0;
  for (let i = 0; i < n;) {
    const [name, , , , wait] = P(i), pts = [at(i, 0)], len = [0];
    let j = i;
    do { for (let q = 1; q <= 14; q++) { const p = at(j, q / 14), o = pts[pts.length - 1]; len.push(len[len.length - 1] + hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2])); pts.push(p); } j++; } while (!P(j)[0]);
    const L = len[len.length - 1], go = L / speed + 1.4;
    stops.push({ name, i: stops.length, at: T0, x: P(i)[1], z: P(i)[2], y: P(i)[3], wait });
    legs.push({ from: T0, wait, go, pts, len, L });
    T0 += wait + go;
    i = j;
  }
  /** Waar is hij op tijd t? Geeft ook de halte waar hij staat (of die eraan komt) en hoe hard hij gaat. */
  const where = (t) => {
    const u = ((t % T0) + T0) % T0, l = legs.findLast((q) => q.from <= u), k = max(0, (u - l.from - l.wait) / l.go), e = k * k * (3 - 2 * k), d = e * l.L, i = min(l.len.length - 2, max(0, l.len.findLastIndex((v) => v <= d))), f = (d - l.len[i]) / max(1e-6, l.len[i + 1] - l.len[i]), A = l.pts[i], B = l.pts[i + 1], s = legs.indexOf(l);
    return { p: [lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f)], dir: [B[0] - A[0], B[2] - A[2]], stop: k > 0 ? null : stops[s], next: stops[(s + 1) % stops.length], last: stops[s], v: k > 0 ? (6 * k * (1 - k) * l.L) / l.go : 0 };
  };
  return { stops, total: T0, where };
}

/** Zet alles neer wat niet bij één gebouw hoort: de bus, de haltes, de bellen en de scholen vissen. */
export function undersea(world) {
  const { land, terrain } = world, R = route(land.bus.map(([n, x, z, y, w]) => [n, x, z, y || terrain.height(x, z) + 3.8, w])), bus = (world.bus = { ...R, shift: 0, on: false }), m = whale();
  world.group.add(m);
  bus.call = (i, now) => { bus.shift = R.stops[i].at + 0.6 - now; };
  bus.now = (t) => R.where(t + bus.shift);
  const r = ride(world.space, { x: 0, z: 0, y: 0, rad: 2.5, thick: 2.7, at: (t) => { const [x, y, z] = bus.now(t).p; return [x, y + sin(t * 1.1) * 0.05, z]; }, mesh: m });
  let yaw = null;
  r.sync = (t) => { const w = bus.now(t), want = atan2(...w.dir); yaw = yaw === null || Math.abs(angleDiff(want, yaw)) > 2.4 ? want : yaw + angleDiff(want, yaw) * 0.06; m.rotation.y = yaw; m.userData.swim(t, w.v); };
  r.sync(0);
  world.rides.push(r);
  bus.ride = r;
  // Bij elke halte een bord op de bodem
  for (const s of R.stops.slice(1)) {
    const near = land.pois.reduce((a, b) => (hypot(a.x - s.x, a.z - s.z) < hypot(b.x - s.x, b.z - s.z) ? a : b)), a = atan2(near.x - s.x, near.z - s.z), x = s.x + sin(a) * 4.6, z = s.z + cos(a) * 4.6, y = terrain.height(x, z), b = kit();
    b.box(0.14, 3, 0.14, 0, 1.5, 0, '#8a94a8', T.METAL).box(1.1, 1.1, 0.1, 0, 3, 0.02, YELLOW, T.PLAIN, { glow: 0.5 }).box(0.5, 0.7, 0.08, 0, 1.6, 0.08, '#ffffff', T.PAPER, { glow: 0.2 }).box(1.8, 0.12, 0.5, 1.5, 0.46, 0, '#a87a4a', T.PLANK).box(0.12, 0.44, 0.4, 0.8, 0.2, 0, '#5a6478', T.METAL).box(0.12, 0.44, 0.4, 2.2, 0.2, 0, '#5a6478', T.METAL);
    const g = mesh([...b.parts, ...twelve(0, 3, 0.1, 0.8, 0)]);
    g.position.set(x, y, z);
    g.rotation.y = a + PI;
    world.group.add(g);
    world.space.add({ x, z, r: 0.14, top: y + 3, bottom: y - 1 });
    world.lights.push({ x, y: y + 3, z, color: '#ffe89a', power: 8, range: 9 });
    world.thing({ kind: 'eigen', use: 'halte', stop: s.i, x, y, z, r: 2.6, around: true, label: `Wachten op lijn 12 (${s.name})` });
  }
  world.bubbles = land.bubbles.map(([x, z, rad, leap]) => { const y = terrain.height(x, z), f = foam(rad, WATER - y); stand(world, f, x, y, z); return { x, z, r: rad, leap }; });
  for (const [kind, x, z, y, rad, n] of land.schools) school(world, { kind, x, z, y, R: rad, n });
}

export const DEEPWORK = {
  haltebord(world, x, y, z, rot, o) { return world.thing({ kind: 'eigen', use: 'halte', stop: o.stop, x, y, z, r: 2.4, around: true, label: 'Wachten op lijn 12 (Halte Dijk)' }); },
  bellen(world, x, y, z, rot, o) { return stand(world, foam(o.r, o.h), x, y, z); },

  /** Een zeepbel van glas. Binnen is het droog, en je loopt er gewoon doorheen. */
  stolp(world, x, y, z, rot, o) {
    const { R } = o, g = new THREE.Group(), p = [], skin = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec3 vN, vV, vP; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = q.xyz; vP = position; gl_Position = projectionMatrix * q; }',
      fragmentShader: `uniform float uTime; varying vec3 vN, vV, vP;
        void main() { float e = 1.0 - abs(dot(normalize(vN), normalize(vV))), f = pow(e, 2.6); vec3 c = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + vP.y * 0.7 + e * 5.0 + uTime * 0.5); gl_FragColor = vec4(mix(vec3(0.7, 0.96, 1.0), c, 0.35), (0.07 + f * 0.6) * (1.0 - smoothstep(46.0, 66.0, length(vV)))); }`,
    }));
    skin.renderOrder = 4;
    for (let q = 0; q < 8; q++) for (let i = 0; i < 9; i++) { const a = (q * PI) / 4, k = ((i + 0.5) / 9) * (PI / 2) * 0.96, r = cos(k) * (R - 0.06), l = ((PI / 2) * R) / 9 + 0.1; p.push([0.2, l, 0.26, sin(a) * r, sin(k) * (R - 0.06), cos(a) * r, i % 3 ? BRASS : GOLD, T.METAL, { r: [-k * cos(a), 0, k * sin(a)] }]); }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI; if (i % 6 > 1 || i % 6 === 5) p.push([2.6, 0.4, 0.5, sin(a) * R, 0.16, cos(a) * R, BRASS, T.METAL, { r: [0, a, 0] }]); }
    p.push([0.9, 0.9, 0.9, 0, R + 0.1, 0, GOLD, T.METAL], [0.4, 0.8, 0.4, 0, R + 0.8, 0, GOLD, T.METAL]);
    g.add(mesh(p), skin);
    g.userData.tick = (dt, t) => { skin.material.uniforms.uTime.value = t; };
    world.domes.push({ x, y, z, r: R });
    return stand(world, g, x, y, z, rot);
  },

  /** Drie klokken: één gevallen, twee in de toren. */
  klokken(world, x, y, z, rot, o) {
    const at = spin(x, z, rot);
    world.bells = o.list.map(([a, h, b, k, fallen], i) => {
      const [bx, bz] = at(a, b), s = kit(), g = new THREE.Group(), hang = new THREE.Group();
      oct(s, 0.34 * k, 0.3 * k, -0.3 * k, BRASS, T.METAL); oct(s, 0.6 * k, 0.4 * k, -0.7 * k, GOLD, T.METAL); oct(s, 0.7 * k, 0.6 * k, -1.3 * k, GOLD, T.METAL); oct(s, 0.92 * k, 0.3 * k, -1.6 * k, BRASS, T.METAL);
      s.box(0.24 * k, 0.7 * k, 0.24 * k, 0, -1.6 * k, 0, '#5a4a3a', T.METAL).box(0.4 * k, 0.34 * k, 0.4 * k, 0, -1.9 * k, 0, '#5a4a3a', T.METAL);
      hang.add(mesh(s.parts));
      g.add(hang);
      if (fallen) { hang.position.set(0, 0.86 * k, 0); hang.rotation.set(1.9, 0.5, 0); world.space.add({ x: bx, z: bz, r: 0.9 * k, top: y + 1.5 * k, bottom: y - 1 }); }
      const bell = { i, swing: 0, x: bx, z: bz };
      g.userData.tick = (dt, t) => { if (bell.swing <= 0) return; bell.swing = max(0, bell.swing - dt * 0.3); if (!fallen) hang.rotation.x = sin(t * 4.4) * 0.6 * bell.swing; else hang.rotation.z = sin(t * 30) * 0.05 * bell.swing; };
      stand(world, g, bx, y + h, bz, rot);
      world.thing({ kind: 'eigen', use: 'klok', bell, x: bx, y: y + max(0, h - 2.8), z: bz, r: 3, around: true, label: 'Luid de klok' });
      return bell;
    });
  },

  /** De badstop van de zee, met een ketting tot aan het wateroppervlak. Er drijft een eendje aan. */
  stop(world, x, y, z) {
    const p = [], g = new THREE.Group(), top = WATER - y;
    for (let i = 0; i * 0.62 < top; i++) for (const k of [-1, 1]) { const q = i % 2; p.push([q ? 0.16 : 0.5, q ? 0.5 : 0.16, 0.16, 0, i * 0.62 + (q ? 0 : k * 0.24), q ? k * 0.2 : 0, i % 3 ? GOLD : BRASS, T.METAL], [0.16, 0.6, 0.16, q ? 0 : k * 0.2, i * 0.62, q ? k * 0.2 : 0, GOLD, T.METAL]); }
    p.push([1.4, 0.8, 1.7, 0, top + 0.3, 0, '#ffd84a', T.PLAIN], [0.9, 0.8, 0.9, 0, top + 1, 0.5, '#ffd84a', T.PLAIN], [0.5, 0.18, 0.4, 0, top + 0.94, 1.1, '#ff8a2a', T.PLAIN], [0.12, 0.16, 0.1, 0.32, top + 1.1, 0.9, DARK, T.PLAIN], [0.12, 0.16, 0.1, -0.32, top + 1.1, 0.9, DARK, T.PLAIN]);
    g.add(mesh(p));
    let pull = 0;
    g.userData.pull = () => { pull = 1; };
    g.userData.tick = (dt, t) => { pull = max(0, pull - dt * 0.5); g.position.y = y + sin(min(1, pull * 1.4) * PI) * 1.6; g.rotation.y = sin(t * 0.4) * 0.2; };
    world.plug = g;
    world.thing({ kind: 'eigen', use: 'stop', x, y: y - 1, z, r: 5.8, around: true, label: 'Trek aan De Stop' });
    return stand(world, g, x, y, z);
  },

  /** De kraan. Hij steekt boven de zee uit en staat open, tot het vuur weer brandt. */
  kraan(world, x, y, z, rot) {
    const s = kit(), g = new THREE.Group(), at = spin(x, z, rot), top = 25, L = 11;
    oct(s, 2.7, top, 0, GOLD, T.METAL); for (const h of [0, 5, 10, 15, top - 4.6]) oct(s, 3.3, 1, h, '#d8a030', T.METAL); oct(s, 3.4, 4.4, top - 1.6, GOLD, T.METAL);
    for (let q = 0; q < 4; q++) s.box(3.8, 1.57, L, 0, top + 0.8, L / 2, GOLD, T.METAL, { r: [0, 0, (q * PI) / 4] }); oct(s, 2.2, 4, top - 2.6, GOLD, T.METAL, free, 0, L); oct(s, 2.6, 0.8, top - 3.2, '#d8a030', T.METAL, free, 0, L);
    // De knop: een kruis met rode dopjes, voor warm
    oct(s, 1.2, 2.2, top + 2.8, '#d8a030', T.METAL); for (let q = 0; q < 4; q++) { const a = (q * PI) / 2 + 0.4; s.box(1, 1, 4.4, sin(a) * 2.3, top + 5.2, cos(a) * 2.3, GOLD, T.METAL, { r: [0, a, 0] }).box(1.5, 1.5, 1.4, sin(a) * 4.6, top + 5.2, cos(a) * 4.6, '#e8404a', T.PLAIN, { r: [0, a, 0] }); } oct(s, 1.2, 0.7, top + 5.8, '#e8404a', T.PLAIN);
    g.add(mesh(s.parts));
    const drop = top - 3.2, sea = WATER - y, fall = new THREE.Mesh(mesh([[2.8, drop - sea + 0.3, 2.8, 0, (drop + sea) / 2, L, '#a8e4f4', T.FALL, { glow: 0.3 }], [2.8, drop - sea + 0.3, 2.8, 0, (drop + sea) / 2, L, '#c8f0fa', T.FALL, { glow: 0.3, r: [0, 0.78, 0] }]], false).geometry, ghostly(0.84)), plume = foam(2.4, 4.4, 60), drip = new THREE.Mesh(box, glowing('#c8f4ff', 1.1, 0.9));
    plume.position.set(0, sea - 4.4, L);
    drip.scale.set(0.5, 0.8, 0.5);
    g.add(fall, plume, drip);
    for (const [a, b, r] of [[0, 0, 2.7]]) { const [px, pz] = at(a, b); world.space.add({ x: px, z: pz, r, top: y + top, bottom: y - 1 }); }
    const [sx, sz] = at(0, L);
    let next = 0;
    g.userData.tick = (dt, t) => {
      const shut = !!world.burning, k = (t * 0.36) % 1;
      fall.visible = plume.visible = !shut;
      drip.visible = shut && k < 0.6;
      drip.position.set(0, drop - k * k * 2.8 * (drop - sea), L);
      if (!shut) plume.userData.tick(dt, t);
      if ((next -= dt) < 0) { next = shut ? 2.78 : 0.4; world.sea?.userData.ring?.(sx, sz, shut ? 0.3 : 0.9); }
    };
    return stand(world, g, x, y, z, rot);
  },

  /** Een periscoop die je nakijkt. */
  periscoop(world, x, y, z) {
    const g = new THREE.Group(), head = new THREE.Group();
    head.add(mesh([[0.36, 0.5, 0.36, 0, 2.3, 0, '#8a94a8', T.METAL], [0.5, 0.4, 0.7, 0, 2.5, 0.2, '#5a6478', T.METAL], [0.36, 0.28, 0.06, 0, 2.5, 0.56, '#8af0ff', T.PLAIN, { glow: 1.6 }], [0.56, 0.1, 0.8, 0, 2.74, 0.2, '#ffcc2e', T.METAL]]));
    g.add(mesh([[0.28, 2.3, 0.28, 0, 1.1, 0, '#8a94a8', T.METAL]]), head);
    g.userData.tick = (dt, t) => { const e = world.eye, want = e && hypot(e.x - x, e.z - z) < 22 ? atan2(e.x - x, e.z - z) : sin(t * 0.3) * 2; head.rotation.y += angleDiff(want, head.rotation.y) * min(1, dt * 1.6); };
    return stand(world, g, x, y, z);
  },
};
