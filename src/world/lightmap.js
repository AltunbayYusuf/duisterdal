// Licht dat vooraf wordt uitgerekend: elke fakkel schijnt op de vloeren en muren om zich heen, met schaduw achter zuilen
// en onder balkons. Zo kan een kerker vol lichtjes staan zonder dat het spel trager wordt.
import { rgb } from '../gfx/build.js';
import { DEEP, TS } from './dungeonmap.js';

const LEVEL = 1.5, K = 0.62 / Math.PI, { floor, hypot, max, min, round } = Math;

/** Zet het licht van alle vaste lampen in de hoekpunten. builders zijn de bouwdozen; down is hoe diep een afgrond is. */
export function bakeLight(D, builders, lights, down) {
  const m = D.map, { w } = m, layers = builders.flatMap((b) => [b.s, b.f]).filter((l) => l.size);
  for (const l of layers) {
    l.light = new Float32Array(l.size * 3);
    const box = (l.box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
    for (let i = 0; i < l.pos.length; i += 3) for (let c = 0; c < 3; c++) { const v = l.pos[i + c]; if (v < box[c]) box[c] = v; if (v > box[c + 3]) box[c + 3] = v; }
  }
  const lowest = (k) => (m.open[k] === DEEP ? m.y[k] - down : m.y[k]);
  for (const L of lights) {
    const { x: lx, y: ly, z: lz, range: R } = L, col = rgb(L.color).map((v) => v * L.power * K), n = floor(R / TS) + 2, side = 2 * n + 1, ti = round(lx / TS + D.ox), tj = round(lz / TS + D.oy), q0 = floor((ly - R) / LEVEL) - 1, high = floor((ly + R) / LEVEL) + 2 - q0, seen = new Int8Array(side * side * high).fill(-1);
    /** Kan dit licht bij het midden van een tegel op deze hoogte komen? */
    const sees = (i, j, q) => {
      const a = i - ti + n, b = j - tj + n;
      if (a < 0 || b < 0 || a >= side || b >= side || q < 0 || q >= high) return 0;
      const at = (b * side + a) * high + q;
      if (seen[at] >= 0) return seen[at];
      const dx = (i - D.ox) * TS - lx, dy = (q + q0 + 0.5) * LEVEL - ly, dz = (j - D.oy) * TS - lz, steps = max(1, Math.ceil(hypot(dx, dy, dz) / 0.7));
      for (let s = 1; s < steps; s++) {
        const t = s / steps, k = round((lz + dz * t) / TS + D.oy) * w + round((lx + dx * t) / TS + D.ox), y = ly + dy * t;
        if (!m.open[k] || y < lowest(k) - 0.05 || y > m.ceil[k]) return (seen[at] = 0);
      }
      return (seen[at] = 1);
    };
    for (const l of layers) {
      const b = l.box;
      if (lx < b[0] - R || lx > b[3] + R || ly < b[1] - R || ly > b[4] + R || lz < b[2] - R || lz > b[5] + R) continue;
      const { pos, norm, light } = l;
      for (let v = 0; v < pos.length; v += 3) {
        const dx = lx - pos[v], dy = ly - pos[v + 1], dz = lz - pos[v + 2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > R * R) continue;
        const d = max(0.7, Math.sqrt(d2)), nx = norm[v], ny = norm[v + 1], nz = norm[v + 2], face = (dx * nx + dy * ny + dz * nz) / d, lit = max(0, (face + 0.3) / 1.3) + 0.1;
        if (lit < 0.12 && d > 4) continue;
        // Hoeveel van de plekken vlak voor dit punt ziet het licht?
        const px = (pos[v] + nx * 0.4) / TS + D.ox, pz = (pos[v + 2] + nz * 0.4) / TS + D.oy, py = (pos[v + 1] + ny * 0.4) / LEVEL - 0.5, i = floor(px), j = floor(pz), q = floor(py), fx = px - i, fz = pz - j, fy = py - q;
        let sum = 0, all = 0;
        for (let c = 0; c < 8; c++) {
          const a = c & 1, e = (c >> 1) & 1, f = c >> 2, k = (j + e) * w + i + a, g = (a ? fx : 1 - fx) * (e ? fz : 1 - fz) * (f ? fy : 1 - fy);
          if (g < 0.02 || !m.open[k]) continue;
          const y = (q + f + 0.5) * LEVEL;
          if (y < lowest(k) || y > m.ceil[k]) continue;
          all += g;
          sum += g * sees(i + a, j + e, q + f - q0);
        }
        if (!(sum > 0)) continue;
        const far = 1 - (d / R) ** 4, s = (sum / all) * lit * d ** -1.6 * far * far;
        light[v] += col[0] * s; light[v + 1] += col[1] * s; light[v + 2] += col[2] * s;
      }
    }
  }
  // Vlak naast een vlam wordt het fel, maar nooit helemaal wit
  for (const { light } of layers) for (let v = 0; v < light.length; v += 3) { const top = max(light[v], light[v + 1], light[v + 2]); if (top > 0.6) { const f = (0.6 + 0.9 * (1 - Math.exp(-(top - 0.6) / 0.9))) / top; light[v] *= f; light[v + 1] *= f; light[v + 2] *= f; } }
}
