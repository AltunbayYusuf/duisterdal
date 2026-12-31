// Je eigen handen, wapen, schild en paard, vlak voor de camera.
import * as THREE from 'three';
import { mesh, dispose, shade, sharedGeo } from './build.js';
import { glowing } from './material.js';
import { itemLook, weaponParts, offhandParts } from './gear.js';
import { rodParts } from './fishes.js';
import { RODS } from '../data/fish.js';
import { T } from './textures.js';
import { CLASSES } from '../data/classes.js';
import { clamp, lerp } from '../core/util.js';
import { RIDE } from '../game/player.js';
import { SWAMP_CAP, TORCH } from '../game/tricks.js';

// Houdingen: [x, y, z, draai x, draai y, draai z]. De camera kijkt langs -z, het wapen wijst omhoog.
const REST = {
  slash: [0.44, -0.38, -0.74, -0.62, 0.15, 0.26], smash: [0.44, -0.42, -0.76, -0.56, 0.1, 0.24], thrust: [0.38, -0.32, -0.6, -1.2, 0.1, 0.12], stab: [0.38, -0.33, -0.66, -0.75, 0.1, 0.22],
  bow: [-0.36, -0.27, -1.06, 0, -1.22, -0.5], crossbow: [0.24, -0.33, -0.56, -1.5, 0, 0.04], staff: [0.42, -0.48, -0.68, -0.68, 0.1, 0.14],
};
/** Per stijl en per klap van de reeks: uithalen en doorzwaaien. */
const SWING = {
  slash: [
    [[0.52, -0.12, -0.6, -0.2, -0.5, -0.9], [-0.3, -0.42, -0.72, -1.5, 0.7, 1.5]],
    [[-0.26, -0.14, -0.66, -0.5, 0.5, 1.5], [0.5, -0.42, -0.66, -1.5, -0.4, -1.1]],
    [[0.22, 0.1, -0.52, 0.7, 0, 0.15], [0.1, -0.52, -0.8, -2, 0.1, 0.2]],
  ],
  smash: [[[0.26, 0.12, -0.46, 0.9, 0, 0.1], [0.12, -0.5, -0.82, -1.9, 0.05, 0.12]]],
  thrust: [[[0.3, -0.26, -0.28, -1.42, 0.05, 0.06], [0.12, -0.24, -1.06, -1.5, 0.05, 0.04]]],
  stab: [
    [[0.36, -0.24, -0.42, -1, -0.2, -0.2], [0.08, -0.22, -0.92, -1.5, 0.15, 0.3]],
    [[-0.12, -0.2, -0.56, -0.8, 0.4, 1.3], [0.44, -0.3, -0.66, -1.3, -0.3, -1.2]],
    [[0.24, 0.06, -0.44, 0.5, 0, 0.1], [0.06, -0.34, -0.86, -1.9, 0, 0.1]],
  ],
  staff: [[[0.36, -0.34, -0.5, -0.25, 0, 0.05], [0.16, -0.36, -0.84, -1.25, 0.1, 0.12]]],
};
/** Bewegingen van de wapenvaardigheden: [moment, houding] van 0 tot 1, met rust ervoor en erna. */
const STAB = [0.1, -0.22, -0.98, -1.52, 0.1, 0.2], DRAW = [0.36, -0.26, -0.44, -1.05, -0.1, -0.1];
const MOVES = {
  zwaai: [[0.26, [0.56, -0.1, -0.66, -0.05, -0.6, -1.25]], [0.54, [-0.46, -0.3, -0.72, -1.5, 0.8, 1.75]], [0.7, [-0.46, -0.32, -0.7, -1.5, 0.8, 1.75]]],
  gooi: [[0.34, [0.34, 0.04, -0.62, 0.7, 0, -0.1]], [0.6, [0.1, -0.26, -0.98, -1.7, 0, 0.1]]],
  vang: [[0.01, [0.26, -0.14, -0.96, -0.9, 0, -0.35]], [0.3, [0.36, -0.2, -0.6, -0.3, 0, 0.1]]],
  donder: [[0.2, [0.24, -0.1, -0.86, -0.08, 0, 0.06]], [0.5, [0.24, -0.05, -0.86, 0.06, 0, 0.06]], [0.6, [0.1, -0.56, -0.82, -2, 0, 0.1]], [0.76, [0.1, -0.54, -0.8, -1.95, 0, 0.1]]],
  stoot: [[0.34, [0.36, -0.12, -0.16, -1.4, 0.05, 0.02]], [0.56, [0.12, -0.18, -1.1, -1.52, 0.05, 0.02]]],
  steken: [[0.12, STAB], [0.24, DRAW], [0.38, STAB], [0.5, DRAW], [0.64, STAB], [0.76, STAB]],
  zet: [[0.32, [0.06, -0.74, -0.86, -1.95, 0, 0]], [0.56, [0.06, -0.74, -0.86, -1.95, 0, 0]]],
};
const SCALE = 0.62; // wapens iets kleiner dan in de wereld, anders vullen ze het beeld
/** Licht dat zo dicht bij je ogen niet verblindt. */
const calm = (parts, k) => parts.map((q) => (q[8]?.glow ? [...q.slice(0, 8), { ...q[8], glow: q[8].glow * k }] : q));
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** Zweefvleugel: een stang om aan te hangen en doek in banen. */
export function wingParts(c) {
  const wood = '#7a5230', q = [[1.04, 0.03, 0.03, 0, 0, 0, wood, T.BARK], [0.035, 0.035, 1.7, 0, 0.84, 0, wood, T.BARK]];
  for (const k of [-1, 1]) {
    q.push([0.02, 1.04, 0.02, k * 0.45, 0.42, -0.26, wood, T.BARK, { r: [-0.52, 0, k * 0.07] }], [1.66, 0.035, 0.035, k * 0.82, 0.79, -0.63, wood, T.BARK, { r: [0, k * 0.1, -k * 0.09] }]);
    for (let i = 0; i < 4; i++) q.push([0.4, 0.02, 1.5 - i * 0.16, k * (0.2 + i * 0.4), 0.87 - i * 0.036, 0.1 - i * 0.02, (i % 2 ? '#efe6d0' : c), T.CLOTH, { r: [0.1, 0, -k * 0.09] }]);
  }
  return q;
}

export class View {
  constructor(stage) {
    this.stage = stage;
    this.root = new THREE.Group();
    this.right = new THREE.Group();
    this.left = new THREE.Group();
    this.weapon = new THREE.Group();
    this.off = new THREE.Group();
    this.right.add(this.weapon);
    this.left.add(this.off);
    this.weapon.scale.setScalar(SCALE);
    this.off.scale.setScalar(SCALE);
    this.root.add(this.right, this.left);
    stage.viewScene.add(this.root);
    this.sway = [0, 0];
    this.lastYaw = 0;
    this.lastPitch = 0;
    this.horse = null;
    // Lichtspoor achter de kling
    this.trail = [];
    const g = new THREE.BufferGeometry(), N = 16;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
    const idx = [];
    for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx);
    this.trailMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    this.trailMesh.frustumCulled = false;
    stage.viewScene.add(this.trailMesh);
    this.flare = new THREE.Group();
    this.flare.visible = false;
  }

  /** Bouwt handen en wapens opnieuw als je uitrusting verandert. */
  equip(p) {
    const w = p.gear.weapon, o = p.gear.offhand, key = [w && `${w.kind}${w.ilvl}${w.rarity}${w.unique}${w.set}`, o && `${o.kind}${o.ilvl}${o.rarity}${o.unique}${o.set}`, p.gear.gloves?.ilvl, p.gear.gloves?.set, p.gear.armor?.ilvl, p.cls, p.horse, p.glider].join();
    if (key === this.key) return;
    this.key = key;
    for (const g of [this.right, this.left]) for (const c of [...g.children]) if (c !== this.weapon && c !== this.off) { g.remove(c); dispose(c); }
    for (const g of [this.weapon, this.off]) { dispose(g); g.clear(); }
    this.weapon.add(this.flare);
    const skin = '#e0ac80', glove = p.gear.gloves && itemLook(p.gear.gloves), sleeve = p.gear.armor ? itemLook(p.gear.armor).color : shade(CLASSES[p.cls].color, 0.8);
    const arm = (k) => mesh([[0.115, 0.12, 0.13, 0, 0, 0, glove?.color || skin, glove ? T.CLOTH : T.SKIN], [0.12, 0.03, 0.1, 0, 0.005, -0.05, shade(glove?.color || skin, 0.85), T.SKIN], ...(glove ? [[0.14, 0.14, 0.07, 0.01 * k, -0.02, 0.09, glove.trim, T.METAL]] : []), [0.13, 0.13, 0.5, 0.03 * k, -0.1, 0.33, sleeve, T.CLOTH, { r: [0.28, 0.1 * k, 0] }]], false);
    this.right.add((this.armR = arm(1)));
    this.left.add((this.armL = arm(-1)));
    this.armR.scale.setScalar(0.76);
    this.armL.scale.setScalar(0.76);
    this.style = w ? { zwaard: 'slash', bijl: 'slash', hamer: 'smash', speer: 'thrust', dolk: 'stab', boog: 'bow', kruisboog: 'crossbow', staf: 'staff' }[w.kind] : 'stab';
    this.kind = w?.kind;
    if (w) {
      const look = itemLook(w), parts = weaponParts(w.kind, look);
      this.weapon.add(mesh(calm(this.style === 'bow' ? parts.filter((q) => q[1] !== 1.46) : parts, 0.62), false));
      this.glow = look.glow > 0.3 ? look.color : '#dfe8f8';
      this.len = { zwaard: 1.05, bijl: 0.95, hamer: 0.9, speer: 1.65, dolk: 0.55, staf: 1.2 }[w.kind] || 0;
    }
    this.weapon.position.y = this.style === 'crossbow' ? 0.1 : 0;
    this.weapon.rotation.order = this.style === 'bow' ? 'ZYX' : 'XYZ';
    this.nock = null;
    if (this.style === 'bow') {
      this.nock = mesh([[0.8, 0.022, 0.022, -0.34, 0, 0, '#d8c8a0'], [0.09, 0.05, 0.05, -0.78, 0, 0, '#c8d0d8', T.METAL], [0.12, 0.09, 0.015, -0.02, 0, 0, '#e8503a', T.FEATHER], [0.12, 0.015, 0.09, -0.02, 0, 0, '#e8e4d8', T.FEATHER]], false);
      this.strings = [1, -1].map(() => mesh([[0.012, 1, 0.012, 0, 0.5, 0, '#e8e4d8']], false));
      this.weapon.add(this.nock, ...this.strings);
    }
    this.offKind = o?.kind;
    if (o && o.kind !== 'koker') this.off.add(mesh(calm(offhandParts(o.kind, itemLook(o)), 0.35), false));
    if (p.cls === 'schurk' && !o && w?.kind === 'dolk') { this.off.add(mesh(weaponParts('dolk', itemLook(w)), false)); this.offKind = 'dolk'; }
    if (this.horse) { this.root.remove(this.horse); dispose(this.horse); this.horse = null; }
    if (p.horse) this.makeHorse(typeof p.horse === 'string' ? p.horse : '#8a5a34');
    if (this.wing) { this.root.remove(this.wing); dispose(this.wing); this.wing = null; }
    if (p.glider) this.makeWing(p.glider);
  }

  /** De vleugel boven je hoofd. */
  makeWing(c) {
    const g = new THREE.Group();
    g.add(mesh(wingParts(c), false));
    this.wing = g;
    this.root.add(g);
  }

  makeHorse(c) {
    const m = c === '#8a5a34' ? '#2a1a10' : shade(c, 0.45), g = new THREE.Group();
    g.add(mesh([[0.34, 0.8, 0.4, 0, -0.2, 0.1, c, T.FUR, { r: [-0.7, 0, 0] }], [0.3, 0.34, 0.62, 0, 0.16, -0.46, c, T.FUR, { r: [-0.35, 0, 0] }], [0.24, 0.24, 0.24, 0, 0.03, -0.82, shade(c, 0.7), T.FUR, { r: [-0.35, 0, 0] }], [0.08, 0.2, 0.07, -0.11, 0.42, -0.24, c, T.FUR, { r: [0, 0, 0.15] }], [0.08, 0.2, 0.07, 0.11, 0.42, -0.24, c, T.FUR, { r: [0, 0, -0.15] }], [0.1, 0.9, 0.16, 0, 0.06, 0.24, m, T.FUR, { r: [-0.7, 0, 0] }], [0.12, 0.12, 0.2, 0, 0.38, -0.36, m, T.FUR], [0.33, 0.05, 0.05, 0, 0.14, -0.6, '#4a2f1c', T.CLOTH], [0.03, 0.03, 0.9, -0.17, 0.02, -0.12, '#4a2f1c', T.CLOTH, { r: [0.12, 0, 0] }], [0.03, 0.03, 0.9, 0.17, 0.02, -0.12, '#4a2f1c', T.CLOTH, { r: [0.12, 0, 0] }]], false));
    // Onder water: een zeepaard, met een slurfje, een kuif en vinnen
    const s = mesh([[0.36, 0.9, 0.4, 0, -0.24, 0.12, c, T.SCALE, { r: [-0.5, 0, 0] }], [0.34, 0.38, 0.44, 0, 0.18, -0.3, c, T.SCALE, { r: [-0.2, 0, 0] }], [0.17, 0.17, 0.5, 0, 0.1, -0.72, shade(c, 1.15), T.SCALE, { r: [-0.2, 0, 0] }], [0.23, 0.2, 0.09, 0, 0.05, -0.97, shade(c, 0.85), T.SCALE, { r: [-0.2, 0, 0] }], ...[0, 1, 2, 3].map((i) => [0.07, 0.26 - i * 0.03, 0.12, 0, 0.42 - i * 0.16, -0.16 + i * 0.13, i % 2 ? m : shade(c, 1.3), T.PLAIN, { r: [-0.5, 0, 0] }]), ...[-1, 1].flatMap((k) => [[0.05, 0.1, 0.1, k * 0.175, 0.22, -0.4, '#ffffff', T.PLAIN], [0.055, 0.06, 0.06, k * 0.18, 0.22, -0.42, '#14101a'], [0.3, 0.22, 0.04, k * 0.3, -0.08, 0, shade(c, 1.3), T.PLAIN, { r: [0, k * 0.5, k * 0.3] }]])], false);
    s.visible = false;
    g.add(s);
    g.userData.wet = (on) => { g.children[0].visible = !on; s.visible = on; };
    this.horse = g;
    this.root.add(g);
  }

  /** Hengel in je hand en de lijn naar de dobber. */
  updateRod(dt, g) {
    const f = g.fish, { camera, viewCamera, scene } = this.stage;
    if (!f) { if (this.rod?.visible) this.rod.visible = this.line.visible = false; return; }
    if (this.rodOf !== g.p.rod) {
      this.rodOf = g.p.rod;
      if (this.rod) { this.right.remove(this.rod); dispose(this.rod); }
      this.right.add((this.rod = mesh(rodParts(RODS[g.p.rod].color), false)));
      this.rod.scale.setScalar(0.8);
    }
    const N = 12;
    if (!this.line) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      this.line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#eef6ff', transparent: true, opacity: 0.75, depthWrite: false }));
      this.line.frustumCulled = false;
      scene.add(this.line);
    }
    this.rod.visible = this.line.visible = true;
    const cast = f.phase === 'worp' ? f.t / 0.55 : 1, fight = f.phase === 'strijd', want = cast < 1 ? lerp(1.5, 0.05, ease(cast * 1.6)) : f.phase === 'beet' ? 0.2 + Math.sin(g.t * 40) * 0.03 : 0.38 + (fight ? f.tension * 0.42 + Math.sin(g.t * 31) * 0.02 * f.tension : Math.sin(g.t * 1.4) * 0.015);
    this.rodX = lerp(this.rodX ?? 1.4, want, Math.min(1, dt * 14));
    this.right.position.set(0.3, -0.36, -0.52);
    this.rod.rotation.set(this.rodX, 0.1 - (fight ? f.off * 0.25 : 0), 0);
    this.weapon.visible = this.off.visible = false;
    if (fight) this.left.position.set(0.1, -0.44, -0.6); else this.left.position.y -= 0.3;
    // Waar de top van de hengel in beeld staat, daar begint de lijn in de wereld.
    this.rod.updateWorldMatrix(true, false);
    const v = (this.tip ||= new THREE.Vector3()).set(0, 0.15, -1.98).applyMatrix4(this.rod.matrixWorld).project(viewCamera), P = this.line.geometry.attributes.position, b = f.float.position;
    v.z = 0.5;
    v.unproject(camera).sub(camera.position).normalize().multiplyScalar(2).add(camera.position);
    const sag = f.phase === 'wacht' ? 0.5 : fight ? 0.12 * (1 - Math.min(1, f.tension * 1.4)) : 0.2;
    for (let i = 0; i < N; i++) { const k = i / (N - 1); P.setXYZ(i, lerp(v.x, b.x, k), lerp(v.y, b.y + 0.1, k) - Math.sin(k * Math.PI) * sag, lerp(v.z, b.z, k)); }
    P.needsUpdate = true;
  }

  /** Stand van het wapen tijdens een wapenvaardigheid: langs de houdingen van MOVES en terug. */
  move({ id, t, dur }, rest) {
    const k = clamp(t / dur, 0, 1), list = MOVES[id], i = list.findIndex(([at]) => k < at);
    if (i < 0) { const [at, p] = list.at(-1); return mix(p, rest, ease((k - at) / (1 - at))); }
    const [a, p] = i ? list[i - 1] : [0, rest], [b, q] = list[i];
    return mix(p, q, ease((k - a) / (b - a)));
  }

  /** Bol van licht op je wapen terwijl het oplaadt: y is de hoogte op het wapen (bij de boog de plek op de pijl). */
  charge(me, x, y, k, color, t) {
    const f = this.flare;
    f.visible = k > 0.02;
    if (!f.visible) return;
    if (this.flareColor !== color) {
      this.flareColor = color;
      f.clear();
      const geo = sharedGeo([[1, 1, 1, 0, 0, 0, '#ffffff']]);
      for (const [s, c, v, o] of [[0.1, '#ffffff', 2, 1], [0.17, color, 1.8, 0.6], [0.26, color, 1.2, 0.16]]) { const m = new THREE.Mesh(geo, glowing(c, v, o)); m.scale.setScalar(s); f.add(m); }
    }
    f.position.set(x, y, 0);
    f.children.forEach((m, i) => m.rotation.set(t * (9 - i * 5), t * (7 + i * 3), i));
    f.scale.setScalar(k * (1 + Math.sin(t * 46) * 0.14));
  }

  /** Stand van het wapen tijdens een aanval. */
  pose(a) {
    const rest = REST[this.style] || REST.slash;
    if (!a) return rest;
    const set = SWING[this.style];
    if (!set) return rest;
    const [wind, hit] = set[a.step % set.length], t1 = a.at * 0.62, t2 = a.at * 1.42, k = a.k;
    if (k < t1) return mix(rest, wind, ease(k / t1));
    if (k < t2) return mix(wind, hit, clamp((k - t1) / (t2 - t1), 0, 1) ** 1.5);
    return mix(hit, rest, ease((k - t2) / (1 - t2)));
  }

  update(dt, g, cam) {
    const { me } = g, a = me.atk, hide = me.dead, ride = me.horse;
    this.root.visible = !hide;
    this.trailMesh.visible = !hide;
    if (hide) return;
    // Handen blijven een beetje achter als je draait.
    const dy = clamp(Math.atan2(Math.sin(cam.yaw - this.lastYaw), Math.cos(cam.yaw - this.lastYaw)) * 3, -0.3, 0.3), dp = clamp((cam.pitch - this.lastPitch) * 3, -0.3, 0.3);
    this.lastYaw = cam.yaw; this.lastPitch = cam.pitch;
    this.sway[0] = lerp(this.sway[0], dy, Math.min(1, dt * 9));
    this.sway[1] = lerp(this.sway[1], dp, Math.min(1, dt * 9));
    const w = me.walk * (ride ? 1.6 / RIDE : 2.1), mv = (this.mv = lerp(this.mv || 0, me.moving && me.grounded ? 1 : 0, Math.min(1, dt * 8))), t = g.t;
    const bx = Math.sin(w) * 0.022 * mv, by = -Math.abs(Math.cos(w)) * 0.03 * mv + Math.sin(t * 1.8) * 0.006, air = clamp(-me.vy * 0.012, -0.08, 0.08);
    this.root.position.set(this.sway[0] * 0.22 + bx, by + air + this.sway[1] * -0.2 - (me.dashT > 0 ? 0.14 : 0), 0);
    this.root.rotation.set(this.sway[1] * 0.2, this.sway[0] * 0.3, this.sway[0] * 0.16);

    let p = this.pose(a);
    this.low = lerp(this.low || 0, ride ? 1 : 0, Math.min(1, dt * 7));
    if (me.spin > 0) { const k = 1 - me.spin / 0.45; p = mix([0.5, -0.24, -0.6, -1.5, -0.4, -1.4], [-0.5, -0.24, -0.6, -1.5, 0.4, 1.6], k); this.root.rotation.y += Math.sin(k * Math.PI) * 0.5; }
    if (me.slam > 0) { const k = 1 - me.slam / 0.5; p = k < 0.45 ? mix(p, [0.2, 0.2, -0.5, 0.9, 0, 0.1], ease(k / 0.4)) : mix([0.2, 0.2, -0.5, 0.9, 0, 0.1], [0.1, -0.56, -0.8, -2, 0, 0.1], ease((k - 0.45) / 0.2)); }
    if (me.pose) p = this.move(me.pose, REST[this.style] || REST.slash);
    if (me.beam) p = [0.46 + Math.sin(t * 61) * 0.004, -0.46 + Math.sin(t * 47) * 0.005, -0.72, -1.1, 0.04, -0.04];
    if (me.cast > 0) me.cast -= dt;
    const cast = me.cast > 0 ? Math.sin((1 - me.cast / 0.4) * Math.PI) : 0;
    this.kick = me.kick = Math.max(0, (me.kick || 0) - dt * 5);
    const zoom = me.zoom, st = this.style;
    let [x, y, z, rx, ry, rz] = p;
    if (st === 'bow') {
      const load = me.charge ? Math.min(1, me.charge.t / me.charge.time) : 0;
      const pull = load ? ease(load * 1.25) * 1.15 : a && a.k < a.at ? ease(a.k / a.at) : a ? 0 : zoom * 0.8;
      const near = Math.max(zoom, (this.aimT = lerp(this.aimT || 0, load ? 0.9 : a ? 0.55 : 0, Math.min(1, dt * 14))));
      x += Math.sin(t * 71) * 0.004 * load; y += Math.sin(t * 59) * 0.004 * load;
      x = lerp(x, -0.12, near); y = lerp(y, -0.13, near) - this.kick * 0.02; z += this.kick * 0.06; rz = lerp(rz, -0.2, near);
      const px = 0.24 + pull * 0.3;
      this.nock.position.x = px;
      this.nock.visible = !a || a.k < a.at;
      this.strings.forEach((s, i) => { const k = i ? -1 : 1; s.position.set(px, 0, 0); s.scale.y = Math.hypot(px - 0.24, 0.73); s.rotation.z = Math.atan2(px - 0.24, 0.73) * k + (i ? Math.PI : 0); });
      this.pullX = px;
    } else if (st === 'crossbow') { x = lerp(x, 0.02, zoom); y = lerp(y, -0.22, zoom) + this.kick * 0.04; z += this.kick * 0.16; rx += this.kick * 0.18; } else if (st === 'staff') { y += zoom * 0.05; z -= cast * 0.2; rx -= cast * 0.5; }
    if (me.block && this.offKind !== 'schild') { const k = (this.bl = lerp(this.bl || 0, 1, Math.min(1, dt * 16))); [x, y, z, rx, ry, rz] = mix([x, y, z, rx, ry, rz], [0.16, -0.16, -0.62, -0.2, 0.2, 1.15], k); } else this.bl = 0;
    // Aan de vleugel: beide handen aan de stang, behalve als je schiet.
    const fly = (this.fly = lerp(this.fly || 0, me.glide ? 1 : 0, Math.min(1, dt * 9))), hang = (this.hang = lerp(this.hang || 0, me.glide && !a && !me.pose && !me.charge && !me.beam && !(me.cast > 0) && !me.zoom ? 1 : 0, Math.min(1, dt * 12)));
    if (me.plunge) [x, y, z, rx, ry, rz] = [0.3, -0.3, -0.62, -1.62, 0.12, 0.1];
    x = lerp(x, 0.36, hang); y = lerp(y, -0.25, hang); z = lerp(z, -0.7, hang);
    y -= this.low * 0.16;
    this.right.position.set(x, y, z);
    this.weapon.rotation.set(rx, ry, rz);
    this.weapon.visible = this.low < 0.5 && hang < 0.5 && !me.away;
    const w0 = me.pose?.id === 'donder' ? me.pose.t / me.pose.dur : 0;
    if (me.charge) this.charge(me, this.pullX - 0.86, 0, me.charge.t / me.charge.time, me.charge.color, t); else if (me.beam) this.charge(me, 0, 1.12, 1.25, me.beam.color, t); else this.charge(me, 0, 0.8, w0 > 0.2 && w0 < 0.62 ? 1.6 : 0, '#ffe95a', t);
    if (me.beam) {
      // Waar de punt van je staf in beeld staat, daar begint de straal in de wereld.
      this.right.updateWorldMatrix(true, true);
      const v = (this.top ||= new THREE.Vector3()).set(0, 1.12, 0).applyMatrix4(this.weapon.matrixWorld).project(this.stage.viewCamera);
      v.z = 0.5;
      const e = v.unproject(this.stage.camera).sub(this.stage.camera.position).normalize().multiplyScalar(1.5).applyQuaternion((this.back ||= new THREE.Quaternion()).copy(this.stage.camera.quaternion).invert());
      me.tip = [e.x, e.y, -e.z];
    }
    this.armR.rotation.set(me.pose ? clamp((y + 0.36) * 2.2, 0, 1) : 0, clamp(-x * 0.5, -0.4, 0.4), 0); // hand omhoog: elleboog omlaag

    // Linkerhand: schild, boek, tweede dolk, of de pees van de boog
    const shield = this.offKind === 'schild', up = (this.up = lerp(this.up || 0, me.block && shield ? 1 : 0, Math.min(1, dt * 16)));
    let L = [-0.4, -0.4, -0.62, 0, 0, 0];
    if (shield) L = mix([-0.56, -0.46, -0.76, -0.12, Math.PI + 0.62, 0.1], [-0.1, -0.2, -0.52, 0.04, Math.PI + 0.1, 0], up);
    else if (this.offKind === 'boek') L = [-0.46, -0.45 + cast * 0.16, -0.7 - cast * 0.06, -0.7, 0.35, 0.1];
    else if (this.offKind === 'dolk') { const k = a && a.k > a.at ? Math.sin(((a.k - a.at) / (1 - a.at)) * Math.PI) : 0; L = [-0.34 + k * 0.24, -0.34 + k * 0.1, -0.6 - k * 0.3, -0.8 - k * 0.7, -0.1, -0.3]; }
    if (st === 'bow') { this.weapon.updateMatrix(); const q = (this.tmp ||= new THREE.Vector3()).set(this.pullX + (a && a.k > a.at ? Math.sin(((a.k - a.at) / (1 - a.at)) * Math.PI) * 0.3 : 0), 0, 0).applyMatrix4(this.weapon.matrix); L = [x + q.x + 0.03, y + q.y - 0.03, z + q.z + 0.05, 0, 0, 0]; } else if (!this.offKind || this.offKind === 'koker') L[1] -= 0.3;
    if (me.cast > 0 && !shield && st !== 'bow') { L[1] = lerp(L[1], -0.24, cast); L[2] -= cast * 0.16; }
    if (me.drink > 0) { me.drink -= dt; const k = Math.sin((1 - Math.max(0, me.drink) / 0.5) * Math.PI); L = [(0.26 - k * 0.14) * (st === 'bow' ? 1 : -1), -0.62 + k * 0.42, -0.5, 0, 0, 0]; this.flask ||= this.makeFlask(); this.flask.visible = true; } else if (this.flask) this.flask.visible = false;
    // Wat je even draagt voor een list: een fakkel of een stinkzwam
    const held = g.carry?.kind;
    if (held !== this.heldKind) {
      this.heldKind = held;
      if (this.held) { this.left.remove(this.held); dispose(this.held); this.held = null; }
      if (held) { this.held = mesh(calm(held === 'fakkel' ? TORCH : SWAMP_CAP, 0.7), false); this.held.scale.setScalar(held === 'fakkel' ? 0.5 : 0.38); this.left.add(this.held); }
    }
    if (held && !(me.drink > 0)) { L = [-0.36, -0.36, -0.66, 0, 0, 0]; if (held === 'fakkel') this.held.rotation.set(-0.12 + Math.sin(t * 9) * 0.02, 0, 0.1 + Math.sin(t * 7) * 0.02); }
    L = [lerp(L[0], -0.36, hang), lerp(L[1], -0.25, hang), lerp(L[2], -0.7, hang), L[3], L[4], L[5]];
    L[1] -= this.low * 0.1;
    this.left.position.set(L[0], L[1], L[2]);
    this.off.rotation.set(L[3], L[4], L[5]);
    this.off.position.set(shield ? 0.02 : 0, shield ? 0.06 : this.offKind === 'boek' ? 0.2 : 0, shield ? -0.08 : 0);
    this.off.visible = !(me.drink > 0) && !held && this.low < 0.5 && hang < 0.5;
    if (this.wing) {
      this.wing.visible = fly > 0.02;
      const v = clamp((me.gs - 6) / 14, 0, 1);
      this.wing.position.set(0, -0.25 + (1 - fly) * 0.9 + Math.sin(t * (9 + v * 14)) * 0.004 * (1 + v * 2), -0.71 + (1 - fly) * 0.5);
      this.wing.rotation.set(-0.02 + Math.sin(t * 2.1) * 0.012, 0, (this.tilt = lerp(this.tilt || 0, -(me.lean || 0) * 0.16 + this.sway[0] * 0.5, Math.min(1, dt * 5))));
    }
    this.armL.rotation.set(0, clamp(-L[0] * 0.5, -0.4, 0.4), 0);
    this.updateRod(dt, g);

    if (this.horse) { this.horse.userData.wet(!!me.wet); this.horse.visible = this.low > 0.02; this.horse.position.set(-bx * 1.5, -1.5 + this.low * 0.78 + Math.sin(w * 1) * 0.03 * mv, -0.95); this.horse.rotation.set(Math.sin(w) * 0.05 * mv - cam.pitch * 0.35, 0, 0); }
    this.updateTrail(dt, a, me);
  }

  makeFlask() {
    const f = mesh([[0.12, 0.13, 0.12, 0, 0.1, 0, '#ff3a4a', T.CRYSTAL, { glow: 0.6 }], [0.06, 0.07, 0.06, 0, 0.2, 0, '#d8e8f0', T.ICE]], false);
    this.left.add(f);
    return f;
  }

  updateTrail(dt, a, me) {
    const on = this.len && !['bow', 'crossbow', 'staff'].includes(this.style) && ((a && a.k > a.at * 0.6 && a.k < a.at * 1.7) || me.pose?.id === 'zwaai' || me.pose?.id === 'steken' || me.spin > 0 || (me.slam > 0 && me.slam < 0.3));
    for (const q of this.trail) q.t += dt;
    while (this.trail.length && this.trail[0].t > 0.13) this.trail.shift();
    if (on) { this.weapon.updateWorldMatrix(true, false); const v = (y) => new THREE.Vector3(0, y, 0).applyMatrix4(this.weapon.matrixWorld); this.trail.push({ a: v(this.len * 0.5), b: v(this.len), t: 0 }); if (this.trail.length > 16) this.trail.shift(); }
    const n = this.trail.length, m = this.trailMesh;
    m.visible = n > 1;
    if (n < 2) return;
    const P = m.geometry.attributes.position, C = m.geometry.attributes.color, c = (this.trailColor ||= new THREE.Color()).set(this.glow);
    this.trail.forEach((q, i) => { const k = Math.max(0, 1 - q.t / 0.13) * (i / n) * 0.75; P.setXYZ(i * 2, q.a.x, q.a.y, q.a.z); P.setXYZ(i * 2 + 1, q.b.x, q.b.y, q.b.z); C.setXYZ(i * 2, c.r * k * 0.15, c.g * k * 0.15, c.b * k * 0.15); C.setXYZ(i * 2 + 1, c.r * k, c.g * k, c.b * k); });
    P.needsUpdate = C.needsUpdate = true;
    m.geometry.setDrawRange(0, (n - 1) * 6);
  }
}
