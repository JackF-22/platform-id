// Detailed shipboard fittings. +X = forward, +Y up, origin at the base of the item.
import * as THREE from 'three';
import { M, SK, C, box, cyl, sph, cone, frustum, prism, loft, foil, grp, at, tube, rail, spyMap, windowMap, gritTex } from './geo.js';
import { MAT } from './parts.js';

const gray = M(0x8d959b, { r: 0.6, m: 0.2 }), grayD = M(0x6a7278, { r: 0.6, m: 0.25 }), grayL = M(0xa9b0b5, { r: 0.55, m: 0.2 }), dkgray = M(0x41484d, { r: 0.7, m: 0.3 });
export const F = { gray, grayD, grayL };

// ---- Mk 45 5-inch gun mount ----
export function gun5(mat = grayD, { barrel = 5.4, mod4 = true } = {}) {
  const g = new THREE.Group();
  g.add(cyl(1.7, 1.9, 0.55, dkgray, 0, 0.27, 0, 'y', 24));
  g.add(loft([{ x: 2.0, w: 0.55, t: 0.5, b: 0.0, y: 0.8, n: 3.5 }, { x: 1.2, w: 1.05, t: 0.95, b: 0.0, y: 0.6, n: 3.5 }, { x: -0.6, w: 1.45, t: 1.1, b: 0.0, y: 0.55, n: 3.5 }, { x: -2.0, w: 1.3, t: 0.85, b: 0.0, y: 0.55, n: 3.5 }, { x: -2.3, w: 0.9, t: 0.5, b: 0.0, y: 0.55, n: 3.5 }], mat, { seg: 24, sub: 3 }));
  g.add(box(0.5, 0.4, 0.9, MAT.dark, 1.6, 1.0, 0)); // gun port
  g.add(cyl(0.2, 0.2, 1.2, MAT.dark, 2.1, 1.0, 0, 'x', 12)); // shroud
  g.add(cyl(0.12, 0.13, barrel, MAT.steel, 2.5 + barrel / 2 - 0.4, 1.0, 0, 'x', 14));
  g.add(cyl(0.17, 0.17, 0.5, MAT.dark, 2.1 + barrel - 0.6, 1.0, 0, 'x', 12)); // muzzle brake
  if (mod4) g.add(box(0.2, 0.1, 0.4, MAT.dark, 0.2, 1.78, 0)); // sight
  return g;
}
// ---- 155 mm AGS faceted turret ----
export function agsTurret() {
  const g = new THREE.Group(), m = M(0x7e868c, { r: 0.65, m: 0.2 });
  g.add(cyl(2.2, 2.4, 0.5, dkgray, 0, 0.25, 0, 'y', 24));
  g.add(loft([{ x: 3.2, w: 0.9, t: 0.6, b: 0, y: 0.5, n: 4 }, { x: 1.6, w: 2.2, t: 1.7, b: 0, y: 0.5, n: 4 }, { x: -1.6, w: 2.6, t: 2.0, b: 0, y: 0.5, n: 4 }, { x: -3.4, w: 2.0, t: 1.4, b: 0, y: 0.5, n: 4 }], m, { seg: 8, sub: 2 }));
  g.add(box(1.0, 0.7, 1.6, MAT.dark, 3.0, 1.6, 0));
  [0.6, -0.6].forEach(z => g.add(cyl(0.2, 0.22, 7, MAT.steel, 6.5, 1.6, z * 0.65, 'x', 14)));
  return g;
}
// ---- Mk 41 VLS deck: w (X) x d (Z) ----
export function vls(w, d, mat = M(0x4d5459, { r: 0.8, m: 0.3 })) {
  const g = new THREE.Group(); g.add(box(w, 0.2, d, mat, 0, 0.1, 0));
  const nx = Math.max(Math.floor(w / 1.0), 1), nz = Math.max(Math.floor(d / 1.0), 1), px = w / nx, pz = d / nz;
  const hatch = M(0x6b7379, { r: 0.55, m: 0.4 }), seam = MAT.black;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -w / 2 + (i + 0.5) * px, z = -d / 2 + (j + 0.5) * pz;
    g.add(box(px * 0.84, 0.08, pz * 0.84, hatch, x, 0.24, z)); g.add(box(px * 0.9, 0.03, pz * 0.9, seam, x, 0.215, z));
  }
  g.add(box(w + 0.3, 0.12, 0.12, grayD, 0, 0.2, d / 2 + 0.05)); g.add(box(w + 0.3, 0.12, 0.12, grayD, 0, 0.2, -d / 2 - 0.05));
  return g;
}
// ---- Phalanx CIWS ----
export function ciws(mat = M(0xe9ecee, { r: 0.4 })) {
  const g = new THREE.Group(); g.add(cyl(0.85, 1.0, 1.2, dkgray, 0, 0.6, 0, 'y', 16));
  g.add(loft([{ x: 0.9, w: 0.1, t: 0.1, b: 0.1, y: 2.0 }, { x: 0.5, w: 0.65, t: 0.7, b: 0.7, y: 2.0 }, { x: -0.5, w: 0.8, t: 0.85, b: 0.8, y: 2.0 }, { x: -0.9, w: 0.7, t: 0.7, b: 0.7, y: 1.95 }], mat, { seg: 20 }));
  g.add(sph(0.55, mat, -0.35, 2.7, 0, 1, 0.9, 1)); g.add(cyl(0.38, 0.38, 0.9, mat, 0.3, 1.45, 0, 'y', 14));
  g.add(cyl(0.28, 0.28, 1.2, MAT.dark, 1.2, 2.0, 0, 'x', 10)); [0, 1, 2, 3, 4, 5].forEach(i => { const a = i / 6 * Math.PI * 2; g.add(cyl(0.05, 0.05, 1.8, MAT.black, 1.7, 2.0 + Math.sin(a) * 0.15, Math.cos(a) * 0.15, 'x', 5)); });
  return g;
}
// ---- SeaRAM / RAM launcher ----
export function ram(mat = M(0xb5bbc0, { r: 0.5 })) {
  const g = new THREE.Group(); g.add(cyl(0.7, 0.8, 0.9, dkgray, 0, 0.45, 0, 'y', 14)); g.add(box(1.9, 1.5, 1.7, mat, 0, 1.6, 0));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) g.add(cyl(0.12, 0.12, 0.05, MAT.dark, 0.97, 1.0 + i * 0.4, -0.6 + j * 0.4, 'x', 8)); return g;
}
// ---- SPY-1 phased-array panel (face points +X) ----
export function spyPanel(w, h, frame = M(0x363d42, { r: 0.55, m: 0.3 })) {
  const g = new THREE.Group(); const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: spyMap(), roughness: 0.5, metalness: 0.4 }));
  face.rotation.y = Math.PI / 2; face.position.x = 0.16; g.add(face); g.add(box(0.32, h + 0.3, w + 0.3, frame)); return g;
}
// ---- lattice mast ----
export function latticeMast(h, w0 = 3, w1 = 1.2, { levels = 5, mat = grayD } = {}) {
  const g = new THREE.Group(), pts = (y, w) => [[w, y, w], [w, y, -w], [-w, y, -w], [-w, y, w]];
  const wy = y => (w0 + (w1 - w0) * y / h) / 2;
  for (let c = 0; c < 4; c++) { const [a, b] = [[1, 1], [1, -1], [-1, -1], [-1, 1]][c]; g.add(tube([[a * w0 / 2, 0, b * w0 / 2], [a * w1 / 2, h, b * w1 / 2]], 0.09, mat, 6)); }
  for (let k = 1; k <= levels; k++) { const y = h * k / (levels + 1), w = wy(y); const ring = pts(y, w); for (let i = 0; i < 4; i++) { const p = ring[i], q = ring[(i + 1) % 4]; g.add(tube([p, q], 0.05, mat, 4)); } if (k % 2) { const y2 = y + h / (levels + 1), w2 = wy(y2); g.add(tube([[w, y, w], [-w2, y2, -w2]], 0.04, mat, 4)); g.add(tube([[w, y, -w], [-w2, y2, w2]], 0.04, mat, 4)); } }
  g.add(box(w1 * 1.6, 0.18, w1 * 1.6, mat, 0, h * 0.62, 0)); g.add(box(0.12, 0.12, w1 * 4, mat, 0, h * 0.8, 0)); g.add(cyl(0.04, 0.04, 4.5, MAT.steel, 0, h + 2.2, 0, 'y', 5)); g.add(cyl(0.1, 0.1, h * 0.38, mat, 0, h * 0.81, 0, 'y', 6));   // central spine joins crossbars, yardarm and whip
  g.add(cyl(0.02, 0.02, w1 * 5, MAT.steel, 0, h * 0.9, 0, 'z', 4)); g.add(sph(0.14, MAT.red, 0, h + 4.4, 0));
  return g;
}
export function mast(h, r = 0.35, mat = grayD) { return latticeMast(h, r * 7, r * 2.8, { mat }); }
// ---- funnel / stack: sloped uptake with grating & cooling louvers ----
export function stack(w, d, h, mat = grayD, dx = 0) {
  const g = new THREE.Group();
  g.add(frustum(w, d, w * 0.82, d * 0.82, h, mat, 0, 0, 0, dx)); g.add(box(w * 0.78, 0.14, d * 0.78, MAT.black, dx, h + 0.05, 0));
  for (let i = 0; i < 6; i++) { g.add(box(0.03, 0.07, d * 0.78, MAT.dark, dx - w * 0.3 + i * w * 0.12, h + 0.14, 0)); }
  g.add(box(w * 0.95, 0.3, d * 0.95, M(0x3a4147), dx, h - 0.05, 0));
  for (let i = 0; i < 4; i++) g.add(box(w * 0.7, 0.06, 0.02, MAT.dark, dx * 0.7, h * 0.25 + i * h * 0.16, d * 0.43));
  return g;
}
// ---- windowed deckhouse tier ----
export function house(w, d, h, topW, topD, mat = gray, { dx = 0, rows = 1, glass = true } = {}) {
  const g = new THREE.Group(); g.add(frustum(w, d, topW, topD, h, mat, 0, 0, 0, dx));
  if (glass) { const wm = new THREE.MeshStandardMaterial({ map: windowMap(rows), roughness: 0.4, metalness: 0.3 });
    const yc = h * 0.55, wc = w + (topW - w) * 0.55, zt = (d + (topD - d) * 0.55) / 2 + 0.025, tilt = Math.atan2((d - topD) / 2, h);
    [1, -1].forEach(s => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(Math.min(wc, topW) * 0.9, 1), Math.min(h * 0.55, 2.2 * rows)), wm); pl.position.set(dx * 0.55, yc, s * zt); if (s < 0) pl.rotation.y = Math.PI; pl.rotation.x = -s * tilt; g.add(pl); }); }
  return g;
}
// ---- bridge wing windows (glass band on the front of a bridge box) ----
export function bridge(w, d, h, mat = grayL) { const g = new THREE.Group(); g.add(box(w, h, d, mat)); g.add(box(0.06, h * 0.45, d * 0.94, MAT.glass, w / 2 + 0.01, h * 0.1, 0)); [1, -1].forEach(s => { g.add(box(w * 0.92, h * 0.4, 0.06, MAT.glass, 0, h * 0.1, s * (d / 2 + 0.01))); g.add(box(w * 0.4, 0.25, 1.5, mat, w * 0.1, -h * 0.2, s * (d / 2 + 0.75))); }); g.add(box(w * 1.1, 0.14, d * 1.1, dkgray, 0, h / 2 + 0.07, 0)); return g; }
// ---- parked jet / generic fixed-wing for flight decks ----
export function deckJet(kind = 'hornet', { fold = false } = {}) {
  const g = new THREE.Group(), m = SK(0x80888e, { tex: 'panel', bump: 0.1, r: 0.5, m: 0.2 }), dm = M(0x5b6369);
  const s = kind === 'e2' ? 1.0 : 1;
  if (kind === 'e2') {
    g.add(loft([{ x: 8.9, w: 0.05, t: 0.05, b: 0.05, y: 1.5 }, { x: 6.6, w: 1.0, t: 0.95, b: 0.85, y: 1.6 }, { x: 2, w: 1.3, t: 1.2, b: 1.05, y: 1.6 }, { x: -5, w: 1.0, t: 0.9, b: 0.8, y: 1.7 }, { x: -8.7, w: 0.2, t: 0.18, b: 0.18, y: 2.0 }], m, { seg: 16, sub: 2 }));
    g.add(cyl(3.5, 3.5, 0.7, M(0xb4bac0), -0.3, 4.9, 0, 'y', 28)); g.add(box(0.5, 2.1, 0.5, m, 1.9, 3.6, 0)); g.add(box(0.5, 2.1, 0.5, m, -2.2, 3.6, 0));
    [1, -1].forEach(sg => { g.add(foil({ side: sg, x: 3.8, y: 2.6, z: 0.8, rc: 3.7, tc: 1.9, span: fold ? 5 : 11.5, sweep: 0.4, th: 0.12 }, m)); g.add(cyl(0.6, 0.7, 4, m, 3, 2.3, sg * 3.9, 'x', 12)); g.add(box(0.1, 2.0, 0.4, dm, 5.1, 2.4, sg * 3.9)); g.add(box(0.05, 3.4, 1.2, dm, -6.2, 4.0, sg * 2)); });
    { const gm = M(0x30363a, { r: 0.6, m: 0.3 }), tire = M(0x16191b, { r: 0.9 }); g.add(box(0.1, 0.8, 0.1, gm, 6.4, 0.45, 0)); g.add(cyl(0.3, 0.3, 0.2, tire, 6.4, 0.3, 0, 'z', 12));
      [1, -1].forEach(sg => { g.add(box(0.16, 1.5, 0.16, gm, 3.0, 0.85, sg * 3.9)); g.add(cyl(0.5, 0.5, 0.28, tire, 3.0, 0.5, sg * 3.9, 'z', 12)); }); }
    return g; }
  g.add(loft([{ x: 9.0, w: 0.03, t: 0.03, b: 0.03, y: 1.6 }, { x: 7, w: 0.6, t: 0.55, b: 0.46, y: 1.65 }, { x: 3.5, w: 0.92, t: 0.82, b: 0.62, y: 1.7, n: 2.6 }, { x: -2, w: 1.1, t: 0.72, b: 0.58, y: 1.6, n: 3 }, { x: -7, w: 1.2, t: 0.52, b: 0.5, y: 1.55, n: 3 }, { x: -9, w: 0.8, t: 0.4, b: 0.4, y: 1.55 }], m, { seg: 14, sub: 2 }));
  g.add(loft([{ x: 5.2, w: 0.01, t: 0.01, y: 2.2 }, { x: 4.3, w: 0.5, t: 0.55, y: 2.2 }, { x: 2.3, w: 0.5, t: 0.45, y: 2.2 }, { x: 1.8, w: 0.1, t: 0.05, y: 2.2 }], MAT.glass, { seg: 12, sub: 2 }));
  [1, -1].forEach(sg => { g.add(foil({ side: sg, x: 0.9, y: 1.5, z: 0.7, rc: 4.5, tc: 1.3, span: fold ? 2.2 : 6.1, sweep: 2.1, th: 0.055 }, m)); g.add(foil({ side: sg, x: -5.2, y: 1.55, z: 0.8, rc: 2.9, tc: 1.0, span: 3.7, sweep: 1.95, th: 0.05 }, m));
    const f = foil({ side: 1, x: 0, y: 0, z: 0, rc: 3.5, tc: 1.35, span: 3.0, sweep: 1.7, th: 0.055 }, m); const h = new THREE.Group(); f.rotation.x = -Math.PI / 2; h.add(f); h.rotation.x = sg * 0.34; h.position.set(-3.6, 2.0, sg * 0.8); g.add(h); });
  // landing gear so parked jets rest on the deck
  { const gm = M(0x30363a, { r: 0.6, m: 0.3 }), tire = M(0x16191b, { r: 0.9 });
    g.add(box(0.1, 1.2, 0.1, gm, 5.0, 0.7, 0)); g.add(cyl(0.27, 0.27, 0.22, tire, 5.0, 0.27, 0, 'z', 12));
    [1, -1].forEach(sg => { g.add(box(0.14, 1.25, 0.14, gm, -0.6, 0.75, sg * 1.6)); g.add(cyl(0.38, 0.38, 0.26, tire, -0.6, 0.38, sg * 1.6, 'z', 12)); g.add(box(0.1, 0.1, 0.8, gm, -0.6, 1.3, sg * 1.2)); }); }
  return g;
}
// small helicopter (SH-60 style) for hangar decks, ~15 m
export function deckHelo(scale = 1) {
  const g = new THREE.Group(), m = M(0x59616a, { r: 0.55, m: 0.25 });
  g.add(loft([{ x: 4.9, w: 0.05, t: 0.05, b: 0.05, y: 1.5 }, { x: 3.4, w: 1.0, t: 0.95, b: 0.78, y: 1.7 }, { x: 0, w: 1.2, t: 1.0, b: 0.8, y: 1.8 }, { x: -3.2, w: 0.7, t: 0.6, b: 0.5, y: 1.95 }], m, { seg: 12, sub: 2 }));
  g.add(loft([{ x: -3.2, w: 0.5, t: 0.4, b: 0.35, y: 2.0 }, { x: -9.5, w: 0.15, t: 0.2, b: 0.15, y: 2.3 }], m, { seg: 10 })); g.add(box(1.0, 2.6, 0.2, m, -9.0, 3.3, 0));
  const r = new THREE.Group(); [0, 1, 2, 3].forEach(i => { const b = box(8, 0.05, 0.5, MAT.black, 4, 0, 0), pv = new THREE.Group(); pv.add(b); pv.rotation.y = i * Math.PI / 2; r.add(pv); }); r.position.set(0.3, 4.0, 0); g.add(r); g.add(cyl(0.2, 0.3, 1.5, m, 0.3, 3.4, 0, 'y', 8));
  // landing gear: two main struts + wheels, and a tail wheel, so the helicopter rests on the deck
  [1, -1].forEach(sd => { g.add(box(0.14, 1.0, 0.14, m, 0.6, 0.75, sd * 0.85)); g.add(cyl(0.3, 0.3, 0.22, MAT.black, 0.6, 0.3, sd * 0.95, 'z', 12)); g.add(box(0.1, 0.1, 0.8, m, 0.6, 1.2, sd * 0.5)); });
  g.add(box(0.12, 1.9, 0.12, m, -7.6, 1.1, 0)); g.add(cyl(0.22, 0.22, 0.14, MAT.black, -7.6, 0.22, 0, 'z', 10));
  g.scale.setScalar(scale); return g;
}
export function rhib(len = 7) {
  const g = new THREE.Group(), hullM = M(0x3e4348, { r: 0.7 }), tubeM = M(0x2a2f33, { r: 0.9, m: 0 });
  g.add(loft([{ x: len / 2, w: 0.05, t: 0.05, b: 0.05, y: 0.5 }, { x: len / 2 - 1, w: 0.7, t: 0.45, b: 0.35, y: 0.5 }, { x: -len / 2, w: 1.0, t: 0.45, b: 0.3, y: 0.5 }], hullM, { seg: 14 }));
  [1, -1].forEach(s => g.add(tube([[len / 2 - 0.4, 0.9, s * 0.25], [len / 2 - 1.4, 0.9, s * 1.05], [-len / 2 + 0.4, 0.9, s * 1.1], [-len / 2, 0.85, s * 0.8]], 0.32, tubeM, 10)));
  g.add(box(0.9, 0.7, 0.9, MAT.dark, -0.5, 1.0, 0)); g.add(box(0.5, 0.5, 0.6, M(0x2a2f33), -len / 2 - 0.2, 0.9, 0)); return g;
}
export function lcac() {
  const g = new THREE.Group(), m = M(0x59604d, { r: 0.7, m: 0.2 });
  g.add(loft([{ x: 13, w: 0.1, t: 0.1, b: 0.1, y: 1.4 }, { x: 12, w: 5.5, t: 0.9, b: 0.9, y: 1.5, n: 4 }, { x: 8, w: 7, t: 1.2, b: 1.0, y: 1.5, n: 5 }, { x: -12, w: 7, t: 1.2, b: 1.0, y: 1.5, n: 5 }, { x: -13, w: 6.2, t: 1.0, b: 0.9, y: 1.5, n: 4 }], m, { seg: 20, sub: 2 }));
  g.add(box(26, 0.7, 14.5, MAT.black, 0, 0.35, 0)); g.add(box(8, 3, 4, m, 1, 3.4, 5)); g.add(box(1.6, 1.4, 4, MAT.glass, 4.8, 3.6, 5)); [1, -1].forEach(s => g.add(cyl(1.5, 1.5, 3, M(0x30363a), -11, 3, s * 3.5, 'y', 14)));
  return g;
}
// anchor + hawsepipe + bollards: small bow details
export function bowDetails(x, y, zHalf) { const g = new THREE.Group(); [1, -1].forEach(s => { g.add(cyl(0.35, 0.35, 0.4, MAT.dark, x, y, s * zHalf, 'z', 10)); g.add(sph(0.3, MAT.dark, x, y - 0.5, s * (zHalf + 0.1))); }); g.add(cyl(0.9, 1.2, 1.4, dkgray, x - 3, y + 0.85, 0, 'y', 14)); g.add(box(1.4, 0.2, 2.4, dkgray, x - 5, y + 0.28, 0)); return g; }
