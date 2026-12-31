// Het podium: renderer, scène, lucht, licht, water en nabewerking bij elkaar.
import * as THREE from 'three';
import { Sky } from './sky.js';
import { Post } from './post.js';
import { Particles, Air, Lights } from './particles.js';
import { Fx } from './fx.js';
import { makeWater, WATER_Y } from './water.js';
import { makeClouds } from './cloudsea.js';
import { Mirror, PLAIN } from './mirror.js';
import { shared } from './material.js';

export const QUALITY = {
  laag: { name: 'Laag', scale: 0.75, shadow: 0, radius: 3, samples: 0, bloom: false, rays: false, lights: 3, dust: 0.45, grass: 40, mirror: 0.5 },
  middel: { name: 'Middel', scale: 1, shadow: 1024, radius: 4, samples: 0, bloom: true, rays: false, lights: 5, dust: 0.8, grass: 58, mirror: 0.5 },
  hoog: { name: 'Hoog', scale: 1.5, shadow: 2048, radius: 5, samples: 4, bloom: true, rays: true, lights: 7, dust: 1, grass: 76, mirror: 0.6, all: true }, // all: ook gewoon water weerspiegelt echt
};

export class Stage {
  /** Zonder canvas (in tests) wordt er niets getekend, maar werkt al het andere gewoon. */
  constructor(canvas) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.08, 1000);
    this.camera.rotation.order = 'YXZ';
    this.camera.layers.enable(PLAIN);
    this.scene.add(this.camera);
    this.mirror = new Mirror();
    this.mirrors = true; // mag gewoon water echt weerspiegelen? Gaat uit als de computer het niet bijhoudt
    // Handen en wapen: een eigen scène, zodat ze nooit door een muur steken.
    this.viewScene = new THREE.Scene();
    this.viewCamera = new THREE.PerspectiveCamera(58, 1, 0.02, 10);
    this.viewHemi = new THREE.HemisphereLight('#fff', '#666', 1.5);
    this.viewSun = new THREE.DirectionalLight('#fff', 2);
    this.viewLamp = new THREE.PointLight('#ffc080', 0, 8, 1.4);
    this.viewLamp.position.set(-0.6, 0.5, 0.2);
    this.viewScene.add(this.viewHemi, this.viewSun, this.viewSun.target, this.viewLamp);
    this.particles = new Particles(this.scene);
    this.lights = new Lights(this.scene, 6);
    this.fx = new Fx(this.scene, this.particles, this.lights);
    this.air = new Air(this.scene);
    this.sky = new Sky(this.scene);
    this.lamp = this.lights.add({ x: 0, y: 0, z: 0, color: '#ffd8a0', power: 0, range: 17, first: true });
    this.time = 0;
    if (canvas) {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.renderer.autoClear = false;
      this.renderer.info.autoReset = false;
      this.post = new Post(this.renderer);
    }
    this.quality = 'middel';
  }

  /** De zee rond het eiland waar je nu bent; elk eiland heeft zijn eigen. */
  useSea(world) {
    if (this.water) this.water.visible = false;
    if (!world.sea) this.scene.add((world.sea = world.land.float ? makeClouds(this.sky) : makeWater(world.terrain, this.sky)));
    this.water = world.sea;
  }

  setQuality(q, ...worlds) {
    this.quality = q;
    const o = QUALITY[q];
    this.lights.setCount(o.lights);
    this.sky.setShadow(o.shadow);
    this.particles.amount = this.air.amount = o.dust;
    if (this.renderer) { this.renderer.shadowMap.enabled = o.shadow > 0; this.renderer.shadowMap.needsUpdate = true; }
    for (const w of worlds) if (w) { w.setRadius(o.radius); w.grassRange = o.grass; }
    this.scene.traverse((m) => { if (m.material && !m.isPoints) for (const k of Array.isArray(m.material) ? m.material : [m.material]) k.needsUpdate = true; });
    this.resize();
  }

  resize(w = this.w, h = this.h) {
    this.w = w; this.h = h;
    if (!this.renderer || !w) return;
    const o = QUALITY[this.quality], dpr = o.scale < 1 ? o.scale : Math.min(globalThis.devicePixelRatio || 1, o.scale);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.post.resize(Math.max(2, Math.round(w * dpr)), Math.max(2, Math.round(h * dpr)), o);
    this.mirror.resize(w * dpr * o.mirror, h * dpr * o.mirror);
    this.camera.aspect = this.viewCamera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.viewCamera.updateProjectionMatrix();
  }

  /** Op papier zie je lijnen van inkt, en alleen de kleuren die er al zijn. o = { pen: [rood, geel, blauw], pour }, of niets. */
  paper(o) {
    const pen = o?.pen || [1, 1, 1], { post } = this;
    shared.uPen.value.set(...pen, o ? 1 : 0);
    if (o?.pour) shared.uPour.value.set(...o.pour); else shared.uPour.value.w = 0;
    if (!post) return;
    if (!!post.lines !== !!o) { post.lines = !!o; this.resize(); } // alleen hier is de diepte van het beeld nodig
    post.final.uniforms.ink.value = o ? 1 : 0;
    post.final.uniforms.hatch.value = o ? 1 - (pen[0] + pen[1] + pen[2]) / 3 : 0;
  }

  /** Alles wat uit zichzelf beweegt. mood komt uit game/mood.js. */
  update(dt, clock, mood) {
    this.time += dt;
    shared.uTime.value = this.time % 3600;
    shared.uWind.value = mood.wind ?? 1;
    shared.uDim.value = mood.dim ?? 1;
    this.paper(mood.paper);
    const cam = this.camera.position;
    this.sky.update(dt, clock, mood, cam);
    const dark = mood.indoor ? 1 : 1 - this.sky.day;
    shared.uLit.value = 0.18 + dark * 0.95;
    this.lamp.x = cam.x; this.lamp.y = cam.y + (mood.indoor ? 0.8 : 0.1); this.lamp.z = cam.z; // binnen boven je hoofd, anders wordt een muur vlak voor je neus wit
    this.lamp.power = 9 * dark * (mood.lamp ?? 1);
    this.lights.update(dt, cam);
    this.particles.update(dt);
    this.air.update(dt, mood.air || {}, cam, mood.indoor ? 0.6 : 0.25 + this.sky.day * 0.75);
    this.fx.update(dt);
    if (this.water) { this.water.visible = !mood.indoor; this.water.userData.update(cam); }
    this.fx.low = mood.indoor ? -1e9 : WATER_Y;
    // In welk vlak kun je nu kijken? Binnen een gladde vloer, buiten het water als het dichtbij genoeg is.
    const need = mood.indoor ? 0 : this.water?.userData.need(this.camera) || 0, y = mood.indoor ? mood.mirror ?? null : need > 1 || (need && this.mirrors && QUALITY[this.quality].all) ? WATER_Y : null;
    this.mirror.update(dt, y != null && cam.y > y + 0.03 ? y : null, mood.snap);
    // Zelfde licht op de handen als op de wereld
    const inv = this.camera.quaternion.clone().invert();
    this.viewHemi.color.copy(this.sky.hemi.color);
    this.viewHemi.groundColor.copy(this.sky.hemi.groundColor);
    this.viewHemi.intensity = this.sky.hemi.intensity * (mood.indoor ? 1.5 : 1.1);
    this.viewSun.color.copy(this.sky.sun.color);
    this.viewSun.intensity = this.sky.sun.intensity * 0.8;
    this.viewSun.position.copy(this.sky.sun.position).sub(this.sky.sun.target.position).normalize().applyQuaternion(inv);
    this.viewLamp.intensity = 0.5 + dark * 1.4;
    this.viewScene.environmentIntensity = 0;
  }

  render() {
    const r = this.renderer;
    if (!r) return;
    r.info.reset();
    r.setClearColor(0x000000, 1);
    if (this.scene.background) r.setClearColor(this.scene.background, 1);
    const bg = this.scene.background;
    this.scene.background = null;
    // Eerst de spiegel. Daarna staat alles al op zijn plek en hoeft dat niet nog eens uitgerekend te worden.
    this.scene.matrixWorldAutoUpdate = !this.mirror.render(r, this.scene, this.camera, this.sky.dome, this.water ? [this.water] : []);
    const { lines } = this.post, gl = lines && r.getContext(), on = shared.uPen.value.w;
    r.setRenderTarget(this.post.main);
    r.clear();
    r.render(this.scene, this.camera);
    this.scene.matrixWorldAutoUpdate = true;
    this.scene.background = bg;
    if (this.viewScene.visible) {
      if (lines) gl.depthRange(0, 0.01); else r.clearDepth(); // zo blijft de diepte van de wereld bewaard, voor de lijnen
      shared.uPen.value.w = 0; // jij bent wel ingekleurd
      r.render(this.viewScene, this.viewCamera);
      shared.uPen.value.w = on;
    }
    if (lines) gl.depthRange(0, 1);
    // Zonnestralen alleen als de zon in beeld (of net erbuiten) staat
    let uv = null;
    const d = this.sky.dir, s = this.sky.sun;
    if (!bg && d.y > -0.02 && s.intensity > 0.2) {
      const p = this.sunPos ||= new THREE.Vector3();
      p.copy(this.camera.position).addScaledVector(d, 500).project(this.camera);
      if (p.z < 1 && Math.abs(p.x) < 1.6 && Math.abs(p.y) < 1.6) uv = (this.sunUv ||= new THREE.Vector2()).set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
      if (uv) (this.rayColor ||= new THREE.Color()).copy(s.color).multiplyScalar(0.055 * s.intensity * Math.max(0, 1 - Math.max(Math.abs(p.x), Math.abs(p.y)) / 1.6) * (1 + (1 - Math.min(1, d.y * 2.4)) * 1.2));
    }
    this.post.finish(uv, this.rayColor);
  }
}
