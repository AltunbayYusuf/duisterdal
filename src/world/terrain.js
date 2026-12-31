// Het landschap: hoogte, gebied en ondergrond per blok van 1 × 1 meter. Zonder 3D, dus ook te gebruiken in tests.
import { ZONES, ZONE_IDS } from '../data/zones.js';
import { MAINLAND, VOLCANO, BRIDGE } from './layout.js';
import { T } from '../gfx/textures.js';
import { clamp, fbm, hash, lerp, noise, smooth } from '../core/util.js';

export const WATER = -0.3;
/** Zo diep is het overal waar een zwevend eiland (`land.float`) ophoudt: daar is alleen lucht. */
export const VOID = -6;
const Z = Object.fromEntries(ZONE_IDS.map((k, i) => [k, i]));
const SECTOR = ZONE_IDS.map((k) => (ZONES[k].deg == null ? null : (ZONES[k].deg * Math.PI) / 180));

/** Vloeiende lijn door de punten, met een punt per meter. */
export function path(pts) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Ruwe hoogte per gebied, nog zonder wegen en meren. */
const HEIGHT = {
  weide: (x, z, r) => 0.6 + (fbm(x * 0.021, z * 0.021, 3, 3) - 0.42) * 11 * smooth(38, 74, r),
  bos: (x, z) => { const n = fbm(x * 0.019, z * 0.019, 11, 4); return 1.2 + n * 11 - 3 + (Math.abs(noise(x * 0.03, z * 0.03, 15) - 0.5) < 0.035 ? -2 : 0); },
  moeras: (x, z) => { const n = fbm(x * 0.045, z * 0.045, 21, 3); return -1.7 + n * 3.9; },
  woestijn: (x, z) => {
    const w = noise(x * 0.012, z * 0.012, 34) * 9;
    const dune = (1 - Math.abs(Math.sin(x * 0.055 + z * 0.03 + w))) * 3.6 + fbm(x * 0.02, z * 0.02, 31, 2) * 3;
    const m = fbm(x * 0.016 + 40, z * 0.016, 37, 2);
    return 0.6 + dune + smooth(0.66, 0.69, m) * 7 + smooth(0.74, 0.77, m) * 6;
  },
  sneeuw: (x, z, r) => {
    const ridge = 1 - Math.min(1, Math.abs(fbm(x * 0.0125, z * 0.0125, 41, 4) - 0.5) * 5.2);
    return 1.5 + smooth(96, 230, r) * 8 + ridge ** 2 * 32 * smooth(120, 215, r) + fbm(x * 0.05, z * 0.05, 43, 2) * 2.5;
  },
  vulkaan: (x, z) => {
    const d = Math.hypot(x - VOLCANO.x, z - VOLCANO.z), k = 1 - d / VOLCANO.r;
    const cone = k > 0 ? (d < 15 ? VOLCANO.h * 0.62 : VOLCANO.h * k ** 1.35 * 1.18) : 0;
    return 1.4 + fbm(x * 0.028, z * 0.028, 51, 3) * 7 + smooth(0.6, 0.63, noise(x * 0.03, z * 0.03, 55)) * 2.5 + cone;
  },
  schaduw: (x, z) => {
    const n = fbm(x * 0.022, z * 0.022, 61, 3), step = Math.floor(n * 7) * 2.6;
    const crack = Math.abs(noise(x * 0.035, z * 0.035, 65) - 0.5) < 0.028 && Math.abs(noise(x * 0.012, z * 0.012, 66) - 0.5) > 0.06 ? -5 : 0;
    return -4 + step + n * 2 + crack;
  },
};
const HF = ZONE_IDS.map((k) => HEIGHT[k]);

/** Hoe ver een plek van een eiland over zee boven water komt: 1 is gewoon land, 0 is open zee. */
const coastOf = (land, x, z, r) => smooth(land.shore + 12, land.shore - 16, (land.outline ? land.outline(x, z, r) : r) + (noise(x * 0.03, z * 0.03, 77) - 0.5) * (land.fray ?? 36));
/** Ruwe hoogte van een eiland over zee, zonder wegen en vlakke stukken. Genoeg voor een tekening op de zeekaart. */
export function rough(land, x, z) {
  if (land.sketch) return land.sketch(x, z);
  if (land.float) return land.height(x, z);
  const r = Math.hypot(x, z), coast = r > land.shore + 36 ? 0 : coastOf(land, x, z, r);
  return coast > 0 ? lerp(-6, land.height(x, z, r), coast) : -6;
}

export class Terrain {
  /** land = de indeling van een eiland uit layout.js; zonder is het Duisterdal zelf. */
  constructor(progress, land = MAINLAND) {
    const n = land.size * land.size;
    this.land = land;
    this.size = land.size;
    this.half = land.size / 2;
    this.edge = land.shore + 16; // verder kun je niet zwemmen
    this.h = new Float32Array(n);
    this.zone = new Uint8Array(n);
    this.surf = new Uint8Array(n);
    this.road = new Float32Array(n);
    this.waterKind = new Uint8Array(n);
    this.deep = land.deep || 0; // hoe diep de zeebodem buiten het land ligt, als je er kunt duiken
    this.low = land.float ? new Float32Array(n).fill(VOID) : null; // de onderkant van een zwevend eiland
    this.build(progress);
  }

  idx(x, z) {
    const { size, half } = this, i = Math.floor(x + half), j = Math.floor(z + half);
    return i < 0 || j < 0 || i >= size || j >= size ? -1 : j * size + i;
  }
  height(x, z) { const i = this.idx(x, z); return i < 0 ? this.deep || -6 : this.h[i]; }
  /** Hoogte van de onderkant; alleen bij zwevende eilanden. */
  lowAt(x, z) { const i = this.idx(x, z); return i < 0 ? VOID : this.low[i]; }
  surface(x, z) { const i = this.idx(x, z); return i < 0 ? T.SAND : this.surf[i]; }
  zoneAt(x, z) { const i = this.idx(x, z); return i < 0 ? this.land.zones[0] : ZONE_IDS[this.zone[i]]; }
  onRoad(x, z) { const i = this.idx(x, z); return i >= 0 && this.road[i] > 0.6; }
  /** Water waar je niet doorheen kunt lopen. Waar je kunt duiken, is dat er niet: daar loop je gewoon over de bodem. */
  depth(x, z) { if (this.deep) return 0; const h = this.height(x, z); return h < WATER ? WATER - h : 0; }

  /** Level van vijanden op deze plek: verder van het dorp is zwaarder. Over zee telt de afstand van de haven tot de kerker. */
  levelAt(x, z) {
    const [lo, hi] = ZONES[this.zoneAt(x, z)].levels, r = Math.hypot(x, z), { height, start, far } = this.land;
    if (height) return Math.round(lerp(lo, hi, clamp((Math.hypot(x - start[0], z - start[1]) - 34) / (far - 60), 0, 1)));
    return this.zoneAt(x, z) === 'weide' ? Math.round(lerp(lo, hi, clamp((r - 40) / 58, 0, 1))) : Math.round(lerp(lo, hi, clamp((r - 105) / 175, 0, 1)));
  }

  build(progress) {
    const { h, zone, surf, road, waterKind, land, size: SIZE, half: HALF } = this, SHORE = land.shore, only = ZONE_IDS.indexOf(land.zones[0]);
    const raw = new Float32Array(SIZE * SIZE), w = new Float32Array(7);

    // 1. Gebieden en ruwe hoogte
    for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
      const x = i - HALF + 0.5, z = j - HALF + 0.5, k = j * SIZE + i, r = Math.hypot(x, z);
      if (r > SHORE + 36) { raw[k] = land.deep || -6; zone[k] = this.zoneOf(x, z, r); continue; }
      if (land.height) {
        // Over zee: één gebied, met een eigen vorm
        if (land.float || land.deep) { zone[k] = only; raw[k] = land.height(x, z, r); continue; }
        const coast = coastOf(land, x, z, r);
        zone[k] = only;
        raw[k] = coast > 0 ? lerp(-6, land.height(x, z, r), coast) : -6;
        if (coast < 0.999 && raw[k] < 2.2) waterKind[k] = 9;
        continue;
      }
      const wob = (noise(x * 0.013, z * 0.013, 71) - 0.5) * 100 + (noise(x * 0.034, z * 0.034, 72) - 0.5) * 30;
      const inner = smooth(114, 88, r + wob * 0.24), a = Math.atan2(-z, x) + wob / Math.max(90, r);
      let sum = 0;
      w[0] = inner;
      for (let q = 1; q < 7; q++) {
        let d = Math.abs(a - SECTOR[q]) % (Math.PI * 2);
        if (d > Math.PI) d = Math.PI * 2 - d;
        const s = smooth(0.68, 0.4, d);
        w[q] = s;
        sum += s;
      }
      let y = 0, best = 0, top = -1;
      for (let q = 0; q < 7; q++) {
        const v = q ? (w[q] / (sum || 1)) * (1 - inner) : inner;
        if (v < 0.004) continue;
        y += HF[q](x, z, r) * v;
        const t = v + (hash(i, j, 73) - 0.5) * 0.22;
        if (t > top) { top = t; best = q; }
      }
      zone[k] = best;
      // Aan de rand zakt het eiland in zee.
      const coast = smooth(SHORE + 12, SHORE - 16, r + (noise(x * 0.03, z * 0.03, 77) - 0.5) * 36);
      raw[k] = lerp(-6, y, coast);
      if (coast < 0.999 && raw[k] < 2.2) waterKind[k] = 9; // onthoudt: strand
    }
    progress?.(0.45);

    // 2. Meren en de rivier
    const lava = new Uint8Array(SIZE * SIZE), ice = new Uint8Array(SIZE * SIZE);
    const disc = (cx, cz, R, f) => {
      for (let j = Math.max(0, Math.floor(cz - R + HALF)); j <= Math.min(SIZE - 1, cz + R + HALF); j++) for (let i = Math.max(0, Math.floor(cx - R + HALF)); i <= Math.min(SIZE - 1, cx + R + HALF); i++) {
        const d = Math.hypot(i - HALF + 0.5 - cx, j - HALF + 0.5 - cz);
        if (d <= R) f(j * SIZE + i, d, i - HALF + 0.5, j - HALF + 0.5);
      }
    };
    const river = !land.river ? [] : path(land.river).map(([x, z], i) => [x + Math.sin(i * 0.09) * 5 * smooth(0, 30, Math.abs(z)), z]);
    for (const [cx, cz] of river) disc(cx, cz, 15, (k, d, x, z) => {
      const half = 4.2 + (noise(x * 0.09, z * 0.09, 81) - 0.5) * 2.4, bed = -1.9 * smooth(half + 1.2, half - 2.6, d) - 0.1;
      const bank = lerp(raw[k], Math.min(raw[k], 0.55), smooth(15, 7, d));
      raw[k] = d < half + 1.2 ? Math.min(bank, bed) : Math.min(raw[k], Math.max(bank, d < 7 ? 0.5 : bank));
    });
    for (const l of land.lakes) {
      const base = l.lava || l.ice ? raw[this.idx(l.x, l.z)] : 0;
      disc(l.x, l.z, l.r + 10, (k, d, x, z) => {
        const q = d + (noise(x * 0.12, z * 0.12, 83) - 0.5) * 5, inside = smooth(l.r + 1, l.r - 5, q);
        if (!l.sea) raw[k] = lerp(raw[k], base + 0.6, smooth(l.r + 10, l.r + 1, d)); // een baai loopt gewoon door in zee
        if (q < l.r) {
          if (l.lava) { raw[k] = base - 0.4; lava[k] = 1; } else if (l.ice) { raw[k] = base; ice[k] = 1; } else raw[k] = Math.min(raw[k], -0.45 - l.d * inside);
        }
      });
    }

    // De vaargeul: een schip moet de haven ook weer uit kunnen
    if (land.fairway) { const [fx, from, to] = land.fairway; for (let fz = from; fz < Math.min(to, HALF - 2); fz += 4) disc(fx + Math.sin(fz * 0.08) * 2, fz, 18, (k, d) => { raw[k] = Math.min(raw[k], lerp(-4.6, 0.9, smooth(9, 18, d))); }); }

    // 3. Vlakke stukken voor dorp, kampen en kerkers
    for (const [x, z, r, b, y] of land.flat) {
      const target = Math.round((y ?? Math.max(land.deep || 0.5, raw[this.idx(x, z)])) * 2) / 2;
      disc(x, z, r + b, (k, d) => {
        const v = smooth(r + b, r, d);
        if (land.float && raw[k] <= VOID) return; // naast het eiland blijft het leeg
        raw[k] = lerp(raw[k], target, v);
        if (d < r + 2) { lava[k] = 0; ice[k] = 0; }
      });
    }

    // 4. Wegen: ze volgen het land, maar zonder steile stukken en nooit onder water.
    const roadH = new Float32Array(SIZE * SIZE);
    for (const def of land.roads) {
      const sway = land.float ? 0 : 1.2, pts = path(def.pts).map(([x, z], i) => [x + Math.sin(i * 0.07) * sway * smooth(40, 60, Math.hypot(x, z)), z + Math.cos(i * 0.06) * sway * smooth(40, 60, Math.hypot(x, z))]).filter(([x, z]) => !land.float || raw[this.idx(x, z)] > VOID);
      if (!pts.length) continue;
      let ys = pts.map(([x, z]) => Math.max(land.deep || 0.5, raw[this.idx(x, z)]));
      const k0 = this.idx(...pts[0]), branch = road[k0] > 0.6; // een zijpad begint op de hoogte van de hoofdweg
      if (branch) ys[0] = roadH[k0];
      for (let t = 0; t < 14; t++) ys = ys.map((v, i) => (i && i < ys.length - 1 ? (ys[Math.max(0, i - 4)] + v * 2 + ys[Math.min(ys.length - 1, i + 4)]) / 4 : v));
      const up = () => { for (let i = 1; i < ys.length; i++) { const v = branch && i < 11 ? 0.05 : 0.42; ys[i] = clamp(ys[i], ys[i - 1] - v, ys[i - 1] + v); } }, down = () => { for (let i = ys.length - 2; i >= 0; i--) ys[i] = clamp(ys[i], ys[i + 1] - 0.42, ys[i + 1] + 0.42); };
      if (branch) { down(); ys[0] = roadH[k0]; up(); } else { up(); down(); }
      const half = def.w || 2.1;
      pts.forEach(([x, z], i) => {
        const by = land.river && Math.abs(z) < 12 ? Math.abs(x - BRIDGE.x) : 99, y = by < BRIDGE.half + 6 ? BRIDGE.y : ys[i];
        if (by < BRIDGE.half - 1.5) return;
        disc(x, z, 10, (k, d, cx, cz) => {
          const e = half + (noise(cx * 0.35, cz * 0.35, 91) - 0.5) * 1.6, v = d < e ? 1 : smooth(10, e, d) * 0.96;
          if (v > road[k]) { road[k] = v; roadH[k] = y; }
        });
      });
    }
    progress?.(0.7);

    // 5. Afronden op halve blokken en de ondergrond kiezen
    for (let k = 0; k < raw.length; k++) {
      let y = raw[k];
      if (land.float && y <= VOID) { h[k] = VOID; road[k] = 0; continue; }
      if (road[k] > 0) { y = lerp(y, roadH[k], road[k]); if (road[k] > 0.5) lava[k] = ice[k] = 0; }
      h[k] = Math.max(land.deep || -6, Math.round(y * 2) / 2);
    }
    if (!land.height) disc(VOLCANO.x, VOLCANO.z, 12.5, (k) => { h[k] = Math.round(VOLCANO.h * 0.6); });
    if (!land.float && !land.deep) for (let t = 0; t < 8 && this.escape(); t++); // wie van een zwevend eiland valt, komt vanzelf weer boven
    if (land.float) for (let j = 0, k = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++, k++) if (h[k] > VOID) this.low[k] = Math.round(Math.min(h[k] - 1, land.under(i - HALF + 0.5, j - HALF + 0.5, h[k])) * 2) / 2;
    for (let j = 1; j < SIZE - 1; j++) for (let i = 1; i < SIZE - 1; i++) {
      const k = j * SIZE + i, y = h[k], x = i - HALF + 0.5, z = j - HALF + 0.5, r = Math.hypot(x, z);
      const drop = land.float ? (o) => (o > VOID ? Math.abs(y - o) : 0) : (o) => Math.abs(y - o), steep = Math.max(drop(h[k - 1]), drop(h[k + 1]), drop(h[k - SIZE]), drop(h[k + SIZE]));
      const n = noise(x * 0.11, z * 0.11, 95), f = hash(i, j, 97), beach = waterKind[k] === 9;
      waterKind[k] = land.mirror && !beach && y > -1 ? 3 : land.liquid || 0; // op de zoutvlakte is ondiep water een spiegel
      let s;
      if (land.height) {
        s = beach && y < 1.6 && land.beach !== undefined ? land.beach : land.surface({ x, z, y, steep, n, f });
        if (lava[k]) s = T.LAVA;
        if (ice[k]) s = T.ICE;
        if (road[k] >= 1 || (road[k] > 0.93 && f > 0.5)) s = land.path ?? T.DIRT;
        surf[k] = s;
        continue;
      }
      switch (ZONE_IDS[zone[k]]) {
        case 'weide': s = y < 0 ? T.SAND : steep > 1.4 ? T.STONE : n > 0.8 ? T.DIRT : T.GRASS; break;
        case 'bos': s = y < 0 ? T.MUD : steep > 1.4 ? T.STONE : n > 0.62 ? T.DIRT : T.GRASS; break;
        case 'moeras': s = y < 0.5 ? T.MUD : n > 0.6 ? T.MUD : T.GRASS; waterKind[k] = 1; break;
        case 'woestijn': s = steep > 1.4 || y > 9.5 ? T.SANDSTONE : T.SAND; break;
        case 'sneeuw': s = steep > 1.4 ? T.STONE : n > 0.86 ? T.ICE : T.SNOW; break;
        case 'vulkaan': {
          const d = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
          s = d < 12.5 ? T.LAVA : n > 0.7 || (d < 40 && f > 0.55) ? T.MAGMA : T.ASH;
          break;
        }
        default: s = n > 0.72 ? T.GRASS : y < -5 ? T.CRYSTAL : T.ASH; waterKind[k] = 2;
      }
      if (beach && y < 1.6 && zone[k] !== Z.vulkaan && zone[k] !== Z.schaduw) s = T.SAND;
      if (lava[k]) s = T.LAVA;
      if (ice[k]) s = T.ICE;
      if (road[k] >= 1 || (road[k] > 0.93 && f > 0.5)) s = r < 40 ? T.COBBLE : zone[k] === Z.sneeuw ? T.STONE : zone[k] === Z.woestijn ? T.SANDSTONE : zone[k] === Z.vulkaan || zone[k] === Z.schaduw ? T.COBBLE : T.DIRT;
      if (r < 9.5 + n * 1.5) s = T.COBBLE;
      surf[k] = s;
    }
    // 6. Voetpaden: alleen een andere kleur, de grond blijft zoals ze is
    if (land.harbour.trail) for (const [x, z] of path(land.harbour.trail)) disc(x, z, 1.5, (k, d, cx, cz) => { if (h[k] >= 0 && d < 1.1 + noise(cx, cz, 98) * 0.6 && surf[k] !== T.COBBLE) { surf[k] = T.DIRT; road[k] = 1; } });
    progress?.(1);
  }

  /** Gebied puur op richting en afstand; genoeg voor de zee. */
  zoneOf(x, z, r) {
    if (this.land.height) return ZONE_IDS.indexOf(this.land.zones[0]);
    if (r < 100) return 0;
    const a = Math.atan2(-z, x);
    let best = 1, bd = 9;
    for (let q = 1; q < 7; q++) {
      let d = Math.abs(a - SECTOR[q]) % (Math.PI * 2);
      if (d > Math.PI) d = Math.PI * 2 - d;
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  /**
   * Je mag nergens vast komen te zitten. Zoekt kuilen waar je wel in valt maar niet uit klimt, en legt van de bodem
   * een schuin pad naar de laagste rand. Geeft terug of er iets te doen was.
   */
  escape() {
    const { h, size: SIZE, land } = this, n = SIZE * SIZE, D = [1, -1, SIZE, -SIZE], home = this.idx(land.start[0], land.start[1] + 3);
    const deep = (k) => h[k] < WATER - 1.1, at = (k) => (deep(k) ? Math.max(h[k], WATER - 1.05) : h[k]);
    const climb = (from, to) => at(to) - at(from) <= (deep(from) ? 2.3 : 1.55); // zwemmend trek je je hoger op dan je springt
    const inside = (k) => k > SIZE && k < n - SIZE;
    const flood = (ok) => {
      const seen = new Uint8Array(n), q = [home];
      seen[home] = 1;
      for (let a = 0; a < q.length; a++) for (const d of D) { const t = q[a] + d; if (inside(t) && !seen[t] && ok(q[a], t)) { seen[t] = 1; q.push(t); } }
      return seen;
    };
    const into = flood((a, b) => climb(a, b)), back = flood((a, b) => climb(b, a));
    const done = new Uint8Array(n), from = new Map();
    let found = false;
    for (let s = 0; s < n; s++) {
      if (!into[s] || back[s] || done[s]) continue;
      found = true;
      const pit = [s];
      let start = -1, rim = 1e9;
      done[s] = 1;
      for (let a = 0; a < pit.length; a++) for (const d of D) {
        const t = pit[a] + d;
        if (back[t]) { if (h[t] - h[pit[a]] < rim) { rim = h[t] - h[pit[a]]; start = pit[a]; from.set(start, h[t]); } } else if (into[t] && !done[t]) { done[t] = 1; pit.push(t); }
      }
      if (start < 0) continue;
      // Vanaf de rand omlaag tot het pad de bodem raakt.
      const top = from.get(start) - 1, seen = new Map([[start, null]]), q = [[start, 0]];
      for (let a = 0; a < q.length; a++) {
        const [k, i] = q[a], y = top - i * 0.5;
        if (h[k] >= y || a === q.length - 1) {
          for (let c = k, m = i; c !== null; c = seen.get(c), m--) for (const e of [0, ...D]) if (into[c + e] && !back[c + e]) h[c + e] = Math.max(h[c + e], top - m * 0.5);
          break;
        }
        for (const d of D) { const t = k + d; if (into[t] && !back[t] && !seen.has(t)) { seen.set(t, k); q.push([t, i + 1]); } }
      }
    }
    return found;
  }
}
