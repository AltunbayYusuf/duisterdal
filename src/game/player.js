// De speler: lopen, springen, zwemmen, wegduiken, blokken en aanvallen.
import { angleDiff, angleTo, clamp, dist, lerp, rand } from '../core/util.js';
import { hurtMob, hurtPlayer, afflict, tickPlayerStatus, ELEMENT } from './combat.js';
import { fire, pool } from './shots.js';
import { updateSkills } from './abilities.js';
import { wings, soar, boost, plunge, crash } from './glide.js';
import { leapLand } from './forms.js';
import { WATER } from '../world/terrain.js';
import { factor, find, powers } from '../isles/fights.js';
import { springUp } from './spring.js';
import { breathe, dive, soak } from './diep.js';
import { cloudWalk, flyHurl, remember, sneeze } from './clouds.js';

export const EYE = 1.62;
const GRAVITY = 20, JUMP = 7.3, DASH_TIME = 0.2, DASH_SPEED = 19;
export const DASHES = 2, DASH_CD = 1.7, RIDE = 1.85;
/** Moment in de zwaai waarop de klap valt. */
const STRIKE = { slash: 0.36, smash: 0.5, thrust: 0.34, stab: 0.32, bow: 0.34, crossbow: 0.1, staff: 0.32 };

export const newBody = () => ({ x: 0, y: 0, z: 0, r: 0.36, h: 1.75, head: 1.5, over: true, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, hp: 1, mana: 1, st: {}, inv: 0, hidden: 0, dashes: DASHES, dashT: 0, dashCd: 0, guard: 1, cd: 0, combo: 0, comboT: 0, walk: 0, camY: 0, air: 0, zoom: 0, potCd: 0, glide: false, gs: 0, high: 0, lean: 0, plunge: false });

/** Kijkrichting als eenheidsvector. */
export function view(me) {
  const c = Math.cos(me.pitch);
  return [-Math.sin(me.yaw) * c, Math.sin(me.pitch), -Math.cos(me.yaw) * c];
}

/** Waar kijkt de speler naar? Geeft het punt en eventueel de vijand. pad maakt het doel ruimer. */
export function aim(g, range = 40, pad = 0.25) {
  const { me } = g, [dx, dy, dz] = view(me), x = me.x, y = me.camY + EYE, z = me.z;
  let best = range, mob = null;
  const flat = dx * dx + dz * dz || 1e-6;
  for (const m of g.mobs) {
    if (m.dead || m.buried) continue;
    const t = clamp(((m.x - x) * dx + (m.z - z) * dz) / flat, 0, best), hy = y + dy * t;
    if (t <= 0 || t >= best) continue;
    if (Math.hypot(x + dx * t - m.x, z + dz * t - m.z) < m.r + pad && hy > m.y - pad && hy < m.y + m.h + pad) { best = Math.max(0.5, t - m.r); mob = m; }
  }
  const { space } = g.area;
  for (let t = 0.6; t < best; t += 0.5) if (space.hit(x + dx * t, y + dy * t, z + dz * t)) { best = t; mob = null; break; }
  return { x: x + dx * best, y: y + dy * best, z: z + dz * best, d: best, mob };
}

export function move(g, dt, inp) {
  const { me, d, area } = g, { space } = area;
  me.yaw = inp.yaw;
  me.pitch = inp.pitch;
  if (me.hurl) return flyHurl(g, dt, inp);
  const wind = area.windAt?.(me.x, me.y, me.z);
  wings(g, inp, wind);

  // Wegduiken
  if (me.dashes < DASHES && (me.dashCd += dt) >= DASH_CD) { me.dashCd = 0; me.dashes++; }
  if (inp.dash && me.dashes > 0 && me.glide) boost(g);
  else if (inp.dash && me.dashes > 0 && me.dashT <= 0 && !me.rush && !me.dead && !me.plunge) {
    const l = Math.hypot(inp.mx, inp.mz), f = view({ ...me, pitch: 0 });
    me.dx = l > 0.1 ? inp.mx / l : f[0];
    me.dz = l > 0.1 ? inp.mz / l : f[2];
    me.dashT = DASH_TIME;
    me.dashes--;
    me.inv = Math.max(me.inv, g.t + 0.34);
    me.atk = null;
    if (me.horse) g.dismount();
    if (d.powers.has('mask')) g.nextCrit = true;
    if (d.powers.has('night')) g.nextDouble = 2;
    powers(g, 'dash');
    g.sound('dash');
    g.tally('dashes');
  }

  // Snelheid
  const sky = !g.dungeon && g.world.land.float, depth = sky ? 0 : area.water(me.x, me.z), swamp = d.powers.has('swamp');
  me.swim = depth > 1.1 && me.y < WATER - 0.7;
  me.wade = depth > 0.2 && me.y < WATER;
  let v = d.moveSpeed * (1 + (g.buff.speed?.v || 0));
  if (me.horse) v *= RIDE;
  if (me.st.slow?.until > g.t) v *= 0.6;
  if (me.block) v *= 0.55;
  if (me.zoom > 0.5) v *= 0.6;
  if (me.charge || me.beam) v *= 0.55;
  if (me.atk && !d.weapon.ranged) v *= 0.82;
  if (!swamp) v *= me.swim ? 0.55 : me.wade ? 0.78 : 1;
  if (me.dance) v *= 1.4;
  const len = Math.hypot(inp.mx, inp.mz), k = len > 1 ? 1 / len : 1;
  let wx = inp.mx * k * v, wz = inp.mz * k * v;
  if (me.st.root?.until > g.t || me.dead) wx = wz = 0;

  if (me.dashT > 0) {
    me.dashT -= dt;
    me.vx = me.dx * DASH_SPEED;
    me.vz = me.dz * DASH_SPEED;
    if (me.dashT <= 0) { me.vx *= 0.35; me.vz *= 0.35; }
  } else if (me.rush) rush(g, dt);
  else if (me.glide) soar(g, dt, inp, wind);
  else {
    const acc = me.grounded || me.swim ? 14 : me.wet ? 7 : 4;
    me.vx += (wx - me.vx) * Math.min(1, acc * dt);
    me.vz += (wz - me.vz) * Math.min(1, acc * dt);
  }
  if (me.px || me.pz) { me.vx += me.px * dt * 60 * 0.12; me.vz += me.pz * dt * 60 * 0.12; const q = Math.max(0, 1 - dt * 9); me.px *= q; me.pz *= q; if (Math.abs(me.px) + Math.abs(me.pz) < 0.2) me.px = me.pz = 0; }

  const x0 = me.x, z0 = me.z;
  space.move(me, me.vx * dt, me.vz * dt, me.horse ? 1.1 : 0.62);
  const went = Math.hypot(me.x - x0, me.z - z0);
  me.moving = len > 0.1 && went > 0.2 * dt;
  if (me.grounded) me.walk += went;
  if (!g.dungeon) { const R = Math.hypot(me.x, me.z), { edge } = g.world.terrain; if (R > edge) { me.x *= edge / R; me.z *= edge / R; if (!(g.edgeMsg > g.t)) { g.edgeMsg = g.t + 6; g.ui.msg(g.world.land.float ? 'Verderop zijn er alleen nog maar wolken.' : g.world.land.deep ? 'Verderop wordt de zee te diep. Zelfs voor jou.' : 'De zee is hier te ruw om verder te zwemmen.', '#8fc8e8'); } } }

  // Omhoog en omlaag
  const ground = (g.dungeon ? space.floorAt(me.x, me.z, me.y + 0.62) : area.floor(me.x, me.z, me.y + (me.horse ? 1.1 : 0.62))), swimY = depth > 1.1 ? WATER - 1.05 : -99;
  let floor = Math.max(ground, swimY);
  if (d.powers.has('cloudwalk')) floor = cloudWalk(g, floor, dt);
  const sea = soak(g);
  if (me.wet) dive(g, dt, inp, sea, ground); else {
  if (inp.jump) me.want = g.t + 0.13;
  if (me.want > g.t && !me.dead && !(me.st.root?.until > g.t)) {
    if (me.grounded || me.air < 0.1) { me.vy = JUMP * (me.swim ? 1.2 : me.horse ? 1.12 : 1) * factor(g, 'jump'); me.want = 0; me.grounded = false; me.air = 1; me.flips = d.powers.has('double') ? 1 : 0; g.sound('jump'); } else if (me.flips > 0) { me.flips--; me.vy = Math.max(me.vy, JUMP); me.want = 0; g.sound('jump'); g.particles.burst(me.x, me.y, me.z, { n: 10, color: '#bff0ff', speed: 2, up: -0.5, size: 0.1, life: 0.4, glow: 1.6 }); }
  }
  if (me.grounded && me.vy <= 0 && floor > me.y - 0.62) me.y = Math.max(floor, me.y - 9 * dt); // trappen af zonder te zweven
  if (me.y > floor + 0.02 || me.vy > 0) {
    if (me.plunge) me.vy = Math.max(-28, me.vy - 90 * dt); else if (!me.glide) me.vy -= GRAVITY * dt;
    me.y += me.vy * dt;
    if (g.dungeon && me.vy > 0) { const top = g.dungeon.roof(me.x, me.z) - EYE - 0.35; if (me.y > top) { me.y = Math.max(me.y - me.vy * dt, top); me.vy = 0; } } // je stoot je hoofd
    me.air += dt;
    me.top = me.glide ? me.y : Math.max(me.top ?? me.y, me.y);
    if (me.y <= floor) land(g, floor, depth);
    else me.grounded = me.air < 0.08 && me.vy <= 0;
  } else { me.y = floor; me.vy = 0; me.grounded = true; me.air = 0; me.top = me.y; }
  }
  breathe(g, dt);
  if (me.grounded && g.dungeon?.steady(me.x, me.z)) me.steady = { x: me.x, y: me.y, z: me.z };
  if (me.grounded) springUp(g);
  if (sky) { remember(g); if (me.y < WATER - 2.6) return sneeze(g); }
  me.high = me.y - floor;
  me.camY = me.grounded ? lerp(me.camY, me.y, Math.min(1, dt * 16)) : me.y > me.camY ? lerp(me.camY, me.y, Math.min(1, dt * 26)) : me.y;
  if (Math.abs(me.camY - me.y) > 1.4) me.camY = me.y;

  // Voetstappen en opspattend water
  me.stepD = (me.stepD || 0) + (me.grounded ? went : 0);
  if (me.stepD > (me.horse ? 2.6 : 1.9)) {
    me.stepD = 0;
    const damp = depth > 0 && !me.wade && me.y < WATER; // enkeldiep, zoals op de zoutvlakte
    g.sound(me.wade ? 'wade' : damp ? 'plas' : me.horse && !me.wet ? 'hoof' : 'step');
    if (depth > 0 && me.y < WATER) g.world.sea?.userData.ring(me.x, me.z, me.horse ? 0.8 : 0.5);
    if (damp) g.particles.burst(me.x, WATER + 0.03, me.z, { n: 3, color: ['#e8f4ff', '#ffffff'], speed: 0.9, up: 1.3, size: 0.045, life: 0.4, spread: 0.2 });
    if (me.wade) g.particles.burst(me.x, WATER + 0.05, me.z, { n: 6, color: ['#bfe8ff', '#ffffff'], speed: 1.6, up: 1.8, size: 0.07, life: 0.5, spread: 0.3 });
  }

  // Lava en giftige plassen
  const hot = area.hot(me.x, me.z, me.y);
  me.hotT = hot ? (me.hotT || 0) + dt : 0.4;
  if (hot && me.hotT > 0.5 && !me.dead) {
    me.hotT = 0;
    const lvl = g.area.levelAt(me.x, me.z);
    if (hot === 'gif') { if (!swamp) me.st.poison = { until: g.t + 2.5, dps: d.maxHp * 0.05, level: lvl, tick: 0 }; } else if (hot === 'leegte') { me.mana = Math.max(0, me.mana - d.maxMana * 0.12); me.hp -= Math.round(d.maxHp * 0.04); g.hurtFlash(0.04); if (me.hp <= 0) g.die({ name: 'de leegte' }); } else { me.hp -= Math.round(d.maxHp * 0.11); g.hurtFlash(0.14); g.sound('sizzle'); me.st.burn = { until: g.t + 1.5, dps: d.maxHp * 0.03, level: 1, tick: 0 }; if (me.hp <= 0) g.die({ name: 'gloeiende lava' }); }
  }
  for (const t of g.dungeon?.traps || []) if (t.hit && Math.abs(me.x - t.x) < t.hw + 0.2 && Math.abs(me.z - t.z) < t.hd + 0.2 && Math.abs(me.y - t.y) < 0.7) { g.sound('spikes'); hurtPlayer(g, 6 + g.area.level * 4, g.area.level, { kind: 'area', from: { x: t.x, z: t.z, name: 'een stekelval' } }); }
}

function land(g, floor, depth) {
  const { me } = g, fell = me.top - floor, soft = me.soft || (!g.dungeon && g.world.land.soft);
  me.y = floor;
  me.vy = 0;
  me.grounded = true;
  me.air = 0;
  me.top = floor;
  me.bump = clamp(fell * 0.06, 0, 0.28);
  me.glide = me.soft = false;
  if (g.dungeon?.deep(me.x, me.z)) return g.sink();
  if (me.plunge) { me.plunge = false; if (depth <= 0.8) return crash(g, fell); }
  if (me.rush?.leap) { const { leap } = me.rush; me.rush = null; me.vx *= 0.2; me.vz *= 0.2; return leapLand(g, leap); }
  powers(g, 'land', fell);
  if (depth > 0.8) { if (fell > 1) { g.sound('splash'); g.particles.burst(me.x, WATER, me.z, { n: 20, color: ['#bfe8ff', '#ffffff'], speed: 3, up: 4, size: 0.1, life: 0.8, spread: 0.4 }); } return; }
  if (fell > 1) g.sound('land');
  if (fell > 8 && !me.dead && !soft) { const h = Math.round(g.d.maxHp * (fell - 8) * 0.05); if (h > 0) hurtPlayer(g, h, 1, { kind: 'fall', from: { x: me.x, z: me.z, name: 'een diepe val' } }); }
}

/** Stormloop van de krijger. */
function rush(g, dt) {
  const { me } = g, r = me.rush;
  r.t -= dt;
  me.vx = r.x * r.speed;
  me.vz = r.z * r.speed;
  me.inv = Math.max(me.inv, g.t + 0.1);
  if (r.leap) { if (r.t <= -2) me.rush = null; return; } // de sprongaanval raakt pas bij het neerkomen
  if (r.fire && (r.next = (r.next || 0) - dt) <= 0) { r.next = 0.08; pool(g, { x: me.x, z: me.z, r: 1.3, time: 3.5, kind: 'vuur', mine: true, dps: r.fire }); }
  for (const m of [...g.mobs]) if (!m.dead && !r.hit.has(m) && dist(m, me) < m.r + 1.5 && Math.abs(m.y - me.y) < 2.4) { r.hit.add(m); hurtMob(g, m, r.dmg, { kind: 'skill', knock: 9, heavy: true }); afflict(g, m, 'stun', 1.4); }
  g.breakAround(me.x, me.z, 1.4);
  if (Math.random() < 0.8) g.particles.burst(me.x, me.y + 0.2, me.z, { n: 3, color: ['#ffd27a', '#c8b898'], speed: 1.6, up: 1, size: 0.14, life: 0.5, glow: 1.4 });
  if (r.t <= 0) { me.rush = null; me.vx *= 0.3; me.vz *= 0.3; }
}

/** Hoe lang één aanval duurt. */
export const attackTime = (g) => g.d.weapon.speed / (g.d.hasteMult + (g.buff.haste?.v || 0));

export function fight(g, dt, inp) {
  const { me, d } = g, w = d.weapon;
  me.cd -= dt;
  me.comboT -= dt;

  // Blokken of richten met de rechtermuisknop
  const can = !me.dead && !me.horse && !me.swim && !me.away; // away = je wapen vliegt nog rond
  const block = inp.block && can && !me.glide && d.block > 0 && !me.guardBroken && me.dashT <= 0 && !(me.atk && !me.atk.hit);
  if (block && !me.block) { me.blockAt = g.t; g.sound('raise'); }
  me.block = block;
  me.guard = Math.min(1, me.guard + dt * (me.block ? 0.05 : me.guardBroken ? 0.35 : 0.28));
  if (me.guardBroken && me.guard >= 0.6) me.guardBroken = false;
  me.zoom = lerp(me.zoom, inp.block && can && d.block === 0 ? 1 : 0, Math.min(1, dt * 10));

  if (me.atk) {
    const a = me.atk;
    a.t += dt;
    a.k = a.t / a.dur;
    if (!a.hit && a.k >= a.at) { a.hit = true; if (!g.dungeon?.trick?.swing(g)) { if (w.ranged) shoot(g); else strike(g, a); } }
    if (a.k >= 1) me.atk = null;
  }
  if (me.plunge) return;
  if (inp.attack && can && !w.ranged && !me.grounded && me.high > 3 && me.vy < 3 && !me.rush && me.dashT <= 0 && !g.locked) return plunge(g);
  if (inp.attack && can && me.cd <= 0 && !me.atk && me.dashT <= 0 && !g.casting && !g.locked) {
    if (me.glide && !w.ranged) { me.glide = false; me.folded = g.t + 0.7; }
    if (me.block && me.guard < 0.99 && w.ranged) return;
    const dur = attackTime(g);
    me.combo = me.comboT > 0 ? (me.combo + 1) % 3 : 0;
    me.comboT = dur + 0.55;
    me.atk = { t: 0, k: 0, dur: dur * 0.96, style: w.style, step: me.combo, at: STRIKE[w.style], hit: false };
    me.cd = dur;
    me.hidden = Math.min(me.hidden, g.t + dur * 0.5);
    if (!w.ranged) g.sound(w.style === 'smash' ? 'heavy' : 'swing');
    else if (w.style === 'bow') g.sound('draw');
  } else if (inp.attack && me.horse) g.dismount();
}

/** Een klap van dichtbij: raakt alles binnen bereik en boog. */
function strike(g, a) {
  const { me, d } = g, w = d.weapon, last = a.step === 2, face = me.yaw + Math.PI, eye = me.camY + 1.3;
  const wide = w.style === 'slash' && last, range = w.range + (wide ? 0.4 : 0), arc = w.arc * (wide ? 1.3 : 1), smash = w.style === 'smash';
  const cx = me.x + Math.sin(face) * 1.7, cz = me.z + Math.cos(face) * 1.7, dmg = d.dmg * (last && !smash ? 1.4 : 1);
  let hits = 0;
  for (const m of [...g.mobs]) {
    if (m.dead || m.buried) continue;
    const D = dist(m, me), dy = clamp(eye, m.y, m.y + m.h) - eye;
    let ok;
    if (smash) ok = Math.hypot(m.x - cx, m.z - cz) < w.aoe + m.r && Math.abs(dy) < 2.6;
    else ok = Math.hypot(Math.max(0, D - m.r), dy) < range && (D < m.r + 0.5 || Math.abs(angleDiff(angleTo(me, m), face)) < arc / 2 + Math.atan2(m.r, D));
    if (!ok || (D > 1.6 && !g.area.space.sees(me.x, eye, me.z, m.x, m.y + Math.min(m.h * 0.6, 1.6), m.z))) continue;
    hits++;
    hurtMob(g, m, dmg, { kind: 'melee', knock: smash ? 6 : last ? 5 : 2.2, heavy: last || smash, proc: hits > 1 ? 0.5 : 1 });
    if (w.stun && Math.random() < w.stun) afflict(g, m, 'stun', 1.4);
  }
  if (hits) g.mana(Math.min(3, 1.4 + hits * 0.4), true);
  for (const c of [...g.critters]) if (!c.dead && dist(c, me) < range && Math.abs(angleDiff(angleTo(me, c), face)) < 0.9) g.hitCritter(c);
  for (const b of [...g.area.breakables]) if (dist(b, me) < range + 0.3 && Math.abs(b.y - me.y) < 2.4 && Math.abs(angleDiff(angleTo(me, b), face)) < arc / 2 + 0.35) g.smash(b);
  if (smash) { g.fx.ring(cx, me.y + 0.05, cz, w.aoe, { color: '#e8d8b0', time: 0.32, size: 0.2 }); g.particles.burst(cx, me.y + 0.2, cz, { n: 16, color: ['#b8a888', '#8a7a68'], speed: 3.4, up: 3, size: 0.15, life: 0.6, floor: me.y }); g.shake(0.2); g.sound('thud'); }
  if (hits) g.hitStop = Math.min(0.05, 0.02 + hits * 0.008) * (last || smash ? 1.5 : 1);
}

/** Pijl, bout of magische bol naar het punt waar je kijkt. */
function shoot(g) {
  const { me, d } = g, w = d.weapon, t = aim(g, w.range, 0.12), f = view(me), rx = Math.cos(me.yaw), rz = -Math.sin(me.yaw), zoom = me.zoom > 0.6;
  const x = me.x + f[0] * 0.5 + rx * 0.2, y = me.camY + EYE - 0.16 + f[1] * 0.5, z = me.z + f[2] * 0.5 + rz * 0.2;
  const base = { x, y, z, mine: true, speed: w.shot * (zoom ? 1.25 : 1), dmg: d.dmg * (zoom ? 1.2 : 1), life: 2.4 };
  // Heel dichtbij wijst de lijn naar het doel scheef; dan gewoon rechtdoor.
  const to = t.d < 1.6 ? { x: x + f[0] * 9, y: y + f[1] * 9, z: z + f[2] * 9 } : t;
  const turned = (a) => { const c = Math.cos(a), s = Math.sin(a), dx = to.x - x, dz = to.z - z; return { x: x + dx * c + dz * s, y: to.y, z: z - dx * s + dz * c }; };
  if (w.magic) {
    const color = d.fire ? ELEMENT.fire : d.ice ? ELEMENT.ice : d.shock ? '#a8c8ff' : d.poison ? ELEMENT.poison : '#9a7aff';
    me.casts = (me.casts || 0) + 1;
    if (d.powers.has('stars') && me.casts % 3 === 0) for (const a of [-0.13, 0, 0.13]) fire(g, { ...base, to: turned(a), kind: 'orb', color: '#ffe98a', size: 1.2, type: 'magic', splash: w.splash, homing: 0.8, dmg: base.dmg * 0.7, proc: 0.5 });
    else fire(g, { ...base, to, kind: 'orb', color, size: 1.15, type: 'magic', splash: w.splash, homing: 0.45 });
    g.sound('cast');
    return;
  }
  const pierce = (w.pierce || 0) + (d.powers.has('endless') ? 1 : 0) + (Math.random() * 100 < d.pierce ? 1 : 0), kind = w.style === 'crossbow' ? 'bolt' : 'arrow';
  if ([...d.powers].some((k) => find('POWERS', k)?.shot?.(g, base, to))) { me.kick = 1; return; }
  const many = d.powers.has('twin') && Math.random() < 0.35 ? [-0.09, 0, 0.09] : [0];
  for (const a of many) fire(g, { ...base, to: turned(a), kind, color: '#ffffff', pierce, gravity: 1.5, knock: kind === 'bolt' ? 5 : 2, boom: d.powers.has('blast') ? 2.2 : 0, heavy: kind === 'bolt' });
  g.sound(kind === 'bolt' ? 'crossbow' : 'bow');
  me.kick = 1;
}

/** Alles wat vanzelf gaat: herstel, afkoelen, bijwerkingen. */
export function recover(g, dt) {
  const { me, d } = g;
  me.potCd -= dt;
  me.manaCd = (me.manaCd || 0) - dt;
  if (me.dead) return;
  tickPlayerStatus(g, dt);
  if (me.dead) return;
  const calm = g.t - (me.lastHit ?? -99) > 6 && !g.boss;
  const hp = d.regen + (g.buff.regen?.v || 0) + (calm ? d.maxHp * (g.safe ? 0.12 : 0.02) : 0) + (me.pot > 0 ? d.maxHp * 0.22 : 0);
  if (me.pot > 0) me.pot -= dt;
  me.hp = Math.min(d.maxHp, me.hp + hp * dt);
  me.mana = Math.min(d.maxMana, me.mana + (d.manaRegen * (calm ? 1.6 : 1) + (g.safe ? d.maxMana * 0.1 : 0)) * dt);
  for (const k in me.st) if (me.st[k].until <= g.t) delete me.st[k];
  updateSkills(g, dt);

  // Vuurkring van de Vuurheer
  if (d.powers.has('aura') && !g.safe) {
    g.auraT = (g.auraT || 0) + dt;
    if (Math.random() < 0.5) { const a = rand(0, 6.28); g.particles.burst(me.x + Math.cos(a) * 3, me.y + 0.1, me.z + Math.sin(a) * 3, { n: 1, color: ['#ff7a2e', '#ffcf5a'], speed: 0.4, up: 1.4, size: 0.11, life: 0.6, gravity: -0.8, glow: 2 }); }
    if (g.auraT > 0.6) { g.auraT = 0; for (const m of [...g.mobs]) if (!m.dead && dist(m, me) < 3.4 + m.r) { hurtMob(g, m, d.dmg * 0.22, { kind: 'dot', type: 'fire' }); afflict(g, m, 'burn', 1.2, d.dmg * 0.1); } }
  }
}
