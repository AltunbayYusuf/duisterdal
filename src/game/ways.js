// Een eindbaas versla je op drie manieren: met kracht, met een list of met genade. Hier staat wat een gelukte list doet,
// hoe een baas op zijn knieën gaat, en wat je krijgt als je voor het eerst op een manier wint.
import * as R from './rules.js';
import { KINDS, TRICKS_NEEDED, WAYS, WAY_IDS, stars } from '../data/ways.js';
import { angleTo } from '../core/util.js';
import { hurtMob, killMob } from './combat.js';
import { stopBoss } from './bosses.js';
import { turn } from './mobs.js';
import { clearShots } from './shots.js';
import { drop } from './loot.js';

const STUN = 3.2, HURT = 0.1; // zo lang ligt hij stil, en zoveel van zijn leven kost een list
const BEG = 0.08, PAUSE = 2.2, KNEEL = 10, UP = 0.14; // vanaf hoeveel leven hij smeekt, wanneer je weer kunt slaan, hoe lang hij wacht

/** De roepnaam van een baas: Grom, Arax, Slibora... */
export const shortName = (m) => m.name.split(' ').at(-1);

/** Een list is gelukt: de baas ligt even stil en verliest een flink stuk leven. */
export function trickHit(g, m) {
  if (m.dead || m.kneel || !m.awake) return false;
  m.tricks = (m.tricks || 0) + 1;
  stopBoss(m);
  m.atk = null;
  m.immune = 0;
  m.st.stun = { until: g.t + STUN, dps: 0, tick: 0 };
  g.shake(0.6);
  g.hitStop = 0.09;
  g.sound('streak');
  g.ui.banner(m.tricks < TRICKS_NEEDED ? `List gelukt! ${m.tricks} van ${TRICKS_NEEDED}` : m.tricks === TRICKS_NEEDED ? 'Driemaal is scheepsrecht!' : 'Alweer beet!', WAYS[m.kind].hit, '#ffe95a');
  hurtMob(g, m, m.maxHp * HURT, { kind: 'list' });
  return true;
}

/** Bijna verslagen in zijn laatste fase: hij gaat op zijn knieën en smeekt om genade. Eén keer per gevecht. */
export function begs(g, m) {
  if (m.giant || m.begged || m.phase < m.phases || !g.dungeon?.trick || m.hp > m.maxHp * BEG) return false;
  const D = g.dungeon, name = shortName(m);
  m.begged = true;
  m.hp = Math.max(m.hp, Math.round(m.maxHp * 0.03));
  stopBoss(m);
  m.atk = null;
  m.st = {};
  m.kneel = { from: g.t, until: g.t + KNEEL, spot: { kind: 'spaar', x: m.x, y: m.base, z: m.z, r: m.r + 3.4, label: `Spaar ${name}` } };
  D.interact.push(m.kneel.spot);
  clearShots(g);
  // Zijn wachters laten hun wapens vallen
  for (const n of [...g.mobs]) if (n.owner === m && !n.dead) { n.minion = true; n.hp = 0; n.dead = true; n.deadT = 0; }
  g.sound('moan', m);
  g.ui.banner(`${name} smeekt om genade`, `"${WAYS[m.kind].mercy}"`, '#8fe8ff');
  g.tip('genade', 'Je kunt een baas ook sparen. Loop naar hem toe en druk op E. Sla je nog een keer, dan maak je het af.');
  return true;
}
function stand(g, m) {
  const { interact } = g.dungeon || { interact: [] }, i = interact.indexOf(m.kneel?.spot);
  if (i >= 0) interact.splice(i, 1);
  m.kneel = null;
}
/** Een nieuw gevecht begint weer van voren af aan. */
export function forget(g, m) { if (m.kneel) stand(g, m); m.begged = false; m.tricks = 0; }

/** Zolang hij knielt. Wacht je te lang, dan staat hij weer op. */
export function kneeling(g, m, dt) {
  m.move = 0;
  turn(m, angleTo(m, g.hero), dt * 3);
  if (g.t < m.kneel.until) return;
  stand(g, m);
  m.hp = Math.max(m.hp, Math.round(m.maxHp * UP));
  m.immune = g.t + 1;
  m.cd.special = 1.4;
  g.sound('roar', m);
  g.shake(0.4);
  g.popup(`${shortName(m)} staat weer op!`, '#ff6a5a');
}
/** Een klap op een baas die knielt. Alleen als jij het zelf doet, maakt het hem af. */
export function finish(g, m, o) {
  if (g.t < m.kneel.from + PAUSE || !['melee', 'shot', 'skill'].includes(o.kind) || o.echo) return 0;
  stand(g, m);
  killMob(g, m);
  return 1;
}
export function spare(g) {
  const m = g.boss;
  if (!m?.kneel) return;
  stand(g, m);
  m.spared = true;
  killMob(g, m);
}

/** Op welke manier heb je gewonnen? */
export const wayOf = (m) => (m.spared ? 'genade' : (m.tricks || 0) >= TRICKS_NEEDED ? 'list' : 'kracht');
/** De baas van een kerker is verslagen. De eerste keer op elke manier krijg je iets extra's. */
export function won(g, m) {
  const { p, zone } = g, way = wayOf(m), got = (p.ways[zone] ||= {}), gift = WAYS[m.kind].gift;
  if (got[way]) return way;
  got[way] = 1;
  const n = stars(p, zone), put = (o) => drop(g, m.x, m.y + 0.6, m.z, o);
  let text = '';
  if (way === 'kracht') { const e = 10 + m.level * 2; put({ type: 'essence', n: e }); text = `Je krijgt ${e} essentie extra.`; }
  if (way === 'list') { put({ type: 'item', item: R.makeItem(R.lootLevel(p, m.level), 'episch', { cls: p.cls }) }); text = 'Je krijgt een episch stuk gear.'; }
  if (way === 'genade') text = `Voor altijd: ${gift.text}.`;
  if (n === WAY_IDS.length) { p.skillPoints++; p.bonusSkill++; text += ' En een vaardigheidspunt, want je kent nu alle drie de manieren.'; }
  g.after(4.2, () => { g.ui.banner(`${KINDS[way].name} gewonnen`, `${text}${n < WAY_IDS.length ? ` Manier ${n} van ${WAY_IDS.length}.` : ''}`, '#ffe95a'); g.sound('achievement'); });
  return way;
}
