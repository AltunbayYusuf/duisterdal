// Losse dingen die bewegen of waar je iets mee kunt: kisten, portalen, runenstenen, molenwieken...
import * as THREE from 'three';
import { T } from '../gfx/textures.js';
import { mesh, shade, sharedGeo } from '../gfx/build.js';
import { glowing, shared, solid } from '../gfx/material.js';
import { makeModel } from '../gfx/models.js';

const CHEST = { hout: ['#a8703a', '#5a5f68'], goud: ['#8a3a2a', '#ffcf3e'], baas: ['#4a2f7a', '#ffcf3e'], donker: ['#3a3452', '#c56bff'], geheim: ['#1f5f62', '#ffcf3e'] };

/** Schatkist; open(true) klapt het deksel open. */
export function chestModel(kind = 'hout') {
  const [c, t] = CHEST[kind], g = new THREE.Group(), lid = new THREE.Group(), s = kind === 'baas' ? 1.4 : 1, glow = kind === 'hout' ? 0 : 0.2;
  g.add(mesh([[1.1, 0.56, 0.72, 0, 0.28, 0, c, T.PLANK], [1.16, 0.09, 0.78, 0, 0.05, 0, t, T.METAL, { glow }], [0.12, 0.58, 0.78, -0.4, 0.29, 0, t, T.METAL, { glow }], [0.12, 0.58, 0.78, 0.4, 0.29, 0, t, T.METAL, { glow }], [0.96, 0.06, 0.58, 0, 0.55, 0, '#ffd23e', T.METAL, { glow: 0.5 }]]));
  lid.position.set(0, 0.56, -0.36);
  lid.add(mesh([[1.1, 0.24, 0.72, 0, 0.12, 0.36, shade(c, 1.1), T.PLANK], [0.9, 0.12, 0.5, 0, 0.29, 0.36, shade(c, 1.1), T.PLANK], [0.12, 0.28, 0.78, -0.4, 0.13, 0.36, t, T.METAL, { glow }], [0.12, 0.28, 0.78, 0.4, 0.13, 0.36, t, T.METAL, { glow }], [0.2, 0.24, 0.1, 0, 0.02, 0.74, '#ffd23e', T.METAL, { glow: 0.3 }]]));
  g.add(lid);
  g.scale.setScalar(s);
  g.userData.lid = lid;
  g.userData.open = (on) => { g.userData.want = on ? -1.9 : 0; };
  g.userData.want = 0;
  g.userData.tick = (dt) => { lid.rotation.x += (g.userData.want - lid.rotation.x) * Math.min(1, dt * 7); };
  return g;
}

export function runeStone() {
  const g = new THREE.Group();
  g.add(mesh([[1.1, 2.1, 0.5, 0, 1, 0, '#7a7a88', T.RUNE], [0.8, 0.4, 0.44, 0, 2.2, 0, '#6a6a78', T.STONE], [1.5, 0.3, 0.9, 0, 0.1, 0, '#6a6a78', T.STONE]]));
  const orb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), glowing('#7affe8', 2.2));
  orb.position.y = 2.9;
  g.add(orb);
  g.userData.orb = orb;
  g.userData.tick = (dt, t) => { orb.rotation.set(t, t * 1.3, 0); orb.position.y = 2.9 + Math.sin(t * 2) * 0.12; };
  return g;
}

export function wayStone() {
  const g = new THREE.Group();
  g.add(mesh([[2.6, 0.3, 2.6, 0, 0.1, 0, '#8f8b98', T.TILE], [1, 2.8, 1, 0, 1.5, 0, '#6a6a88', T.RUNE], [1.2, 0.3, 1.2, 0, 2.9, 0, '#8f8b98', T.STONE]]));
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), glowing('#5fb8ff', 2.4));
  c.position.y = 3.7;
  g.add(c);
  g.userData.tick = (dt, t) => { c.rotation.set(0.6, t * 1.4, 0.6); c.position.y = 3.7 + Math.sin(t * 1.7) * 0.14; };
  return g;
}

/** Draaiend, gepixeld portaal. */
export function portal(color, w = 2.5, h = 3.4) {
  const u = { uTime: shared.uTime, uColor: { value: new THREE.Color(color) }, uOpen: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime, uOpen; uniform vec3 uColor;
      void main() {
        vec2 p = (floor(vUv * vec2(20.0, 27.0)) + 0.5) / vec2(20.0, 27.0) - 0.5;
        float r = length(p * vec2(1.0, 0.92)) * 2.0, a = atan(p.y, p.x);
        float s = sin(a * 3.0 + r * 9.0 - uTime * 3.2) * 0.5 + 0.5, q = sin(a * 5.0 - r * 14.0 + uTime * 2.1) * 0.5 + 0.5;
        vec3 c = mix(uColor * 0.18, uColor * 1.9, floor((s * 0.65 + q * 0.35) * 5.0) / 5.0) + vec3(1.0) * smoothstep(0.34, 0.0, r) * 1.2;
        float edge = smoothstep(1.06, 0.86, r + 0.06 * sin(a * 7.0 + uTime * 4.0));
        gl_FragColor = vec4(mix(vec3(0.02), c, uOpen), edge * 0.94);
      }`,
  }));
  m.renderOrder = 3;
  m.userData.open = u.uOpen;
  m.userData.own = true;
  return m;
}

export function blades() {
  const g = new THREE.Group(), p = [[0.5, 0.5, 0.4, 0, 0, 0, '#5a3a22', T.BARK]];
  for (let i = 0; i < 4; i++) {
    const s = Math.round(Math.sin((i * Math.PI) / 2)), c = Math.round(Math.cos((i * Math.PI) / 2)), v = s === 0;
    p.push([v ? 0.16 : 5, v ? 5 : 0.16, 0.12, s * 2.5, c * 2.5, 0, '#5a3a22', T.BARK], [v ? 1.2 : 3.8, v ? 3.8 : 1.2, 0.05, s * 2.9 + (v ? 0.6 * c : 0), c * 2.9 + (v ? 0 : -0.6 * s), -0.04, '#efe6d0', T.CLOTH]);
  }
  g.add(mesh(p));
  g.userData.tick = (dt) => { g.rotation.z -= dt * 0.7; };
  return g;
}

export function shrineOrb() {
  const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), glowing('#8fe8ff', 2.2)), b = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), glowing('#8fe8ff', 1.2, 0.3));
  g.add(a, b);
  g.userData.tick = (dt, t) => { a.rotation.set(t * 0.9, t * 1.3, 0); b.rotation.set(-t * 0.6, t * 0.7, 0.4); g.position.y = g.userData.y + Math.sin(t * 1.6) * 0.14; };
  g.userData.active = (on) => { a.visible = on; b.visible = on; };
  return g;
}

export function lightBeam() {
  const g = new THREE.Group();
  for (const k of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 46).translate(0, 0, 23), glowing('#ffe9a0', 0.9, 0.13)); m.rotation.y = k; g.add(m); }
  g.userData.tick = (dt, t, night) => { g.rotation.y = t * 0.5; g.visible = night > 0.3; };
  return g;
}

/** De lamp van een vuurtoren over zee. Hij is dood tot je hem aansteekt, en draait daarna dag en nacht. */
export function beacon() {
  const g = new THREE.Group(), spin = new THREE.Group(), lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 1.1), glowing('#39414f', 0.2)), fire = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.7), glowing('#fff2c0', 3.2));
  for (const k of [0, Math.PI]) for (const [w, h, l, a] of [[2.4, 1.7, 84, 0.07], [1.1, 0.8, 70, 0.16]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l).translate(0, 0, l / 2), glowing('#ffe9a0', 0.9, a)); m.rotation.y = k; m.renderOrder = 3; spin.add(m); }
  g.add(lamp, fire, spin);
  g.userData.light = (on) => { spin.visible = fire.visible = on; lamp.material = on ? glowing('#ffb84a', 2.4, 0.55) : glowing('#39414f', 0.2); };
  g.userData.light(false);
  g.userData.tick = (dt, t) => { if (!spin.visible) return; spin.rotation.y = t * 0.42; fire.rotation.y = t * 2.1; fire.scale.setScalar(1 + Math.sin(t * 9) * 0.08); };
  return g;
}

/** De hendel naast de deur van de vuurtoren. */
export function lever() {
  const g = new THREE.Group(), arm = new THREE.Group();
  g.add(mesh([[0.5, 1.1, 0.5, 0, 0.55, 0, '#5a5f68', T.METAL], [0.6, 0.12, 0.6, 0, 1.12, 0, '#3a3e48', T.METAL], [0.56, 0.3, 0.06, 0, 0.62, 0.26, '#e8bd4a', T.METAL]]));
  arm.position.set(0, 1.12, 0);
  arm.add(mesh([[0.12, 0.8, 0.12, 0, 0.4, 0, '#8f97a6', T.METAL], [0.26, 0.22, 0.22, 0, 0.86, 0, '#c23a2e', T.PLAIN, { glow: 0.3 }]]));
  g.add(arm);
  let want = -0.7;
  arm.rotation.x = want;
  g.userData.pull = (on) => { want = on ? 0.9 : -0.7; };
  g.userData.tick = (dt) => { arm.rotation.x += (want - arm.rotation.x) * Math.min(1, dt * 4); };
  return g;
}

/** Zuil van warme lucht: strepen die omhoog wervelen. */
export function windColumn(r, high) {
  const n = 26, m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glowing('#d8f6ff', 1.1, 0.32), n), mat = new THREE.Matrix4();
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.userData.tick = (dt, t) => {
    for (let i = 0; i < n; i++) {
      const y = (i * 7.31 + t * (6 + (i % 5))) % high, a = i * 2.4 + t * (0.7 + (i % 3) * 0.25), q = r * (0.35 + ((i * 0.37) % 0.65)), s = Math.min(1, y * 0.4, (high - y) * 0.2);
      mat.makeScale(0.07 * s, (1.1 + (i % 4) * 0.5) * s, 0.07 * s).setPosition(Math.cos(a) * q, y, Math.sin(a) * q);
      m.setMatrixAt(i, mat);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

/** Windmolentje op een paal: hier begint een vliegroute. */
export function pinwheel() {
  const g = new THREE.Group(), w = new THREE.Group();
  g.add(mesh([[1.1, 0.24, 1.1, 0, 0.12, 0, '#8f8b98', T.STONE], [0.14, 2.6, 0.14, 0, 1.4, 0, '#6b4526', T.BARK], [0.9, 0.42, 0.08, 0, 1.25, 0.1, '#b98a52', T.PLANK]]));
  w.position.set(0, 2.6, 0.16);
  ['#c8402e', '#efe6d0', '#3f8fc8', '#ffcf3e'].forEach((c, i) => { const b = mesh([[0.34, 0.72, 0.05, 0.12, 0.42, 0, c, T.CLOTH], [0.16, 0.5, 0.06, -0.08, 0.36, 0.01, shade(c, 0.8), T.CLOTH]]); b.rotation.z = (i * Math.PI) / 2; w.add(b); });
  w.add(mesh([[0.16, 0.16, 0.14, 0, 0, 0.03, '#ffcf3e', T.METAL, { glow: 0.4 }]]));
  g.add(w);
  g.userData.tick = (dt, t) => { w.rotation.z -= dt * (2.4 + Math.sin(t * 0.8)); };
  return g;
}

/** Springzwam: een dikke hoed op een korte steel. De bovenkant zit op 0,55 meter; squash() laat hem inveren. */
const SPRING = [
  [1, 0.4, 1, 0, 0.1, 0, '#f0e2cc', T.SKIN], [1.5, 0.08, 1.5, 0, 0.27, 0, '#ffd8ec', T.GILL, { glow: 0.5, fit: true }],
  [1.86, 0.2, 1.4, 0, 0.4, 0, '#ff5fa8', T.CAP], [1.4, 0.2, 1.86, 0, 0.4, 0, '#ff5fa8', T.CAP], [1.62, 0.2, 1.62, 0, 0.405, 0, '#ff5fa8', T.CAP], [1.2, 0.1, 1.2, 0, 0.52, 0, '#ff7ab8', T.CAP],
  ...[[0.5, 0.42], [-0.62, 0.2], [0.1, -0.66], [-0.3, 0.7], [0.7, -0.2], [-0.05, 0.05]].map(([x, z], i) => [0.2 + (i % 3) * 0.05, 0.05, 0.2 + (i % 2) * 0.06, x, i > 4 ? 0.585 : 0.51, z, '#fff4d8', T.PLAIN, { glow: 0.9 }]),
];
export function springCap() {
  const g = new THREE.Group(), m = new THREE.Mesh(sharedGeo(SPRING), solid);
  let t = 9;
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  g.userData.squash = () => { t = 0; };
  g.userData.tick = (dt) => {
    if (t > 1.4) return;
    t += dt;
    const k = Math.exp(-t * 4) * Math.cos(t * 17), q = t > 1.4 ? 0 : k;
    m.scale.set(1 + q * 0.28, 1 - q * 0.62, 1 + q * 0.28);
  };
  return g;
}

/** Stuifzwam: een bol vol sporen die langzaam ademt. Een klap en hij barst. */
const PUFF = [
  [1.02, 0.66, 0.8, 0, 0.44, 0, '#b48cd8', T.CAP], [0.8, 0.66, 1.02, 0, 0.44, 0, '#b48cd8', T.CAP], [0.8, 0.92, 0.8, 0, 0.47, 0, '#c4a0e4', T.CAP], [0.5, 0.14, 0.5, 0, 0.05, 0, '#8a74a0', T.SKIN],
  [0.34, 0.08, 0.34, 0, 0.95, 0, '#6a3a94', T.SKIN], [0.18, 0.06, 0.18, 0, 1, 0, '#c8ff7a', T.PLAIN, { glow: 1.6 }],
  ...[[0.52, 0.5, 0.1], [-0.52, 0.4, -0.16], [0.12, 0.56, 0.52], [-0.2, 0.34, -0.52], [0.3, 0.72, -0.41], [-0.41, 0.74, 0.22]].map(([x, y, z], i) => [0.13, 0.13 + (i % 2) * 0.05, 0.13, x, y, z, '#e8ff9a', T.PLAIN, { glow: 0.9 }]),
];
export function puffball() {
  const g = new THREE.Group(), m = new THREE.Mesh(sharedGeo(PUFF), solid);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  g.userData.size = 1;
  g.userData.tick = (dt, t) => { const b = Math.sin(t * 1.7 + g.position.x) * 0.045, s = g.userData.size; m.scale.set(s * (1 + b), s * (1 - b * 0.8), s * (1 + b)); };
  return g;
}

/** Geurkruid: een struikje met lichtgevende bloemen. */
const HERB = [[0.05, 0.5, 0.05, 0, 0.25, 0, '#4f8a3a', T.BARK], ...[0, 1, 2, 3, 4].flatMap((i) => { const a = i * 1.257, s = Math.sin(a), c = Math.cos(a), h = 0.4 + (i % 3) * 0.12; return [[0.05, h, 0.05, s * 0.16, h / 2, c * 0.16, '#5fa048', T.BARK, { r: [c * 0.35, 0, -s * 0.35] }], [0.3, 0.05, 0.16, s * 0.24, 0.12, c * 0.24, '#6fb84a', T.LEAVES, { r: [0, a + 1.57, 0.4] }], [0.15, 0.15, 0.15, s * 0.3, h + 0.02, c * 0.3, i % 2 ? '#ffd7f0' : '#ff9ad8', T.PLAIN, { glow: 0.9, r: [0.4, a, 0.3] }]]; }), [0.18, 0.18, 0.18, 0, 0.56, 0, '#fff0a8', T.PLAIN, { glow: 1.6, r: [0.5, 0.6, 0.3] }]];
export const herbModel = () => { const m = new THREE.Mesh(sharedGeo(HERB), solid); m.castShadow = false; m.visible = false; return m; };

/** Het kruis van een schatkaart: omgewoelde aarde, twee rode planken en een schop. */
const CROSS = [[1.7, 0.2, 1.5, 0, 0.02, 0, '#6f4c30', T.DIRT], [1.2, 0.16, 1, 0.1, 0.16, -0.05, '#855d3a', T.DIRT], [1.5, 0.08, 0.26, 0, 0.29, 0, '#e8281e', T.PLANK, { r: [0, 0.785, 0], glow: 0.16 }], [1.5, 0.08, 0.26, 0, 0.3, 0, '#e8281e', T.PLANK, { r: [0, -0.785, 0], glow: 0.16 }], [0.08, 1.1, 0.08, 0.86, 0.78, -0.3, '#a06a38', T.BARK, { r: [0, 0, -0.2] }], [0.34, 0.08, 0.1, 0.97, 1.33, -0.3, '#a06a38', T.BARK, { r: [0, 0, -0.2] }], [0.3, 0.4, 0.06, 0.74, 0.24, -0.3, '#b8bcc8', T.METAL, { r: [0, 0, -0.2] }]];
export const crossMark = () => new THREE.Mesh(sharedGeo(CROSS), solid);

/** Ring van blokjes om doorheen te vliegen. */
export function flyRing(r = 2.8) {
  const n = 18, m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), glowing('#bfeaff', 1, 0.45), n), mat = new THREE.Matrix4(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(), at = new THREE.Vector3();
  let t = 0, on = false;
  m.frustumCulled = false;
  m.userData.set = (now) => { on = now; m.material = now ? glowing('#ffcf3e', 2.2) : glowing('#bfeaff', 1, 0.45); };
  m.userData.tick = (dt) => {
    t += dt;
    const k = r + (on ? Math.sin(t * 5) * 0.14 : 0);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + t * (on ? 0.9 : 0.3); mat.compose(at.set(Math.cos(a) * k, Math.sin(a) * k, 0), q.setFromEuler(e.set(0, 0, a)), one); m.setMatrixAt(i, mat); }
    m.instanceMatrix.needsUpdate = true;
  };
  m.userData.tick(0);
  return m;
}

/** Zes zegels boven de laatste poort; ze gloeien als je de baas hebt verslagen. */
export function seals(colors) {
  const g = new THREE.Group();
  g.userData.set = (done) => {
    g.clear();
    colors.forEach((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.16), done[i] ? glowing(c, 2) : glowing('#3a3448', 0.5)); m.position.set((i - 2.5) * 0.62, Math.abs(i - 2.5) * -0.14 + 0.2, 0); m.rotation.z = Math.PI / 4; g.add(m); });
  };
  return g;
}

export function horseModel(color = '#8a5a34') {
  return makeModel({ kind: 'beast', look: 'horse', skin: color, cloth: '#3a2418', saddle: true, scale: 1.12 });
}
