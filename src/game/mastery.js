// De acht meesterkrachten. Ze werken net als de bijzondere krachten van gear, zie isles/fights.js.
import { afflict, hurtMob } from './combat.js';

export const POWERS = {
  m_hand: { deal(g, m) {
    if ((g.heavyN = (g.heavyN || 0) + 1) % 8) return 1;
    g.particles.burst(m.x, m.y + m.h * 0.6, m.z, { n: 12, color: ['#ffcf3e', '#ffffff'], speed: 4, up: 2, size: 0.12, life: 0.4, glow: 2 });
    return 2;
  } },
  m_oog: { hit(g, m, o, crit) {
    if (!crit || o.echo || g.eyeAt > g.t) return;
    g.eyeAt = g.t + 0.4;
    for (let i = 0; i < g.cds.length; i++) g.cds[i] = Math.max(0, g.cds[i] - 0.25);
  } },
  m_vlug: { dash: (g) => g.setBuff('haste', 3, Math.max(0.2, g.buff.haste?.v || 0), 'Vlugge voeten') },
  m_geest: { cast(g, i, mana) {
    if (Math.random() > 1 / 8) return;
    g.cds[i] = 0.3;
    g.mana(mana);
    g.popup('Heldere geest!', '#8fe8ff');
  } },
  m_hart: { tick(g) {
    const { me, d } = g;
    if (me.dead || me.hp >= d.maxHp * 0.35 || g.heartAt > g.t) return;
    g.heartAt = g.t + 40;
    me.pot = Math.max(me.pot || 0, 1.4); // geneest net zo snel als een levensdrank
    g.popup('Groot hart!', '#ff9aa8');
    g.fx.ring(me.x, me.y + 0.1, me.z, 1.8, { color: '#ff7a8a', time: 0.5, size: 0.2 });
    g.sound('shrine');
  } },
  m_huid: { hurt(g, o) {
    if (o.kind !== 'melee' || !o.from?.st || o.from.dead) return;
    afflict(g, o.from, 'slow', 2);
    hurtMob(g, o.from, g.d.dmg * 0.5, { kind: 'dot', type: 'phys' });
  } },
  m_jacht: { take: (g, from) => (from?.boss || from?.elite ? 0.92 : 1) },
  m_neus: {}, // kisten kijken er zelf naar, zie chestLoot in loot.js
};
