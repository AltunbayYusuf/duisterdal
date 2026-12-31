// Eén materiaal voor bijna alles: kleur per hoekpunt × pixeltexture, met wind, gloed en mist.
import * as THREE from 'three';
import { tileTexture, TEX_SCALE, T } from './textures.js';

/** Gedeelde waarden die elke frame bijgewerkt worden. */
export const shared = {
  uTime: { value: 0 },
  uTiles: { value: tileTexture() },
  uWind: { value: 1 },
  uDim: { value: 1 }, // hoeveel van het vaste licht in een kerker er nog brandt
  uLit: { value: 1 }, // ramen branden 's avonds feller
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSunGlow: { value: new THREE.Color(0, 0, 0) },
  uMist: { value: new THREE.Vector3(0, 0, 1) }, // hoeveelheid, onderkant, bovenkant
  uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, // hier tekenen de blokken van dichtbij
  uSea: { value: new THREE.Vector4(0, -0.3, 0, 0) }, // kun je hier duiken, hoe hoog staat het water, kijk je van onder water, en hoe fel dansen de lichtlijntjes
  uSeaColor: { value: new THREE.Color(0.03, 0.2, 0.34) },
  uPen: { value: new THREE.Vector4(1, 1, 1, 0) }, // op papier: hoeveel rood, geel en blauw er al is, en of je op papier bent
  uPour: { value: new THREE.Vector4(0, 0, 0, 0) }, // een kleur die over het land loopt: vanaf x en z, hoe ver al, en welke (min: hij verdwijnt)
  uShade: { value: 0.6 }, // hoeveel van het gewone licht er overblijft op de muren van een kerker
};

/** Kleur van de mist in een kijkrichting: warmer rond de zon. Ook de lucht en het water gebruiken dit. */
export const HAZE = `
uniform vec3 uSunDir;
uniform vec3 uSunGlow;
vec3 haze(vec3 base, vec3 dir) {
  float d = max(dot(normalize(dir), uSunDir), 0.0);
  return base + uSunGlow * (pow(d, 4.0) * 0.3 + pow(d, 24.0) * 0.45);
}`;

const VERT_PARS = `
attribute vec3 aMat; // x = texture, y = gloed, z = wind
varying vec3 vTile;
varying float vGlow;
varying vec3 vWorld;
uniform float uTime;
uniform float uWind;
`;
const VERT = `
#include <begin_vertex>
vTile = vec3(uv, aMat.x);
vGlow = aMat.y;
if (aMat.z > 0.0) {
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  float gust = sin(uTime * 1.3 + wp.x * 0.35 + wp.z * 0.28) + 0.5 * sin(uTime * 3.1 + wp.x * 1.1 - wp.z * 0.7);
  transformed.x += gust * 0.09 * aMat.z * uWind;
  transformed.z += cos(uTime * 1.1 + wp.z * 0.4) * 0.05 * aMat.z * uWind;
}
`;
const FRAG_PARS = `
varying vec3 vTile;
varying float vGlow;
varying vec3 vWorld;
uniform sampler2DArray uTiles;
uniform float uTime;
uniform vec3 uMist;
uniform vec4 uHole;
uniform vec4 uSea;
uniform vec3 uSeaColor;
uniform float uLit;
uniform vec4 uPen;
uniform vec4 uPour;
${HAZE}
// Een tekening waar nog kleur in moet: wat nog geen potlood heeft gehad, is wit papier met grijs erop
vec3 pencil(vec3 c) {
  vec3 pen = uPen.xyz;
  if (uPour.w != 0.0) {
    float d = distance(vWorld.xz, uPour.xy) + sin(vWorld.x * 0.9 + vWorld.y) * 0.8 + sin(vWorld.z * 1.3 - vWorld.y) * 0.6, in_ = 1.0 - smoothstep(uPour.z - 2.0, uPour.z, d);
    int i = int(abs(uPour.w)) - 1;
    pen[i] = uPour.w > 0.0 ? max(pen[i], in_) : min(pen[i], 1.0 - in_);
  }
  float m = min(c.r, min(c.g, c.b)), L = dot(c, vec3(0.3, 0.59, 0.11));
  vec3 q = c - m;
  float y = min(q.r, q.g), cy = min(q.g, q.b), ma = min(q.r, q.b), r = max(0.0, q.r - max(y, ma)), g = max(0.0, q.g - max(y, cy)), b = max(0.0, q.b - max(cy, ma)), e = 0.03;
  float k = (r * pen.x + y * pen.y + g * min(pen.y, pen.z) + (cy + b) * pen.z + ma * min(pen.x, pen.z) + e * (pen.x + pen.y + pen.z) / 3.0) / (r + g + b + y + cy + ma + e);
  return mix(vec3(0.9, 0.87, 0.8) * mix(0.02, 1.0, sqrt(clamp(L * 2.1, 0.0, 1.0))), c, k);
}
`;
const FOG = `
if (uSea.x > 0.5 && vWorld.y < uSea.y) {
  // Licht dat door de golven valt, in blokjes; van boven gezien wordt alles blauwer naarmate het dieper ligt
  float dp = uSea.y - vWorld.y;
  vec2 q = floor((vWorld.xz + vWorld.y * 0.4) * 6.0) / 6.0;
  float a = sin(q.x * 1.15 + uTime * 0.8 + sin(q.y * 0.9 + uTime * 0.5) * 1.5), b = sin(q.y * 1.3 - uTime * 0.6 + sin(q.x * 0.8 - uTime * 0.45) * 1.5);
  gl_FragColor.rgb *= 0.92 + pow(1.0 - abs(a * b), 9.0) * uSea.w;
  if (uSea.z < 0.5) gl_FragColor.rgb = mix(gl_FragColor.rgb, uSeaColor, 1.0 - exp(-dp * 0.17));
}
#ifdef USE_FOG
  float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  fogFactor = max(fogFactor, uMist.x * (1.0 - exp(-vFogDepth * 0.035)) * (1.0 - smoothstep(uMist.y, uMist.z, vWorld.y)));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, haze(fogColor, vWorld - cameraPosition), fogFactor);
#endif
`;

/** kind bepaalt wat er bijzonder is; baked = met licht dat vooraf in de hoekpunten zit (aLight), voor kerkers. */
function setup(mat, kind, baked = false) {
  mat.onBeforeCompile = (s) => {
    if (baked) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aLight;\nvarying vec3 vLight;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLight = aLight;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLight;\nuniform float uShade;\nuniform float uDim;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= uShade;
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vLight * uDim * (0.95 + 0.05 * sin(uTime * 9.0 + vWorld.x * 0.7) * sin(uTime * 5.3 + vWorld.z * 0.6));`);
    }
    for (const k of Object.keys(shared)) s.uniforms[k] = shared[k];
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', VERT)
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${kind === 'ver' ? 'if (vWorld.x > uHole.x && vWorld.z > uHole.y && vWorld.x < uHole.z && vWorld.z < uHole.w) discard;' : ''}
        vec3 tc = vTile;
        if (abs(tc.z - ${T.LAVA.toFixed(1)}) < 0.5) tc.xy += vec2(sin(uTime * 0.21 + tc.y) * 0.12 + uTime * 0.025, uTime * 0.04);
        if (abs(tc.z - ${T.WATER.toFixed(1)}) < 0.5) tc.xy += vec2(sin(uTime * 0.5 + tc.y * 1.7) * 0.1, cos(uTime * 0.4 + tc.x * 1.3) * 0.1 + uTime * 0.03);
        if (abs(tc.z - ${T.FALL.toFixed(1)}) < 0.5) tc.y += uTime * 1.5;
        vec4 tile = texture(uTiles, tc);
        tile.rgb *= ${TEX_SCALE.toFixed(1)};
        ${kind === 'loof' ? 'if (tile.a < 0.42) discard;' : ''}
        diffuseColor.rgb *= tile.rgb;
        if (uPen.w > 0.5) diffuseColor.rgb = pencil(diffuseColor.rgb);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * (vGlow${kind === 'loof' ? '' : ' + (1.0 - tile.a) * 1.7'}) * (abs(vTile.z - ${T.WINDOW.toFixed(1)}) < 0.5 ? uLit : 1.0);`)
      .replace('#include <fog_fragment>', FOG);
  };
  mat.customProgramCacheKey = () => kind + baked;
  return mat;
}
const lambert = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });

export const solid = setup(lambert(), 'blok');
export const foliage = setup(lambert(), 'loof');
export const far = setup(lambert(), 'ver');
export const stoneLit = setup(lambert(), 'blok', true), foliageLit = setup(lambert(), 'loof', true);

const tints = new Map();
/** Zelfde materiaal met een gloed eroverheen: bevroren, vergiftigd, elite... */
export function tinted(color, strength = 0.35) {
  const key = `${color}|${strength}`;
  if (!tints.has(key)) tints.set(key, setup(lambert({ emissive: new THREE.Color(color).multiplyScalar(strength) }), 'blok'));
  return tints.get(key);
}
/** Heel even oplichten als iets geraakt wordt; niet zo fel dat het verblindt. */
export const flash = tinted('#fff0dc', 0.55);
const ghosts = new Map();
/** Half doorzichtig, voor geesten, schimmen en slijm. */
export function ghostly(opacity) {
  if (!ghosts.has(opacity)) ghosts.set(opacity, setup(lambert({ transparent: true, opacity, depthWrite: false }), 'blok'));
  return ghosts.get(opacity);
}
const glows = new Map();
/** Lichtgevende kleur zonder schaduw; waarden boven 1 geven een gloed rondom. */
export function glowing(color, power = 1.6, opacity = 1) {
  const key = `${color}|${power}|${opacity}`;
  if (!glows.has(key)) glows.set(key, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
  return glows.get(key);
}
