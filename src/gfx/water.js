// Eén groot wateroppervlak. De hoogtekaart van het eiland bepaalt de diepte, de kleur en het schuim.
import * as THREE from 'three';
import { shared, HAZE } from './material.js';
import { MIRRORED, reflection } from './mirror.js';
import { seabed } from './deepsea.js';
import { clamp } from '../core/util.js';

export const WATER_Y = -0.3;
/** Soorten water. MIRROR is de zoutvlakte: enkeldiep, zonder golven, en alles staat erin op zijn kop. */
export const SWAMP = 1, SHADOW = 2, MIRROR = 3;
const RINGS = 14;

const FRAG = `
precision highp sampler2D;
varying vec3 vWorld;
uniform sampler2D uMap;   // r = hoogte van de bodem, g = soort water (0 helder, 1 moeras, 2 schaduw, 3 spiegel)
uniform vec3 uLow, uTop, uCam, uSunLight;
uniform float uTime, uSize, uFogNear, uFogFar, uDeep, uKind;
uniform vec4 uRings[${RINGS}]; // x, z, begin, sterkte
${HAZE}
${MIRRORED}
float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
vec2 at(vec2 p) { vec2 q = (floor(p) + 0.5) / uSize + 0.5; return q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 ? vec2(-9.0, uKind) : texture2D(uMap, q).rg; }
float wave(vec2 p) { return n(p * 0.55 + vec2(uTime * 0.5, uTime * 0.23)) + 0.55 * n(p * 1.3 - vec2(uTime * 0.6, -uTime * 0.4)); }
void main() {
  vec3 view = vWorld - uCam;
  float dist = length(view);
  vec2 p = floor(vWorld.xz * 8.0) / 8.0; // pixels van 12 cm
  vec2 m = at(vWorld.xz);
  float depth = ${WATER_Y.toFixed(2)} - m.r;
  float w = wave(p);
  bool ink = m.g > 3.5, glass = m.g > 2.5 && !ink;
  if (uDeep > 0.5 && uCam.y < vWorld.y) {
    // Van onderaf: een dak van licht dat beweegt, en recht boven je het felst
    vec3 dir = normalize(view);
    vec2 q = floor(vWorld.xz * 2.5) / 2.5;
    float k = wave(q * 1.5) * 0.6 + wave(q * 0.6 + 9.0) * 0.5, glint = step(0.98, k) * 0.35 + step(1.12, k) * 0.4, sun = pow(max(dot(dir, uSunDir), 0.0), 9.0);
    vec3 c = mix(uLow, vec3(0.72, 0.97, 1.0) * (0.12 + 0.88 * clamp(dot(uTop, vec3(0.6)), 0.0, 1.0)), smoothstep(0.1, 0.95, dir.y) * 0.6 + glint * smoothstep(0.02, 0.4, dir.y)) + uSunLight * sun * 0.9;
    gl_FragColor = vec4(mix(c, haze(uLow, view), smoothstep(uFogNear, uFogFar * 1.25, dist)), 0.97);
    return;
  }
  vec2 slope = vec2(w - wave(p + vec2(0.3, 0.0)), w - wave(p + vec2(0.0, 0.3))) * (glass ? 0.035 : 1.1);
  // Kringen waar iemand loopt
  if (dist < 50.0) for (int i = 0; i < ${RINGS}; i++) {
    float t = uTime - uRings[i].z;
    if (t < 0.0 || t > 2.4) continue;
    vec2 d = p - uRings[i].xy;
    float l = length(d), f = (l - t * 1.5) / 0.55;
    if (abs(f) < 1.0) slope += d / max(l, 0.1) * sin(f * 7.0) * (1.0 - abs(f)) * (1.0 - t / 2.4) * uRings[i].w;
  }
  vec3 nrm = normalize(vec3(slope.x, 1.6, slope.y));
  vec3 v = normalize(view), r = reflect(v, nrm);
  r.y = abs(r.y);
  vec3 shallow = ink ? vec3(0.03, 0.045, 0.2) : m.g > 1.5 ? vec3(0.16, 0.08, 0.3) : m.g > 0.5 ? vec3(0.2, 0.26, 0.08) : vec3(0.06, 0.42, 0.5);
  vec3 deep = ink ? vec3(0.004, 0.007, 0.05) : m.g > 1.5 ? vec3(0.05, 0.02, 0.12) : m.g > 0.5 ? vec3(0.07, 0.1, 0.04) : vec3(0.015, 0.12, 0.26);
  float light = 0.25 + 0.75 * clamp(dot(uTop, vec3(0.6)), 0.0, 1.0);
  vec3 col = mix(shallow, deep, smoothstep(0.1, 4.0, depth)) * light;
  vec3 sky = haze(mix(uLow, uTop, pow(clamp(r.y, 0.0, 1.0), 0.6)), r);
  if (uMirrorOn > 0.0) sky = mix(sky, mirrored(vWorld, nrm.xz * (glass ? 0.12 : 0.16) / (1.0 + dist * 0.02)), uMirrorOn);
  float fres = 0.04 + 0.7 * pow(1.0 - max(dot(-v, nrm), 0.0), 4.5);
  col = mix(col, sky, clamp(fres, 0.0, 0.62));
  col += uSunLight * pow(max(dot(r, uSunDir), 0.0), 180.0) * 3.0;
  // Schuim langs de kant, blokje voor blokje.
  vec2 f = fract(p + 0.0001);
  float e = 9.0;
  if (at(vWorld.xz + vec2(1, 0)).r > ${WATER_Y.toFixed(2)}) e = min(e, 1.0 - f.x);
  if (at(vWorld.xz - vec2(1, 0)).r > ${WATER_Y.toFixed(2)}) e = min(e, f.x);
  if (at(vWorld.xz + vec2(0, 1)).r > ${WATER_Y.toFixed(2)}) e = min(e, 1.0 - f.y);
  if (at(vWorld.xz - vec2(0, 1)).r > ${WATER_Y.toFixed(2)}) e = min(e, f.y);
  float foam = step(e, 0.16 + 0.16 * sin(uTime * 1.4 + (p.x + p.y) * 0.8) + 0.12 * h(p * 8.0));
  col = mix(col, vec3(0.92, 0.97, 1.0) * light * 1.15, foam * (ink ? 0.0 : m.g > 0.5 ? 0.3 : 0.75));
  col += step(1.36, w) * 0.09 * light; // kleine lichtplekjes op de golven
  float a = mix(0.62, 0.95, smoothstep(0.0, 2.6, depth));
  if (uDeep > 0.5) a = mix(0.5, 0.72, smoothstep(0.0, 6.0, depth)); // hier schemert de stad erdoorheen
  a = max(a, max(foam * 0.9, fres * 0.9));
  if (glass) {
    // Recht naar beneden zie je het zout, vooruit alleen nog de lucht en wat ertegen afsteekt.
    a = mix(0.5, 0.985, pow(1.0 - max(-v.y, 0.0), 1.4));
    col = sky * mix(0.9, 1.0, a);
    float rim = step(e, 0.12 + 0.1 * h(p * 8.0));
    col = mix(col, vec3(0.95, 0.96, 1.0) * light, rim * 0.6);
  }
  float fog = smoothstep(uFogNear, uFogFar, dist);
  gl_FragColor = vec4(mix(col, haze(uLow, view), fog), mix(a, 1.0, fog));
}`;

/** Per vak van 16 meter: 0 = droog, 1 = water, 2 = spiegel. */
function wetness(terrain) {
  const { size, h, waterKind } = terrain, Q = 16, n = Math.ceil(size / Q), out = new Uint8Array(n * n);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const k = j * size + i, o = Math.floor(j / Q) * n + Math.floor(i / Q); if (h[k] < WATER_Y) out[o] = Math.max(out[o], waterKind[k] === MIRROR ? 2 : 1); }
  return { n, Q, out };
}

export function makeWater(terrain, sky) {
  const n = terrain.size, data = new Float32Array(n * n * 2);
  for (let i = 0; i < n * n; i++) { data[i * 2] = terrain.h[i]; data[i * 2 + 1] = terrain.waterKind ? terrain.waterKind[i] : 0; }
  const map = new THREE.DataTexture(data, n, n, THREE.RGFormat, THREE.FloatType);
  map.needsUpdate = true;
  const u = { uMap: { value: map }, uLow: sky.u.uLow, uTop: sky.u.uTop, uCam: { value: new THREE.Vector3() }, uSunLight: { value: new THREE.Color() }, uTime: shared.uTime, uSize: { value: n }, uDeep: { value: terrain.deep ? 1 : 0 }, uKind: { value: terrain.land.liquid || 0 }, uFogNear: { value: 60 }, uFogFar: { value: 300 }, uSunDir: shared.uSunDir, uSunGlow: shared.uSunGlow, uRings: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -9, 0)) }, ...reflection };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, side: THREE.DoubleSide, vertexShader: 'varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: FRAG }));
  mesh.position.y = WATER_Y;
  mesh.renderOrder = 1;
  mesh.userData.update = (cam) => {
    mesh.userData.below?.(cam, sky);
    u.uCam.value.copy(cam);
    u.uSunLight.value.copy(sky.sun.color).multiplyScalar(sky.sun.intensity * 0.5);
    u.uFogNear.value = sky.fog.near;
    u.uFogFar.value = sky.fog.far;
  };
  if (terrain.deep) seabed(mesh);
  mesh.userData.dispose = () => { mesh.geometry.dispose(); map.dispose(); mesh.material.dispose(); };
  /** Kringen in het water, waar iemand een voet neerzet. */
  let ring = 0;
  mesh.userData.ring = (x, z, power = 0.5) => { u.uRings.value[ring++ % RINGS].set(x, z, shared.uTime.value, power); };
  /** Is er voor je iets om in te spiegelen? 0 = nee, 1 = gewoon water, 2 = de spiegel van de zoutvlakte. */
  const wet = wetness(terrain), look = new THREE.Vector3();
  mesh.userData.need = (cam) => {
    const { x, y, z } = cam.position, { n: N, Q, out } = wet, i0 = Math.floor((x + n / 2) / Q), j0 = Math.floor((z + n / 2) / Q), far = clamp(4 + y * 0.1, 4, 9), R = Math.ceil(far * 1.8);
    cam.getWorldDirection(look);
    const len = Math.hypot(look.x, look.z) || 1, lx = look.x / len, lz = look.z / len;
    let best = 0;
    for (let b = -R; b <= R && best < 2; b++) for (let a = -R; a <= R; a++) {
      const d = Math.hypot(a, b), i = i0 + a, j = j0 + b, v = i < 0 || j < 0 || i >= N || j >= N ? 1 : out[j * N + i];
      if (v <= best || d > (v === 2 ? R : far)) continue;
      if (d > 1.5 && look.y > -0.8 && (a * lx + b * lz) / d < 0.2) continue; // achter je rug
      best = v;
    }
    return best;
  };
  return mesh;
}
