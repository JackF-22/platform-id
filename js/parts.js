// Detailed reusable fittings (aircraft, vehicles, ships). Everything procedural, built from primitives + smooth lofts.
import * as THREE from 'three';
import { M, SK, C, box, cyl, sph, cone, frustum, prism, loft, foil, foilPair, vfoil, fin, grp, at, tube } from './geo.js';

export const MAT = {
  glass: new THREE.MeshStandardMaterial({ color: 0x0c1820, roughness: 0.04, metalness: 0.95, envMapIntensity: 1.6 }),
  glassTint: new THREE.MeshStandardMaterial({ color: 0x1f3a4b, roughness: 0.05, metalness: 0.7, transparent: true, opacity: 0.85 }),
  steel: M(0x8b949a, { m: 0.85, r: 0.3 }), chrome: M(0xc4cbd0, { m: 1, r: 0.12 }), dark: M(0x15191c, { r: 0.6 }), black: M(0x0c0e10, { r: 0.8 }),
  rubber: M(0x131517, { r: 0.95, m: 0 }), burnt: M(0x3a3430, { m: 0.7, r: 0.5 }), titan: M(0x6a645e, { m: 0.8, r: 0.35 }),
  white: M(0xe8eaec, { r: 0.55 }), red: M(0xb2322a, { r: 0.5 }), yellow: M(0xd8b436, { r: 0.5 }), orange: M(0xd8742a, { r: 0.5 }), warn: M(0xc23b2c, { r: 0.5, emissive: 0x220000 }),
  light: M(0xffffff, { emissive: 0xffffff }), navg: M(0x2bd16b, { emissive: 0x2bd16b }), navr: M(0xe03a3a, { emissive: 0xe03a3a }),
};

// ---- ordnance & stores ----
export function missile(len = 3.0, r = 0.08, color = 0xcfd3d6, { fins = 4, finSpan = 0.22, tip = 0x303437, band = 0xd8b436 } = {}) {
  const g = new THREE.Group(), m = M(color, { r: 0.4, m: 0.2 });
  const n = len / 2;
  g.add(loft([{ x: n, w: 0.002, t: 0.002, b: 0.002 }, { x: n - len * 0.06, w: r * 0.45, t: r * 0.45, b: r * 0.45 }, { x: n - len * 0.18, w: r * 0.85, t: r * 0.85, b: r * 0.85 }, { x: n - len * 0.3, w: r, t: r, b: r }, { x: -n + len * 0.08, w: r, t: r, b: r }, { x: -n, w: r * 0.82, t: r * 0.82, b: r * 0.82 }], m, { seg: 14, sub: 2 }));
  g.add(cyl(r * 1.01, r * 1.01, len * 0.03, M(band, { r: 0.5 }), n - len * 0.33, 0, 0, 'x', 14));
  g.add(cone(r * 0.5, len * 0.07, M(tip, { r: 0.7 }), n - len * 0.03, 0, 0, 'x'));
  for (let i = 0; i < fins; i++) {
    const f = prism([[0, r * 0.9], [-len * 0.1, r * 0.9 + finSpan], [-len * 0.16, r * 0.9 + finSpan], [-len * 0.16, r * 0.9]], -0.01, 0.02, m);
    const h = new THREE.Group(); h.add(f); h.rotation.x = i / fins * Math.PI * 2; h.position.x = -n + len * 0.28; g.add(h);
    const t = prism([[0, r * 0.9], [-len * 0.06, r * 0.9 + finSpan * 0.8], [-len * 0.14, r * 0.9 + finSpan * 0.8], [-len * 0.14, r * 0.9]], -0.01, 0.02, m);
    const h2 = new THREE.Group(); h2.add(t); h2.rotation.x = i / fins * Math.PI * 2 + Math.PI / 4; h2.position.x = -n + len * 0.05; g.add(h2);
  }
  return g;
}
export function fuelTank(len = 4.2, r = 0.42, color = 0xb7bdc1) {
  const g = new THREE.Group(), m = M(color, { r: 0.45, m: 0.3 });
  g.add(loft([{ x: len / 2, w: 0.01, t: 0.01, b: 0.01 }, { x: len / 2 - len * 0.1, w: r * 0.6, t: r * 0.6, b: r * 0.6 }, { x: len / 2 - len * 0.28, w: r, t: r, b: r }, { x: -len / 2 + len * 0.3, w: r, t: r, b: r }, { x: -len / 2 + len * 0.08, w: r * 0.6, t: r * 0.6, b: r * 0.6 }, { x: -len / 2, w: 0.04, t: 0.04, b: 0.04 }], m, { seg: 20, sub: 3 }));
  for (let i = 0; i < 4; i++) { const f = prism([[0, r * 0.9], [-len * 0.08, r + 0.25], [-len * 0.16, r + 0.25], [-len * 0.16, r * 0.9]], -0.01, 0.025, m); const h = new THREE.Group(); h.add(f); h.rotation.x = i * Math.PI / 2 + Math.PI / 4; h.position.x = -len / 2 + len * 0.18; g.add(h); }
  return g;
}
export function bomb(len = 2.3, r = 0.2, color = 0x4d5348) {
  const g = new THREE.Group(), m = M(color, { r: 0.55, m: 0.3 });
  g.add(loft([{ x: len / 2, w: 0.04, t: 0.04, b: 0.04 }, { x: len / 2 - len * 0.12, w: r * 0.78, t: r * 0.78, b: r * 0.78 }, { x: len / 2 - len * 0.4, w: r, t: r, b: r }, { x: -len / 2 + len * 0.25, w: r, t: r, b: r }, { x: -len / 2, w: r * 0.45, t: r * 0.45, b: r * 0.45 }], m, { seg: 16, sub: 3 }));
  g.add(cyl(r * 1.01, r * 1.01, 0.05, M(0xd8b436), len / 2 - len * 0.18, 0, 0, 'x', 16));
  for (let i = 0; i < 4; i++) { const f = box(len * 0.22, 0.02, r * 1.5, m); f.geometry.translate(-len * 0.1, 0, r * 0.8); const h = new THREE.Group(); h.add(f); h.rotation.x = i * Math.PI / 2 + Math.PI / 4; h.position.x = -len / 2 + len * 0.1; g.add(h); }
  return g;
}
export function pod(len = 3.4, r = 0.22, color = 0x2b3236, rat = false) {
  const g = new THREE.Group(), m = M(color, { r: 0.5, m: 0.3 });
  g.add(loft([{ x: len / 2, w: 0.04, t: 0.04, b: 0.04 }, { x: len / 2 - len * 0.12, w: r * 0.8, t: r * 0.8, b: r * 0.8 }, { x: len / 2 - len * 0.3, w: r, t: r, b: r }, { x: -len / 2 + len * 0.2, w: r, t: r, b: r }, { x: -len / 2, w: r * 0.5, t: r * 0.5, b: r * 0.5 }], m, { seg: 18, sub: 3 }));
  if (rat) { const p = new THREE.Group(); [0, 1].forEach(i => { const b = box(0.02, r * 1.6, r * 0.35, MAT.dark); b.rotation.x = i * Math.PI / 2; p.add(b); }); p.position.x = len / 2 + 0.08; g.add(p); g.userData.rat = p; }
  return g;
}
export function pylon(h = 0.35, len = 1.6, mat = M(0x6f777d, { m: 0.4 })) { return box(len, h, 0.12, mat, 0, -h / 2, 0); }
export function launcherRail(len = 2.9, mat = M(0x6a7076, { m: 0.5 })) { return grp(box(len, 0.1, 0.14, mat), box(len, 0.04, 0.3, mat, 0, -0.05, 0)); }

// ---- wheels / gear ----
export function wheel(r = 0.32, w = 0.22, { tireMat = MAT.rubber, hubMat = MAT.chrome } = {}) {
  const g = new THREE.Group(); g.add(cyl(r, r, w, tireMat, 0, 0, 0, 'z', 24)); g.add(cyl(r * 0.62, r * 0.62, w * 1.02, hubMat, 0, 0, 0, 'z', 18)); g.add(cyl(r * 0.28, r * 0.28, w * 1.08, MAT.dark, 0, 0, 0, 'z', 10));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.add(cyl(r * 0.06, r * 0.06, w * 1.08, MAT.dark, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, 0, 'z', 6)); }
  return g;
}
// strut with oleo, torque link, axle and wheel(s). Origin at attach point; goes DOWN by h.
export function gearLeg(h = 1.4, { r = 0.28, w = 0.22, twin = false, bogie = 0, strutR = 0.06 } = {}) {
  const g = new THREE.Group();
  g.add(cyl(strutR * 1.35, strutR * 1.35, h * 0.55, MAT.steel, 0, -h * 0.27, 0, 'y', 12));
  g.add(cyl(strutR * 0.8, strutR * 0.8, h * 0.5, MAT.chrome, 0, -h * 0.72, 0, 'y', 12));
  { const tl = box(0.05, h * 0.3, 0.05, MAT.steel, -0.07, -h * 0.55, 0); tl.rotation.z = 0.35; g.add(tl); }
  g.add(cyl(strutR * 0.9, strutR * 0.9, twin ? w * 2.8 : w * 1.5, MAT.steel, 0, -h, 0, 'z', 8));
  if (bogie) { for (let i = 0; i < bogie; i++) { const wh = wheel(r, w); wh.position.set((i - (bogie - 1) / 2) * r * 2.2, -h, 0); g.add(wh); } }
  else if (twin) [1, -1].forEach(s => { const wh = wheel(r, w); wh.position.set(0, -h, s * w * 1.2); g.add(wh); });
  else { const wh = wheel(r, w); wh.position.set(0, -h, 0); g.add(wh); }
  return g;
}
export function gearDoor(w, d, mat) { return box(w, 0.03, d, mat); }

// ---- engine bits ----
// afterburning nozzle with petals, along -X (exhaust end at x=0 pointing -X). len along x.
export function nozzle(r = 0.55, len = 1.4, { petals = 16, mat = MAT.burnt, flare = 0.82 } = {}) {
  const g = new THREE.Group();
  g.add(loft([{ x: len, w: r * 1.0, t: r * 1.0, b: r * 1.0 }, { x: len * 0.45, w: r * 0.92, t: r * 0.92, b: r * 0.92 }, { x: 0, w: r * flare, t: r * flare, b: r * flare }], mat, { seg: 28, sub: 3 })); 
  // petals
  for (let i = 0; i < petals; i++) { const h = new THREE.Group(); const p = box(len * 0.55, r * 0.4, 0.02, MAT.titan); p.position.set(len * 0.28, 0, r * 0.95); p.rotation.y = 0.05; h.add(p); h.rotation.x = i / petals * Math.PI * 2; g.add(h); }
  // inner dark duct + turbine disc
  g.add(cyl(r * 0.78, r * 0.78, len * 0.5, MAT.black, len * 0.25, 0, 0, 'x', 24));
  g.add(cyl(r * 0.55, r * 0.55, 0.05, M(0x56524e, { m: 0.9, r: 0.35 }), len * 0.5, 0, 0, 'x', 20));
  g.add(cone(r * 0.2, r * 0.8, MAT.titan, len * 0.58, 0, 0, 'x'));
  return g;
}
// turbofan intake lip + fan face looking +X (open end at x=len). Inner visible fan.
export function fanFace(r = 0.6) {
  const g = new THREE.Group(); g.add(cyl(r, r, 0.02, MAT.black, 0, 0, 0, 'x', 24));
  for (let i = 0; i < 18; i++) { const b = box(0.02, r * 0.72, r * 0.1, MAT.titan); b.position.set(0.01, 0, 0); b.geometry.translate(0, r * 0.4, 0); b.rotation.x = i / 18 * Math.PI * 2; b.rotation.y = 0.5; g.add(b); }
  g.add(cone(r * 0.22, r * 0.5, MAT.chrome, 0.2, 0, 0, 'x')); return g;
}
export function turbofan(r = 0.9, len = 3.8, { mat = SK(0xb4bbc0, { tex: 'panel', m: 0.35, r: 0.4 }), core = 0x4c4f52 } = {}) {
  const g = new THREE.Group();
  g.add(loft([{ x: len / 2, w: r * 1.02, t: r * 1.02, b: r * 1.02 }, { x: len / 2 - 0.12, w: r * 1.08, t: r * 1.08, b: r * 1.08 }, { x: len / 2 - len * 0.3, w: r * 1.06, t: r * 1.06, b: r * 1.06 }, { x: -len / 2 + len * 0.38, w: r * 0.92, t: r * 0.92, b: r * 0.92 }, { x: -len / 2, w: r * 0.68, t: r * 0.68, b: r * 0.68 }], mat, { seg: 28, sub: 3 }));
  const ff = fanFace(r * 0.98); ff.position.x = len / 2 - 0.2; g.add(ff);
  g.add(loft([{ x: -len / 2 + len * 0.45, w: r * 0.55, t: r * 0.55, b: r * 0.55 }, { x: -len / 2 - len * 0.12, w: r * 0.5, t: r * 0.5, b: r * 0.5 }, { x: -len / 2 - len * 0.34, w: r * 0.13, t: r * 0.13, b: r * 0.13 }], M(core, { m: 0.8, r: 0.4 }), { seg: 20, sub: 3 }));
  g.add(cyl(r * 0.7, r * 0.7, 0.03, MAT.dark, -len / 2 + 0.02, 0, 0, 'x', 24));
  return g;
}

// ---- rotors ----
export function rotorBlade(len = 8, chord = 0.5, mat = M(0x1b1f22, { r: 0.55, m: 0.2 }), { tipColor = 0xd8b436, taper = 0.9, pitch = 0.1 } = {}) {
  const g = new THREE.Group(), f = foil({ x: chord * 0.25, y: 0, z: 0.05, rc: chord, tc: chord * taper, span: len - 0.05, sweep: 0, th: 0.09, ns: 4 }, mat);
  f.rotation.z = pitch; g.add(f);
  const tipLen = Math.min(0.6, len * 0.08); const t = box(chord * 0.9, 0.02, tipLen, M(tipColor, { r: 0.5 })); t.position.set(-chord * 0.25, 0.02, len - tipLen / 2); g.add(t);
  // rotate so span points +X (blade along local +X), flat in XZ
  const cuff = box(chord * 1.1, 0.08, Math.min(0.5, len * 0.07), M(0x2a2f33, { m: 0.6, r: 0.5 }), 0, 0, 0.3); g.add(cuff);   // root cuff
  const out = new THREE.Group(); g.rotation.y = Math.PI / 2; out.add(g); return out;
}
export function rotorHub(blades, len, chord, { mat, hubMat = M(0x3b4247, { m: 0.8, r: 0.4 }), root = 0.35, droop = 0.05, tipColor = 0xd8b436, hubR = 0.26, hubH = 0.35, pitch = 0.1, taper = 0.9 } = {}) {
  const g = new THREE.Group(), blade = mat || M(0x1b1f22, { r: 0.55 });
  g.add(cyl(hubR, hubR * 1.15, hubH, hubMat, 0, 0, 0, 'y', 16)); g.add(cyl(hubR * 1.25, hubR * 1.25, 0.08, M(0x2a2f33, { m: 0.8 }), 0, hubH * 0.5, 0, 'y', 16));
  for (let i = 0; i < blades; i++) {
    const a = i / blades * Math.PI * 2, arm = new THREE.Group();
    arm.add(box(root * 1.2, 0.08, 0.14, hubMat, root * 0.6, 0, 0)); // grip / sleeve
    arm.add(cyl(0.04, 0.04, 0.35, MAT.steel, root * 0.5, 0.14, 0.08, 'y', 6));
    const b = rotorBlade(len, chord, blade, { tipColor, taper, pitch }); b.position.set(root * 0.9, 0, 0); b.rotation.z = droop; arm.add(b);
    arm.add(box(0.05, 0.35, 0.05, MAT.steel, root * 0.7, -0.17, 0.0));   // pitch link
    arm.rotation.y = a; g.add(arm);
  }
  g.add(cyl(hubR * 0.8, hubR * 0.8, hubH * 0.9, M(0x2a2f33, { m: 0.8 }), 0, -hubH * 0.8, 0, 'y', 14));   // swashplate
  g.add(cyl(hubR * 0.45, hubR * 0.45, 0.12, MAT.steel, 0, hubH * 0.5 + 0.1, 0, 'y', 10));   // hub cap
  return g;
}
// propeller: n scimitar blades about +X axis
export function propeller(r = 2.1, n = 4, { mat = MAT.dark, chord = 0.42, spinnerR = 0.3, tip = 0xe8eaec, scim = 0.14 } = {}) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const arm = new THREE.Group(); const s = new THREE.Shape(); const L = r - spinnerR * 0.8;
    const W = chord * 1.45; s.moveTo(0, -chord * 0.3); s.bezierCurveTo(L * 0.2, -W * 0.75, L * 0.55, -W * 0.62 + scim * 0.4, L * 0.92, -chord * 0.28 + scim); s.quadraticCurveTo(L * 1.01, scim, L * 0.92, chord * 0.28 + scim); s.bezierCurveTo(L * 0.6, W * 0.5 + scim * 0.5, L * 0.25, W * 0.42, 0, chord * 0.3); s.closePath();  // broad paddle blade with rounded tip
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }); geo.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); geo.rotateY(0.5);
    const m = new THREE.Mesh(geo, mat); m.position.set(0, spinnerR * 0.8, 0); m.rotation.y = 0; arm.add(m);
    arm.rotation.x = i / n * Math.PI * 2; arm.children[0].rotation.x = 0; g.add(arm);
  }
  g.add(loft([{ x: 0.5, w: 0.01, t: 0.01, b: 0.01 }, { x: 0.35, w: spinnerR * 0.8, t: spinnerR * 0.8, b: spinnerR * 0.8 }, { x: 0, w: spinnerR, t: spinnerR, b: spinnerR }, { x: -0.12, w: spinnerR * 0.9, t: spinnerR * 0.9, b: spinnerR * 0.9 }], MAT.dark, { seg: 18, sub: 2 }));
  return g;
}
// 3-blade proprotor (Osprey): twisted, wide
export function proprotor(r = 5.8, n = 3) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const arm = new THREE.Group(); const b = foil({ x: 0.3, y: 0, z: 0.5, rc: 1.05, tc: 0.5, span: r - 0.5, sweep: 0.0, th: 0.1, ns: 6 }, M(0x24282b, { r: 0.5, m: 0.2 }));
    const t = box(0.4, 0.02, 0.5, M(0xd8b436)); t.position.set(0, 0.0, r - 0.25); b.add(t);
    b.rotation.z = 1.15; arm.add(b); arm.rotation.x = i / n * Math.PI * 2; g.add(arm);
  }
  g.add(loft([{ x: 0.9, w: 0.02, t: 0.02, b: 0.02 }, { x: 0.65, w: 0.3, t: 0.3, b: 0.3 }, { x: 0.1, w: 0.52, t: 0.52, b: 0.52 }, { x: -0.1, w: 0.5, t: 0.5, b: 0.5 }], M(0x2d3236, { m: 0.6, r: 0.4 }), { seg: 20, sub: 2 }));
  return g;
}

// ---- cockpit / canopy ----
export function canopy(x0, x1, { w = 0.5, h = 0.5, y = 0.6, z = 0, back = 0.4, mat = MAT.glass, frame = true } = {}) {
  const g = new THREE.Group();
  g.add(loft([{ x: x1, w: 0.01, t: 0.01, b: 0 }, { x: x1 - (x1 - x0) * 0.15, w: w * 0.72, t: h * 0.55, b: 0 }, { x: x1 - (x1 - x0) * 0.4, w: w, t: h * 0.93, b: 0 }, { x: x0 + (x1 - x0) * 0.35, w: w, t: h, b: 0 }, { x: x0 + (x1 - x0) * 0.1, w: w * 0.78, t: h * 0.6, b: 0 }, { x: x0, w: w * 0.3, t: h * 0.1, b: 0 }], mat, { seg: 24, sub: 3 }));
  if (frame) { const fm = MAT.dark; for (const f of [0.22, 0.5, 0.8]) { const xx = x0 + (x1 - x0) * f; g.add(cyl(0.025, 0.025, w * 2.05, fm, xx, h * 0.55, 0, 'z', 6)); } g.add(box(x1 - x0, 0.03, 0.05, fm, (x0 + x1) / 2, h * 0.9, 0)); }
  g.position.set(0, y, z); return g;
}
export function antennaBlade(h = 0.5, len = 0.35, mat = MAT.dark) { return fin([[0, 0], [len, 0], [len * 0.55, h], [len * 0.15, h]], 0.03, mat); }  // stands upright (was lying flat like a roof window)
export function probe(len = 1.2, r = 0.02, mat = MAT.steel) { const g = new THREE.Group(); g.add(cyl(r, r * 1.6, len, mat, len / 2, 0, 0, 'x', 6)); g.add(sph(r * 2.4, mat, len, 0, 0)); return g; }
export function windowsRow(n, x0, x1, y, z, mat = MAT.glass, sz = 0.2) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const m = box(sz, sz * 1.25, 0.03, mat, x0 + (x1 - x0) * i / Math.max(n - 1, 1), y, z); g.add(m); } return g; }
export function light(color = 'r', r = 0.05) { return sph(r, color === 'r' ? MAT.navr : color === 'g' ? MAT.navg : MAT.light); }

// panel line on a surface = thin dark box
export function seam(len, x, y, z, ry = 0, w = 0.015, mat = MAT.dark) { return at(box(len, 0.008, w, mat), x, y, z, ry); }
export function hatch(w, d, mat, rim = true) { const g = new THREE.Group(); g.add(box(w, 0.04, d, mat)); if (rim) g.add(box(w * 1.05, 0.02, d * 1.05, MAT.dark, 0, -0.015, 0)); return g; }

// Glass / panel decal that hugs the skin of `mesh`: raycast from `o` along `d`, lay a thin plate on the hit point, oriented to the surface normal.
export function skinDecal(mesh, o, d, w, h, mat, lift = 0.004) {
  mesh.updateWorldMatrix(true, false); const ray = new THREE.Raycaster(new THREE.Vector3(...o), new THREE.Vector3(...d).normalize()), ht = ray.intersectObject(mesh)[0];
  if (!ht) return new THREE.Group();
  const n = ht.face.normal.clone().transformDirection(mesh.matrixWorld), b = box(w, h, 0.02, mat);
  let xa = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x); if (xa.lengthSq() < 0.05) xa = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y); xa.normalize();
  b.position.copy(ht.point).addScaledVector(n, lift); b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa, new THREE.Vector3().crossVectors(n, xa), n)); return b;
}

// High-bypass turbofan on a pylon (CFM56-style): hollow inlet with rounded lip + visible fan, fan cowl, protruding core cowl with plug, swept pylon.
// Local origin = centre of the inlet lip, engine points -X (aft); pylon rises to y=+1.6*k to bury in the wing.
export function cfm56(r = 0.9, mat = SK(0xb4bbc0, { tex: 'panel', m: 0.35, r: 0.4 }), { pylon = true } = {}) {
  const g = new THREE.Group(), k = r / 0.9;
  const lathe = (pts, m, seg = 48) => { const v = pts.map(([rad, a]) => new THREE.Vector2(rad * r, -a * k)); const geo = new THREE.LatheGeometry(v, seg); geo.rotateZ(-Math.PI / 2); const mm = m.clone ? m.clone() : m; mm.side = THREE.DoubleSide; return new THREE.Mesh(geo, mm); };
  // fan cowl: inner wall -> rounded lip -> outer skin -> nozzle (a = distance aft of the lip, in metres/k)
  g.add(lathe([[0.80, 0.95], [0.84, 0.5], [0.87, 0.2], [0.915, 0.06], [0.96, 0.0], [1.0, 0.03], [1.04, 0.12], [1.065, 0.3], [1.075, 0.7], [1.06, 1.2], [1.0, 1.75], [0.92, 2.2], [0.85, 2.5], [0.82, 2.55], [0.78, 2.45]], mat));
  const fan = fanFace(r * 0.82); fan.position.x = -0.85 * k; g.add(fan);                                   // fan disc recessed in the inlet
  g.add(cyl(r * 0.2, r * 0.05, 0.45 * k, M(0x2a2f33, { m: 0.8, r: 0.4 }), -0.72 * k, 0, 0, 'x', 14)); g.children[g.children.length - 1].rotation.z = Math.PI / 2;
  const core = M(0x4a4e52, { m: 0.85, r: 0.4 });                                                          // core cowl + exhaust plug stick out behind the fan nozzle
  g.add(lathe([[0.0, 1.5], [0.56, 1.5], [0.6, 1.9], [0.6, 2.6], [0.54, 3.1], [0.44, 3.5], [0.38, 3.7], [0.28, 3.9], [0.12, 4.25], [0.0, 4.35]], core, 40));
  g.add(lathe([[0.84, 2.5], [0.82, 2.56], [0.62, 2.5], [0.6, 2.4]], M(0x1c1f22, { r: 0.7 }), 40));          // dark bypass annulus
  if (pylon) { const pts = [[-0.9, 0.8], [-1.4, 1.25], [-1.7, 1.42], [-4.4, 1.42], [-4.7, 1.2], [-3.6, 0.95], [-2.6, 0.7]].map(([a, b]) => [a * k, b * k]);
    const f = fin(pts, 0.3 * k, mat); g.add(f); }
  return g;
}

// Conformal patch: a grid of rays (cast along `dir` from the plane `start`) over the rectangle [u0,u1]x[v0,v1] in the two axes perpendicular to dir,
// stitched into a surface that follows the mesh exactly (curved doors, hatches, panels). axisU/axisV: 0=x,1=y,2=z. side=+1/-1 = ray comes from +z/-z.
export function skinPatch(mesh, x0, x1, y0, y1, side, mat, { lift = 0.014, nx = 10, ny = 18 } = {}) {
  mesh.updateWorldMatrix(true, false); const ray = new THREE.Raycaster(), pos = [], idx = [], at = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, y = y0 + (y1 - y0) * j / ny; ray.set(new THREE.Vector3(x, y, side * 8), new THREE.Vector3(0, 0, -side));
    const h = ray.intersectObject(mesh)[0]; if (!h) { at.push(-1); pos.push(x, y, 0); continue; }
    const n = h.face.normal.clone().transformDirection(mesh.matrixWorld); const q = h.point.clone().addScaledVector(n, lift); pos.push(q.x, q.y, q.z); at.push(1);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (at[a] < 0 || at[b] < 0 || at[c] < 0 || at[d] < 0) continue; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = mat.clone ? mat.clone() : mat; m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return new THREE.Mesh(g, m);
}
