// Bouwwerken van Het Einde: papier, potloden, en alles wat er verder op een bureau ligt. Wat beweegt of van ver te zien moet
// zijn, staat in world/paperwork.js en komt hier in `moving`. Alles kijkt naar +z.
import { T } from '../gfx/textures.js';
import { shade } from '../gfx/build.js';
import { letters } from '../gfx/letters.js';
import { rand } from '../core/util.js';
import { CRAYON, hex, pencil } from '../world/props_einde.js';
import { bar, oct } from './zout_sites.js';
import { turned } from './diep_sites.js';

const { cos, sin, PI } = Math, free = { c: 0 }, glow = (g, o) => ({ glow: g, c: 0, ...o });
export const PAPER = '#fbf6ea', INK = '#1c1a2c', LEAD = '#8a8894', DESK = '#b07a48', STEEL = '#b8c4d4', PINK = '#ff9ab8', RED = '#e8303a', YELLOW = '#ffc81e', BLUE = '#2f6ae8', GREEN = '#5ab848', CARD = '#f4ecd6';
/** De twaalf ribben van een doos, met inkt getrokken. */
const edges = (w, h, d, x, y, z, k = 0.1, c = INK) => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [[w + k, k, k, x, y + (a * h) / 2, z + (b * d) / 2, c, T.PLAIN, free], [k, h + k, k, x + (a * w) / 2, y, z + (b * d) / 2, c, T.PLAIN, free], [k, k, d + k, x + (a * w) / 2, y + (b * h) / 2, z, c, T.PLAIN, free]]));
/** Een geschetst huis. kind: 'heel', 'lijn' (alleen de lijnen) of 'gevel' (alleen de voorkant, met een stokje erachter). */
function huis(s, q, x, z, w, d, h, { kind = 'heel', roof = RED } = {}) {
  const F = d / 2, p = [], line = (a, b, y, x0, z0 = F + 0.05) => p.push([a, b, 0.08, x0, y, z0, INK, T.PLAIN, free]);
  if (kind === 'lijn') { p.push(...edges(w, h, d, 0, h / 2, 0, 0.16)); for (const k of [-1, 1]) for (const b of [-F, F]) p.push([0.16, 2.4, 0.16, k * w * 0.27, h + 0.85, b, INK, T.PLAIN, { r: [0, 0, k * 0.72], c: 0 }]); p.push([0.16, 0.16, d, 0, h + 1.72, 0, INK, T.PLAIN, free], [1.1, 0.14, 0.14, 0, 2.05, F, INK, T.PLAIN, free], [0.14, 2, 0.14, -0.55, 1, F, INK, T.PLAIN, free], [0.14, 2, 0.14, 0.55, 1, F, INK, T.PLAIN, free]); return turned(s, q, x, z, p); }
  const D = kind === 'gevel' ? 0.3 : d, Z = kind === 'gevel' ? F - 0.15 : 0;
  p.push([w, h, D, 0, h / 2, Z, PAPER, T.PAPER], ...edges(w, h, D, 0, h / 2, Z));
  for (let i = 0; i < 5; i++) { const k = 1.06 - i * 0.22; p.push([w * k, 0.42, D + (kind === 'gevel' ? 0 : 0.4), 0, h + 0.2 + i * 0.42, Z, i % 2 ? roof : shade(roof, 0.92), T.PAPER, free]); }
  if (kind === 'gevel') { bar(s, [x, h * 0.8, z], [x, 0.1, z - 2], 0.2, DESK, T.PLANK); p.push([0.5, 0.2, 2.4, 0, 0.1, F - 1.4, DESK, T.PLANK]); } else { p.push([0.7, 1.6, 0.7, w * 0.28, h + 1.7, 0, CARD, T.PAPER, free]); for (let i = 0; i < 5; i++) { const a = i * 1.5; p.push([0.6, 0.1, 0.1, w * 0.28 + sin(a) * 0.3, h + 2.7 + i * 0.36, cos(a) * 0.2, LEAD, T.PLAIN, { r: [0, 0, a], c: 0, sway: 0.6 }]); } }
  p.push([1.1, 2, 0.1, 0, 1, F + 0.02, '#f0e2c0', T.PLANK, free]); line(1.3, 0.1, 2.05, 0); line(0.1, 2.05, 1, -0.6); line(0.1, 2.05, 1, 0.6); p.push([0.13, 0.13, 0.1, 0.36, 1, F + 0.1, INK, T.PLAIN, free]);
  for (const k of w > 3.6 ? [-1, 1] : []) { p.push([0.9, 0.9, 0.08, k * w * 0.33, 1.75, F + 0.02, '#ffe89a', T.PLAIN, glow(0.5)]); line(1.06, 0.1, 2.24, k * w * 0.33); line(1.06, 0.1, 1.26, k * w * 0.33); line(0.1, 1, 1.75, k * w * 0.33 - 0.5); line(0.1, 1, 1.75, k * w * 0.33 + 0.5); line(0.07, 0.96, 1.75, k * w * 0.33); line(0.96, 0.07, 1.75, k * w * 0.33); }
  return turned(s, q, x, z, p);
}
/** Een geel plakbriefje zo groot als een deur, met krabbels erop. */
const geel = (x, y, z, k = 1, c = '#ffe45a') => [[1.8 * k, 1.8 * k, 0.08, x, y, z, c, T.PLAIN, free], [1.8 * k, 0.4 * k, 0.09, x, y + 0.7 * k, z, shade(c, 0.94), T.PLAIN, free], ...[0, 1, 2].map((i) => [(1.3 - i * 0.24) * k, 0.08, 0.1, x - 0.1 * k * i, y + (0.25 - i * 0.32) * k, z + 0.03, INK, T.PLAIN, free])];
/** Een boek dat plat ligt, met de rug naar -z. */
const boek = (w, h, d, x, y, z, c, a = 0) => { const o = { r: [0, a, 0] }, q = { ...o, c: 0 }; return [[w, h, d, x, y + h / 2, z, c, T.CLOTH, o], [w - 0.24, h * 0.72, d + 0.06, x + sin(a) * 0.1, y + h / 2, z + cos(a) * 0.1, '#f6f0de', T.PAPER, q], [w + 0.05, 0.1, d + 0.05, x, y + h * 0.94, z, shade(c, 0.8), T.CLOTH, q], [w + 0.05, 0.1, d + 0.05, x, y + h * 0.06, z, shade(c, 0.8), T.CLOTH, q]]; };
const ring = (s, type, n, R, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 2 * PI + rand(-0.2, 0.2, s.rng); s.put(type, sin(a) * R, cos(a) * R, { s: rand(0.85, 1.2, s.rng) }); } return s; };

export const SITES = {
  /** Het Kladblok: een dorp dat nooit is afgemaakt. */
  kladblok(s) {
    for (let i = -6; i <= 6; i++) { s.box(0.3, 1.9, 0.3, i * 1.9, 0.9, -13.2, STEEL, T.METAL).box(0.3, 0.3, 1.5, i * 1.9, 1.8, -13.8, STEEL, T.METAL, free).box(0.7, 0.06, 0.7, i * 1.9, 0.04, -12.6, INK, T.PLAIN, free); }
    huis(s, 1, -10, 3.4, 5, 4.4, 3); huis(s, 3, 10, 4, 4.8, 4.2, 3.4, { roof: BLUE }); huis(s, 0, -6.4, -8, 4.6, 4, 2.8, { kind: 'gevel', roof: YELLOW }); huis(s, 0, 7, -8.4, 5, 4, 3, { kind: 'lijn' });
    // De fontein: iemand is bij de helft gestopt
    for (let i = 0; i < 3; i++) oct(s, 2.7 - i * 0.7, 0.42, i * 0.42, i % 2 ? CARD : PAPER, T.PAPER, i ? free : undefined, 0, -3.4); s.box(0.9, 1.9, 0.45, 0, 2.2, -3.62, PAPER, T.PAPER).all(edges(0.9, 1.9, 0.9, 0, 2.2, -3.4, 0.08)); for (let i = 0; i < 4; i++) s.box(0.5, 0.09, 0.09, 0.5 + i * 0.36, 3.2 - i * i * 0.2, -3.3, BLUE, T.PLAIN, { r: [0, 0, -0.3 - i * 0.3], c: 0 });
    for (const [x, z, c, a] of [[-4.4, 9.6, '#ffe45a', 0.3], [4.8, 9.8, '#ff9ac8', -0.34]]) { s.box(0.2, 2.2, 0.2, x, 1.1, z, DESK, T.PLANK); s.all(geel(x, 2.4, z + 0.16, 0.9, c)); }
    s.all(letters('LATER AF', { size: 1.1, depth: 0.16, color: INK, y: 4.6, z: -13 })).box(9.4, 0.12, 0.12, 0, 4.4, -13, INK, T.PLAIN, free); for (const k of [-1, 1]) s.box(0.16, 4.6, 0.16, k * 4.6, 2.3, -13, INK, T.PLAIN);
    s.moving.push({ kind: 'briefje', i: 0, x: 3.4, y: 0, z: 2.6, rot: -0.5 });
    ring(s, 'bloempje', 7, 5.4, 0.4); ring(s, 'streepjes', 8, 11.6);
    return s.lamp(-3.6, 4.6).lamp(3.6, -5.6).chest(8.6, -4.4, -0.6).put('schetsboom', -12.4, -4.6).put('schetsboom', 12.6, -1.6, { v: 1 }).put('letter', -2.4, 12.4, { v: 1 }).put('prop', 3, -10.4).put('clip', 6.4, 7.4);
  },
  /** Potloden zo hoog als een kerk. Eén ervan is omgevallen, en in het midden staat de slijper. */
  potlodenbos(s) {
    [[-8.6, -7, 0.95, 10.5, 0], [-3.4, -10.4, 0.8, 8, 2], [4, -10, 1, 12, 4], [9.6, -6, 0.85, 9, 7], [11, 1.6, 0.9, 7.4, 3], [-11.4, 0.4, 0.9, 12.6, 5], [-9.4, 7.8, 0.8, 7.8, 6], [9.8, 9, 0.75, 8.6, 1]].forEach(([x, z, R, h, i]) => s.all(pencil(R, h, CRAYON[i], x, z)).box(R * 1.6, 0.5, 0.06, x, h * 0.62, z + R * 1.0, '#e8c84a', T.METAL, free));
    // De puntenslijper, zo groot als een schuur
    s.box(5.6, 3.2, 3.6, 0, 1.6, -2.6, STEEL, T.METAL).box(5.8, 0.3, 3.8, 0, 3.2, -2.6, shade(STEEL, 0.8), T.METAL, free).box(2.4, 2.4, 0.2, -0.7, 1.7, -0.76, INK, T.PLAIN, free).box(4.6, 0.16, 1.9, 0.5, 3.6, -2.2, '#e4ecf4', T.METAL, { r: [0.34, 0, 0], c: 0 }).box(0.5, 0.3, 0.5, 1.6, 3.9, -2, YELLOW, T.METAL, free);
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) s.box(0.14, 3, 0.3, k * 2.84, 1.6, -3.9 + i * 0.86, shade(STEEL, 0.7), T.METAL, free);
    for (let i = 0; i < 16; i++) { const a = i * 0.5, R = 1.5 - i * 0.03, x = 0.6 + sin(a) * R + i * 0.12, z = 1.8 + cos(a) * R * 0.8; s.box(1, 0.8, 0.1, x, 0.5 + i * 0.1, z, '#e8c490', T.PLANK, { r: [0.3, a, 0], c: 0 }).box(1, 0.16, 0.12, x, 0.92 + i * 0.1, z, CRAYON[4], T.PLAIN, { r: [0.3, a, 0], c: 0 }); }
    // Het omgevallen potlood: een brug naar het dak van de slijper
    bar(s, [-9.4, 0.1, 3.4], [-1.6, 3.1, -1.8], 1.3, CRAYON[2], T.PLAIN);
    for (let i = -1; i < 9; i++) { const t = (i + 0.5) / 9; s.box(1.36, 0.34, 1.16, -9.4 + 7.8 * t, i < 0 ? 0.28 : 0.62 + 3 * t, 3.4 - 5.2 * t, i % 2 ? shade(CRAYON[2], 0.86) : '#f4ead0', T.PLAIN, { r: [0, 2.16, 0] }); } // kerven, daar kun je op staan
    s.moving.push({ kind: 'kleurpotlood', i: 1, x: 4.6, y: 0, z: 5.6 });
    ring(s, 'krul', 9, 6.4); ring(s, 'potlood', 6, 12.4, 0.5);
    return s.chest(1.2, -3, 0, 3.4).lamp(-3.4, 5.6);
  },
  /** Een pot inkt, op zijn kant. Hier komt de zee vandaan. */
  inktpot(s) {
    const L = '#6a86b8', x0 = -1.5;
    for (let i = 0; i < 3; i++) s.box(9.6, 7.4 - i * 1.5, 7.4 - (i ? 0 : 1.6) + i * 0.4, x0, 3.7, -2, i ? shade(L, 1.06) : L, T.PLAIN, { ...(i ? free : {}) });
    s.box(2.6, 4.4, 4.4, x0 + 6, 3.4, -2, INK, T.PLAIN).box(0.7, 5.2, 5.2, x0 + 7, 3.4, -2, '#c8a04a', T.METAL, free).box(3.2, 3.4, 0.2, x0 - 0.6, 3.8, 2.02, PAPER, T.PAPER, free); s.all(letters('INKT', { size: 1.1, depth: 0.1, x: x0 - 0.6, y: 3.6, z: 2.16 })).box(2.4, 0.1, 0.1, x0 - 0.6, 2.9, 2.16, INK, T.PLAIN, free);
    s.box(2, 1.4, 1.8, 8.6, 0.7, 5.6, '#c8905a', T.CLOTH, { r: [0, 0.5, 0] }).box(2.2, 0.4, 2, 8.6, 1.5, 5.6, '#a87848', T.CLOTH, { r: [0, 0.5, 0], c: 0 });
    // De inkt loopt eruit, zo de zee in
    for (let i = 0; i < 9; i++) s.box(3.4 + (i % 3) * 0.8, 0.08, 2.6 + (i % 2), 6.6 + (i % 2) * 0.7, 0.05 + (i % 2) * 0.01, -2.4 - i * 1.5, '#23284e', T.WATER, free); s.box(1.6, 2.4, 2.2, 6.7, 1.1, -2, '#23284e', T.WATER, { c: 0 }).box(5.4, 0.1, 5, 6.4, 0.06, -1.6, '#23284e', T.WATER, free);
    s.box(0.2, 2.4, 0.2, 2.4, 1.2, 7.4, DESK, T.PLANK).box(3.6, 1.3, 0.14, 2.4, 2.4, 7.4, CARD, T.PAPER, free).all(letters('NIET OPDWEILEN', { size: 0.26, depth: 0.05, x: 2.4, y: 2.4, z: 7.5 })).all(letters('DIT IS DE ZEE', { size: 0.26, depth: 0.05, x: 2.4, y: 1.98, z: 7.5 }));
    ring(s, 'prop', 5, 9.6, 0.3); ring(s, 'inktpotje', 3, 8, 2.6);
    return s.chest(-7.6, 5.4, 0.7).lamp(-4.4, 6.4);
  },
  /** Een kop koffie van negen meter. Langs de buitenkant loopt een trap van speculoos naar de rand. */
  koffie(s) {
    const R = 5.4, H = 8.6, N = 16;
    oct(s, 8.4, 0.5, 0, PAPER, T.PLAIN); oct(s, 8.8, 0.2, 0.42, BLUE, T.PLAIN, free); oct(s, 5, 0.2, 0.5, PAPER, T.PLAIN, free);
    for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI, c = i % 2 ? '#fffaf0' : PAPER; s.box(2.2, H, 0.5, sin(a) * R, 0.5 + H / 2, cos(a) * R, c, T.PLAIN, { r: [0, a, 0] }).box(2.26, 0.5, 0.56, sin(a) * R, H - 0.6, cos(a) * R, BLUE, T.PLAIN, { r: [0, a, 0], c: 0 }).box(2.26, 0.2, 0.62, sin(a) * R, H + 0.5, cos(a) * R, BLUE, T.PLAIN, { r: [0, a, 0], c: 0 }); if (i % 4 === 1) s.box(0.9, 0.9, 0.1, sin(a) * (R + 0.28), 4.6, cos(a) * (R + 0.28), RED, T.PLAIN, { r: [0, a, PI / 4], c: 0 }); }
    oct(s, R - 0.2, H - 1.6, 0.5, '#4a2a16', T.PLAIN); oct(s, R - 0.3, 0.12, H - 1.1, '#6a4020', T.CAP, free); for (let i = 0; i < 9; i++) { const a = i * 0.7; s.box(1.1, 0.05, 0.3, sin(a) * (1 + i * 0.26), H - 0.95, cos(a) * (1 + i * 0.26), '#e8d0a8', T.PLAIN, { r: [0, a, 0], c: 0 }); }
    // Het oor
    for (const [y, l] of [[6.8, 3], [3.2, 2.4]]) s.box(l, 0.8, 0.9, -R - l / 2 + 0.2, y, 0, PAPER, T.PLAIN); s.box(0.8, 4.2, 0.9, -R - 2.4, 5, 0, PAPER, T.PLAIN);
    // Speculoos en suikerklontjes, van de schotel naar de rand
    for (let i = 0; i < 17; i++) { const a = 0.5 + i * 0.27, q = R + 1.5; s.box(1.9, 0.34, 1.5, sin(a) * q, 0.9 + i * 0.5, cos(a) * q, i % 2 ? '#b8743a' : '#c8844a', T.CAP, { r: [0, a, 0] }).box(1.5, 0.06, 1.1, sin(a) * q, 1.1 + i * 0.5, cos(a) * q, '#d89a5a', T.CAP, { r: [0, a, 0], c: 0 }); if (i > 2) s.box(0.3, 0.8 + i * 0.5, 0.3, sin(a) * q, 0.5 + i * 0.25, cos(a) * q, '#d8e0ea', T.METAL, free); }
    for (const [x, z, a] of [[6.4, 5.4, 0.3], [7.4, 4, 1], [6.6, 4.6, 0.7]]) s.box(1, 1, 1, x, 0.9 + (a === 0.7 ? 1 : 0), z, '#ffffff', T.SNOW, { r: [0, a, 0] });
    s.smoke.push([-1.4, H + 0.6, 0], [1.6, H + 0.6, -1]);
    s.moving.push({ kind: 'slok', x: 0, y: H - 1, z: 0 }, { kind: 'briefje', i: 6, x: 5.2, y: 0.5, z: 7, rot: 0.6 });
    return s.chest(1.6, -2.4, 0.4, H - 0.98).box(0.5, 0.2, 6, -6.2, 0.85, 4.6, STEEL, T.METAL, { r: [0, 0.6, 0] }).box(1.5, 0.24, 2.2, -4.4, 0.86, 7.4, STEEL, T.METAL, { r: [0, 0.6, 0], c: 0 });
  },
  /** De Vouwwerf: hier wordt alles van één vel gevouwen. */
  vouwwerf(s) {
    const c = CARD;
    // De startbaan: drie dozen op elkaar, met een trap ertegen
    for (let i = 0; i < 3; i++) s.box(6.4 - i * 1.2, 1.5, 5 - i * 0.8, 0, 0.75 + i * 1.5, -5.6, i % 2 ? '#d8b07a' : '#c89a62', T.PAPER).box(0.7, 1.5, 0.06, 0, 0.75 + i * 1.5, -3.08 - i * 0.4, '#e8c890', T.PLAIN, free);
    for (let i = 0; i < 9; i++) s.box(1.7, 0.5 * (i + 1), 0.8, 4.4, 0.25 * (i + 1), 1.2 - i * 0.8, i % 2 ? c : PAPER, T.PAPER); s.box(3.2, 0.3, 1.9, 3, 4.35, -5.6, c, T.PAPER).all(edges(3.2, 0.3, 1.9, 3, 4.35, -5.6, 0.07));
    s.box(9, 0.2, 5, 0, 4.6, -5.6, PAPER, T.PAPER); for (let i = 0; i < 4; i++) s.box(1, 0.04, 0.2, -3 + i * 2, 4.73, -5.6, RED, T.PLAIN, free);
    // Een vouwtafel met een bootje in vier stappen
    s.box(7, 0.2, 2, -4.4, 1, 3.4, DESK, T.PLANK); for (const x of [-7.4, -1.4]) s.box(0.3, 1, 1.6, x, 0.5, 3.4, shade(DESK, 0.8), T.PLANK); s.box(1.2, 0.05, 0.9, -7, 1.14, 3.4, PAPER, T.PAPER, free).box(1, 0.06, 0.7, -5.4, 1.14, 3.4, PAPER, T.PAPER, { r: [0, 0.8, 0], c: 0 }).box(0.8, 0.7, 0.1, -3.9, 1.4, 3.4, PAPER, T.PAPER, { r: [0.4, 0, 0.8], c: 0 });
    const boot = (x, y, z, k, a, col = PAPER) => { for (const q of [-1, 1]) s.box(2.4 * k, 0.7 * k, 0.08, x + cos(a) * q * 0.1, y + 0.4 * k, z, col, T.PAPER, { r: [q * 0.34, a, 0], c: 0 }); s.box(1.1 * k, 1.1 * k, 0.08, x, y + 0.9 * k, z, col, T.PAPER, { r: [0, a, PI / 4], c: 0 }); };
    boot(-2.3, 1.1, 3.4, 0.5, 0); boot(6, 0, 5.8, 1.7, 0.6); boot(-8, 0, -1.6, 1.2, -0.7, '#ffe45a');
    // Een hoedje, en een rij kraanvogels aan een draad
    s.box(1.8, 0.9, 0.1, 7.6, 0.6, -0.6, PAPER, T.PAPER, { r: [0.3, 0.4, 0], c: 0 }).box(1, 0.8, 0.1, 7.6, 1.2, -0.6, PAPER, T.PAPER, { r: [0.1, 0.4, PI / 4], c: 0 });
    for (const x of [-7.6, 7.6]) s.box(0.24, 5, 0.24, x, 2.5, 7.4, DESK, T.PLANK); s.box(15.2, 0.05, 0.05, 0, 4.9, 7.4, INK, T.PLAIN, free); for (let i = 0; i < 7; i++) { const x = -6 + i * 2, k = CRAYON[i]; s.box(0.03, 0.7, 0.03, x, 4.5, 7.4, INK, T.PLAIN, free).box(0.3, 0.3, 0.7, x, 4, 7.4, k, T.PAPER, { r: [0.3, 0, 0], c: 0, sway: 0.6 }); for (const q of [-1, 1]) s.box(0.8, 0.05, 0.4, x + q * 0.4, 4.2, 7.4, shade(k, 1.1), T.PAPER, { r: [0, 0, q * 0.5], c: 0, sway: 0.8 }); }
    s.moving.push({ kind: 'vliegveld', x: 0, y: 4.7, z: -5.6 });
    return s.lamp(2.4, 5.4).put('prop', -4, 7).put('prop', 3.6, 8.2, { v: 1 });
  },
  /** Een schrijfmachine. Je kunt op de toetsen springen, en dan typt hij echt. */
  typemachine(s) {
    const B = '#3a4a5e', L = '#5a6e86';
    s.box(22.4, 0.5, 8.6, 0, 0.25, 4.6, B, T.PLAIN).box(22.4, 1, 5.8, 0, 0.5, 3.2, B, T.PLAIN).box(22.4, 1.5, 3, 0, 0.75, 1.9, B, T.PLAIN).box(23.4, 3.4, 5, 0, 1.7, -2, L, T.PLAIN).box(23.6, 0.3, 5.2, 0, 3.4, -2, shade(L, 1.2), T.PLAIN, free);
    for (const k of [-1, 1]) s.box(0.8, 2, 9, k * 11.6, 1, 4.4, L, T.PLAIN).box(2, 2.2, 2.2, k * 11.4, 4.7, -3.4, INK, T.PLAIN).box(0.5, 1.4, 1.4, k * 12.6, 4.7, -3.4, STEEL, T.METAL, free);
    // De rol, en het vel dat eruit komt
    for (let i = 0; i < 3; i++) s.box(19, 2, 1.1, 0, 4.6, -3.4, i ? '#26262e' : INK, T.PLAIN, { r: [(i * PI) / 3, 0, 0], ...(i ? free : {}) });
    s.box(15, 9, 0.2, 0, 8.6, -4.2, PAPER, T.PAPER).all(edges(15, 9, 0.2, 0, 8.6, -4.2, 0.08)).box(15, 0.2, 0.7, 0, 5.6, -3.8, STEEL, T.METAL, free); for (let i = 0; i < 6; i++) s.box(11 - (i % 3) * 2, 0.12, 0.06, -1 + (i % 3) * 0.4, 12.4 - i * 0.44, -4.06, LEAD, T.PLAIN, free);
    s.all(letters('ERIKA', { size: 0.8, depth: 0.1, color: '#e8c84a', x: 8.4, y: 2.2, z: 0.56 }));
    s.moving.push({ kind: 'toetsen', x: 0, y: 0, z: 0 }, { kind: 'briefje', i: 3, x: -9, y: 0, z: 10.6, rot: 0.3 });
    return s.chest(9.4, -2, 0, 3.4).lamp(9.4, 10.4).put('letter', -11.4, 10).put('letter', 12.6, 8.4, { v: 2 });
  },
  /** De hele wereld, op één tafel. */
  maquette(s) {
    oct(s, 10.4, 0.5, 0, DESK, T.PLANK); oct(s, 10, 0.06, 0.5, '#5ab0d8', T.PLAIN, free);
    const isle = (x, z, R, c, c2) => { oct(s, R + 0.4, 0.14, 0.5, '#f0dfae', T.SAND, free, x, z); oct(s, R, 0.24, 0.56, c, T.PLAIN, undefined, x, z); s.box(R * 0.9, 0.14, R * 0.8, x - R * 0.2, 0.84, z + 0.1, c2, T.PLAIN, { r: [0, 0.4, 0], c: 0 }); };
    // Duisterdal in het midden: het dorp, het bos, de woestijn, de sneeuw, de vulkaan en de Schaduwvelden
    isle(0, 0, 3.4, '#6abf4a', '#7acb58'); for (const [x, z, c] of [[-0.3, 0.2, RED], [0.4, -0.2, BLUE], [0, 0.7, RED], [-0.7, -0.4, YELLOW]]) s.box(0.4, 0.34, 0.4, x, 1, z, PAPER, T.PLAIN, free).box(0.46, 0.2, 0.46, x, 1.24, z, c, T.PLAIN, free);
    for (const [x, z] of [[-1.8, 1], [-2.2, 0.4], [-1.6, 1.6], [-2.4, 1.2]]) s.box(0.34, 0.6, 0.34, x, 1.1, z, '#2f7a3a', T.PLAIN, free); for (let i = 0; i < 3; i++) s.box(1.4 - i * 0.4, 0.5, 1.4 - i * 0.4, 1.8, 1 + i * 0.5, -1.2, i > 1 ? '#ff6a2a' : '#4a3a3a', T.PLAIN, i > 1 ? glow(1) : free); s.box(0.9, 0.9, 0.9, -1.2, 1.1, -2, '#f4faff', T.PLAIN, { r: [0, 0.7, 0], c: 0 }).box(1.1, 0.2, 1, 2, 0.94, 1.2, '#f0d080', T.PLAIN, free).box(0.5, 0.6, 0.5, 2, 1.2, 1.2, '#e0bc68', T.PLAIN, { r: [0, 0.7, 0], c: 0 }).box(0.8, 0.5, 0.8, 0.4, 1, -2.6, '#4a3a6a', T.PLAIN, free);
    // Zes eilandjes eromheen, elk met zijn vuur
    const at = (i) => { const a = 0.5 + (i * 2 * PI) / 6; return [sin(a) * 7.4, cos(a) * 7.4]; }, P = [0, 1, 2, 3, 4, 5].map(at);
    [['#8ac0a0', '#a0b0a8'], ['#7a5aa0', '#a87ac0'], ['#c88a4a', '#e8b84a'], ['#f4f8ff', '#e0ecf8'], ['#ffffff', '#ffffff'], ['#3aa6b0', '#e8dcb8']].forEach(([c, d], i) => isle(...P[i], 1.5, c, d));
    s.box(0.36, 1.3, 0.36, P[0][0], 1.4, P[0][1], PAPER, T.PLAIN, free).box(0.4, 0.24, 0.4, P[0][0], 1.4, P[0][1], RED, T.PLAIN, free); s.box(0.24, 0.8, 0.24, P[1][0], 1.2, P[1][1], '#f4ead4', T.PLAIN, free).box(1, 0.34, 1, P[1][0], 1.7, P[1][1], '#d8364a', T.PLAIN, free); s.box(0.5, 1.6, 0.5, P[2][0], 1.5, P[2][1], '#c88a4a', T.METAL, free).box(0.4, 0.4, 0.1, P[2][0], 1.9, P[2][1] + 0.26, PAPER, T.PLAIN, glow(0.3));
    s.box(0.9, 0.9, 0.1, P[3][0], 1.3, P[3][1], '#c8e8ff', T.MIRROR, { r: [0, 0.5, 0], c: 0 }).box(1.04, 1.04, 0.08, P[3][0], 1.3, P[3][1] - 0.04, YELLOW, T.METAL, { r: [0, 0.5, 0], c: 0 }); for (const [x, y, z] of [[-0.6, 1.2, 0], [0.5, 1.4, 0.3], [0, 1.7, -0.3]]) s.box(1, 0.5, 0.8, P[4][0] + x, y, P[4][1] + z, '#ffffff', T.CLOTH, free); s.box(0.5, 0.7, 0.5, P[4][0], 2.2, P[4][1], '#8fa4d4', T.PLAIN, free); s.box(0.3, 1, 0.3, P[5][0], 1.3, P[5][1], YELLOW, T.METAL, free).box(0.8, 0.24, 0.3, P[5][0] + 0.2, 1.7, P[5][1], YELLOW, T.METAL, free).box(0.2, 0.34, 0.2, P[5][0] + 0.54, 1.5, P[5][1], YELLOW, T.METAL, free);
    s.moving.push(...['storm', 'zwam', 'koper', 'zout', 'wolk', 'diep'].map((id, i) => ({ kind: 'vlammetje', id, x: P[i][0] + 0.8, y: 0.8, z: P[i][1] + 0.7 })), { kind: 'briefje', i: 2, x: 4.4, y: 0.5, z: 9.2, rot: 0.2 });
    // Een leeg plekje met een potlood ernaast. Daar komt het zevende
    s.box(2.2, 0.05, 2.2, -1.6, 0.58, 9, PAPER, T.PAPER, { r: [0, 0.2, 0], c: 0 }).all(letters('HIER', { size: 0.6, depth: 0.04, x: -1.6, y: 0.62, z: 9, lying: true }));
    return s.chest(-9.4, -8.6, 0.8).lamp(9, 8.4).put('pennen', -7.6, 9.2);
  },
  /** De Gumberg: hier is alles uitgegumd. Bijna alles. */
  gumberg(s) {
    s.box(7, 3.4, 11, 0, 1.7, -4, PINK, T.PLAIN, { r: [0, 0.2, 0] }).box(7.3, 3.7, 6.4, -0.5, 1.75, -6.4, BLUE, T.PAPER, { r: [0, 0.2, 0], c: 0 }).box(7.4, 0.8, 6.5, -0.5, 2.4, -6.4, PAPER, T.PAPER, { r: [0, 0.2, 0], c: 0 });
    for (let i = 0; i < 6; i++) s.box(3, 0.56 * (i + 1), 1, 4.9 + sin(0.2) * i, 0.28 * (i + 1), 3.4 - i * 1.06, i % 2 ? '#ffb0c8' : PINK, T.PLAIN, { r: [0, 0.2, 0] });
    s.all(letters('GUM', { size: 1.5, depth: 0.12, color: PAPER, x: 1.4, y: 1, z: 1.52 }));
    // Bomen en een huis die half weg zijn: de kant waar de gum begon, is er niet meer
    for (const [x, z, h] of [[-7.6, 4.6, 1.4], [-9, -2, 0.7], [8.8, -4.6, 1]]) { s.box(0.3, h, 0.24, x, h / 2, z, '#8a5a34', T.PLANK); for (let i = 0; i < 5; i++) s.box(rand(0.1, 0.24, s.rng), 0.08, 0.1, x + rand(-0.5, 0.5, s.rng), h + 0.1 + i * 0.16, z + rand(-0.2, 0.2, s.rng), LEAD, T.PLAIN, free); }
    s.box(2, 1.4, 0.2, -5.4, 0.7, 8.4, PAPER, T.PAPER).all(edges(2, 1.4, 0.2, -5.4, 0.7, 8.4, 0.07)).box(0.8, 0.7, 0.24, -4.6, 1.6, 8.4, PAPER, T.PAPER, free);
    s.moving.push({ kind: 'kleurpotlood', i: 2, x: -5.6, y: 0, z: 1.8 }, { kind: 'briefje', i: 4, x: 6.6, y: 0, z: 7.2, rot: -0.3 });
    ring(s, 'kruimel', 12, 8.4); ring(s, 'kruimel', 8, 6, 0.4);
    return s.chest(0.6, -7, 0.2, 3.4).chest(-9.4, -8, 0.6).lamp(8.4, 4.4);
  },
  /** Een stekkerdoos met vijf gaten. In één ervan hoort de lamp. */
  stekkerdoos(s) {
    s.box(15, 1.8, 4.2, 0, 0.9, -2.4, PAPER, T.PLAIN).box(15.2, 0.3, 4.4, 0, 0.2, -2.4, '#d8d4c8', T.PLAIN, free).box(2, 0.3, 1.2, -6.2, 1.9, -2.4, RED, T.PLAIN, glow(0.7)).box(1, 1.1, 1, -8, 0.8, -2.4, '#d8d4c8', T.PLAIN);
    for (let i = 0; i < 4; i++) { const x = -3 + i * 2.9; oct(s, 1.2, 0.08, 1.8, '#e4e0d4', T.PLAIN, free, x, -2.4); for (const k of [-1, 1]) s.box(0.24, 0.05, 0.24, x + k * 0.4, 1.9, -2.4, INK, T.PLAIN, free); }
    // Een lader en een lampje zitten er al in, en een vijfde gat is afgeplakt
    s.box(1.5, 1.5, 1.5, -3, 2.6, -2.4, INK, T.PLAIN).box(0.2, 0.2, 0.05, -3, 2.8, -1.64, '#5aff6a', T.PLAIN, glow(1.4)).box(0.6, 0.6, 0.6, 5.7, 2.2, -2.4, PAPER, T.PLAIN).box(0.9, 0.9, 0.9, 5.7, 2.9, -2.4, '#ffe89a', T.PLAIN, glow(0.9)); s.all(geel(2.8, 1.5, -0.2, 0.7)); s.all(letters('NIET AANKOMEN', { size: 0.3, depth: 0.05, x: 0, y: 1.1, z: -0.26 }));
    s.moving.push({ kind: 'stekker', x: 0, y: 0, z: 0, to: [-0.1, 1.8, -2.4], from: [2.6, 0, 3.8] });
    for (let i = 0; i < 9; i++) s.box(1.8, 0.4, 0.4, -9.4 - Math.abs(i - 4) * 0.1, 0.2, -2.4 - i * 0.02, INK, T.PLAIN, { r: [0, i * 0.02, 0], c: 0 });
    ring(s, 'clip', 5, 6.6, 0.8); return s.chest(7.6, 3.6, -0.6).lamp(-5.4, 4);
  },
  /** De Bureaulamp: het zevende vuur. */
  bureaulamp(s) {
    oct(s, 6.4, 0.5, 0, '#3a4a5e', T.METAL); oct(s, 5.6, 0.5, 0.45, RED, T.PLAIN); oct(s, 4.4, 0.4, 0.95, shade(RED, 0.9), T.PLAIN); oct(s, 1.4, 1.4, 1.3, STEEL, T.METAL);
    s.moving.push({ kind: 'bureaulamp', x: 0, y: 1.6, z: 0 }, { kind: 'vuur', x: 2.6, y: 1.35, z: 2.8 });
    for (const [x, z] of [[-6.6, 6.2], [7.4, 5.4]]) s.lamp(x, z); s.all(letters('UIT', { size: 0.6, depth: 0.08, color: PAPER, x: 0, y: 0.95 - 0.32, z: 5.66, o: glow(0.5) }));
    return ring(s, 'bloempje', 8, 8.4).chest(-5.6, -8, 0.6);
  },
  /** Verder is er niets getekend. */
  rand(s) {
    // Een gescheurde rand
    for (let i = 0; i < 15; i++) { const x = -9.8 + i * 1.4, h = 0.3 + ((i * 7) % 5) * 0.16; s.box(1.5, h, 0.8 + ((i * 3) % 4) * 0.3, x, h / 2, -8.6 - ((i * 5) % 3) * 0.3, i % 2 ? PAPER : '#fffaf0', T.PAPER, { r: [0, ((i * 11) % 7) * 0.12 - 0.4, 0], c: 0 }); }
    s.box(0.3, 4, 0.3, -3.4, 2, -5.6, DESK, T.PLANK).box(0.3, 4, 0.3, 3.4, 2, -5.6, DESK, T.PLANK).box(8.4, 2.5, 0.2, 0, 3.6, -5.6, CARD, T.PAPER, free).all(edges(8.4, 2.5, 0.2, 0, 3.6, -5.6, 0.1)).all(letters('HIER HOUDT', { size: 0.72, depth: 0.08, y: 3.8, z: -5.46 })).all(letters('DE KAART OP', { size: 0.72, depth: 0.08, y: 2.8, z: -5.46 }));
    s.box(3.4, 0.2, 0.8, 4.6, 0.7, 1.4, DESK, T.PLANK).box(3.4, 0.9, 0.16, 4.6, 1.3, 1.8, DESK, T.PLANK).box(0.2, 0.7, 0.7, 3.2, 0.35, 1.4, INK, T.METAL).box(0.2, 0.7, 0.7, 6, 0.35, 1.4, INK, T.METAL);
    s.moving.push({ kind: 'kijker', x: -5.4, y: 0, z: -2.4 }, { kind: 'kleurpotlood', i: 0, x: 4.4, y: 0, z: 4.6 }, { kind: 'briefje', i: 5, x: 5.4, y: 0, z: -3.6, rot: -0.6 });
    for (let i = 0; i < 6; i++) s.box(0.08, 0.6 + i * 0.12, 0.05, -7 + i * 0.5, 0.4, 4.4, LEAD, T.PLAIN, { r: [0, 0, 0.3], c: 0 });
    return s.lamp(7.4, 3.6).put('letter', -7.4, 6.4).put('letter', 7, -1.8, { v: 3 }).put('streepjes', 2, 5).put('streepjes', -3, 4.6, { v: 1 });
  },
  /** De Prullenbak: alle ideeën die het niet gehaald hebben. */
  prullenbak(s) {
    const R = 7.4, H = 9;
    for (const y of [0.2, 3, 6, H]) for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * 2 * PI; if (y < 5 && (i === 0 || i === 23)) continue; s.box(2, y === H ? 0.4 : 0.16, y === H ? 0.4 : 0.16, sin(a) * R, y, cos(a) * R, INK, T.METAL, { r: [0, a, 0], c: 0 }); }
    for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * 2 * PI, door = i === 0 || i === 23 ? 3.2 : 0; s.box(2, H - door, 0.12, sin(a) * R, door + (H - door) / 2, cos(a) * R, '#5a5a6a', T.GRATE, { r: [0, a, 0] }); }
    // Proppen, als een heuvel om op te klimmen
    const prop = (x, y, z, k, solid) => { for (let i = 0; i < 3; i++) s.box(k * 1.9, k * 1.7, k * 1.8, x, y, z, i % 2 ? '#f0e8d6' : '#fffaf0', T.PAPER, { r: [i * 0.5, i * 0.9 + x, i * 0.7], ...(i || !solid ? free : { r: undefined }) }); };
    for (const [x, y, z, k] of [[-4, 0.6, -2.6, 0.9], [-1.6, 0.7, -4.6, 1], [1.8, 0.7, -4.4, 1], [4.3, 0.6, -2, 0.9], [-3, 1.7, -4.2, 0.9], [0.2, 1.9, -4.8, 1], [3.2, 1.8, -3.8, 0.9], [-1.2, 3, -5, 0.85], [1.8, 3.1, -4.9, 0.9], [-4.8, 0.5, 0.8, 0.6], [4.9, 0.4, 1.2, 0.5]]) prop(x, y, z, k, true);
    s.moving.push({ kind: 'briefje', i: 1, x: 2.6, y: 0, z: 2.4, rot: -0.4 });
    ring(s, 'prop', 7, 9.4, 0.4); s.all(geel(3.4, 1.6, 7.7, 0.8, '#ff9ac8'));
    return s.chest(0.4, -4.9, 0, 4).lamp(-3.6, 9);
  },
  /** Een stapel boeken, tot in de wolken. */
  boekentoren(s) {
    const C = [RED, '#2f7a5a', BLUE, '#a8641e', '#6a3a9a', '#c83a6a', '#2f8a9a', '#5a6a2a', '#8a2a2a', '#e8a02a', '#3a4a8a', '#7a4a2a'], H = 1.12;
    C.forEach((c, i) => { const a = i * 0.72, k = Math.min(1, 0.52 + (12 - i) * 0.05), ox = sin(i * 1.05) * 1.7, oz = cos(i * 1.05) * 1.7; s.all(boek(8.2 * k, H, 6.4 * k, ox * (0.4 + i * 0.03), i * H, oz * (0.4 + i * 0.03), c, a)); });
    // Kleinere boeken als treden tegen de onderste stapels
    [[5.4, 3.4, 0.4, 0.56], [6, 1, 1.4, 1.1], [4.6, 5, 0, 0.4]].forEach(([x, z, a, h], i) => s.all(boek(2.4, h, 1.8, x, 0, z, CRAYON[i * 2], a)));
    return s.chest(0, -0.4, 0.4, 12 * H).put('boekje', -5.6, 4.4).put('boekje', 5.6, -4.6, { v: 1 }).put('pennen', -6.4, -2).lamp(-3.4, 6.6);
  },
  /** De top van de verfrommelde berg. */
  berg(s) {
    s.box(0.16, 5, 0.16, 0, 2.5, -1.4, DESK, T.PLANK).box(2.4, 1.4, 0.08, 1.3, 4.2, -1.4, RED, T.CLOTH, { sway: 1, c: 0 });
    return s.chest(-2.2, 0.6, 0.6).chest(2.4, -2.2, -0.4).put('prop', 3, 2).put('prop', -3, -2.6, { v: 2 });
  },
};

/** Het Dikke Boek: een boek zo groot als een kasteel. De deur zit in de kaft. */
export function gate(s) {
  const C = '#7a2030', G = '#e8b84a', H = 13;
  for (const k of [-1, 1]) s.box(5.4, H, 0.9, k * 4.5, H / 2, -0.9, C, T.CLOTH).box(1.2, 1.2, 1.1, k * 6.6, 0.6, -0.86, G, T.METAL, free).box(1.2, 1.2, 1.1, k * 6.6, H - 0.6, -0.86, G, T.METAL, free).box(0.2, H - 2, 0.1, k * 6, H / 2, -0.42, G, T.METAL, free);
  s.box(3.7, H - 3.7, 0.9, 0, 3.7 + (H - 3.7) / 2, -0.9, C, T.CLOTH).box(12.2, 0.2, 0.1, 0, H - 1, -0.42, G, T.METAL, free).box(12.2, 0.2, 0.1, 0, 4.4, -0.42, G, T.METAL, free);
  s.all(letters('HET EINDE', { size: 1.04, depth: 0.16, color: G, tex: T.METAL, x: -0.4, y: 9.7, z: -0.36, o: glow(0.25) }));
  s.moving.push({ kind: 'schrijver', x: 0, y: 8.2, z: -0.38 });
  oct(s, 1.1, 0.12, 0, G, T.METAL, free, 0, 1.4); s.box(1.2, 1.2, 0.2, 0, 6.2, -0.36, INK, T.PLAIN, { r: [0, 0, PI / 4], c: 0 }).box(0.8, 0.8, 0.24, 0, 6.2, -0.34, G, T.METAL, { r: [0, 0, PI / 4], c: 0 });
  // De bladzijden, met een leeslint eruit
  s.box(13.6, H - 0.8, 12, 0.2, (H - 0.8) / 2, -7.4, '#f6f0de', T.PAPER); for (let i = 0; i < 9; i++) s.box(13.7, 0.06, 11.6, 0.24, 1 + i * 1.3, -7.4, '#d8ceb4', T.PLAIN, free); s.box(14.4, H, 0.9, 0, H / 2, -13.8, C, T.CLOTH).box(0.9, H, 13.6, -7, H / 2, -7.3, C, T.CLOTH); for (let i = 0; i < 4; i++) s.box(1.1, 0.4, 13.7, -7, 2 + i * 3, -7.3, G, T.METAL, free);
  for (let i = 0; i < 6; i++) s.box(1, 1.9, 0.1, 5.7 + i * 0.1, H + 0.4 - i * 1.5, 0.1 + i * 0.22, RED, T.CLOTH, { r: [-0.14, 0, 0.06], sway: 0.3, c: 0 });
  // Twee inktpotten met een veer bewaken de deur
  for (const k of [-1, 1]) { oct(s, 1.3, 1.5, 0, '#2a3470', T.PLAIN, undefined, k * 5, 4); oct(s, 0.8, 0.5, 1.5, INK, T.PLAIN, free, k * 5, 4); s.box(0.12, 4.4, 0.8, k * 5.3, 4, 4, PAPER, T.FEATHER, { r: [0, 0, -k * 0.24], sway: 0.2, c: 0 }); s.light(k * 5, 3.4, 5, '#ffe0a0', 12, 12); }
  s.put('letter', -8.6, 5, { v: 0 }).put('letter', 8.8, 3.4, { v: 2 }).put('boekje', -7.4, 2.4).put('pennen', 7.6, 1.6);
  s.moving.push({ kind: 'boekenrij', x: 0, y: 0, z: -46 });
  return s;
}
/** Voor wie zelf wat op papier wil zetten. */
export { hex };
