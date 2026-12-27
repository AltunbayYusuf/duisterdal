export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const pick = (list, rng = Math.random) => list[Math.floor(rng() * list.length)];
export const randInt = (a, b, rng = Math.random) => a + Math.floor(rng() * (b - a + 1));
export const rand = (a, b, rng = Math.random) => a + rng() * (b - a);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const angleTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** Punt op een kompashoek (graden, 0 = oost, 90 = noord) en afstand van het dorp. */
export const polar = (deg, r) => ({ x: Math.cos((deg * Math.PI) / 180) * r, z: -Math.sin((deg * Math.PI) / 180) * r });

/** Kiest een sleutel uit { sleutel: gewicht }. */
export function weighted(weights, rng = Math.random) {
  const entries = Object.entries(weights);
  let r = rng() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of entries) if ((r -= w) < 0) return k;
  return entries[entries.length - 1][0];
}

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Vaste reeks toevalsgetallen uit één begingetal. */
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hash = (x, y, s = 1) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Vloeiende ruis tussen 0 en 1. */
export function noise(x, y, seed = 1) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed), c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

/** Ruis in lagen: grove vormen met fijnere details. */
export function fbm(x, y, seed = 1, layers = 3) {
  let sum = 0, amp = 0.5, total = 0;
  for (let i = 0; i < layers; i++) {
    sum += noise(x, y, seed + i * 17) * amp;
    total += amp;
    amp *= 0.5;
    x *= 2.03;
    y *= 2.03;
  }
  return sum / total;
}

export const fmt = (n) => Math.round(n).toLocaleString('nl-BE');
/** Grote getallen kort, voor in het gevecht: 9.500, 12,3k, 137k, 1,24M. */
export function short(n) {
  n = Math.round(n);
  if (Math.abs(n) < 10000) return fmt(n);
  const [v, unit] = Math.abs(n) < 999500 ? [n / 1e3, 'k'] : [n / 1e6, 'M'], digits = Math.abs(v) >= 99.95 ? 0 : unit === 'M' && Math.abs(v) < 9.995 ? 2 : 1;
  return v.toFixed(digits).replace(/\.?0+$/, (z) => (digits ? '' : z)).replace('.', ',') + unit;
}
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
