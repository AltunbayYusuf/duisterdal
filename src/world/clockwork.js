// Alles wat draait, stampt en tikt in Koperstad. Elk ding is een functie (world, x, y, z, rot, o) die zichzelf neerzet.
// Wat je kan meenemen, zoals een lift, staat ook in `rides`. Zolang het grote vuur uit is, staat de tijd hier stil.
import * as THREE from 'three';
import { glowing, solid } from '../gfx/material.js';
import { shade, sharedGeo } from '../gfx/build.js';
import { T } from '../gfx/textures.js';
import { BRASS, COPPER, IRON, IVORY, VERDI, gear } from '../gfx/gears.js';
import { ride, shuttle, wheel } from '../game/rides.js';

const { abs, ceil, cos, max, min, sin, PI } = Math;
export const part = (parts, shadow = true) => { const m = new THREE.Mesh(sharedGeo(parts), solid); m.castShadow = shadow; m.receiveShadow = true; return m; };
const group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };
function stand(world, g, x, y, z, rot = 0) {
  g.position.set(x, y, z);
  g.rotation.y = rot;
  world.group.add(g);
  world.moving.push(g);
  return g;
}

/** Een wekker met twee bellen. Hij trilt al een beetje, want hij wil zo graag afgaan. */
const CLOCK = [
  [0.86, 0.5, 0.34, 0, 0.56, 0, '#c8483a', T.METAL], [0.5, 0.86, 0.34, 0, 0.56, 0, '#c8483a', T.METAL], [0.72, 0.72, 0.36, 0, 0.56, 0, '#d8584a', T.METAL], [0.68, 0.68, 0.42, 0, 0.56, 0, IVORY, T.DIAL, { fit: true, glow: 0.25 }],
  [0.05, 0.26, 0.45, -0.04, 0.66, 0, '#2a2020'], [0.17, 0.05, 0.45, 0.07, 0.56, 0, '#2a2020'], ...[-1, 1].flatMap((k) => [[0.3, 0.22, 0.3, k * 0.25, 1.05, 0, BRASS, T.METAL, { r: [0, 0, k * -0.35] }], [0.09, 0.2, 0.09, k * 0.28, 0.1, 0, IRON, T.METAL, { r: [0, 0, k * 0.4] }]]),
  [0.06, 0.24, 0.06, 0, 1.06, 0, IRON, T.METAL], [0.14, 0.1, 0.1, 0, 1.2, 0, BRASS, T.METAL], [0.44, 0.05, 0.07, 0, 1.3, 0, IRON, T.METAL],
];
export function alarmClock() {
  const m = part(CLOCK), g = group(m);
  g.userData.size = 1;
  g.userData.tick = (dt, t) => { const s = g.userData.size, q = (t * 0.5 + g.position.x) % 3; m.scale.setScalar(s); m.rotation.z = q < 0.35 ? sin(t * 60) * 0.07 : 0; };
  return g;
}

const PLATE = (hw, hd) => [
  [hw * 2, 0.2, hd * 2, 0, -0.1, 0, shade(BRASS, 0.86), T.RIVET], [hw * 2 + 0.12, 0.1, 0.14, 0, -0.06, hd, COPPER, T.METAL], [hw * 2 + 0.12, 0.1, 0.14, 0, -0.06, -hd, COPPER, T.METAL], [0.14, 0.1, hd * 2, hw, -0.06, 0, COPPER, T.METAL], [0.14, 0.1, hd * 2, -hw, -0.06, 0, COPPER, T.METAL],
  [0.5, 0.34, 0.5, 0, -0.34, 0, IRON, T.METAL], ...gear(min(hw, hd) * 0.62, 0.1, VERDI, { axis: 'y', y: 0.005, n: 12 }).map((p) => { p[8] = { ...p[8], glow: 0.12 }; return p; }),
];

export const CLOCKWORK = {
  /** Een lift die vanzelf op en neer gaat. o: { high, hw, hd, from } */
  lift(world, x, y, z, rot, { high = 10, hw = 1.2, hd = 1.2, from = 0, speed, wait } = {}) {
    const m = group(part(PLATE(hw, hd))), lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), glowing('#ffd88a', 2.6));
    for (const k of [-1, 1]) { const l = lamp.clone(); l.position.set(k * (hw - 0.06), 0.06, hd - 0.06); m.add(l); }
    world.group.add(m);
    world.rides.push({ kind: 'lift', ...ride(world.space, { x, z, y, hw, hd, thick: 0.4, mesh: m, at: shuttle(x, z, y + 0.16, y + high, { from, speed, wait }) }) });
    return m;
  },
  /** Het reuzenrad: acht gondels die altijd rechtop hangen. o: { R, n, speed } */
  rad(world, x, y, z, rot, { R = 8, n = 8, speed = 0.17 } = {}) {
    const rim = [...gear(R, 0.16, COPPER, { n: 32, ring: true, z: 1.12 }), ...gear(R, 0.16, COPPER, { n: 32, ring: true, z: -1.12 }), ...[-1.2, 1.2].flatMap((z) => [0, PI / 4].map((q) => [2.4, 2.4, 0.1, 0, 0, z, IRON, T.RIVET, { r: [0, 0, q] }])), [0.6, 0.6, 3.9, 0, 0, 0, IRON, T.METAL], ...[-1, 1].map((k) => [2.5, 2.5, 0.06, 0, 0, k * 1.29, IVORY, T.DIAL, { fit: true, glow: 0.2 }])];
    // Spaken tussen de bakjes door, zodat je er nooit een in je gezicht krijgt
    for (let i = 0; i < n; i++) for (const z of [-1.12, 1.12]) { const a = ((i + 0.5) / n) * 2 * PI; rim.push([0.24, R, 0.12, (sin(a) * R) / 2, (-cos(a) * R) / 2, z, shade(COPPER, 0.84), T.METAL, { r: [0, 0, a] }]); }
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; rim.push([0.14, 0.14, 2.3, sin(a) * R, -cos(a) * R, 0, BRASS, T.METAL], [0.24, 0.24, 0.1, sin(a) * R, -cos(a) * R, 1.24, '#ffd88a', T.PLAIN, { glow: 1.8 }]); }
    const spin = part(rim), hub = group(spin), cage = ['#c8483a', '#3f8a9a', '#d8a24a', '#6a5aa8'];
    world.group.add(hub);
    hub.position.set(x, y + R + 2.5, z);
    hub.rotation.y = rot;
    for (let i = 0; i < n; i++) {
      const c = cage[i % 4], a = (i / n) * 2 * PI, box = [[1.7, 0.16, 1.7, 0, -0.08, 0, shade(c, 0.8), T.PLANK], [1.9, 0.12, 1.9, 0, 2.06, 0, c, T.CLOTH], [1.3, 0.14, 1.3, 0, 2.18, 0, shade(c, 1.15), T.CLOTH], [0.14, 0.2, 0.14, 0, 2.32, 0, BRASS, T.METAL]];
      for (const u of [-1, 1]) { box.push([0.08, 0.5, 1.6, u * 0.8, 0.26, 0, c, T.PLANK]); for (const v of [-1, 1]) box.push([0.07, 2.1, 0.07, u * 0.8, 1, v * 0.8, BRASS, T.METAL]); }
      const m = group(part(box)), r = ride(world.space, { x, z, y, hw: 0.86, hd: 0.86, thick: 0.3, mesh: m, at: wheel(x, y + R + 0.3, z, R, speed, a, rot) });
      m.rotation.y = rot;
      if (!i) r.sync = (t) => { spin.rotation.z = t * speed; };
      world.group.add(m);
      world.rides.push({ kind: 'gondel', ...r });
    }
    return hub;
  },
  /** Een draaiende schijf waar je op kunt staan. o: { R, turn, parts } */
  schijf(world, x, y, z, rot, { R = 4, turn = 0.35, parts = [] } = {}) {
    const m = part([...gear(R, 0.3, BRASS, { axis: 'y', y: -0.15, dicht: true, n: 26 }), ...parts]), g = group(m), r = ride(world.space, { x, z, y, rad: R, thick: 0.6, turn });
    r.sync = (t) => { m.rotation.y = turn * t; };
    g.position.set(x, y, z);
    world.group.add(g);
    world.rides.push({ kind: 'schijf', ...r });
    return g;
  },
  /** Een lopende band langs z. o: { hw, hd, speed (naar +z), load = wat er op ligt } */
  band(world, x, y, z, rot, { hw = 1.1, hd = 5, speed = 2.6, load = [] } = {}) {
    const g = new THREE.Group(), slats = [], gap = 0.8, n = ceil((hd * 2) / gap);
    g.add(part([[hw * 2 + 0.3, 0.5, hd * 2 + 0.2, 0, -0.32, 0, IRON, T.RIVET], ...[-1, 1].map((k) => [0.16, 0.7, hd * 2 + 0.2, k * (hw + 0.1), -0.2, 0, COPPER, T.METAL])]));
    for (let i = 0; i < n; i++) { const m = part([[hw * 2, 0.08, gap * 0.86, 0, -0.03, 0, i % 2 ? '#4a4038' : '#574a40', T.CLOTH]], false); g.add(m); slats.push(m); }
    const goods = load.map((p, i) => { const m = part(p); g.add(m); return [m, (i / load.length) * hd * 2]; });
    g.userData.tick = () => {
      const t = world.now || 0, run = (v) => ((((v + t * speed) % (hd * 2)) + hd * 2) % (hd * 2)) - hd;
      slats.forEach((m, i) => { m.position.z = run(i * gap); });
      for (const [m, v] of goods) { m.position.z = run(v); m.scale.setScalar(max(0.01, min(1, (hd - abs(m.position.z)) * 2))); }
    };
    const odd = abs(sin(rot)) > 0.5;
    world.rides.push({ kind: 'band', ...ride(world.space, { x, z, y, hw: odd ? hd : hw, hd: odd ? hw : hd, thick: 0.6, push: [sin(rot) * speed, cos(rot) * speed] }) });
    return stand(world, g, x, y, z, rot);
  },
  /** Een tandwiel dat draait. o: { R, w, axis, speed, color, n, hold = pas als het grote vuur brandt } */
  tandwiel(world, x, y, z, rot, { R = 1, w = 0.24, axis = 'z', speed = 0.5, color = BRASS, n, hold, turn = 0 } = {}) {
    const m = part(gear(R, w, color, { axis, n, turn })), g = group(m);
    let a = 0;
    g.userData.tick = (dt) => { if (!hold || world.burning) m.rotation[axis] = a += dt * speed; };
    return stand(world, g, x, y, z, rot);
  },
  /** De wijzers van een klok. Ze staan op vijf voor twaalf, tot het grote vuur brandt. o: { R } */
  wijzers(world, x, y, z, rot, { R = 2.6 } = {}) {
    const long = group(part([[R * 0.09, R * 0.86, 0.1, 0, R * 0.36, 0, '#241c1a', T.METAL], [R * 0.2, R * 0.2, 0.1, 0, R * 0.62, 0, '#241c1a', T.METAL, { r: [0, 0, PI / 4] }]])), short = group(part([[R * 0.13, R * 0.58, 0.1, 0, R * 0.22, 0.12, '#3a2c28', T.METAL], [R * 0.26, R * 0.26, 0.1, 0, R * 0.4, 0.12, '#3a2c28', T.METAL, { r: [0, 0, PI / 4] }], [R * 0.2, R * 0.2, 0.2, 0, 0, 0.14, BRASS, T.METAL]])), g = group(long, short);
    let q = 11 + 55 / 60;
    g.userData.tick = (dt) => { if (world.burning) q = (q + dt / 60) % 12; long.rotation.z = -q * 2 * PI; short.rotation.z = (-q / 12) * 2 * PI; };
    g.userData.tick(0);
    return stand(world, g, x, y, z, rot);
  },
  /** Een rooster dat om de paar tellen stoom blaast. Sta je er dan op, dan vlieg je omhoog. */
  stoomgat(world, x, y, z, rot, { power = 17, phase = (x * 7.3 + z * 3.1) % 5 } = {}) {
    const beat = 4.6, blow = 2, q = (t) => ((((t + phase) % beat) + beat) % beat), g = group(part([
      [1.9, 0.14, 1.5, 0, 0.05, 0, IRON, T.RIVET], [1.5, 0.14, 1.9, 0, 0.05, 0, IRON, T.RIVET], [1.7, 0.1, 1.7, 0, 0.04, 0, shade(IRON, 0.8), T.RIVET], [1.3, 0.06, 1.3, 0, 0.12, 0, '#2a2420', T.GRATE], ...[-0.45, -0.15, 0.15, 0.45].map((k) => [0.1, 0.1, 1.3, k, 0.14, 0, COPPER, T.METAL]),
    ])), lamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), glowing('#ffb04a', 2.4));
    lamp.position.set(0.78, 0.22, 0.78);
    g.add(lamp);
    const on = (t) => q(t) < blow;
    let puff = 0;
    g.userData.tick = (dt) => {
      const t = world.now || 0, live = on(t), { eye } = world;
      lamp.material = glowing(live ? '#8ff0c8' : '#ff8a3a', live ? 3 : 1 + 1.4 * (q(t) > beat - 1 ? 1 : 0));
      if (!live || (puff -= dt) > 0 || !eye || abs(eye.x - x) + abs(eye.z - z) > 55) return;
      puff = 0.05;
      world.particles.burst(x, y + 0.2, z, { n: 2, color: ['#ffffff', '#e8dcc8', '#d8ccb8'], speed: 0.7, up: 7, size: 0.34, life: 0.8, gravity: -1.5, spread: 0.5, glow: 1.2 });
    };
    world.springs.push({ x, y, z, r: 0.95, power, steam: true, color: '#fff4e0', on });
    return stand(world, g, x, y, z, rot);
  },
  /** Iemand die al tweehonderd jaar staat te zwaaien. Brandt het vuur, dan zwaait hij weer echt. o: { coat, hat, skin, up } */
  wachter(world, x, y, z, rot, { coat = '#4a5a8a', hat = '#2a2430', skin = '#e8c8a8', up = 1, tall = 1 } = {}) {
    const gray = (c) => shade(c, 0.86), body = part([
      [0.24, 0.7, 0.26, -0.15, 0.35, 0, gray('#3a3440'), T.CLOTH], [0.24, 0.7, 0.26, 0.15, 0.35, 0, gray('#3a3440'), T.CLOTH], [0.6, 0.72, 0.36, 0, 1.02, 0, gray(coat), T.CLOTH], [0.68, 0.3, 0.42, 0, 0.72, 0, shade(coat, 0.72), T.CLOTH], [0.44, 0.44, 0.44, 0, 1.62, 0, gray(skin), T.SKIN],
      [0.07, 0.08, 0.02, -0.1, 1.66, 0.225, '#2a1c14'], [0.07, 0.08, 0.02, 0.1, 1.66, 0.225, '#2a1c14'], [0.2, 0.05, 0.02, 0, 1.5, 0.225, '#8a4a3a'], [0.7, 0.05, 0.7, 0, 1.86, 0, gray(hat), T.CLOTH], [0.46, 0.26, 0.46, 0, 2, 0, gray(hat), T.CLOTH], [0.18, 0.62, 0.2, -0.39, 1.06, 0, shade(coat, 0.8), T.CLOTH],
    ]), arm = group(part([[0.18, 0.66, 0.2, 0, 0.28, 0, shade(coat, 0.8), T.CLOTH], [0.17, 0.18, 0.17, 0, 0.68, 0, gray(skin), T.SKIN], ...(up > 1 ? [[0.5, 0.34, 0.03, 0.2, 0.92, 0, '#f4ecd8', T.CLOTH]] : [])]));
    arm.position.set(0.39, 1.28, 0);
    arm.rotation.z = -0.35;
    const g = group(body, arm);
    g.scale.setScalar(tall);
    g.userData.tick = (dt, t) => { if (world.burning) { arm.rotation.z = -0.35 + sin(t * 7 + x) * 0.45; body.position.y = abs(sin(t * 3.5 + x)) * 0.05; } };
    world.space.add({ x, z, r: 0.34, top: y + 1.9, bottom: y });
    return stand(world, g, x, y, z, rot);
  },
  /** Een zuiger die op en neer stampt. o: { h, w, beat, from } */
  zuiger(world, x, y, z, rot, { h = 1.4, w = 0.9, from = 0, beat = 1.6, color = COPPER } = {}) {
    const m = part([[w, 0.5, w, 0, 0.25, 0, IRON, T.RIVET], [w * 0.34, 2.6, w * 0.34, 0, 1.7, 0, BRASS, T.METAL], [w * 0.7, 0.18, w * 0.7, 0, 0.58, 0, color, T.METAL]]), g = group(m);
    g.userData.tick = () => { const q = (((world.now || 0) / beat + from) % 1 + 1) % 1; m.position.y = q < 0.18 ? h * (1 - q / 0.18) : q < 0.34 ? 0 : h * min(1, (q - 0.34) / 0.5); };
    return stand(world, g, x, y, z, rot);
  },
  /** Een slinger. o: { len, w } */
  slinger(world, x, y, z, rot, { len = 4, w = 1, hold } = {}) {
    const m = part([[0.1, len, 0.1, 0, -len / 2, 0, BRASS, T.METAL], ...gear(w / 2, 0.16, BRASS, { y: -len, dicht: true, n: 16 })]), g = group(m);
    g.userData.tick = (dt, t) => { m.rotation.z = hold && !world.burning ? 0.32 : sin(t * Math.sqrt(9 / len)) * 0.42; };
    return stand(world, g, x, y, z, rot);
  },
  /** De planeten van de sterrenwacht, elk aan een eigen arm. */
  planeten(world, x, y, z, rot, { R = 4.6 } = {}) {
    const arms = [['#e8c86a', 0.5, 0.34, 0.5], ['#5a9ac8', 0.68, 0.46, 0.24], ['#c8603a', 0.84, 0.4, 0.16], ['#d8b88a', 1, 0.7, 0.09]].map(([c, d, s, v], i) => {
      const r = R * d, p = [[0.09, 0.09, r, 0, 0, r / 2, BRASS, T.METAL], [0.08, 0.6 + i * 0.2, 0.08, 0, 0.3 + i * 0.1, r, BRASS, T.METAL], [s, s, s, 0, 0.7 + i * 0.2, r, c, T.CAP, { glow: 0.5 }], [s * 0.7, s * 1.24, s * 0.7, 0, 0.7 + i * 0.2, r, c, T.CAP, { glow: 0.5 }], [s * 1.24, s * 0.7, s * 0.7, 0, 0.7 + i * 0.2, r, c, T.CAP, { glow: 0.5 }]];
      if (i === 3) for (let q = 0; q < 10; q++) p.push([0.34, 0.05, 0.16, cos(q * 0.628) * s * 1.05, 1.3, r + sin(q * 0.628) * s * 1.05, IVORY, T.PLAIN, { r: [0, PI / 2 - q * 0.628, 0], glow: 0.4 }]);
      const m = part(p);
      m.position.y = i * 0.5;
      return [m, v, i * 1.7];
    }), sun = part([[0.9, 0.9, 0.9, 0, 0.9, 0, '#ffb83a', T.CAP, { glow: 0.7 }], [0.7, 1.2, 0.7, 0, 0.9, 0, '#ffc85a', T.CAP, { glow: 0.8 }], [1.2, 0.7, 0.7, 0, 0.9, 0, '#ffc85a', T.CAP, { glow: 0.8 }], [0.7, 0.7, 1.2, 0, 0.9, 0, '#ffc85a', T.CAP, { glow: 0.8 }]], false), g = group(sun, ...arms.map(([m]) => m));
    g.userData.tick = (dt, t) => { for (const [m, v, a] of arms) m.rotation.y = a + t * v; sun.rotation.y = t * 0.3; };
    return stand(world, g, x, y, z, rot);
  },
};
