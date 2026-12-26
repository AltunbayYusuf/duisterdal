// Lucht, zon, maan, sterren, wolken en het licht dat daarbij hoort.
import * as THREE from 'three';
import { shared, HAZE } from './material.js';
import { clamp, lerp, smooth } from '../core/util.js';

const C = (h) => new THREE.Color(h);
const NIGHT_TOP = C('#0a1230'), NIGHT_LOW = C('#1c2a4c'), DUSK_LOW = C('#f0905a'), DUSK_TOP = C('#5a5a9a');
const SUN_DAY = C('#fff2d8'), SUN_DUSK = C('#ff9a50'), MOON = C('#8fb0ff');

const DOME_FRAG = `
varying vec3 vDir;
uniform vec3 uTop, uLow, uDisc;
uniform float uNight, uTime;
${HAZE}
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
void main() {
  vec3 d = normalize(vDir);
  float up = max(d.y, 0.0);
  vec3 col = mix(uLow, uTop, pow(smoothstep(0.0, 0.62, up), 0.75));
  col = mix(col, haze(col, d), 1.0);
  // Vierkante zon en maan, zoals het hoort in een wereld van blokken.
  vec3 side = normalize(cross(uSunDir, vec3(0.0, 0.0, 1.0))), top = cross(side, uSunDir);
  vec2 q = vec2(dot(d, side), dot(d, top));
  float s = dot(d, uSunDir);
  if (s > 0.0 && max(abs(q.x), abs(q.y)) < 0.06) col = uDisc;
  if (s < 0.0 && max(abs(q.x), abs(q.y)) < 0.045) {
    vec2 c = floor((q + 0.045) / 0.018);
    float crater = h13(vec3(c, 3.0)) > 0.68 ? 0.62 : 1.0;
    col = mix(col, vec3(1.5, 1.6, 1.9) * crater, uNight);
  }
  // Sterren op een raster per kubusvlak.
  if (uNight > 0.02 && d.y > 0.0) {
    vec3 a = abs(d); float m = max(a.x, max(a.y, a.z));
    vec3 cell = floor(d / m * 90.0);
    float r = h13(cell + 7.0);
    vec3 f = fract(d / m * 90.0);
    float dotty = step(max(abs(f.x - 0.5), max(abs(f.y - 0.5), abs(f.z - 0.5))), 0.5);
    if (r > 0.9935) col += vec3(0.9, 0.95, 1.2) * uNight * dotty * smoothstep(0.0, 0.25, d.y) * (0.5 + 0.7 * sin(uTime * 2.0 + r * 9000.0) * 0.5 + 0.35);
  }
  gl_FragColor = vec4(col, 0.0); // alfa 0 = lucht, daar komen de zonnestralen vandaan
}`;

const CLOUD_FRAG = `
varying vec3 vWorld;
uniform vec3 uLow, uCloud, uShade, uCam;
uniform float uTime, uCover, uLayer;
${HAZE}
float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float cloud(vec2 c) { return n(c * 0.13) * 0.62 + n(c * 0.31 + 9.0) * 0.38; }
void main() {
  vec2 c = floor((vWorld.xz + vec2(uTime * 1.6, uTime * 0.5)) / 8.0);
  float v = cloud(c), edge = 1.0 - uCover - uLayer * 0.035;
  if (v < edge) discard;
  float lit = step(cloud(c + vec2(uSunDir.x > 0.0 ? 1.0 : -1.0, 0.0)), edge);
  float dist = length(vWorld.xz - uCam.xz);
  vec3 col = mix(uShade, uCloud, 0.45 + 0.4 * lit + uLayer * 0.25);
  col = mix(col, haze(uLow, vWorld - uCam), smoothstep(120.0, 620.0, dist));
  gl_FragColor = vec4(col, (1.0 - smoothstep(420.0, 680.0, dist)) * 0.82);
}`;

export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.u = { uTop: { value: C('#4f9fe8') }, uLow: { value: C('#bfe0f2') }, uDisc: { value: C('#fff') }, uNight: { value: 0 }, uTime: shared.uTime, uSunDir: shared.uSunDir, uSunGlow: shared.uSunGlow };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthTest: false, blending: THREE.NoBlending, vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: DOME_FRAG }));
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    this.clouds = new THREE.Group();
    this.cu = { uLow: this.u.uLow, uCloud: { value: C('#fff') }, uShade: { value: C('#c8d8e8') }, uCam: { value: new THREE.Vector3() }, uTime: shared.uTime, uCover: { value: 0.46 }, uSunDir: shared.uSunDir, uSunGlow: shared.uSunGlow };
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.ShaderMaterial({ uniforms: { ...this.cu, uLayer: { value: i } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: CLOUD_FRAG }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = i * 2.2;
      m.renderOrder = -9 + (2 - i);
      this.clouds.add(m);
    }
    this.sun = new THREE.DirectionalLight('#fff', 3);
    this.sun.castShadow = true;
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -44; c.right = c.top = 44; c.near = 1; c.far = 190;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.05;
    this.hemi = new THREE.HemisphereLight('#cfe4ff', '#6a5a48', 1.6);
    this.fog = new THREE.Fog('#bfe0f2', 60, 300);
    scene.add(this.dome, this.clouds, this.sun, this.sun.target, this.hemi);
    scene.fog = this.fog;
    this.dir = new THREE.Vector3();
    this.day = 1;
    this.cur = null;
    this.flash = 0;
  }

  setShadow(size) {
    this.sun.castShadow = size > 0;
    if (size > 0 && this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
  }

  /**
   * mood: { sky, fog, near, far, light, cover, mist: [hoeveelheid, onder, boven], indoor, ambient, rain }
   * clock: 0 = middernacht, 0.5 = middag.
   */
  update(dt, clock, mood, cam) {
    // Vloeiend van de ene sfeer naar de andere.
    const m = this.cur ||= { sky: C(mood.sky), fog: C(mood.fog), near: mood.near, far: mood.far, light: mood.light, cover: mood.cover, cloud: C(mood.cloud || '#ffffff'), mist: [...mood.mist], rain: 0 };
    const k = mood.snap ? 1 : 1 - Math.exp(-dt * 0.9);
    m.sky.lerp(C(mood.sky), k);
    m.fog.lerp(C(mood.fog), k);
    m.cloud.lerp(C(mood.cloud || '#ffffff'), k);
    for (const n of ['near', 'far', 'light', 'cover']) m[n] = lerp(m[n], mood[n], k);
    m.rain = lerp(m.rain, mood.rain || 0, k);
    for (let i = 0; i < 3; i++) m.mist[i] = lerp(m.mist[i], mood.mist[i], k);

    const a = (clock - 0.25) * Math.PI * 2;
    this.dir.set(Math.cos(a), Math.sin(a), 0.42).normalize();
    const y = this.dir.y, day = smooth(-0.12, 0.28, y), dusk = clamp(1 - Math.abs(y - 0.04) / 0.3, 0, 1) * (mood.indoor ? 0 : 1), night = 1 - smooth(-0.2, 0.08, y);
    this.day = day;
    this.night = night;
    const u = this.u;
    if (mood.indoor) {
      this.dome.visible = this.clouds.visible = false;
      this.sun.intensity = 0;
      this.hemi.color.copy(m.sky);
      this.hemi.groundColor.copy(m.fog).lerp(m.sky, 0.35);
      this.hemi.intensity = mood.ambient ?? 1.1;
      this.fog.color.copy(m.fog);
      this.fog.near = mood.near;
      this.fog.far = mood.far;
      shared.uSunGlow.value.setRGB(0, 0, 0);
      shared.uMist.value.set(mood.mist[0], mood.mist[1], mood.mist[2]);
      if (this.scene.background) this.scene.background.copy(this.fog.color); else this.scene.background = this.fog.color.clone();
      return;
    }
    this.scene.background = null;
    this.dome.visible = this.clouds.visible = true;
    this.flash = Math.max(0, this.flash - dt * 3.5);
    const wet = 1 - m.rain * 0.45;
    u.uTop.value.copy(NIGHT_TOP).lerp(m.sky, day).lerp(DUSK_TOP, dusk * 0.4).multiplyScalar(wet).addScalar(this.flash * 0.6);
    u.uLow.value.copy(NIGHT_LOW).lerp(m.fog, day * 0.94 + 0.06).lerp(DUSK_LOW, dusk * 0.52 * (1 - m.rain * 0.7)).multiplyScalar(wet).addScalar(this.flash * 0.4);
    u.uNight.value = night * (1 - m.rain);
    u.uDisc.value.copy(SUN_DAY).lerp(SUN_DUSK, dusk).multiplyScalar(lerp(7, 5, dusk) * (1 - m.rain * 0.9)).add(u.uLow.value);
    shared.uSunDir.value.copy(this.dir);
    shared.uSunGlow.value.copy(SUN_DAY).lerp(SUN_DUSK, dusk).multiplyScalar((0.16 + dusk * 0.9) * smooth(-0.25, 0, y) * (1 - m.rain * 0.85));
    this.fog.color.copy(u.uLow.value);
    this.fog.near = m.near * wet;
    this.fog.far = m.far * lerp(0.8, 1, day) * wet;
    shared.uMist.value.set(clamp(m.mist[0] + dusk * 0.12 + night * 0.08, 0, 0.92), m.mist[1], m.mist[2]);
    this.cu.uCloud.value.copy(MOON).multiplyScalar(0.14).lerp(C('#ffffff'), day).lerp(DUSK_LOW, dusk * 0.5).multiplyScalar(lerp(1, 0.6, m.rain)).multiply(m.cloud);
    this.cu.uShade.value.copy(this.cu.uCloud.value).multiplyScalar(0.66).lerp(u.uTop.value, 0.25);
    this.cu.uCover.value = m.cover + m.rain * 0.2;
    this.cu.uCam.value.copy(cam);

    // Overdag de zon, 's nachts de maan. Rond de horizon dooft het licht, zodat de schaduw niet verspringt.
    const sunUp = smooth(0.02, 0.2, y), moonUp = smooth(0.06, 0.26, -y), L = this.sun;
    const from = y > 0 ? this.dir : this.dir.clone().negate();
    L.color.copy(y > 0 ? SUN_DAY : MOON).lerp(SUN_DUSK, y > 0 ? dusk * 0.8 : 0);
    L.intensity = (y > 0 ? 3.5 * sunUp : 0.75 * moonUp) * m.light * (1 - m.rain * 0.62);
    // De schaduwkaart schuift mee in stappen van hele texels, anders gaan randen trillen.
    const texel = 88 / (L.shadow.mapSize.x || 1024), t = L.target.position;
    t.set(Math.round(cam.x / texel) * texel, Math.round(cam.y / texel) * texel, Math.round(cam.z / texel) * texel);
    L.position.copy(t).addScaledVector(from, 95);
    this.hemi.color.copy(u.uTop.value).lerp(C('#ffffff'), 0.35 * day);
    this.hemi.groundColor.copy(C('#1a2238')).lerp(C('#7a6a52'), day).lerp(m.fog, 0.2 * day);
    this.hemi.intensity = lerp(1.15, 1.75, day) * m.light * (1 + this.flash * 2);
    this.dome.position.copy(cam);
    this.clouds.position.set(cam.x, 105, cam.z);
  }
}
