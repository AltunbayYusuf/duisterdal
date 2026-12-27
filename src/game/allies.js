// Je wolf en je huisdier: ze lopen mee, bijten en rapen goud op.
import { PETS } from '../data/quests.js';
import { makeModel } from '../gfx/models.js';
import { dispose } from '../gfx/build.js';
import { angleDiff, angleTo, clamp, dist } from '../core/util.js';
import { hurtMob, afflict } from './combat.js';
import { removeDrop } from './loot.js';
import { toward } from './steps.js';

export function addAlly(g, model, o) {
  const rig = makeModel(model), { me } = g, a = { rig, x: me.x + 1, z: me.z + 1, y: me.y, r: 0.3, h: 1, yaw: 0, walk: 0, move: 0, cd: 1, t: 0, ...o };
  rig.group.position.set(a.x, a.y, a.z);
  g.stage.scene.add(rig.group);
  g.allies.push(a);
  return a;
}
export function removeAlly(g, a) {
  const i = g.allies.indexOf(a);
  if (i >= 0) g.allies.splice(i, 1);
  g.stage.scene.remove(a.rig.group);
  dispose(a.rig.group);
}

const petPower = (g) => 1 + g.d.pet / 100;
const clearSummons = (g) => { for (const a of g.allies.filter((x) => x.summon)) removeAlly(g, a); };
const appear = (g, a, colors) => g.particles.burst(a.x, a.y + 0.6, a.z, { n: 24, color: colors, speed: 3, up: 2, size: 0.13, life: 0.8, glow: 2 });

/** Een of meer wolven die een tijdje meevechten. */
export function summonWolf(g, dmg, time, n = 1) {
  clearSummons(g);
  for (let i = 0; i < n; i++) {
    const a = addAlly(g, { kind: 'beast', look: 'wolf', skin: i ? '#aeb8c6' : '#d8e0ea', cloth: '#7f8fa8', eyes: '#7affd8', scale: n > 1 ? 1 : 1.15 }, { summon: true, dmg: dmg * petPower(g), reach: 14, every: 0.9, until: g.t + time, speed: 9 });
    a.x += Math.cos(i * 2.1) * 1.4; a.z += Math.sin(i * 2.1) * 1.4;
    appear(g, a, ['#7affd8', '#ffffff']);
  }
  g.sound('growl');
}
/** Een geestenbeer: trager, maar elke klap verdooft. */
export function summonBear(g, dmg, time) {
  clearSummons(g);
  const a = addAlly(g, { kind: 'beast', look: 'bear', skin: '#cfe6ee', cloth: '#8fb4c4', eyes: '#7affd8', scale: 1.5 }, { summon: true, dmg: dmg * petPower(g), reach: 13, every: 1.9, until: g.t + time, speed: 6.8, knock: 5, onHit: (m) => afflict(g, m, 'stun', 0.9) });
  appear(g, a, ['#7affd8', '#ffffff']);
  g.sound('roar');
}
/** Drie schaduwen van de schurk zelf. */
export function summonShadows(g, dmg, time) {
  clearSummons(g);
  for (let i = 0; i < 3; i++) {
    const a = addAlly(g, { kind: 'humanoid', skin: '#2a1f3d', cloth: '#1c1430', legs: '#1c1430', boots: '#120c20', mask: '#1c1430', eyes: '#e08aff', weapon: 'dolk', weaponColor: '#c56bff', scale: 0.96 }, { summon: true, dmg, reach: 14, every: 0.55, until: g.t + time, speed: 10, onHit: (m) => { if (Math.random() < 0.3) afflict(g, m, 'poison', 3, dmg * 0.3); } });
    a.x += Math.cos(i * 2.1) * 1.5; a.z += Math.sin(i * 2.1) * 1.5;
    appear(g, a, ['#5a3a8a', '#c56bff']);
  }
  g.sound('blink');
}

/** De schim uit de mantel van Morvath: even een helper erbij. */
export function summonWraith(g) {
  const a = addAlly(g, { kind: 'humanoid', skin: '#2a1f3d', cloth: '#241a3a', legs: '#1c1430', boots: '#120c20', hood: true, eyes: '#c56bff', weapon: 'zwaard', weaponColor: '#a06aff', scale: 1.05 }, { summon: true, dmg: g.d.dmg * 0.55, reach: 13, every: 0.8, until: g.t + 6, speed: 10 });
  appear(g, a, ['#5a3a8a', '#c56bff']);
}

/** Zet het gekozen huisdier naast de speler. */
export function setPet(g) {
  for (const a of g.allies.filter((x) => x.pet)) removeAlly(g, a);
  if (g.p.pet) addAlly(g, PETS[g.p.pet].model, { pet: g.p.pet, speed: 8 });
}

export function updateAllies(g, dt) {
  const { me } = g;
  for (const a of [...g.allies]) {
    if (a.until && a.until < g.t) { g.particles.burst(a.x, a.y + 0.6, a.z, { n: 16, color: ['#7affd8', '#ffffff'], speed: 2, up: 2, size: 0.12, life: 0.8, glow: 2, gravity: -1 }); removeAlly(g, a); continue; }
    a.t += dt;
    a.cd -= dt;
    a.atk = Math.max(0, (a.atk || 0) - dt / 0.5);
    const power = a.dmg ?? g.d.dmg * 0.22 * petPower(g), reach = a.reach || 8;
    let goal = null, want = 1.7;
    if (!me.dead && !g.safe) {
      const m = g.mobs.filter((e) => !e.dead && !e.buried && e.awake && e.hov < 1.8 && dist(e, me) < reach && dist(e, a) < 16).sort((x, y) => dist(x, a) - dist(y, a))[0];
      if (m) { goal = m; want = m.r + 0.8; if (dist(a, m) < want + 0.4 && a.cd <= 0) { a.cd = a.every || 1.5; a.atk = 1; hurtMob(g, m, power, { kind: 'ally', knock: a.knock ?? 1, from: a }); a.onHit?.(m); } }
    }
    if (!goal && a.pet) { const c = g.drops.find((e) => e.type !== 'item' && e.t > 0.8 && dist(e, a) < 9); if (c) { goal = c; want = 0.3; if (dist(a, c) < 0.6 && g.pickup(c) !== false) { removeDrop(g, c); goal = null; } } }
    const back = dist(a, me) > (goal ? 18 : 3.2);
    if (back || !goal) { goal = me; want = a.summon ? 2.4 : 1.9; }
    if (dist(a, me) > 26 || Math.abs(a.y - me.y) > 9) { a.x = me.x - 1; a.z = me.z - 1; a.y = me.y; }
    for (const b of g.allies) if (b !== a) { const q = dist(a, b); if (q < 0.9) { const w = q > 0.02 ? angleTo(b, a) : a.t * 9; g.area.space.move(a, Math.sin(w) * dt * 2.4, Math.cos(w) * dt * 2.4, 1); } }
    const D = dist(a, goal), ang = toward(g, a, goal, 0.3);
    if (D > want) {
      const s = Math.min(a.speed * (me.horse ? 1.7 : 1), 2 + D * 2.2) * dt, x = a.x, z = a.z;
      g.area.space.move(a, Math.sin(ang) * s, Math.cos(ang) * s, 1.6);
      const w = Math.hypot(a.x - x, a.z - z);
      a.walk += w / Math.max(0.5, a.rig.scale);
      a.move = Math.min(1.3, w / dt / 5);
    } else a.move *= 0.8;
    a.yaw += clamp(angleDiff(ang, a.yaw), -dt * 9, dt * 9);
    const f = g.area.floor(a.x, a.z, a.y + 1.6);
    a.y += clamp(f - a.y, -12 * dt, 10 * dt);
    a.rig.group.position.set(a.x, a.y, a.z);
    a.rig.group.rotation.y = a.yaw;
    a.rig.animate({ t: a.t, walk: a.walk, move: a.move, atk: a.atk > 0 ? 1 - a.atk : 0, hover: 0, happy: true, hop: a.rig.model.kind === 'slime' && a.move > 0.2 ? (a.t * 1.8) % 1 : 0 });
  }
}
