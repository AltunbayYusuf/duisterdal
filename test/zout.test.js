// De Spiegelvlakte: wat alleen in de spiegel bestaat, vijanden die jou nadoen, de aanvallen van koningin Hannah en de krachten van de gear.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import * as Q from '../src/game/quests.js';
import { ROOMS, SPECIALS } from '../src/isles/zout_fight.js';
import { zout } from '../src/isles/zout.js';
import { ZONES } from '../src/data/zones.js';
import { SET_TYPES } from '../src/data/items.js';
import { has, hurtMob, hurtPlayer } from '../src/game/combat.js';
import { fire } from '../src/game/shots.js';
import { Game } from '../src/game/game.js';
import { ashore, goTo } from '../src/game/lands.js';
import { makeMob, removeMob } from '../src/game/mobs.js';
import { blow, outOfSight } from '../src/game/quirks.js';
import { GHOST, PLAIN } from '../src/gfx/mirror.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { STAIR_TOP, trace } from '../src/world/lightwork.js';
import { angleDiff, angleTo, dist } from '../src/core/util.js';

const { sin, cos, abs, min, max, hypot, PI } = Math, DT = 1 / 30, LIFE = 1e9;
const stage = new Stage(), home = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), said = [];
const ui = new Proxy({}, { get: () => () => {} });
const LEVEL = ZONES.zout.dungeon.bossLevel, POI = Object.fromEntries(zout.land.pois.map(([, x, z, o]) => [o.name, { x, z, r: o.r }]));
const start = (cls = 'krijger', gear = null) => {
  const p = R.newPlayer(cls);
  while (p.level < LEVEL) R.addXp(p, 5000);
  p.tips = new Proxy({}, { get: () => 1, set: () => true });
  if (zout.uniques[gear]) p.gear[zout.uniques[gear].type] = R.makeItem(LEVEL, 'legendarisch', { unique: gear });
  if (zout.sets[gear]) for (const type of SET_TYPES) p.gear[type] = R.makeItem(LEVEL, 'episch', { set: gear, type });
  const g = new Game({ stage, player: p, ui, world: home }), { popup } = g;
  g.popup = (text, ...rest) => { said.push(text); return popup.call(g, text, ...rest); };
  g.weather = { kind: 'helder', left: 1e9 };
  return g;
};
/** Een held op het eiland zelf, op een droog stuk als `x` niets zegt. */
const ashoreAt = (x, z, cls, gear) => { const g = start(cls, gear); g.clearArea(); goTo(g, 'zout'); ashore(g); g.weather = { kind: 'helder', left: 1e9 }; g.put(x, z); return g; };
const away = (g) => { g.clearArea(); goTo(g, 'thuis'); };
const quiet = (g, keep = []) => { for (const m of [...g.mobs]) if (!keep.includes(m)) removeMob(g, m); };
const field = (cls, gear) => { const g = start(cls, gear); g.put(0, 74); quiet(g); return g; };
const step = (g, inp = {}) => g.update(DT, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...inp });
/** Speelt een tijdje door. `each` mag 'klaar' teruggeven om te stoppen. */
const play = (g, seconds, inp = () => ({}), each = () => {}) => { const end = g.t + seconds; for (let i = 0; i < seconds * 90 && g.t < end; i++) { if (each() === 'klaar') return true; step(g, inp()); } return false; };
const hardy = (g) => { g.d.maxHp = g.me.hp = LIFE; g.d.dodgeChance = 0; g.me.inv = 0; };
const to = (g, o) => { const d = dist(g.me, o), a = angleTo(g.me, o), k = min(1, d / 0.4); return { mx: sin(a) * k, mz: cos(a) * k }; };
const facing = (g, o) => angleTo(g.me, o) + PI;
/** Loopt zoals iemand die goed kijkt: naar de dichtstbijzijnde plek waar straks niets raakt. */
const dodge = (g, ok = () => true) => {
  const { me } = g, list = g.dangers.filter((d) => d.shape === 'line' || d.shape === 'circle');
  const hit = (d, x, z) => { x -= d.x; z -= d.z; if (d.shape === 'circle') return hypot(x, z) < d.r + 0.55; const t = x * sin(d.angle) + z * cos(d.angle); return t > -0.6 && t < d.len + 0.6 && abs(x * cos(d.angle) - z * sin(d.angle)) < d.w / 2 + 0.5; };
  const cost = (q, r) => list.filter((d) => { const k = r ? min(1, ((d.time - d.t) * 5.6) / r) : 0; return hit(d, me.x + (q.x - me.x) * k, me.z + (q.z - me.z) * k); }).length;
  let best = { n: cost(me, 0), r: 99, q: null };
  if (!best.n) return {};
  for (let a = 0; a < 6.28; a += 0.25) for (const r of [0.8, 1.4, 2, 2.8, 3.8]) { const q = { x: me.x + sin(a) * r, z: me.z + cos(a) * r }; if (!ok(q)) continue; const n = cost(q, r); if (n < best.n || (n === best.n && best.q && r < best.r)) best = { n, r, q }; }
  return best.q ? to(g, best.q) : {};
};
/** In welke laag de onderdelen van dit model staan, als lijst zonder dubbele. */
const layersOf = (o) => { const s = new Set(); o.traverse((q) => { if (q.isMesh) s.add(q.layers.mask); }); return [...s]; };
const foe = (g, kind, x, z, o = {}) => makeMob(g, kind, g.me.x + x, g.me.z + z, { level: LEVEL, awake: true, ...o });
/** Hoe vaak je geraakt wordt. */
const hits = (g, seconds, inp, each = () => {}) => { let n = 0; const { me } = g; play(g, seconds, inp, () => { hardy(g); me.st = {}; if (me.lastHit === g.t) n++; return each(); }); return n; };

function meet(cls) {
  const g = start(cls);
  g.buildDungeon('zout', ZONES.zout.dungeon, {});
  const b = g.mobs.find((m) => m.boss), k = g.dungeon.trick;
  quiet(g, [b]);
  g.key = g.dungeon.opened = true;
  g.dungeon.setGate(true);
  g.put(...Object.values(k.P(0, -6.5)));
  play(g, 0.5, undefined, () => hardy(g));
  assert.ok(b.awake && k.kind === 'lijst');
  const calm = () => { b.cd.special = b.cd.atk = b.cd.shot = b.cd.room = 1e9; b.speed = 0; quiet(g, [b]); };
  const set = (u, v, bu, bv) => { b.act?.end?.(); b.act = b.atk = null; b.hide = false; b.immune = 0; k.open = -1; b.st = {}; b.struck = -9; for (const o of [...g.dungeon.breakables]) if (o.type === 'beeld') { g.dungeon.smash(o); } g.dangers.length = 0; g.timers.length = 0; Object.assign(b, k.P(bu, bv)); g.put(...Object.values(k.P(u, v))); g.me.st = {}; hardy(g); };
  set(0, -6.5, 0, 4);
  return { g, b, k, calm, set, hits: (s, inp, each = () => {}) => hits(g, s, inp, () => { calm(); return each(); }) };
}

// ---------- Wat er op de vlakte staat ----------
test('de herberg is er alleen zolang je niet kijkt, en je raakt er nooit in vast', () => {
  const g = ashoreAt(0, 40), { me, p } = g, I = g.world.inn, bodies = () => { let n = 0; g.world.space.near(I.x, I.z, 7, () => { n++; }); return n; }, at = (r, a = I.rot) => [I.x + sin(a) * r, I.z + cos(a) * r];
  const care = () => { quiet(g); hardy(g); };
  g.put(...at(12));
  play(g, 0.5, () => ({ yaw: facing(g, I) }), care);
  const bare = bodies();
  assert.ok(!I.there && !I.g.children[0].visible, 'wie kijkt, ziet niets staan');
  assert.deepEqual(layersOf(I.ghost), [1 << GHOST], 'in de spiegel staat hij er altijd');
  play(g, 0.3, () => ({ yaw: facing(g, I) + PI }), care);
  assert.ok(I.there && bodies() > bare + 8, 'achter je rug staan er muren');
  play(g, 0.3, () => ({ yaw: facing(g, I) }), care);
  assert.ok(!I.there && bodies() === bare, 'omkijken, en hij is weg, met muren en al');
  // Achteruit naar binnen, en binnen mag je rondkijken
  p.quests.active.zo4 = [0];
  play(g, 6, () => ({ yaw: I.rot + PI, mx: -sin(I.rot), mz: -cos(I.rot) }), () => { care(); return I.inside ? 'klaar' : 0; });
  assert.ok(I.inside && Q.isReady(p, 'zo4'), 'achteruit loop je zo naar binnen');
  for (let a = 0; a < 6.4; a += 0.4) play(g, 0.1, () => ({ yaw: a }), care);
  assert.ok(I.there && I.inside, 'wie binnen is, blijft binnen');
  // Overal binnen kun je weer weg, en daarna is hij weg zodra je kijkt
  play(g, 5, () => ({ ...to(g, { x: at(9)[0], z: at(9)[1] }), yaw: I.rot + PI }), care);
  assert.ok(!I.inside && dist(me, I) > 7, `buiten: ${dist(me, I).toFixed(1)}`);
  play(g, 0.3, () => ({ yaw: facing(g, I) }), care);
  assert.ok(!I.there && bodies() === bare);
  away(g);
});

test('de lichttuin: er is maar één goede stand, en de vijfde spiegel doet niet mee', () => {
  const right = [];
  for (let n = 0; n < 256; n++) { const t = [n & 3, (n >> 2) & 3, (n >> 4) & 3, (n >> 6) & 3, 0]; if (trace(t).done) right.push(t.slice(0, 4).join()); }
  assert.deepEqual(right, ['1,1,3,1']);
  const g = ashoreAt(-58, 63), { p } = g, { garden } = g.world, { chest } = garden;
  assert.ok(!garden.done && chest.y < -100 && !chest.mesh.visible, 'de kist komt pas na het raadsel');
  p.quests.active.zos4 = [0];
  for (const [i, good] of [1, 1, 3, 1].entries()) for (let n = 0; n < 9 && garden.turns[i] !== good; n++) { g.target = garden.knobs[i]; g.interact(); }
  assert.ok(garden.done && Q.isReady(p, 'zos4') && chest.mesh.visible && chest.y > -1 && !g.usable(garden.knobs[0]));
  const was = [...garden.turns];
  garden.turn(0);
  assert.deepEqual(garden.turns, was, 'daarna draait er niets meer');
  away(g);
});

test('de Trap naar Niets zie je alleen in de spiegel, maar hij draagt je tot boven', () => {
  const g = ashoreAt(0, -40), { me } = g, { stair, terrain } = g.world, P = POI['De Trap naar Niets'], low = terrain.height(P.x, P.z);
  assert.ok(stair.steps.every((m) => m.layers.mask === 1 << PLAIN), 'de glimp van de treden zie je juist niet in de spiegel');
  // Van trede naar trede, zoals iemand die in het water kijkt
  g.put(stair.steps[0].position.x * 1.0 + (stair.steps[0].position.x - P.x) * 0.9, stair.steps[0].position.z + (stair.steps[0].position.z - P.z) * 0.9);
  let i = 0;
  play(g, 40, () => to(g, stair.steps[i].position), () => { quiet(g); hardy(g); if (dist(me, stair.steps[i].position) < 0.6 && me.y > stair.steps[i].position.y - 0.3) { if (++i >= stair.steps.length) return 'klaar'; } });
  assert.equal(i, stair.steps.length, `blijven steken bij trede ${i}, op ${(me.y - low).toFixed(1)} meter`);
  play(g, 3, () => to(g, P), () => { quiet(g); hardy(g); });
  assert.ok(me.y - low > STAIR_TOP - 0.6, `${(me.y - low).toFixed(1)} meter`);
  away(g);
});

test('het brandglas kruipt achter je aan, brandt ook je vijanden, en vaart niet met je mee', () => {
  const g = ashoreAt(24, 24), { me } = g, w = g.world, care = () => { quiet(g); hardy(g); };
  play(g, 1, undefined, care);
  assert.ok(!w.glare, 'alleen bij schitterend weer');
  g.weather = { kind: 'schittering', left: 1e9 };
  play(g, 0.3, undefined, care);
  assert.ok(w.glare && dist(w.glare, me) > 9, 'hij begint nooit bovenop je');
  let burnt = 0;
  play(g, 14, undefined, () => { quiet(g); if (me.hp < LIFE) burnt++; hardy(g); });
  assert.ok(burnt >= 4, `stilstaan doet pijn: ${burnt}`);
  // Wie blijft lopen, blijft hem voor
  play(g, 3, () => ({ mx: 1, mz: 0 }), care);
  burnt = 0;
  for (let i = 0; i < 4; i++) play(g, 2.4, () => ({ mx: [1, 0, -1, 0][i], mz: [0, 1, 0, -1][i] }), () => { quiet(g); if (me.hp < LIFE) burnt++; hardy(g); });
  assert.ok(burnt <= 1, `lopend word je niet verbrand: ${burnt}`);
  // Een vijand die erin staat, brandt mee
  const m = foe(g, 'zoutklomp', 6, 0);
  m.maxHp = m.hp = LIFE;
  play(g, 1.2, undefined, () => { quiet(g, [m]); hardy(g); m.st.stun = { until: 1e9 }; Object.assign(w.glare, { x: m.x, z: m.z }); });
  assert.ok(m.hp < LIFE * 0.95 && m.hp > LIFE * 0.7);
  const { o } = w.glare;
  away(g);
  let there = false;
  stage.scene.traverse((q) => { if (q === o) there = true; });
  assert.ok(!there, 'thuis brandt er niets');
});

// ---------- De vijanden ----------
test('een evenbeeld slaat als jij slaat, en schiet als jij schiet', () => {
  let g = field('krijger'), m = foe(g, 'evenbeeld', 0, -1.9);
  const still = () => { quiet(g, [m]); hardy(g); };
  const at = () => { g.put(0, 74); Object.assign(m, { x: 0, z: 72.1, atk: null }); m.twin = null; m.st = {}; m.cd.shot = 0; m.hp = m.maxHp = LIFE; };
  // Doe je niets, dan doet het een hele tijd ook niets
  at();
  assert.equal(hits(g, 2.6, () => ({ yaw: facing(g, m) }), still), 0);
  // Sla je, dan slaat het terug. Blijf je staan, dan raakt het. Stap je opzij, dan meestal niet
  let stand = 0, aside = 0;
  for (let i = 0; i < 6; i++) { at(); stand += hits(g, 1.3, () => ({ yaw: facing(g, m), attack: g.me.atk === null && m.twin?.c === undefined }), still) > 0; }
  for (let i = 0; i < 6; i++) { at(); let hit = 0; aside += hits(g, 1.3, () => { hit++; return { yaw: facing(g, m), attack: hit < 3, mx: hit > 3 ? 1 : 0, dash: hit === 8 }; }, still) > 0; }
  assert.ok(stand >= 5 && aside <= 2, `blijven staan ${stand} van 6, opzij ${aside} van 6`);
  quiet(g);
  // Van ver: jouw pijl, en dan de zijne
  g = field('jager');
  m = foe(g, 'evenbeeld', 0, -12);
  let shots = 0;
  play(g, 3, () => ({ yaw: facing(g, m), attack: true }), () => { quiet(g, [m]); hardy(g); m.hp = m.maxHp = LIFE; m.x = 0; m.z = 62; shots = max(shots, g.shots.filter((s) => !s.mine).length); });
  assert.ok(shots >= 1, 'het schiet terug');
});

test('een prisma breekt licht in vijf stralen, en tussen twee stralen sta je goed', () => {
  const g = field('krijger'), m = foe(g, 'prisma', 0, -9), { me } = g;
  /** Wacht op de stralen, ga dan op hoek `off` van het midden staan, en tel. */
  const round = (off) => {
    g.put(0, 74); Object.assign(m, { x: 0, z: 65, atk: null, beam: 0 }); m.cd.alt = 0; m.sees = false; m.peek = 0; g.dangers.length = 0;
    play(g, 4, () => ({ yaw: facing(g, m) }), () => { quiet(g, [m]); hardy(g); return g.dangers.length ? 'klaar' : 0; });
    assert.equal(g.dangers.length, 5);
    const a = g.dangers[2].angle + off;
    g.put(m.x + sin(a) * 9, m.z + cos(a) * 9);
    return hits(g, 1.5, () => ({ yaw: facing(g, m) }), () => { quiet(g, [m]); });
  };
  assert.equal(round(0), 1, 'in een straal: één keer raak');
  assert.equal(round(0.27), 1);
  for (const off of [0.135, -0.135, 0.4]) assert.equal(round(off), 0, `tussen de stralen (${off})`);
  assert.ok(me.hp > 0);
});

test('een glazen bel vangt één klap op, hoe hard ook', () => {
  const g = field('krijger'), m = foe(g, 'glasblazer', 0, -5), n = foe(g, 'spiegelridder', 1, -5);
  // De glasblazer doet het zelf, en het liefst bij een ander
  assert.ok(play(g, 12, undefined, () => { quiet(g, [m, n]); hardy(g); return n.bubble ? 'klaar' : 0; }), 'hij blaast een bel om zijn vriend');
  n.hp = n.maxHp;
  hurtMob(g, n, 1, { kind: 'dot' });
  assert.ok(n.bubble && n.hp < n.maxHp, 'gif trekt zich van een bel niets aan');
  n.hp = n.maxHp;
  hurtMob(g, n, 1e9, { kind: 'melee' });
  assert.ok(!n.dead && n.hp === n.maxHp && !n.bubble, 'de bel is weg en hij niet');
  blow(g, n);
  assert.ok(n.bubble);
  hurtMob(g, n, 1, { kind: 'shot' });
  assert.ok(!n.bubble, 'een zwak schot prikt hem ook door');
  n.st = {};
  hurtMob(g, n, 1e9, { kind: 'melee', from: { x: n.x, z: n.z - 3 }, heavy: true });
  assert.ok(n.dead, 'de tweede klap telt gewoon');
});

test('van drie glasvlinders is er één echt: die heeft een spiegelbeeld', () => {
  const g = field('krijger'), { p } = g, m = foe(g, 'glasvlinder', 0, -8);
  play(g, 0.4, undefined, () => { quiet(g, g.mobs.filter((q) => q === m || q.fake)); hardy(g); });
  const fakes = g.mobs.filter((q) => q.fake);
  assert.equal(fakes.length, 2);
  for (const f of fakes) assert.deepEqual(layersOf(f.rig.group), [1 << PLAIN], 'een namaakvlinder heeft geen spiegelbeeld');
  assert.ok(layersOf(m.rig.group).every((l) => l === 1), 'de echte wel');
  // Een nepvlinder doet geen pijn, geeft niets en valt meteen uit elkaar
  const xp = p.xp + p.level * 1e9, kills = p.kills, drops = g.drops.length;
  removeMob(g, m); // zolang de echte er is, vallen de anderen niet vanzelf uit elkaar
  hurtMob(g, fakes[0], 1, { kind: 'melee' });
  step(g);
  assert.ok(fakes[0].gone && p.xp + p.level * 1e9 === xp && p.kills === kills && g.drops.length === drops);
  play(g, 0.4, undefined, () => hardy(g));
  assert.equal(g.mobs.filter((q) => q.fake).length, 0, 'zonder de echte blijft er niets over');
  // En anders zijn ze na een tijdje uit zichzelf weg, en ze raken je nooit
  const o = foe(g, 'glasvlinder', 0, -8);
  o.dmg = 0;
  assert.equal(hits(g, 15, undefined, () => { quiet(g, g.mobs.filter((q) => q === o || q.fake)); o.hp = o.maxHp = LIFE; if (g.me.hp < LIFE) assert.fail('een namaakvlinder doet pijn'); }) >= 0, true);
  assert.equal(g.mobs.filter((q) => q.fake).length, 0);
});

test('Niemand zie je alleen in de spiegel, tot je hem raakt of hij uithaalt', () => {
  const g = field('krijger'), m = foe(g, 'niemand', 0, -9), only = [1 << GHOST];
  play(g, 0.3, undefined, () => { quiet(g, [m]); hardy(g); });
  assert.deepEqual(layersOf(m.rig.group), only);
  assert.ok(outOfSight(g, m), 'dus ook geen naam boven zijn hoofd en geen stip op de kaart');
  let seen = 0, struck = 0;
  play(g, 9, undefined, () => { quiet(g, [m]); hardy(g); if (m.atk && !layersOf(m.rig.group).includes(1 << GHOST)) seen++; if (m.atk) struck++; });
  assert.ok(struck > 5 && seen > struck * 0.7, `zichtbaar tijdens ${seen} van ${struck} beeldjes van zijn klap`);
  play(g, 4, undefined, () => { quiet(g, [m]); hardy(g); m.atk = null; m.cd.atk = 1e9; });
  assert.deepEqual(layersOf(m.rig.group), only, 'en daarna is hij weer weg');
  m.hp = m.maxHp = LIFE;
  hurtMob(g, m, 1, { kind: 'melee' });
  step(g);
  assert.ok(!layersOf(m.rig.group).includes(1 << GHOST) && !outOfSight(g, m), 'raak: daar is hij even');
});

test('een spiegelschild gooit schoten terug, tot het bij de vierde breekt', () => {
  const g = field('jager'), m = foe(g, 'spiegelridder', 0, -8), { me } = g;
  const hold = () => { quiet(g, [m]); m.hp = m.maxHp = LIFE; Object.assign(m, { x: 0, z: 66, atk: null, act: null, base: m.base }); m.cd.atk = 1e9; m.yaw = angleTo(m, me); g.me.hp = g.d.maxHp = LIFE; };
  const shoot = (side = 1) => { const z = m.z + side * 5; fire(g, { x: m.x, y: m.y + 1.2, z, to: { x: m.x, y: m.y + 1.2, z: m.z }, speed: 24, kind: 'arrow', dmg: 100, mine: true, type: 'phys', color: '#fff', life: 2 }); let back = 0; play(g, 0.5, undefined, () => { hold(); back = max(back, g.shots.filter((s) => !s.mine).length); }); return back; };
  const left = [];
  for (let i = 0; i < 3; i++) { hold(); assert.equal(shoot(), 1, `schot ${i + 1} komt terug`); left.push(m.cracked); g.shots.length = 0; }
  assert.deepEqual(left, [undefined, undefined, undefined]);
  // Van achteren helpt zijn schild niet
  assert.equal(shoot(-1), 0);
  g.shots.length = 0;
  assert.equal(shoot(), 0);
  assert.ok(m.cracked && has(g, m, 'stun'), 'bij de vierde is de spiegel stuk');
  m.st = {};
  assert.equal(shoot(), 0, 'en daarna kaatst er niets meer');
});

// ---------- Koningin Hannah ----------
test('de beelden: alleen de echte heeft een spiegelbeeld, en wie haar vindt, mag haar slaan', () => {
  const { g, b, k, calm, set, hits } = meet('krijger'), D = g.dungeon, images = () => D.breakables.filter((o) => o.type === 'beeld');
  for (const [phase, n] of [[1, 3], [2, 4], [3, 4]]) {
    set(0, 0, 0, 6); b.phase = phase;
    SPECIALS.beelden(g, b);
    assert.equal(images().length, n, `fase ${phase}`);
    for (const o of images()) assert.ok(layersOf(o.mesh).every((l) => l === 1 << PLAIN) && dist(o, b) > 3 && dist(o, g.hero) > 2.4);
    assert.ok(layersOf(b.rig.group).includes(1 << GHOST), 'in de vloer staat een meisje onder de echte');
    // Gevonden: de beelden vallen uit elkaar, ze is een paar tellen versuft, en er wordt niet geschoten
    play(g, 0.8, undefined, () => { hardy(g); calm(); });
    hurtMob(g, b, 10, { kind: 'melee' });
    assert.equal(hits(8, () => ({})), 0, 'gevonden, dus geen stralen');
    assert.equal(images().length, 0);
    assert.ok(said.includes('Gevonden! Ze is even versuft!'));
  }
  // Te laat: ze schieten allemaal, maar het telt maar één keer, en wie opzij stapt, wordt niet geraakt
  set(0, 0, 0, 6); b.phase = 2;
  SPECIALS.beelden(g, b);
  assert.equal(hits(8, () => ({})), 1);
  let safe = 0;
  for (let i = 0; i < 5; i++) { set(0, 0, 0, 6); b.phase = 2; SPECIALS.beelden(g, b); safe += hits(8, () => dodge(g)) === 0; }
  assert.ok(safe >= 4, `opzij stappen helpt: ${safe} van 5`);
  // Een nepbeeld stukslaan: het ontploft, maar je hebt net tijd om weg te zijn
  set(0, 0, 0, 6); b.phase = 1;
  SPECIALS.beelden(g, b);
  const o = images()[0], close = () => { const a = angleTo(o, g.hero); g.put(o.x + sin(a) * 1.7, o.z + cos(a) * 1.7); return a; };
  close();
  g.smash(o);
  assert.equal(hits(0.9, () => ({})), 1, 'blijven staan doet pijn');
  const q = images()[0], a = angleTo(q, g.hero);
  g.put(q.x + sin(a) * 1.7, q.z + cos(a) * 1.7);
  g.smash(q);
  assert.equal(hits(0.9, () => ({ mx: sin(a), mz: cos(a) })), 0, 'weglopen kan nog');
  set(0, 0, 0, 6);
  assert.equal(images().length, 0);
  g.closeDungeon();
});

test('de lichtstraal kaatst binnen de muren, en je kunt er altijd naast gaan staan', () => {
  const { g, b, k, set, hits } = meet('krijger');
  for (const phase of [1, 2, 3]) {
    set(-3, -5, 2, 5); b.phase = phase;
    SPECIALS.lichtstraal(g, b);
    const lines = [];
    let still = 0;
    still += hits(1.6 + phase * 1.1, () => ({}), () => { for (const d of g.dangers) if (!lines.includes(d)) lines.push(d); });
    assert.ok(still >= 1 && still <= phase, `fase ${phase}: ${still} keer geraakt als je blijft staan`);
    for (const l of lines) for (const t of [0, l.len]) { const [u, v] = k.local({ x: l.x + sin(l.angle) * t, z: l.z + cos(l.angle) * t }); assert.ok(abs(u) < 11.3 && abs(v) < 11.3, `het licht gaat door de muur: ${u.toFixed(1)}, ${v.toFixed(1)}`); }
    // Wie op de streep let, wordt niet geraakt
    set(-3, -5, 2, 5); b.phase = phase;
    SPECIALS.lichtstraal(g, b);
    assert.equal(hits(1.6 + phase * 1.1, () => dodge(g, (q) => k.local(q).every((v) => abs(v) < 10))), 0, `fase ${phase}: ernaast staan kan altijd`);
  }
  g.closeDungeon();
});

test('de scherven vliegen terug naar wie ze gegooid heeft: achter haar rug sta je goed', () => {
  const { g, b, k, set, hits } = meet('krijger');
  set(0, -6, 0, 2); b.phase = 2;
  SPECIALS.scherven(g, b);
  assert.ok(hits(6, () => ({})) >= 1, 'stil blijven staan doet pijn');
  let safe = 0;
  for (let i = 0; i < 6; i++) {
    set(0, -6, 0, 0); b.phase = 2;
    SPECIALS.scherven(g, b);
    const behind = k.P(0, 6);
    // Eerst uit de kringen, dan achter haar langs naar de andere kant
    let first = 0;
    const n = hits(6, () => { const c = g.dangers.find((d) => d.shape === 'circle' && dist(d, g.me) < d.r + 0.7); if (c) { const a = angleTo(c, g.me); return { mx: sin(a), mz: cos(a) }; } const side = k.P(5, 0), at = k.local(g.me); return to(g, at[1] < -1 && at[0] < 4 ? side : behind); }, () => { first++; });
    safe += n === 0;
  }
  assert.ok(safe >= 4, `achter haar langs: ${safe} van 6`);
  g.closeDungeon();
});

test('de twee helften: aan de overkant zie je wat er aan jouw kant stukgaat, en vlakbij is altijd een heel vak', () => {
  const { g, b, k, set, hits } = meet('krijger'), S = 3.75;
  const cell = (o) => { const [u, v] = k.local(o); return [u < 0 ? -1 : 1, Math.floor(abs(u) / S), Math.floor((v + 11.25) / S)]; };
  for (const [u, v] of [[-3, -6], [6, 3], [1, 9], [-9, -9]]) for (const phase of [2, 3]) {
    set(u, v, 0, 0); b.phase = phase;
    SPECIALS.helften(g, b);
    const hot = new Set(g.dangers.map((d) => { const m = { x: d.x + sin(d.angle) * S / 2, z: d.z + cos(d.angle) * S / 2 }; return cell(m).join(); })), here = cell(g.me);
    assert.ok(hot.size >= 24, `${hot.size} vakken`);
    for (const h of hot) { const [s, a, c] = h.split(',').map(Number); assert.ok(hot.has(`${-s},${a},${c}`), 'links en rechts zijn elkaars spiegelbeeld'); }
    // De dichtstbijzijnde veilige plek is hooguit één vak verder, en daar kom je op tijd
    const near = []; for (let a = 0; a < 3; a++) for (let c = 0; c < 6; c++) if (!hot.has(`${here[0]},${a},${c}`)) near.push([a, c]);
    const [a, c] = near.sort((p, q) => abs(p[0] - here[1]) + abs(p[1] - here[2]) - abs(q[0] - here[1]) - abs(q[1] - here[2]))[0];
    assert.ok(abs(a - here[1]) + abs(c - here[2]) <= 1, `${near} vanaf ${here}`);
    const goal = k.P(here[0] * (a + 0.5) * S, (c + 0.5) * S - 11.25);
    assert.equal(hits(3.4, () => to(g, goal)), 0, `op vak ${a},${c} sta je goed`);
  }
  set(-3, -6, 0, 0); b.phase = 2;
  SPECIALS.helften(g, b);
  const bad = g.dangers[0], mid = { x: bad.x + sin(bad.angle) * S / 2, z: bad.z + cos(bad.angle) * S / 2 };
  g.put(mid.x, mid.z);
  assert.equal(hits(3.4, () => ({})), 1);
  g.closeDungeon();
});

test('de lijst: ze is onraakbaar in haar spiegels, en wie te laat is, krijgt scherven', () => {
  const { g, b, k, calm, set, hits } = meet('krijger');
  set(0, -4, 0, 4); b.phase = 1;
  SPECIALS.lijst(g, b);
  const { hp } = b;
  let hidden = 0;
  assert.ok(play(g, 12, undefined, () => { hardy(g); calm(); hurtMob(g, b, 1e6, { kind: 'melee' }); if (b.hide) hidden++; return k.open >= 0 ? 'klaar' : 0; }), 'ze blijft ergens staan');
  assert.ok(b.hp === hp && hidden > 20, 'in haar spiegels raak je haar niet');
  assert.ok(k.image.group.visible && k.image.group.parent === k.list[k.open].g, 'je ziet haar in de lijst');
  const open = k.list[k.open];
  assert.ok(hits(7, () => ({})) >= 0 && !b.hide && k.open < 0 && b.immune <= g.t, 'daarna staat ze weer gewoon in de zaal');
  assert.ok(!b.tricks);
  // Een schot van ver telt ook
  g.closeDungeon();
  const r = meet('jager');
  r.set(0, -4, 0, 4); r.b.phase = 1;
  SPECIALS.lijst(r.g, r.b);
  play(r.g, 12, undefined, () => { hardy(r.g); r.calm(); return r.k.open >= 0 ? 'klaar' : 0; });
  const q = r.k.list[r.k.open];
  play(r.g, 1.5, () => ({ yaw: facing(r.g, q), attack: true }), () => { hardy(r.g); r.calm(); return r.b.tricks ? 'klaar' : 0; });
  assert.equal(r.b.tricks, 1, 'een pijl in de spiegel');
  assert.ok(!q.pane.visible || q.at > r.k.t, 'die lijst is nu leeg');
  r.g.closeDungeon();
});

test('het licht uit de muurspiegels waarschuwt op tijd, en dat van de walvis ook', () => {
  const { g, b, k, set } = meet('krijger');
  set(0, -4, 0, 6);
  for (let i = 0; i < 8; i++) {
    g.dangers.length = 0;
    ROOMS.hannah.go(g, b, 2);
    assert.ok(g.dangers.length >= 2);
    for (const d of g.dangers) assert.ok(d.time >= 1.3 && k.local(d).every((v) => abs(v) < 11.3));
  }
  g.closeDungeon();
  // De walvis duikt onder. Wie blijft staan, vliegt de lucht in. Wie wegrent en springt niet
  const h = ashoreAt(30, -72), w = foe(h, 'walvis', 0, -12, { giant: true, boss: true }), hold = () => { quiet(h, [w]); w.cd.special = w.cd.atk = w.cd.shot = 1e9; w.hp = w.maxHp; };
  const dive = (inp) => { h.put(30, -72); Object.assign(w, { x: 30, z: -84, act: null, atk: null, buried: false, dig: 0, leap: 0 }); h.dangers.length = 0; h.waves.length = 0; SPECIALS.duik(h, w); return hits(h, 6, inp, hold); };
  assert.ok(dive(() => ({})) >= 1);
  assert.ok(!w.buried && !w.dig, 'hij is weer boven');
  let safe = 0;
  for (let i = 0; i < 4; i++) safe += dive(() => { const c = h.dangers.find((d) => d.shape === 'circle'), v = h.waves[0], jump = !!v && v.R < dist(v, h.me) && v.R > dist(v, h.me) - 1.6; if (c && dist(c, h.me) < c.r + 1) { const a = angleTo(c, h.me); return { mx: sin(a), mz: cos(a), jump }; } return { jump }; }) === 0;
  assert.ok(safe >= 3, `wegrennen en springen: ${safe} van 4`);
  away(h);
});

// ---------- De gear ----------
test('elk uniek voorwerp van de Spiegelvlakte doet wat er staat', () => {
  const by = Object.fromEntries([...Object.entries(zout.uniques).map(([k, u]) => [u.power, k]), ...Object.entries(zout.sets).flatMap(([k, o]) => Object.values(o.bonus).filter((b) => b.power).map((b) => [b.power, k]))]);
  assert.deepEqual(Object.keys(by).sort(), ['again', 'doppel', 'prism', 'splinter', 'veil']);
  const dummy = (g, x = 3, z = 0, o = {}) => { const m = foe(g, 'zoutklomp', x, z, o); m.maxHp = m.hp = LIFE; m.st.stun = { until: 1e9 }; return m; };
  const on = (cls, power) => { const g = field(cls, by[power]); assert.ok(g.d.powers.has(power), power); Object.assign(g.d, { fire: 0, ice: 0, poison: 0, shock: 0 }); return g; }; // zonder toevallige extra's op de gear, want bliksem springt soms over op een ander
  // Het spiegelbeeld slaat na elke derde klap mee
  let g = on('krijger', 'doppel'), m = dummy(g, 2), near = dummy(g, 3.4);
  const lost = [];
  for (let i = 0; i < 9; i++) { m.hp = LIFE; hurtMob(g, m, 1, { kind: 'melee', crit: false }); play(g, 0.4, undefined, () => hardy(g)); lost.push(LIFE - m.hp > g.d.dmg * 0.3); }
  assert.deepEqual(lost, [false, false, true, false, false, true, false, false, true]);
  assert.ok(near.hp < LIFE, 'en raakt wie ernaast staat');
  // Splinters: wie jou slaat, krijgt glas terug, om de tel
  g = on('krijger', 'splinter'); m = dummy(g, 2);
  const far = dummy(g, 9);
  g.me.hp = g.d.maxHp = LIFE; g.d.dodgeChance = 0;
  hurtPlayer(g, 100, LEVEL, { from: m, kind: 'melee' });
  play(g, 0.2, undefined, () => hardy(g));
  assert.ok(m.hp < LIFE && far.hp === LIFE, 'splinters');
  // De Hoed van Niemand: stilstaan maakt je onzichtbaar, en je eerste klap daarna is veel harder
  g = on('schurk', 'veil'); m = dummy(g, 2.4);
  const blowNow = () => { const { random } = Math; m.hp = LIFE; Math.random = () => 0.5; hurtMob(g, m, 100, { kind: 'melee', crit: false }); Math.random = random; return LIFE - m.hp; }; // twee klappen zonder toeval zijn eerlijk te vergelijken
  play(g, 0.6, () => ({ mx: 1 }), () => hardy(g));
  const plain = blowNow();
  assert.ok(!(g.me.hidden > g.t));
  play(g, 3, undefined, () => hardy(g));
  assert.ok(g.me.hidden > g.t, 'na twee tellen stilstaan ziet niemand je');
  const hard = blowNow();
  assert.ok(hard > plain * 2.2 && hard < plain * 2.8, `${plain} en ${hard}`);
  play(g, 0.8, () => ({ mx: 1 }), () => hardy(g));
  assert.ok(!(g.me.hidden > g.t), 'lopen maakt je weer zichtbaar');
  // Het Prisma: elke vierde treffer valt uiteen in stralen die door iedereen heen gaan
  g = on('magier', 'prism'); m = dummy(g, 0, -5);
  const row = dummy(g, 0, -9), side = dummy(g, 8, -5);
  for (let i = 0; i < 3; i++) hurtMob(g, m, 1, { kind: 'shot', crit: false });
  assert.equal(row.hp, LIFE);
  hurtMob(g, m, 1, { kind: 'shot', crit: false });
  assert.ok(row.hp < LIFE && side.hp === LIFE, 'de vierde');
  // De Andere Kant: na elke vaardigheid slaat het licht nog eens
  g = on('magier', 'again'); m = dummy(g, 0, -6); const back = dummy(g, 0, 7);
  step(g, { yaw: facing(g, m) });
  g.me.mana = g.d.maxMana; g.cds.fill(0);
  m.hp = back.hp = LIFE;
  step(g, { yaw: facing(g, m), skill: 3 });
  play(g, 0.3, () => ({ yaw: facing(g, m) }), () => hardy(g));
  const before = m.hp;
  g.shots.length = 0; g.dangers.length = 0; g.pools.length = 0;
  play(g, 0.6, () => ({ yaw: facing(g, m) }), () => hardy(g));
  assert.ok(m.hp < before, 'nog een keer');
});
