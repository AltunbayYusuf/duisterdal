// De kamers met een raadsel: hoe ze eruitzien en wat er beweegt. De regels zelf staan in game/riddles.js.
// Alles staat op een eigen assenstelsel: u is naar rechts en v is van de ingang naar de kist.
import * as THREE from 'three';
import { mesh, shade, sharedGeo } from '../gfx/build.js';
import { glowing, solid, tinted } from '../gfx/material.js';
import { T } from '../gfx/textures.js';
import { rand } from '../core/util.js';

const CAGE = 4.9, HEIGHT = 1.25, GEM = [['#ff5a4a', 'rode'], ['#ffd23e', 'gele'], ['#4ae07a', 'groene'], ['#5aa8ff', 'blauwe']];
const crystal = (c, glow) => [[0.36, 1.15, 0.36, 0, 0.58, 0, c, T.CRYSTAL, { r: [0, 0.4, 0], glow }], [0.24, 0.74, 0.24, 0.22, 0.36, 0.08, c, T.CRYSTAL, { r: [0, 0.2, -0.36], glow }], [0.22, 0.62, 0.22, -0.2, 0.3, -0.05, c, T.CRYSTAL, { r: [0.1, 0.6, 0.42], glow }]];
const SPIKES = [-0.42, 0, 0.42].flatMap((a) => [-0.42, 0, 0.42].flatMap((b) => [[0.09, 0.8, 0.09, a, 0.4, b, '#c8d0d8', T.METAL], [0.05, 0.2, 0.05, a, 0.86, b, '#f0f4f8', T.METAL]]));
const UNIT = [[1, 1, 1, 0, 0, 0, '#ffffff']];

export class RiddleRoom {
  /** D is de kerker, room de kamer, logic komt van makeRiddle en [ax, az] wijst van de ingang naar de kist. */
  constructor(D, room, kind, logic, [ax, az]) {
    Object.assign(this, { D, room, kind, logic, ax, az, rx: -az, rz: ax, cx: D.X(room.x), cz: D.Z(room.y), yaw: Math.atan2(-ax, -az), t: 0, done: false, stone: D.def.wall, tex: D.theme.wall });
    this.root = new THREE.Group();
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.yaw;
    D.group.add(this.root);
    this.fixed = [];
    this[{ tegels: 'plates', pad: 'plates' }[kind] || kind]();
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      this.fixed.push([0.9, 5, 0.9, u * 6.1, 2.5, -v * 6.1, shade(this.stone, 1.2), T.RUNE], [1.2, 0.4, 1.2, u * 6.1, 0.2, -v * 6.1, D.theme.trim, D.theme.trimT]);
      this.solid(u * 6.1, v * 6.1, 0.62, 5);
    }
    for (const u of [-1, 1]) {
      const a = this.P(u * 3.4, -6.63), b = this.P(u * 6.63, 4.6);
      D.torch(D.deco, a.x, a.z, -ax, -az, 2.4);
      if (kind !== 'vuur') D.torch(D.deco, b.x, b.z, u * this.rx, u * this.rz, 2.4);
    }
    this.cage();
    this.root.add(mesh(this.fixed));
    this.fixed = null;
  }

  // ---------- Hulpjes ----------
  P(u, v) { return { x: this.cx + u * this.rx + v * this.ax, z: this.cz + u * this.rz + v * this.az }; }
  /** Waar iemand staat, gezien vanuit deze kamer. */
  local(o) { const x = o.x - this.cx, z = o.z - this.cz; return [x * this.rx + z * this.rz, x * this.ax + z * this.az]; }
  solid(u, v, r, top) { return this.D.space.add({ ...this.P(u, v), r, top }); }
  put(obj, u, y, v) { obj.position.set(u, y, -v); this.root.add(obj); return obj; }
  lamp(u, y, v, color, power, range = 8) { const l = { ...this.P(u, v), y, color, power, range }; this.D.lights.push(l); return l; }
  touch(u, v, i, label, r = 2.1) { const o = { kind: 'raadsel', i, ...this.P(u, v), y: 0, r, label }; this.D.interact.push(o); return o; }
  pedestal(u, v, h = 0.6, w = 0.86) {
    this.fixed.push([w, h, w, u, h / 2, -v, this.stone, this.tex], [w + 0.18, 0.14, w + 0.18, u, h + 0.05, -v, shade(this.stone, 1.25), this.tex], [w + 0.18, 0.12, w + 0.18, u, 0.06, -v, shade(this.stone, 0.8), this.tex]);
    this.solid(u, v, w * 0.56, 1.9);
  }

  /** Tralies om de kist. Ze zakken weg als het raadsel is opgelost. */
  cage() {
    const p = [], c = '#4a4e58';
    for (let i = 0; i <= 6; i++) for (const z of [-0.85, 0.85]) p.push([0.09, 2.05, 0.09, -1.05 + i * 0.35, 1.02, z, c, T.METAL]);
    for (const x of [-1.05, 1.05]) for (const z of [-0.43, 0, 0.43]) p.push([0.09, 2.05, 0.09, x, 1.02, z, c, T.METAL]);
    for (const y of [0.3, 1.95]) p.push([2.3, 0.13, 0.13, 0, y, -0.85, shade(c, 0.8), T.METAL], [2.3, 0.13, 0.13, 0, y, 0.85, shade(c, 0.8), T.METAL], [0.13, 0.13, 1.7, -1.05, y, 0, shade(c, 0.8), T.METAL], [0.13, 0.13, 1.7, 1.05, y, 0, shade(c, 0.8), T.METAL]);
    p.push([0.4, 0.46, 0.14, 0, 1.12, 0.92, '#ffcf3e', T.METAL, { glow: 0.3 }], [0.1, 0.16, 0.06, 0, 1.1, 1, '#2a2018']);
    this.bars = this.put(mesh(p), 0, 0, CAGE);
    const at = this.P(0, CAGE);
    this.body = this.D.space.add({ ...at, hw: 1.15, hd: 0.95, rot: this.yaw, top: 2.3 });
    this.chest = this.D.addChest(at.x, at.z, this.yaw, 'goud', `r${this.room.id}`, { locked: true, rich: 1.7, label: 'De kist zit achter tralies' });
  }

  // ---------- De zingende kristallen ----------
  lied() {
    this.gems = GEM.map(([c, name], i) => {
      const a = ((-66 + 44 * i) * Math.PI) / 180, u = Math.sin(a) * 3.8, v = Math.cos(a) * 3.2 - 1.3, g = new THREE.Group();
      this.pedestal(u, v);
      g.add(new THREE.Mesh(sharedGeo(crystal(c, 0.2)), solid), new THREE.Mesh(sharedGeo(crystal(c, 1.7)), solid));
      g.children[1].visible = false;
      this.put(g, u, 0.66, v);
      this.touch(u, v, i, `Raak het ${name} kristal aan`);
      return { g, c, light: this.lamp(u, 1.7, v, c, 4), until: 0, ...this.P(u, v) };
    });
    this.pedestal(0, -1.3, 0.8, 1);
    this.fixed.push([0.86, 0.06, 0.86, 0, 0.95, 1.3, '#9a96a8', T.RUNE]);
    this.orb = this.put(new THREE.Mesh(sharedGeo([[0.26, 0.26, 0.26, 0, 0, 0, '#ffffff']]), glowing('#dff4ff', 2)), 0, 1.4, -1.3);
    this.lamp(0, 1.9, -1.3, '#dff4ff', 6);
    this.touch(0, -1.3, -1, 'Luister naar het lied');
  }
  ring(g, i) {
    const n = this.gems[i];
    n.until = this.t + 0.4;
    g.sound(`toon${i}`, n);
    g.particles.burst(n.x, 1.6, n.z, { n: 9, color: [n.c, '#ffffff'], speed: 1.6, up: 1.6, size: 0.08, life: 0.7, gravity: 0, glow: 2.4 });
  }
  song(g, dt) {
    const L = this.logic;
    for (const n of this.gems) { const on = n.until > this.t || this.done; n.g.children[0].visible = !on; n.g.children[1].visible = on; n.light.power = on ? 24 : 4; n.g.scale.setScalar(1 + (n.until > this.t ? 0.16 : 0)); }
    this.orb.rotation.set(this.t, this.t * 1.4, 0);
    this.orb.position.y = 1.4 + Math.sin(this.t * 2) * 0.07;
    if (L.phase !== 'speelt') return;
    if ((this.wait -= dt) > 0) return;
    if (this.playing < L.len) { this.ring(g, L.notes[this.playing++]); this.wait = this.playing < L.len ? 0.62 : 0.7; } else { L.ready(); g.popup('Nu jij!', '#dff4ff'); }
  }

  // ---------- De lichtstraal ----------
  U(c) { return c < 0 ? -6.72 : c > 4 ? 6.72 : (c - 2) * 2.2; }
  V(r) { return r < 0 ? -6.72 : r > 3 ? 6.72 : -3.9 + r * 2.15; }
  licht() {
    const { from, eye, mirrors } = this.logic, gold = '#c9a24a', side = (o) => (o.c < 0 ? 1 : o.c > 4 ? -1 : 0);
    // De lamp waar het licht begint
    const s = side(from), lu = -s * 6.25, lv = this.V(from.r);
    this.fixed.push([0.7, 2.2, 1.2, lu - s * 0.1, 1.1, -lv, this.stone, this.tex], [0.5, 0.3, 1.4, lu, 2.3, -lv, shade(this.stone, 1.2), this.tex], [0.3, 0.6, 0.6, lu + s * 0.28, HEIGHT, -lv, gold, T.METAL], [0.3, 0.4, 0.4, lu + s * 0.36, HEIGHT, -lv, '#fff0b8', T.CRYSTAL, { glow: 2.2 }]);
    this.solid(lu, lv, 0.6, 2.4);
    this.lamp(lu + s * 0.8, HEIGHT, lv, '#ffe08a', 12);
    // Het oog waar het heen moet
    const e = side(eye), eu = e ? -e * 6.25 : this.U(eye.c), ev = e ? this.V(eye.r) : 6.3, iris = (c, glow) => new THREE.Mesh(sharedGeo([[0.62, 0.62, 0.12, 0, 0, 0, shade(c, 0.5), T.METAL], [0.42, 0.42, 0.2, 0, 0, 0, c, T.CRYSTAL, { r: [0, 0, Math.PI / 4], glow }]]), solid);
    this.fixed.push(e ? [0.6, 2.5, 1.6, eu - e * 0.1, 1.25, -ev, shade(this.stone, 1.15), T.RUNE] : [1.6, 2.5, 0.6, eu, 1.25, -ev - 0.1, shade(this.stone, 1.15), T.RUNE], e ? [0.7, 0.24, 1.9, eu, 2.6, -ev, gold, T.METAL] : [1.9, 0.24, 0.7, eu, 2.6, -ev, gold, T.METAL]);
    this.solid(eu, ev, 0.7, 2.6);
    this.eyes = [iris('#5a4a6a', 0), iris('#ffe98a', 2)];
    for (const m of this.eyes) { this.put(m, eu + e * 0.26, HEIGHT, ev - (e ? 0 : 0.26)); m.rotation.y = e * (Math.PI / 2); }
    this.eyes[1].visible = false;
    this.eyeLamp = this.lamp(eu + e, HEIGHT + 0.4, ev - (e ? 0 : 1), '#ffe08a', 0, 11);
    this.mirrors = mirrors.map((m, i) => {
      const u = this.U(m.c), v = this.V(m.r), g = this.put(mesh([[0.8, 0.24, 0.8, 0, 0.12, 0, shade(this.stone, 1.1), this.tex], [0.14, 0.7, 0.14, 0, 0.5, 0, '#4a4e58', T.METAL], [1.3, 1.16, 0.1, 0, 1.3, 0, gold, T.METAL], [1.1, 0.96, 0.15, 0, 1.3, 0, '#e4f6ff', T.ICE, { glow: 0.22 }], [0.22, 0.2, 0.22, 0, 1.96, 0, gold, T.METAL, { glow: 0.2 }]]), u, 0, v);
      g.rotation.y = m.s ? -Math.PI / 4 : Math.PI / 4;
      this.solid(u, v, 0.5, 2);
      this.touch(u, v, i, 'Draai de spiegel', 1.9);
      return { g, want: g.rotation.y, ...this.P(u, v) };
    });
    this.rays = [];
    this.shine();
  }
  /** Tekent de lichtstraal opnieuw. */
  shine() {
    const { points, hit } = this.logic.beam(), box = sharedGeo(UNIT);
    this.path = points.map(([c, r], i) => { const u = this.U(c), v = this.V(r), stop = i === 0 ? 5.85 : hit && i === points.length - 1 ? 6 : 9; return [Math.max(-stop, Math.min(stop, u)), Math.min(stop, v)]; });
    for (let i = 0; i < Math.max(this.rays.length, this.path.length - 1); i++) {
      const ray = (this.rays[i] ||= (() => { const g = new THREE.Group(); g.add(new THREE.Mesh(box, glowing('#fff6d0', 2.6)), new THREE.Mesh(box, glowing('#ffcf5a', 1.5, 0.3))); this.root.add(g); return g; })()), a = this.path[i], b = this.path[i + 1];
      ray.visible = i < this.path.length - 1;
      if (!ray.visible) continue;
      ray.position.set((a[0] + b[0]) / 2, HEIGHT, -(a[1] + b[1]) / 2);
      const x = Math.abs(a[0] - b[0]), z = Math.abs(a[1] - b[1]);
      ray.children[0].scale.set(Math.max(x, 0.05), 0.05, Math.max(z, 0.05));
      ray.children[1].scale.set(Math.max(x, 0.16), 0.16, Math.max(z, 0.16));
    }
    this.eyes[0].visible = !hit;
    this.eyes[1].visible = hit;
    this.eyeLamp.power = hit ? 30 : 0;
  }
  light(g, dt) {
    for (const m of this.mirrors) m.g.rotation.y += (m.want - m.g.rotation.y) * Math.min(1, dt * 12);
    if ((this.wait = (this.wait || 0) - dt) > 0) return;
    this.wait = 0.07;
    const i = Math.floor(Math.random() * (this.path.length - 1)), a = this.path[i], b = this.path[i + 1], k = Math.random(), p = this.P(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
    g.particles.burst(p.x, HEIGHT, p.z, { n: 1, color: ['#fff0b8', '#ffd86a'], speed: 0.25, up: 0.2, size: 0.045, life: 1.1, gravity: -0.1, glow: 2, spread: 0.06 });
  }

  // ---------- De vuurkring ----------
  vuur() {
    const n = this.logic.lit.length, spot = (i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return [Math.sin(a) * 3.8, Math.cos(a) * 3.5 - 0.7]; }, c = this.D.theme.torch;
    this.bowls = this.logic.lit.map((lit, i) => {
      const [u, v] = spot(i), [u2, v2] = spot(i + 1), flame = new THREE.Group();
      this.pedestal(u, v, 0.62, 0.6);
      this.fixed.push([1.06, 0.2, 1.06, u, 0.84, -v, '#3a3e48', T.METAL], [1.2, 0.1, 1.2, u, 0.97, -v, '#5a5f68', T.METAL], [0.9, 0.06, 0.9, u, 1, -v, '#3a2018', T.MAGMA]);
      // Een lijn op de vloer laat zien welke schalen buren zijn
      this.fixed.push([Math.hypot(u2 - u, v2 - v) - 1.3, 0.03, 0.2, (u + u2) / 2, 0.015, -(v + v2) / 2, c, T.TILE, { flat: true, glow: 0.25, r: [0, Math.atan2(v2 - v, u2 - u), 0] }]);
      flame.add(new THREE.Mesh(sharedGeo([[0.56, 0.5, 0.56, 0, 0.2, 0, shade(c, 0.8), T.PLAIN, { glow: 0.9, r: [0, 0.4, 0] }], [0.36, 0.5, 0.36, 0.04, 0.55, 0, c, T.PLAIN, { glow: 1.2, r: [0, 0.9, 0] }], [0.18, 0.4, 0.18, -0.03, 0.9, 0.03, '#fff0c8', T.PLAIN, { glow: 1.5 }]]), solid));
      this.put(flame, u, 1, v);
      this.touch(u, v, i, 'Raak de vuurschaal aan');
      const light = this.lamp(u, 1.9, v, c, 0, 9);
      light.flicker = true;
      flame.visible = false;
      return { flame, light, fire: false, ...this.P(u, v) };
    });
    this.burn();
  }
  burn(g) {
    this.logic.lit.forEach((on, i) => {
      const b = this.bowls[i], { fires } = this.D;
      if (b.fire === on) return;
      b.fire = b.flame.visible = on;
      b.light.power = on ? 13 : 0;
      if (on) fires.push(b.light); else fires.splice(fires.indexOf(b.light), 1);
      if (g) g.particles.burst(b.x, 1.3, b.z, on ? { n: 14, color: [this.D.theme.torch, '#fff0c8'], speed: 1.6, up: 2.4, size: 0.1, life: 0.6, glow: 2.2 } : { n: 10, color: ['#5a5460', '#7a7480'], speed: 0.6, up: 1.4, size: 0.16, life: 1.1, gravity: -0.6 });
    });
  }
  flicker() { for (const b of this.bowls) if (b.fire) b.flame.scale.set(1, 0.9 + Math.sin(this.t * 11 + b.x) * 0.12 + Math.sin(this.t * 17 + b.z) * 0.07, 1); }

  // ---------- Tegels waar je overheen loopt ----------
  plates() {
    const { cols, rows, tiles } = this.logic, s = this.kind === 'tegels' ? 1.75 : 1.55, w = s - 0.2, c = this.kind === 'tegels' ? '#4ac8ff' : '#ffb42e';
    this.gap = s;
    this.tint = c;
    this.tiles = tiles.map(([a, b], i) => {
      const u = (a - (cols - 1) / 2) * s, v = (b - (rows - 1) / 2) * s - 0.75, g = new THREE.Group();
      g.add(new THREE.Mesh(sharedGeo([[w, 0.09, w, 0, 0.03, 0, '#a8a2b4', T.STONE], [w * 0.72, 0.02, w * 0.72, 0, 0.085, 0, '#6a6478', T.TILE]]), solid), new THREE.Mesh(sharedGeo([[w, 0.09, w, 0, 0.03, 0, c, T.STONE, { glow: 0.12 }], [w * 0.72, 0.02, w * 0.72, 0, 0.085, 0, c, T.CLOTH, { glow: 0.55 }]]), solid), new THREE.Mesh(sharedGeo([[w, 0.1, w, 0, 0.032, 0, '#ff4a3a', T.STONE, { glow: 0.9 }]]), solid));
      g.children[1].visible = g.children[2].visible = false;
      this.put(g, u, 0, v);
      return { g, u, v, red: 0, ...this.P(u, v) };
    });
    if (this.kind === 'tegels') { const o = this.tiles[0]; o.star = this.put(new THREE.Mesh(sharedGeo([[0.6, 0.03, 0.6, 0, 0, 0, '#ffcf3e', T.METAL, { glow: 0.7 }], [0.6, 0.03, 0.6, 0, 0.003, 0, '#ffcf3e', T.METAL, { glow: 0.7, r: [0, Math.PI / 4, 0] }], [0.26, 0.04, 0.26, 0, 0.012, 0, '#fff4c8', T.PLAIN, { glow: 1.4, r: [0, Math.PI / 4, 0] }]]), solid), o.u, 0.11, o.v); this.lamp(o.u, 1.2, o.v, '#ffcf3e', 6, 6); return; }
    // De tafel met het pad in het klein, naast de ingang
    const tu = -4.3, tv = -5, q = 0.24, path = this.logic.path;
    this.fixed.push([1.7, 0.75, 1.7, tu, 0.38, -tv, this.stone, this.tex], [1.9, 0.14, 1.9, tu, 0.82, -tv, shade(this.stone, 1.25), this.tex]);
    this.solid(tu, tv, 0.95, 0.9);
    const small = (list, col, tex, o) => list.map((i) => [q * 0.84, 0.05, q * 0.84, tu + (tiles[i][0] - (cols - 1) / 2) * q, 0.915, -(tv + (tiles[i][1] - (rows - 1) / 2) * q), col, tex, o]);
    this.fixed.push(...small([...tiles.keys()], '#6a6478', T.STONE));
    this.hint = mesh(small(path, '#ff9a1e', T.CLOTH, { glow: 0.5 }).map((p) => [p[0], 0.075, p[2], ...p.slice(3)]), false);
    this.hint.visible = false;
    this.root.add(this.hint);
    this.hintLamp = this.lamp(tu, 1.7, tv, c, 5, 6);
    this.touch(tu, tv, -1, 'Bekijk het pad op de tafel', 2.4);
    this.spikes = this.put(new THREE.Mesh(sharedGeo(SPIKES), solid), 0, -1, 0);
    this.spikeT = -9;
  }
  /** Op welke tegel sta je: een nummer, -1 voor ernaast, of null voor op de rand. */
  under(me) {
    const [u, v] = this.local(me), s = this.gap;
    let edge = false;
    for (let i = 0; i < this.tiles.length; i++) {
      const a = Math.abs(u - this.tiles[i].u), b = Math.abs(v - this.tiles[i].v);
      if (a < s * 0.3 && b < s * 0.3) return i;
      if (a < s * 0.57 && b < s * 0.57) edge = true;
    }
    return edge ? null : -1;
  }
  walk(g) {
    const { me } = g, L = this.logic;
    if (!this.done && !me.dead && me.grounded && me.y < 0.4) {
      const k = this.under(me); // null is de rand van een tegel: daar gebeurt niets
      if (k !== null && k !== this.last) { this.last = k; this.trod(g, k, L.step(k)); } else if (k !== null && k >= 0 && this.kind === 'pad' && !L.path.includes(k) && this.t > this.spikeT + 1.4) this.trod(g, k, L.step(k)); // op een foute tegel blijven staan is geen goed idee
    }
    this.tiles.forEach((o, i) => { const on = L.lit.has(i) || this.done && (this.kind === 'tegels' || L.path.includes(i)), red = o.red > this.t; o.g.children[0].visible = !on && !red; o.g.children[1].visible = on && !red; o.g.children[2].visible = red; o.g.position.y = on || i === this.last ? -0.02 : 0; });
    if (!this.spikes) return;
    const q = this.t - this.spikeT;
    this.spikes.position.y = q < 0.08 ? -1 + q * 12.5 : q < 0.5 ? 0 : Math.max(-1, -(q - 0.5) * 3);
    if (this.hint.visible && this.hintT < this.t) this.hint.visible = false;
  }
  trod(g, k, res) {
    const o = this.tiles[k];
    if (res === 'goed') { g.sound('plaat', o); g.particles.burst(o.x, 0.15, o.z, { n: 6, color: [this.tint, '#ffffff'], speed: 1, up: 1.4, size: 0.06, life: 0.5, glow: 2 }); }
    if (res === 'weg') { g.sound('sizzle'); g.popup('De tegels doven', '#c9c9c9'); }
    if (res === 'fout') {
      if (this.kind === 'tegels') { for (const q of this.tiles) q.red = this.t + 0.45; g.sound('nope'); g.popup('Daar was je al. Begin opnieuw bij de ster.', '#ff8a6a'); } else {
        o.red = this.t + 0.7;
        this.spikeT = this.t;
        this.spikes.position.set(o.u, -1, -o.v);
        g.sound('spikes', o);
        g.stab(o);
      }
    }
    if (res === 'klaar') { g.sound('plaat', o); this.finish(g); }
  }

  // ---------- Aanraken en oplossen ----------
  use(g, o) {
    const L = this.logic;
    if (this.done || this.opening) return;
    if (this.kind === 'pad') { this.hint.visible = true; this.hintT = this.t + 5; g.sound('rune', o); return; }
    if (this.kind === 'lied') {
      if (L.phase === 'speelt') return;
      if (o.i < 0) { L.listen(); this.playing = 0; this.wait = 0.5; g.sound('click'); return; }
      this.ring(g, o.i);
      const res = L.press(o.i);
      if (res === 'fout') { g.after(0.35, () => g.sound('nope')); g.popup('Dat was een ander kristal. Luister nog eens.', '#ff8a6a'); }
      if (res === 'ronde') { this.playing = 0; this.wait = 1.2; g.popup('Goed! Het lied gaat verder.', '#7aff8a'); }
      if (res === 'klaar') this.finish(g);
      if (res === null) g.tip('kristal', 'De kristallen kennen een lied. Raak de steen in het midden aan om het te horen.');
      return;
    }
    const res = L.press(o.i);
    if (this.kind === 'licht') { this.mirrors[o.i].want += Math.PI / 2; g.sound('draai', o); this.shine(); }
    if (this.kind === 'vuur') { g.sound(L.lit[o.i] ? 'flame' : 'sizzle', o); this.burn(g); }
    if (res === 'klaar') this.finish(g);
  }
  finish(g) {
    this.opening = true;
    g.after(0.7, () => { if (g.dungeon === this.D) this.open(g); });
  }
  open(g) {
    if (this.done) return;
    this.done = true;
    this.D.space.remove(this.body);
    Object.assign(this.chest, { locked: false, label: 'Open de schatkist' });
    this.lamp(0, 2.2, CAGE - 0.8, '#ffe08a', 22, 11);
    this.openT = this.t;
    if (this.hint) this.hint.visible = true;
    g.sound('gate', this.chest);
    g.solved(this);
  }

  /** Elke tel, zolang je in de buurt bent. */
  update(dt, g) {
    const [u, v] = this.local(g.me);
    this.t += dt;
    if (this.done && this.bars.position.y > -2.3) { this.bars.position.y = Math.max(-2.3, -((this.t - this.openT) ** 1.6) * 1.3); if (Math.random() < 0.5) g.particles.burst(this.chest.x + rand(-1, 1), 0.1, this.chest.z + rand(-1, 1), { n: 2, color: ['#8a8478', '#b8b0a0'], speed: 0.8, up: 1, size: 0.12, life: 0.6 }); }
    if (Math.abs(u) > 9 || Math.abs(v) > 9) return;
    if (!this.told && !this.done && Math.abs(u) < 6 && v > -6.2 && v < 6) { this.told = true; g.explain(this.kind); }
    if (this.kind === 'lied') this.song(g, dt); else if (this.kind === 'licht') this.light(g, dt); else if (this.kind === 'vuur') this.flicker(); else this.walk(g);
  }
}
