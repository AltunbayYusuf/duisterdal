// Eén groot wateroppervlak. De hoogtekaart van het eiland bepaalt de diepte, de kleur en het schuim.
import * as THREE from 'three';
import { shared, HAZE } from './material.js';

export const WATER_Y = -0.3;

const FRAG = `
precision highp sampler2D;
varying vec3 vWorld;
uniform sampler2D uMap;   // r = hoogte van de bodem, g = soort water (0 helder, 1 moeras, 2 schaduw)
uniform vec3 uLow, uTop, uCam, uSunLight;
uniform float uTime, uSize, uFogNear, uFogFar;
${HAZE}
float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
vec2 at(vec2 p) { vec2 q = (floor(p) + 0.5) / uSize + 0.5; return q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 ? vec2(-9.0, 0.0) : texture2D(uMap, q).rg; }
float wave(vec2 p) { return n(p * 0.55 + vec2(uTime * 0.5, uTime * 0.23)) + 0.55 * n(p * 1.3 - vec2(uTime * 0.6, -uTime * 0.4)); }
void main() {
  vec3 view = vWorld - uCam;
  float dist = length(view);
  vec2 p = floor(vWorld.xz * 8.0) / 8.0; // pixels van 12 cm
  vec2 m = at(vWorld.xz);
  float depth = ${WATER_Y.toFixed(2)} - m.r;
  float w = wave(p);
  vec3 nrm = normalize(vec3((w - wave(p + vec2(0.3, 0.0))) * 1.1, 1.6, (w - wave(p + vec2(0.0, 0.3))) * 1.1));
  vec3 v = normalize(view), r = reflect(v, nrm);
  r.y = abs(r.y);
  vec3 shallow = m.g > 1.5 ? vec3(0.16, 0.08, 0.3) : m.g > 0.5 ? vec3(0.2, 0.26, 0.08) : vec3(0.06, 0.42, 0.5);
  vec3 deep = m.g > 1.5 ? vec3(0.05, 0.02, 0.12) : m.g > 0.5 ? vec3(0.07, 0.1, 0.04) : vec3(0.015, 0.12, 0.26);
  float light = 0.25 + 0.75 * clamp(dot(uTop, vec3(0.6)), 0.0, 1.0);
  vec3 col = mix(shallow, deep, smoothstep(0.1, 4.0, depth)) * light;
  vec3 sky = haze(mix(uLow, uTop, pow(clamp(r.y, 0.0, 1.0), 0.6)), r);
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
  col = mix(col, vec3(0.92, 0.97, 1.0) * light * 1.15, foam * (m.g > 0.5 ? 0.3 : 0.75));
  col += step(1.36, w) * 0.09 * light; // kleine lichtplekjes op de golven
  float a = mix(0.62, 0.95, smoothstep(0.0, 2.6, depth));
  a = max(a, max(foam * 0.9, fres * 0.9));
  float fog = smoothstep(uFogNear, uFogFar, dist);
  gl_FragColor = vec4(mix(col, haze(uLow, view), fog), mix(a, 1.0, fog));
}`;

export function makeWater(terrain, sky) {
  const n = terrain.size, data = new Float32Array(n * n * 2);
  for (let i = 0; i < n * n; i++) { data[i * 2] = terrain.h[i]; data[i * 2 + 1] = terrain.waterKind ? terrain.waterKind[i] : 0; }
  const map = new THREE.DataTexture(data, n, n, THREE.RGFormat, THREE.FloatType);
  map.needsUpdate = true;
  const u = { uMap: { value: map }, uLow: sky.u.uLow, uTop: sky.u.uTop, uCam: { value: new THREE.Vector3() }, uSunLight: { value: new THREE.Color() }, uTime: shared.uTime, uSize: { value: n }, uFogNear: { value: 60 }, uFogFar: { value: 300 }, uSunDir: shared.uSunDir, uSunGlow: shared.uSunGlow };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, side: THREE.DoubleSide, vertexShader: 'varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: FRAG }));
  mesh.position.y = WATER_Y;
  mesh.renderOrder = 1;
  mesh.userData.update = (cam) => {
    u.uCam.value.copy(cam);
    u.uSunLight.value.copy(sky.sun.color).multiplyScalar(sky.sun.intensity * 0.5);
    u.uFogNear.value = sky.fog.near;
    u.uFogFar.value = sky.fog.far;
  };
  return mesh;
}
