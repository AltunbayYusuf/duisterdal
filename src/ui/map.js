// Kaarten: het hele eiland als plaatje, de kleine kaart rechtsboven en het kompas.
import { WATER } from '../world/terrain.js';
import { T } from '../gfx/textures.js';
import { ZONES, ZONE_IDS, OUTPOSTS } from '../data/zones.js';
import { ISLE, landOf } from '../isles/index.js';
import { ABYSS } from '../world/layout.js';
import { GIANTS } from '../data/mobs.js';
import { HARD } from '../data/hard.js';
import { stars } from '../data/ways.js';
import { DEEP, STAIR, TS } from '../world/dungeonmap.js';
import { npcMark, questGoal, tracked } from '../game/quests.js';
import { MEDALS, medalOf, title } from '../game/glide.js';
import { known } from '../game/fog.js';
import { outOfSight } from '../game/quirks.js';
import { TAU, clamp, hash } from '../core/util.js';

const COLOR = { [T.GRASS]: [104, 172, 74], [T.DIRT]: [150, 112, 72], [T.SAND]: [226, 206, 142], [T.SNOW]: [238, 244, 250], [T.STONE]: [132, 132, 138], [T.COBBLE]: [166, 158, 148], [T.BRICK]: [176, 116, 78], [T.MUD]: [98, 86, 56], [T.SANDSTONE]: [204, 166, 96], [T.ICE]: [168, 220, 246], [T.LAVA]: [255, 106, 20], [T.MAGMA]: [150, 58, 34], [T.ASH]: [92, 82, 88], [T.CRYSTAL]: [200, 80, 240], [T.SALT]: [240, 236, 244], [T.CRUST]: [196, 212, 236] };
const TINT = { weide: [1, 1, 1], bos: [0.55, 0.72, 0.55], moeras: [0.78, 0.86, 0.62], woestijn: [1, 1, 1], sneeuw: [1, 1, 1], vulkaan: [1, 0.86, 0.82], schaduw: [0.82, 0.68, 1.2] };

/** De kaart van een eiland; die wordt pas getekend als je haar nodig hebt. */
export const mapOf = (world) => (world.map ||= buildMap(world.terrain));
/** Tekent een eiland, één beeldpunt per meter. */
function buildMap(t) {
  const c = document.createElement('canvas'), SIZE = t.size;
  c.width = c.height = SIZE;
  const x = c.getContext('2d'), img = x.createImageData(SIZE, SIZE), d = img.data;
  // Over zee heeft elk eiland zijn eigen kleuren
  const own = Object.fromEntries(Object.entries(ISLE[t.land.id]?.look.ground || {}).map(([k, pair]) => [k, [1, 3, 5].map((i) => pair.reduce((n, c) => n + parseInt(c.slice(i, i + 2), 16), 0) * 0.58)]));
  for (let k = 0; k < SIZE * SIZE; k++) {
    const y = t.h[k], o = k * 4;
    d[o + 3] = 255;
    if (t.low && y < WATER) { // wolken
      const i = k % SIZE, j = (k / SIZE) | 0, n = (hash(i >> 3, j >> 3, 5) * 0.6 + hash(i >> 2, j >> 2, 6) * 0.4) * 34;
      d[o] = 206 + n; d[o + 1] = 222 + n * 0.8; d[o + 2] = 244 + n * 0.3;
      continue;
    }
    if (y < WATER && t.surf[k] !== T.ICE && t.waterKind[k] !== 3) {
      const w = clamp((WATER - y) / 4.5, 0, 1), n = hash(k % SIZE >> 2, (k / SIZE) >> 2, 5) * 6;
      if (t.deep) { const c = own[t.surf[k]] || COLOR[t.surf[k]] || COLOR[T.SAND], q = clamp(0.3 - (y + 11) * 0.05 - (y < -15 ? (y + 15) * 0.2 : 0), 0.24, 0.85); [40, 122, 160].forEach((v, i) => { d[o + i] = c[i] * (1 - q) * 0.92 + v * q + n; }); continue; } // de stad schemert door het water heen
      d[o] = 62 - 34 * w + n; d[o + 1] = 142 - 72 * w + n; d[o + 2] = 190 - 60 * w + n;
      continue;
    }
    const base = own[t.surf[k]] || COLOR[t.surf[k]] || COLOR[T.GRASS], tint = TINT[ZONE_IDS[t.zone[k]]] || TINT.weide, s = 0.94 + clamp((y - (t.h[k - SIZE - 1] ?? y)) * 0.17, -0.34, 0.34) + Math.min(0.16, y * 0.006) + hash(k % SIZE, (k / SIZE) | 0, 9) * 0.05;
    for (let i = 0; i < 3; i++) d[o + i] = base[i] * tint[i] * s;
  }
  x.putImageData(img, 0, 0);
  return c;
}

// ---------- Tekens ----------
/** Kleine pixeltekens, los van een lettertype. */
export function icon(x, kind, px, py, s, color, line = '#14101c') {
  x.save();
  x.translate(px, py);
  x.lineWidth = Math.max(1.5, s * 0.22);
  x.strokeStyle = line;
  x.fillStyle = color;
  x.lineJoin = 'round';
  x.beginPath();
  if (kind === 'schip') { x.moveTo(-s, s * 0.15); x.lineTo(s, s * 0.15); x.lineTo(s * 0.6, s * 0.85); x.lineTo(-s * 0.6, s * 0.85); x.closePath(); x.moveTo(-s * 0.1, -s); x.lineTo(s * 0.75, -s * 0.05); x.lineTo(-s * 0.1, -s * 0.05); x.closePath(); } else if (kind === 'ruit') { x.moveTo(0, -s); x.lineTo(s * 0.8, 0); x.lineTo(0, s); x.lineTo(-s * 0.8, 0); x.closePath(); } else if (kind === 'huis') { x.moveTo(0, -s); x.lineTo(s, -s * 0.05); x.lineTo(s * 0.65, -s * 0.05); x.lineTo(s * 0.65, s * 0.8); x.lineTo(-s * 0.65, s * 0.8); x.lineTo(-s * 0.65, -s * 0.05); x.lineTo(-s, -s * 0.05); x.closePath(); } else if (kind === 'steen') { x.rect(-s * 0.45, -s, s * 0.9, s * 1.7); x.rect(-s * 0.8, s * 0.5, s * 1.6, s * 0.4); } else if (kind === 'kist') { x.rect(-s * 0.8, -s * 0.55, s * 1.6, s * 1.15); } else if (kind === 'schedel') { x.rect(-s * 0.8, -s * 0.9, s * 1.6, s * 1.2); x.rect(-s * 0.5, s * 0.3, s, s * 0.5); } else if (kind === 'roep') { x.rect(-s * 0.28, -s, s * 0.56, s * 1.2); x.rect(-s * 0.28, s * 0.5, s * 0.56, s * 0.5); } else if (kind === 'tent') { x.moveTo(0, -s); x.lineTo(s, s * 0.8); x.lineTo(-s, s * 0.8); x.closePath(); } else if (kind === 'ster') { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - TAU / 4, r = i % 2 ? s * 0.45 : s; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); } else if (kind === 'kruis') { x.rotate(TAU / 8); x.rect(-s * 0.26, -s, s * 0.52, s * 2); x.rect(-s, -s * 0.26, s * 2, s * 0.52); } else if (kind === 'vlag') { x.rect(-s * 0.6, -s, s * 0.25, s * 2); x.moveTo(-s * 0.35, -s); x.lineTo(s * 0.9, -s * 0.5); x.lineTo(-s * 0.35, 0); x.closePath(); } else x.arc(0, 0, s * 0.75, 0, TAU);
  x.stroke();
  x.fill();
  if (kind === 'schedel') { x.fillStyle = line; x.fillRect(-s * 0.5, -s * 0.45, s * 0.35, s * 0.4); x.fillRect(s * 0.15, -s * 0.45, s * 0.35, s * 0.4); }
  if (kind === 'kist') { x.fillStyle = line; x.fillRect(-s * 0.8, -s * 0.12, s * 1.6, s * 0.2); x.fillRect(-s * 0.15, -s * 0.2, s * 0.3, s * 0.4); }
  x.restore();
}
export function label(x, text, px, py, size, color = '#fff', align = 'center') {
  x.font = `${size}px "Jersey 15"`;
  x.textAlign = align;
  x.lineWidth = Math.max(3, size * 0.22);
  x.lineJoin = 'round';
  x.strokeStyle = '#120e1acc';
  x.strokeText(text, px, py);
  x.fillStyle = color;
  x.fillText(text, px, py);
}

/** Alle vaste plekken met teken, kleur, tekst en of je ze al kent. */
export function places(g) {
  const { p, world } = g, out = [];
  for (const o of world.interact) {
    if (o.kind === 'way') { const on = o.id === 'dorp' || p.visited.includes(o.id); out.push({ x: o.x, z: o.z, icon: 'steen', color: on ? '#5fc0ff' : '#8a90a0', size: 8, name: o.name, info: on ? 'Reissteen: hier kun je naartoe reizen' : 'Reissteen, nog niet gevonden', always: true, big: true }); }
    if (o.kind === 'chest') { const open = g.chestOpen(o); out.push({ x: o.x, z: o.z, icon: 'kist', color: open ? '#6a5a48' : '#ffcf3e', size: 6, name: 'Schatkist', info: open ? 'Al geopend, wordt later weer gevuld' : 'Nog dicht!' }); }
    if (o.kind === 'rune') out.push({ x: o.x, z: o.z, icon: 'ruit', color: p.runes.includes(o.id) ? '#4a6a70' : '#7affe8', size: 7, name: 'Runensteen', info: p.runes.includes(o.id) ? 'Gevonden' : 'Geeft een vaardigheidspunt' });
    if (o.kind === 'wind') { const t = p.routes[o.id], m = MEDALS[medalOf(o.wind, t)]; out.push({ x: o.wind.x, z: o.wind.z, icon: 'vlag', color: m ? m[1] : '#bff0ff', size: 7, name: title(o.wind), info: t ? `Vliegroute: ${m[0].toLowerCase()}, ${t.toFixed(1).replace('.', ',')} s` : 'Warme lucht en een vliegroute' }); }
    if (o.kind === 'shrine') out.push({ x: o.x, z: o.z, icon: 'ster', color: g.usable(o) ? '#ffffff' : '#6a6a78', size: 7, name: 'Altaar', info: g.usable(o) ? 'Geeft een tijdelijke zegen' : 'Uitgeput, laadt weer op' });
  }
  const { land } = world;
  if (world.main) out.push({ x: world.home.x, z: world.home.z, icon: 'huis', color: p.house ? '#ffcf8a' : '#a8a0b0', size: 8, name: p.house ? 'Jouw huis' : 'Huis te koop', info: p.house ? 'Slaap hier om uitgerust te raken' : 'Praat eerst met Alva, of lees het bordje', always: !!p.house });
  for (const z of land.zones) { const d = ZONES[z].dungeon, done = p.bosses.includes(z); out.push({ x: d.x, z: d.z, icon: 'schedel', color: p.hard[z]?.best ? HARD[p.hard[z].best].color : done ? '#7ae07a' : '#ff5a4a', size: 9, name: d.name, info: `Kerker, level ${d.levels[0]} tot ${d.bossLevel}${done ? `. Eindbaas verslagen op ${stars(p, z)} van de 3 manieren${p.hard[z]?.best ? `, ook op ${HARD[p.hard[z].best].name}` : ''}` : ''}`, always: true, big: true }); }
  if (world.main) out.push({ x: ABYSS.x, z: ABYSS.z, icon: 'schedel', color: '#c56bff', size: 8, name: 'De Afgrond', info: p.abyss ? `Diepste verdieping: ${p.abyss}` : 'Een kerker zonder bodem', always: true });
  out.push({ x: land.harbour.x, z: land.harbour.z, icon: 'schip', color: '#ffe0a0', size: 9, name: 'De Natte Meeuw', info: 'Het schip van kapitein Mare vaart naar andere eilanden', always: true });
  const fire = world.interact.find((o) => o.kind === 'vuur');
  if (fire) { const lit = p.vuren.includes(land.id); out.push({ x: fire.x, z: fire.z, icon: 'ster', color: lit ? '#ffb02e' : '#8a8494', size: 9, name: 'Het grote vuur', info: lit ? 'Het brandt weer, dankzij jou' : 'Al jaren uit', always: lit }); }
  for (const [id, s] of Object.entries(land.giants)) { const gone = (g.giantWait[id] || 0) > g.t; out.push({ x: s.x, z: s.z, icon: 'schedel', color: gone ? '#6a5a70' : '#ff8adf', size: 9, name: GIANTS[id].name, info: gone ? 'Verslagen, komt later terug' : `Reus van level ${GIANTS[id].level}` }); }
  for (const c of world.camps) out.push({ x: c.x + 3, z: c.z - 3, icon: 'tent', color: '#e0704a', size: 7, name: c.name, info: `Vijandig kamp, level ${c.level}` });
  for (const n of g.npcs) { const m = npcMark(p, n.id); if (m && m !== '...') out.push({ x: n.x, z: n.z, icon: 'roep', color: m === '?' ? '#7aff8a' : '#ffd23e', size: 7, name: n.def.name, info: m === '?' ? 'Je opdracht is klaar, haal je beloning' : 'Heeft een opdracht voor je', always: !n.def.zone }); }
  for (const q of land.pois) if (!q.mobs) out.push({ x: q.x, z: q.z, icon: 'punt', color: '#e8e0d0', size: 4, name: q.name, info: '' });
  return out;
}

/** Doelen van opdrachten en je eigen vlag. */
export function goals(g) {
  const out = [], { p } = g;
  tracked(p).forEach((id, i) => { const q = questGoal(g, id); if (q) out.push({ ...q, color: i ? '#e0b040' : '#ffe95a', main: !i }); });
  if (g.route) { const q = g.route.points[g.route.next]; out.unshift({ x: q.x, z: q.z, label: `Ring ${g.route.next + 1}`, color: '#ffcf3e', icon: 'ster', main: true }); }
  const here = g.world.land.id;
  if (p.hunt && landOf(p.hunt.zone) === here) out.push({ ...p.hunt, label: 'Schat', color: '#ff5a4a', icon: 'kruis' });
  if (p.flag && landOf(p.flag.land) === here) out.push({ ...p.flag, label: 'Jouw vlag', color: '#5fe0ff', icon: 'vlag' });
  return out;
}

// ---------- Kleine kaart ----------
export class MiniMap {
  constructor(canvas) { this.c = canvas; this.x = canvas.getContext('2d'); this.spots = []; this.spotT = 0; }

  draw(g, yaw, dt) {
    const { x, c } = this, W = c.width, R = W / 2, { me } = g;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, W, W);
    x.save();
    x.beginPath();
    x.arc(R, R, R - 2, 0, TAU);
    x.clip();
    x.fillStyle = g.dungeon ? '#0d0a14' : '#1c4a72';
    x.fillRect(0, 0, W, W);
    const s = (g.dungeon ? 3.4 : 1.5) * (W / 180), cos = Math.cos(yaw), sin = Math.sin(yaw);
    // Vooruit is boven: wereld draaien met de blikrichting.
    const at = (wx, wz) => { const dx = wx - me.x, dz = wz - me.z; return [R + (dx * cos - dz * sin) * s, R + (dx * sin + dz * cos) * s]; };
    x.save();
    x.translate(R, R);
    x.rotate(yaw);
    x.scale(s, s);
    x.translate(-me.x, -me.z);
    x.imageSmoothingEnabled = false;
    if (g.dungeon) this.dungeon(g.dungeon, g); else { const { half } = g.world.terrain; x.drawImage(mapOf(g.world), -half, -half); }
    x.restore();
    const edge = (wx, wz, pad = 9) => { let [a, b] = at(wx, wz); const d = Math.hypot(a - R, b - R), m = R - pad; if (d > m) { a = R + ((a - R) / d) * m; b = R + ((b - R) / d) * m; } return [a, b, d > m]; };
    if (!g.dungeon) {
      if ((this.spotT -= dt) <= 0) { this.spotT = 1; this.spots = places(g).filter((o) => Math.hypot(o.x - me.x, o.z - me.z) < 85 && (o.always || known(g.p, o.x, o.z, g.world.land)) && o.icon !== 'punt' && o.icon !== 'roep'); }
      for (const o of this.spots) { const [a, b] = at(o.x, o.z); icon(x, o.icon, a, b, o.size * 0.75 * (W / 180), o.color); }
      for (const n of g.npcs) if (!n.away && Math.hypot(n.x - me.x, n.z - me.z) < 70) { const [a, b] = at(n.x, n.z), m = npcMark(g.p, n.id); x.fillStyle = '#7ae07a'; x.fillRect(a - 2.5, b - 2.5, 5, 5); if (m && m !== '...') label(x, m[0], a, b - 3, 20 * (W / 180), '#ffe95a'); }
    } else for (const o of g.dungeon.interact) { if (o.kind === 'raadsel') continue; const [a, b] = at(o.x, o.z); if (this.seen?.has(g.dungeon.roomAt(o.x, o.z)?.id)) icon(x, o.kind === 'chest' ? 'kist' : o.kind === 'shrine' ? 'ster' : o.kind === 'gate' ? 'steen' : 'ruit', a, b, 6 * (W / 180), o.kind === 'chest' ? (o.used ? '#6a5a48' : '#ffcf3e') : '#8fe0ff'); }
    const riddle = g.dungeon?.riddle;
    if (riddle && !riddle.done) { const { room } = riddle, [a, b] = at(riddle.cx, riddle.cz); if (this.seen?.has(room.id) || this.seen?.has(room.from.id)) label(x, '?', a, b + 7 * (W / 180), 22 * (W / 180), '#8fe8ff'); }
    for (const m of g.mobs) {
      if (m.dead || m.buried || outOfSight(g, m)) continue;
      const D = Math.hypot(m.x - me.x, m.z - me.z);
      if (D > 60 || (g.dungeon && !m.awake && D > 14)) continue;
      const [a, b] = at(m.x, m.z), r = m.boss ? 5.5 : m.elite ? 3.8 : 2.7;
      x.fillStyle = '#120e1a';
      x.fillRect(a - r - 1, b - r - 1, r * 2 + 2, r * 2 + 2);
      x.fillStyle = m.key ? '#ffe95a' : m.elite ? '#ffb02e' : m.awake ? '#ff4a3a' : '#c05a50';
      x.fillRect(a - r, b - r, r * 2, r * 2);
    }
    if (g.merc) { const [a, b] = at(g.merc.x, g.merc.z); x.fillStyle = '#120e1a'; x.fillRect(a - 4.5, b - 4.5, 9, 9); x.fillStyle = g.merc.dead ? '#8a8098' : g.merc.M.color; x.fillRect(a - 3.5, b - 3.5, 7, 7); }
    if (!g.dungeon) for (const q of goals(g)) { const [a, b] = edge(q.x, q.z); icon(x, q.icon || 'ruit', a, b, 7.5 * (W / 180), q.color); }
    const n = edge(me.x, me.z - 1000, 11);
    x.restore();
    if (!g.dungeon) label(x, 'N', n[0], n[1] + 6, 18 * (W / 180), '#ffffff');
    // Jij
    x.fillStyle = '#fff';
    x.strokeStyle = '#120e1a';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(R, R - 8); x.lineTo(R + 6, R + 6); x.lineTo(R, R + 3); x.lineTo(R - 6, R + 6);
    x.closePath();
    x.stroke();
    x.fill();
  }

  /** Alleen kamers waar je geweest bent, plus de gangen ernaartoe. */
  dungeon(D, g) {
    const { map: m } = D, f = D.storey(g.me.x, g.me.z), here = D.roomAt(g.me.x, g.me.z);
    if (this.of !== D) { this.of = D; this.seen = D.seen ||= new Set(); this.key = ''; }
    if (here) this.seen.add(here.id);
    const key = `${this.seen.size}|${f}|${m.rooms.filter((r) => r.found).length}`;
    if (key !== this.key) { this.key = key; this.plan = sketch(D, this.seen, f); }
    this.x.drawImage(this.plan, D.X(0) - TS / 2, D.Z(0) - TS / 2, m.w * TS, m.h * TS);
  }
}
/** Wat je van elke kamer weet: 0 = niets, 1 = je zag de deur, 2 = je was er. */
export function knowledge(D, seen) {
  const rooms = D.map.rooms.filter((r) => r.type !== 'geheim' || r.found);
  return D.map.rooms.map((r) => (!rooms.includes(r) ? 0 : seen.has(r.id) ? 2 : rooms.some((q) => (q.from === r || r.from === q) && seen.has(q.id)) ? 1 : 0));
}
/** Tekent de plattegrond van een kerker: hoog is licht, een trap heeft strepen en andere verdiepingen dan f zijn donkerder. */
function sketch(D, seen, f, dim = 0.5) {
  const { map: m } = D, P = 4, c = document.createElement('canvas'), x = c.getContext('2d'), state = knowledge(D, seen);
  c.width = m.w * P;
  c.height = m.h * P;
  for (let k = 0; k < m.open.length; k++) {
    if (!m.open[k]) continue;
    const o = m.owner[k], r = m.rooms[o < 0 ? -1 - o : o], hall = o < 0, know = state[r.id];
    if (!know || (hall && !(know === 2 || seen.has(r.from.id)))) continue;
    const [R, G, B] = hall ? [92, 82, 118] : r.type === 'boss' ? [138, 58, 58] : r.type === 'treasure' || r.type === 'geheim' ? [128, 108, 58] : r.type === 'raadsel' ? [58, 106, 134] : [122, 112, 150], deep = m.open[k] === DEEP;
    const v = deep ? 0.16 : (know === 2 || hall ? 1 : 0.5) * (r.floor === f ? 1 : dim) * (r.drop && !hall ? 0.72 + 0.36 * ((m.y[k] - r.base) / r.drop) : 0.9), i = (k % m.w) * P, j = Math.floor(k / m.w) * P;
    x.fillStyle = `rgb(${R * v | 0},${G * v | 0},${B * v | 0})`;
    x.fillRect(i, j, P, P);
    if (m.kind[k] !== STAIR) continue;
    x.fillStyle = 'rgba(255,240,200,0.4)';
    for (const q of [0, 2]) if (m.gx[k]) x.fillRect(i + q, j, 1, P); else x.fillRect(i, j + q, P, 1);
  }
  return c;
}

/** De hele kerker op een groot vel, voor zover je haar kent. */
export function drawDungeon(c, g, W) {
  const { dungeon: D, me } = g, { map: m } = D, x = c.getContext('2d'), seen = (D.seen ||= new Set()), state = knowledge(D, seen), known = m.rooms.filter((r) => state[r.id]), f = D.storey(me.x, me.z);
  const [x0, x1, y0, y1] = [Math.min, Math.max].flatMap((fn, i) => ['x', 'y'].map((a) => fn(...known.map((r) => r[a] + (i ? 1 : -1) * ((a === 'x' ? r.hw : r.hh) + 2))))).reduce((o, v, i) => { o[[0, 2, 1, 3][i]] = v; return o; }, []);
  const s = Math.min(W / (x1 - x0), W / (y1 - y0), W / 34), ox = (W - (x1 + x0) * s) / 2, oy = (W - (y1 + y0) * s) / 2, at = (o) => [ox + (D.ox + o.x / TS) * s, oy + (D.oy + o.z / TS) * s], u = clamp(s / 13, 0.7, 2);
  c.width = c.height = W;
  x.fillStyle = '#0d0a14';
  x.fillRect(0, 0, W, W);
  x.imageSmoothingEnabled = false;
  x.drawImage(sketch(D, seen, f, 0.62), ox - s / 2, oy - s / 2, m.w * s, m.h * s);
  for (const r of known) label(x, r.type === 'raadsel' && !D.riddle.done ? '?' : r.type === 'boss' ? '' : r.floor + 1, ox + r.x * s, oy + r.y * s + 8 * u, 26 * u, r.type === 'raadsel' && !D.riddle.done ? '#8fe8ff' : r.floor === f ? '#ffffff' : '#a8a0b8');
  for (const o of D.interact) if (o.kind !== 'raadsel' && !o.hidden && seen.has(D.roomAt(o.x, o.z)?.id)) icon(x, o.kind === 'chest' ? 'kist' : o.kind === 'shrine' ? 'ster' : o.kind === 'gate' ? 'steen' : 'ruit', ...at(o), 8 * u, o.kind === 'chest' ? (o.used ? '#6a5a48' : '#ffcf3e') : '#8fe0ff');
  const { room } = D.boss;
  if (state[room.id] && !D.done) icon(x, 'schedel', ox + room.x * s, oy + room.y * s, 12 * u, '#ff6a5a');
  if (g.merc) { const [a, b] = at(g.merc); x.fillStyle = '#120e1a'; x.fillRect(a - 6 * u, b - 6 * u, 12 * u, 12 * u); x.fillStyle = g.merc.M.color; x.fillRect(a - 4 * u, b - 4 * u, 8 * u, 8 * u); }
  pointer(x, ...at(me), me.yaw, u * 1.1);
}
/** Het pijltje dat zegt waar jij bent en waar je naartoe kijkt. */
export function pointer(x, a, b, yaw, u) {
  x.save(); x.translate(a, b); x.rotate(-yaw); x.fillStyle = '#fff'; x.strokeStyle = '#120e1a'; x.lineWidth = 3 * u; x.beginPath(); x.moveTo(0, -13 * u); x.lineTo(9 * u, 10 * u); x.lineTo(0, 5 * u); x.lineTo(-9 * u, 10 * u); x.closePath(); x.stroke(); x.fill(); x.restore();
}

// ---------- Kompas ----------
const WIND = [['N', 0], ['NO', 45], ['O', 90], ['ZO', 135], ['Z', 180], ['ZW', 225], ['W', 270], ['NW', 315]];
export function drawCompass(c, g, yaw) {
  const x = c.getContext('2d'), W = c.width, H = c.height, k = H / 40, head = (-yaw * 180) / Math.PI, pxPer = W / 150;
  x.clearRect(0, 0, W, H);
  const pos = (deg) => { const d = ((((deg - head) % 360) + 540) % 360) - 180; return [W / 2 + d * pxPer, Math.abs(d)]; };
  const fade = (d) => clamp((74 - d) / 22, 0, 1);
  for (let a = 0; a < 360; a += 15) { const [px, d] = pos(a); if (d > 74) continue; x.globalAlpha = fade(d) * 0.7; x.fillStyle = '#fff'; x.fillRect(px - k, H * 0.66, 2 * k, a % 45 ? 5 * k : 9 * k); }
  for (const [t, a] of WIND) { const [px, d] = pos(a); if (d > 74) continue; x.globalAlpha = fade(d); label(x, t, px, H * 0.55, (t.length > 1 ? 16 : 23) * k, t === 'N' ? '#ff8a6a' : '#fff'); }
  if (!g.dungeon) {
    let used = []; // zo staan er nooit twee afstanden over elkaar
    const mark = (o, ic, color, dist) => {
      const D = Math.hypot(o.x - g.me.x, o.z - g.me.z), [px, d] = pos((Math.atan2(o.x - g.me.x, -(o.z - g.me.z)) * 180) / Math.PI), q = clamp(px, 14 * k, W - 14 * k);
      x.globalAlpha = 1;
      if (dist) { icon(x, ic, q, H * 0.66, 8 * k, color); if (d < 74 && !used.some((u) => Math.abs(u - q) < 44 * k)) { used.push(q); label(x, `${Math.round(D)} m`, q, H * 0.99, 14 * k, color); } } else if (d < 70) { x.globalAlpha = fade(d) * 0.9; icon(x, ic, px, H * 0.78, 5.5 * k, color); }
    };
    for (const s of g.world.land.zones) { const o = OUTPOSTS[s]; if (o && g.p.visited.includes(s) && Math.hypot(o.x - g.me.x, o.z - g.me.z) < 260) mark(o, 'steen', '#5fc0ff'); }
    if (g.world.main && Math.hypot(g.me.x, g.me.z) > 45) mark({ x: 0, z: 0 }, 'steen', '#ffffff');
    if (!g.world.main) mark(g.world.land.harbour, 'schip', '#ffe0a0');
    for (const q of goals(g)) mark(q, q.icon || 'ruit', q.color, true);
  }
  x.globalAlpha = 1;
}
