// Bruggen tussen zwevende eilanden. In de tekening van een eiland staat alleen wat aan wat vastzit: ['haven', 'schaap', 'touw'].
// Waar een brug precies begint, volgt uit de rand van het eiland. Elke plank is een los blok, zo loop je er gewoon overheen.
import { mesh, shade } from '../gfx/build.js';
import { T } from '../gfx/textures.js';
import { ride } from '../game/rides.js';
import { VOID } from './terrain.js';
import { clamp, lerp } from '../core/util.js';

const { asin, atan2, cos, hypot, max, min, round, sin } = Math;
export const RAINBOW = ['#ff5a5a', '#ff9a3e', '#ffe24a', '#5ae07a', '#4ab0ff', '#7a6aff', '#d06af0'];

/** De rand van eiland a = [x, z, R], gezien in de richting van (bx, bz). `in_` = zoveel meter ervoor. */
export function rim(t, [ax, az, R], [bx, bz], in_ = 1.1) {
  const L = hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
  let best = R * 0.4;
  for (let d = best; d < min(R * 1.4, L * 0.7) && t.height(ax + dx * d, az + dz * d) > VOID; d += 0.25) best = d;
  const x = ax + dx * (best - in_), z = az + dz * (best - in_);
  return { x, z, y: t.height(ax + dx * (best - max(0.3, in_)), az + dz * (best - max(0.3, in_))) };
}

const rail = (p, a, b, w, c, tex) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = hypot(dx, dy, dz); p.push([w, w, l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, c, tex, { r: [atan2(-dy, dz), asin(dx / l), 0], c: 0 }]); };
/** Hoe elke soort eruitziet: pas = hoe ver de stukken uit elkaar liggen, w = breedte, zak = hoeveel hij doorhangt (min = een boog). */
export const KINDS = {
  touw: { step: 0.9, w: 2.2, sag: 0.045, draw(p, at, rot, n, co, si) {
    for (let i = 0; i <= n; i++) { const [x, y, z] = at(i); p.push([2.2 + (i % 3) * 0.1, 0.12, 0.74, x, y - 0.06, z, i % 4 ? '#a8783e' : '#8f6230', T.PLANK, { r: [0, rot, (i % 2 ? 1 : -1) * 0.012] }]); }
    for (const k of [-1, 1]) for (let i = 0; i <= n; i += 2) {
      const [x, y, z] = at(i), end = !i || i > n - 2, px = x + co * k * 1.12, pz = z - si * k * 1.12;
      p.push([end ? 0.22 : 0.07, end ? 1.5 : 1, end ? 0.22 : 0.07, px, y + (end ? 0.6 : 0.42), pz, end ? '#6b4a2e' : '#c8a868', end ? T.BARK : T.THATCH, { r: [0, rot, 0] }]);
      if (i + 2 <= n) { const [a, b, c] = at(i + 2); rail(p, [px, y + 0.92, pz], [a + co * k * 1.12, b + 0.92, c - si * k * 1.12], 0.07, '#d8bc84', T.THATCH); }
      if (end && k > 0) p.push([0.3, 0.36, 0.3, px, y + 1.5, pz, '#ffd27a', T.WINDOW, { glow: 1.4, fit: true }]);
    }
  } },
  wolk: { step: 1.15, w: 2.5, sag: 0.02, draw(p, at, rot, n) {
    for (let i = 0; i <= n; i++) { const [x, y, z] = at(i), a = i * 2.4; p.push([2.4, 0.5, 1.7, x, y - 0.25, z, '#ffffff', T.CLOTH, { r: [0, rot + sin(a) * 0.2, 0] }], [1.5, 0.6, 1.3, x + cos(a) * 0.7, y - 0.42, z + sin(a) * 0.3, '#e6effc', T.CLOTH, { r: [0, a, 0] }], [0.9, 0.4, 0.9, x - cos(a) * 1.1, y - 0.36, z, '#f4f9ff', T.CLOTH, { r: [0, a, 0] }]); }
  } },
  steen: { step: 0.86, w: 3, sag: 0, draw(p, at, rot, n, co, si) {
    for (let i = 0; i <= n; i++) { const [x, y, z] = at(i); p.push([3, 0.34, 0.92, x, y - 0.17, z, i % 2 ? '#c4d0e8' : '#b4c2e0', T.BLOCK, { r: [0, rot, 0] }], [1.6, 0.5, 0.7, x, y - 0.55, z, '#8a98c0', T.STONE, { r: [0, rot + i, 0] }]); if (i % 5 === 0) for (const k of [-1, 1]) p.push([0.34, 0.9, 0.34, x + co * k * 1.4, y + 0.4, z - si * k * 1.4, '#e8d49a', T.BLOCK, { r: [0, rot, 0] }], [0.26, 0.3, 0.26, x + co * k * 1.4, y + 1, z - si * k * 1.4, '#ffe9a0', T.PLAIN, { glow: 2.2 }]); }
  } },
  regenboog: { step: 0.9, w: 3.6, sag: -0.12, draw(p, at, rot, n, co, si) {
    for (let i = 0; i <= n; i++) { const [x, y, z] = at(i); RAINBOW.forEach((c, k) => { const o = (k - 3) * 0.51; p.push([0.52, 0.16, 0.98, x + co * o, y - 0.08, z - si * o, c, T.PLAIN, { r: [0, rot, 0], glow: 0.9 }]); }); }
  } },
};
/** Een brug van a naar b. Geeft de blokken om op te lopen en het plaatje, zonder ze neer te zetten. */
export function deck(a, b, kind) {
  const K = KINDS[kind], L = hypot(b.x - a.x, b.z - a.z), n = max(1, round(L / K.step)), rot = atan2(b.x - a.x, b.z - a.z), sag = L * K.sag, p = [];
  // De eerste en laatste meter liggen op het eiland zelf en zijn vlak, dan is er nergens een te hoge stap
  const at = (i) => { const k = i / n, q = clamp((k * L - 1.5) / max(1, L - 3), 0, 1); return [lerp(a.x, b.x, k), lerp(a.y, b.y, q) - 4 * sag * q * (1 - q) + 0.07, lerp(a.z, b.z, k)]; };
  const bodies = Array.from({ length: n + 1 }, (_, i) => { const [x, y, z] = at(i); return { x, z, hw: K.w / 2, hd: L / n / 2 + 0.06, rot, top: y, bottom: y - 0.3 }; });
  K.draw(p, at, rot, n, cos(rot), sin(rot));
  return { bodies, parts: p, at, n };
}
/** Een brug die er pas is als je hem nodig hebt, zoals de regenboog. */
export function phantom(world, a, b, kind) {
  const { bodies, parts, at, n } = deck(a, b, kind), m = mesh(parts, false);
  m.visible = false;
  world.group.add(m);
  let list = null;
  return { mesh: m, at, n, get on() { return !!list; }, show(on) { if (on === !!list) return; m.visible = on; if (on) list = bodies.map((c) => world.space.add({ ...c })); else { for (const c of list) world.space.remove(c); list = null; } } };
}

export function placeBridges(world) {
  const { land, terrain: t, space } = world, I = land.islets;
  for (const [from, to, kind, o = {}] of land.bridges || []) {
    const a = rim(t, I[from], I[to] || to), b = I[to] ? rim(t, I[to], I[from]) : { x: to[0], y: to[2], z: to[1] };
    if (kind === 'veer') { ferry(world, rim(t, I[from], I[to], -1.9), rim(t, I[to], I[from], -1.9), o); continue; }
    const { bodies, parts } = deck(a, b, kind), m = mesh(parts);
    m.matrixAutoUpdate = false;
    world.group.add(m);
    for (const c of bodies) space.add(c);
    if (kind === 'touw') for (const e of [a, b]) world.lights.push({ x: e.x, y: e.y + 1.6, z: e.z, color: '#ffcf7a', power: 6, range: 8 });
  }
}

/** Een wolk die heen en weer vaart tussen twee eilanden. Hij wacht aan elke kant even. */
export function ferry(world, a, b, { speed = 5, wait = 5 } = {}) {
  const L = hypot(b.x - a.x, b.z - a.z), go = L / speed + 1, all = 2 * (go + wait), ease = (v) => v * v * (3 - 2 * v), p = [];
  for (let i = 0; i < 7; i++) { const q = i * 0.9, r = i ? 1.35 : 0; p.push([1.9, 0.7 - (i % 2) * 0.12, 1.9, cos(q) * r, -0.36 - (i % 2) * 0.1, sin(q) * r, i % 3 ? '#ffffff' : '#eaf2ff', T.CLOTH, { r: [0, q, 0] }]); }
  p.push([2.6, 0.7, 2.6, 0, -0.8, 0, '#d6e4fa', T.CLOTH, { r: [0, 0.4, 0] }], [0.1, 2.2, 0.1, 1.5, 1.1, 0, '#8a6236', T.PLANK], [0.7, 0.4, 0.05, 1.86, 1.9, 0, '#e8584a', T.CLOTH], [0.1, 0.5, 0.1, 1.5, 0.3, 0, shade('#8a6236', 0.8), T.PLANK]);
  const at = (t) => { const q = ((t % all) + all) % all, k = q < wait ? 0 : q < wait + go ? ease((q - wait) / go) : q < 2 * wait + go ? 1 : 1 - ease((q - 2 * wait - go) / go); return [lerp(a.x, b.x, k), lerp(a.y, b.y, k) + 0.1 + sin(t * 1.3) * 0.08, lerp(a.z, b.z, k)]; };
  const m = mesh(p, false);
  world.group.add(m);
  world.rides.push(ride(world.space, { x: a.x, z: a.z, y: a.y, rad: 2, thick: 0.6, at, mesh: m }));
}
