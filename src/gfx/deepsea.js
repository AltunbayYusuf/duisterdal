// Wat er onder water te zien is: bundels zonlicht die schuin naar beneden vallen, en scholen vissen die om de torens draaien.
import * as THREE from 'three';
import { fishParts } from './fishes.js';
import { sharedGeo } from './build.js';
import { shared, solid } from './material.js';
import { hash } from '../core/util.js';

const { atan2, cos, sin, PI } = Math, BOX = 84;

/** Bundels licht, als dunne vlakken die steeds om de speler heen blijven staan. Hangt aan het wateroppervlak. */
export function seabed(sea) {
  const N = 30, g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1), seed = new Float32Array(N * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = hash(i, 5, 811);
  g.index = p.index;
  g.setAttribute('position', p.attributes.position);
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  g.instanceCount = N;
  const u = { uTime: shared.uTime, uCam: { value: new THREE.Vector3() }, uSun: shared.uSunDir, uColor: { value: new THREE.Color(0.6, 1, 1) }, uPower: { value: 0.2 } };
  const rays = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aSeed; uniform vec3 uCam, uSun; uniform float uTime; varying vec2 vP; varying float vA;
      void main() {
        vec2 c = mod(aSeed.xz * ${BOX.toFixed(1)} - uCam.xz, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)};
        vec3 top = vec3(uCam.x + c.x, -0.35, uCam.z + c.y), axis = -normalize(vec3(uSun.x * 0.6, max(uSun.y, 0.75), uSun.z * 0.6));
        vec3 mid = top + axis * (0.5 - position.y) * 15.0, side = normalize(cross(axis, mid - uCam));
        vP = position.xy;
        vA = (0.35 + 0.65 * sin(uTime * (0.25 + aSeed.w * 0.3) + aSeed.y * 40.0)) * (1.0 - smoothstep(0.7, 1.0, length(c) / ${(BOX / 2).toFixed(1)})) * smoothstep(2.0, 7.0, length(c));
        gl_Position = projectionMatrix * viewMatrix * vec4(mid + side * position.x * (1.0 + aSeed.w * 3.4) * (1.3 - position.y * 0.6), 1.0);
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uPower; varying vec2 vP; varying float vA;
      void main() { float a = max(vA, 0.0) * pow(1.0 - abs(vP.x) * 2.0, 1.6) * smoothstep(-0.5, 0.1, vP.y); if (a < 0.004) discard; gl_FragColor = vec4(uColor * uPower * a, 1.0); }`,
  }));
  rays.frustumCulled = false;
  rays.renderOrder = 3;
  rays.position.y = 0;
  sea.add(rays);
  sea.userData.below = (cam, sky) => {
    rays.visible = shared.uSea.value.z > 0.5;
    u.uCam.value.copy(cam);
    u.uPower.value = 0.05 + 0.16 * Math.min(1, sky.sun.intensity * 0.6);
  };
}

const KINDS = {
  sardien: { l: 0.62, h: 0.2, body: '#c8dcec', fin: '#8aa4bc', belly: '#ffffff', stripe: '#6a8ab0' },
  goudvis: { l: 0.56, h: 0.3, body: '#ff9a3a', fin: '#ffd08a', belly: '#ffe8c0' },
  doktervis: { l: 0.7, h: 0.42, body: '#2f7ae8', fin: '#ffe04a', belly: '#6ab0ff', stripe: '#14204a' },
  clown: { l: 0.52, h: 0.28, body: '#ff7a2a', fin: '#2a2030', belly: '#ff9a4a', stripe: '#ffffff' },
  snoep: { l: 0.6, h: 0.34, body: '#ff7ac0', fin: '#ffe04a', belly: '#ffd0ec', stripe: '#c04ae0' },
};
/** Een school vissen die rondjes zwemt om (x, y, z). Geeft iets met een `tick` voor world.moving. */
export function school(world, { x, y, z, R = 9, n = 34, kind = 'sardien', speed = 2.2, high = 3, spread = 2.6 }) {
  const m = new THREE.InstancedMesh(sharedGeo(fishParts(KINDS[kind])), solid, n), o = new THREE.Object3D(), way = hash(x, z, 813) < 0.5 ? -1 : 1, w = (speed / R) * way;
  const off = Array.from({ length: n }, (_, i) => { const a = hash(i, 1, 814) * 2 * PI, r = Math.sqrt(hash(i, 2, 814)); return [cos(a) * r * spread, (hash(i, 3, 814) - 0.5) * spread * 0.9, sin(a) * r * spread * 0.32, hash(i, 4, 814) * 6, 0.75 + hash(i, 5, 814) * 0.5]; });
  m.frustumCulled = false;
  m.position.set(x, y, z);
  world.group.add(m);
  world.moving.push(m);
  let t = hash(z, x, 815) * 60, shy = 0;
  m.userData.tick = (dt) => {
    // Kom je dichtbij, dan schieten ze even uit elkaar
    const e = world.eye, a0 = t * w, cx = x + sin(a0) * R, cz = z + cos(a0) * R, near = e && Math.hypot(e.x - cx, e.z - cz) < 4.5 && Math.abs(e.y - y) < 4;
    shy += ((near ? 1 : 0) - shy) * Math.min(1, dt * (near ? 7 : 0.8));
    t += dt * (1 + shy * 1.6);
    const s = 1 + shy * 1.5, H = Math.max(0, high);
    for (let i = 0; i < n; i++) {
      const [ox, oy, oz, p, k] = off[i], a = t * w + (ox / R) * s, r = R + oz * s * 3 + sin(t * 0.6 + p) * 0.4, yy = oy * s + sin(t * 0.35 + ox * 0.16) * H * 0.5;
      o.position.set(sin(a) * r, yy, cos(a) * r);
      o.rotation.set(0, atan2(sin(a) * way, cos(a) * way) + sin(t * 9 * k + p) * 0.2, 0);
      o.scale.setScalar(k);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  m.userData.tick(0);
  return m;
}
