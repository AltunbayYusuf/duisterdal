// Deeltjes: kleine blokjes voor klappen en vuur, weer in de lucht, en een groepje lampen.
import * as THREE from 'three';
import { shared } from './material.js';
import { rgb } from './build.js';
import { PLAIN } from './mirror.js';
import { clamp } from '../core/util.js';

const R = Math.random;

/** Vliegende blokjes: vonken, bloed, stof, rook, magie. */
export class Particles {
  constructor(scene, max = 1100) {
    this.max = max;
    this.n = 0;
    this.d = new Float32Array(max * 14); // x y z  vx vy vz  leven max  grootte zwaartekracht  r g b  vloer
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), max);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.amount = 1; // minder op lage kwaliteit
    scene.add(this.mesh);
  }

  /** o: { n, color (of lijst), speed, size, life, up, gravity, glow, spread, dir: [x, y, z], floor } */
  burst(x, y, z, o = {}) {
    let n = Math.max(1, Math.round((o.n || 8) * this.amount));
    const list = Array.isArray(o.color) ? o.color : [o.color || '#ffffff'], sp = o.speed ?? 3, sz = o.size ?? 0.1, life = o.life ?? 0.6, up = o.up ?? 1.5, g = o.gravity ?? 9, glow = o.glow ?? 1, s = o.spread ?? 0.2;
    while (n-- > 0) {
      const i = (this.n < this.max ? this.n++ : (R() * this.max) | 0) * 14, d = this.d, c = rgb(list[(R() * list.length) | 0]);
      const a = R() * 6.283, b = R() * 2 - 1, q = Math.sqrt(1 - b * b), v = sp * (0.35 + R() * 0.65), k = glow * (0.75 + R() * 0.4);
      d[i] = x + (R() - 0.5) * 2 * s; d[i + 1] = y + (R() - 0.5) * 2 * s; d[i + 2] = z + (R() - 0.5) * 2 * s;
      d[i + 3] = Math.cos(a) * q * v; d[i + 4] = b * v * 0.7 + up; d[i + 5] = Math.sin(a) * q * v;
      if (o.dir) { d[i + 3] += o.dir[0]; d[i + 4] += o.dir[1]; d[i + 5] += o.dir[2]; }
      d[i + 6] = d[i + 7] = life * (0.6 + R() * 0.6);
      d[i + 8] = sz * (0.6 + R() * 0.8); d[i + 9] = g;
      d[i + 10] = c[0] * k; d[i + 11] = c[1] * k; d[i + 12] = c[2] * k;
      d[i + 13] = o.floor ?? -1e9;
    }
  }

  update(dt) {
    const d = this.d, m = this.mesh.instanceMatrix.array, c = this.mesh.instanceColor.array;
    let n = this.n;
    for (let k = 0; k < n; k++) {
      let i = k * 14;
      d[i + 6] -= dt;
      if (d[i + 6] <= 0) {
        n--;
        const j = n * 14;
        for (let q = 0; q < 14; q++) d[i + q] = d[j + q];
        k--;
        continue;
      }
      d[i + 4] -= d[i + 9] * dt;
      const drag = 1 - Math.min(1, dt * 1.6);
      d[i + 3] *= drag; d[i + 5] *= drag;
      d[i] += d[i + 3] * dt; d[i + 1] += d[i + 4] * dt; d[i + 2] += d[i + 5] * dt;
      if (d[i + 1] < d[i + 13]) { d[i + 1] = d[i + 13]; d[i + 4] *= -0.35; d[i + 3] *= 0.6; d[i + 5] *= 0.6; }
    }
    this.n = n;
    for (let k = 0; k < n; k++) {
      const i = k * 14, j = k * 16, t = d[i + 6] / d[i + 7], s = d[i + 8] * Math.min(1, t * 2.2);
      m[j] = s; m[j + 1] = m[j + 2] = m[j + 3] = m[j + 4] = 0; m[j + 5] = s; m[j + 6] = m[j + 7] = m[j + 8] = m[j + 9] = 0; m[j + 10] = s; m[j + 11] = 0;
      m[j + 12] = d[i]; m[j + 13] = d[i + 1]; m[j + 14] = d[i + 2]; m[j + 15] = 1;
      c[k * 3] = d[i + 10]; c[k * 3 + 1] = d[i + 11]; c[k * 3 + 2] = d[i + 12];
    }
    this.mesh.count = n;
    if (!n) return;
    for (const a of [this.mesh.instanceMatrix, this.mesh.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
}

/** Soorten weer en zwevende dingen: [aantal, kleur, breedte, hoogte, snelheid xyz, zwerven, gloed, doorzichtigheid]. */
const AIR = {
  regen: [1500, '#a8c8e8', 0.018, 0.85, [1.5, -24, 0.6], 0, 1, 0.42],
  sneeuw: [900, '#ffffff', 0.07, 0.07, [1.2, -1.9, 0.5], 0.9, 1, 0.9],
  storm: [1700, '#f0f6ff', 0.075, 0.075, [9, -4.5, 3], 1.2, 1, 0.9],
  as: [520, '#ff9a4a', 0.05, 0.05, [0.7, 0.55, 0.3], 1.3, 2.2, 0.9],
  zand: [1100, '#e8c888', 0.16, 0.035, [13, -0.4, 4], 0.7, 1, 0.5],
  vuurvlieg: [110, '#e8ff6a', 0.06, 0.06, [0, 0.05, 0], 2.6, 3, 1],
  blad: [90, '#c98a3a', 0.13, 0.09, [1.1, -0.85, 0.5], 1.8, 1, 0.95],
  pluis: [130, '#fffbe8', 0.045, 0.045, [0.5, 0.06, 0.3], 1.3, 1.2, 0.75],
  schaduw: [260, '#c56bff', 0.06, 0.06, [0.1, 0.7, 0.1], 1.6, 2, 0.9],
  stof: [160, '#d8c8a8', 0.03, 0.03, [0.1, 0.04, 0.1], 0.8, 0.8, 0.5],
  spoor: [240, '#b8ff8a', 0.05, 0.05, [0.2, 0.25, 0.1], 1.6, 1.5, 0.8],
  zwamstof: [150, '#8ff0e0', 0.05, 0.05, [0.12, 0.16, 0.08], 1.9, 1.8, 0.85],
  sporen: [620, '#ff9ae8', 0.085, 0.085, [0.5, 0.3, 0.3], 2.2, 2.1, 0.9],
  goudstof: [190, '#ffd08a', 0.045, 0.045, [0.1, 0.1, 0.06], 0.9, 1.7, 0.8],
  hapering: [520, '#ffe8b8', 0.11, 0.022, [0.02, 0.02, 0.02], 0.12, 2, 0.75],
  plankton: [520, '#d8fff0', 0.035, 0.035, [0.16, 0.05, 0.1], 1.3, 1.7, 0.7],
  luchtbel: [90, '#e8ffff', 0.085, 0.085, [0.05, 1.5, 0.04], 0.5, 1.5, 0.55],
  glinster: [170, '#fff2fa', 0.05, 0.05, [0.25, -0.12, 0.12], 0.9, 2.6, 0.95],
  schittering: [420, '#fff8e0', 0.07, 0.07, [0.1, 0.1, 0.05], 0.5, 3.2, 1],
};
const BLINKS = new Set(['vuurvlieg', 'glinster', 'schittering']);

/** Alles wat door de lucht zweeft, getekend op de videokaart in een doos rond de speler. */
export class Air {
  constructor(scene) {
    this.scene = scene;
    this.layers = {};
    this.amount = 1;
  }

  layer(kind) {
    if (this.layers[kind]) return this.layers[kind];
    const [n, color, w, h, vel, wander, glow, alpha] = AIR[kind];
    const box = kind === 'regen' ? [26, 18, 26] : ['vuurvlieg', 'blad', 'pluis', 'schaduw', 'spoor', 'zwamstof', 'sporen', 'goudstof', 'glinster', 'schittering'].includes(kind) ? [40, 11, 40] : [30, 16, 30];
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1);
    g.index = p.index;
    g.setAttribute('position', p.attributes.position);
    const seed = new Float32Array(n * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = R();
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
    g.instanceCount = n;
    const u = { uTime: shared.uTime, uColor: { value: new THREE.Color(color).multiplyScalar(glow) }, uSize: { value: new THREE.Vector2(w, h) }, uVel: { value: new THREE.Vector3(...vel) }, uBox: { value: new THREE.Vector3(...box) }, uWander: { value: wander }, uAlpha: { value: 0 }, uBlink: { value: BLINKS.has(kind) ? 1 : 0 }, uCam: { value: new THREE.Vector3() }, uLight: { value: 1 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aSeed; uniform float uTime, uWander, uBlink; uniform vec2 uSize; uniform vec3 uVel, uBox, uCam; varying float vA;
        void main() {
          vec3 p = aSeed.xyz * uBox + uVel * uTime * (0.75 + aSeed.w * 0.5);
          p += uWander * vec3(sin(uTime * 0.7 + aSeed.w * 40.0), sin(uTime * 0.9 + aSeed.x * 40.0) * 0.6, cos(uTime * 0.6 + aSeed.y * 40.0));
          p = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5;
          vec3 e = abs(p) / (uBox * 0.5);
          vA = (1.0 - smoothstep(0.75, 1.0, max(e.x, max(e.y, e.z)))) * smoothstep(0.35, 1.4, length(p));
          if (uBlink > 0.5) vA *= smoothstep(0.1, 0.8, sin(uTime * 1.6 + aSeed.w * 60.0));
          vec3 w = p + uCam;
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), normalize(p + 0.0001))), up = uSize.y > 0.5 ? normalize(uVel) : vec3(0.0, 1.0, 0.0);
          w += right * position.x * uSize.x + up * position.y * uSize.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: 'uniform vec3 uColor; uniform float uAlpha, uLight; varying float vA; void main() { gl_FragColor = vec4(uColor * uLight, uAlpha * vA); }',
    }));
    m.frustumCulled = false;
    m.layers.set(PLAIN);
    m.renderOrder = 4;
    m.userData.alpha = alpha;
    this.scene.add(m);
    return (this.layers[kind] = m);
  }

  /** want: { soort: sterkte 0..1 } */
  update(dt, want, cam, light = 1) {
    for (const k of Object.keys(want)) if (want[k] > 0) this.layer(k);
    for (const [k, m] of Object.entries(this.layers)) {
      const u = m.material.uniforms, target = (want[k] || 0) * m.userData.alpha;
      u.uAlpha.value += (target - u.uAlpha.value) * Math.min(1, dt * 1.2);
      m.visible = u.uAlpha.value > 0.01;
      u.uCam.value.copy(cam);
      u.uLight.value = AIR[k][6] > 1.4 ? 1 : clamp(light, 0.22, 1);
      m.geometry.instanceCount = Math.round(AIR[k][0] * this.amount);
    }
  }
}

/** Een vast aantal lampen dat steeds naar de dichtstbijzijnde lichtbronnen springt. */
export class Lights {
  constructor(scene, count = 6) {
    this.scene = scene;
    this.pool = [];
    this.setCount(count);
    this.statics = []; // van het gebied: { x, y, z, color, power, range, flicker, baked }
    this.moving = new Set(); // projectielen, spreuken, monsters
    this.t = 0;
  }

  setCount(n) {
    while (this.pool.length > n) this.scene.remove(this.pool.pop().light);
    while (this.pool.length < n) {
      const light = new THREE.PointLight('#fff', 0, 10, 1.6);
      this.scene.add(light);
      this.pool.push({ light, src: null, k: 0 });
    }
  }

  add(src) { this.moving.add(src); return src; }
  remove(src) { this.moving.delete(src); }

  update(dt, cam) {
    this.t += dt;
    const want = [];
    const consider = (s) => {
      if (s.power <= 0 || s.low) return; // low = zit alleen in het vooraf uitgerekende licht
      const d = Math.hypot(s.x - cam.x, s.y - cam.y, s.z - cam.z);
      if (d < 46 + s.range) want.push([d - s.range * 0.6 - (s.first ? 40 : 0), s]);
    };
    for (const s of this.statics) consider(s);
    for (const s of this.moving) consider(s);
    want.sort((a, b) => a[0] - b[0]);
    const chosen = new Set(want.slice(0, this.pool.length).map((w) => w[1]));
    for (const p of this.pool) {
      if (p.src && chosen.delete(p.src)) p.k = Math.min(1, p.k + dt * 4);
      else if ((p.k -= dt * 6) <= 0) p.src = null;
    }
    const rest = [...chosen];
    for (const p of this.pool) {
      if (!p.src && rest.length) { p.src = rest.shift(); p.k = p.src.first ? 1 : 0; }
      const s = p.src, l = p.light;
      if (!s) { l.intensity = 0; continue; }
      const f = s.flicker ? 0.86 + 0.14 * Math.sin(this.t * 11 + s.x * 3) * Math.sin(this.t * 7.3 + s.z) + 0.05 * Math.sin(this.t * 23) : 1;
      l.position.set(s.x, s.y, s.z);
      l.color.set(s.color);
      l.distance = s.range;
      l.intensity = Math.max(0, s.power * f * p.k * (s.baked ? 0.5 : 1)); // de rest zit al op de muren
    }
  }
}
