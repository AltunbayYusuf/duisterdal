// Zweefvleugels: vallen wordt vliegen. Omlaag kijken geeft vaart, omhoog kijken maakt van vaart weer hoogte.
// Hier staan ook de duikaanval en de vliegroutes met ringen.
import * as R from './rules.js';
import { TAU, clamp, dist, fmt, rand } from '../core/util.js';
import { dispose } from '../gfx/build.js';
import { flyRing } from '../world/objects.js';
import { hurtMob, afflict } from './combat.js';
import { checkReady } from './quests.js';

const FLY = 9.5, FAST = 21, SINK = 1.2;

/** Vleugels open of dicht: spatie vasthouden zodra je hoog genoeg bent. */
export function wings(g, inp, wind) {
  const { me, p } = g, ok = p.glider && inp.glide && !me.grounded && !me.swim && !me.wet && !me.horse && !me.dead && !me.rush && !me.plunge && !(me.dashT > 0) && !g.dungeon && !(me.folded > g.t);
  if (me.glide) { if (!ok) me.glide = false; return; }
  if (!ok || me.vy > 4 || me.high < (wind ? 0.5 : 2.2)) return;
  me.glide = true;
  me.gs = clamp(Math.hypot(me.vx, me.vz), 5, 12);
  me.vy = Math.max(me.vy * 0.5, -6);
  g.sound('glide');
  g.tip('zweven', 'Je zweeft! Kijk omlaag voor meer vaart en omhoog om te klimmen. Shift geeft een zet. Laat spatie los om te vallen.');
}

/** Stijgsnelheid en gewenste vaart bij een kijkhoek; pitch omhoog is positief. */
export function lift(pitch, speed) {
  const dive = -Math.sin(clamp(pitch, -1, 0.7));
  return { want: clamp(FLY + dive * 10, 5, 19), vy: -SINK - Math.max(0, dive) * 9 + Math.max(0, -dive) * Math.max(0, speed - 6) * 1.6 };
}

/** Eén beeldje zweven. wind = warme lucht waar je in hangt, of null. */
export function soar(g, dt, inp, wind) {
  const { me } = g, s = Math.sin(me.yaw), c = Math.cos(me.yaw), side = clamp(inp.mx * c - inp.mz * s, -1, 1), along = -(inp.mx * s + inp.mz * c);
  let { want, vy } = lift(me.pitch, me.gs), rate = want > me.gs ? 1.5 : 0.55;
  if (along < -0.3) { want = 3.5; rate = 2; }
  let x = -s * me.gs + c * side * 3.4, z = -c * me.gs - s * side * 3.4;
  if (wind) {
    vy = Math.max(vy, clamp((wind.y + wind.high - me.y) * 1.6, -0.6, 7.5));
    // Zolang je niet vooruit drukt, blijf je in de warme lucht hangen.
    if (along < 0.3) { x = (wind.x - me.x) * 1.5; z = (wind.z - me.z) * 1.5; want = 5; rate = 2; }
  }
  me.gs += (want - me.gs) * Math.min(1, dt * rate);
  const k = Math.min(1, dt * 3.4);
  me.vx += (x - me.vx) * k;
  me.vz += (z - me.vz) * k;
  me.vy += (vy - me.vy) * Math.min(1, dt * 3.6);
  me.lean = side;
  if (me.gs > 12 && Math.random() < 0.5) g.particles.burst(me.x - s * 9 + rand(-4, 4), me.y + rand(-2, 4), me.z - c * 9 + rand(-4, 4), { n: 1, color: '#ffffff', speed: 0.1, up: 0, size: 0.05, life: 0.5, gravity: 0, glow: 1.4 });
  me.flown = (me.flown || 0) + Math.hypot(me.vx, me.vz) * dt;
  if (me.flown > 10) { g.tally('glide', 10); me.flown -= 10; }
}
/** Een zet met je wegduikknop. */
export function boost(g) {
  g.me.dashes--;
  g.me.gs = FAST;
  g.sound('dash');
  g.tally('dashes');
}

// ---------- Duikaanval ----------
export function plunge(g) {
  const { me } = g;
  me.plunge = true;
  me.glide = false;
  me.atk = null;
  me.vy = -8;
  g.sound('whoosh');
}
/** De klap als je neerkomt: hoe dieper de val, hoe harder. */
export function crash(g, fell) {
  const { me, d } = g, r = 3 + Math.min(2.4, fell * 0.07), k = clamp(1.3 + fell * 0.09, 1.3, 4);
  let n = 0;
  for (const m of [...g.mobs]) {
    if (m.dead || m.buried || dist(m, me) > r + m.r || Math.abs(m.y - me.y) > 3) continue;
    n++;
    hurtMob(g, m, d.dmg * k, { kind: 'skill', area: true, heavy: true, knock: 8, from: me });
    afflict(g, m, 'stun', 1.3);
  }
  g.breakAround(me.x, me.z, r);
  g.fx.ring(me.x, me.y + 0.08, me.z, r, { color: '#ffe0a0', time: 0.4, size: 0.3 });
  g.particles.burst(me.x, me.y + 0.2, me.z, { n: 34, color: ['#d8c8a8', '#a89878', '#ffffff'], speed: 5, up: 3.4, size: 0.17, life: 0.8, spread: 0.7, floor: me.y });
  g.sound('thud');
  g.sound('boom');
  g.shake(0.45);
  me.slam = 0.27;
  me.cd = 0.3;
  me.inv = Math.max(me.inv, g.t + 0.3);
  if (n) g.tally('plunges', n);
}

// ---------- Vliegroutes ----------
const STEP = 26, RINGS = 8, SLOPE = 0.138;
export const MEDALS = [null, ['Brons', '#d8925a'], ['Zilver', '#dfe8f4'], ['Goud', '#ffcf3e']];

/** Zoekt vanaf de warme lucht een bocht die overal ruim boven de grond blijft. */
export function makeRoute(world, w) {
  let best = null;
  for (let a = 0; a < 24; a++) for (const bend of [0.3, -0.3, 0.17, -0.17, 0.06]) for (const turn of [9, 4]) {
    const points = [];
    let x = w.x, z = w.z, y = w.y + w.high - 1.5, dir = (a / 24) * TAU, room = 99;
    for (let i = 0; i < RINGS; i++) {
      for (let s = 0; s < 4; s++) { x += Math.sin(dir) * STEP / 4; z += Math.cos(dir) * STEP / 4; y -= (STEP / 4) * SLOPE; room = Math.min(room, y - Math.max(0, world.floor(x, z)) - (i ? 0 : 2)); }
      if (Math.hypot(x, z) > 330) room = -1;
      points.push({ x, y, z, dir });
      dir += i >= turn ? -bend : bend;
    }
    const score = Math.min(room, 9) + Math.abs(bend) * 6 + (turn === 4 ? 0.5 : 0);
    if (room > 4.4 && (!best || score > best.score)) best = { score, points };
  }
  return best && { points: best.points, gold: 13.5, silver: 16.5 };
}
/** Naam met een hoofdletter, voor in een titel. */
export const title = (w) => w.name[0].toUpperCase() + w.name.slice(1);
export const medalOf = (w, time) => (!time ? 0 : time <= w.route.gold ? 3 : time <= w.route.silver ? 2 : 1);
const sec = (t) => `${t.toFixed(1).replace('.', ',')} s`;
export function windLabel(p, w) {
  const t = p.routes[w.id];
  return `Vlieg ${w.name}${t ? ` (${MEDALS[medalOf(w, t)][0].toLowerCase()}, ${sec(t)})` : ''}`;
}

export function startRoute(g, w) {
  stopRoute(g);
  const { points } = w.route, rings = points.map((q, i) => { const m = flyRing(); m.position.set(q.x, q.y, q.z); m.rotation.y = q.dir; m.userData.set(i === 0); g.stage.scene.add(m); return m; });
  g.route = { w, points, rings, next: 0, t: 0, idle: 0 };
  g.ui.banner(title(w), 'Spring in de warme lucht, houd spatie vast en vlieg door de ringen', '#bff0ff');
  g.sound('quest');
}
export function stopRoute(g, text) {
  const r = g.route;
  if (!r) return;
  for (const m of r.rings) { g.stage.scene.remove(m); dispose(m); }
  g.route = null;
  if (text) { g.ui.msg(text, '#c9d8e4'); g.sound('nope'); }
}

export function updateRoute(g, dt) {
  const r = g.route, { me } = g;
  if (!r) return;
  r.idle += dt;
  if (r.next) r.t += dt;
  if (me.dead || g.dungeon) return stopRoute(g);
  if (r.next && me.grounded) return stopRoute(g, 'Geland! Begin opnieuw bij het windmolentje.');
  if (r.idle > (r.next ? 25 : 60)) return stopRoute(g, 'De vliegroute is gestopt.');
  const q = r.points[r.next];
  for (let i = r.next; i < r.rings.length; i++) r.rings[i].userData.tick(dt);
  if (Math.hypot(me.x - q.x, me.y + 1.1 - q.y, me.z - q.z) > 3.2) return;
  const m = r.rings[r.next];
  m.visible = false;
  g.particles.burst(q.x, q.y, q.z, { n: 26, color: ['#ffe98a', '#ffcf3e', '#ffffff'], speed: 5, up: 0.5, size: 0.13, life: 0.7, gravity: 1, glow: 2.4, spread: 1.6 });
  r.idle = 0;
  if (++r.next >= r.points.length) return finishRoute(g, r);
  r.rings[r.next].userData.set(true);
  me.gs = Math.min(FAST, me.gs + 2.5);
  g.sound('ring');
}

function finishRoute(g, r) {
  const { p } = g, { w } = r, time = Math.round(r.t * 10) / 10, old = p.routes[w.id], was = medalOf(w, old), now = medalOf(w, time), won = [];
  stopRoute(g);
  p.routes[w.id] = old ? Math.min(old, time) : time;
  const level = Math.min(p.level + 1, g.world.levelAt(w.x, w.z));
  if (was < 1) { const n = 40 + level * 12; p.gold += n; g.gainXp(Math.round(R.xpWorth(level) * 0.1)); won.push(`${fmt(n)} goud`); }
  if (was < 2 && now >= 2) { const n = 6 + Math.round(level / 2); p.essence += n; won.push(`${n} essentie`); }
  if (was < 3 && now >= 3) { g.tally('goldFlights'); p.skillPoints++; p.bonusSkill++; won.push('1 vaardigheidspunt'); }
  w.stone.label = windLabel(p, w);
  g.tally('flights');
  g.ui.banner(`${MEDALS[now][0]}! ${sec(time)}`, won.length ? `Je krijgt ${won.join(' en ')}` : old && time < old ? 'Een nieuw record' : now < 3 ? `Goud is ${sec(w.route.gold)} of sneller` : title(w), MEDALS[now][1]);
  g.sound(now > was ? 'victory' : 'questdone');
  checkReady(g);
  g.changed();
}
