// Nabewerking: gloed rond licht, zonnestralen, kleuren en een vignet.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const make = (uniforms, frag, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: `varying vec2 vUv;\n${frag}`, depthTest: false, depthWrite: false, toneMapped: false, ...o });

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.levels = [];
    this.down = make({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, `
      uniform sampler2D t; uniform vec2 px; uniform float first;
      void main() {
        vec3 c = texture2D(t, vUv).rgb * 0.5;
        for (int i = 0; i < 4; i++) c += texture2D(t, vUv + px * vec2(i < 2 ? -1.0 : 1.0, mod(float(i), 2.0) < 0.5 ? -1.0 : 1.0)).rgb * 0.125;
        if (first > 0.5) { c = min(c, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.05, 2.3, l); }
        gl_FragColor = vec4(c, 1.0);
      }`);
    this.up = make({ t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, `
      uniform sampler2D t; uniform vec2 px; uniform float k;
      void main() {
        vec3 c = texture2D(t, vUv).rgb * 4.0;
        c += (texture2D(t, vUv + vec2(px.x, 0.0)).rgb + texture2D(t, vUv - vec2(px.x, 0.0)).rgb + texture2D(t, vUv + vec2(0.0, px.y)).rgb + texture2D(t, vUv - vec2(0.0, px.y)).rgb) * 2.0;
        c += texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb;
        gl_FragColor = vec4(c / 16.0 * k, 1.0);
      }`, { blending: THREE.AdditiveBlending, transparent: true });
    this.rays = make({ t: { value: null }, sun: { value: new THREE.Vector2() }, aspect: { value: 1 } }, `
      uniform sampler2D t; uniform vec2 sun; uniform float aspect;
      void main() {
        vec2 step_ = (sun - vUv) / 28.0, p = vUv;
        float s = 0.0, w = 1.0, tot = 0.0;
        p += step_ * fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5);
        for (int i = 0; i < 28; i++) { vec2 q = clamp(p, 0.001, 0.999); s += (1.0 - texture2D(t, q).a) * w; tot += w; w *= 0.955; p += step_; }
        vec2 d = (vUv - sun) * vec2(aspect, 1.0);
        gl_FragColor = vec4(vec3(s / tot * exp(-dot(d, d) * 2.2)), 1.0);
      }`);
    this.final = make({ t: { value: null }, bloom: { value: null }, ray: { value: null }, rayColor: { value: new THREE.Color() }, bloomK: { value: 0.7 }, exposure: { value: 1.12 }, hurt: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, edge: { value: new THREE.Color(0, 0, 0) }, edgeK: { value: 0 }, sat: { value: 1.06 }, fade: { value: 0 }, time: { value: 0 }, under: { value: 0 }, depth: { value: null }, ink: { value: 0 }, hatch: { value: 0 }, px: { value: new THREE.Vector2() } }, `
      uniform sampler2D t, bloom, ray; uniform vec3 rayColor, tint, edge; uniform float bloomK, exposure, hurt, sat, edgeK, fade, time, under;
      uniform sampler2D depth; uniform float ink, hatch; uniform vec2 px;
      // Eén gedeeld door de afstand. Op een vlak stuk verandert dat gelijkmatig, dus alles wat schokt is een rand. Het eerste honderdste van de diepte is voor je handen.
      float inv(vec2 q) { float d = texture2D(depth, q).r; return d < 0.01 ? mix(50.0, 0.1, d * 100.0) + 100.0 : mix(12.5, 0.001, d); }
      vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main() {
        vec2 uv = vUv;
        if (under > 0.5) uv += vec2(sin(uv.y * 24.0 + time * 2.2), cos(uv.x * 20.0 + time * 1.8)) * 0.0035;
        vec3 c = texture2D(t, uv).rgb + texture2D(bloom, uv).rgb * bloomK + texture2D(ray, uv).r * rayColor;
        c = aces(c * exposure * tint);
        c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, sat);
        c = pow(max(c, 0.0), vec3(1.0 / 2.2));
        if (ink > 0.0) {
          vec2 w = uv + vec2(sin(uv.y * 190.0), sin(uv.x * 230.0)) * px * 0.55;
          float o = inv(w), n = abs(inv(w + vec2(px.x, 0.0)) + inv(w - vec2(px.x, 0.0)) + inv(w + vec2(0.0, px.y)) + inv(w - vec2(0.0, px.y)) - 4.0 * o) / (o > 100.0 ? o - 100.0 : o);
          float L = dot(c, vec3(0.3, 0.59, 0.11)), s = gl_FragCoord.x + gl_FragCoord.y, z = gl_FragCoord.x - gl_FragCoord.y;
          float h = (1.0 - smoothstep(0.42, 0.6, L)) * step(mod(s, 7.0), 1.6) + (1.0 - smoothstep(0.22, 0.38, L)) * step(mod(z, 7.0), 1.6);
          c = mix(c, vec3(0.1, 0.09, 0.13), clamp(h, 0.0, 1.0) * hatch * 0.4);
          c = mix(c, vec3(0.05, 0.045, 0.09), smoothstep(0.014, 0.06, n) * ink * smoothstep(0.0065, 0.02, o));
        }
        vec2 d = (vUv - 0.5) * vec2(1.15, 1.0);
        float v = dot(d, d);
        c *= 1.0 - v * 0.42;
        c = mix(c, edge, clamp(v * 2.2 * edgeK, 0.0, 0.8));
        c = mix(c, vec3(0.62, 0.02, 0.02), clamp((v * 2.6 + 0.08) * hurt, 0.0, 0.75));
        c = mix(c, vec3(0.0), fade);
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0);
      }`);
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    this.black.needsUpdate = true;
  }

  resize(w, h, { samples = 4, bloom = true, rays = true } = {}) {
    this.dispose();
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, ...(this.lines && { depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }) });
    this.final.uniforms.depth.value = this.main.depthTexture || null;
    this.final.uniforms.px.value.set(1 / w, 1 / h).multiplyScalar(Math.max(1, h / 900));
    this.w = w; this.h = h;
    if (bloom) for (let i = 0, a = w, b = h; i < 5 && Math.min(a, b) > 16; i++) this.levels.push(new THREE.WebGLRenderTarget((a = Math.ceil(a / 2)), (b = Math.ceil(b / 2)), o));
    this.ray = rays ? new THREE.WebGLRenderTarget(Math.ceil(w / 4), Math.ceil(h / 4), o) : null;
  }

  dispose() {
    this.main?.depthTexture?.dispose();
    this.main?.dispose();
    this.ray?.dispose();
    for (const l of this.levels) l.dispose();
    this.levels = [];
  }

  pass(mat, target) {
    this.quad.material = mat;
    this.r.setRenderTarget(target);
    this.r.render(this.quad, this.cam);
  }

  /** Tekent het eindbeeld. sunUv = plek van de zon op het scherm, of null. */
  finish(sunUv, rayColor) {
    const r = this.r, auto = r.autoClear;
    r.autoClear = false;
    let src = this.main;
    this.levels.forEach((l, i) => {
      this.down.uniforms.t.value = src.texture;
      this.down.uniforms.px.value.set(1 / src.width, 1 / src.height);
      this.down.uniforms.first.value = i ? 0 : 1;
      this.pass(this.down, l);
      src = l;
    });
    for (let i = this.levels.length - 1; i > 0; i--) {
      const a = this.levels[i];
      this.up.uniforms.t.value = a.texture;
      this.up.uniforms.px.value.set(1 / a.width, 1 / a.height);
      this.up.uniforms.k.value = 0.85;
      this.pass(this.up, this.levels[i - 1]);
    }
    const f = this.final.uniforms, rays = this.ray && sunUv;
    if (rays) {
      this.rays.uniforms.t.value = this.main.texture;
      this.rays.uniforms.sun.value.copy(sunUv);
      this.rays.uniforms.aspect.value = this.w / this.h;
      this.pass(this.rays, this.ray);
      f.rayColor.value.copy(rayColor);
    }
    f.t.value = this.main.texture;
    f.bloom.value = this.levels[0]?.texture || this.black;
    f.ray.value = rays ? this.ray.texture : this.black;
    this.pass(this.final, null);
    r.autoClear = auto;
  }
}
