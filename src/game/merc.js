// De huurling die met je meeloopt: volgen, vechten, uitwijken, praten, neergaan en weer opstaan.
// Vijanden kunnen het op hem gemunt hebben. Zo'n vijand krijgt hem tijdens zijn beurt als `g.me`, zie foeOf.
import * as R from './rules.js';
import { BONDS, HIRE_DAY, MERCS, SNIK_GOLD, SNIK_SPOIL } from '../data/mercs.js';
import { itemLook } from '../gfx/gear.js';
import { makeModel } from '../gfx/models.js';
import { dispose } from '../gfx/build.js';
import { flash } from '../gfx/material.js';
import { TS } from '../world/dungeon.js';
import { landing, toward } from './steps.js';
import { HOME } from '../isles/index.js';
import { angleDiff, angleTo, clamp, dist, pick, rand } from '../core/util.js';
import { addBond, addDays, giftFor, hirePrice, isOpen, known, mercStats, roomFor } from './hire.js';
import { afflict, hurtMob } from './combat.js';
import { drop, removeDrop, spoilsOf } from './loot.js';
import { fire, inside } from './shots.js';
import { onEvent } from './quests.js';
import { pay } from './town.js';

/** Verandert zodra hij iets anders draagt. */
const outfit = (p, id) => Object.values(known(p, id).gear).map((i) => i.id + i.plus).join();
/** Zo ziet een huurling eruit, met de gear die jij gegeven hebt. */
export function mercModel(p, id) {
  const M = MERCS[id], { gear } = known(p, id), L = (s) => gear[s] && itemLook(gear[s]), a = L('armor'), h = L('helm'), m = { kind: 'humanoid', ...M.look, weapon: gear.weapon?.kind || M.weapon, gear: L('weapon') };
  if (a) { m.cloth = a.color; m.plate = a.tier > 1 ? a.trim : undefined; }
  if (h) { m.helm = h.color; m.hair = undefined; }
  if (gear.pants) m.legs = L('pants').color;
  if (gear.boots) m.boots = L('boots').color;
  if (gear.cape) m.cape = L('cape').color;
  return m;
}

// ---------- Aan het vuur ----------
/** Wie met je meeloopt of nog niet gekomen is, zit niet bij het vuur. */
export function seatMercs(g) {
  const { p, main } = g;
  for (const n of g.people[HOME]) {
    if (!MERCS[n.id]) continue;
    const away = !isOpen(p, n.id) || p.hire?.id === n.id, worn = outfit(p, n.id);
    if (n.worn !== worn) { n.worn = worn; dress(main.group, n, mercModel(p, n.id)); }
    if (n.away === away) continue;
    n.away = away;
    n.rig.group.visible = !away;
    if (away) main.space.remove(n.solid); else main.space.add(n.solid);
  }
}
function dress(parent, n, model) {
  const { group } = n.rig, rig = makeModel(model);
  rig.group.position.copy(group.position);
  rig.group.rotation.copy(group.rotation);
  rig.group.visible = group.visible;
  parent.remove(group);
  dispose(group);
  parent.add(rig.group);
  n.rig = rig;
}

// ---------- Contract ----------
/** Inhuren of een dag erbij kopen. Vanzelf meelopen of verlengen gebeurt nooit. */
export function hire(g, id, days) {
  const { p } = g, same = p.hire?.id === id;
  if (!isOpen(p, id) || !roomFor(p, id, days) || !pay(g, hirePrice(p, id, days))) return false;
  addDays(p, id, days);
  g.sound('buy');
  if (same) p.hire.left += days * HIRE_DAY;
  else {
    if (p.hire) goHome(g);
    p.hire = { id, left: days * HIRE_DAY, close: false };
    g.tally('hires');
    join(g, g.npcs.find((n) => n.id === id));
    onEvent(g, 'hire');
    g.sound('questdone');
  }
  say(g, same ? 'again' : 'hire', true);
  g.changed();
  return true;
}
/** Zet de ingehuurde huurling naast je neer; ook als je een bewaard spel verdergaat. */
export function join(g, from) {
  const { p, me } = g, { id } = p.hire, d = mercStats(p, id), rig = makeModel(mercModel(p, id)), at = from && dist(from, me) < 20 ? from : me;
  g.stage.scene.add(rig.group);
  g.merc = {
    merc: true, id, M: MERCS[id], d, rig, worn: outfit(p, id), x: at.x, y: at.y, z: at.z, r: 0.34, h: Math.min(1.7, rig.height), yaw: from?.yaw || 0, vx: 0, vz: 0, st: {}, inv: 0, hidden: 0, dead: false,
    hp: d.maxHp, maxHp: d.maxHp, t: 0, walk: 0, move: 0, cd: 0.8, act: 3, look: 0, heal: 2, light: 0, hits: 0, calm: 9, stuck: 0, flash: 0, sayT: 0, idle: rand(30, 60), level: p.level, area: g.area, zone: g.zone, told: new Set([g.zone]),
    help: { kind: 'huurling', r: 2.8, label: `Help ${MERCS[id].short} overeind` },
  };
  seatMercs(g);
}
/** Terug naar het vuur. Wat je hem gaf, houdt hij aan tot je het terugvraagt. */
export function goHome(g) {
  const a = g.merc;
  g.p.hire = null;
  if (a) {
    g.particles.burst(a.x, a.y + 0.9, a.z, { n: 26, color: [a.M.color, '#ffffff'], speed: 1.6, up: 2.4, size: 0.12, life: 0.9, glow: 1.6, gravity: -0.6, spread: 0.4 });
    g.stage.scene.remove(a.rig.group);
    dispose(a.rig.group);
    g.merc = null;
    g.trail = null;
  }
  seatMercs(g);
  g.changed();
}
function contract(g, a) {
  const { hire: h } = g.p, { short } = a.M;
  if (h.left > 60) a.warned = false; else if (!a.warned) { a.warned = true; if (h.left > 0) { say(g, 'soon', true); g.ui.msg(`Nog een minuut, dan is het contract met ${short} om. Druk op V om bij te betalen.`, '#ffcf8a'); } }
  if (h.left > 0) { a.last = null; return; }
  h.left = 0;
  // Niemand gaat halverwege een kerker of een gevecht weg. In de Afgrond is dat tot de volgende verdieping.
  if (g.dungeon && (!a.last || a.last === g.dungeon)) { if (!a.last) { a.last = g.dungeon; say(g, 'stay', true); } return; }
  if (a.calm < 3 || g.me.dead || g.locked) return;
  say(g, 'bye', true);
  g.ui.msg(`Het contract met ${short} is om. Je vindt ${short} weer bij het vuur achter de smidse.`, '#ffcf8a');
  goHome(g);
}
/** Andere gear, een level erbij of een betere band: opnieuw uitrekenen en aankleden. */
export function refit(g) {
  const a = g.merc;
  if (!a) return;
  const k = a.hp / a.maxHp, worn = outfit(g.p, a.id);
  a.d = mercStats(g.p, a.id);
  a.maxHp = a.d.maxHp;
  a.hp = a.dead ? 0 : Math.max(1, Math.round(k * a.maxHp));
  if (a.worn !== worn) dress(g.stage.scene, a, mercModel(g.p, a.id));
  a.worn = worn;
}

// ---------- Praten ----------
export function tell(g, text) {
  const a = g.merc;
  if (!a || !text) return;
  a.sayT = g.t + 7;
  a.idle = rand(70, 130);
  a.line = text;
  g.ui.say(a.M.short, text, a.M.color);
  g.sound('talk', a);
}
/** Een zin die past bij wat er gebeurt; nooit twee keer dezelfde na elkaar. */
export function say(g, key, force = false) {
  const a = g.merc, list = a?.M.lines[key];
  if (!list || (!force && a.sayT > g.t)) return;
  const other = list.filter((x) => x !== a.line);
  tell(g, pick(other.length ? other : list));
}
function chat(g, a, dt) {
  const { me, p, dungeon: D } = g;
  if (p.level > a.level) { a.level = p.level; refit(g); say(g, 'level'); }
  if (me.hp < g.d.maxHp * 0.3 && !me.dead && !(a.lowT > g.t)) { a.lowT = g.t + 40; say(g, 'low', true); }
  if (g.boss && a.boss !== g.boss) { a.boss = g.boss; g.after(1.8, () => say(g, 'boss', true)); }
  if (D) {
    const w = D.breakables.find((b) => b.type === 'muur'), { riddle } = D;
    if (w && !a.told.has(w) && dist(w, a) < 8 && g.area.space.sees(a.x, a.y + 1.4, a.z, w.x + w.nx * 0.6, w.y + 1.4, w.z + w.nz * 0.6)) { a.told.add(w); say(g, 'wall', true); }
    if (riddle && !riddle.done && !a.told.has(riddle) && D.roomAt(me.x, me.z) === riddle.room) { a.told.add(riddle); g.after(4, () => say(g, 'riddle')); }
  } else if (g.zone !== a.zone) {
    a.zone = g.zone;
    if (!a.told.has(g.zone)) { a.told.add(g.zone); const line = a.M.lines.zones[g.zone]; g.after(4, () => { if (g.merc === a) tell(g, line); }); }
  }
  const dark = g.night > 0.5;
  if (dark && a.dark === false && !D && !g.safe) say(g, 'night');
  a.dark = dark;
  if (a.calm > 6 && !g.safe && !g.fish && (a.idle -= dt) <= 0) say(g, 'idle');
}

// ---------- Vijanden en klappen ----------
/** Op wie heeft deze vijand het gemunt? Geeft de huurling terug, of null als dat de speler is. */
export function foeOf(g, m) {
  const a = g.merc;
  if (!a || a.dead || !m.awake || m.dead || dist(m, a) > 24) return null;
  if (g.hero.dead || m.lured > g.t) return a;
  if (!m.act && !m.atk && !(m.foeT > g.t)) {
    // Wie dichterbij staat en harder roept, krijgt de meeste vijanden
    const A = dist(m, a), H = dist(m, g.hero);
    m.foeT = g.t + rand(1.4, 2.8);
    m.foe = Math.random() < clamp(a.M.lure * (m.boss ? 0.7 : 1) * (g.hero.hidden > g.t ? 3 : (2 * (H + 1)) / (A + H + 2)), 0, 0.92);
  }
  return m.foe ? a : null;
}
export function hurtMerc(g, raw, level, o = {}) {
  const a = g.merc;
  if (!a || a.dead || g.safe || a.inv > g.t) return 'niets';
  // Hij kan niet zo goed uitwijken als jij, dus hij vangt wat minder
  const dmg = Math.max(1, Math.round(R.incomingDamage(raw * rand(0.9, 1.1), level, g.p, a.d) * (o.kind === 'melee' ? 0.45 : 0.32) * (a.guard > g.t ? 0.55 : 1)));
  a.hp -= dmg;
  a.flash = 0.1;
  a.hurtT = g.t;
  g.sound(a.guard > g.t ? 'block' : 'hit', a);
  g.particles.burst(a.x, a.y + a.h * 0.6, a.z, { n: 6, color: a.guard > g.t ? ['#ffe9a0', '#ffffff'] : '#a8241c', speed: 2.6, up: 1.4, size: 0.09, life: 0.45, floor: a.y });
  if (a.hp <= 0) fall(g, a);
  return 'geraakt';
}
function fall(g, a) {
  a.hp = 0;
  a.dead = true;
  a.downT = 0;
  a.swing = a.foe = null;
  for (const m of g.mobs) { m.foe = false; m.lured = 0; }
  say(g, 'down', true);
  g.ui.msg(`${a.M.short} ligt op de grond! Ga erheen en druk op E.`, '#ff8a6a');
}
export function helpUp(g, k = 0.5) {
  const a = g.merc;
  if (!a?.dead) return;
  a.dead = false;
  a.hp = Math.round(a.maxHp * k);
  a.inv = g.t + 2;
  a.cd = 0.6;
  g.particles.burst(a.x, a.y + 0.8, a.z, { n: 22, color: [a.M.color, '#ffffff'], speed: 1.8, up: 2.6, size: 0.1, life: 0.8, glow: 1.8, gravity: 0 });
  g.sound('heal', a);
  say(g, 'up', true);
}
/** Een vijand is verslagen terwijl jullie samen zijn. */
export function mercKill(g, m) {
  const a = g.merc, { p } = g;
  if (!a || dist(a, m) > 30) return;
  if (a.id === 'snik' && !a.dead) {
    if (m.gold) g.gold(m.x, m.y + 0.6, m.z, Math.max(1, Math.round(m.gold * SNIK_GOLD)));
    const list = spoilsOf(m.kind, m.level);
    if (list?.length && Math.random() < SNIK_SPOIL) { drop(g, m.x, m.y + 0.7, m.z, { type: 'spoil', id: pick(list), n: 1 }); g.popup('Snik vond nog iets!', a.M.color); }
  }
  if (m.boss && !m.giant) onEvent(g, 'duo');
  const rank = addBond(p, a.id, m.boss ? 10 : m.elite ? 3 : 1);
  if (!rank) return;
  refit(g);
  g.ui.banner(BONDS[rank].name, `${a.M.short} wordt sterker en vraagt minder goud. Druk op V voor een nieuw verhaal.`, a.M.color);
  g.sound('questdone');
  if (rank === BONDS.length - 1) { const item = giftFor(p, a.id); g.after(2.5, () => { g.give(item); g.ui.loot(item, R.isUpgrade(p, item)); g.sound('legend'); }); g.tally('friends'); }
  g.changed();
}

// ---------- Lopen ----------
/** Jouw spoor, zodat hij dezelfde weg kan nemen. */
function track(g) {
  const { me } = g, t = (g.trail ||= []), last = t.at(-1);
  if (last && dist(last, me) > 6) t.length = 0;
  if (me.grounded && (!last || dist(last, me) > 0.9)) { t.push({ x: me.x, y: me.y, z: me.z }); if (t.length > 60) t.shift(); }
}
/** Recht op je af als dat kan, en anders langs het verste stuk van je spoor waar hij zo naartoe kan. In een kerker kent hij de weg. */
function route(g, a) {
  const { me, trail } = g, { space } = g.area;
  if (g.dungeon) return g.dungeon.paths.lead(a, me, 0.4);
  // Links en rechts van hem moet er plaats zijn, anders blijft hij aan elke hoek haken
  const fits = (q) => {
    const D = dist(q, a), w = 0.3 / (D || 1), sx = (q.z - a.z) * w, sz = (a.x - q.x) * w;
    return D < 16 && [1, -1].every((k) => space.sees(a.x + sx * k, a.y + 0.7, a.z + sz * k, q.x + sx * k, q.y + 0.7, q.z + sz * k));
  };
  if (fits(me)) return me;
  let i = trail.length - 1;
  while (i >= 0 && !fits(trail[i])) i--;
  if (i < 0) i = trail.reduce((b, q, n) => (b < 0 || dist(q, a) < dist(trail[b], a) ? n : b), -1);
  // Staat hij er al? Dan een stap verder: jij kon er ook langs
  return (i >= 0 && dist(trail[i], a) < 0.5 ? trail[i + 1] : trail[i]) || me;
}
/** Te ver weg of vast: hij staat zo weer een paar passen achter je. */
function beside(g, a, fits = () => true) {
  const { me, trail } = g, { space } = g.area, at = (turn, d) => ({ x: me.x + Math.sin(me.yaw + turn) * d, y: me.y, z: me.z + Math.cos(me.yaw + turn) * d });
  const spots = [...(trail || []).filter((t) => dist(t, me) > 2 && dist(t, me) < 8).reverse(), at(0, 1.4), at(1.6, 1.2), at(-1.6, 1.2)];
  const q = spots.find((t) => fits(t) && space.free(t.x, t.z, a.r, t.y) && space.sees(me.x, me.y + 0.9, me.z, t.x, t.y + 0.9, t.z)) || me;
  a.x = q.x; a.z = q.z;
  a.y = g.area.floor(a.x, a.z, me.y + 1.5);
  a.stuck = 0;
  a.way = null;
}
/** Het hek van de baas valt dicht: hij glipt net op tijd mee naar binnen. */
export function slipIn(g, room) {
  const a = g.merc, D = g.dungeon, inside = (q) => Math.abs(q.x - D.X(room.x)) < (room.hw - 0.4) * TS && Math.abs(q.z - D.Z(room.y)) < (room.hh - 0.4) * TS;
  if (!a || inside(a)) return;
  if (a.dead) helpUp(g, 0.4);
  beside(g, a, inside);
  g.trail = [];
}
/** Een stap in een richting, om obstakels en lava heen. */
function step(g, a, ang, speed, dt, face = true) {
  const { area } = g, s = speed * dt;
  if (a.sideT > 0) { a.sideT -= dt; ang += a.side * 1.15; }
  const sx = Math.sin(ang), cz = Math.cos(ang), hot = (x, z) => area.hot(x, z, area.floor(x, z, a.y + 1));
  // Vast? Dan even schuin, naar de kant waar plaats is; hielp dat niet, dan naar de andere kant
  const turn = () => {
    const open = [1, -1].filter((k) => area.space.free(a.x + Math.sin(ang + k * 1.15) * 0.7, a.z + Math.cos(ang + k * 1.15) * 0.7, a.r * 0.9, a.y));
    a.side = open.length === 1 ? open[0] : a.sideAt > g.t - 1.5 ? -a.side : pick([1, -1]);
    a.sideAt = g.t;
    a.sideT = rand(0.25, 0.55);
  };
  if (hot(a.x + sx, a.z + cz) && !hot(a.x, a.z)) { if (!(a.sideT > 0)) turn(); a.stuck += dt; return; }
  const x = a.x, z = a.z;
  area.space.move(a, sx * s, cz * s, 1.2);
  const went = Math.hypot(a.x - x, a.z - z);
  if (went < s * 0.45 && !(a.sideT > 0)) turn();
  a.stuck = went < s * 0.35 ? a.stuck + dt : Math.max(0, a.stuck - dt * 2);
  a.walk += went / Math.max(0.5, a.rig.scale);
  a.move = Math.min(1.3, went / dt / 5);
  if (face) a.yaw += clamp(angleDiff(ang, a.yaw), -dt * 10, dt * 10);
}
const face = (a, q, dt) => { a.yaw += clamp(angleDiff(angleTo(a, q), a.yaw), -dt * 11, dt * 11); };
/** Staat hij in een vlek die zo ontploft? Dan de kortste weg eruit. */
function escape(g, a) {
  for (const e of g.dangers) {
    if (!(e.dmg > 0) || e.time - e.t > 1.1 || !inside(e, a.x, a.z)) continue;
    if (!(e.seen ||= rand(0.01, 1)) || e.seen < (a.id === 'dirk' ? 0.45 : 0.2)) continue; // soms ziet hij het te laat
    if (e.shape === 'line') { const side = (a.x - e.x) * Math.cos(e.angle) - (a.z - e.z) * Math.sin(e.angle); return e.angle + (side < 0 ? -1 : 1) * Math.PI / 2; }
    return dist(a, e) < 0.3 ? a.yaw : angleTo(e, a);
  }
  return null;
}

/** Staat hij tijdens een gevecht in jouw beeld? Dan opzij, naar de kant waar hij al staat. */
function aside(g, a, m, dt) {
  const { me } = g, D = dist(a, me), at = angleTo(me, a), off = angleDiff(at, me.yaw + Math.PI);
  if (me.dead || D > 7 || D > dist(m, me) + 0.5 || Math.abs(off) > 0.14 + 0.55 / Math.max(0.6, D)) return;
  const { stuck } = a;
  step(g, a, at + (off < 0 ? -1 : 1) * Math.PI / 2, 4.5, dt, false);
  a.stuck = stuck;
}

// ---------- Vechten ----------
function target(g, a) {
  const { me } = g, near = g.p.hire.close ? 7 : 15;
  let best = null, score = 1e9;
  for (const m of g.mobs) {
    if (m.dead || m.buried || m.gone || !m.awake || (m.hov > 2.6 && !a.M.far)) continue;
    const D = dist(m, a);
    if (dist(m, me) > near || D > 20) continue;
    const s = D + dist(m, me) * 0.35 - (m.hitT > g.t - 2 ? 2.5 : 0) - (m.foe ? 1.5 : 0) + (m === a.foe ? -1 : 0);
    if (s < score && g.area.space.sees(a.x, a.y + 1.3, a.z, m.x, m.y + m.h * 0.6, m.z)) { score = s; best = m; }
  }
  return best;
}
const alive = (m) => m && !m.dead && !m.gone && !m.buried;
const often = (a) => clamp((a.d.weapon.speed / a.d.hasteMult) * 1.5, 0.7, 1.6);
/** Zet een klap in; op de helft van de beweging is hij raak. */
function swing(a, dur, hit) { a.swing = { t: 0, dur, hit }; }

const shot = (g, a, m, dmg, o = {}) => {
  const from = { x: a.x + Math.sin(a.yaw) * 0.4, y: a.y + a.h * 0.74, z: a.z + Math.cos(a.yaw) * 0.4 }, speed = o.speed || 36, q = angleTo(from, m) + (o.spread || 0), D = Math.max(0.5, dist(from, m)), far = dist(from, m) / speed;
  fire(g, { ...from, to: { x: from.x + Math.sin(q) * D, y: m.y + m.h * 0.6 + far * far * 0.5, z: from.z + Math.cos(q) * D }, mine: true, ally: a, kind: 'arrow', type: 'phys', gravity: 1, life: 1.6, knock: 1, dmg, speed, ...o });
};
const HIT = {
  dirk(g, a, m, dmg) {
    const stun = ++a.hits % 4 === 0;
    hurtMob(g, m, dmg, { kind: 'ally', knock: stun ? 6 : 3, from: a });
    if (stun) { afflict(g, m, 'stun', 1.2); g.sound('block', a); g.fx.ring(m.x, m.y + 0.2, m.z, 1.8, { color: a.M.color, time: 0.3, size: 0.2 }); }
    for (const n of g.mobs) if (n !== m && alive(n) && n.awake && dist(n, m) < 1.9 + n.r) hurtMob(g, n, dmg * 0.5, { kind: 'ally', knock: 2, from: a });
  },
  jet(g, a, m, dmg) { shot(g, a, m, dmg); g.sound('bow', a); },
  linde(g, a, m, dmg) { shot(g, a, m, dmg, { kind: 'orb', color: '#ffe9a0', type: 'holy', speed: 21, homing: 0.5, gravity: 0, life: 2.4 }); g.sound('cast', a); },
  snik(g, a, m, dmg) { hurtMob(g, m, dmg, { kind: 'ally', knock: 0.5, from: a }); },
};
/** Eens in de zoveel tellen iets bijzonders. Geeft terug hoe lang het duurt voor het weer kan. */
const SPECIAL = {
  dirk(g, a) {
    const near = g.mobs.filter((m) => alive(m) && m.awake && dist(m, a) < 9);
    if (!near.length) return 0;
    for (const m of near) { m.lured = g.t + (m.boss ? 3 : 4.5); m.foe = true; m.foeT = g.t + 5; }
    a.guard = g.t + 4.5;
    g.fx.ring(a.x, a.y + 0.15, a.z, 8, { color: a.M.color, time: 0.5, size: 0.3 });
    g.sound('growl', a);
    say(g, 'fight');
    return 9;
  },
  jet(g, a, m) {
    if (dist(a, m) > 15) return 0;
    swing(a, 0.7, () => { for (const k of [-1, 0, 1]) shot(g, a, m, a.d.dps * 0.9, { spread: k * 0.09, onHit: (n) => afflict(g, n, 'slow', 2) }); g.sound('bow', a); });
    if (Math.random() < 0.4) say(g, 'fight');
    return 7;
  },
  linde(g) { if (Math.random() < 0.35) say(g, 'fight'); return 14; },
  snik(g, a, m) {
    const x = m.x - Math.sin(m.yaw) * (m.r + 0.8), z = m.z - Math.cos(m.yaw) * (m.r + 0.8), y = dist(a, m) > 9 ? null : landing(g, x, z, a.r, m.base);
    if (y === null) return 0;
    const puff = () => g.particles.burst(a.x, a.y + 0.6, a.z, { n: 12, color: ['#5a4a8a', '#9be05a'], speed: 2, up: 1, size: 0.12, life: 0.5, gravity: 0 });
    puff();
    a.x = x; a.z = z; a.y = y;
    a.yaw = angleTo(a, m);
    puff();
    swing(a, 0.4, () => { if (alive(m)) { hurtMob(g, m, a.d.dps * 2.4, { kind: 'ally', knock: 1, from: a }); afflict(g, m, 'poison', 4, a.d.dps * 0.2); } });
    if (Math.random() < 0.4) say(g, 'fight');
    return 8;
  },
};
/** Linde: genezen zodra je gewond bent, en een schild als het misgaat. */
function care(g, a, dt) {
  const { me, d } = g, k = me.hp / d.maxHp;
  a.heal -= dt; a.light -= dt;
  if (me.dead || dist(a, me) > 15) return false;
  if (k < 0.32 && a.light <= 0) { a.light = 35; g.setBuff('guard', 5, 0.35, 'Schild van licht'); g.fx.ring(me.x, me.y + 0.1, me.z, 2.4, { color: '#ffe9a0', time: 0.6, size: 0.3 }); g.sound('shrine', a); }
  if (k > 0.75 || a.heal > 0 || a.swing) return false;
  a.heal = 6.5;
  swing(a, 0.8, () => {
    g.heal(Math.min(d.maxHp * 0.25, a.d.dps * 1.6));
    g.fx.bolt({ x: a.x, y: a.y + 1.6, z: a.z }, { x: me.x, y: me.y + 1, z: me.z }, '#ffe9a0', 0.3);
    g.particles.burst(me.x, me.y + 0.4, me.z, { n: 16, color: ['#ffe9a0', '#7aff9a'], speed: 1, up: 2.4, size: 0.09, life: 0.9, gravity: -0.6, glow: 2, spread: 0.6 });
    g.sound('heal', a);
  });
  return true;
}

// ---------- Elke tel ----------
export function updateMerc(g, dt) {
  const a = g.merc, { me, p } = g;
  if (!a) return;
  a.t += dt;
  if (!g.safe && !me.dead && !g.locked) p.hire.left = Math.max(0, p.hire.left - dt);
  a.calm = g.mobs.some((m) => m.awake && !m.dead && dist(m, me) < 22) ? 0 : a.calm + dt;
  contract(g, a);
  if (g.merc !== a) return;
  track(g);
  if (a.area !== g.area) { a.area = g.area; g.trail = []; beside(g, a); } else if (dist(a, me) > 30 || (Math.abs(a.y - me.y) > 9 && !me.glide && me.grounded) || (a.stuck > 1.8 && dist(a, me) > 4)) { if (a.dead) helpUp(g, 0.4); beside(g, a); }
  for (const k of ['cd', 'act', 'look', 'flash']) a[k] -= dt;
  if (a.dead) lie(g, a, dt); else { chat(g, a, dt); act(g, a, dt); }
  if (g.merc === a) draw(g, a, dt);
}
function lie(g, a, dt) {
  a.downT += dt;
  a.move = 0;
  Object.assign(a.help, { x: a.x, y: a.y, z: a.z });
  if (a.calm > 6) helpUp(g, 0.6);
}
function act(g, a, dt) {
  const { me } = g, pace = g.d.moveSpeed * (me.horse ? 2 : 1.3) + 0.8;
  if (a.calm > 4 && a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.08 * dt);
  a.move *= 0.8;
  if (a.swing) {
    const s = a.swing;
    s.t += dt / s.dur;
    if (!s.done && s.t >= 0.5) { s.done = true; s.hit(); }
    if (s.t >= 1) a.swing = null;
  }
  const out = escape(g, a);
  if (out !== null) return step(g, a, out, 8, dt);
  if (a.id === 'linde') care(g, a, dt);
  if (a.look <= 0) { a.look = 0.3; a.foe = me.dead || g.safe ? null : target(g, a); a.way = null; }
  if (!a.way || (a.way !== me && dist(a, a.way) < 0.45)) a.way = route(g, a);
  const m = alive(a.foe) ? a.foe : null;
  if (m && dist(a, me) < 19) {
    const { near = 0, far } = a.M, D = dist(a, m), reach = far || m.r + 1.35;
    if (a.act <= 0 && !a.swing) a.act = SPECIAL[a.id](g, a, m) || 1;
    if (D > reach) step(g, a, toward(g, a, m, 0.4), Math.min(pace, 7.5), dt);
    else {
      if (D < near && !a.swing) step(g, a, angleTo(m, a), 4.6, dt, false);
      aside(g, a, m, dt);
      face(a, m, dt);
      if (a.cd <= 0 && !a.swing && Math.abs(angleDiff(angleTo(a, m), a.yaw)) < 0.6) { a.cd = often(a); swing(a, Math.min(0.62, a.cd * 0.85), () => { if (alive(m) && (far || dist(a, m) < reach + 1)) HIT[a.id](g, a, m, a.d.dps * often(a)); }); }
    }
    return;
  }
  // Snik raapt op wat er ligt
  if (a.id === 'snik') { const c = g.drops.find((e) => e.type !== 'item' && e.t > 0.6 && dist(e, a) < 9 && dist(e, me) < 14); if (c) { if (dist(a, c) < 0.8) { if (g.pickup(c) !== false) removeDrop(g, c); } else step(g, a, toward(g, a, c, 0.4), 7.5, dt); return; } }
  if (g.indoors) return; // in jouw huis is het klein: hij wacht buiten
  const q = a.way || me, D = dist(a, me), want = q === me ? 2.6 : 0.3;
  if (D < 0.95 && !g.fish) step(g, a, D > 0.05 ? angleTo(me, a) : me.yaw, 2.5, dt, false); // even opzij
  else if (dist(a, q) > want && (D > 3.4 || a.going || q !== me)) { a.going = true; step(g, a, angleTo(a, q), Math.min(pace, 1.6 + (dist(a, q) - want + (q === me ? 0 : 4)) * 2.4), dt); } else { a.going = false; a.stuck = 0; if (D < 7) face(a, me, dt * 0.4); }
}
function draw(g, a, dt) {
  const { area, me } = g, { rig } = a, f = area.floor(a.x, a.z, a.y + 1.4), deep = area.water(a.x, a.z), y = deep > 1.15 ? f + deep - 1.15 : f;
  a.y += clamp(y - a.y, -14 * dt, 10 * dt);
  rig.group.visible = dist(a, me) < 95 && !g.indoors;
  if (!rig.group.visible) return;
  const k = a.dead ? Math.min(1, a.downT / 0.4) : 0;
  rig.group.position.set(a.x, a.y + k * 0.22, a.z);
  rig.group.rotation.set(-k * 1.45, a.yaw, 0);
  rig.skin(a.flash > 0 ? flash : null);
  rig.animate({ t: a.dead ? 0 : a.t, walk: a.walk, move: a.move, atk: a.swing ? clamp(a.swing.t, 0, 1) : 0, hover: 0, talk: a.sayT - 4 > g.t, block: a.guard > g.t && !a.swing });
}
