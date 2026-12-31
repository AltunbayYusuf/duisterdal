// Vissen: uitgooien, wachten op beet, en dan inhalen zonder dat de lijn breekt.
import * as R from './rules.js';
import { FISH, RARE, RODS } from '../data/fish.js';
import { clamp, dist, pick, rand, weighted } from '../core/util.js';
import { WATER } from '../world/terrain.js';
import { fishParts, FLOAT } from '../gfx/fishes.js';
import { mesh } from '../gfx/build.js';
import { drop } from './loot.js';
import { checkReady, onEvent } from './quests.js';

/** Welk water is dit? Een gebied, de zee of lava. Rond een eiland over zee is alles zee, boven de wolken alles wolk, boven het Verdronken Rijk is het heel diep, en rond Het Einde is alles inkt. */
export const waterKind = (world, x, z) => (world.hot(x, z, world.terrain.height(x, z)) ? 'lava' : world.land.float ? 'wolken' : world.land.deep ? 'diepzee' : world.land.liquid === 4 ? 'inkt' : !world.main || Math.hypot(x, z) > world.land.shore - 20 ? 'zee' : world.zoneAt(x, z));

/** Plek in het water recht voor je waar de dobber terechtkomt, of null. */
export function castSpot(g) {
  const { me, world } = g, fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), want = clamp(7 + me.pitch * 14, 3.5, 11);
  let best = null;
  for (let d = 2.4; d <= 12; d += 0.6) {
    const x = me.x + fx * d, z = me.z + fz * d, h = world.terrain.height(x, z), lava = world.hot(x, z, h), deep = world.land.deep && h < WATER - 1;
    if (world.floor(x, z, me.y + 2.5) > me.y + 1.6) break; // een muur of een helling
    if (!(lava || deep || world.water(x, z) > 0.5) || world.floor(x, z, me.y + 1) > (lava ? h : WATER) + 0.1) continue;
    if (!best || Math.abs(d - want) < Math.abs(best.d - want)) best = { x, z, y: lava ? h + 0.08 : WATER, d, zone: waterKind(world, x, z) };
  }
  return best;
}
export function canFish(g) {
  const { me, p } = g;
  return p.rod && !g.fish && !g.dungeon && !g.route && !g.boss && !me.dead && !me.horse && !me.swim && !me.wet && !me.glide && me.grounded && !g.casting && !g.mobs.some((m) => m.awake && !m.dead && dist(m, me) < 12) ? castSpot(g) : null;
}

/** Welke vis bijt: past bij het water, de hengel en het uur. */
export function pickFish(p, kind, night, rng = Math.random) {
  const pool = {}, luck = (p.house?.items?.aquarium ? 1.35 : 1) * (1 + 0.25 * ((p.rod || 1) - 1)) * (1 + (p.food?.bonus?.magic || 0) / 200);
  for (const [id, f] of Object.entries(FISH)) if (f.in.includes(kind) && (!f.night || night)) pool[id] = f.w * (f.rare ? luck : 1);
  return Object.keys(pool).length ? weighted(pool, rng) : null;
}

export function startFish(g) {
  const at = canFish(g), { me, p } = g;
  if (!at) return;
  if (at.zone === 'lava' && p.rod < 3) { g.sound('nope'); return g.ui.msg('Je lijn zou meteen verbranden. Voor lava heb je een Magmahengel nodig.', '#ff9a5a'); }
  const float = mesh(FLOAT, false);
  g.stage.scene.add(float);
  g.fish = { ...at, phase: 'worp', t: 0, float, from: { x: me.x, y: me.camY + 1.5, z: me.z }, rod: RODS[p.rod], tension: 0, line: 0.3, held: true };
  me.atk = null;
  g.sound('throw');
}
export function stopFish(g, text, color = '#c9c9c9') {
  const f = g.fish;
  if (!f) return;
  g.stage.scene.remove(f.float);
  f.float.geometry.dispose();
  g.fish = null;
  g.release = true; // de knop die je nog vasthoudt, is geen klap met je wapen
  if (text) g.ui.msg(text, color);
}

/** E tijdens het vissen: toeslaan als er beet is, en anders inhalen. */
export function useRod(g) {
  const f = g.fish;
  if (f.phase === 'beet') hook(g, f); else if (f.phase === 'wacht') stopFish(g);
}

const splash = (g, f, n = 10) => g.particles.burst(f.x, f.y + 0.05, f.z, { n, color: f.zone === 'lava' ? ['#ff8a2e', '#ffe08a'] : ['#dff4ff', '#ffffff'], speed: 1.6, up: 2.6, size: 0.08, life: 0.6, glow: f.zone === 'lava' ? 2 : 1, floor: f.y });

/** Verwerkt één stap en geeft de invoer terug die de speler nog mag gebruiken. */
export function updateFish(g, dt, inp) {
  const f = g.fish, { me, p } = g, click = inp.attack && !f.held;
  f.held = inp.attack;
  f.t += dt;
  if (me.dead || g.dungeon || g.trans || me.horse || me.swim || me.wet || dist(me, f) > 15 || me.lastHit > g.t - 0.1) { stopFish(g, me.dead ? '' : 'Je lijn schiet los.'); return { ...inp, attack: false }; }
  if (f.phase !== 'strijd' && (Math.hypot(inp.mx, inp.mz) > 0.3 || inp.dash || inp.jump || inp.block)) { stopFish(g); return { ...inp, attack: false }; }

  const wave = Math.sin(g.t * 2.2) * 0.03;
  if (f.phase === 'worp') {
    const k = Math.min(1, f.t / 0.55);
    f.float.position.set(f.from.x + (f.x - f.from.x) * k, f.from.y + (f.y - f.from.y) * k + Math.sin(k * Math.PI) * 1.6, f.from.z + (f.z - f.from.z) * k);
    if (k >= 1) { f.phase = 'wacht'; f.t = 0; f.wait = rand(2.4, 7) / (0.8 + p.rod * 0.2); splash(g, f); g.sound('wade'); g.tip('vissen', 'Wacht tot je dobber onderduikt en klik dan meteen.'); }
  } else if (f.phase === 'wacht') {
    f.float.position.set(f.x, f.y + wave, f.z);
    // Af en toe knabbelt er iets: niet te vroeg klikken
    if (f.wait - f.t > 0.6 && Math.random() < dt * 0.35) f.nip = 0.18;
    if (f.nip > 0) { f.nip -= dt; f.float.position.y -= 0.07; }
    if (click) { splash(g, f, 4); stopFish(g, 'Te vroeg, er zat nog niets aan.'); } else if (f.t > f.wait) {
      f.phase = 'beet';
      f.t = 0;
      f.id = pickFish(p, f.zone, g.night > 0.5);
      splash(g, f, 16);
      g.fx.ring(f.x, f.y + 0.05, f.z, 1.4, { color: f.zone === 'lava' ? '#ff8a2e' : '#dff4ff', time: 0.5, size: 0.1 });
      g.popup('Beet! Klik!', '#ffe95a');
      g.sound('bite');
    }
  } else if (f.phase === 'beet') {
    f.float.position.set(f.x + Math.sin(g.t * 30) * 0.04, f.y - 0.22, f.z);
    if (click) hook(g, f); else if (f.t > 1.15 + p.rod * 0.15) stopFish(g, 'Te laat, je aas is weg.');
  } else reel(g, f, dt, inp.attack);
  return { ...inp, mx: 0, mz: 0, attack: false, block: false, jump: false, dash: false, skill: -1 };
}

function hook(g, f) {
  const odd = Math.random();
  if (odd < 0.05 || !f.id) f.odd = 'laars'; else if (odd < 0.11) f.odd = 'kistje';
  f.phase = 'strijd';
  f.t = 0;
  f.def = f.odd ? { name: 'Iets zwaars', pull: 0.3, rare: 0 } : FISH[f.id];
  f.pulling = false;
  f.next = 0.8;
  f.off = 0;
  g.sound('reel');
  g.tip('inhalen', 'Houd de linkermuisknop ingedrukt om de lijn in te halen. Trekt de vis hard, laat dan even los, anders breekt je lijn.');
}

/** Het gevecht: inhalen spant de lijn, en als de vis trekt gaat dat veel sneller. */
function reel(g, f, dt, held) {
  const { pull } = f.def, { slack } = f.rod;
  if ((f.next -= dt) <= 0) { f.pulling = !f.pulling; f.next = f.pulling ? rand(0.5, 0.7 + pull * 1.3) : rand(0.8, 2.1 - pull * 0.9); if (f.pulling) { splash(g, f, 8); g.sound('wade', f); } }
  if (held) {
    f.line += dt * (f.pulling ? 0.05 : 0.27) * (1.15 - pull * 0.5);
    f.tension += dt * ((f.pulling ? 0.95 + pull * 0.75 : 0.2 + pull * 0.12) / slack);
    if ((f.tick = (f.tick || 0) - dt) <= 0) { f.tick = 0.14; g.sound('tick'); }
  } else {
    f.line -= dt * (f.pulling ? 0.05 + pull * 0.09 : 0.02);
    f.tension -= dt * 0.75;
  }
  f.tension = Math.max(0, f.tension);
  f.off += ((f.pulling ? Math.sin(g.t * 3.1) : 0) - f.off) * Math.min(1, dt * 3);
  // De dobber komt dichterbij en zwiept opzij als de vis trekt.
  const k = clamp(1 - f.line, 0.12, 1), { me } = g, dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) || 1;
  f.float.position.set(me.x + dx * k - (dz / d) * f.off * 1.6, f.y - 0.12 + Math.sin(g.t * 14) * 0.05, me.z + dz * k + (dx / d) * f.off * 1.6);
  if (f.tension >= 1) { g.sound('snap'); g.shake(0.15); return stopFish(g, `De lijn breekt! ${f.odd ? 'Weg is het.' : f.def.rare > 1 ? 'Dat was een grote.' : 'De vis is weg.'}`, '#ff8a6a'); }
  if (f.line <= 0) return stopFish(g, 'De vis zwemt weg met je aas.');
  if (f.line >= 1) land(g, f);
}

function land(g, f) {
  const { p, me } = g, at = f.float.position.clone();
  stopFish(g);
  g.sound('splash');
  if (f.odd) {
    g.tally('junk');
    const item = f.odd === 'laars' ? R.makeItem(Math.max(1, p.level), Math.random() < 0.2 ? 'zeldzaam' : 'ongewoon', { type: 'boots' }) : R.lootItem('chest', p.level, { cls: p.cls, luck: 60 });
    drop(g, me.x - Math.sin(me.yaw) * 1.2, me.y + 1, me.z - Math.cos(me.yaw) * 1.2, { type: 'item', item });
    if (f.odd === 'kistje') g.gold(me.x, me.y + 1, me.z, 30 + p.level * 12);
    return g.ui.msg(f.odd === 'laars' ? pick(['Een laars. Eentje maar.', 'Een laars! Bijna je maat.', 'Geen vis, wel een laars.']) : 'Je haalt een kistje boven water!', '#ffcf3e');
  }
  const d = FISH[f.id], cm = Math.round(d.cm[0] + (d.cm[1] - d.cm[0]) * Math.min(1, Math.random() ** 1.6 + (p.rod - 1) * 0.05)), b = (p.fishBook[f.id] ||= { n: 0, best: 0 }), fresh = !b.n, record = cm > b.best;
  b.n++;
  b.best = Math.max(b.best, cm);
  p.pantry[f.id] = (p.pantry[f.id] || 0) + 1;
  // De vis springt uit het water naar je toe.
  const m = mesh(fishParts(d.look), false), s = clamp(cm / 90, 0.45, 1.5), yaw = Math.random() * 6;
  m.scale.setScalar(s);
  g.fx.add(m, 0.75, (k) => { m.position.set(at.x + (me.x - at.x) * k * 0.85, at.y + Math.sin(k * 2.6) * 2.1, at.z + (me.z - at.z) * k * 0.85); m.rotation.set(0, yaw + k * 3, Math.sin(k * 20) * 0.5); });
  g.gainXp(Math.round(R.xpWorth(p.level) * ([0.012, 0.025, 0.05, 0.15][d.rare] + (fresh ? 0.03 : 0))));
  g.tally('fish');
  if (d.rare >= 2) g.tally('bigfish');
  g.ui.banner(d.name, `${cm} cm${fresh ? ', nieuw in je visboek' : record ? ', je grootste tot nu toe' : ''}`, RARE[d.rare][1]);
  g.sound(d.rare >= 2 || fresh ? 'reward' : 'questdone');
  onEvent(g, 'fish');
  checkReady(g);
  g.changed();
}
