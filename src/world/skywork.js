// Alles wat beweegt in het Wolkenrijk: het weerhuis met zijn vier poppen, ballonnen, een waterval die omhoog valt, de maan
// aan een touwtje, een slapende reus en wolkenschapen. Elk ding is een functie (world, x, y, z, rot, o) die zichzelf neerzet.
import * as THREE from 'three';
import { balloon, basket } from '../gfx/balloon.js';
import { ghostly, glowing, shared } from '../gfx/material.js';
import { mesh, shade } from '../gfx/build.js';
import { statue } from '../gfx/models.js';
import { T } from '../gfx/textures.js';
import { ride, shuttle } from '../game/rides.js';
import { lever } from './objects.js';
import { phantom, rim } from './bridges.js';
import { BLUE, CREAM, DARK, PEN, RED, SHADE, SHEEP, STRIPES, WEATHERS, WHITE, YELLOW, puff } from '../gfx/skykit.js';
import { WATER } from './terrain.js';
import { angleDiff, clamp, dist, lerp, mulberry, rand } from '../core/util.js';

const { abs, atan2, cos, floor, hypot, max, min, sin, PI } = Math, free = { c: 0 };
const group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };
function stand(world, g, x, y, z, rot = 0) { g.position.set(x, y, z); g.rotation.y = rot; world.group.add(g); world.moving.push(g); return g; }
const spin = (x, z, rot) => (a, b) => [x + a * cos(rot) + b * sin(rot), z - a * sin(rot) + b * cos(rot)];
const LABEL = { helder: 'zon', regen: 'regen', vorst: 'sneeuw', onweer: 'onweer' };
const SIGN = {
  helder: [[0.5, 0.5, 0.1, 0, 0, 0, YELLOW, T.PLAIN, { glow: 0.8 }], [0.5, 0.5, 0.08, 0, 0, 0, '#ffe88a', T.PLAIN, { r: [0, 0, PI / 4], glow: 0.8 }]],
  regen: [[0.4, 0.44, 0.1, 0, -0.06, 0, BLUE, T.PLAIN, { glow: 0.5 }], [0.28, 0.28, 0.09, 0, 0.2, 0, BLUE, T.PLAIN, { r: [0, 0, PI / 4], glow: 0.5 }]],
  vorst: [0, 1, 2].map((i) => [0.09, 0.7, 0.09, 0, 0, 0, '#dff4ff', T.PLAIN, { r: [0, 0, (i * PI) / 3], glow: 0.7 }]),
  onweer: [[0.16, 0.42, 0.1, 0.08, 0.16, 0, '#ffe24a', T.PLAIN, { r: [0, 0, -0.45], glow: 1 }], [0.16, 0.42, 0.1, -0.08, -0.16, 0, '#ffe24a', T.PLAIN, { r: [0, 0, -0.45], glow: 1 }], [0.3, 0.1, 0.1, 0, 0, 0, '#ffe24a', T.PLAIN, { glow: 1 }]],
};
/** De vier poppen. Ze staan op een schijf, en wie buiten staat, bepaalt het weer. */
function dolls() {
  const lady = statue({ kind: 'humanoid', skin: '#f0c8a0', cloth: '#ffcf4a', robe: true, hair: '#d88a3a', hat: 'straw', cheeks: '#f08a80' }, undefined, 2.7), man = statue({ kind: 'humanoid', skin: '#e8bc98', cloth: '#3a6ab0', legs: '#2a3a5a', hat: 'bolhoed', hatColor: '#2a3040', beard: '#5a4030' }, undefined, 2.7);
  man.add(mesh([[0.08, 2.1, 0.08, 0.9, 2.1, 0.5, DARK, T.BARK], ...[0, 1, 2, 3].map((i) => [2.5 - i * 0.6, 0.2, 2.5 - i * 0.6, 0.9, 3 + i * 0.18, 0.5, i % 2 ? '#c83a3a' : RED, T.CLOTH])]));
  const snow = mesh([[1.6, 1.3, 1.6, 0, 0.65, 0, WHITE, T.SNOW], [1.2, 1, 1.2, 0, 1.7, 0, WHITE, T.SNOW], [0.8, 0.8, 0.8, 0, 2.55, 0, WHITE, T.SNOW], [0.12, 0.12, 0.5, 0, 2.55, 0.6, '#f0883a', T.PLAIN], [0.1, 0.1, 0.06, -0.18, 2.72, 0.42, '#1c1826'], [0.1, 0.1, 0.06, 0.18, 2.72, 0.42, '#1c1826'], [0.9, 0.12, 0.9, 0, 2.98, 0, '#2a2438', T.CLOTH], [0.6, 0.5, 0.6, 0, 3.25, 0, '#2a2438', T.CLOTH], [1.1, 0.2, 1.1, 0, 2.16, 0, RED, T.CLOTH]]);
  const storm = mesh([...puff(0, 2.1, 0, 0.9, '#6a6488'), [0.3, 0.9, 0.2, 0.15, 1.2, 0.1, '#ffe24a', T.PLAIN, { r: [0, 0, -0.4], glow: 2 }], [0.3, 0.9, 0.2, -0.1, 0.6, 0.1, '#ffe24a', T.PLAIN, { r: [0, 0, -0.4], glow: 2 }], [0.16, 0.2, 0.06, -0.3, 2.3, 0.72, WHITE, T.PLAIN, { glow: 1 }], [0.16, 0.2, 0.06, 0.3, 2.3, 0.72, WHITE, T.PLAIN, { glow: 1 }], [0.5, 0.08, 0.06, -0.3, 2.5, 0.74, '#2a2438', T.PLAIN, { r: [0, 0, -0.4] }], [0.5, 0.08, 0.06, 0.3, 2.5, 0.74, '#2a2438', T.PLAIN, { r: [0, 0, 0.4] }]]);
  return [lady, man, snow, storm];
}

export const SKYWORK = {
  /** De draaischijf en de hendels van het Weerhuis. Hier hangt ook de regenboog aan vast, en het wrak onder in de wolken. */
  weerhuis(world, x, y, z, rot) {
    const at = spin(x, z, rot), disc = new THREE.Group(), g = group(disc), R = 2.7;
    disc.add(mesh([0, 1, 2, 3].map((q) => [6.6, 0.24, 2.74, 0, 0.12, 0, q % 2 ? '#c89a5e' : '#b88a50', T.PLANK, { r: [0, (q * PI) / 4, 0] }])));
    dolls().forEach((d, i) => { const a = (i * PI) / 2; d.position.set(sin(a) * R, 0.24, cos(a) * R); d.rotation.y = a; disc.add(d); });
    const W = (world.weer = { kind: 'helder', levers: [], x, z, y });
    WEATHERS.forEach((kind, i) => {
      const [lx, lz] = at((i - 1.5) * 3.1, 7.4), h = lever(), s = mesh([[0.14, 1.9, 0.14, 0, 0.95, 0, DARK, T.BARK], [1, 1, 0.1, 0, 2.1, -0.02, CREAM, T.PLANK], ...SIGN[kind].map(([w, a, d, px, py, pz, c, t, o]) => [w, a, d, px, py + 2.1, pz + 0.1, c, t, o])]);
      s.position.set(0, 0, -0.7);
      h.add(s);
      stand(world, h, lx, y, lz, rot);
      world.space.add({ x: lx, z: lz, r: 0.42, top: y + 1.4, bottom: y - 0.3 });
      W.levers.push(h);
      world.thing({ kind: 'eigen', use: 'weer', weer: kind, x: lx, y, z: lz, r: 2.3, label: `Trek aan de hendel: ${LABEL[kind]}` });
    });
    let turn = 0;
    g.userData.tick = (dt) => { const want = -WEATHERS.indexOf(W.kind) * (PI / 2); turn += angleDiff(want, turn) * min(1, dt * 1.6); disc.rotation.y = turn; W.levers.forEach((h, i) => h.userData.pull(WEATHERS[i] === W.kind)); };
    // De regenboog, van dit eiland naar De Pot Goud
    const { islets: I } = world.land, t = world.terrain, a = rim(t, I.weerhuis, I.goud, 2), b = rim(t, I.goud, I.weerhuis, 2), bow = phantom(world, a, b, 'regenboog');
    world.rainbow = Object.assign(bow, { a, b, until: -1 });
    bow.mesh.renderOrder = 2;
    SKYWORK.wrak(world, 3, WATER, 90, 0.5);
    return stand(world, g, x, y, z, rot);
  },

  /** Een luchtschip dat lang geleden in de wolken is blijven steken. Je komt er alleen bij als het vriest. */
  wrak(world, x, y, z, rot) {
    const p = [], at = spin(x, z, rot), tilt = [0.1, 0, 0.16];
    p.push([9, 1.1, 2.8, 0, 0.1, 0, '#7a5a44', T.PLANK, { r: tilt }], [8.6, 0.2, 2.6, 0.02, 0.72, 0, '#b08a5c', T.PLANK, { r: tilt }], [2.4, 1.6, 2.7, -3.2, 1.1, 0, '#6a4a38', T.PLANK, { r: tilt }], [1.4, 0.9, 1.6, 5, 1.2, 0, '#7a5a44', T.PLANK, { r: tilt }], [0.3, 7, 0.3, 0.6, 3.8, 0.4, DARK, T.BARK, { r: tilt }], [0.1, 2.6, 3, 0.9, 4.4, 0.6, '#c8b8a8', T.CLOTH, { r: [0.1, 0.2, 0.16] }]);
    // De ballon is leeggelopen en hangt eroverheen
    for (let i = 0; i < 8; i++) p.push([2.6, 0.5, 1.4, -5 - sin(i) * 0.8, 0.5 + abs(i - 3.5) * -0.12, -3.6 + i * 1.02, i % 2 ? '#c86a5a' : '#e4d4bc', T.CLOTH, { r: [0, i * 0.12, 0.1 + i * 0.03] }]);
    for (const [a, b, k] of [[4, 3.4, 1.4], [-2.4, 3.6, 1], [7, -2, 1.2], [1, -4, 1.1]]) p.push(...puff(a, 0.1, b, k, '#eef5ff'));
    const m = mesh(p);
    m.position.set(x, y, z);
    m.rotation.y = rot;
    world.group.add(m);
    for (const [a, b, hw, hd, top] of [[0, 0, 4.4, 1.3, 0.8], [-3.2, 0, 1.2, 1.3, 1.9]]) { const [px, pz] = at(a, b); world.space.add({ x: px, z: pz, hw, hd, rot, top: y + top, bottom: y - 3 }); }
    const [cx, cz] = at(2.6, 0), c = world.addChest(cx, cz, rot + PI, y + 0.95);
    c.frost = true; // bij gewoon weer kom je hier niet
    world.wreck = { x, z, chest: c };
    return m;
  },

  /** Ballonnen aan een touw. o.list = [x, z, R, hoogte, kleur]. De eerste is een lift: hij brengt je naar een wolk met een kist. */
  ballonnen(world, x, y, z, rot, { list }) {
    const at = spin(x, z, rot);
    list.forEach(([a, b, R, up, k], i) => {
      const [px, pz] = at(a, b), p = [...balloon(0, 3.6 + R * 1.3, 0, R, STRIPES[k]), ...basket(0, i ? 0 : -0.2, 0, 2.2, 2.6)];
      if (i) {
        const m = mesh(p), rope = mesh([[0.07, up, 0.07, 0, up / 2, 0, '#c8b088', T.THATCH]]), py = world.terrain.height(px, pz), g = group(m, rope);
        m.position.y = up;
        g.userData.tick = (dt, t) => { m.position.set(sin(t * 0.5 + i) * 0.5, up + sin(t * 0.8 + i * 2) * 0.3, cos(t * 0.4 + i) * 0.4); m.rotation.y = t * 0.06 + i; rope.rotation.set(cos(t * 0.4 + i) * 0.4 / up, 0, -sin(t * 0.5 + i) * 0.5 / up); };
        return stand(world, g, px, py, pz, rot);
      }
      // De lift: je stapt aan de voorkant in, dus daar zit geen rand
      const m = mesh(p.filter(([, h, d, , , bz]) => !(h < 1 && d < 0.3 && bz > 0.9)), true), base = world.terrain.height(px, pz) + 0.1, [cx, cz] = at(a, b + 3.9);
      world.group.add(m);
      m.rotation.y = rot;
      world.rides.push(ride(world.space, { x: px, z: pz, y: base, hw: 1.1, hd: 1.1, at: shuttle(px, pz, base, y + up, { speed: 3.2, wait: 5 }), mesh: m }));
      const c = mesh([0, 1, 2, 3, 4, 5].flatMap((q) => puff(cos(q * 1.05) * 1.5, -0.62, sin(q * 1.05) * 1.5, 0.85, q % 2 ? SHADE : WHITE)).concat([[3.4, 0.4, 3.4, 0, -0.2, 0, WHITE, T.CLOTH], [2.6, 0.4, 4.6, 0, -0.21, 0, WHITE, T.CLOTH]]));
      c.position.set(cx, y + up, cz);
      world.group.add(c);
      world.space.add({ x: cx, z: cz, r: 2.5, top: y + up, bottom: y + up - 0.9 });
      world.addChest(cx, cz + 0.8, rot + PI, y + up);
      world.basket = { x: px, z: pz, cx, cz, top: y + up };
    });
  },

  /** De Omgekeerde Waterval. Het water loopt uit de vijver omhoog, naar een klein eilandje dat er schuin boven hangt. */
  waterval(world, x, y, z) {
    const [tx, tz] = world.land.top, ty = world.terrain.height(tx, tz), n = 16, p = [], a = atan2(tx - x, tz - z), R = hypot(tx - x, tz - z) - 6.5, foam = [];
    const pt = (k) => { const s = k * k; return [sin(a) * R * s, 0.3 + (ty - y + 0.4) * k, cos(a) * R * s]; };
    for (let i = 0; i < n; i++) {
      const A = pt(i / n), B = pt((i + 1) / n), dx = hypot(B[0] - A[0], B[2] - A[2]), dy = B[1] - A[1], l = hypot(dx, dy) + 0.1, tilt = atan2(dx, dy), w = 2.6 - i * 0.05;
      p.push([w, l, 0.6, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2, i % 2 ? '#8fd4ff' : '#a4defF', T.FALL, { r: [tilt, a, PI], glow: 0.18 }]);
    }
    const m = new THREE.Mesh(mesh(p, false).geometry, ghostly(0.82)), g = group(m);
    m.renderOrder = 2;
    // Druppels die omhoog vallen
    const drop = new THREE.BoxGeometry(0.16, 0.4, 0.16);
    for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(drop, glowing('#dff4ff', 1.2)); d.userData.o = [i / 26, rand(-1.3, 1.3), rand(-0.6, 0.6)]; g.add(d); foam.push(d); }
    g.userData.tick = (dt, t) => { for (const d of foam) { const [o, u, v] = d.userData.o, k = (o + t * 0.21) % 1, q = pt(k); d.position.set(q[0] + cos(a) * u + sin(a) * v, q[1], q[2] - sin(a) * u + cos(a) * v); } };
    world.fall = { x, y, z, r: 1.9, to: { x: tx - sin(a) * 1.5, y: ty, z: tz - cos(a) * 1.5 } };
    world.lights.push({ x, y: y + 2, z, color: '#8fd4ff', power: 8, range: 12 });
    return stand(world, g, x, y, z);
  },

  /** Een postkoker: een buis die je met een klap wegschiet. o.to = [x, z] van de plek waar je landt. */
  koker(world, x, y, z, rot, { to, naam, k = 0 }) {
    const [a, b] = STRIPES[k], tube = [], [tx, tz] = to, yaw = atan2(tx - x, tz - z);
    for (let i = 0; i < 6; i++) for (let q = 0; q < 8; q++) { const s = (q * PI) / 4; tube.push([0.76, 0.56, 0.16, sin(s) * 0.86, i * 0.54, cos(s) * 0.86, i % 2 ? b : a, T.METAL, { r: [0, s, 0] }]); }
    for (let q = 0; q < 8; q++) { const s = (q * PI) / 4; tube.push([0.9, 0.24, 0.26, sin(s) * 0.94, 3.1, cos(s) * 0.94, YELLOW, T.METAL, { r: [0, s, 0] }]); }
    const t = mesh(tube), g = group(t, mesh([[2.6, 0.5, 2.6, 0, 0.25, 0, '#8a94a8', T.METAL], [0.5, 1.4, 0.4, 1.3, 1, 0, '#6a7488', T.METAL], [0.5, 1.4, 0.4, -1.3, 1, 0, '#6a7488', T.METAL], [1.9, 0.6, 0.1, 0, 1, 1.34, CREAM, T.PLANK]]));
    t.rotation.x = 0.5;
    t.position.set(0, 0.5, -0.4);
    world.space.add({ x, z, r: 1.35, top: y + 3, bottom: y - 0.5 });
    world.thing({ kind: 'eigen', use: 'worp', to, x, y, z, r: 3, label: `Kruip in de postkoker: ${naam}` });
    return stand(world, g, x, y, z, yaw);
  },

  /** De Maan aan een Touwtje. 's Nachts straalt hij, overdag is het een bleke sikkel. Trek eraan en hij wisselt met de zon. */
  maan(world, x, y, z, rot) {
    const p = [], H = 13, moon = new THREE.Group(), g = group(moon);
    for (let i = 0; i <= 22; i++) { const a = -0.5 + (i / 22) * (PI + 1), w = 0.35 + sin((i / 22) * PI) * 1.9; p.push([w, 0.86, 1.5 * sin((i / 22) * PI) + 0.3, -sin(a) * (4.4 - w / 2), -cos(a) * (4.4 - w / 2), 0, i % 2 ? '#ffe89a' : '#fff2b8', T.PLAIN, { r: [0, 0, -a], glow: 0.25 }]); }
    p.push([0.16, 0.6, 0.2, -2.4, 0.9, 0.9, '#a88a3a'], [0.7, 0.14, 0.2, -2.1, -1.1, 0.95, '#a88a3a', T.PLAIN, { r: [0, 0, 0.3] }]);
    const body = mesh(p, false), rope = mesh([[0.09, H - 4, 0.09, 0, (H - 4) / 2, 0, '#d8bc84', T.THATCH]]), light = { x, y: y + H, z, color: '#ffe89a', power: 0, range: 34 };
    moon.add(body, rope);
    body.position.set(1.6, H, 0);
    world.lights.push(light);
    world.moon = { light, body };
    world.thing({ kind: 'eigen', use: 'maan', x, y, z, r: 2.6, label: 'Trek aan het touwtje' });
    g.userData.tick = (dt, t) => { moon.rotation.z = sin(t * 0.5) * 0.06; moon.rotation.x = cos(t * 0.37) * 0.04; const k = shared.uSunDir.value.y < 0.05 ? 1 : 0; light.power += (k * 60 - light.power) * min(1, dt * 0.8); body.scale.setScalar(1 + sin(t) * 0.01); };
    return stand(world, g, x, y, z, rot);
  },

  /** Vliegers in de wind, elk aan zijn eigen touw. */
  vliegers(world, x, y, z, rot, { list }) {
    const g = new THREE.Group(), all = [];
    list.forEach(([a, b, up, k], i) => {
      const [c, d] = STRIPES[k], kite = mesh([[1.7, 1.7, 0.08, 0, 0, 0, c, T.CLOTH, { r: [0, 0, PI / 4] }], [0.86, 0.86, 0.1, 0, 0, 0, d, T.CLOTH, { r: [0, 0, PI / 4] }], [0.08, 2.4, 0.12, 0, 0, 0, DARK, T.BARK], [2.4, 0.08, 0.12, 0, 0, 0, DARK, T.BARK]], false), tail = [];
      for (let j = 0; j < 6; j++) { const m = mesh([[0.44, 0.2, 0.05, 0, 0, 0, j % 2 ? c : d, T.CLOTH]], false); tail.push(m); g.add(m); }
      const rope = mesh([[0.04, 1, 0.04, 0, 0.5, 0, '#e8dcc0', T.PLAIN]], false);
      g.add(kite, rope);
      all.push({ kite, tail, rope, a, b, up, i });
    });
    g.userData.tick = (dt, t) => {
      for (const { kite, tail, rope, a, b, up, i } of all) {
        const px = a + 5 + sin(t * 0.5 + i * 2) * 2.2, py = up + sin(t * 0.9 + i) * 1.1, pz = b + cos(t * 0.43 + i * 1.7) * 2;
        kite.position.set(px, py, pz);
        kite.rotation.set(-0.4, 0.7 + sin(t * 0.6 + i) * 0.4, sin(t * 1.3 + i) * 0.25);
        tail.forEach((m, j) => { const q = t * 2.4 - j * 0.7 + i; m.position.set(px + 0.6 * j * 0.6 + sin(q) * 0.24, py - 1.4 - j * 0.62, pz + cos(q) * 0.24); m.rotation.set(0, q, sin(q) * 0.5); });
        const dx = px - a, dy = py - 1.4, dz = pz - b, l = hypot(dx, dy, dz);
        rope.position.set(a, 1.4, b);
        rope.scale.y = l;
        rope.rotation.set(atan2(dz, dy), 0, -Math.asin(dx / l));
      }
    };
    return stand(world, g, x, y, z, rot);
  },

  /** Het grote aambeeld van de Dondersmidse. De hamer valt vanzelf, en wie erop slaat, krijgt de bliksem mee. */
  smidse(world, x, y, z, rot) {
    const ham = mesh([[2.6, 2, 2, 0, 1, 0, '#5a6480', T.METAL], [2.8, 0.4, 2.2, 0, 0.3, 0, '#8a96b8', T.METAL], [0.5, 6, 0.5, 0, 5, 0, '#6b4a2e', T.BARK], [0.7, 0.4, 0.7, 0, 2.2, 0, YELLOW, T.METAL]]), cloud = mesh([...puff(0, 0, 0, 2.6, '#8a86ac'), ...puff(1.6, 0.6, 0.6, 1.8, '#9c98bc')], false), g = group(ham, cloud), H = 6.4, all = 7;
    cloud.position.set(0, 14, -0.4);
    world.forge = { x, y, z, at: -1 };
    g.userData.tick = (dt, t) => {
      const q = t % all, k = q < 5.6 ? 1 : q < 5.8 ? 1 - ((q - 5.6) / 0.2) ** 2 : q < 6.2 ? 0 : (q - 6.2) / 0.8;
      ham.position.set(0, 2.05 + k * H, 0);
      cloud.position.y = 14.4 + sin(t * 0.7) * 0.3;
      const n = floor(t / all);
      if (q > 5.8 && world.forge.n !== n) { world.forge.n = n; world.forge.hit = true; }
    };
    world.thing({ kind: 'eigen', use: 'aambeeld', x, y, z: z + 1.8, r: 3.2, label: 'Leg je wapen op het aambeeld' });
    return stand(world, g, x, y, z, rot);
  },

  /** De buik van de Slapende Reus gaat op en neer, en aan zijn neus groeit een bel. */
  slaper(world, x, y, z, rot, { parts }) {
    const belly = mesh(parts), bub = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), ghostly(0.45)), zs = [], g = group(belly, bub);
    bub.material = new THREE.MeshLambertMaterial({ color: '#cfeaff', transparent: true, opacity: 0.45, emissive: '#5a8ab0', emissiveIntensity: 0.3 });
    for (let i = 0; i < 3; i++) { const m = mesh([[1.1, 0.24, 0.2, 0, 0.6, 0, WHITE, T.PLAIN, { glow: 0.6 }], [1.1, 0.24, 0.2, 0, -0.6, 0, WHITE, T.PLAIN, { glow: 0.6 }], [0.26, 1.4, 0.18, 0, 0, 0, WHITE, T.PLAIN, { r: [0, 0, -0.72], glow: 0.6 }]], false); zs.push(m); g.add(m); }
    world.snore = { x, y, z, rot, k: 0 };
    g.userData.tick = (dt, t) => {
      const k = (world.snore.k = sin(t * 0.9)); // boven nul ademt hij uit
      belly.scale.y = 1 - k * 0.09;
      const b = max(0.02, k);
      bub.scale.setScalar(b * 1.5);
      bub.position.set(0.9, 8.6 + b * 1.4, -9.2);
      zs.forEach((m, i) => { const q = (t * 0.22 + i / 3) % 1; m.position.set(2 + q * 5 + sin(q * 9) * 0.5, 9 + q * 8, -9); m.scale.setScalar(0.3 + q * 1.2); m.rotation.y = sin(t + i) * 0.4; m.visible = q < 0.94; });
    };
    return stand(world, g, x, y, z, rot);
  },

  /** Drie wolkenschapen. Ze lopen van je weg; drijf je ze door het hek, dan blijven ze binnen. */
  kudde(world, x, y, z, rot) {
    const at = spin(x, z, rot), r = mulberry(31), [cx, cz] = at(0, PEN.z), [ox, oz] = at(0, PEN.z + PEN.w + 1), list = [], g = new THREE.Group();
    for (const [a, b] of [[-9, 9], [10, 8], [3, 13]]) { const [px, pz] = at(a, b), m = mesh(SHEEP); g.add(m); list.push({ x: px, z: pz, r: 0.5, h: 1.3, y, yaw: r() * 6, m, walk: 0, home: [px, pz], in: false, t: r() * 9 }); }
    const inside = (o) => { const dx = o.x - cx, dz = o.z - cz, u = dx * cos(rot) - dz * sin(rot), v = dx * sin(rot) + dz * cos(rot); return abs(u) < PEN.w && abs(v) < PEN.w; };
    world.flock = { list, x: cx, z: cz, gate: [ox, oz], get n() { return list.filter((o) => o.in).length; }, tick: (dt, t) => g.userData.tick(dt, t) };
    g.userData.tick = (dt, t) => {
      const e = world.eye;
      if (!e || abs(e.x - x) + abs(e.z - z) > 90) return;
      for (const o of list) {
        const D = dist(o, e), was = o.in;
        let want = null, s = 0;
        if (o.in) { if (D < 3 && inside(e)) { want = atan2(o.x - e.x, o.z - e.z); s = 2; } else if (sin(t * 0.4 + o.t) > 0.7) { want = atan2(cx - o.x, cz - o.z) + sin(o.t) * 1.4; s = 0.6; } } else if (D < 6.5) {
          // Weg van jou. Vlak voor het hek trekt het hooi: dan stappen ze vanzelf naar binnen
          want = atan2(o.x - e.x, o.z - e.z); s = 4.4;
          const G = hypot(o.x - ox, o.z - oz);
          if (G < 4.6 && hypot(e.x - cx, e.z - cz) > hypot(o.x - cx, o.z - cz)) want = G > 1.1 && hypot(o.x - cx, o.z - cz) > PEN.w + 0.8 ? atan2(ox - o.x, oz - o.z) : atan2(cx - o.x, cz - o.z);
        } else if (sin(t * 0.3 + o.t * 3) > 0.6) { want = atan2(o.home[0] - o.x, o.home[1] - o.z) + sin(t * 0.2 + o.t) * 1.6; s = 0.9; }
        if (want !== null) {
          // Niet van het eiland af: dan maar opzij
          for (const q of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, PI]) { const a = want + q; if (abs(world.terrain.height(o.x + sin(a) * 1.6, o.z + cos(a) * 1.6) - o.y) < 1.1) { want = a; break; } }
          o.yaw += clamp(angleDiff(want, o.yaw), -7 * dt, 7 * dt);
          const px = o.x, pz = o.z;
          world.space.move(o, sin(o.yaw) * s * dt, cos(o.yaw) * s * dt, 0.6);
          if (o.in && !inside(o)) { o.x = px; o.z = pz; }
          o.walk += hypot(o.x - px, o.z - pz) * 3;
        }
        o.y = lerp(o.y, world.floor(o.x, o.z, o.y + 0.7), min(1, dt * 10));
        if (!was && inside(o)) { o.in = true; world.flock.fresh = true; }
        o.m.position.set(o.x - x, o.y - y + abs(sin(o.walk)) * 0.14 + sin(t * 1.4 + o.t) * 0.05 + 0.06, o.z - z);
        o.m.rotation.set(sin(o.walk) * 0.06, o.yaw, 0);
      }
    };
    return stand(world, g, x, y, z);
  },
};
