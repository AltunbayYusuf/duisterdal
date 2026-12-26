// Het groeiende dorp in de wereld: bouwplaatsen, steigers, bouwvakkers en alles wat klaar is.
// Alleen wat verandert wordt opnieuw gebouwd, los van de vaste stukken landschap.
import * as THREE from 'three';
import { T } from '../gfx/textures.js';
import { Builder, bake, dispose } from '../gfx/build.js';
import { foliage, solid } from '../gfx/material.js';
import { makeModel, statue } from '../gfx/models.js';
import { heroModel } from '../gfx/gear.js';
import { PARTS, PROJECTS } from '../data/village.js';
import { IDS, built, count, parts as paid, rank } from '../game/village.js';
import { chestModel, herbModel } from './objects.js';
import { prop, SOLID } from './props.js';
import { solidsOf } from './space.js';
import { Site, fountain } from './buildings.js';
import { DECOR, HERBS, PIECES, ROOM, TOWER } from './projects.js';
import { clamp } from '../core/util.js';

const DARK = '#5a3a22', LIGHT = '#a8783e';
/** Bordje bij elke bouwplaats: x, z en waar het naar kijkt. */
const SIGNS = { tuin: [6.5, 8.6, -1.2], markt: [5.6, -7, 0], huizen: [-25.7, -7, 0.4], oven: [13.4, -15.6, -0.3], kapel: [-15.6, -17.4, 1.2], toren: [-11, 20.6, 2.6], school: [3.9, -23.6, -0.6], muur: [-5.6, 32.4, 2.4], beeld: [3.6, 5.6, 0.5] };
/** Waar je staat als het klaar is: x, z, en waar je naar kijkt. */
const VIEWS = { tuin: [-0.8, 13.4, 10, 13.4], markt: [0, 5.4, 0, -7], huizen: [-0.6, 30.2, 8.7, 30.6], oven: [11.6, -10.6, 16.4, -17.5], kapel: [-10.6, -17.4, -21.6, -19.7], toren: [-5.4, 15.2, -14.6, 24.4], school: [7, -17.6, 7.6, -28.7], muur: [0, 24.4, 0, 36], beeld: [0, 7.8, 0, 0] };
/** Plek van de bouwvakkers: x, z en waar ze op slaan. */
const WORK = { tuin: [[5.4, 14.6, 1.57]], markt: [[8.4, -5.6, 3.14], [-8.2, -5.4, 3.14], [8.6, 5.6, 0]], huizen: [[-29.2, -5.9, 3.14], [5.4, 30.4, 1.57]], oven: [[16.2, -14.4, 3.14]], kapel: [[-16.2, -20, -1.57]], toren: [[-14.8, 20.6, 0]], school: [[7.4, -23.8, 3.14]], muur: [[10.6, 32.6, 0.3], [32.6, -10.6, 1.9], [-10.6, -32.6, 3.4], [-32.8, 9.6, -1.3]], beeld: [[-2.9, 3.4, 2.4]] };
const BUILDERS = [{ skin: '#c98f64', cloth: '#c9883a', hat: 'straw', hair: '#2d1c10' }, { skin: '#e8b98f', cloth: '#5a7a9a', beard: '#8a4a1a', hair: '#8a4a1a', bulky: true }, { skin: '#8a5a3c', cloth: '#a8542e', hat: 'straw', hair: '#1c1210' }];

/** Snijdt een blok af op hoogte H; null als er niets van overblijft. */
function cut(part, H) {
  const [w, h, d, x, y, z, c, t, o] = part, low = y - h / 2, high = y + h / 2;
  if (high <= H + 0.01) return part;
  if (low >= H - 0.05 || (o?.r && (o.r[0] || o.r[2]))) return null;
  return [w, H - low, d, x, (low + H) / 2, z, c, t, o];
}
/** Steiger rond een stuk in aanbouw, met een loopplank op werkhoogte. */
function scaffold(s, w, d, h) {
  const X = w / 2 + 0.35, Z = d / 2 + 0.35, n = Math.max(1, Math.round(w / 2.6)), m = Math.max(1, Math.round(d / 2.6)), top = h + 1.1;
  const pole = (x, z) => s.box(0.14, top, 0.14, x, top / 2, z, LIGHT, T.BARK, { c: 0 });
  for (let i = 0; i <= n; i++) for (const k of [-1, 1]) pole(-X + (2 * X * i) / n, k * Z);
  for (let i = 1; i < m; i++) for (const k of [-1, 1]) pole(k * X, -Z + (2 * Z * i) / m);
  for (let y = Math.max(0.9, h - 0.3); y > 0.6; y -= 2.2) for (const k of [-1, 1]) {
    s.box(2 * X + 0.3, 0.08, 0.5, 0, y, k * Z, '#c09050', T.PLANK, { c: 0 }).box(0.5, 0.08, 2 * Z, k * X, y, 0, '#b88848', T.PLANK, { c: 0 });
    s.box(2 * X, 0.07, 0.07, 0, y + 0.8, k * (Z + 0.2), DARK, T.BARK, { c: 0 });
  }
  for (const k of [-0.22, 0.22]) s.box(0.07, h + 0.9, 0.07, X - 0.9 + k, (h + 0.9) / 2, Z + 0.55, DARK, T.BARK, { c: 0, r: [-0.12, 0, 0] });
  for (let y = 0.4; y < h + 0.6; y += 0.42) s.box(0.44, 0.06, 0.07, X - 0.9, y, Z + 0.55 + (h / 2 - y) * 0.12, LIGHT, T.BARK, { c: 0 });
}
/** Stapels bouwmateriaal naast het werk. */
function supplies(s, w, d) {
  const x = -w / 2 + 0.5, z = d / 2 + 0.9;
  for (let i = 0; i < 5; i++) s.box(1.7, 0.12, 0.26, x + 0.2, 0.08 + Math.floor(i / 3) * 0.13, z + (i % 3) * 0.3 - 0.2, i % 2 ? '#c09050' : LIGHT, T.PLANK, { c: 0 });
  for (let i = 0; i < 6; i++) s.box(0.4, 0.2, 0.24, w / 2 - 1.6 + (i % 2) * 0.42, 0.12 + Math.floor(i / 2) * 0.21, z + 0.1, i % 2 ? '#b8705a' : '#a8604a', T.BRICK, { c: 0 });
}
/** Paaltjes met touw rond een lege bouwplaats. */
function stakes(s, w, d) {
  const X = w / 2, Z = d / 2;
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.12, 0.7, 0.12, a * X, 0.35, b * Z, '#c09050', T.BARK, { c: 0 }).box(0.13, 0.12, 0.13, a * X, 0.62, b * Z, '#c8402e', T.PLAIN, { c: 0 });
  for (const k of [-1, 1]) s.box(2 * X, 0.03, 0.03, 0, 0.56, k * Z, '#e8dcc0', T.PLAIN, { c: 0 }).box(0.03, 0.03, 2 * Z, k * X, 0.56, 0, '#e8dcc0', T.PLAIN, { c: 0 });
}
/** Bord met een bouwtekening. */
const signParts = (color, on) => [
  [0.14, 1.9, 0.14, 0, 0.95, 0, DARK, T.BARK], [1.3, 0.95, 0.08, 0, 1.5, 0.08, '#8a5a30', T.PLANK, { c: 0 }], [1.1, 0.76, 0.03, 0, 1.5, 0.14, on ? '#2f5a9a' : '#3f6aa0', T.PLAIN, { c: 0 }],
  ...[[0.6, 0.03, 0, 1.3], [0.03, 0.26, -0.3, 1.43], [0.03, 0.26, 0.3, 1.43], [0.14, 0.03, 0.22, 1.24]].map(([w, h, x, y]) => [w, h, 0.02, x, y, 0.16, '#e8f4ff', T.PLAIN, { c: 0 }]),
  [0.42, 0.03, 0.02, -0.16, 1.68, 0.16, '#e8f4ff', T.PLAIN, { c: 0, r: [0, 0, 0.62] }], [0.42, 0.03, 0.02, 0.16, 1.68, 0.16, '#e8f4ff', T.PLAIN, { c: 0, r: [0, 0, -0.62] }], [1.4, 0.1, 0.2, 0, 2.02, 0.08, color, T.ROOF, { c: 0 }],
];

export class Village {
  constructor(world) {
    Object.assign(this, { world, lots: {}, version: 0, workers: [], hero: null });
    this.root = new THREE.Group();
    world.group.add(this.root);
    world.build(fountain(new Site(1)), 0, 0, 0);
    this.set({ village: null, level: 1 });
  }

  /** Hier groeit geen gras, ook niet zolang er nog niets staat. */
  bare(x, z) {
    for (const id of IDS) for (const [, px, pz, q, w, d] of PIECES[id]) { if (!w) continue; const a = Math.abs(x - px), b = Math.abs(z - pz), [X, Z] = q % 2 ? [d, w] : [w, d]; if (a < X / 2 + 0.5 && b < Z / 2 + 0.5) return true; }
    return false;
  }
  /** In welk gebouw sta je? */
  inside(x, z, y) {
    for (const id of ['kapel', 'school']) {
      const [, px, pz, q] = PIECES[id][0], { w, d, h } = ROOM[id], [X, Z] = q % 2 ? [d, w] : [w, d];
      if (this.lots[id].k === PARTS && y < h && Math.abs(x - px) < X / 2 && Math.abs(z - pz) < Z / 2) return id;
    }
    return null;
  }
  /** Mooiste plek om iets te bekijken: { x, z, yaw } voor de speler. */
  view(id) { const [x, z, lx, lz] = VIEWS[id]; return { x, z, yaw: Math.atan2(lx - x, lz - z) + Math.PI }; }

  /** Bouwt opnieuw wat veranderd is. Geeft true als er iets anders staat. */
  set(p) {
    let changed = false;
    const n = count(p), r = rank(p);
    for (const id of IDS) {
      const k = paid(p, id), key = `${k}${id === 'beeld' && k === PARTS ? [p.cls, ...Object.values(p.gear).map((i) => i?.id)].join() : ''}`;
      if (this.lots[id]?.key === key) continue;
      this.lot(id, key, k, p);
      changed = true;
    }
    if (this.lots.sier?.key !== r) { this.clear('sier'); this.lots.sier.key = r; for (let i = 1; i <= r; i++) if (DECOR[i]) { const s = new Site(i * 9); DECOR[i](s); this.put('sier', s, 0, 0, 0); } this.finish('sier'); changed = true; }
    if (!!this.lots.kas?.key !== n > 0) { this.clear('kas'); this.lots.kas.key = n > 0; if (n) this.chest(); this.finish('kas'); changed = true; }
    if (changed) this.version++;
    return changed;
  }

  clear(id) {
    const { world } = this, l = this.lots[id];
    if (l) {
      for (const c of l.solids) world.space.remove(c);
      for (const [list, own] of [[world.interact, l.things], [world.lights, l.lights], [world.fires, l.lights], [world.smoke, l.smoke]]) for (const o of own) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); }
      for (const w of l.workers) this.workers.splice(this.workers.indexOf(w), 1);
      dispose(l.group);
      this.root.remove(l.group);
    }
    const group = new THREE.Group();
    this.root.add(group);
    return (this.lots[id] = { key: null, k: 0, group, builder: new Builder(), solids: [], things: [], lights: [], smoke: [], workers: [] });
  }
  /** Zet een Site neer; H is de hoogte waarop de bouw gebleven is. */
  put(id, s, x, z, q, H = 99) {
    const { world } = this, l = this.lots[id], y = id === 'muur' && !x && !z ? 0 : world.terrain.height(x, z), co = [1, 0, -1, 0][q], si = [0, 1, 0, -1][q], at = (px, pz) => [px * co + pz * si + x, -px * si + pz * co + z];
    const done = H > 90, parts = done ? s.parts : s.parts.map((part) => cut(part, H)).filter(Boolean);
    l.builder.add(bake(parts, (b) => { if (done) for (const [w, h, cx, cy, cz, c, tex, sway] of s.crosses) b.cross(w, h, cx, cy, cz, c, tex, sway ?? 0.6); }), x, y, z, q);
    for (const c of solidsOf(parts, x, y, z, q)) l.solids.push(world.space.add(c));
    if (!done) return;
    for (const p of s.props) {
      const [px, pz] = at(p.x, p.z), c = SOLID[p.type];
      l.builder.add(prop(p.type, p.v), px, y + p.y, pz, p.q + q, p.s);
      if (c) l.solids.push(world.space.add({ x: px, z: pz, r: c[0] * p.s, top: y + p.y + c[1] * p.s, bottom: y + p.y - 1 }));
    }
    for (const o of s.lights) { const [lx, lz] = at(o.x, o.z), n = { ...o, x: lx, y: y + o.y, z: lz }; l.lights.push(n); world.lights.push(n); if (o.fire) world.fires.push(n); }
    for (const [sx, sy, sz] of s.smoke) { const [ax, az] = at(sx, sz), n = [ax, y + sy, az]; l.smoke.push(n); world.smoke.push(n); }
  }
  finish(id) {
    const l = this.lots[id];
    for (const [k, mat] of [['s', solid], ['f', foliage]]) { const geo = l.builder.geometry(k); if (!geo) continue; const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; l.group.add(m); }
    l.builder = null;
  }
  thing(id, kind, x, z, r, label, o = {}) {
    const t = { kind, id, x, y: this.world.terrain.height(x, z), z, r, label, ...o };
    this.lots[id].things.push(t);
    this.world.interact.push(t);
    return t;
  }

  /** Bouwt één project op zoals het er na k betaalde delen uitziet. */
  lot(id, key, k, p) {
    const l = this.clear(id), { name, color } = PROJECTS[id], done = k >= PARTS;
    l.key = key;
    l.k = k;
    PIECES[id].forEach(([design, x, z, q, w, d, h, from, to], i) => {
      const f = id === 'beeld' ? 1 : clamp((k - from) / (to - from), 0, 1), s = new Site(i * 31 + 7);
      if (f > 0 && !(id === 'beeld' && done)) { design(s); this.put(id, s, x, z, q, f < 1 ? Math.max(0.5, h * f) : 99); }
      if (done || (f === 1 && id !== 'beeld') || (!k && id === 'beeld')) return;
      const site = new Site(3);
      if (!w) { if (f > 0) { const g = new Site(4); scaffold(g, 9, 2, h * f * 0.45); const a = (i + 0.5) * (Math.PI / 2); this.put(id, g, Math.sin(a) * 34, Math.cos(a) * 34, 0); } return; }
      if (f > 0) { if (id !== 'tuin') scaffold(site, w, d, id === 'beeld' ? 3.2 : h * f); if (id !== 'beeld') supplies(site, w, d); } else if (k === 0 || from <= k) stakes(site, w, d);
      this.put(id, site, x, z, q);
    });
    if (!done) {
      const [x, z, rot] = SIGNS[id], s = signParts(color, k > 0), m = new Builder().parts(s).geometry(), sign = new THREE.Mesh(m, solid);
      sign.position.set(x, this.world.terrain.height(x, z), z);
      sign.rotation.y = rot;
      sign.castShadow = true;
      l.group.add(sign);
      l.solids.push(this.world.space.add({ x, z, r: 0.16, top: 1.9, bottom: 0 }));
      this.thing(id, 'bouw', x, z, 2.4, k ? `Verder bouwen: ${name}` : `Bouwplaats: ${name}`);
      if (k) this.worker(id, WORK[id][Math.min(WORK[id].length - 1, Math.floor((k * WORK[id].length) / PARTS))]);
    }
    this[id]?.(l, done, p);
    this.finish(id);
  }
  worker(id, [x, z, yaw]) {
    const rig = makeModel({ kind: 'humanoid', weapon: 'hamer', legs: '#4a3a2a', ...BUILDERS[IDS.indexOf(id) % 3] }), w = { rig, x, z, t: x, yaw };
    rig.group.position.set(x, this.world.terrain.height(x, z), z);
    rig.group.rotation.y = yaw;
    this.lots[id].group.add(rig.group);
    this.lots[id].solids.push(this.world.space.add({ x, z, r: 0.42, top: 1.8, bottom: 0 }));
    this.lots[id].workers.push(w);
    this.workers.push(w);
  }

  // ---------- Wat er bij elk bouwwerk nog meer hoort ----------
  tuin(l, done) {
    if (!done) return;
    const [, x, z] = PIECES.tuin[0];
    HERBS.forEach(([a, b], i) => { const m = herbModel(), hx = x - b, hz = z + a; m.position.set(hx, 0.27, hz); m.rotation.y = i * 2; l.group.add(m); this.thing('tuin', 'kruid', hx, hz, 2.2, 'Pluk het geurkruid', { id: `dorp${i}`, mesh: m }); });
  }
  toren(l, done) {
    if (!done) return;
    const [, x, z] = PIECES.toren[0];
    this.thing('toren', 'kijker', x + 2.2, z + 2, 2, 'Kijk door de verrekijker', { y: TOWER.top });
  }
  beeld(l, done, p) {
    this.hero = null;
    if (!done) return;
    const y = this.world.terrain.height(0, 0), m = statue(heroModel(p), '#ffc23a', 3.3), light = { x: 0, y: y + 4.4, z: 2.4, color: '#ffd86a', power: 14, range: 10 };
    m.position.set(0, y + 1.5, 0);
    l.group.add(m);
    l.lights.push(light);
    this.world.lights.push(light);
    this.hero = m;
  }
  /** De kas met de belasting, naast de burgemeester. */
  chest() {
    const l = this.lots.kas, x = 2.9, z = -14.4, y = this.world.terrain.height(x, z), m = chestModel('goud'), s = new Site(2);
    s.box(1.5, 0.3, 1.1, 0, 0.15, 0, '#8f8b84', T.COBBLE).box(0.12, 1.9, 0.12, 0.95, 0.95, -0.3, DARK, T.BARK).box(0.7, 0.6, 0.06, 0.95, 1.7, -0.22, LIGHT, T.PLANK, { c: 0 }).box(0.32, 0.32, 0.05, 0.95, 1.7, -0.17, '#ffd23e', T.METAL, { c: 0, glow: 0.3 }).box(0.12, 0.2, 0.06, 0.95, 1.7, -0.16, '#c9943a', T.METAL, { c: 0, glow: 0.2 });
    this.put('kas', s, x, z, 0);
    m.position.set(x, y + 0.3, z);
    l.group.add(m);
    l.solids.push(this.world.space.add({ x, z, hw: 0.56, hd: 0.38, top: y + 1.1, bottom: y }));
    this.tax = this.thing('kas', 'kas', x, z, 2.3, 'De kas van het dorp', { mesh: m });
  }

  update(dt, t, cam) {
    this.root.visible = Math.hypot(cam.x, cam.z) < 210;
    for (const w of this.workers) {
      const D = Math.hypot(w.x - cam.x, w.z - cam.z);
      w.rig.group.visible = D < 80;
      if (D > 50) continue;
      const was = w.t % 1.15;
      w.t += dt;
      const now = w.t % 1.15;
      if (now >= 0.42 && was < 0.42 && D < 24) this.hammer?.(w);
      w.rig.animate({ t: w.t, walk: 0, move: 0, atk: Math.min(0.999, now / 0.9), hover: 0 });
    }
  }
}
