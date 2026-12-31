// Schade in beide richtingen, effecten zoals vuur en gif, en alles wat er gebeurt als iets sterft.
import * as R from './rules.js';
import { angleDiff, angleTo, clamp, dist, rand, short } from '../core/util.js';
import { dropLoot } from './loot.js';
import { makeMob, wake } from './mobs.js';
import { stopBoss } from './bosses.js';
import { danger, pool, fallingRock } from './shots.js';
import { onKill } from './quests.js';
import { updateDoom } from './forms.js';
import { hurtMerc, mercKill } from './merc.js';
import { begs, finish } from './ways.js';
import { pop, vanish } from './quirks.js';
import { died, factor, powers, ward } from '../isles/fights.js';

export const ELEMENT = { fire: '#ff8a2e', ice: '#8fdcff', poison: '#9be05a', shock: '#ffe95a', magic: '#c9a0ff', holy: '#ffe9a0', phys: '#ffffff' };

/** Effect op een vijand: burn en poison doen schade per tel, slow, freeze, stun en curse duren alleen. */
export function afflict(g, m, kind, time, dps = 0, spread = false) {
  if (m.dead) return;
  const s = m.st, tough = m.boss ? 0.4 : m.elite ? 0.75 : 1;
  if (kind === 'freeze' && m.boss) { kind = 'slow'; time *= 1.5; }
  if (kind === 'stun' && m.boss) time *= 0.35;
  if (kind === 'slow' || kind === 'freeze') time *= 1 + g.d.chill / 100;
  if (kind === 'burn' && !spread) dps *= (1 + g.d.burn / 100) * (g.d.powers.has('pyro') ? 2 : 1);
  if (kind === 'poison' && !spread) dps *= 1 + g.d.venom / 100;
  if (kind === 'freeze' || kind === 'stun') { time *= tough; if (kind === 'stun' && s.stunBlock > g.t) return; if (kind === 'stun') s.stunBlock = g.t + time + 2.5; m.atk = null; }
  const e = s[kind];
  if (!e || e.until < g.t) s[kind] = { until: g.t + time, dps, tick: 0 };
  else { e.until = Math.max(e.until, g.t + time); e.dps = Math.max(e.dps, dps); }
}
export const has = (g, m, kind) => m.st[kind]?.until > g.t;

/**
 * Schade aan een vijand. o: { crit (true/false/undefined = kans), type, kind: melee|shot|skill|dot|ally|list, knock, head, from }
 * Een list doet vaste schade: daar tellen je kracht en je level niet mee.
 */
export function hurtMob(g, m, amount, o = {}) {
  if (m.dead || m.buried || m.gone) return 0;
  if (m.fake) { vanish(g, m); return 0; }
  if (m.bubble && o.kind !== 'dot') { pop(g, m); if (!m.awake) wake(g, m); return 0; } // een glazen bel vangt één klap op
  if (!m.awake) {
    if (m.boss && g.dungeon) { if (!(m.waitMsg > g.t)) { m.waitMsg = g.t + 1.5; g.popup('Kom binnen om te vechten!', '#ffcf3e'); } return 0; }
    if (m.boss) g.bossWakes(m); else wake(g, m);
  }
  if (m.kneel) return finish(g, m, o);
  const { d, p, me } = g, list = o.kind === 'list', dot = o.kind === 'dot', type = o.type || 'phys';
  let crit = false, txt = '';
  if (!list) amount *= R.damageDealtFactor(m.level, p.level);
  if (!dot && !list) {
    if (o.kind !== 'ally') {
      const back = Math.abs(angleDiff(angleTo(m, me), m.yaw)) > 1.9 && !o.area;
      crit = o.crit ?? (Math.random() < d.crit || o.head || g.nextCrit);
      if (g.nextCrit && o.kind !== 'skill') g.nextCrit = false;
      if (crit) amount *= d.critMult;
      if (back && o.kind === 'melee') { amount *= d.backMult; txt = d.backMult > 1.3 ? 'In de rug!' : ''; }
      if (m.elite || m.boss) amount *= 1 + d.elite / 100;
      if (d.powers.has('execute') && m.hp < m.maxHp * 0.35) amount *= 1.7;
      if (d.powers.has('dragon') && has(g, m, 'burn')) amount *= 1.3;
      if (g.embers) amount *= 1 + 0.08 * g.embers;
      if (d.powers.has('midnight') && (g.dungeon || g.night > 0.5)) amount *= 1.15;
      if (g.buff.power) amount *= 1 + g.buff.power.v;
      amount *= factor(g, 'deal', m);
      if (g.nextDouble) { amount *= g.nextDouble; g.nextDouble = 0; }
    }
    if (has(g, m, 'curse')) amount *= 1.15;
    if (has(g, m, 'freeze')) amount *= 1.25;
    if (m.slack > g.t) amount *= 1.5; // zijn veer is afgelopen
    // Een schild vangt klappen van voren op, behalve als de drager zelf uithaalt.
    if (m.def.ai?.shield && !m.cracked && !m.atk && !has(g, m, 'stun') && !has(g, m, 'freeze') && !o.area && Math.abs(angleDiff(angleTo(m, o.kind === 'ally' && o.from ? o.from : me), m.yaw)) < 1.1) {
      if (o.heavy) { afflict(g, m, 'stun', 1.2); txt = 'Schild gebroken!'; } else { amount *= 0.3; m.blockT = g.t + 0.4; txt = 'Geblokt'; g.sound('block', m); }
    }
  }
  amount *= dot || list ? 1 : rand(0.92, 1.08);
  amount = Math.max(1, Math.round(amount));
  if (m.immune > g.t) { g.float(m, 'Onkwetsbaar', '#bbbbbb'); return 0; }
  m.hp -= amount;
  m.hitT = g.t;
  if (m.doom) m.doom.sum += amount;
  g.float(m, short(amount), dot ? ELEMENT[type] : crit ? '#ffd23e' : ELEMENT[type], crit ? 1.55 : dot ? 0.75 : 1, txt);
  if (!dot) {
    m.flash = 0.09;
    m.struck = g.t;
    const y = m.y + m.h * 0.6;
    g.particles.burst(m.x, y, m.z, { n: crit ? 14 : 7, color: type === 'phys' ? m.blood : [ELEMENT[type], '#ffffff'], speed: crit ? 4.5 : 3, up: 1.6, size: 0.1, life: 0.5, glow: type === 'phys' ? 1 : 2, floor: m.y });
    g.sound(crit ? 'crit' : 'hit', m);
    if (o.kind === 'melee' && crit) g.shake(0.12);
    if (o.knock && !m.boss) { const a = o.from ? angleTo(o.from, m) : angleTo(me, m), k = o.knock / (m.elite ? 1.6 : 1) / Math.max(0.8, m.r * 1.6); m.kx = Math.sin(a) * k; m.kz = Math.cos(a) * k; }
    if (o.kind !== 'ally' && !list) onHitEffects(g, m, amount, o, crit);
  }
  if (!dot && o.kind !== 'ally') g.hitMark = { t: g.t, crit, kill: m.hp <= 0 };
  if (m.def.ai?.flee && !dot) { g.gold(m.x, m.y + 1, m.z, Math.round(m.gold * 0.12) + 1); }
  if (m.boss) { nextPhase(g, m); if (begs(g, m)) return amount; }
  if (m.hp <= 0) killMob(g, m);
  return amount;
}

/** Een eindbaas heeft drie fases, een reus in het wild twee, en De Punt vijf. Ook de hardste klap slaat geen fase over. */
function nextPhase(g, m) {
  const stop = 1 - m.phase / m.phases;
  if (m.phase >= m.phases || m.hp > m.maxHp * stop) return;
  if (!m.giant) m.hp = Math.max(m.hp, Math.round(m.maxHp * (stop - 0.05)));
  m.phase++;
  m.phase2 = true;
  g.bossPhase(m);
}

/** Levensdiefstal, elementen en bijzondere krachten van je wapen. */
function onHitEffects(g, m, amount, o, crit) {
  const { d, me } = g, proc = o.proc ?? 1;
  let leech = d.leech / 100 + (g.buff.leech?.v || 0);
  if (d.powers.has('blood') && me.hp < d.maxHp / 2) leech *= 2;
  if (leech) g.heal(amount * leech * (o.area ? 0.5 : 1), true);
  if (o.kind === 'skill') { if (d.powers.has('curse')) afflict(g, m, 'curse', 5); }
  else if (!o.echo) {
    if (d.fire) { extra(g, m, d.fire, 'fire'); afflict(g, m, 'burn', 3, d.fire * 0.5); }
    if (d.ice) { extra(g, m, d.ice, 'ice'); afflict(g, m, 'slow', 1.6); }
    if (d.poison) afflict(g, m, 'poison', 4, d.poison * 0.55);
    if (d.shock) { extra(g, m, d.shock, 'shock'); if (Math.random() < 0.14 * proc) chain(g, m, d.shock * 2.2, 3); }
    if (d.powers.has('venom')) afflict(g, m, 'poison', 4, d.dmg * 0.13);
    if (d.powers.has('frost') && crit) afflict(g, m, 'freeze', 1.4);
    if (d.powers.has('thunder') && Math.random() < 0.35 * proc) chain(g, m, d.dmg * 0.7, 4);
    if (d.powers.has('sun') && (g.sunHits = (g.sunHits || 0) + proc) >= 4) { g.sunHits = 0; blast(g, m.x, m.y + 0.8, m.z, 3.2, d.dmg * 1.3, 'fire'); }
    if (d.powers.has('doom') && !(g.doomAt > g.t)) { g.doomAt = g.t + 4; meteor(g, m.x, m.z, 3.4, d.dmg * 2.6, 0.55); }
  }
  powers(g, 'hit', m, o, crit);
  if (o.head) g.tally('headshots');
}
function extra(g, m, v, type) { if (!m.dead) { m.hp -= Math.round(v * R.damageDealtFactor(m.level, g.p.level)); if (Math.random() < 0.35) g.float(m, `+${Math.round(v)}`, ELEMENT[type], 0.75); } }

/** Bliksem die van vijand naar vijand springt. */
export function chain(g, from, dmg, jumps, o = {}) {
  let cur = from, a = o.start || { x: from.x, y: from.y + from.h * 0.7, z: from.z };
  const hit = new Set(o.start ? [] : [from]);
  if (o.start) { g.fx.bolt(a, { x: cur.x, y: cur.y + cur.h * 0.6, z: cur.z }, '#a8d8ff', 0.22, 0.09); hit.add(cur); hurtMob(g, cur, dmg, { type: 'shock', kind: o.kind || 'skill', echo: true, area: true }); a = { x: cur.x, y: cur.y + cur.h * 0.6, z: cur.z }; }
  for (let i = 0; i < jumps; i++) {
    const n = g.mobs.filter((m) => !m.dead && !m.buried && !hit.has(m) && dist(m, cur) < 8).sort((x, y) => dist(x, cur) - dist(y, cur))[0];
    if (!n) break;
    const b = { x: n.x, y: n.y + n.h * 0.6, z: n.z };
    g.fx.bolt(a, b, '#a8d8ff', 0.2);
    hit.add(n);
    hurtMob(g, n, dmg * 0.88 ** (i + 1), { type: 'shock', kind: o.kind || 'skill', echo: true, area: true });
    a = b; cur = n;
  }
  g.sound('zap', from);
}

/** Ontploffing van de speler: raakt alle vijanden binnen r. */
export function blast(g, x, y, z, r, dmg, type = 'fire', o = {}) {
  g.fx.boom(x, y - 0.4, z, r, ELEMENT[type], o.fx);
  g.sound('boom', { x, y, z });
  for (const m of [...g.mobs]) {
    if (Math.hypot(m.x - x, m.z - z) > r + m.r || Math.abs(m.y + m.h / 2 - y) > r + m.h) continue;
    hurtMob(g, m, dmg, { type, kind: o.kind || 'skill', echo: true, area: true, knock: o.knock ?? 5, from: { x, z }, crit: o.crit });
    if (type === 'fire') afflict(g, m, 'burn', 3, dmg * 0.14);
    if (o.each) o.each(m);
  }
  g.breakAround(x, z, r);
}

export function meteor(g, x, z, r, dmg, delay = 0.8, o = {}) {
  const y = g.area.floor(x, z, g.me.y + 3);
  g.fx.mark((a, b) => g.area.floor(a, b, y + 1.4), { shape: 'circle', x, y, z, r, time: delay, color: '#ff8a2e' });
  fallingRock(g, x, y, z, delay, r);
  g.after(delay, () => { blast(g, x, y + 0.6, z, r, dmg, 'fire', o); g.shake(0.5); if (o.burn) pool(g, { x, y, z, r: r * 0.8, time: o.burn, kind: 'vuur', mine: true, dps: dmg * 0.16 }); });
}

/** Schade over tijd op een vijand. */
export function tickStatus(g, m, dt) {
  const s = m.st;
  for (const k of ['burn', 'poison']) {
    const e = s[k];
    if (!e || e.until < g.t) continue;
    e.tick += dt;
    if (e.tick >= 0.5) { e.tick -= 0.5; hurtMob(g, m, e.dps * 0.5, { kind: 'dot', type: k === 'burn' ? 'fire' : 'poison' }); if (m.dead) return; if (k === 'burn' && Math.random() < 0.6) g.particles.burst(m.x, m.y + m.h * 0.5, m.z, { n: 2, color: ['#ff9a2e', '#ffd25a'], speed: 0.8, up: 1.6, size: 0.1, life: 0.5, gravity: -1, glow: 2.2, spread: m.r }); }
  }
}

export function killMob(g, m) {
  if (m.dead) return;
  const { p, d } = g;
  m.dead = true;
  m.deadT = 0;
  m.hp = 0;
  if (m.spared) g.sound('heal', m);
  else { g.particles.burst(m.x, m.y + m.h * 0.5, m.z, { n: m.boss ? 70 : 20, color: m.blood, speed: m.boss ? 7 : 4, up: 3, size: m.boss ? 0.24 : 0.14, life: 1, spread: m.r, floor: m.y }); g.sound(m.def.sleeps ? 'miauw' : m.boss ? 'bossdie' : 'die', m); }
  if (m.boss) stopBoss(m);
  if (m.doom) g.after(0.05, () => updateDoom(g, m));
  const a = m.def.ai || {};
  if (a.split) for (const k of [-1, 1]) { const c = makeMob(g, a.split, m.x + k * 0.7, m.z, { level: m.level, room: m.room, camp: m.camp }); c.awake = true; }
  if (m.elite?.some((e) => e.bomb) || (g.mods.has('bom') && !m.boss && !m.minion)) danger(g, { shape: 'circle', x: m.x, y: m.y, z: m.z, r: 3, time: 0.9, color: '#ffcf3e', dmg: m.dmg * 1.4, level: m.level, boom: true, from: m });
  if (m.minion) { g.gone(m); return; }

  // Reeks: snel achter elkaar doden geeft meer xp.
  g.streak = g.t - g.streakT < 5.5 ? g.streak + 1 : 1;
  g.streakT = g.t;
  if (g.streak > (p.tally.bestStreak || 0)) p.tally.bestStreak = g.streak;
  if ([3, 5, 8, 12, 16, 20, 30].includes(g.streak)) { g.ui.streak(g.streak); g.sound('streak'); }

  const bonus = 1 + Math.min(0.5, (g.streak - 1) * 0.05) + d.xp / 100 + (g.buff.xp?.v || 0);
  const xp = Math.max(1, Math.round(m.xp * R.xpFactor(m.level, p.level) * bonus));
  g.gainXp(xp);
  g.float(m, `+${xp} xp`, '#8fd0ff', 0.8);
  const gold = Math.round(m.gold * rand(0.8, 1.25) * (1 + d.gold / 100));
  for (let i = 0, n = m.boss ? 12 : Math.min(5, 1 + Math.floor(gold / 12)); i < n; i++) g.gold(m.x, m.y + 0.6, m.z, Math.max(1, Math.round(gold / n)));
  dropLoot(g, m);
  mercKill(g, m);

  p.kills[m.kind] = (p.kills[m.kind] || 0) + 1;
  g.tally('kills');
  if (m.elite) g.tally('elites');
  if (m.kind === 'schatgoblin') g.tally('thieves');
  if (d.powers.has('souls')) { g.heal(d.maxHp * 0.08); g.mana(d.maxMana * 0.08); }
  if (d.powers.has('frenzy')) g.setBuff('haste', 5, 0.25);
  powers(g, 'kill', m);
  died(g, m);
  if (d.powers.has('pyro') && has(g, m, 'burn')) for (const n of g.mobs) if (!n.dead && dist(n, m) < 4.5) afflict(g, n, 'burn', 3, m.st.burn.dps, true);
  if (d.powers.has('spread') && has(g, m, 'poison')) { g.fx.ring(m.x, m.y + 0.4, m.z, 5, { color: '#9be05a', time: 0.4, size: 0.2 }); for (const n of g.mobs) if (!n.dead && !n.buried && dist(n, m) < 5) { if (!n.awake) wake(g, n); afflict(g, n, 'poison', 5, m.st.poison.dps, true); } }
  if (d.powers.has('shatter') && has(g, m, 'freeze')) g.after(0.04, () => blast(g, m.x, m.y + 0.7, m.z, 3.4, d.dmg * 1.1, 'ice', { each: (n) => afflict(g, n, 'freeze', 1.3) }));
  if (d.powers.has('trophy') && (m.elite || m.boss)) g.setBuff('power', 20, Math.max(0.25, g.buff.power?.v || 0), 'Krijgstrofee');
  onKill(g, m);
  if (m.key) g.gainKey(m);
  if (m.camp && !g.mobs.some((n) => !n.dead && n.camp === m.camp)) g.campCleared(m.camp);
  if (m.giant) g.giantDown(m);
  if (m.boss && !m.giant) g.bossDown(m);
}

/**
 * Schade aan de speler. o: { from, kind: melee|shot|area|dot|fall, hit: poison|slow|burn, color, shot }
 */
export function hurtPlayer(g, raw, level, o = {}) {
  const { me, d, p } = g;
  if (me.merc) return hurtMerc(g, raw, level, o);
  if (me.dead || g.safe || o.from?.fake) return 'niets';
  const dot = o.kind === 'dot';
  if (g.mods.has('razend') && o.from?.maxHp && o.from.hp < o.from.maxHp * 0.35) raw *= 1.4;
  if (!dot && o.kind !== 'fall') {
    if (me.inv > g.t) { if (o.kind !== 'area' || me.dashT > 0) g.popup('Ontweken', '#bff0ff'); return 'ontweken'; }
    if (me.hidden > g.t && o.kind !== 'area') return 'ontweken';
    if (Math.random() < d.dodgeChance) { g.popup('Ontweken', '#bff0ff'); return 'ontweken'; }
    if (o.from && ward(g, o)) return 'ontweken';
    if (me.block && !me.guardBroken && o.from && Math.abs(angleDiff(angleTo(me, o.from), me.yaw + Math.PI)) < 1.35) {
      const perfect = g.t - me.blockAt < 0.24;
      if (perfect) {
        g.popup('Perfect geblokt!', '#ffe95a');
        g.sound('parry');
        g.tally('parries');
        g.mana(d.maxMana * 0.12);
        g.shake(0.15);
        if (o.from.st && o.kind === 'melee') { afflict(g, o.from, 'stun', 1.6); hurtMob(g, o.from, d.dmg * 0.9, { kind: 'melee', echo: true, knock: 6 }); }
        return 'parry';
      }
      raw *= 1 - d.block;
      me.guard -= 0.24 + 0.2 * (1 - d.block);
      g.sound('block');
      g.particles.burst(me.x - Math.sin(me.yaw) * 0.6, me.y + 1.2, me.z - Math.cos(me.yaw) * 0.6, { n: 6, color: ['#ffe9a0', '#ffffff'], speed: 3, size: 0.06, life: 0.3, glow: 2 });
      if (me.guard <= 0) { me.guard = 0; me.guardBroken = true; g.popup('Je schild is weggeslagen!', '#ff8a5a'); }
      if (o.shot && d.powers.has('mirror')) return 'kaats';
      o = { ...o, hit: null, soft: true };
    }
  }
  let dmg = o.kind === 'fall' ? Math.round(raw) : dot ? R.dotDamage(raw, level, p, d) : R.incomingDamage(raw * rand(0.9, 1.1), level, p, d);
  if (g.buff.guard) dmg = Math.round(dmg * (1 - g.buff.guard.v));
  dmg *= factor(g, 'take', o.from);
  if (d.manashield && me.mana > 5) { const part = Math.min(dmg * (d.manashield / 100), me.mana * 1.5); dmg -= Math.round(part); me.mana -= part / 1.5; }
  dmg = Math.max(1, Math.round(dmg));
  me.hp -= dmg;
  me.lastHit = g.t;
  g.wasHit = true;
  if (!dot) {
    g.hurtFlash(dmg / d.maxHp, o.from);
    g.sound('hurt');
    g.shake(clamp((dmg / d.maxHp) * 2.4, 0.12, 0.7));
    if (o.hit) afflictPlayer(g, o.hit, raw, level);
    if (o.from?.st && o.kind === 'melee') {
      if (d.thorns) hurtMob(g, o.from, d.thorns, { kind: 'dot', type: 'phys' });
      if (d.powers.has('web')) afflict(g, o.from, 'slow', 3);
      if (me.frost?.until > g.t) { afflict(g, o.from, 'freeze', 1.5); hurtMob(g, o.from, me.frost.dmg, { kind: 'skill', type: 'ice', area: true, knock: 0 }); }
      if (d.powers.has('ember')) afflict(g, o.from, 'burn', 3, d.dmg * 0.4);
      powers(g, 'hurt', o);
      if (o.from.def?.ai?.leech || o.from.elite?.some((e) => e.leech) || g.mods.has('bloed')) { const m = o.from; m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.06); g.particles.burst(m.x, m.y + m.h * 0.6, m.z, { n: 6, color: '#ff3a4a', speed: 1.4, up: 1.6, size: 0.09, glow: 1.6 }); }
    }
    if (d.powers.has('nova') && !(g.novaAt > g.t)) { g.novaAt = g.t + 12; freezeAround(g, 6, 1.6); }
    if (me.horse) g.dismount();
  }
  if (d.powers.has('iceheart') && me.hp < d.maxHp * 0.35 && me.hp > 0 && !(g.iceAt > g.t)) { g.iceAt = g.t + 40; freezeAround(g, 7, 2.4); }
  if (me.hp <= 0) {
    if (d.powers.has('phoenix') && !(g.phoenixAt > g.t)) {
      g.phoenixAt = g.t + 180;
      me.hp = d.maxHp * 0.5;
      me.inv = g.t + 2;
      g.popup('De feniks brengt je terug!', '#ff9a2e');
      blast(g, me.x, me.y + 0.6, me.z, 6, d.dmg * 2, 'fire');
    } else g.die(o.from);
  }
  return 'geraakt';
}

export function freezeAround(g, r, time) {
  g.fx.ring(g.me.x, g.me.y + 0.1, g.me.z, r, { color: '#8fdcff', time: 0.5, size: 0.34 });
  g.sound('ice');
  for (const m of g.mobs) if (!m.dead && dist(m, g.me) < r + m.r) afflict(g, m, 'freeze', time);
}

/** Gif, vuur of traagheid op de speler. */
export function afflictPlayer(g, kind, raw, level) {
  const s = g.me.st;
  if (kind === 'poison') { if (g.d.powers.has('swamp')) return; s.poison = { until: g.t + 4, dps: raw * 0.11, level, tick: 0 }; }
  if (kind === 'burn') s.burn = { until: g.t + 3, dps: raw * 0.15, level, tick: 0 };
  if (kind === 'slow') s.slow = { until: g.t + 2.2 };
  if (kind === 'root') s.root = { until: g.t + 1.1 };
  if (kind === 'slaap') { s.root = { until: g.t + 1.5 }; g.popup('Zzz...', '#c8b8ff'); }
  if (kind === 'sst') { for (let i = 0; i < 4; i++) g.cds[i] = Math.max(g.cds[i], 2.2); g.popup('Sst! Stil zijn!', '#ffd0d8'); g.tip('sst', 'Een kindermeisje! Zegt ze "Sst!" terwijl jij in haar kring staat, dan kun je twee tellen lang geen vaardigheden gebruiken. Stap eruit.'); }
  if (kind === 'tijd') { for (let i = 0; i < g.cds.length; i++) if (g.cds[i] > 0) g.cds[i] += 1; g.popup('Je tijd is gestolen!', '#ffd88a'); g.tip('tijd', 'Een tijddief! Elke klap laat je een tel langer wachten op je vaardigheden. Dood hem en je krijgt je tijd terug.'); }
}
export function tickPlayerStatus(g, dt) {
  for (const k of ['poison', 'burn']) {
    const e = g.me.st[k];
    if (!e || e.until < g.t) continue;
    e.tick += dt;
    if (e.tick >= 0.5) { e.tick -= 0.5; hurtPlayer(g, e.dps, e.level, { kind: 'dot', from: { name: k === 'burn' ? 'het vuur' : 'gif' } }); }
  }
}
