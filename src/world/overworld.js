// De open wereld: landschap in stukken van 32 × 32, bomen, bouwwerken en alles waar je iets mee kunt.
import * as THREE from 'three';
import { Terrain, VOID, WATER } from './terrain.js';
import { Space, solidsOf } from './space.js';
import { Home } from './home.js';
import { Village } from './village.js';
import { Site, HOUSES, ownHouse, SITES, ENTRANCES, outpost, gate, bridge, board, abyss, mercCamp } from './buildings.js';
import { prop, SOLID, FLORA } from './props.js';
import { VILLAGE, BRIDGE, ABYSS, VOLCANO } from './layout.js';
import { ZONES, STORY, OUTPOSTS, ZONE_IDS } from '../data/zones.js';
import { HOME, looks } from '../isles/index.js';
import { placeHarbour } from './ship.js';
import { Vuren } from './vuren.js';
import { Builder, bake, rgb, dispose } from '../gfx/build.js';
import { CLOCKWORK, alarmClock } from './clockwork.js';
import { LIGHTWORK } from './lightwork.js';
import { SKYWORK } from './skywork.js';
import { DEEPWORK, undersea } from './deepwork.js';
import { PAPERWORK } from './paperwork.js';
import { placeBridges } from './bridges.js';
import { solid, foliage, far, shared } from '../gfx/material.js';
import { PLAIN } from '../gfx/mirror.js';
import { T } from '../gfx/textures.js';
import { chestModel, runeStone, wayStone, portal, blades, shrineOrb, lightBeam, seals, horseModel, windColumn, pinwheel, herbModel, crossMark, beacon, lever, springCap, puffball } from './objects.js';
import { clamp, hash, lerp, mulberry, noise, weighted, dist } from '../core/util.js';

export const CHUNK = 32;
const MOVING = { ...CLOCKWORK, ...LIGHTWORK, ...SKYWORK, ...DEEPWORK, ...PAPERWORK };
const REGROW = 40; // zoveel seconden duurt het voor een kapotte stuifzwam weer opkomt
const key = (i, j) => (i + 50) * 1000 + j + 50;

// Kleuren per ondergrond: twee tinten waartussen de ruis kiest.
const GROUND = {
  weide: { [T.GRASS]: ['#6fb24a', '#93b84c'], [T.DIRT]: ['#b5834f', '#a07244'] },
  bos: { [T.GRASS]: ['#4f8f3f', '#3a7038'], [T.DIRT]: ['#7f5f3f', '#6a4d33'] },
  moeras: { [T.GRASS]: ['#7f9044', '#62773a'], [T.DIRT]: ['#6f5c3c', '#5e4e34'], [T.MUD]: ['#6b5b3d', '#544a34'] },
  woestijn: { [T.SAND]: ['#dcc288', '#cdaa6c'], [T.SANDSTONE]: ['#dca863', '#c98f50'] },
  sneeuw: { [T.SNOW]: ['#e2eaf4', '#ccdcee'], [T.DIRT]: ['#8d8074', '#7c7068'], [T.ICE]: ['#a8dcf4', '#92cbea'], [T.STONE]: ['#8d96a4', '#7c8594'] },
  vulkaan: { [T.DIRT]: ['#4a3c3a', '#3f3333'], [T.ASH]: ['#5f5150', '#4a4043'], [T.STONE]: ['#574a48', '#4a3f3f'], [T.COBBLE]: ['#6f5f5a', '#64544f'] },
  schaduw: { [T.DIRT]: ['#3f3458', '#352c4c'], [T.ASH]: ['#564a78', '#413761'], [T.GRASS]: ['#6a4f9c', '#46658a'], [T.STONE]: ['#4f4470', '#433a62'], [T.COBBLE]: ['#6f6490', '#5f5580'] },
  ...looks('ground'),
};
const COMMON = { [T.BRICK]: ['#b47e58', '#9c6a4a'], [T.GRASS]: ['#6fb24a', '#93b84c'], [T.DIRT]: ['#a57a4c', '#8f683e'], [T.SAND]: ['#dccb98', '#cfb884'], [T.SNOW]: ['#e2eaf4', '#ccdcee'], [T.STONE]: ['#a2a2a6', '#8f8f95'], [T.COBBLE]: ['#b8b0a4', '#a8a094'], [T.MUD]: ['#6b5b3d', '#544a34'], [T.SANDSTONE]: ['#dca863', '#c98f50'], [T.ICE]: ['#a8dcf4', '#92cbea'], [T.LAVA]: ['#ffffff', '#ffffff'], [T.MAGMA]: ['#6f5f5c', '#5d4f4d'], [T.ASH]: ['#5f5150', '#4a4043'], [T.CRYSTAL]: ['#c56bff', '#a04ae0'], [T.SALT]: ['#f4f2f6', '#e6e2ee'], [T.CRUST]: ['#cfc6da', '#bdb4cc'] };
const PAL = ZONE_IDS.map((z) => { const m = {}; for (const k of Object.keys({ ...COMMON, ...GROUND[z] })) m[k] = (GROUND[z][k] || COMMON[k]).map((h) => [...rgb(h)]); return m; });
// Zijkant van een blok: [texture, zone-afhankelijke kleur]
const SIDE = { [T.GRASS]: T.DIRT, [T.DIRT]: T.DIRT, [T.SAND]: T.SANDSTONE, [T.SNOW]: T.STONE, [T.STONE]: T.STONE, [T.COBBLE]: T.DIRT, [T.BRICK]: T.DIRT, [T.MUD]: T.MUD, [T.SANDSTONE]: T.SANDSTONE, [T.ICE]: T.ICE, [T.LAVA]: T.MAGMA, [T.MAGMA]: T.STONE, [T.ASH]: T.STONE, [T.CRYSTAL]: T.STONE, [T.SALT]: T.SALT, [T.CRUST]: T.SALT };
const FRINGE = new Set([T.GRASS, T.SNOW]);
const UVS = [[0, 0], [1, 0], [1, 1], [0, 1]];

const TUFTS = { weide: ['#6fb044', '#8fb84c'], bos: ['#3f7a32', '#4f8a3a'], moeras: ['#74843e', '#8a9044'], woestijn: ['#c9b060', '#b89a50'], schaduw: ['#8a5fd0', '#5f8fb0'], ...looks('tufts') };
/** Hoe dicht het gras staat per gebied, en hoeveel riet er in het water groeit. */
const GLEAM = { schaduw: 0.25, ...looks('gleam') }; // gras dat zelf een beetje licht geeft
const LUSH = { weide: 0.34, bos: 0.24, moeras: 0.3, schaduw: 0.24, ...looks('lush') }, REED = { weide: 0.07, bos: 0.07, moeras: 0.3, woestijn: 0.07 };
// Een eiland zonder dorp heeft ook geen eigen huis en geen bouwplannen.
const NO_HOME = { owned: false, x: 1e6, z: 1e6, y: 0, inside: () => false, bare: () => false, set() {}, update() {} };
const NO_VILLAGE = { version: 0, inside: () => null, bare: () => false, set() {}, update() {} };

export class Overworld {
  constructor({ scene, lights, particles, terrain, radius = 4 }) {
    this.kind = 'world';
    this.scene = scene;
    this.group = new THREE.Group();
    this.particles = particles;
    this.terrain = terrain || new Terrain();
    this.land = this.terrain.land;
    this.name = this.land.name;
    this.main = this.land.id === HOME;
    this.posts = this.land.zones.filter((z) => OUTPOSTS[z]).map((z) => OUTPOSTS[z]);
    this.space = new Space((x, z) => this.terrain.height(x, z));
    if (this.land.float) { // zwevende eilanden: eronder is lucht, en als het vriest kun je over de wolken lopen
      this.frozen = false;
      this.space.ground = (x, z) => { const h = this.terrain.height(x, z); return h <= VOID && this.frozen ? WATER : h; };
      this.space.low = (x, z) => this.terrain.lowAt(x, z);
      this.space.none = () => (this.frozen ? WATER : VOID);
    }
    this.chunks = new Map();
    this.byChunk = new Map(); // wat er in elk stuk staat
    this.trees = [];
    this.interact = [];
    this.camps = [];
    this.lights = [];
    this.fires = [];
    this.smoke = [];
    this.moving = [];
    this.winds = [];
    this.springs = [];
    this.rides = [];
    this.domes = []; // glazen stolpen waar het droog is, ook onder water
    this.breakables = [];
    this.regrow = [];
    this.radius = radius;
    this.rng = mulberry(2026);
    this.placeAll();
    lights.statics = this.lights;
    this.lightPool = lights;
    scene.add(this.group);
    this.center = [999, 999];
    this.queue = [];
    this.fireT = 0;
  }

  // ---------- Vloer en regels ----------
  floor(x, z, y = 1e9) { return this.space.floorAt(x, z, y); }
  water(x, z) { return this.frozen ? 0 : this.terrain.depth(x, z); }
  zoneAt(x, z) { return this.terrain.zoneAt(x, z); }
  levelAt(x, z) { return this.terrain.levelAt(x, z); }
  safe(x, z) { const { town, harbour } = this.land; return Math.hypot(x, z) < town || this.posts.some((o) => Math.hypot(x - o.x, z - o.z) < 18) || Math.hypot(x - harbour.x, z - harbour.z) < 14; }
  hot(x, z, y) { return this.terrain.surface(x, z) === T.LAVA && y - this.terrain.height(x, z) < 0.25; }

  // ---------- Alles neerzetten ----------
  place(baked, x, y, z, q = 0, s = 1, tint = null) {
    const k = key(Math.floor(x / CHUNK), Math.floor(z / CHUNK));
    if (!this.byChunk.has(k)) this.byChunk.set(k, []);
    this.byChunk.get(k).push([baked, x, y, z, q, s, tint]);
  }

  plant(type, x, z, { y, q = 0, v = 0, s = 1, tint } = {}) {
    y ??= this.terrain.height(x, z);
    this.place(prop(type, v), x, y, z, q, s, tint);
    const c = SOLID[type];
    if (c) this.space.add({ x, z, r: c[0] * s, top: y + c[1] * s, bottom: y - 1 });
  }

  /** Zet een bouwwerk neer op (x, z), gedraaid in kwartslagen. */
  build(site, x, z, q = 0, o = {}) {
    const y = o.y ?? this.terrain.height(x, z), co = [1, 0, -1, 0][q], si = [0, 1, 0, -1][q];
    const at = (px, pz) => [px * co + pz * si + x, -px * si + pz * co + z];
    this.place(bake(site.parts, (b) => { for (const [w, h, cx, cy, cz, c, tex, sway] of site.crosses) b.cross(w, h, cx, cy, cz, c, tex, sway ?? 0.6); }), x, y, z, q);
    for (const c of solidsOf(site.parts, x, y, z, q)) this.space.add(c);
    for (const p of site.props) { const [px, pz] = at(p.x, p.z); this.plant(p.type, px, pz, { y: p.y === null ? undefined : y + p.y, q: p.q + q, v: p.v, s: p.s }); }
    for (const l of site.lights) { const [lx, lz] = at(l.x, l.z); const n = { ...l, x: lx, y: y + l.y, z: lz }; this.lights.push(n); if (l.fire) this.fires.push(n); }
    for (const [sx, sy, sz] of site.smoke) { const [ax, az] = at(sx, sz); this.smoke.push([ax, y + sy, az]); }
    for (const c of site.cooks) { const [cx, cz] = at(c.x, c.z); this.thing({ kind: 'kook', x: cx, y, z: cz, r: 2.9, label: 'Koken' }); }
    for (const c of site.chests) { const [cx, cz] = at(c.x, c.z); this.addChest(cx, cz, c.rot + (q * Math.PI) / 2, c.y === null ? undefined : y + c.y, o); }
    for (const m of site.moving) { const [mx, mz] = at(m.x, m.z); this.addMoving(m.kind, mx, y + (m.y || 0), mz, (q * Math.PI) / 2 + (m.rot || 0), { ...o, power: m.power, y: y + (m.y || 0), data: m }); }
    return { x, y, z, at };
  }

  thing(o) { this.interact.push(o); return o; }

  addChest(x, z, rot, y, { zone, gold } = {}) {
    y ??= this.terrain.height(x, z);
    const id = `${this.tag}k${Math.round(x)}_${Math.round(z)}`, g = chestModel(gold ? 'goud' : zone === 'schaduw' ? 'donker' : 'hout');
    g.position.set(x, y, z);
    g.rotation.y = rot;
    this.group.add(g);
    const body = this.space.add({ x, z, hw: 0.55, hd: 0.38, rot, top: y + 0.8, bottom: y - 0.5 });
    return this.thing({ kind: 'chest', id, x, y, z, r: 2.4, mesh: g, body, level: this.levelAt(x, z), zone: this.zoneAt(x, z), label: 'Open de schatkist' });
  }

  addMoving(kind, x, y, z, rot, o) {
    let g;
    if (MOVING[kind]) return MOVING[kind](this, x, y, z, rot, o?.data || {});
    if (kind === 'blades') g = blades();
    else if (kind === 'beam') g = lightBeam();
    else if (kind === 'shrine') { g = shrineOrb(); g.userData.y = y; this.thing({ kind: 'shrine', id: `${this.tag}s${Math.round(x)}_${Math.round(z)}`, x, y: y - 1, z, r: 3, mesh: g, label: 'Raak het altaar aan' }); }
    else if (kind === 'seals') { g = seals(STORY.slice(0, 6).map((k) => ZONES[k].dungeon.light)); g.userData.set([]); this.seals = g; }
    else if (kind === 'veer') return this.addSpring(x, z, o);
    else if (kind === 'stuif') return this.addPuff(x, z, y);
    else if (kind === 'baken') g = this.beacon = beacon();
    else if (kind === 'vuur') { g = this.lever = lever(); this.thing({ kind: 'vuur', id: this.land.id, x, y, z, r: 3, label: 'Steek het grote vuur aan' }); }
    else if (kind === 'horse') { const r = horseModel(); g = r.group; g.userData.tick = (dt, t) => r.animate({ t, walk: 0, move: 0, atk: 0, graze: Math.max(0, Math.sin(t * 0.4)) }); this.space.add({ x, z, r: 0.6, top: y + 1.8, bottom: y }); }
    g.position.set(x, y, z);
    g.rotation.y = rot;
    this.group.add(g);
    this.moving.push(g);
    return g;
  }

  /** Een springzwam; y is de grond eronder en power hoe hard je eruit komt (17 is ruim zeven meter). */
  addSpring(x, z, { y = this.terrain.height(x, z), power = 17 } = {}) {
    const g = springCap(), top = y + 0.55;
    g.position.set(x, y, z);
    g.rotation.y = x + z;
    this.group.add(g);
    this.moving.push(g);
    this.space.add({ x, z, r: 0.9, top, bottom: y - 0.3 });
    this.lights.push({ x, y: y + 1.1, z, color: '#ff8ac0', power: 4, range: 6 });
    this.springs.push({ x, y: top, z, r: 0.9, power, mesh: g });
    return g;
  }
  /** Een stuifzwam. Wat er gebeurt als hij barst, staat bij de gevechten van het eiland. */
  addPuff(x, z, y) { return this.addBreak('stuif', puffball(), x, z, y); }
  /** Een wekker die afloopt als je erop slaat. */
  addClock(x, z, y) { return this.addBreak('wekker', alarmClock(), x, z, y); }
  addBreak(type, mesh, x, z, y = this.terrain.height(x, z)) {
    const o = { type, x, y, z, r: 0.62, h: 1.1, mesh };
    mesh.position.set(x, y, z);
    mesh.rotation.y = x * 3;
    this.group.add(mesh);
    this.moving.push(mesh);
    this.ripe(o);
    return mesh;
  }
  /** Volgroeid: vanaf nu kun je hem weer kapotslaan. */
  ripe(o) { o.body = this.space.add({ x: o.x, z: o.z, r: 0.5, top: o.y + 0.95, bottom: o.y - 0.4 }); this.breakables.push(o); }
  /** Slaat een plant kapot. Na een tijdje groeit hij weer aan. */
  smash(o) {
    const i = this.breakables.indexOf(o);
    if (i < 0) return false;
    this.breakables.splice(i, 1);
    this.space.remove(o.body);
    o.mesh.visible = false;
    o.grow = -REGROW;
    this.regrow.push(o);
    return true;
  }
  growBack(dt, cam) {
    for (const o of [...this.regrow]) {
      if (o.grow > 0.3 && Math.hypot(o.x - cam.x, o.z - cam.z) < 1.6) continue; // niet dwars door iemand heen groeien
      o.grow = Math.min(1, o.grow + dt * (o.grow < 0 ? 1 : 0.6));
      o.mesh.visible = o.grow > 0;
      o.mesh.userData.size = Math.max(0.05, o.grow);
      if (o.grow >= 1) { this.regrow.splice(this.regrow.indexOf(o), 1); this.ripe(o); }
    }
  }
  /** Springzwammen en stuifzwammen verspreid over het land; bij elk kamp staan er een paar die je kunt laten barsten. */
  addGrowth({ veer = 0, stuif = 0, wekker = 0, stoom = 0 }) {
    const r = mulberry(515), zone = this.land.zones[0], far = (at, d) => ![...this.springs, ...this.breakables].some((s) => dist(s, at) < d);
    for (const c of this.camps) for (let i = 0, n = 0; i < 24 && n < 2; i++) {
      const a = r() * 6.283, q = c.r * (0.7 + r() * 0.6), x = c.x + Math.sin(a) * q, z = c.z + Math.cos(a) * q, y = this.terrain.height(x, z);
      if (Math.abs(y - this.terrain.height(c.x, c.z)) > 1 || !this.space.free(x, z, 0.9, y) || !far({ x, z }, 3) || this.interact.some((o) => dist(o, { x, z }) < 3)) continue;
      if (stuif) this.addPuff(x, z); else this.addClock(x, z);
      n++;
    }
    for (const [n, gap, add] of [[veer, 26, (at) => this.addSpring(at.x, at.z)], [stuif, 14, (at) => this.addPuff(at.x, at.z)], [wekker, 14, (at) => this.addClock(at.x, at.z)], [stoom, 26, (at) => CLOCKWORK.stoomgat(this, at.x, this.terrain.height(at.x, at.z), at.z, 0, {})]]) for (let i = 0, made = 0; i < n * 6 && made < n; i++) {
      const at = this.spot(zone, r);
      if (!at) break;
      if (!far(at, gap)) continue;
      add(at);
      made++;
    }
  }

  /** Het grote vuur in de vuurtoren: donker, of voor altijd aan. */
  setFire(on) {
    if (!this.beacon || this.burning === on) return;
    this.burning = on;
    this.beacon.userData.light(on);
    this.lever?.userData.pull(on);
    if (on) { const { x, y, z } = this.beacon.position; this.lights.push({ x, y, z, color: '#ffcf6a', power: 90, range: 46 }); }
  }

  /** Voor namen van kisten en altaren: over zee staat het eiland ervoor, zodat ze nooit dezelfde naam krijgen als thuis. */
  get tag() { return this.main ? '' : `${this.land.id}_`; }

  /** Het dorp met alles wat er maar één keer is: huizen, muur, prikbord, jouw huis, de brug en de Afgrond. */
  placeVillage() {
    const t = this.terrain, S = (seed) => new Site(seed);
    this.village = new Village(this);
    VILLAGE.houses.forEach((h, i) => { if (h) this.build(HOUSES[h[4]](S(i * 7 + 11), h[2], h[3]), h[0], h[1], h[5]); });
    this.build(ownHouse(S(4)), ...VILLAGE.own);
    this.home = new Home(this, ...VILLAGE.own);
    this.addBoard(...VILLAGE.board);
    {
      const [x, z, rot] = VILLAGE.stash, g = chestModel('goud'), y = t.height(x, z);
      g.position.set(x, y, z); g.rotation.y = rot;
      this.group.add(g);
      this.space.add({ x, z, hw: 0.6, hd: 0.4, rot, top: y + 0.8 });
      this.thing({ kind: 'stash', x, y, z, r: 2.4, mesh: g, label: 'Open je opslagkist' });
    }
    this.build(S(3).fire(0, 0).pot(0, 0), ...VILLAGE.cook, 0);
    this.build(mercCamp(S(5)), ...VILLAGE.mercs, 0);
    this.addWay('dorp', VILLAGE.stone[0], VILLAGE.stone[1], 'Duisterdal');
    for (let i = 0; i < 248; i++) {
      const a = (i / 248) * Math.PI * 2, x = Math.sin(a) * VILLAGE.radius, z = Math.cos(a) * VILLAGE.radius;
      if (Math.abs(x) < 5.4 || Math.abs(z) < 5.4) continue;
      this.plant('paal', x, z, { v: i, q: i });
    }
    for (const [x, z, q] of [[0, 36, 0], [0, -36, 0], [36, 0, 1], [-36, 0, 1]]) this.build(gate(S(5)), x, z, q);
    for (const [x, z, q] of [[4.4, 6, 0], [-4.4, -6, 2], [6, -4.4, 1], [-6.4, 7, 3], [4, 17, 0], [-4, 17, 2], [4, -27, 0], [-4, -27, 2], [17, 3.6, 0], [-17, 3.6, 0], [29, -3.6, 0], [-28, -3.6, 0], [4, 29, 0]]) this.lampAt(x, z, q);
    for (const [ty, x, z] of [['ton', 11.6, 4], ['krat', 12.4, 4.6], ['krat', -11, -12], ['hooibaal', 27, 20], ['struik', -26, 8], ['struik', 26, -20], ['struik', 6, 28], ['eik', -30.6, -14.8], ['berk', 28, 6], ['eik', 14, 30], ['berk', -4.6, 32.6], ['eik', -29.4, 9.6], ['berk', 24, -24], ['wegwijzer', -3.6, 30], ['wegwijzer', 30, 3.8], ['wegwijzer', -30, -3.8], ['wegwijzer', 3.8, -30]]) this.plant(ty, x, z, { v: Math.abs(x | 0) });

    this.build(bridge(S(6)), BRIDGE.x, BRIDGE.z, 0, { y: BRIDGE.y - 0.12 });
    {
      const p = this.build(abyss(S(8)), ABYSS.x, ABYSS.z, 0);
      const m = portal('#8a5aff', 5.4, 5.4);
      m.rotation.x = -Math.PI / 2;
      m.position.set(p.x, p.y + 0.3, p.z);
      this.group.add(m);
      this.thing({ kind: 'abyss', x: p.x, y: p.y, z: p.z, r: 4.6, label: 'Daal af in de Afgrond' });
    }
  }

  addBoard(x, z) {
    this.build(board(new Site(2)), x, z, 0);
    this.thing({ kind: 'board', x, y: this.terrain.height(x, z), z: z + 0.4, r: 2.6, label: 'Lees het prikbord' });
  }

  placeAll() {
    const t = this.terrain, S = (seed) => new Site(seed), { land } = this, POIS = land.pois;
    if (this.main) this.placeVillage(); else { this.home = NO_HOME; this.village = NO_VILLAGE; }

    // Kampen met een reissteen en kerkeringangen
    for (const o of this.posts) {
      const z = o.zone, p = this.build(outpost(S(z.length * 31), z), o.x, o.z, 0, { zone: z });
      o.npcAt = p.at(4.6, 5.2);
      this.addWay(z, ...p.at(-3.6, -7.6), o.name);
      if (!this.main) this.addBoard(...p.at(0.8, -7.8)); // over zee heeft elk kamp zijn eigen prikbord
    }
    for (const z of land.zones) {
      const d = ZONES[z].dungeon, s = ENTRANCES[d.theme](S(z.length * 17 + 3));
      // De ingang kijkt naar het dorp, want daar komt de weg vandaan.
      const q = d.q ?? (Math.abs(d.x) > Math.abs(d.z) ? (d.x > 0 ? 3 : 1) : d.z > 0 ? 2 : 0);
      const p = this.build(s, d.x, d.z, q, { zone: z }), m = portal(d.light), [fx, fz] = p.at(0, 1.6);
      m.position.set(p.x, p.y + 1.8, p.z);
      m.rotation.y = (q * Math.PI) / 2;
      this.group.add(m);
      this.lights.push({ x: fx, y: p.y + 2, z: fz, color: d.light, power: 22, range: 13 });
      this.space.add({ x: p.x, z: p.z, hw: 1.3, hd: 0.25, rot: (q * Math.PI) / 2, top: p.y + 3.6, bottom: p.y });
      d.door = { x: p.at(0, 3.4)[0], z: p.at(0, 3.4)[1], yaw: (q * Math.PI) / 2 };
      this.thing({ kind: 'dungeon', zone: z, x: fx, y: p.y, z: fz, r: 2.8, mesh: m, label: `Betreed ${d.name}` });
    }

    // Bezienswaardigheden
    let rune = 0;
    POIS.forEach((p, i) => {
      const zone = this.zoneAt(p.x, p.z), s = S(i * 53 + 17), q = p.type === 'dock' ? 2 : p.q ?? Math.floor(this.rng() * 4);
      SITES[p.type](s, zone, p.dead);
      const lvl = this.levelAt(p.x, p.z);
      const b = this.build(s, p.x, p.z, p.type === 'pyramid' || p.type === 'oasis' ? 0 : q, { zone, y: p.type === 'oasis' ? 0.5 : p.y, gold: p.type === 'pyramid' });
      Object.assign(p, { zone, at: b.at, base: b.y });
      if (p.rune) { const [x, z] = b.at(p.r > 12 ? 13 : p.r * 0.86, p.r > 12 ? 19 : p.r * 0.86); this.addRune(this.main ? rune : `${land.id}${rune}`, x, z); rune++; }
      if (p.mobs) this.camps.push({ x: p.x, z: p.z, r: Math.max(5, p.r * 0.8), zone, level: lvl, n: p.mobs, name: p.name, wait: 0 });
    });
    this.runeCount = rune;
    const quay = placeHarbour(this);
    if (this.main) this.vuren = new Vuren(this, quay);
    if (land.bridges) placeBridges(this);
    if (land.deep) undersea(this);

    // Losse schatkisten op afgelegen plekken
    for (let i = 0, made = 0; i < 600 && made < land.chests; i++) {
      const a = this.rng() * 6.283, r = this.main ? 118 + this.rng() * 196 : 20 + this.rng() * (land.shore - 40), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!this.clear(x, z, 3) || t.depth(x, z) > 0 || POIS.some((p) => dist(p, { x, z }) < 34) || this.interact.some((c) => c.kind === 'chest' && dist(c, { x, z }) < 46)) continue;
      this.addChest(x, z, this.rng() * 6, undefined, {});
      made++;
    }
    for (const w of land.winds) this.addWind(...w);
    for (const m of land.marks || []) this.addMarks(...m);
    this.scatter();
    this.addHerbs();
    if (land.grows) this.addGrowth(land.grows);
  }

  /** Palen met een lampje erop, om en om links en rechts van een lijn. */
  addMarks(x0, z0, x1, z1) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 7);
    for (let i = 0; i <= n; i++) {
      const s = (i % 2 ? 2.7 : -2.7) / L, x = lerp(x0, x1, i / n) + (z1 - z0) * s, z = lerp(z0, z1, i / n) - (x1 - x0) * s, y = this.terrain.height(x, z);
      if (this.interact.some((o) => dist(o, { x, z }) < 2.4) || !this.space.free(x, z, 0.3, y)) continue;
      this.plant('baak', x, z, { y, v: i });
      this.lights.push({ x, y: y + 2.5, z, color: i % 2 ? '#ffc8e0' : '#c8e8ff', power: 5, range: 9 });
    }
  }

  lampAt(x, z, q) { this.plant('lantaarn', x, z, { q }); const a = (q * Math.PI) / 2; this.lights.push({ x: x + 0.4 * Math.cos(a), y: this.terrain.height(x, z) + 1.95, z: z - 0.4 * Math.sin(a), color: '#ffcf7a', power: 15, range: 13 }); }

  addWay(id, x, z, name) {
    const y = this.terrain.height(x, z), g = wayStone();
    g.position.set(x, y, z);
    this.group.add(g);
    this.moving.push(g);
    this.space.add({ x, z, r: 0.75, top: y + 3, bottom: y });
    this.lights.push({ x, y: y + 3.7, z, color: '#5fb8ff', power: 12, range: 11 });
    this.thing({ kind: 'way', id, x, y, z, r: 2.8, name, label: 'Gebruik de reissteen' });
  }

  /** Warme lucht op de dichtstbijzijnde vrije, vlakke plek, met een windmolentje ernaast. */
  addWind(id, name, x0, z0, high) {
    const t = this.terrain, r = 3.2;
    for (let i = 0; i < 900; i++) {
      const a = i * 2.4, q = Math.sqrt(i) * 1.5, x = Math.round(x0 + Math.sin(a) * q) + 0.5, z = Math.round(z0 + Math.cos(a) * q) + 0.5, y = t.height(x, z);
      if (!this.clear(x, z, 4) || this.interact.some((o) => dist(o, { x, z }) < 9)) continue;
      let ok = true;
      for (let k = 0; k < 24 && ok; k++) { const b = k * 0.785, d = 1.8 * (1 + (k >> 3)), px = x + Math.sin(b) * d, pz = z + Math.cos(b) * d; ok = Math.abs(t.height(px, pz) - y) < 0.6 && t.depth(px, pz) <= 0 && t.surface(px, pz) !== T.LAVA; }
      if (!ok) continue;
      const home = Math.atan2(-x, -z), sx = x + Math.sin(home) * (r + 1.3), sz = z + Math.cos(home) * (r + 1.3), sy = t.height(sx, sz), m = pinwheel(), c = windColumn(r, high);
      m.position.set(sx, sy, sz);
      m.rotation.y = home;
      c.position.set(x, y, z);
      this.group.add(m, c);
      this.moving.push(m, c);
      this.space.add({ x: sx, z: sz, r: 0.4, top: sy + 2.8, bottom: sy });
      const w = { id, name, x, y, z, r, high };
      w.stone = this.thing({ kind: 'wind', id, x: sx, y: sy, z: sz, r: 2.6, wind: w, label: `Vlieg ${name}` });
      this.winds.push(w);
      return;
    }
  }
  windAt(x, y, z) { return this.winds.find((w) => Math.hypot(x - w.x, z - w.z) < w.r && y < w.y + w.high + 3) || null; }

  /** Alles waar je vanaf het dorp te voet kunt komen, op een raster van 2 bij 2 meter. */
  onFoot() {
    if (this.land.float) return (x, z) => this.terrain.height(x, z) > VOID && !this.land.apart?.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
    const t = this.terrain, { size: SIZE, half: HALF } = t, N = SIZE / 2, h = new Float32Array(N * N), seen = new Uint8Array(N * N), at = (x, z) => Math.floor((z + HALF) / 2) * N + Math.floor((x + HALF) / 2), queue = [at(...this.land.start)];
    for (let k = 0; k < N * N; k++) { const x = (k % N) * 2 - HALF + 1, z = Math.floor(k / N) * 2 - HALF + 1; h[k] = Math.hypot(x, z) > t.edge - 6 || t.surface(x, z) === T.LAVA ? 99 : t.height(x, z); }
    seen[queue[0]] = 1;
    for (const a of queue) for (const d of [1, -1, N, -N]) { const b = a + d; if (b >= 0 && b < N * N && !seen[b] && Math.abs(h[b] - h[a]) < 1.05) { seen[b] = 1; queue.push(b); } }
    return (x, z) => !!seen[at(x, z)];
  }

  /** Een vlakke, vrije plek in een gebied waar je te voet kunt komen; r geeft toevalsgetallen. */
  spot(zone, r) {
    const t = this.terrain, near = (this.foot ||= this.onFoot());
    for (let i = 0; i < 4000; i++) {
      const a = r() * 6.283, q = this.main ? 46 + r() * 260 : r() * (this.land.shore - 16), x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (t.zoneAt(x, z) !== zone || !near(x, z) || (this.main && dist(VOLCANO, { x, z }) < VOLCANO.r) || !this.clear(x, z, 1.5) || t.depth(x, z) > 0 || t.surface(x, z) === T.LAVA || this.interact.some((o) => dist(o, { x, z }) < 15)) continue;
      const y = t.height(x, z);
      if (Math.abs(t.height(x + 1, z) - y) > 0.6 || Math.abs(t.height(x, z + 1) - y) > 0.6 || !this.space.free(x, z, 0.7, y)) continue;
      return { x, y, z };
    }
    return null;
  }
  /** Geurkruid: tien plantjes per gebied. */
  addHerbs() {
    const r = mulberry(77);
    for (const zone of this.land.zones) for (let i = 0; i < 10; i++) {
      const at = this.spot(zone, r), m = herbModel();
      if (!at) break;
      m.position.set(at.x, at.y, at.z);
      m.rotation.y = r() * 6;
      this.group.add(m);
      this.thing({ kind: 'kruid', id: `g${zone}${i}`, ...at, r: 2.4, mesh: m, label: 'Pluk het geurkruid' });
    }
  }
  /** Het kruis van je schatkaart. */
  addCross(x, z) {
    const y = this.terrain.height(x, z), mesh = crossMark(), light = { x, y: y + 1.2, z, color: '#ff6a4a', power: 3, range: 6 };
    mesh.position.set(x, y, z);
    mesh.rotation.y = Math.atan2(-x, -z);
    this.group.add(mesh);
    this.lights.push(light);
    return this.thing({ kind: 'schat', x, y, z, r: 3.2, mesh, light, label: 'Graaf de schat op' });
  }
  /** De kist die je opgraaft; zij hoort bij geen vaste plek en verdwijnt weer. */
  addTreasure(x, z, zone) {
    const y = this.terrain.height(x, z), mesh = chestModel('goud');
    mesh.position.set(x, y, z);
    mesh.rotation.y = Math.atan2(-x, -z);
    this.group.add(mesh);
    return this.thing({ kind: 'leeg', x, y, z, r: 0, mesh, level: this.levelAt(x, z), zone, big: true, label: '' });
  }

  addRune(id, x, z) {
    const y = this.terrain.height(x, z), g = runeStone();
    g.position.set(x, y, z);
    g.rotation.y = Math.atan2(-x, -z);
    this.group.add(g);
    this.moving.push(g);
    this.space.add({ x, z, hw: 0.6, hd: 0.3, rot: g.rotation.y, top: y + 2.3, bottom: y });
    this.lights.push({ x, y: y + 2.9, z, color: '#7affe8', power: 8, range: 8 });
    this.thing({ kind: 'rune', id, x, y, z, r: 2.4, mesh: g, label: 'Raak de runensteen aan' });
  }

  /** Tijdelijk portaal, bijvoorbeeld de weg terug na een stadsportaal. */
  addPortal(x, z, yaw, color, label, kind = 'back') {
    const y = this.terrain.height(x, z), mesh = portal(color, 2.2, 3), light = { x, y: y + 1.6, z, color, power: 14, range: 10 };
    mesh.position.set(x, y + 1.6, z);
    mesh.rotation.y = yaw;
    this.group.add(mesh);
    this.lights.push(light);
    return this.thing({ kind, x, y, z, r: 2.4, mesh, light, label });
  }
  removeThing(o) {
    this.group.remove(o.mesh);
    dispose(o.mesh);
    for (const [list, v] of [[this.lights, o.light], [this.interact, o]]) { const i = list.indexOf(v); if (i >= 0) list.splice(i, 1); }
  }

  /** Vrij van wegen, bouwwerken en vlakke plekken? */
  clear(x, z, pad) {
    const t = this.terrain, { land } = this;
    if (land.town && Math.hypot(x, z) < land.town + 1 + pad) return false;
    for (const [a, b] of [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]]) { const i = t.idx(x + a, z + b); if (i < 0 || t.road[i] > 0.86) return false; }
    if (this.posts.some((o) => Math.hypot(x - o.x, z - o.z) < 16 + pad) || Math.hypot(x - land.harbour.x, z - land.harbour.z) < 11 + pad || land.zones.some((s) => Math.hypot(x - ZONES[s].dungeon.x, z - ZONES[s].dungeon.z) < 10 + pad)) return false;
    if ((this.main && Math.hypot(x - ABYSS.x, z - ABYSS.z) < 9 + pad) || this.winds.some((w) => Math.hypot(x - w.x, z - w.z) < 6 + pad)) return false;
    return !land.pois.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 2 + pad);
  }

  scatter() {
    const t = this.terrain, r = this.rng, { size: SIZE, half: HALF } = t;
    for (let j = 0; j < SIZE / 4; j++) for (let i = 0; i < SIZE / 4; i++) {
      const x = i * 4 - HALF + 0.6 + r() * 2.8, z = j * 4 - HALF + 0.6 + r() * 2.8, a = r(), b = r(), v = Math.floor(r() * 4), s = 0.8 + r() * 0.45;
      if (Math.hypot(x, z) > t.edge - 4) continue;
      const k = t.idx(x, z), y = t.h[k];
      if ((y < WATER && !t.deep) || t.surf[k] === T.LAVA || t.surf[k] === T.ICE) continue;
      const zone = ZONE_IDS[t.zone[k]], wild = FLORA[zone], f = t.deep && y > WATER - 1.2 ? wild.dry : wild;
      const wood = noise(x * 0.028, z * 0.028, 131), dens = f.density * (zone === 'bos' || f.thick ? 0.45 + wood * 1.1 : wood > 0.52 ? 2.1 : 0.45);
      const isTree = a < dens;
      if (!isTree && a > dens + f.smallDensity) continue;
      const type = weighted(isTree ? f.trees : f.small, () => b);
      if (type === 'palm' && y > 3) continue;
      if (!this.clear(x, z, isTree ? 1.2 : 0.4)) continue;
      if (Math.abs(t.height(x + 1, z) - y) > 0.6 || Math.abs(t.height(x, z + 1) - y) > 0.6) continue;
      const wall = (dx, dz) => t.height(x + dx, z + dz) > y + 2;
      if ((wall(2.5, 0) && wall(-2.5, 0)) || (wall(0, 2.5) && wall(0, -2.5))) continue; // een smalle kloof blijft vrij
      const g = 0.86 + hash(i, j, 137) * 0.26;
      this.plant(type, x, z, { y, q: type === 'waaiden' ? 0 : Math.floor(hash(i, j, 138) * 4), v, s: isTree ? s * (zone === 'bos' ? 1.15 : 1) : s, tint: [g * (0.95 + hash(i, j, 139) * 0.1), g, g * 0.96] });
      if (isTree && type !== 'cactus') this.trees.push([x, y, z, type, s]);
    }
  }

  // ---------- Tekenen ----------
  /** Kleur van een blok, met zachte vlekken en een beetje toeval. */
  color(k, x, z, surf, out) {
    const [a, b] = PAL[this.terrain.zone[k]][surf], n = clamp(noise(x * 0.07, z * 0.07, 141) * 1.6 - 0.3, 0, 1), j = 0.95 + hash(x | 0, z | 0, 143) * 0.1;
    out[0] = lerp(a[0], b[0], n) * j; out[1] = lerp(a[1], b[1], n) * j; out[2] = lerp(a[2], b[2], n) * j;
    return out;
  }

  /** Waar is de zijkant van een blok van gemaakt? */
  sideOf(s) { return this.land.side?.[s] ?? SIDE[s] ?? s; }

  /** Bouwt één stuk landschap in kleine stapjes, zodat het beeld niet hapert. */
  *chunkJob(ci, cj) {
    const t = this.terrain, { h, low, size: SIZE, half: HALF } = t, b = new Builder(), grass = new Builder(), l = b.s, c = [0, 0, 0], sc = [0, 0, 0], ao = [1, 1, 1, 1], rock = this.land.rock ?? T.STONE;
    const push = (x, y, z, nx, ny, nz, r, g, bl, u, v, tex) => { l.pos.push(x, y, z); l.norm.push(nx, ny, nz); l.col.push(r, g, bl); l.uv.push(u, v); l.mat.push(tex, 0, 0); };
    for (let j = 0; j < CHUNK; j++) {
      for (let i = 0; i < CHUNK; i++) {
        const x = ci * CHUNK + i, z = cj * CHUNK + j, gi = x + HALF, gj = z + HALF;
        if (gi < 1 || gj < 1 || gi >= SIZE - 1 || gj >= SIZE - 1) continue;
        const k = gj * SIZE + gi, y = h[k], s = t.surf[k];
        if (y <= -6 && !t.deep) continue;
        this.color(k, x, z, s, c);
        const n = h[k - SIZE], S = h[k + SIZE], w = h[k - 1], e = h[k + 1];
        // Hoeken donkerder als er een hoger blok naast staat
        const up = (v) => (v > y + 0.1 ? (v > y + 0.9 ? 0.2 : 0.13) : 0);
        const N = up(n), O = up(S), W = up(w), E = up(e);
        ao[0] = 1 - W - O - up(h[k + SIZE - 1]) * 0.7; ao[1] = 1 - E - O - up(h[k + SIZE + 1]) * 0.7; ao[2] = 1 - E - N - up(h[k - SIZE + 1]) * 0.7; ao[3] = 1 - W - N - up(h[k - SIZE - 1]) * 0.7;
        const rot = s === T.SANDSTONE || s === T.COBBLE || s === T.SAND || s === T.BRICK ? 0 : Math.floor(hash(x, z, 145) * 4), i0 = l.size;
        for (let q = 0; q < 4; q++) {
          const uv = UVS[(q + rot) % 4], f = ao[q];
          push(x + (q === 1 || q === 2 ? 1 : 0), y, z + (q < 2 ? 1 : 0), 0, 1, 0, c[0] * f, c[1] * f, c[2] * f, uv[0], uv[1], s);
        }
        if (ao[0] + ao[2] > ao[1] + ao[3]) l.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); else l.idx.push(i0 + 1, i0 + 2, i0 + 3, i0 + 1, i0 + 3, i0);
        const side = this.sideOf(s), fringe = FRINGE.has(s);
        const wallQ = (hn, ax, az, bx, bz, nx, nz, kn) => {
          if (low) hn = Math.max(hn, low[k]); // een zwevend eiland houdt vanonder op
          if (hn >= y && !(low && h[kn] > VOID && low[kn] > low[k])) return;
          this.color(k, x, z, side, sc);
          let top = y;
          const quad = (y1, y0, col, tex, d0, d1) => {
            const m = l.size, r0 = d0, r1 = d1;
            push(ax, y0, az, nx, 0, nz, col[0] * r0, col[1] * r0, col[2] * r0, 0, y0, tex);
            push(bx, y0, bz, nx, 0, nz, col[0] * r0, col[1] * r0, col[2] * r0, 1, y0, tex);
            push(bx, y1, bz, nx, 0, nz, col[0] * r1, col[1] * r1, col[2] * r1, 1, y1, tex);
            push(ax, y1, az, nx, 0, nz, col[0] * r1, col[1] * r1, col[2] * r1, 0, y1, tex);
            l.idx.push(m, m + 1, m + 2, m, m + 2, m + 3);
          };
          if (low) { // eerst aarde, daaronder rots, en onderaan steekt het ene blok verder uit dan het andere
            const rc = this.color(k, x, z, rock, [0, 0, 0]), part = (a, z0) => { const cut = y - 1.5 - hash(x, z, 161); if (a > cut) quad(a, Math.max(z0, cut), sc, side, 0.8, 0.92); if (z0 < cut) quad(Math.min(a, cut), z0, rc, rock, 0.5, 0.78); };
            if (hn < y) { if (fringe) { quad(y, y - 0.1875, c, s, 0.92, 0.95); top = y - 0.1875; } part(top, hn); }
            if (h[kn] > VOID && low[kn] > low[k]) part(Math.min(low[kn], y), low[k]);
            return;
          }
          if (fringe) { quad(y, y - 0.1875, c, s, 0.92, 0.95); top = y - 0.1875; }
          quad(top, hn, sc, side, 0.72, fringe ? 0.86 : 0.95);
        };
        wallQ(e, x + 1, z + 1, x + 1, z, 1, 0, k + 1);
        wallQ(w, x, z, x, z + 1, -1, 0, k - 1);
        wallQ(S, x, z + 1, x + 1, z + 1, 0, 1, k + SIZE);
        wallQ(n, x + 1, z, x, z, 0, -1, k - SIZE);
        if (low) { // de onderkant
          const m = l.size, f = 0.44, d = low[k];
          this.color(k, x, z, rock, sc);
          push(x, d, z, 0, -1, 0, sc[0] * f, sc[1] * f, sc[2] * f, 0, 0, rock); push(x + 1, d, z, 0, -1, 0, sc[0] * f, sc[1] * f, sc[2] * f, 1, 0, rock);
          push(x + 1, d, z + 1, 0, -1, 0, sc[0] * f, sc[1] * f, sc[2] * f, 1, 1, rock); push(x, d, z + 1, 0, -1, 0, sc[0] * f, sc[1] * f, sc[2] * f, 0, 1, rock);
          l.idx.push(m, m + 1, m + 2, m, m + 2, m + 3);
        }
        this.decor(grass, k, x, y, z, s, c);
      }
      if (j % 4 === 3) yield;
    }
    let count = 0;
    for (const [m, x, y, z, q, s, tint] of this.byChunk.get(key(ci, cj)) || []) { b.add(m, x, y, z, q, s, tint); if (++count % 6 === 0) yield; }
    const g = new THREE.Group();
    for (const [src, kk, mat, cast] of [[b, 's', solid, true], [b, 'f', foliage, true], [grass, 'f', foliage, false]]) {
      const geo = src.geometry(kk);
      if (!geo) continue;
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = cast;
      m.receiveShadow = true;
      if (src === grass) { g.userData.grass = m; m.layers.set(PLAIN); } // gras telt niet mee in een spiegelbeeld, dat scheelt veel werk
      g.add(m);
      yield;
    }
    g.userData.at = [ci, cj];
    this.chunks.set(key(ci, cj), g);
    this.group.add(g);
  }

  /** Gras, bloemen, varens en riet. */
  decor(b, k, x, y, z, s, c) {
    const zone = ZONE_IDS[this.terrain.zone[k]], a = hash(x, z, 151), px = x + 0.25 + hash(x, z, 152) * 0.5, pz = z + 0.25 + hash(x, z, 153) * 0.5, v = hash(x, z, 154);
    if (this.terrain.road[k] > 0.94 || (this.main && Math.hypot(x, z) < 11) || this.home.bare(px, pz) || this.village.bare(px, pz)) return;
    if (y < WATER && !this.terrain.deep) { if (y > -1.1 && a < REED[zone]) b.cross(1.1, 1.5 + v * 0.5, px, y, pz, zone === 'moeras' ? '#a8b058' : '#b8c870', T.REED, 0.8); return; }
    if (s === T.GRASS) {
      const flowers = noise(x * 0.06, z * 0.06, 155);
      if (zone === 'weide' && flowers > 0.56 && a < 0.12) { b.cross(0.9, 0.9, px, y, pz, '#ffffff', [T.POPPY, T.DAISY, T.BELL][Math.floor(noise(x * 0.03, z * 0.03, 156) * 2.99)], 0.7); return; }
      if (a < (LUSH[zone] ?? 0.1)) {
        if (zone === 'bos' && v < 0.4) b.cross(1.4, 0.8 + v, px, y, pz, '#5fa048', T.FERN, 0.6);
        else b.cross(1.1, 0.45 + v * 0.5, px, y, pz, TUFTS[zone]?.[v > 0.5 ? 1 : 0] || '#6fb044', T.TUFT, 0.8, GLEAM[zone] || 0);
      }
    } else if (s === T.SAND && zone === 'woestijn' && a < 0.012) b.cross(1, 0.6, px, y, pz, '#c9b060', T.TUFT, 0.8);
  }

  /** Grof eiland voor de verte: blokken van 4 × 4, met een blokje per boom. */
  buildFar() {
    if (this.land.float) return this.farFloat();
    const t = this.terrain, { size: SIZE, half: HALF } = t, Q = 4, N = SIZE / Q, SEC = this.main ? 6 : 4, c = [0, 0, 0], hs = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let m = 99; for (let b = 0; b < Q; b++) for (let a = 0; a < Q; a++) m = Math.min(m, t.h[(j * Q + b) * SIZE + i * Q + a]); hs[j * N + i] = m; }
    this.farGroup = new THREE.Group();
    const secs = Array.from({ length: SEC * SEC }, () => new Builder()), per = N / SEC;
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const y = hs[j * N + i];
      if (y < (t.deep ? t.deep + 1 : -3)) continue;
      const k = (j * Q + 2) * SIZE + i * Q + 2, x = i * Q - HALF, z = j * Q - HALF, s = this.land.distant?.[t.surf[k]] ?? t.surf[k], S = this.sideOf(s), b = secs[Math.floor(j / per) * SEC + Math.floor(i / per)], l = b.s;
      this.color(k, x, z, s, c);
      const glow = s === T.LAVA ? 0.5 : 0, col = [c[0], c[1], c[2]];
      b.quad(l, [[x, y, z + Q], [x + Q, y, z + Q], [x + Q, y, z], [x, y, z]], [0, 1, 0], [col, col, col, col], [[0, 0], [4, 0], [4, 4], [0, 4]], s, glow);
      this.color(k, x, z, S, c);
      const sd = [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8];
      for (const [d, p, n] of [[1, [[x + Q, z + Q], [x + Q, z]], [1, 0, 0]], [-1, [[x, z], [x, z + Q]], [-1, 0, 0]], [N, [[x, z + Q], [x + Q, z + Q]], [0, 0, 1]], [-N, [[x + Q, z], [x, z]], [0, 0, -1]]]) {
        const o = Math.max(t.deep || -6, hs[j * N + i + d]);
        if (o < y) b.quad(l, [[p[0][0], o, p[0][1]], [p[1][0], o, p[1][1]], [p[1][0], y, p[1][1]], [p[0][0], y, p[0][1]]], n, [sd, sd, sd, sd], [[0, o], [4, o], [4, y], [0, y]], S);
      }
    }
    this.farTrees(secs, per);
    for (const b of secs) { const g = b.geometry(); if (g) { const m = new THREE.Mesh(g, far); m.matrixAutoUpdate = false; this.farGroup.add(m); } }
    this.group.add(this.farGroup);
  }
  /** Zwevende eilanden in de verte: ook van onderen, want je kijkt er vaak tegenaan. */
  farFloat() {
    const t = this.terrain, { size: SIZE, half: HALF } = t, Q = 4, N = SIZE / Q, SEC = 4, c = [0, 0, 0], hs = new Float32Array(N * N).fill(VOID), ls = new Float32Array(N * N).fill(VOID), rock = this.land.rock ?? T.STONE, per = N / SEC;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let n = 0, top = 99, low = 0;
      for (let b = 0; b < Q; b++) for (let a = 0; a < Q; a++) { const k = (j * Q + b) * SIZE + i * Q + a; if (t.h[k] > VOID) { n++; top = Math.min(top, t.h[k]); low += t.low[k]; } }
      if (n >= 8) { hs[j * N + i] = top; ls[j * N + i] = Math.min(top - 1, Math.round((low / n) * 2) / 2); }
    }
    this.farGroup = new THREE.Group();
    const secs = Array.from({ length: SEC * SEC }, () => new Builder());
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const o = j * N + i, y = hs[o], d = ls[o];
      if (y <= VOID) continue;
      const k = (j * Q + 2) * SIZE + i * Q + 2, x = i * Q - HALF, z = j * Q - HALF, s = t.surf[k], b = secs[Math.floor(j / per) * SEC + Math.floor(i / per)], l = b.s;
      this.color(k, x, z, s, c);
      const col = [...c], rc = [...this.color(k, x, z, rock, c)], dim = (f) => rc.map((v) => v * f), up = dim(0.44), sd = dim(0.66);
      b.quad(l, [[x, y, z + Q], [x + Q, y, z + Q], [x + Q, y, z], [x, y, z]], [0, 1, 0], [col, col, col, col], [[0, 0], [4, 0], [4, 4], [0, 4]], s);
      b.quad(l, [[x, d, z], [x + Q, d, z], [x + Q, d, z + Q], [x, d, z + Q]], [0, -1, 0], [up, up, up, up], [[0, 0], [4, 0], [4, 4], [0, 4]], rock);
      for (const [dn, p, n] of [[1, [[x + Q, z + Q], [x + Q, z]], [1, 0, 0]], [-1, [[x, z], [x, z + Q]], [-1, 0, 0]], [N, [[x, z + Q], [x + Q, z + Q]], [0, 0, 1]], [-N, [[x + Q, z], [x, z]], [0, 0, -1]]]) {
        const wall = (y1, y0) => b.quad(l, [[p[0][0], y0, p[0][1]], [p[1][0], y0, p[1][1]], [p[1][0], y1, p[1][1]], [p[0][0], y1, p[0][1]]], n, [sd, sd, sd, sd], [[0, y0], [4, y0], [4, y1], [0, y1]], rock), hn = Math.max(hs[o + dn], d);
        if (hn < y) wall(y, hn);
        if (hs[o + dn] > VOID && ls[o + dn] > d) wall(Math.min(ls[o + dn], y), d);
      }
    }
    this.farTrees(secs, per);
    for (const b of secs) { const g = b.geometry(); if (g) { const m = new THREE.Mesh(g, far); m.matrixAutoUpdate = false; this.farGroup.add(m); } }
    this.group.add(this.farGroup);
  }
  /** Een blokje per boom, voor in de verte. */
  farTrees(secs, per) {
    const { half: HALF } = this.terrain, Q = 4, SEC = Math.sqrt(secs.length);
    const TC = { eik: ['#4f8f34', 3, 3], berk: ['#8fae45', 2, 3], den: ['#33682f', 2, 5], sneeuwden: ['#c8dcdc', 2, 5], donkereik: ['#2f6a30', 4, 4], wilg: ['#627a38', 3.6, 3], palm: ['#5fa040', 2, 1], dood: ['#5a4c3c', 0.6, 3], verkoold: ['#2a2222', 0.6, 3], duister: ['#3a2f4e', 0.6, 3], gloeipaddo: ['#6a5ac0', 1.4, 1], ...Object.assign({}, ...Object.values(looks('far'))) };
    for (const [x, y, z, type, s] of this.trees) {
      const [col, w, hh, up = type === 'palm' ? 4.5 : 1.6] = TC[type] || TC.eik, i = Math.floor((x + HALF) / Q), j = Math.floor((z + HALF) / Q);
      secs[Math.floor(j / per) * SEC + Math.floor(i / per)]?.box([w * s, hh * s, w * s, x, y + (up + hh / 2) * s, z, col, T.GRASS, { skip: 'bottom' }]);
    }
  }

  setRadius(r) { if (r !== this.radius) { this.radius = r; this.center = [999, 999]; } }

  /** Bepaalt welke stukken nodig zijn en ruimt de rest op. */
  focus(x, z) {
    const ci = Math.floor(x / CHUNK), cj = Math.floor(z / CHUNK), R = this.radius;
    if (ci === this.center[0] && cj === this.center[1]) return;
    this.center = [ci, cj];
    for (const [k, g] of this.chunks) if (Math.max(Math.abs(g.userData.at[0] - ci), Math.abs(g.userData.at[1] - cj)) > R + 1) { this.group.remove(g); dispose(g); this.chunks.delete(k); }
    this.queue = [];
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (!this.chunks.has(key(ci + a, cj + b)) && Math.hypot((ci + a) * CHUNK, (cj + b) * CHUNK) < this.terrain.half + 40) this.queue.push([ci + a, cj + b, Math.hypot(a, b)]);
    this.queue.sort((p, q) => q[2] - p[2]);
    this.updateHole();
  }

  /** Het gat in de grove kaart: precies het deel dat al in detail te zien is. */
  updateHole() {
    const [ci, cj] = this.center;
    let r = this.radius + 0.5;
    for (const [a, b] of this.queue.concat(this.jobAt ? [this.jobAt] : [])) r = Math.min(r, Math.max(Math.abs(a - ci), Math.abs(b - cj)) - 0.5);
    if (r < 0) shared.uHole.value.set(0, 0, 0, 0);
    else shared.uHole.value.set((ci - r + 0.5) * CHUNK, (cj - r + 0.5) * CHUNK, (ci + r + 0.5) * CHUNK, (cj + r + 0.5) * CHUNK);
  }

  /** Werkt de rij met stukken af, hooguit `ms` milliseconden. */
  work(ms) {
    if (!this.job && !this.queue.length) return false;
    const end = performance.now() + ms;
    do {
      if (!this.job) {
        const n = this.queue.pop();
        if (!n) break;
        if (this.chunks.has(key(n[0], n[1]))) continue;
        this.jobAt = n;
        this.job = this.chunkJob(n[0], n[1]);
      }
      if (this.job.next().done) { this.job = this.jobAt = null; this.updateHole(); }
    } while (performance.now() < end);
    return !!this.job || this.queue.length > 0;
  }

  get loading() { return (this.queue.length + (this.job ? 1 : 0)) / (2 * this.radius + 1) ** 2; }

  update(dt, t, cam, night) {
    this.eye = cam;
    this.focus(cam.x, cam.z);
    this.work(this.queue.length > 30 ? 5 : 2.6);
    const near = this.grassRange ?? 58;
    for (const g of this.chunks.values()) if (g.userData.grass) { const [a, b] = g.userData.at; g.userData.grass.visible = Math.hypot((a + 0.5) * CHUNK - cam.x, (b + 0.5) * CHUNK - cam.z) < near; }
    for (const m of this.moving) if (Math.abs(m.position.x - cam.x) + Math.abs(m.position.z - cam.z) < 190) m.userData.tick?.(dt, t, night);
    for (const o of this.interact) if (o.mesh?.userData.lid) o.mesh.userData.tick(dt);
    if (this.regrow.length) this.growBack(dt, cam);
    this.vuren?.tick(dt, t, night, cam);
    this.home.update(dt, t, cam);
    this.village.update(dt, t, cam);
    // Vlammen en rook in de buurt
    this.fireT -= dt;
    if (this.fireT > 0) return;
    this.fireT = 0.09;
    for (const f of this.fires) {
      const d = Math.abs(f.x - cam.x) + Math.abs(f.z - cam.z);
      if (d < 34) this.particles.burst(f.x, f.y - 0.1, f.z, { n: 1, color: ['#ff9a2e', '#ffcf5a', '#ff5a1f'], speed: 0.4, up: 1.1, size: 0.09, life: 0.6, gravity: -1.2, glow: 2.2, spread: f.power > 18 ? 0.22 : 0.07 });
    }
    for (const [x, y, z] of this.smoke) if (Math.random() < 0.3 && Math.abs(x - cam.x) + Math.abs(z - cam.z) < 70) this.particles.burst(x, y, z, { n: 1, color: ['#c8c4bc', '#a8a49c'], speed: 0.3, up: 1, size: 0.34, life: 2.6, gravity: -0.4, spread: 0.12, glow: 0.8 });
    if (this.main && Math.abs(cam.x) + Math.abs(cam.z) < 40) { const y = this.terrain.height(0, 0) + 1.6; this.particles.burst(0, y, 0, { n: 3, color: ['#bfe8ff', '#8fd0f0', '#ffffff'], speed: 1.5, up: 2.2, size: 0.09, life: 0.9, gravity: 7, spread: 0.6, glow: 0.9 }); }
  }

  show(on) { this.group.visible = on; }
  /** Ruimt een eiland op waar je voorlopig niet meer komt. */
  remove() {
    this.scene.remove(this.group);
    dispose(this.group);
    this.chunks.clear();
    if (!this.sea) return;
    this.scene.remove(this.sea);
    this.sea.userData.dispose();
  }
}
