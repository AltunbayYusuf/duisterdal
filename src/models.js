// Alle modellen zijn opgebouwd uit gekleurde blokjes: geen losse bestanden nodig.
import * as THREE from 'three';

export const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const flashMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

/** Voegt blokjes [breedte, hoogte, diepte, x, y, z, kleur] samen tot één geometrie. */
export function boxes(parts) {
  const pos = [], norm = [], col = [], idx = [];
  const c = new THREE.Color();
  for (const [w, h, d, x, y, z, color] of parts) {
    const g = new THREE.BoxGeometry(w, h, d);
    const base = pos.length / 3;
    c.set(color);
    for (let i = 0; i < 24; i++) {
      pos.push(g.attributes.position.getX(i) + x, g.attributes.position.getY(i) + y, g.attributes.position.getZ(i) + z);
      norm.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i));
      col.push(c.r, c.g, c.b);
    }
    for (const i of g.index.array) idx.push(base + i);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  return out;
}

export function mesh(parts, shadow = true) {
  const m = new THREE.Mesh(boxes(parts), mat);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

const shade = (hex, f) => `#${new THREE.Color(hex).multiplyScalar(f).getHexString()}`;

export function weaponParts(kind, color = '#aab4c0') {
  const wood = '#6b4526';
  switch (kind) { // punt wijst naar voren (+z)
    case 'bijl': return [[0.1, 0.1, 1.2, 0, 0, 0.45, wood], [0.1, 0.6, 0.38, 0, 0.12, 0.9, color], [0.12, 0.7, 0.1, 0, 0.12, 1.1, '#e9edf2']];
    case 'boog': return [[0.09, 0.7, 0.1, 0, 0, 0.3, color], [0.09, 0.4, 0.1, 0, 0.5, 0.18, color], [0.09, 0.4, 0.1, 0, -0.5, 0.18, color], [0.03, 1.3, 0.03, 0, 0, 0.02, '#eeeeee']];
    case 'staf': return [[0.1, 0.1, 1.5, 0, 0, 0.3, wood], [0.28, 0.28, 0.28, 0, 0, 1.1, '#ffd23e']];
    default: return [[0.09, 0.09, 0.3, 0, 0, 0, wood], [0.1, 0.4, 0.09, 0, 0, 0.17, '#d8b04a'], [0.07, 0.17, 1, 0, 0, 0.7, color]];
  }
}

const limb = (parts, x, y, z) => {
  const m = mesh(parts);
  m.position.set(x, y, z);
  return m;
};

/** look: { skin, cloth, legs, helm, hood, horns, crown, bulky, weapon, weaponColor } */
function humanoid(look) {
  const { skin, cloth } = look;
  const w = look.bulky ? 1.1 : 0.72;
  const legs = look.legs || shade(cloth, 0.6);
  const boot = look.boots || shade(legs, 0.7);
  const eye = look.eyes || '#1a1a1a';
  const torso = [[w, 0.8, 0.45, 0, 1.15, 0, cloth], [w + 0.03, 0.12, 0.48, 0, 0.82, 0, shade(cloth, 0.5)]];
  if (look.plate) torso.push([w + 0.08, 0.5, 0.53, 0, 1.28, 0, look.plate], [w + 0.45, 0.18, 0.5, 0, 1.5, 0, shade(look.plate, 0.8)]);
  const head = [[0.56, 0.54, 0.54, 0, 1.84, 0, skin], [0.09, 0.12, 0.04, -0.13, 1.86, 0.27, eye], [0.09, 0.12, 0.04, 0.13, 1.86, 0.27, eye]];
  if (look.hair) head.push([0.6, 0.18, 0.6, 0, 2.1, -0.01, look.hair], [0.6, 0.4, 0.14, 0, 1.92, -0.25, look.hair]);
  if (look.helm) head.push([0.64, 0.26, 0.64, 0, 2.08, 0, look.helm], [0.64, 0.42, 0.14, 0, 1.86, -0.27, look.helm], [0.1, 0.42, 0.5, -0.3, 1.86, -0.05, look.helm], [0.1, 0.42, 0.5, 0.3, 1.86, -0.05, look.helm]);
  if (look.hood) head.push([0.68, 0.3, 0.68, 0, 2.08, -0.03, cloth], [0.68, 0.6, 0.18, 0, 1.8, -0.28, cloth]);
  if (look.horns) head.push([0.13, 0.4, 0.13, -0.28, 2.2, 0, '#2b2023'], [0.13, 0.4, 0.13, 0.28, 2.2, 0, '#2b2023']);
  if (look.crown) for (const x of [-0.22, 0, 0.22]) head.push([0.13, 0.3, 0.6, x, 2.2, 0, '#ffcf3e']);

  const root = new THREE.Group();
  const body = mesh([...torso, ...head]);
  const legW = w * 0.42;
  const leg = (x) => limb([[legW, 0.5, 0.36, 0, -0.25, 0, legs], [legW + 0.05, 0.28, 0.46, 0, -0.64, 0.04, boot]], x, 0.78, 0);
  const arm = (x) => limb([[0.24, 0.42, 0.28, 0, -0.16, 0, look.plate || cloth], [0.22, 0.32, 0.26, 0, -0.5, 0, skin]], x, 1.48, 0);
  const lL = leg(-w / 4), lR = leg(w / 4), aL = arm(-w / 2 - 0.13), aR = arm(w / 2 + 0.13);
  if (look.weapon) {
    const wpn = mesh(weaponParts(look.weapon, look.weaponColor));
    wpn.position.set(0, -0.6, 0.12);
    aR.add(wpn);
  }
  root.add(body, lL, lR, aL, aR);
  root.userData.pose = (t, moving, swing) => {
    const s = Math.sin(t * 10) * moving * 0.7;
    lL.rotation.x = s; lR.rotation.x = -s;
    aL.rotation.x = -s;
    aR.rotation.x = swing > 0 ? -2.3 + (1 - swing) * 2 : s - 0.25;
    aR.rotation.y = swing > 0 ? (swing - 0.5) * 1.6 : 0;
    body.position.y = Math.abs(Math.sin(t * 10)) * 0.06 * moving;
  };
  return root;
}

function slime({ skin }) {
  const root = new THREE.Group();
  const b = mesh([[1.1, 0.8, 1.1, 0, 0.42, 0, skin], [0.8, 0.2, 0.8, 0, 0.9, 0, shade(skin, 1.25)], [0.16, 0.2, 0.05, -0.22, 0.55, 0.56, '#16301a'], [0.16, 0.2, 0.05, 0.22, 0.55, 0.56, '#16301a']]);
  root.add(b);
  root.userData.pose = (t, moving, swing) => {
    const s = Math.sin(t * 7) * (0.06 + moving * 0.14) + swing * 0.3;
    b.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5);
  };
  return root;
}

function beast({ skin, cloth }) {
  const root = new THREE.Group();
  const body = mesh([[0.6, 0.6, 1.3, 0, 0.85, 0, skin], [0.7, 0.5, 0.5, 0, 0.98, 0.4, cloth], [0.46, 0.46, 0.5, 0, 1.15, 0.85, skin], [0.26, 0.2, 0.3, 0, 1.04, 1.2, cloth], [0.12, 0.22, 0.1, -0.16, 1.46, 0.75, cloth], [0.12, 0.22, 0.1, 0.16, 1.46, 0.75, cloth], [0.16, 0.16, 0.6, 0, 1.02, -0.85, cloth], [0.07, 0.08, 0.04, -0.13, 1.24, 1.11, '#ffe14a'], [0.07, 0.08, 0.04, 0.13, 1.24, 1.11, '#ffe14a']]);
  const legs = [[-0.2, 0.45], [0.2, 0.45], [-0.2, -0.45], [0.2, -0.45]].map(([x, z]) => limb([[0.18, 0.6, 0.2, 0, -0.3, 0, cloth]], x, 0.6, z));
  root.add(body, ...legs);
  root.userData.pose = (t, moving, swing) => {
    legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 13 + (i % 3 ? 0 : Math.PI)) * 0.8 * moving; });
    body.position.z = swing * 0.4;
  };
  return root;
}

function spider({ skin, cloth }) {
  const root = new THREE.Group();
  const body = mesh([[0.6, 0.45, 0.6, 0, 0.6, 0.35, skin], [0.95, 0.7, 0.9, 0, 0.72, -0.4, skin], [0.4, 0.1, 0.5, 0, 1.1, -0.4, cloth], [0.1, 0.1, 0.05, -0.16, 0.7, 0.66, '#ff4040'], [0.1, 0.1, 0.05, 0.16, 0.7, 0.66, '#ff4040'], [0.1, 0.25, 0.1, -0.13, 0.36, 0.66, cloth], [0.1, 0.25, 0.1, 0.13, 0.36, 0.66, cloth]]);
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const l = limb([[0.7, 0.1, 0.1, s * 0.35, 0.1, 0, cloth], [0.1, 0.65, 0.1, s * 0.7, -0.18, 0, skin]], s * 0.25, 0.55, 0.45 - i * 0.28);
    l.userData.base = s * (i - 1.5) * 0.3;
    legs.push(l);
  }
  root.add(body, ...legs);
  root.userData.pose = (t, moving, swing) => {
    legs.forEach((l, i) => { l.rotation.y = l.userData.base + Math.sin(t * 14 + i * 1.7) * 0.35 * moving; });
    body.position.y = swing * 0.35;
  };
  return root;
}

export function character(model) {
  const g = { humanoid, slime, beast, spider }[model.kind](model);
  g.scale.setScalar(model.scale || 1);
  const meshes = [];
  g.traverse((o) => { if (o.isMesh) meshes.push(o); });
  g.userData.flash = (on) => { for (const m of meshes) m.material = on ? flashMat : mat; };
  return g;
}

export function dispose(obj) {
  obj.traverse((o) => {
    if (!o.geometry) return;
    o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    if (o.material !== mat && o.material !== flashMat) o.material.dispose();
  });
}

// Decor. Elk model heeft een botsingsstraal (0 = je kunt erdoorheen lopen).
export const PROPS = {
  eik: { r: 0.6, parts: [[0.6, 3.7, 0.6, 0, 1.85, 0, '#6b4a2b'], [2.6, 1.4, 2.6, 0, 4.3, 0, '#3f9a3a'], [1.7, 1, 1.7, 0.1, 5.4, 0, '#51b148']] },
  struik: { r: 0, parts: [[1, 0.6, 0.9, 0, 0.3, 0, '#4c9a3f'], [0.5, 0.35, 0.5, 0.15, 0.75, 0, '#64b552']] },
  bloem: { r: 0, parts: [[0.08, 0.4, 0.08, 0, 0.2, 0, '#3f8a35'], [0.3, 0.14, 0.3, 0, 0.45, 0, '#ffd94a'], [0.08, 0.3, 0.08, 0.5, 0.15, 0.3, '#3f8a35'], [0.26, 0.14, 0.26, 0.5, 0.35, 0.3, '#ff7aa8']] },
  den: { r: 0.6, parts: [[0.5, 3.3, 0.5, 0, 1.65, 0, '#4d3520'], [2.6, 0.9, 2.6, 0, 3.7, 0, '#1f4a2c'], [1.9, 0.9, 1.9, 0, 4.6, 0, '#265836'], [1.2, 0.9, 1.2, 0, 5.5, 0, '#2d6640'], [0.5, 0.7, 0.5, 0, 6.2, 0, '#357548']] },
  paddenstoel: { r: 0, parts: [[0.2, 0.5, 0.2, 0, 0.25, 0, '#e8dfc8'], [0.7, 0.25, 0.7, 0, 0.6, 0, '#b0305a']] },
  rots: { r: 0.9, parts: [[1.6, 1, 1.3, 0, 0.5, 0, '#8a8d92'], [0.9, 0.6, 0.9, 0.3, 1.2, 0.1, '#9da0a6']] },
  cactus: { r: 0.45, parts: [[0.6, 2.4, 0.6, 0, 1.2, 0, '#3f8f4a'], [0.7, 0.35, 0.35, 0.6, 1.2, 0, '#3f8f4a'], [0.35, 0.8, 0.35, 0.85, 1.6, 0, '#4aa356'], [0.7, 0.35, 0.35, -0.6, 0.8, 0, '#3f8f4a'], [0.35, 0.7, 0.35, -0.85, 1.2, 0, '#4aa356']] },
  zandrots: { r: 1, parts: [[1.9, 1.3, 1.6, 0, 0.65, 0, '#b98a4c'], [1.3, 0.9, 1.1, 0.1, 1.7, 0, '#c99a59']] },
  botten: { r: 0, parts: [[0.12, 0.6, 0.12, -0.3, 0.3, 0, '#e9e2cb'], [0.12, 0.8, 0.12, 0, 0.4, 0, '#e9e2cb'], [0.12, 0.6, 0.12, 0.3, 0.3, 0, '#e9e2cb'], [0.9, 0.12, 0.12, 0, 0.1, 0, '#d8d0b6']] },
  dodeboom: { r: 0.5, parts: [[0.5, 3, 0.5, 0, 1.5, 0, '#241c1e'], [1.2, 0.25, 0.25, 0.6, 2.2, 0, '#241c1e'], [0.25, 0.9, 0.25, 1.1, 2.7, 0, '#241c1e'], [0.25, 0.25, 1, 0, 2.7, -0.6, '#241c1e']] },
  basalt: { r: 0.9, parts: [[0.8, 2.2, 0.8, 0, 1.1, 0, '#2a2427'], [0.8, 1.5, 0.8, 0.75, 0.75, 0.2, '#332b2f'], [0.7, 1, 0.7, -0.6, 0.5, 0.3, '#3b3236']] },
  lava: { r: 0, parts: [[2.2, 0.08, 1.7, 0, 0.04, 0, '#ff5a14'], [1.3, 0.1, 1, 0.1, 0.05, 0, '#ffc12e']] },
};

export const chestParts = (gold) => [[1.2, 0.6, 0.8, 0, 0.3, 0, gold ? '#a3341c' : '#7a4a22'], [1.26, 0.3, 0.86, 0, 0.72, 0, gold ? '#c2452a' : '#935c2d'], [0.16, 0.95, 0.9, -0.45, 0.46, 0, gold ? '#ffcf3e' : '#8f98a3'], [0.16, 0.95, 0.9, 0.45, 0.46, 0, gold ? '#ffcf3e' : '#8f98a3'], [0.24, 0.26, 0.1, 0, 0.55, 0.44, '#ffcf3e']];
export const openChestParts = () => [[1.2, 0.5, 0.8, 0, 0.25, 0, '#5c3a1c'], [1, 0.1, 0.6, 0, 0.5, 0, '#1a120a'], [1.26, 0.8, 0.15, 0, 0.8, -0.45, '#7a4a22']];

export const houseParts = (roof, wall = '#d9c7a0') => [
  [6, 3, 5, 0, 1.5, 0, wall], [0.4, 3.1, 5.1, -2.9, 1.55, 0, '#6b4526'], [0.4, 3.1, 5.1, 2.9, 1.55, 0, '#6b4526'], [6.1, 0.35, 5.1, 0, 2.9, 0, '#6b4526'],
  [7, 0.6, 6, 0, 3.3, 0, roof], [5.6, 0.6, 4.8, 0, 3.9, 0, roof], [4, 0.6, 3.4, 0, 4.5, 0, roof], [2.2, 0.5, 2, 0, 5, 0, roof],
  [1.2, 2, 0.15, 0, 1, 2.5, '#4a2f18'], [1, 0.9, 0.12, -1.8, 1.7, 2.5, '#ffe08a'], [1, 0.9, 0.12, 1.8, 1.7, 2.5, '#ffe08a'],
];
export const smithyParts = () => [[1.6, 1.4, 1.4, 0, 0.7, 0, '#4b4d54'], [1, 0.3, 0.9, 0, 1.45, 0, '#ff7a1f'], [0.6, 3, 0.6, -0.9, 1.5, -0.5, '#3b3d43'], [1, 0.4, 0.5, 2, 0.9, 0.4, '#6d727c'], [0.4, 0.7, 0.4, 2, 0.35, 0.4, '#55401f']];
export const stallParts = () => [[3.4, 1, 1, 0, 0.5, 0, '#8a5a2e'], [0.16, 2.6, 0.16, -1.6, 1.3, -0.5, '#6b4526'], [0.16, 2.6, 0.16, 1.6, 1.3, -0.5, '#6b4526'], ...[-1.5, -0.75, 0, 0.75, 1.5].map((x, i) => [0.75, 0.16, 2, x, 2.6, 0, i % 2 ? '#f2ead8' : '#c23b3b']), [0.3, 0.4, 0.3, -1, 1.2, 0, '#e0405a'], [0.3, 0.4, 0.3, -0.5, 1.2, 0, '#e0405a'], [0.5, 0.3, 0.5, 0.8, 1.15, 0, '#e8bd4a']];
export const fountainParts = () => [[4, 0.7, 0.5, 0, 0.35, 1.75, '#9da0a6'], [4, 0.7, 0.5, 0, 0.35, -1.75, '#9da0a6'], [0.5, 0.7, 4, 1.75, 0.35, 0, '#9da0a6'], [0.5, 0.7, 4, -1.75, 0.35, 0, '#9da0a6'], [3.2, 0.45, 3.2, 0, 0.23, 0, '#4fb3ff'], [0.7, 1.8, 0.7, 0, 0.9, 0, '#b4b7bd'], [1.3, 0.25, 1.3, 0, 1.8, 0, '#9da0a6'], [0.9, 0.12, 0.9, 0, 1.95, 0, '#7fd0ff']];
export const gateParts = (wall, glow) => [[1.4, 4.4, 1.6, -2.2, 2.2, 0, wall], [1.4, 4.4, 1.6, 2.2, 2.2, 0, wall], [6.4, 1.2, 1.9, 0, 4.8, 0, wall], [3.4, 0.6, 1.6, 0, 5.6, 0, wall], [3, 4.2, 0.3, 0, 2.1, -0.4, '#0b0810'], [0.4, 0.6, 0.4, -2.2, 4.4, 1, glow], [0.4, 0.6, 0.4, 2.2, 4.4, 1, glow]];
export const exitParts = () => [[2.6, 0.2, 2.6, 0, 0.1, 0, '#3a5f8a'], [1.8, 0.24, 1.8, 0, 0.14, 0, '#7fd0ff']];

/** Jouw arm met wapen, onderaan in beeld. Voorwaarts is -z. */
export function handModel({ weapon, weaponColor, sleeve }) {
  const g = new THREE.Group();
  const arm = mesh([[0.16, 0.16, 1.6, 0, 0, 0.9, sleeve], [0.15, 0.15, 0.16, 0, 0, 0.03, '#e8b98f']], false);
  g.add(arm);
  if (weapon) {
    const w = mesh(weaponParts(weapon, weaponColor), false);
    w.rotation.set(weapon === 'boog' ? 0 : -0.95, Math.PI, 0, 'YXZ');
    w.scale.setScalar(0.75);
    if (weapon === 'boog') w.rotation.z = 0.25;
    g.add(w);
  }
  return g;
}
