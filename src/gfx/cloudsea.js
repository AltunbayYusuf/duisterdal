// De zee van wolken onder een zwevend eiland: duizenden witte blokken die langzaam rijzen en dalen. Dichtbij klein, verderop
// groot. Aan de horizon worden het bergen. Als het vriest, zakken ze tot één vlakke vloer waar je over kunt lopen.
import * as THREE from 'three';
import { shared, HAZE } from './material.js';
import { WATER_Y } from './water.js';

/** Eén groot vak is 18 meter. Dichtbij gaan er 3 × 3 kleine blokken in, en daar begint het grove net pas buiten. */
const BIG = 18, NEAR = 5, FAR = 21, FINE = 3;

const NOISE = `
float hh(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float nn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }`;
const VERT = `
attribute vec3 aCell; // vak x, vak z, breedte
uniform float uTime, uFrost;
uniform vec2 uOrigin;
varying vec3 vWorld, vN;
varying float vUp, vSeed;
${NOISE}
void main() {
  vec2 c = uOrigin + aCell.xy;
  float r = length(c), t = uTime * 0.05;
  float a = nn(c * 0.021 + vec2(t, t * 0.6)), b = nn(c * 0.083 - vec2(t * 0.7, -t));
  float h = -3.4 + a * 3.2 + b * 1.7 + (hh(c) - 0.5) * 0.9;
  // Ver buiten het eiland stapelen ze zich op
  float out_ = smoothstep(210.0, 330.0, r);
  h += out_ * (pow(nn(c * 0.0125 + 40.0), 2.2) * 58.0 + b * 7.0 - 4.0);
  float ice = uFrost * (1.0 - smoothstep(250.0, 300.0, r));
  h = mix(h, ${WATER_Y.toFixed(2)}, ice);
  vec3 p = position;
  vUp = p.y;
  vSeed = hh(c + 7.0);
  vN = normal;
  float deep = 9.0 + out_ * 22.0;
  vec4 w = vec4(c.x + p.x * aCell.z, h + p.y * deep, c.y + p.z * aCell.z, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `
uniform vec3 uLow, uCam, uSunLight, uUp, uDown;
uniform float uFogNear, uFogFar, uFrost, uTime;
varying vec3 vWorld, vN;
varying float vUp, vSeed;
${HAZE}
${NOISE}
void main() {
  vec3 view = vWorld - uCam;
  float dist = length(view), sun = max(dot(vN, uSunDir), 0.0);
  vec2 px = floor((vN.y > 0.5 ? vWorld.xz : vec2(vWorld.x + vWorld.z, vWorld.y)) * 4.0);
  float grain = hh(px + 3.0) * smoothstep(90.0, 20.0, dist);
  // Van boven wit, naar beneden steeds blauwer
  vec3 base = mix(vec3(0.6, 0.72, 0.95), vec3(1.0), smoothstep(-0.55, 0.0, vUp)) * (0.93 + 0.07 * vSeed);
  float ice = uFrost * (1.0 - smoothstep(250.0, 300.0, length(vWorld.xz)));
  base = mix(base, mix(vec3(0.6, 0.82, 0.96), vec3(0.93, 0.98, 1.0), step(0.55, vSeed) * 0.6 + grain * 0.4), ice);
  vec3 col = base * (uSunLight * (sun * 0.9 + 0.1) + mix(uDown, uUp, vN.y * 0.5 + 0.5) + 0.02) * (1.0 - grain * 0.05);
  col += ice * step(0.995, hh(px + floor(uTime * 1.5))) * 0.6;
  gl_FragColor = vec4(mix(col, haze(uLow, view), smoothstep(uFogNear, uFogFar, dist)), 1.0);
}`;

/** Een blok zonder onderkant, van y = -1 tot 0. */
function block() {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0), idx = [...g.index.array];
  idx.splice(18, 6); // de onderkant
  g.setIndex(idx);
  return g;
}

export function makeClouds(sky) {
  const cells = [];
  for (let j = -FAR; j <= FAR; j++) for (let i = -FAR; i <= FAR; i++) {
    if (Math.abs(i) > NEAR || Math.abs(j) > NEAR) { if (Math.hypot(i, j) < FAR + 0.5) cells.push(i * BIG, j * BIG, BIG); continue; }
    for (let b = 0; b < FINE; b++) for (let a = 0; a < FINE; a++) cells.push((i + (a - 1) / FINE) * BIG, (j + (b - 1) / FINE) * BIG, BIG / FINE);
  }
  const geo = new THREE.InstancedBufferGeometry().copy(block());
  geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(cells), 3));
  geo.instanceCount = cells.length / 3;
  const v = () => ({ value: new THREE.Color() }), u = { uTime: shared.uTime, uSunDir: shared.uSunDir, uSunGlow: shared.uSunGlow, uFrost: { value: 0 }, uOrigin: { value: new THREE.Vector2() }, uLow: sky.u.uLow, uCam: { value: new THREE.Vector3() }, uSunLight: v(), uUp: v(), uDown: v(), uFogNear: { value: 60 }, uFogFar: { value: 300 } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG }));
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, {
    clouds: true, frost: 0,
    update(cam) {
      u.uCam.value.copy(cam);
      u.uOrigin.value.set(Math.round(cam.x / BIG) * BIG, Math.round(cam.z / BIG) * BIG);
      u.uSunLight.value.copy(sky.sun.color).multiplyScalar(sky.sun.intensity / Math.PI);
      u.uUp.value.copy(sky.hemi.color).multiplyScalar(sky.hemi.intensity / Math.PI);
      u.uDown.value.copy(sky.hemi.groundColor).multiplyScalar(sky.hemi.intensity / Math.PI);
      u.uFogNear.value = sky.fog.near;
      u.uFogFar.value = sky.fog.far;
      u.uFrost.value += (mesh.userData.frost - u.uFrost.value) * 0.05;
    },
    need: () => 0,
    ring: () => {},
    dispose() { geo.dispose(); mesh.material.dispose(); },
  });
  return mesh;
}
