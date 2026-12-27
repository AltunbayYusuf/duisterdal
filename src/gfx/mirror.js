// Een echte spiegel: alles wordt nog eens getekend van de andere kant van het water (of van een gladde vloer).
// Er is er altijd maar één tegelijk, en alleen als er ook iets te spiegelen valt.
import * as THREE from 'three';

/** Lagen: GHOST zie je alleen in de spiegel, PLAIN zie je overal behalve in de spiegel. */
export const GHOST = 2, PLAIN = 3;
/** Zet iets, met alles wat eraan hangt, in een laag. Laag 0 is gewoon: hier en in de spiegel. */
export function layer(obj, n) { obj.traverse((o) => o.layers.set(n)); return obj; }

/** Voor elke shader waar de spiegel in te zien is. Met een plek op het vlak geeft `mirrored(plek, rimpel)` wat je daar ziet. */
export const reflection = { uMirror: { value: null }, uMirrorMat: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 } };
export const MIRRORED = `
uniform sampler2D uMirror;
uniform mat4 uMirrorMat;
uniform float uMirrorOn;
vec3 mirrored(vec3 p, vec2 ripple) {
  vec4 s = uMirrorMat * vec4(p, 1.0);
  return texture2D(uMirror, clamp(s.xy / s.w + ripple, 0.002, 0.998)).rgb;
}`;

const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const at = new THREE.Vector3(), q = new THREE.Vector4(), cut = new THREE.Vector4(), plane = new THREE.Plane(), UP = new THREE.Vector3(0, 1, 0);

export class Mirror {
  constructor() {
    this.camera = new THREE.PerspectiveCamera();
    this.camera.layers.enable(GHOST);
    this.y = null; // hoogte van het vlak, of null als er niets te spiegelen valt
    this.k = 0; // van 0 naar 1: zo springt een spiegelbeeld niet ineens in beeld
  }

  resize(w, h) {
    this.target?.dispose();
    this.target = new THREE.WebGLRenderTarget(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), { type: THREE.HalfFloatType });
    reflection.uMirror.value = this.target.texture;
  }

  /** want = hoogte van het vlak waar je nu in kunt kijken, of null. */
  update(dt, want, snap) {
    if (want != null && this.y != null && Math.abs(want - this.y) > 0.5) this.k = 0; // een andere spiegel
    if (want != null) this.y = want;
    this.k = Math.min(1, Math.max(0, this.k + (want == null ? -dt : dt) * (snap ? 1e3 : 3)));
    if (!this.k) this.y = null;
    reflection.uMirrorOn.value = this.k;
  }

  /** Zet de spiegelcamera onder het vlak, precies tegenover `cam`. Alles onder het vlak valt weg. */
  aim(cam) {
    const c = this.camera, m = cam.matrixWorld;
    c.position.setFromMatrixPosition(m);
    c.position.y = 2 * this.y - c.position.y;
    c.up.set(0, 1, 0).transformDirection(m);
    c.up.y *= -1;
    at.set(0, 0, -1).transformDirection(m);
    at.y *= -1;
    c.lookAt(at.add(c.position));
    c.near = cam.near;
    c.far = cam.far;
    c.projectionMatrix.copy(cam.projectionMatrix);
    c.updateMatrixWorld();
    reflection.uMirrorMat.value.copy(BIAS).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // Het voorste vlak van het beeld wordt het wateroppervlak zelf (Lengyel, 'Oblique View Frustum Depth Projection and Clipping').
    plane.setFromNormalAndCoplanarPoint(UP, at.set(0, this.y - 0.02, 0)).applyMatrix4(c.matrixWorldInverse);
    cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = c.projectionMatrix.elements;
    q.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cut.multiplyScalar(2 / cut.dot(q));
    e[2] = cut.x; e[6] = cut.y; e[10] = cut.z + 1; e[14] = cut.w;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  /** Tekent het spiegelbeeld. `hide` = wat er even niet mag staan, `dome` = de lucht, want die reist met de camera mee. */
  render(r, scene, cam, dome, hide) {
    if (this.y == null || !this.target) return false;
    this.aim(cam);
    const { autoUpdate } = r.shadowMap, { y } = dome.position, seen = hide.map((o) => o.visible);
    r.shadowMap.autoUpdate = false; // de schaduwen van het vorige beeld zijn goed genoeg
    for (const o of hide) o.visible = false;
    dome.position.y = this.camera.position.y;
    r.setRenderTarget(this.target);
    r.clear();
    r.render(scene, this.camera);
    dome.position.y = y;
    dome.updateMatrixWorld();
    hide.forEach((o, i) => { o.visible = seen[i]; });
    r.shadowMap.autoUpdate = autoUpdate;
    return true;
  }
}
