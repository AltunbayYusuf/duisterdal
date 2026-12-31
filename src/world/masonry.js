// Het metselwerk van een kerker: elke tegel van de plattegrond wordt hier vloer, trap, muur en plafond.
// Er zijn drie stijlen: rots (een grot met grillige wanden), steen (gehouwen zalen met bogen) en hout (een scheepsromp).
import { Builder, rgb, shade } from '../gfx/build.js';
import { T } from '../gfx/textures.js';
import { clamp, hash, noise, smooth } from '../core/util.js';
import { BRIDGE, DEEP, HALL, RISE, STAIR, TS } from './dungeonmap.js';

const H = TS / 2, STEPS = 4, { abs, hypot, max, min } = Math;
/** Per kant van een tegel: de richting, en de linker- en rechterhoek als je ernaartoe kijkt. */
export const SIDES = [[0, -1, 0, 0, 1, 0], [0, 1, 1, 1, 0, 1], [-1, 0, 0, 1, 0, 0], [1, 0, 1, 0, 1, 1]];
const mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
/** Hoe diep het is in een afgrond, per soort. */
export const DOWN = { water: 4.6, gif: 6, lava: 5.4, stekels: 6.6, mist: 9, leegte: 13, zee: 4.2, raderen: 7, spiegels: 8, wolken: 7 };
/** Wat er onderin ligt: [kleur, texture, gloed, kleur van het licht, sterkte]. */
const BOTTOM = {
  water: ['#2f9a94', T.WATER, 0.16, '#4fe0d0', 7], gif: ['#5a9a2e', T.WATER, 0.2, '#8fe84a', 8], lava: ['#ffffff', T.LAVA, 0, '#ff6a1f', 17], stekels: ['#6a5236', T.SAND, 0, '#ffb45a', 3],
  mist: ['#5f9ac8', T.ICE, 0.12, '#7ac8ff', 7], leegte: ['#4a2a86', T.CRYSTAL, 0.2, '#9a4cff', 9], zee: ['#1f7a80', T.WATER, 0.16, '#5fffe0', 9], raderen: ['#6a4a38', T.RIVET, 0.1, '#ffa850', 10], spiegels: ['#9ab0dc', T.MIRROR, 0.16, '#c8d0ff', 9], wolken: ['#f0f6ff', T.CLOTH, 0.3, '#c8dcff', 10],
};

/** Een bouwdoos per vak van 27 meter, zodat alleen getekend wordt wat in beeld is. */
export class Blocks {
  constructor(size = 27) { this.size = size; this.map = new Map(); }
  at(x, z) {
    const k = `${Math.floor(x / this.size)},${Math.floor(z / this.size)}`;
    if (!this.map.has(k)) this.map.set(k, new Builder());
    return this.map.get(k);
  }
  box(p) { this.at(p[3], p[5]).box(p); return this; }
  parts(list) { for (const p of list) this.box(p); return this; }
  add(baked, x, y, z, ...more) { this.at(x, z).add(baked, x, y, z, ...more); return this; }
  cross(w, h, x, y, z, ...more) { this.at(x, z).cross(w, h, x, y, z, ...more); return this; }
}

export class Mason {
  /** D is de kerker. calm zijn plekken waar een rotswand vlak moet blijven, zoals voor een geheime deur. */
  constructor(D, calm = []) {
    Object.assign(this, { D, m: D.map, b: D.deco, theme: D.theme, calm, wild: D.theme.style === 'rots', wood: D.theme.style === 'hout', seed: D.map.rooms[0].x * 31 + D.map.rooms[0].y });
    this.down = DOWN[D.theme.deep] || 6;
    this.looks = D.map.rooms.map((r) => { const t = D.look(r.floor); return { ...t, w: rgb(t.wall), f: rgb(t.floor), t: rgb(t.trim), a: rgb(t.accent) }; });
  }
  look(k) { const o = this.m.owner[k]; return this.looks[o < 0 ? -1 - o : o]; }

  // ---------- Hulpjes ----------
  put(p, c, uv, tex, glow = 0, own = null) {
    const [a, b, , d] = p, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = hypot(...n) || 1, to = own || this.b.at((a[0] + p[2][0]) / 2, (a[2] + p[2][2]) / 2);
    to.quad(to.s, p, [n[0] / l, n[1] / l, n[2] / l], c, uv, tex, glow);
  }
  /** Vlekken die over tegels heen doorlopen, zodat de muren niet op een dambord lijken. */
  grime(x, y, z) { return 0.8 + 0.34 * noise(x * 0.33 + y * 0.21, z * 0.33 - y * 0.17, 91); }
  /** Een rotswand is grillig: elk hoekpunt schuift een beetje op, voor alle vlakken op dezelfde manier. */
  warp(x, y, z) {
    if (!this.wild) return [x, y, z];
    let k = 0.66;
    for (const c of this.calm) k *= smooth(1.1, 2.8, hypot(x - c.x, z - c.z));
    return [x + (noise(x * 0.62 + y * 0.45, z * 0.62 - y * 0.3, 5) - 0.5) * k, y, z + (noise(z * 0.62 - y * 0.4, x * 0.62 + y * 0.35, 6) - 0.5) * k];
  }
  /** Zichtbare hoogte van de vloer op een plek (0 tot 1) in een tegel; een trap heeft vier treden per tegel. */
  step(k, fx, fz) {
    const { m } = this;
    if (m.open[k] === DEEP) return m.y[k] - this.down;
    if (m.kind[k] !== STAIR) return m.y[k];
    const t = m.gx[k] ? (m.gx[k] > 0 ? fx : 1 - fx) : m.gz[k] > 0 ? fz : 1 - fz;
    return m.y[k] - RISE / 2 + (RISE * (clamp(Math.floor(t * STEPS), 0, STEPS - 1) + 0.5)) / STEPS;
  }
  /** Hoogte van het plafond in een hoekpunt. Langs de muren en rond zuilen loopt het af, als een gewelf. */
  top(k, vi, vj) {
    const { m } = this, o = m.owner[k], up = o >= 0 ? m.rooms[o].up : 3.4;
    let edge = false;
    for (const n of [(vj - 1) * m.w + vi - 1, (vj - 1) * m.w + vi, vj * m.w + vi - 1, vj * m.w + vi]) if (!m.open[n] || m.owner[n] !== o) { edge = true; break; }
    if (this.wild) return m.ceil[k] - up * ((edge ? 0.2 : 0) + 0.17 * noise(vi * 0.9, vj * 0.9, 7));
    return m.ceil[k] - (edge ? (this.wood ? min(1.1, up * 0.16) : clamp(up * 0.2, 0.6, 1.7)) : 0);
  }
  /** Schaduw in de hoeken van een vloer. */
  corner(k, vi, vj, y) {
    const { m } = this;
    let n = 0;
    for (const q of [(vj - 1) * m.w + vi - 1, (vj - 1) * m.w + vi, vj * m.w + vi - 1, vj * m.w + vi]) if (!m.open[q] || (m.open[q] !== DEEP && m.y[q] > y + 0.7)) n++;
    return 1 - 0.15 * n;
  }

  // ---------- Tegels ----------
  build() {
    const { m } = this;
    for (let j = 1; j < m.h - 1; j++) for (let i = 1; i < m.w - 1; i++) if (m.open[j * m.w + i]) this.tile(i, j, j * m.w + i);
    for (const l of m.links) this.passage(l);
    if (!this.wild) for (const r of m.rooms) if (r.type !== 'geheim') this.vault(r);
  }

  /** Onder een brug loopt de afgrond door: een bodem, de wanden aan het begin en het eind, en de onderkant van de brug. */
  under(i, j, k, x0, z0, uv, look) {
    const { m, theme } = this, y = m.y[k], lo = y - this.down, x1 = x0 + TS, z1 = z0 + TS, c = mul(look.t, 0.5);
    this.pit(i, j, k, x0, z0, uv);
    this.put([[x0, y - 0.55, z0], [x1, y - 0.55, z0], [x1, y - 0.55, z1], [x0, y - 0.55, z1]], [c, c, c, c], uv, theme.trimT);
    SIDES.forEach(([dx, dz, ax, az, bx, bz]) => {
      const n = k + dx + dz * m.w;
      if (m.open[n] === DEEP || m.kind[n] === BRIDGE) return;
      const o = { a: [x0 + ax * TS, z0 + az * TS], b: [x0 + bx * TS, z0 + bz * TS], nx: -dx, nz: -dz, i, j, look };
      if (this.wild) this.rock({ ...o, y0: lo, ta: y, tb: y, flat: true }); else this.slab({ ...o, y0: lo - 1 }, lo, y - 0.5, y - 0.5, look.wallT, look.w, { dark: 0.8 });
    });
  }

  tile(i, j, k) {
    const { m, D, theme } = this, x0 = D.X(i) - H, z0 = D.Z(j) - H, x1 = x0 + TS, z1 = z0 + TS, look = this.look(k), y = m.y[k], uv = [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]];
    if (m.open[k] === DEEP) this.pit(i, j, k, x0, z0, uv);
    else if (m.kind[k] === STAIR) this.stairs(k, x0, z0, look);
    else if (!D.hazard[k]) {
      const [c, tex, glow] = this.paint(i, j, k, look), at = (vi, vj, x, z) => mul(c, this.corner(k, vi, vj, y) * this.grime(x, y, z)), W = m.open[k - 1] ? 0 : 0.36, E = m.open[k + 1] ? 0 : 0.36, N = m.open[k - m.w] ? 0 : 0.36, S = m.open[k + m.w] ? 0 : 0.36, q = this.wild ? 1 : 0; // een vloer loopt door onder een scheve wand
      this.put([[x0 - W * q, y, z1 + S * q], [x1 + E * q, y, z1 + S * q], [x1 + E * q, y, z0 - N * q], [x0 - W * q, y, z0 - N * q]], [at(i, j + 1, x0, z1), at(i + 1, j + 1, x1, z1), at(i + 1, j, x1, z0), at(i, j, x0, z0)], uv, tex, glow);
    }
    if (m.kind[k] === BRIDGE) this.under(i, j, k, x0, z0, uv, look);
    // Plafond
    const t = [this.top(k, i, j), this.top(k, i + 1, j), this.top(k, i + 1, j + 1), this.top(k, i, j + 1)], p = [this.warp(x0, t[0], z0), this.warp(x1, t[1], z0), this.warp(x1, t[2], z1), this.warp(x0, t[3], z1)], dim = this.wood ? 0.8 : 0.62;
    this.put(p, p.map(([x, h, z]) => mul(look.w, dim * this.grime(x, h, z))), [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], look.ceilT);
    for (let d = 0; d < 4; d++) this.side(i, j, k, d, look);
  }

  /** Kleur en steen van een vloertegel. In een zaal ligt een rand, en in het midden een figuur. */
  paint(i, j, k, look) {
    const { m, theme } = this, o = m.owner[k], n = hash(i, j, 7);
    if (m.kind[k] === BRIDGE) return [mul(look.t, 0.9 + n * 0.25), this.wild ? T.PLANK : theme.trimT];
    if (this.wild) {
      const v = noise(i * 0.42, j * 0.42, 31), lane = o < 0 ? 0.12 : 0;
      return v + lane > 0.62 ? [mul(look.f, 1.12), look.floorT] : v < 0.3 ? [mul(look.w, 0.62), theme.wall === T.BARK ? look.wallT : T.STONE] : [mul(look.f, 0.92 + n * 0.14), look.floorT];
    }
    if (this.wood) return [mul(look.f, 0.86 + 0.26 * hash(j, 3, 8)), look.floorT];
    if (o < 0) return [mul(look.f, m.owner[k - 1] === o && m.owner[k + 1] === o && m.owner[k - m.w] === o && m.owner[k + m.w] === o ? 1.14 : 0.88), look.floorT];
    const r = m.rooms[o], u = abs(i - r.x), v = abs(j - r.y), e = min(r.hw - u, r.hh - v);
    if (r.type === 'boss') return e === 0 ? [mul(look.f, 0.72), look.floorT] : u + v === 5 || (u + v < 3 && (u + v) % 2 === 0) ? [mul(look.t, 0.9), T.TILE] : [mul(look.f, 0.94 + n * 0.12), look.floorT];
    if (e === 1 && r.hw > 3) return [mul(look.t, 0.72), T.TILE];
    if (u < 2 && v < 2 && r.plan !== 'zaal') return u + v === 2 ? [mul(look.f, 0.8), look.floorT] : [look.f.map((v, q) => v * 0.7 + look.a[q] * 0.14), T.TILE];
    return [mul(look.f, ((i + j) & 1 ? 1.06 : 0.92) + n * 0.06), look.floorT];
  }

  /** Onderin een afgrond: lava, water, stekels of niets dan duisternis. */
  pit(i, j, k, x0, z0, uv) {
    const { D, m } = this, kind = D.theme.deep || 'water', [color, tex, glow, light, power] = BOTTOM[kind], y = m.y[k] - this.down, c = rgb(color), x1 = x0 + TS, z1 = z0 + TS;
    this.put([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [c, c, c, c], uv, tex, glow);
    if (i % 3 === 0 && j % 3 === 0) D.lights.push({ x: x0 + H, y: y + 1.4, z: z0 + H, color: light, power, range: 11, low: true });
    if (kind === 'stekels') for (const [a, b] of [[0.3, 0.35], [0.95, 0.5], [0.5, 1.1], [1.2, 1.2]]) { const h = 1.1 + hash(i * 3 + a * 10, j, 12) * 0.9; this.b.parts([[0.16, h, 0.16, x0 + a, y + h / 2, z0 + b, '#b8a078', T.BONE], [0.08, 0.5, 0.08, x0 + a, y + h + 0.2, z0 + b, '#e8dcc0', T.BONE]]); }
    if ((kind === 'leegte' || kind === 'mist') && hash(i, j, 14) < 0.16) { const s = 0.4 + hash(i, j, 15) * 0.9, q = y + 3 + hash(i, j, 16) * (this.down - 5); this.b.parts([[s, s * 0.6, s * 0.9, x0 + H, q, z0 + H, kind === 'mist' ? '#a8d8f0' : '#5a4a86', kind === 'mist' ? T.ICE : T.ROCK, { r: [0.3, hash(i, j, 17) * 6, 0.2], glow: kind === 'mist' ? 0.1 : 0 }]]); }
  }

  stairs(k, x0, z0, look) {
    const { m, theme } = this, { gx, gz } = m, y0 = m.y[k] - RISE / 2, x1 = x0 + TS, z1 = z0 + TS, d = TS / STEPS, up = gx[k] ? Math.sign(gx[k]) : Math.sign(gz[k]), c = mul(look.f, 1.12), tex = this.wood ? T.PLANK : this.wild ? (theme.wall === T.BARK ? T.LOG : T.STONE) : look.floorT;
    for (let s = 0; s < STEPS; s++) {
      const y = y0 + (RISE * (s + 0.5)) / STEPS, a = up > 0 ? s * d : TS - (s + 1) * d, b = a + d, edge = up > 0 ? a : b, lo = y - RISE / STEPS;
      const X0 = gx[k] ? x0 + a : x0, X1 = gx[k] ? x0 + b : x1, Z0 = gx[k] ? z0 : z0 + a, Z1 = gx[k] ? z1 : z0 + b, f = this.grime(x0, y, z0) * (s % 2 ? 1 : 0.94), t = mul(c, f), r = mul(look.f, 0.5 * f);
      this.put([[X0, y, Z1], [X1, y, Z1], [X1, y, Z0], [X0, y, Z0]], [t, t, t, t], [[X0, -Z1], [X1, -Z1], [X1, -Z0], [X0, -Z0]], tex);
      if (!s) continue; // de onderste stootrand hoort bij de tegel ervoor
      const e = (gx[k] ? x0 : z0) + edge, p = gx[k] ? (up > 0 ? [[e, lo, z0], [e, lo, z1], [e, y, z1], [e, y, z0]] : [[e, lo, z1], [e, lo, z0], [e, y, z0], [e, y, z1]]) : up > 0 ? [[x1, lo, e], [x0, lo, e], [x0, y, e], [x1, y, e]] : [[x0, lo, e], [x1, lo, e], [x1, y, e], [x0, y, e]];
      this.put(p, [r, r, t, t], [[0, lo], [TS, lo], [TS, y], [0, y]], tex);
    }
  }

  // ---------- Muren en randen ----------
  side(i, j, k, d, look) {
    const { m, D } = this, [dx, dz, ax, az, bx, bz] = SIDES[d], n = k + dx + dz * m.w, x = D.X(i) - H, z = D.Z(j) - H, a = [x + ax * TS, z + az * TS], b = [x + bx * TS, z + bz * TS], ta = this.top(k, i + ax, j + az), tb = this.top(k, i + bx, j + bz);
    if (!m.open[n]) return this.wall({ i, j, k, n, d, a, b, ta, tb, nx: -dx, nz: -dz, look });
    // De buurtegel ligt hoger: een rand, een trede of de voorkant van een balkon
    const along = (q) => m.kind[q] === STAIR && (dx ? m.gz[q] : m.gx[q]), parts = along(k) || along(n) ? STEPS : 1;
    for (let s = 0; s < parts; s++) {
      const q = (s + 0.5) / parts, fx = ax + (bx - ax) * q, fz = az + (bz - az) * q, lo = this.step(k, fx, fz), hi = this.step(n, fx - dx, fz - dz);
      if (hi > lo + 0.004) this.riser({ i, j, k, look, n, a: [a[0] + ((b[0] - a[0]) * s) / parts, a[1] + ((b[1] - a[1]) * s) / parts], b: [a[0] + ((b[0] - a[0]) * (s + 1)) / parts, a[1] + ((b[1] - a[1]) * (s + 1)) / parts], nx: -dx, nz: -dz, lo: m.kind[n] === BRIDGE ? max(lo, hi - 0.55) : lo, hi, whole: parts === 1 });
    }
    // De buurtegel heeft een lager plafond
    const la = this.top(n, i + ax, j + az), lb = this.top(n, i + bx, j + bz);
    const door = D.hiddenAt(n, dx, dz);
    if (door) this.secret({ i, j, k, n, d, a, b, ta: min(la, ta), tb: min(lb, tb), nx: -dx, nz: -dz, look }, door);
    if (this.wild && (la < ta - 0.02 || lb < tb - 0.02)) this.rock({ i, j, a, b, ta, tb, nx: -dx, nz: -dz, y0: min(la, lb), base: m.y[k], low: [min(la, ta), min(lb, tb)], look });
    else if (la < ta - 0.02 || lb < tb - 0.02) {
      const p = [this.warp(a[0], min(la, ta), a[1]), this.warp(b[0], min(lb, tb), b[1]), this.warp(b[0], tb, b[1]), this.warp(a[0], ta, a[1])], u = (q) => (dx ? q[2] : q[0]) * (dx + dz < 0 ? 1 : -1);
      this.put(p, p.map((q, c) => mul(look.w, (c < 2 ? 0.9 : 0.78) * this.grime(...q))), p.map((q) => [u(q), q[1]]), look.wallT);
    }
  }

  /** Rijen van een muur: nooit hoger dan anderhalve meter, dan valt het licht er mooi overheen. */
  rows(y0, y1, size = 1.5) {
    const out = [y0];
    for (let y = Math.ceil((y0 + 0.35) / size) * size; y < y1 - 0.35; y += size) out.push(y);
    return [...out, y1];
  }
  /** Een vlak stuk muur van a naar b, tussen twee hoogtes. De bovenkant mag schuin lopen. */
  slab(o, y0, ya, yb, tex, c, { own = null, out = 0, glow = 0, v = 0, dark = 1 } = {}) {
    const { a, b, nx, nz } = o, f = nx + nz > 0 ? 1 : -1, ua = (nx ? a[1] : a[0]) * f, ub = (nx ? b[1] : b[0]) * f, ox = nx * out, oz = nz * out, ys = this.rows(y0, min(ya, yb));
    for (let r = 1; r < ys.length; r++) {
      const l = ys[r - 1], end = r === ys.length - 1, ha = end ? ya : ys[r], hb = end ? yb : ys[r], p = [[a[0] + ox, l, a[1] + oz], [b[0] + ox, l, b[1] + oz], [b[0] + ox, hb, b[1] + oz], [a[0] + ox, ha, a[1] + oz]];
      this.put(p, p.map((q) => mul(c, this.grime(...q) * (0.7 + 0.3 * smooth(0, 1.3, q[1] - o.y0)) * dark)), [[ua, l - v], [ub, l - v], [ub, hb - v], [ua, ha - v]], tex, glow, own);
    }
  }
  /** Een richel voor de muur: plint, kroonlijst of de rand van een balkon. */
  ledge(o, y0, y1, out, c, tex, { ends = [0, 0], own = null } = {}) {
    const { a, b, nx, nz } = o, ux = (b[0] - a[0]) / (hypot(b[0] - a[0], b[1] - a[1]) || 1), uz = (b[1] - a[1]) / (hypot(b[0] - a[0], b[1] - a[1]) || 1), A = [a[0] - ux * ends[0], a[1] - uz * ends[0]], B = [b[0] + ux * ends[1], b[1] + uz * ends[1]], ox = nx * out, oz = nz * out, f = nx + nz > 0 ? 1 : -1, ua = (nx ? A[1] : A[0]) * f, ub = (nx ? B[1] : B[0]) * f, low = mul(c, 0.7), up = mul(c, 1.12);
    this.put([[A[0] + ox, y0, A[1] + oz], [B[0] + ox, y0, B[1] + oz], [B[0] + ox, y1, B[1] + oz], [A[0] + ox, y1, A[1] + oz]], [low, low, c, c], [[ua, y0], [ub, y0], [ub, y1], [ua, y1]], tex, 0, own);
    this.put([[A[0] + ox, y1, A[1] + oz], [B[0] + ox, y1, B[1] + oz], [B[0], y1, B[1]], [A[0], y1, A[1]]], [up, up, up, up], [[ua, 0], [ub, 0], [ub, out], [ua, out]], tex, 0, own);
    this.put([[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0] + ox, y0, B[1] + oz], [A[0] + ox, y0, A[1] + oz]], [low, low, low, low], [[ua, 0], [ub, 0], [ub, out], [ua, out]], tex, 0, own);
  }

  riser({ i, j, k, look, a, b, nx, nz, lo, hi, whole, n }) {
    const { theme, m } = this, o = { a, b, nx, nz, y0: lo, i, j }, bridge = m.kind[n] === BRIDGE;
    if (hi - lo < 0.4) return this.slab(o, lo, hi, hi, look.floorT, mul(look.f, 0.62));
    if (whole && m.kind[n] !== STAIR && hi - m.y[k] > -0.1) this.rail(o, hi, look, m.open[k] === DEEP ? 'rand' : hi - lo < 1.3 ? '' : m.rooms[m.owner[n]]?.plan === 'kuil' ? 'rand' : 'leuning', bridge);
    if (this.wild && !bridge) return this.rock({ ...o, look, ta: hi, tb: hi, flat: true });
    this.slab(o, lo, hi, hi, bridge ? theme.trimT : look.wallT, bridge ? look.t : look.w);
    if (whole || bridge) this.ledge(o, hi - 0.2, hi + 0.012, 0.09, look.t, theme.trimT);
  }

  /** Langs de rand: een balustrade op een balkon, en een lage rand langs een kuil of een afgrond. */
  rail({ a, b, nx, nz }, y, look, kind, bridge) {
    if (!kind) return;
    const { theme, D, wild, wood } = this, c = look.trim, t = theme.trimT, x = (a[0] + b[0]) / 2 - nx * 0.16, z = (a[1] + b[1]) / 2 - nz * 0.16, at = (l, h, w, u, v, col = c, tex = t, r = null) => { const o = r ? { r } : {}; return nx ? [w, h, l, x, y + v, z + u, col, tex, o] : [l, h, w, x + u, y + v, z, col, tex, o]; };
    const timber = wild || wood, list = [], root = theme.wall === T.BARK && wild;
    if (kind === 'rand') {
      if (timber) { if (bridge) list.push(at(0.14, 0.72, 0.14, -0.6, 0.34, shade(c, 0.9), T.BARK), at(TS, 0.05, 0.05, 0, 0.56, '#c8b48a', T.CLOTH), at(TS, 0.05, 0.05, 0, 0.3, '#b8a47a', T.CLOTH)); } else list.push(at(TS, 0.26, 0.32, 0, 0.12, shade(c, 0.94)), at(0.36, 0.42, 0.38, -TS / 2 + 0.18, 0.2, c));
    } else {
      if (timber) { for (const u of [-0.72, 0, 0.72]) list.push(at(0.15, 1.12, 0.15, u, 0.54, shade(c, 0.88), T.BARK)); list.push(at(TS, 0.13, 0.17, 0, 1.06, shade(c, 1.1), root ? T.BARK : T.PLANK), at(TS, 0.1, 0.08, 0, 0.56, c, root ? T.BARK : T.PLANK)); } else { for (const u of [-0.45, 0, 0.45]) list.push(at(0.2, 0.7, 0.2, u, 0.5, shade(c, 0.92)), at(0.27, 0.14, 0.27, u, 0.46, c)); list.push(at(TS, 0.16, 0.32, 0, 0.08, shade(c, 0.86)), at(TS, 0.17, 0.36, 0, 0.98, shade(c, 1.08)), at(0.3, 1.1, 0.36, -TS / 2, 0.52, c)); }
      D.space.add({ x, z, hw: nx ? 0.2 : TS / 2, hd: nx ? TS / 2 : 0.2, bottom: y - 0.2, top: y + 1.15, slats: true });
    }
    this.b.parts(list);
  }

  wall(o) {
    const { m, theme } = this, { k, look } = o, deep = m.open[k] === DEEP, stair = m.kind[k] === STAIR, base = deep ? m.y[k] : m.y[k] - (stair ? RISE / 2 : 0), y0 = deep ? base - this.down : base;
    Object.assign(o, { y0, base });
    if (this.wild) this.rock(o);
    else {
      if (deep) { this.slab({ ...o, y0: y0 - 1 }, y0, base, base, look.wallT, look.w, { dark: 0.8 }); o.y0 = base; }
      if (this.wood) this.planks(o, stair); else this.stone(o, stair, deep);
    }
  }
  /** Een muur die er net zo uitziet als de rest, maar die je kunt inslaan. */
  secret(o, room) {
    const base = this.m.y[o.k];
    Object.assign(o, { y0: base, base, own: new Builder() });
    if (this.wild) this.rock(o); else if (this.wood) this.planks(o); else this.stone(o);
    this.D.addWall(room, o.own, o.a[0], o.a[1], o.b[0], o.b[1], o.nx, o.nz, base);
  }

  /** Loopt de muur links en rechts gewoon door (0), is het een binnenhoek (-1) of steekt daar een hoek uit (1)? */
  ends({ i, j, k, n, a, b }) {
    const { m } = this, u = Math.sign(b[0] - a[0]) + Math.sign(b[1] - a[1]) * m.w;
    return [-u, u].map((s) => (!m.open[k + s] ? -1 : m.open[n + s] && !this.D.secrets.has(n + s) ? 1 : abs(m.y[k + s] - m.y[k]) > 0.05 || m.owner[k + s] !== m.owner[k] ? 2 : 0));
  }

  /** Gehouwen steen: plint, fries, kroonlijst, halfzuilen en af en toe een nis. */
  stone(o, stair, deep) {
    const { theme } = this, { i, j, a, b, ta, tb, nx, nz, base, look, own } = o, tall = min(ta, tb) - base, [L, R] = this.ends(o), at = nx ? j : i, out = (q, v) => (q === 1 ? v : 0), frieze = theme.frieze && tall > 4 && !own, nicheAt = !own && !stair && !deep && !L && !R && !this.D.plain.has(o.k * 4 + o.d) && at % 3 === 0 && tall > 2.6 && hash(i, j, 44) < 0.42;
    if (nicheAt) this.niche(o, tall); else {
      this.slab(o, base, frieze ? base + 2.3 : ta, frieze ? base + 2.3 : tb, look.wallT, look.w, { own });
    }
    if (frieze) { if (nicheAt) this.slab(o, base + 2.1, base + 2.3, base + 2.3, look.wallT, look.w); this.slab(o, base + 2.3, base + 3.3, base + 3.3, theme.frieze[0], rgb(theme.frieze[1]), { v: base + 2.3 }); this.slab(o, base + 3.3, ta, tb, look.wallT, look.w); this.ledge(o, base + 3.3, base + 3.42, 0.07, look.t, theme.trimT, { ends: [out(L, 0.07), out(R, 0.07)] }); }
    if (!stair && !deep) this.ledge(o, base, base + 0.36, 0.1, mul(look.t, 0.8), theme.trimT, { ends: [out(L, 0.1), out(R, 0.1)], own });
    if (abs(ta - tb) < 0.01 && !own) this.ledge(o, ta - 0.26, ta, 0.16, look.t, theme.trimT, { ends: [out(L, 0.16), out(R, 0.16)] });
    // Halfzuil op de linkerhoek, om de drie tegels
    const v = nx ? (nz + nx > 0 ? j + 1 : j) : nz > 0 ? i : i + 1;
    if (!L && v % 3 === 2 && !stair && !deep && !own && !this.D.bare.has(o.k * 4 + o.d)) this.pilaster(a[0], a[1], nx, nz, base, min(ta, tb), look);
  }
  pilaster(x, z, nx, nz, y0, y1, look) {
    const c = shade(look.trim, 0.94), t = this.theme.trimT, w = (across, deep) => (nx ? [deep, across] : [across, deep]), box = (across, h, deep, y, col) => { const [bx, bz] = w(across, deep); return [bx, h, bz, x + (nx * deep) / 2, y, z + (nz * deep) / 2, col, t, { skip: 'bottom' }]; };
    this.b.parts([box(0.5, y1 - y0, 0.2, (y0 + y1) / 2, c), box(0.72, 0.5, 0.3, y0 + 0.25, shade(look.trim, 0.76)), box(0.6, 0.12, 0.25, y0 + 0.56, c), box(0.62, 0.16, 0.27, y1 - 0.5, c), box(0.78, 0.34, 0.36, y1 - 0.25, shade(look.trim, 1.06))]);
  }
  /** Een uitgespaarde nis met iets erin. */
  niche(o, tall) {
    const { a, b, ta, tb, nx, nz, base, look, i, j } = o, { theme, D } = this, ux = (b[0] - a[0]) / TS, uz = (b[1] - a[1]) / TS, w = 0.34, lo = base + 0.86, hi = base + min(2.1, tall - 0.55), deep = 0.44, top = theme.frieze && tall > 4 ? base + 2.1 : null;
    const P = (q) => [a[0] + ux * q, a[1] + uz * q], sub = (q0, q1, y0, ya, yb, more) => this.slab({ ...o, a: P(q0), b: P(q1) }, y0, ya, yb, look.wallT, look.w, more);
    const endA = top ?? ta, endB = top ?? tb, mix = (q) => endA + (endB - endA) * (q / TS);
    sub(0, w, base, endA, mix(w)); sub(TS - w, TS, base, mix(TS - w), endB); sub(w, TS - w, base, lo, lo); if (mix(w) > hi + 0.02) sub(w, TS - w, hi, mix(w), mix(TS - w));
    const p0 = P(w), p1 = P(TS - w), bx = -nx * deep, bz = -nz * deep, dk = mul(look.w, 0.42), md = mul(look.w, 0.6), lt = mul(look.t, 0.9), wd = TS - 2 * w, q = (p, c, u, v) => this.put(p, c, [[0, 0], [u, 0], [u, v], [0, v]], look.wallT);
    q([[p0[0] + bx, lo, p0[1] + bz], [p1[0] + bx, lo, p1[1] + bz], [p1[0] + bx, hi, p1[1] + bz], [p0[0] + bx, hi, p0[1] + bz]], [dk, dk, dk, dk], wd, hi - lo);
    q([[p0[0], lo, p0[1]], [p0[0] + bx, lo, p0[1] + bz], [p0[0] + bx, hi, p0[1] + bz], [p0[0], hi, p0[1]]], [md, dk, dk, md], deep, hi - lo);
    q([[p1[0] + bx, lo, p1[1] + bz], [p1[0], lo, p1[1]], [p1[0], hi, p1[1]], [p1[0] + bx, hi, p1[1] + bz]], [dk, md, md, dk], deep, hi - lo);
    q([[p0[0], lo, p0[1]], [p1[0], lo, p1[1]], [p1[0] + bx, lo, p1[1] + bz], [p0[0] + bx, lo, p0[1] + bz]], [lt, lt, md, md], wd, deep);
    q([[p0[0] + bx, hi, p0[1] + bz], [p1[0] + bx, hi, p1[1] + bz], [p1[0], hi, p1[1]], [p0[0], hi, p0[1]]], [dk, dk, md, md], wd, deep);
    // Een lijst eromheen
    const cx = (p0[0] + p1[0]) / 2, cz = (p0[1] + p1[1]) / 2, bar = (across, h, y, off = 0) => (nx ? [0.14, h, across, cx + nx * 0.05, y, cz + off, look.trim, theme.trimT] : [across, h, 0.14, cx + off, y, cz + nz * 0.05, look.trim, theme.trimT]);
    this.b.parts([bar(wd + 0.3, 0.14, lo - 0.05), bar(wd + 0.3, 0.16, hi + 0.06), bar(0.13, hi - lo, (lo + hi) / 2, wd / 2 + 0.05), bar(0.13, hi - lo, (lo + hi) / 2, -wd / 2 - 0.05)]);
    D.niches.push({ x: cx - nx * deep * 0.5, y: lo, z: cz - nz * deep * 0.5, nx, nz, h: hi - lo, look, seed: hash(i, j, 45) });
  }

  /** Rotswand: elk stuk is in kleine vlakken verdeeld die het licht elk anders vangen. flat = de bovenrand blijft recht. */
  rock(o) {
    const { a, b, ta, tb, nx, nz, y0, look, own, flat, low, i, j } = o, { theme } = this, ys = this.rows(y0, min(ta, tb), 1.15), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, f = nx + nz > 0 ? 1 : -1, last = ys.length - 1, rich = theme.ore && !flat && !own && hash(i, j, 46) < theme.ore;
    const point = (r, c) => {
      const x = [a[0], mx, b[0]][c], z = [a[1], mz, b[1]][c], y = r === last ? [ta, (ta + tb) / 2, tb][c] : ys[r];
      if (r === last && flat) return [x, y, z];
      if (r === 0 && low) { const p = this.warp(a[0], low[0], a[1]), q = this.warp(b[0], low[1], b[1]); return c === 1 ? [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2] : c ? q : p; }
      if (c === 1 && r === last) { const p = this.warp(a[0], ta, a[1]), q = this.warp(b[0], tb, b[1]); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; }
      return this.warp(x, y, z);
    };
    for (let r = 0; r < last; r++) for (let c = 0; c < 2; c++) {
      const p = [point(r, c), point(r, c + 1), point(r + 1, c + 1), point(r + 1, c)], vein = rich && hash(i * 3 + c, j * 5 + r, 47) < 0.5, tint = vein ? [1, 0.92, 0.8] : look.w;
      this.put(p, p.map((q) => mul(tint, this.grime(...q) * (0.66 + 0.34 * smooth(0, 1.4, q[1] - (o.base ?? y0))) * (0.82 + 0.34 * hash(i * 2 + c, j * 7 + r, 48)))), p.map((q) => [(nx ? q[2] : q[0]) * f, q[1]]), vein ? T.ORE : look.wallT, 0, own);
    }
  }

  /** Scheepshuid: planken met spanten ervoor, en soms een patrijspoort. */
  planks(o, stair) {
    const { theme, D } = this, { i, j, a, b, ta, tb, nx, nz, base, look, own } = o, [L] = this.ends(o), y1 = min(ta, tb), across = (w, h, dp, y, x, z, c, t, e) => (nx ? [dp, h, w, x, y, z, c, t, e] : [w, h, dp, x, y, z, c, t, e]);
    this.slab(o, base, ta, tb, look.wallT, look.w, { own });
    if (own) return;
    if (!stair) this.ledge(o, base, base + 0.24, 0.1, mul(look.t, 0.9), theme.trimT);
    if (L !== -1 && L !== 1 && !D.bare.has(o.k * 4 + o.d)) { const x = a[0] + nx * 0.13, z = a[1] + nz * 0.13; this.b.parts([across(0.3, y1 - base + 0.3, 0.26, (base + y1) / 2, x, z, look.trim, theme.trimT), across(0.34, 0.8, 0.5, y1 - 0.4, x + nx * 0.14, z + nz * 0.14, shade(look.trim, 0.9), theme.trimT, { r: [nz * 0.5, 0, -nx * 0.5] })]); }
    if (!stair && hash(i, j, 49) < 0.14 && y1 - base > 2.6 && !D.plain.has(o.k * 4 + o.d)) {
      const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, y = base + 1.75;
      this.b.parts([across(0.78, 0.78, 0.1, y, x + nx * 0.03, z + nz * 0.03, '#c9a24a', T.METAL), across(0.92, 0.5, 0.08, y, x + nx * 0.03, z + nz * 0.03, '#c9a24a', T.METAL), across(0.54, 0.54, 0.06, y, x + nx * 0.08, z + nz * 0.08, '#7affe8', T.WATER, { glow: 0.9 })]);
      D.lights.push({ x: x + nx * 0.7, y, z: z + nz * 0.7, color: '#5fffe0', power: 5, range: 8 });
    }
  }

  // ---------- Bogen en balken ----------
  /** Alles in een gang: een boog bij elke deur en daartussen om de drie tegels een lichtere. */
  passage({ b, dx, dy, x, y, gap, y0, y1, from, many }) {
    const { D } = this, X = (t) => D.X(x + dx * (t - 0.5)), Z = (t) => D.Z(y + dy * (t - 0.5)), q = dx ? 0 : 1;
    if (b.type === 'geheim') return;
    const look = this.looks[b.id], at = (t) => (t < from + 0.5 ? y0 : y1);
    this.arch(X(0), y0, Z(0), q, look, true);
    this.arch(X(gap), y1, Z(gap), q, look, true);
    for (let t = 1; t < gap; t++) {
      const i = x + dx * t, j = y + dy * t, v = dx ? (dx > 0 ? i : i + 1) : dy > 0 ? j : j + 1, flat = t < from || t > from + many || !many;
      if (flat && t > 0 && t < gap && (this.wood || v % 3 === 2) && !(t === from && many)) this.arch(X(t), at(t), Z(t), q, look, false);
    }
  }
  /** quarter: 0 = de gang loopt langs x, 1 = langs z. */
  arch(x, y, z, quarter, look, door) {
    const { theme, D } = this, dep = door ? 0.62 : 0.34, c = look.trim, t = theme.trimT, at = (w, h, u, v, col, tex = t, more = 0) => (quarter ? [w, h, dep + more, x + u, y + v, z, col, tex] : [dep + more, h, w, x, y + v, z + u, col, tex]), list = [];
    if (this.wild) {
      if (theme.wall === T.BARK) { // wortels die over de gang gegroeid zijn
        for (let i = 0; i < 9; i++) { const q = Math.PI * ((i + 0.5) / 9), u = Math.cos(q) * 2.15, v = 0.5 + Math.sin(q) * 2.5, s = (door ? 0.5 : 0.34) * (0.8 + hash(Math.round(x * 3), i, 51) * 0.5), turn = q - Math.PI / 2; list.push(quarter ? [1.05, s, s * 1.2, x + u, y + v, z + (hash(i, Math.round(z * 3), 52) - 0.5) * 0.3, shade(c, 0.8 + hash(i, Math.round(x), 53) * 0.5), T.BARK, { r: [0, 0, turn] }] : [s * 1.2, s, 1.05, x + (hash(i, Math.round(x * 3), 52) - 0.5) * 0.3, y + v, z + u, shade(c, 0.8 + hash(i, Math.round(z), 53) * 0.5), T.BARK, { r: [-turn, 0, 0] }]); }
        if (door) for (const s of [-1, 1]) list.push(at(0.7, 1.1, s * 2.1, 0.5, shade(c, 0.9), T.BARK));
      } else { // stutwerk van een mijn
        for (const s of [-1, 1]) list.push(at(0.3, 2.9, s * 1.98, 1.45, c, T.BARK), quarter ? [0.9, 0.18, 0.2, x + s * 1.62, y + 2.5, z, shade(c, 0.86), T.PLANK, { r: [0, 0, s * -0.8] }] : [0.2, 0.18, 0.9, x, y + 2.5, z + s * 1.62, shade(c, 0.86), T.PLANK, { r: [s * 0.8, 0, 0] }]);
        list.push(at(4.5, 0.32, 0, 2.94, shade(c, 1.1), T.PLANK));
      }
      this.b.parts(list);
    } else if (this.wood) {
      if (door) { for (const s of [-1, 1]) list.push(at(0.44, 2.9, s * 2.02, 1.45, c), at(0.5, 0.2, s * 2.02, 1.9, '#c9a24a', T.METAL, 0.06)); list.push(at(4.5, 0.42, 0, 2.86, shade(c, 1.1), t, 0.04), at(1.1, 0.34, 0, 2.86, '#c9a24a', T.METAL, 0.12)); } else list.push(at(4.5, 0.26, 0, 3.02, c));
      this.b.parts(list);
    } else {
      // Een getrapte boog van blokken, met een sluitsteen
      const two = shade(c, 0.84), s0 = door ? 0.52 : 0.3;
      for (const s of [-1, 1]) {
        list.push(at(s0, 2, s * (2.25 - s0 / 2), 1, c), at(s0 + 0.16, 0.42, s * (2.25 - s0 / 2), 0.21, shade(c, 0.74), t, 0.1), at(s0 + 0.12, 0.18, s * (2.25 - s0 / 2), 2.06, shade(c, 1.12), t, 0.08));
        list.push(at(0.62, 1.3, s * 1.94, 2.78, two, t, -0.02), at(0.6, 0.86, s * 1.38, 3, c), at(0.62, 0.56, s * 0.8, 3.14, two, t, -0.02));
      }
      list.push(at(1.02, 0.4, 0, 3.22, c));
      this.b.parts(list);
      if (door) this.b.parts([quarter ? [0.56, 0.7, 0.8, x, y + 3.02, z, look.accent, theme.emblem || T.RUNE, { fit: true, glow: 0.12 }] : [0.8, 0.7, 0.56, x, y + 3.02, z, look.accent, theme.emblem || T.RUNE, { fit: true, glow: 0.12 }]]);
    }
    if (door) for (const s of [-1, 1]) D.space.add({ x: quarter ? x + s * 2.1 : x, z: quarter ? z : z + s * 2.1, r: 0.26, top: y + 3 });
  }

  /** Ribben of dekbalken langs het plafond van een kamer. */
  vault(r) {
    const { D, wood } = this, look = this.looks[r.id], cx = D.X(r.x), cz = D.Z(r.y), h = r.base + r.up, d = wood ? min(1.1, r.up * 0.16) : clamp(r.up * 0.2, 0.6, 1.7), c = shade(look.trim, wood ? 1 : 0.8), t = this.theme.trimT, sl = hypot(TS, d), an = Math.atan2(d, TS), list = [];
    const rib = (alongX, v) => {
      const half = (alongX ? r.hw : r.hh) * TS + H, long = 2 * (half - TS), y = h - 0.13;
      list.push(alongX ? [long, 0.3, 0.34, cx, y, v, c, t] : [0.34, 0.3, long, v, y, cz, c, t]);
      for (const s of [-1, 1]) list.push(alongX ? [sl + 0.12, 0.28, 0.32, cx + s * (half - H), h - d / 2 - 0.1, v, c, t, { r: [0, 0, -s * an] }] : [0.32, 0.28, sl + 0.12, v, h - d / 2 - 0.1, cz + s * (half - H), c, t, { r: [s * an, 0, 0] }]);
    };
    for (let i = r.x - r.hw + 1; i <= r.x + r.hw; i++) if (wood ? (i - r.x) % 2 === 0 : i % 3 === 2) rib(false, D.X(i) - H);
    if (!wood) for (let j = r.y - r.hh + 1; j <= r.y + r.hh; j++) if (j % 3 === 2) rib(true, D.Z(j) - H);
    this.b.parts(list);
  }
}
