// Effecten in de wereld: waarschuwingen op de grond, schokgolven, bliksem, stralen en projectielen.
import * as THREE from 'three';
import { glowing, shared } from './material.js';
import { mesh, sharedGeo } from './build.js';
import { T } from './textures.js';
import { clamp } from '../core/util.js';

const MARK_VERT = 'attribute float aD; varying float vD; varying vec2 vP; void main() { vD = aD; vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const MARK_FRAG = `
varying float vD; varying vec2 vP;
uniform vec3 uColor; uniform float uK, uTime, uFade;
void main() {
  float full = step(vD, uK), edge = smoothstep(0.86, 0.94, vD);
  float a = 0.16 + full * 0.3 + edge * 0.5 + 0.08 * sin(uTime * 14.0);
  gl_FragColor = vec4(uColor * (1.0 + edge + full * 0.5), a * uFade);
}`;

export class Fx {
  constructor(scene, particles, lights) {
    this.scene = scene;
    this.particles = particles;
    this.lights = lights;
    this.list = [];
  }

  /** Voegt iets toe met een levensduur; `tick(k, dt)` krijgt de voortgang van 0 tot 1. */
  add(obj, life, tick, light) {
    const e = { obj, life, t: 0, tick, light };
    if (obj) this.scene.add(obj);
    if (light) this.lights.add(light);
    this.list.push(e);
    return e;
  }

  remove(e) {
    const i = this.list.indexOf(e);
    if (i >= 0) this.list.splice(i, 1);
    this.drop(e);
  }

  drop(e) {
    if (e.obj) {
      this.scene.remove(e.obj);
      e.obj.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.userData.own) o.material.dispose(); });
    }
    if (e.light) this.lights.remove(e.light);
  }

  clear() {
    for (const e of this.list) this.drop(e);
    this.list = [];
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.t += dt;
      const k = clamp(e.t / e.life, 0, 1);
      e.tick?.(k, dt);
      if (e.t >= e.life) { this.list.splice(i, 1); this.drop(e); }
    }
  }

  /**
   * Gekleurde vlek op de grond die volloopt tot de aanval komt. De vlek volgt de blokken.
   * shape: circle (r), ring (r0, r), line (len, w, angle), cone (r, angle, half)
   */
  mark(floor, o) {
    const s = (o.r || o.len) > 5 ? 0.5 : 0.25, pos = [], ds = [], idx = [], R = o.shape === 'line' ? o.len : o.r;
    const sa = Math.sin(o.angle || 0), ca = Math.cos(o.angle || 0), n = Math.ceil((R + (o.w || 0)) / s);
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      const x = (i + 0.5) * s, z = (j + 0.5) * s, along = x * sa + z * ca, side = x * ca - z * sa, d = Math.hypot(x, z);
      let v;
      if (o.shape === 'line') { if (along < 0 || along > o.len || Math.abs(side) > o.w / 2) continue; v = Math.max(along / o.len, Math.abs(side) / (o.w / 2) * 0.93); }
      else if (o.shape === 'cone') { if (d > o.r || Math.abs(Math.atan2(side, along)) > o.half) continue; v = Math.max(d / o.r, Math.abs(Math.atan2(side, along)) / o.half * 0.93); }
      else if (o.shape === 'ring') { if (d > o.r || d < o.r0) continue; v = (d - o.r0) / (o.r - o.r0); }
      else { if (d > o.r) continue; v = d / o.r; }
      const y = Math.max(floor(o.x + x, o.z + z), this.low ?? -1e9); // op het water, niet eronder
      if (Math.abs(y - o.y) > 2.2) continue;
      const k = pos.length / 3, h = y - o.y + 0.05;
      pos.push(x - s / 2, h, z - s / 2, x - s / 2, h, z + s / 2, x + s / 2, h, z + s / 2, x + s / 2, h, z - s / 2);
      ds.push(v, v, v, v);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    if (!idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aD', new THREE.Float32BufferAttribute(ds, 1));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(o.color || '#ff3a2a').multiplyScalar(1.3) }, uK: { value: 0 }, uTime: shared.uTime, uFade: { value: 1 } }, transparent: true, depthWrite: false, vertexShader: MARK_VERT, fragmentShader: MARK_FRAG, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.userData.own = true;
    m.position.set(o.x, o.y, o.z);
    m.renderOrder = 2;
    const u = m.material.uniforms, stay = o.stay || 0;
    return this.add(m, o.time + stay, (k) => { const t = k * (o.time + stay); u.uK.value = Math.min(1, t / o.time); u.uFade.value = t > o.time ? 1 - (t - o.time) / Math.max(0.01, stay) : Math.min(1, t * 8); });
  }

  /** Uitdijende ring van blokjes. */
  ring(x, y, z, r, { color = '#ffffff', time = 0.4, size = 0.22, glow = 1.6, from = 0.3, linear = false } = {}) {
    const n = Math.min(56, Math.round(10 + r * 5)), m = new THREE.InstancedMesh(sharedGeo([[1, 1, 1, 0, 0, 0, '#ffffff']]), glowing(color, glow), n), mat = new THREE.Matrix4();
    m.frustumCulled = false;
    m.position.set(x, y, z);
    return this.add(m, time, (k) => {
      const q = from + (r - from) * (linear ? k : 1 - (1 - k) ** 2), s = size * (1 - k * (linear ? 0.3 : 0.8));
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; mat.makeScale(s, s * (1.4 - k), s).setPosition(Math.cos(a) * q, s * 0.5, Math.sin(a) * q); m.setMatrixAt(i, mat); }
      m.instanceMatrix.needsUpdate = true;
    });
  }

  /** Bliksemschicht tussen twee punten. */
  bolt(a, b, color = '#bfe0ff', time = 0.16, w = 0.07) {
    const g = new THREE.Group(), n = Math.max(3, Math.round(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 1.1)), mat = glowing(color, 3.4), up = new THREE.Vector3(0, 1, 0);
    let p = new THREE.Vector3(a.x, a.y, a.z);
    for (let i = 1; i <= n; i++) {
      const t = i / n, j = i < n ? 0.45 : 0, q = new THREE.Vector3(a.x + (b.x - a.x) * t + (Math.random() - 0.5) * j, a.y + (b.y - a.y) * t + (Math.random() - 0.5) * j, a.z + (b.z - a.z) * t + (Math.random() - 0.5) * j);
      const d = q.clone().sub(p), len = d.length(), m = new THREE.Mesh(sharedGeo([[1, 1, 1, 0, 0, 0, '#ffffff']]), mat);
      m.scale.set(w, len, w);
      m.position.copy(p).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(up, d.normalize());
      g.add(m);
      p = q;
    }
    return this.add(g, time, (k) => { g.visible = k < 0.35 || k > 0.5; }, { x: b.x, y: b.y + 0.5, z: b.z, color, power: 26, range: 12, first: true });
  }

  /** Rechte straal, bijvoorbeeld van het Alziend Oog. */
  beam(color = '#ff3a6a', w = 0.35) {
    const g = new THREE.Group(), geo = sharedGeo([[1, 1, 1, 0, 0, 0, '#ffffff']]);
    g.add(new THREE.Mesh(geo, glowing('#ffffff', 2.4)), new THREE.Mesh(geo, glowing(color, 2, 0.45)));
    const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    g.userData.set = (a, b) => {
      d.set(b.x - a.x, b.y - a.y, b.z - a.z);
      const len = d.length();
      g.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      g.quaternion.setFromUnitVectors(up, d.normalize());
      const p = 1 + Math.sin(shared.uTime.value * 40) * 0.12;
      g.children[0].scale.set(w * 0.4 * p, len, w * 0.4 * p);
      g.children[1].scale.set(w * p, len, w * p);
    };
    return g;
  }

  /** IJspegels die uit de grond schieten. */
  spike(x, y, z, color = '#a8e4ff') {
    const m = mesh([[0.5, 2, 0.5, 0, 1, 0, color, T.ICE, { r: [0.12, 0.4, 0.08], glow: 0.35 }], [0.36, 1.3, 0.36, 0.45, 0.6, 0.1, color, T.ICE, { r: [0, 0.2, -0.35], glow: 0.35 }], [0.36, 1.2, 0.36, -0.42, 0.55, -0.15, color, T.ICE, { r: [0.1, 0.7, 0.4], glow: 0.35 }]], false);
    m.position.set(x, y, z);
    this.particles.burst(x, y + 0.4, z, { n: 7, color: [color, '#ffffff'], speed: 2.4, up: 3, size: 0.12, life: 0.6 });
    return this.add(m, 0.9, (k) => { m.position.y = y - 2 + 2 * Math.min(1, k * 9) - Math.max(0, k - 0.6) * 5; });
  }

  /** Pijl die recht uit de lucht valt. */
  fall(x, y, z) {
    const m = projectileModel('arrow');
    m.rotation.x = Math.PI / 2;
    return this.add(m, 0.55, (k) => { m.position.set(x, y + 0.3 + Math.max(0, 0.4 - k) * 34, z); });
  }

  /** Lichtzuil boven buit: hoe zeldzamer, hoe hoger. */
  pillar(color, h, w = 0.12) {
    const geo = sharedGeo([[1, 1, 1, 0, 0.5, 0, '#ffffff']]), g = new THREE.Group(), a = new THREE.Mesh(geo, glowing(color, 1.8, 0.55)), b = new THREE.Mesh(geo, glowing(color, 1.2, 0.18));
    a.scale.set(w * 0.4, h, w * 0.4);
    b.scale.set(w * 1.4, h * 0.86, w * 1.4);
    g.add(a, b);
    return g;
  }

  /** Ontploffing: ring, vonken en licht. */
  boom(x, y, z, r, color = '#ff8a2e', o = {}) {
    this.ring(x, y + 0.1, z, r, { color, time: 0.38, size: 0.16 + r * 0.05 });
    this.particles.burst(x, y + 0.4, z, { n: 14 + r * 7, color: [color, '#ffe08a', '#ffffff'], speed: 3 + r * 1.6, up: 2.4, size: 0.1 + r * 0.03, life: 0.7, glow: 2.2, floor: y });
    this.particles.burst(x, y + 0.5, z, { n: 6 + r * 3, color: o.smoke || ['#4a4440', '#6a625a'], speed: 1.6 + r * 0.6, up: 1.6, size: 0.2 + r * 0.05, life: 1.1, gravity: -0.8 });
    this.add(null, 0.35, null, { x, y: y + 1, z, color, power: 40 + r * 14, range: 8 + r * 2.5, first: true });
  }
}

const ARROW = [[0.035, 0.035, 0.72, 0, 0, 0, '#d8c8a0'], [0.09, 0.09, 0.12, 0, 0, 0.4, '#c8d0d8', T.METAL], [0.14, 0.02, 0.16, 0, 0, -0.32, '#e8e4d8', T.FEATHER], [0.02, 0.14, 0.16, 0, 0, -0.32, '#c23a2e', T.FEATHER]];
const BOLT = [[0.05, 0.05, 0.56, 0, 0, 0, '#8a6a4a'], [0.11, 0.11, 0.14, 0, 0, 0.32, '#aab4c0', T.METAL], [0.15, 0.02, 0.14, 0, 0, -0.24, '#c23a2e', T.FEATHER]];
/** Reuzenpijl van de boogvaardigheid: een schacht van licht met vleugels. */
const DRAGON = [[0.09, 0.09, 1.9, 0, 0, 0, '#ffffff'], [0.34, 0.34, 0.34, 0, 0, 1, '#ffffff', T.PLAIN, { r: [0.785, 0.785, 0] }], [0.2, 0.2, 0.3, 0, 0, 1.3, '#ffffff'], ...[0, 1, 2, 3].flatMap((i) => { const a = i * 1.571 + 0.785, c = Math.cos(a), s = Math.sin(a); return [[0.05, 0.42, 0.5, c * 0.24, s * 0.24, -0.7, '#ffffff', T.PLAIN, { r: [0, 0, a - 1.571] }], [0.05, 0.26, 0.34, c * 0.16, s * 0.16, 0.42, '#ffffff', T.PLAIN, { r: [0, 0, a - 1.571] }]]; })];
const KNIFE = [[0.05, 0.08, 0.16, 0, 0, -0.14, '#4a2f1c', T.CLOTH], [0.03, 0.11, 0.36, 0, 0, 0.12, '#c8d4e0', T.METAL]];

/** Modellen van dingen die vliegen. Ze wijzen naar +z. */
export function projectileModel(kind, color, size = 1) {
  if (kind === 'arrow' || kind === 'bolt' || kind === 'knife') return mesh(kind === 'arrow' ? ARROW : kind === 'bolt' ? BOLT : KNIFE, false);
  const g = new THREE.Group(), geo = sharedGeo([[1, 1, 1, 0, 0, 0, '#ffffff']]);
  if (kind === 'draak') { const d = sharedGeo(DRAGON), core = new THREE.Mesh(d, glowing('#ffffff', 2.4)), glow = new THREE.Mesh(d, glowing(color, 2.2, 0.55)); core.scale.setScalar(0.72 * size); glow.scale.set(1.25 * size, 1.25 * size, size); g.add(core, glow); return g; }
  if (kind === 'rock') { const m = mesh([[1, 0.9, 1, 0, 0, 0, '#5a4038', T.MAGMA], [0.8, 1.1, 0.8, 0.1, 0, -0.1, '#4a342e', T.MAGMA]], false); m.scale.setScalar(size); g.add(m); return g; }
  if (kind === 'munt') { const m = mesh([[0.34, 0.2, 0.07, 0, 0, 0, '#ffc93a', T.METAL], [0.2, 0.34, 0.07, 0, 0, 0, '#ffc93a', T.METAL], [0.14, 0.14, 0.09, 0, 0, 0, '#fff0a0', T.PLAIN, { glow: 1.2 }]], false); m.scale.setScalar(size * 1.3); g.add(m); g.userData.spin = true; return g; }
  if (kind === 'bomb') return mesh([[0.42, 0.42, 0.42, 0, 0, 0, '#2a2a32', T.METAL], [0.12, 0.1, 0.12, 0, 0.25, 0, '#6a6a72', T.METAL], [0.09, 0.14, 0.09, 0, 0.36, 0, '#ffb02e', T.PLAIN, { glow: 2.5 }]], false);
  const a = new THREE.Mesh(geo, glowing('#ffffff', 2)), b = new THREE.Mesh(geo, glowing(color, 2.4, 0.75)), c = new THREE.Mesh(geo, glowing(color, 1.4, 0.25));
  a.scale.setScalar(0.16 * size);
  b.scale.setScalar(0.28 * size);
  c.scale.setScalar(0.46 * size);
  g.add(a, b, c);
  g.userData.spin = true;
  return g;
}
