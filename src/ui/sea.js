// De zeekaart van kapitein Mare: oud papier, de eilanden die je kunt bereiken, en mist over de rest.
import { HOME, ISLE, ISLES } from '../isles/index.js';
import { LANDS } from '../world/layout.js';
import { WATER, rough } from '../world/terrain.js';
import { ZONES } from '../data/zones.js';
import { canSail } from '../game/lands.js';
import { label } from './map.js';
import { clamp, hash, noise, smooth } from '../core/util.js';

// De kaart wordt klein getekend en daarna vergroot, dan zie je mooie grove beeldpunten.
const W = 280, H = 206, METERS = 11;
/** Hier liggen de eilanden die nog niemand teruggevonden heeft. */
const MIST = [[0.83, 0.47], [0.61, 0.3], [0.86, 0.15], [0.43, 0.83], [0.13, 0.8], [0.36, 0.13]];
/** Waar een eiland op de kaart ligt, van 0 tot 1. */
export const spotOf = (id) => ISLE[id]?.chart.pos || [0.24, 0.46];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Hoogte en kleur van een plek op een eiland. */
function ground(g, id, x, z) {
  if (id === HOME) { const t = g.main.terrain; return [t.height(x, z), ZONES[t.zoneAt(x, z)].map]; }
  return [rough(LANDS[id], x, z), ZONES[id].map];
}
function island(img, g, id, dim) {
  const [px, py] = spotOf(id), cx = Math.round(px * W), cy = Math.round(py * H), R = Math.ceil((LANDS[id].size / 2 - 8) / METERS), at = (i, j) => ground(g, id, (i + 0.5) * METERS, (j + 0.5) * METERS);
  const land = (i, j) => at(i, j)[0] > WATER;
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const [h, color] = at(i, j), o = ((cy + j) * W + cx + i) * 4, edge = h <= WATER && (land(i + 1, j) || land(i - 1, j) || land(i, j + 1) || land(i, j - 1));
    if (h <= WATER && !edge) continue;
    const c = edge ? [74, 50, 38] : rgb(color), k = edge ? 1 : 0.9 + clamp((h - at(i - 1, j - 1)[0]) * 0.1, -0.24, 0.24) + hash(i, j, 5) * 0.08;
    for (let q = 0; q < 3; q++) img.data[o + q] = edge ? c[q] : (c[q] * 0.78 + [226, 204, 158][q] * 0.22) * k * (dim ? 0.8 : 1);
  }
}

/** Papier, zee, eilanden en mist, zonder letters. */
function paint(g) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), img = x.createImageData(W, H), { p } = g;
  c.width = W; c.height = H;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = (j * W + i) * 4, edge = Math.min(i, j, W - 1 - i, H - 1 - j), paper = edge < 7 + noise(i * 0.16, j * 0.16, 3) * 5, n = noise(i * 0.05, j * 0.05, 4) * 0.16 + hash(i, j, 6) * 0.06, stain = 1 - smooth(16, 0, edge) * 0.28;
    // Golfjes: korte streepjes inkt, in rijen
    const row = j % 9, wave = !paper && row < 2 && hash(Math.floor((i + (j % 18 > 8 ? 9 : 0)) / 14), Math.floor(j / 9), 8) > 0.62 && (i + (j % 18 > 8 ? 9 : 0)) % 14 < 7 && ((i % 7 < 2 || i % 7 > 4) ? row === 1 : row === 0);
    const base = paper ? [226, 204, 158] : wave ? [104, 146, 148] : [156, 190, 180];
    for (let q = 0; q < 3; q++) img.data[o + q] = base[q] * (0.9 + n) * stain;
    img.data[o + 3] = 255;
  }
  for (const id of [HOME, ...ISLES.map((i) => i.id)]) if (canSail(p, id)) island(img, g, id);
  // Mist: waar nog niemand geweest is
  const mist = [...MIST, ...ISLES.filter((i) => !canSail(p, i.id)).map((i) => i.chart.pos)];
  for (const [a, b] of mist) for (let j = -17; j <= 17; j++) for (let i = -24; i <= 24; i++) {
    const X = Math.round(a * W) + i, Y = Math.round(b * H) + j;
    if (X < 2 || Y < 2 || X >= W - 2 || Y >= H - 2) continue;
    const d = Math.hypot(i / 24, j / 17) + (noise(X * 0.13, Y * 0.13, 11) - 0.5) * 0.7, v = Math.floor(smooth(1, 0.35, d) * 4) / 4 * 0.86, o = (Y * W + X) * 4;
    for (let q = 0; q < 3; q++) img.data[o + q] = img.data[o + q] * (1 - v) + [240, 236, 226][q] * v;
  }
  x.putImageData(img, 0, 0);
  // Een zeeslang, omdat er op elke zeekaart eentje hoort
  x.fillStyle = '#4a3226';
  for (const [a, b, w, h] of [[176, 176, 3, 9], [174, 173, 7, 4], [172, 175, 3, 2], [184, 182, 3, 4], [185, 179, 8, 3], [192, 182, 3, 4], [200, 183, 3, 3], [201, 181, 7, 3], [207, 183, 3, 3], [215, 183, 4, 2], [218, 180, 2, 4]]) x.fillRect(a, b, w, h);
  x.fillStyle = '#e8d6a6'; x.fillRect(176, 174, 1, 1);
  return c;
}

const TINY = [[0, -6, 1, 9], [-6, 3, 13, 1], [-5, 4, 11, 1], [-4, 5, 9, 1], [1, -5, 4, 1], [1, -4, 5, 1], [1, -3, 5, 1], [1, -2, 6, 1], [1, -1, 6, 1], [1, 0, 6, 1], [-4, -3, 3, 1], [-5, -2, 4, 1], [-5, -1, 4, 1], [-5, 0, 4, 1]];
/** Het scheepje als plaatje, voor op de kaart en tijdens het varen. */
export function shipIcon() {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 17; c.height = 14;
  for (const [i, [a, b, w, h]] of TINY.entries()) for (const [k, color] of [[1, '#3a2418'], [0, i < 1 ? '#5a3a20' : i < 4 ? '#8a5428' : '#fff6e0']]) { x.globalCompositeOperation = k ? 'destination-over' : 'source-over'; x.fillStyle = color; x.fillRect(8 + a - k, 7 + b - k, w + 2 * k, h + 2 * k); }
  x.globalCompositeOperation = 'source-over';
  x.fillStyle = '#c23a2e'; x.fillRect(9, 0, 3, 1);
  return c;
}

/** Tekent de kaart op een canvas van `width` beeldpunten breed. moving = het schip vaart zelf, dus staat het niet stil op de kaart. */
export function drawSea(canvas, g, width, { moving = false, to } = {}) {
  const { p } = g, k = width / W, x = canvas.getContext('2d'), here = g.world.land.id, u = clamp(width / 760, 0.62, 1.6);
  canvas.width = Math.round(W * k);
  canvas.height = Math.round(H * k);
  x.imageSmoothingEnabled = false;
  x.drawImage(paint(g), 0, 0, canvas.width, canvas.height);
  const at = (id) => { const [a, b] = spotOf(id); return [a * canvas.width, b * canvas.height]; };
  // De routes: van Duisterdal naar elk eiland waar je heen kunt
  x.strokeStyle = '#9a3a24';
  x.lineWidth = 3 * u;
  x.setLineDash([9 * u, 8 * u]);
  for (const { id } of ISLES) if (canSail(p, id)) { const [a, b] = at(HOME), [c, d] = at(id), len = Math.hypot(c - a, d - b), s = (LANDS[HOME].shore / METERS + 3) * k / len, e = 1 - (LANDS[id].shore / METERS + 3) * k / len; x.globalAlpha = !to || to === id || here === id ? 1 : 0.4; x.beginPath(); x.moveTo(a + (c - a) * s, b + (d - b) * s); x.lineTo(a + (c - a) * e, b + (d - b) * e); x.stroke(); }
  x.setLineDash([]);
  x.globalAlpha = 1;
  for (const [a, b] of MIST) label(x, '?', a * canvas.width, b * canvas.height + 9 * u, 34 * u, '#d8cfc0');
  for (const id of [HOME, ...ISLES.map((i) => i.id)]) {
    if (!canSail(p, id)) { const [a, b] = at(id); label(x, '?', a, b + 9 * u, 34 * u, '#d8cfc0'); continue; }
    const [a, b] = at(id), r = (LANDS[id].shore / METERS) * k, low = id !== HOME && p.level < ZONES[id].levels[0] - 1;
    if (p.vuren.includes(id)) { x.fillStyle = '#ffb02e'; x.fillRect(a - 4 * u, b - 9 * u, 8 * u, 14 * u); x.fillStyle = '#fff3b0'; x.fillRect(a - 2 * u, b - 3 * u, 4 * u, 8 * u); }
    label(x, LANDS[id].name, a, b + r + 20 * u, 30 * u, '#fff6e0');
    label(x, id === HOME ? 'level 1 tot 32' : `level ${ZONES[id].levels[0]} tot ${ZONES[id].dungeon.bossLevel}`, a, b + r + 40 * u, 21 * u, low ? '#ff9a86' : '#d8e8c8');
  }
  if (!moving) { const [a, b] = at(here), s = shipIcon(), q = 2.2 * k; x.drawImage(s, a - (s.width * q) / 2, b - (LANDS[here].shore / METERS) * k - s.height * q * 0.6, s.width * q, s.height * q); }
}
/** Het eiland waar je op klikt, of null. */
export function isleAt(g, a, b) {
  return [HOME, ...ISLES.map((i) => i.id)].find((id) => { const [px, py] = spotOf(id); return canSail(g.p, id) && Math.hypot((a - px) * W, (b - py) * H) < LANDS[id].shore / METERS + 6; }) || null;
}
