// High-detail Marine Corps platforms.  +X forward, +Y up, +Z starboard.
import * as THREE from 'three';
import { M, SK, C, box, cyl, sph, cone, frustum, prism, loft, foil, wingLine, wingRib, grp, at, tube, ModelBuilder } from './geo.js';
import { MAT, missile, bomb, pod, pylon, wheel, gearLeg, nozzle, rotorHub, propeller, canopy, skinDecal, antennaBlade, probe, windowsRow, light, seam, fuelTank } from './parts.js';
import { navy } from './air2.js';
const sign = [1, -1];
const gp = (c, o = {}) => SK(c, { tex: 'panel', r: 0.55, m: 0.22, bump: 0.15, double: true, ...o });

// ===================== KC-130J SUPER HERCULES =====================
export function buildKC130(def) {
  const mb = new ModelBuilder(def), L = 29.8, h = L / 2, hz = gp(0x6e767c), hzD = gp(0x555d63), hzL = gp(0x848c92);
  const gF = mb.part('Fuselage', 'Wide, round cargo fuselage with rear ramp. Cargo / troop / refueling tanker.', [0, 0, 0]);
  const fus = loft([{ x: h, w: 0.05, t: 0.05, b: 0.05, y: 0.1 }, { x: h - 0.8, w: 0.8, t: 0.85, b: 0.8, y: 0.15 }, { x: h - 2.8, w: 1.6, t: 1.7, b: 1.5, y: 0.2 }, { x: h - 5, w: 1.95, t: 1.95, b: 1.75, y: 0.15, n: 2.4 }, { x: -h + 9, w: 1.95, t: 1.95, b: 1.75, y: 0.15, n: 2.4 }, { x: -h + 4.5, w: 1.7, t: 1.6, b: 1.4, y: 0.5, n: 2.4 }, { x: -h + 1.2, w: 0.9, t: 0.9, b: 0.5, y: 1.0, n: 2.6 }, { x: -h, w: 0.5, t: 0.5, b: 0.3, y: 1.2 }], hz, { seg: 40, sub: 3, uvLen: 4 }); gF.add(fus);
  gF.add(loft([{ x: h + 0.1, w: 0.05, t: 0.05, b: 0.05, y: 0.1 }, { x: h - 0.8, w: 0.8, t: 0.85, b: 0.8, y: 0.15 }, { x: h - 1.8, w: 1.3, t: 1.3, b: 1.2, y: 0.18 }], gp(0x4b5156, { r: 0.6 }), { seg: 28 }));
  sign.forEach(s => { [h - 3.2, h - 4.2].forEach(x => gF.add(skinDecal(fus, [x, 6, s * 0.6], [0, -1, 0], 0.9, 0.55, MAT.glass))); gF.add(skinDecal(fus, [h - 3.5, 1.45, s * 5], [0, 0, -s], 1.4, 0.55, MAT.glass)); gF.add(skinDecal(fus, [h - 5.4, 1.35, s * 5], [0, 0, -s], 1.4, 0.4, MAT.glass)); gF.add(skinDecal(fus, [4, 0.2, s * 5], [0, 0, -s], 0.9, 1.9, hzD)); gF.add(skinDecal(fus, [-4, 0.2, s * 5], [0, 0, -s], 1.0, 1.7, hzD)); [1, 2.4].forEach(x => gF.add(skinDecal(fus, [x, 0.9, s * 5], [0, 0, -s], 0.24, 0.24, MAT.glass))); });
  gF.add(at(prism([[-h + 5.8, -1.6], [-h + 5.8, 1.6], [-h + 0.9, 1.0], [-h + 0.9, -1.0]], -1.2, 0.14, hzD), 0, 0, 0)); gF.add(box(0.06, 2.2, 2.8, MAT.dark, -h + 5.9, 0.3, 0)); // rear ramp
  gF.add(at(antennaBlade(0.6, 0.6), 4, 2.1, 0)); gF.add(at(antennaBlade(0.5, 0.5), -3, 2.0, 0)); gF.add(sph(0.3, hzL, h - 6.8, 2.1, 0, 1.6, 0.6, 0.8));
  const gW = mb.part('High Wing', 'Straight high-mounted wing carrying FOUR turboprops; large wing area for short-field operations.', [0, 4.5, 0]);
  sign.forEach(s => { gW.add(foil({ side: s, x: 3.9, y: 1.85, z: 1.5, rc: 4.6, tc: 2.8, span: 18.7, sweep: 0.5, th: 0.15, dih: 0.35 }, hz)); { const wo = { side: s, x: 3.9, y: 1.85, z: 1.5, rc: 4.6, tc: 2.8, span: 18.7, sweep: 0.5, th: 0.15, dih: 0.35 }; gW.add(wingLine(wo, 0.74, 0.1, 0.95, MAT.dark)); gW.add(wingRib(wo, 0.7, 0.74, 1.0, MAT.dark)); } gW.add(at(light(s > 0 ? 'g' : 'r', 0.12), 2.2, 2.2, s * 20.2)); });
  const gE = mb.part('Four Turboprops', 'Four Rolls-Royce AE2100D3 turboprops with six-bladed scimitar props.', [0, 1, 6]);
  [5.4, 9.6].forEach(z => sign.forEach(s => { gE.add(at(loft([{ x: 5.2, w: 0.05, t: 0.05, b: 0.05 }, { x: 4.8, w: 0.5, t: 0.5, b: 0.5 }, { x: 3.6, w: 0.7, t: 0.78, b: 0.7 }, { x: 0.4, w: 0.72, t: 0.78, b: 0.75 }, { x: -2.2, w: 0.55, t: 0.55, b: 0.5 }, { x: -3.0, w: 0.2, t: 0.2, b: 0.2 }], hz, { seg: 24, sub: 3 }), 0, 1.35 - 0.0, s * z)); const p = propeller(2.1, 6, { chord: 0.4, scim: 0.15 }); p.position.set(5.3, 1.35, s * z); gE.add(p); mb.spin(p, 'x', 20); }));
  const gH = mb.part('Refueling Pods', 'Under-wing hose-and-drogue refueling pods outboard of the outer engines — the KC-130 tell.', [0, -3, 8]);
  sign.forEach(s => { gH.add(at(pylon(0.5, 3.4), 3, 1.5, s * 13.5)); gH.add(at(pod(4.8, 0.5, 0xb4bbc0), 2.8, 0.85, s * 13.5)); gH.add(cone(0.45, 1.2, M(0xd8b436), 5.5, 0.85, s * 13.5, 'x')); gH.add(cyl(0.12, 0.12, 0.5, MAT.dark, 0.2, 0.55, s * 13.5, 'y', 6)); });
  const gT = mb.part('T-Tail', 'T-tail: horizontal stabilizers mounted atop the big vertical fin.', [-5, 3, 0]);
  gT.add(at(foil({ side: 1, x: 0, y: 0, z: 0, rc: 6.4, tc: 2.4, span: 6.4, sweep: 3.8, th: 0.12 }, hz), 0, 0, 0)); { const f = foil({ side: 1, x: 0, y: 0, z: 0, rc: 6.4, tc: 2.4, span: 6.4, sweep: 3.8, th: 0.12 }, hz), g = new THREE.Group(); f.rotation.x = -Math.PI / 2; g.add(f); g.position.set(-h + 6.8, 1.4, 0); gT.children.pop(); gT.add(g); }
  sign.forEach(s => gT.add(foil({ side: s, x: -h + 3.8, y: 7.8, z: 0.1, rc: 3.4, tc: 1.7, span: 6.3, sweep: 0.8, th: 0.09 }, hz))); gT.add(at(box(2.2, 0.3, 0.5, hzD), -h + 3, 7.9, 0)); gT.add(at(sph(0.1, MAT.light), -h + 1, 7.2, 0));
  const gG = mb.part('Landing Gear', 'Main gear in sponsons on the lower fuselage.', [0, -4, 0]);
  sign.forEach(s => { gG.add(loft([{ x: 3.6, w: 0.1, t: 0.1, b: 0.1, y: -1.5, z: s * 2.05 }, { x: 2.0, w: 0.7, t: 0.7, b: 0.7, y: -1.5, z: s * 2.1 }, { x: -3.0, w: 0.75, t: 0.7, b: 0.7, y: -1.5, z: s * 2.1 }, { x: -5.0, w: 0.2, t: 0.2, b: 0.2, y: -1.4, z: s * 2.05 }], hz, { seg: 22 })); const w = wheel(0.75, 0.5); w.position.set(-0.5, -1.9, s * 2.05); gG.add(w); const w2 = wheel(0.75, 0.5); w2.position.set(-1.6, -1.9, s * 2.05); gG.add(w2); });
  { const n = gearLeg(1.2, { r: 0.45, w: 0.28, twin: true }); n.position.set(h - 4.6, -1.6, 0); gG.add(n); }
  mb.pin('Four turboprops', 'KC-130: four engines.', [5.3, 1.35, 5.4], gE); mb.pin('Drogue pods', 'Refueling pods under outer wings.', [2.8, 0.85, 13.5], gH); mb.pin('T-tail', 'Horizontal stab on top of the fin.', [-h + 2.4, 8, 0], gT);
  return mb.result();
}
// ===================== MQ-9A REAPER =====================
export function buildMQ9(def) {
  const mb = new ModelBuilder(def), hz = gp(0xa2a8ac, { r: 0.45 }), hzD = gp(0x7e868b);
  const gF = mb.part('Fuselage', 'Slim fuselage with a bulbous nose housing satellite antenna and sensors (EO/IR ball under the nose).', [0, 0, 0]);
  gF.add(loft([{ x: 5.3, w: 0.05, t: 0.05, b: 0.05, y: 0.1 }, { x: 4.8, w: 0.35, t: 0.4, b: 0.3, y: 0.15 }, { x: 3.8, w: 0.62, t: 0.78, b: 0.5, y: 0.2 }, { x: 2, w: 0.66, t: 0.8, b: 0.55, y: 0.18 }, { x: -1.0, w: 0.6, t: 0.62, b: 0.5, y: 0.1 }, { x: -3.0, w: 0.4, t: 0.4, b: 0.34, y: 0.1 }, { x: -4.2, w: 0.3, t: 0.3, b: 0.3, y: 0.1 }], hz, { seg: 26, sub: 3 }));
  gF.add(sph(0.38, M(0x1c2226, { m: 0.6, r: 0.3 }), 4.4, -0.56, 0)); gF.add(cyl(0.34, 0.34, 0.1, MAT.black, 4.4, -0.38, 0, 'y', 14)); gF.add(sph(0.8, gp(0xd6dadc, { r: 0.35 }), 3.9, 0.72, 0, 1.5, 0.55, 0.6)); gF.add(box(0.5, 0.1, 0.6, hzD, 1.0, 0.82, 0)); gF.add(at(antennaBlade(0.4, 0.45), 1.5, 0.86, 0)); gF.add(at(sph(0.14, MAT.dark), 5.0, 0.15, 0));
  gF.add(box(0.03, 0.4, 0.7, MAT.dark, 3.0, 0.3, 0.64)); gF.add(box(0.03, 0.4, 0.7, MAT.dark, 3.0, 0.3, -0.64));
  const gW = mb.part('Long Straight Wings', '66 ft span, long thin straight wings for endurance (27+ hours). Four hardpoints for Hellfire / LGBs.', [0, 3, 0]);
  sign.forEach(s => { gW.add(foil({ side: s, x: 1.7, y: 0, z: 0.5, rc: 1.6, tc: 0.75, span: 9.5, sweep: 0.35, th: 0.1, dih: 0.12 }, hz)); { const wo = { side: s, x: 1.7, y: 0, z: 0.5, rc: 1.6, tc: 0.75, span: 9.5, sweep: 0.35, th: 0.1, dih: 0.12 }; gW.add(wingLine(wo, 0.72, 0.1, 0.95, MAT.dark)); } });
  const gS = mb.part('Weapons', 'Hellfire missiles and laser-guided bombs on underwing hardpoints.', [0, -3, 0]);
  sign.forEach(s => { [2.0, 4.0].forEach((z, i) => { gS.add(at(pylon(0.25, 1.4), 1.2, -0.05, s * z)); const m = missile(1.6, 0.09, 0x4a5258); m.position.set(1.2, -0.3, s * z); gS.add(m); }); const b = bomb(2.3, 0.15, 0x5a6258); b.position.set(1.1, -0.35, s * 6.0); gS.add(b); gS.add(at(pylon(0.25, 1.4), 1.1, -0.08, s * 6.0)); });
  const gT = mb.part('Y-Tail', 'MQ-9 tail is a "Y": two ruddervators slanting UP-and-out plus one ventral fin pointing straight DOWN (the MQ-1 Predator has an inverted V instead). The pusher prop sits behind it.', [-4, -3, 0]);
  sign.forEach(s => { const f = foil({ side: s, x: 0, y: 0, z: 0.1, rc: 1.7, tc: 0.9, span: 2.3, sweep: 0.8, th: 0.07 }, hz); const g = new THREE.Group(); g.add(f); g.rotation.x = -s * 0.8; g.position.set(-2.6, 0.12, 0); gT.add(g); });   // two ruddervators slanting up and out
  { const v = foil({ side: 1, x: 0, y: 0, z: 0.05, rc: 1.7, tc: 0.8, span: 1.3, sweep: 0.9, th: 0.07 }, hz), g = new THREE.Group(); g.add(v); g.rotation.x = Math.PI / 2; g.position.set(-2.6, -0.1, 0); gT.add(g);   // ventral fin straight down
    gT.add(box(0.7, 0.07, 0.12, MAT.dark, -3.55, -1.37, 0)); }   // tail bumper at the bottom of the fin
  const gE = mb.part('Pusher Propeller & Engine', 'Honeywell TPE331 turboprop driving a 3-blade pusher prop at the rear.', [-4, 0, 0]);
  gE.add(loft([{ x: -3.4, w: 0.4, t: 0.42, b: 0.38 }, { x: -4.4, w: 0.45, t: 0.46, b: 0.4 }, { x: -5.0, w: 0.2, t: 0.2, b: 0.2 }], hzD, { seg: 18 })); const p = propeller(1.0, 3, { chord: 0.28, spinnerR: 0.16, scim: 0.04 }); p.position.set(-5.0, 0, 0); p.rotation.y = Math.PI; gE.add(p); mb.spin(p, 'x', 26); gE.add(box(0.8, 0.2, 0.08, MAT.dark, -3.8, 0.34, 0));
  const gG = mb.part('Landing Gear', 'Fixed-ish tricycle gear.', [0, -3, 0]);
  { const n = gearLeg(0.85, { r: 0.18, w: 0.12, strutR: 0.04 }); n.position.set(3.3, -0.4, 0); gG.add(n); sign.forEach(s => { const m = gearLeg(0.85, { r: 0.22, w: 0.14, strutR: 0.045 }); m.position.set(-0.8, -0.4, s * 0.55); gG.add(m); }); }
  mb.pin('Y-tail', 'Two ruddervators slope UP plus a ventral fin pointing DOWN.', [-3.6, 0.4, 1.0], gT); mb.pin('Rear pusher propeller', 'Propeller at the BACK.', [-5.0, 0, 0], gE); mb.pin('Bulbous nose', 'Satcom dome + sensor ball.', [4.3, 0.9, 0], gF);
  return mb.result();
}
// Conformal surface patch cut out of a loft hull: samples the hull's own vertex grid between x0..x1 and angle a0..a1 (deg; 0 = +Z side, 90 = top, 180 = -Z side)
// and lifts it along the surface normal, so glass / seams / door panels sit perfectly flush on curved skin (no flat boxes stuck on a round body).
const dbl = (m) => { const c = m.clone(); c.side = THREE.DoubleSide; return c; };
export function hullPatch(hull, seg, x0, x1, a0, a1, mat, lift = 0.012) {
  const g = hull.geometry, P = g.attributes.position, N = g.attributes.normal, R = Math.round((P.count - 2) / (seg + 1));
  const xr = i => P.getX(i * seg), asc = xr(R - 1) > xr(0);
  const vert = (x, f) => { // ring blend along x, angle blend along k
    let i = 0; for (; i < R - 2; i++) { const a = xr(i), b = xr(i + 1); if ((x - a) * (x - b) <= 0 && a !== b) break; }
    const xa = xr(i), xb = xr(i + 1), tt = xb === xa ? 0 : THREE.MathUtils.clamp((x - xa) / (xb - xa), 0, 1);
    const fk = (((f % 1) + 1) % 1) * seg, k0 = Math.floor(fk) % seg, k1 = (k0 + 1) % seg, u = fk - Math.floor(fk);
    const pt = new THREE.Vector3(), nm = new THREE.Vector3(), q = new THREE.Vector3(), q2 = new THREE.Vector3();
    [[i, 1 - tt], [i + 1, tt]].forEach(([r, wt]) => { [[k0, 1 - u], [k1, u]].forEach(([k, wu]) => { const id = r * seg + k; pt.add(q.set(P.getX(id), P.getY(id), P.getZ(id)).multiplyScalar(wt * wu)); nm.add(q2.set(N.getX(id), N.getY(id), N.getZ(id)).multiplyScalar(wt * wu)); }); });
    nm.normalize(); const cc = new THREE.Vector3(); for (let k = 0; k < seg; k += 4) cc.add(q.set(P.getX(i * seg + k), P.getY(i * seg + k), P.getZ(i * seg + k))); cc.multiplyScalar(4 / seg);
    if (nm.dot(q.copy(pt).sub(cc)) < 0) nm.negate();   // always lift outward
    return pt.addScaledVector(nm, lift);
  };
  const nx = Math.max(2, Math.ceil(Math.abs(x1 - x0) / 0.12)), na = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 5)), pos = [], idx = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= na; j++) { const v = vert(x0 + (x1 - x0) * i / nx, (a0 + (a1 - a0) * j / na) / 360); pos.push(v.x, v.y, v.z); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + 1, c = a + na + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setIndex(idx); pg.computeVertexNormals();
  const m = new THREE.Mesh(pg, dbl(mat)); return m;
}
// same patch on both sides (port side mirrored)
function patch2(g, hull, seg, x0, x1, a0, a1, mat, lift) { g.add(hullPatch(hull, seg, x0, x1, a0, a1, mat, lift)); g.add(hullPatch(hull, seg, x0, x1, 180 - a1, 180 - a0, mat, lift)); }
function skidPair(g, attack) {
  sign.forEach(s => {
    g.add(tube([[-1.9, -0.55, s * 1.05], [-1.0, -0.55, s * 1.05], [2.6, -0.55, s * 1.05], [3.2, -0.5, s * 1.05], [3.55, -0.2, s * 1.05]], 0.06, MAT.steel, 8));
    [2.0, -0.6].forEach(x => g.add(tube([[x, -0.52, s * 1.05], [x, -0.1, s * 0.82], [x, 0.22, s * 0.3]], 0.05, MAT.steel, 8)));
  });
}
// ===================== UH-1Y VENOM / AH-1Z VIPER =====================
export function buildHuey(def) {
  const attack = def.id === 'ah1z', mb = new ModelBuilder(def), hz = gp(attack ? 0x5f6850 : 0x58623f, { r: 0.6, bump: 0.12 }), hzD = gp(attack ? 0x3f4630 : 0x3f4630), hullM = hz, SEG = 40;
  const gF = mb.part('Fuselage', attack ? 'NARROW tandem cockpit (pilot behind gunner) — a gunship profile.' : 'Wider cabin with sliding doors for 6–8 troops; twin-engine utility airframe.', [0, 0, 0]);
  const tail = [{ x: -5.2, w: 0.3, t: 0.3, b: 0.26, y: 0.97 }, { x: -8.0, w: 0.17, t: 0.22, b: 0.16, y: 1.05 }, { x: -9.15, w: 0.09, t: 0.16, b: 0.09, y: 1.12 }];
  let secs;
  if (attack) secs = [{ x: 5.35, w: 0.27, t: 0.3, b: 0.26, y: 0.36, n: 2.3 }, { x: 4.7, w: 0.42, t: 0.5, b: 0.34, y: 0.42, n: 2.3 }, { x: 3.7, w: 0.56, t: 0.68, b: 0.42, y: 0.55, n: 2.4 }, { x: 2.6, w: 0.62, t: 0.82, b: 0.5, y: 0.66, n: 2.5 }, { x: 1.2, w: 0.66, t: 0.98, b: 0.55, y: 0.7, n: 2.5 }, { x: -0.2, w: 0.7, t: 0.85, b: 0.55, y: 0.72, n: 2.6 }, { x: -1.8, w: 0.6, t: 0.62, b: 0.5, y: 0.8 }, { x: -3.0, w: 0.4, t: 0.42, b: 0.36, y: 0.9 }, ...tail];
  else secs = [{ x: 4.0, w: 0.06, t: 0.06, b: 0.06, y: 0.45 }, { x: 3.75, w: 0.4, t: 0.42, b: 0.33, y: 0.5, n: 2.3 }, { x: 3.0, w: 0.82, t: 0.8, b: 0.5, y: 0.62, n: 2.4 }, { x: 2.0, w: 1.0, t: 0.92, b: 0.58, y: 0.68, n: 2.7 }, { x: 0.6, w: 1.05, t: 0.92, b: 0.6, y: 0.7, n: 3 }, { x: -1.2, w: 1.05, t: 0.88, b: 0.6, y: 0.7, n: 3 }, { x: -2.3, w: 0.8, t: 0.7, b: 0.5, y: 0.8, n: 2.6 }, { x: -3.3, w: 0.45, t: 0.45, b: 0.38, y: 0.9 }, ...tail];
  const hull = loft(secs, hz, { seg: SEG, sub: 9, uvLen: 4 }); gF.add(hull);
  const glass = MAT.glass, P = (...a) => patch2(gF, hull, SEG, ...a);
  const gx = (x0, x1, a0, a1, m = glass, l = 0.012) => P(x0, x1, a0, a1, m, l);
  if (attack) {
    gx(4.95, 3.55, 28, 152); gx(3.3, 1.7, 28, 152);                         // front & rear cockpit glazing (flush)
    gx(4.95, 3.55, 5, 25, glass); gx(3.3, 1.7, 5, 25, glass);
    P(3.5, 3.36, -10, 160, MAT.dark, 0.014); P(1.65, 1.55, -10, 160, MAT.dark, 0.014); P(4.98, 4.9, -10, 160, MAT.dark, 0.014);  // canopy bows
    P(5.0, 1.6, 87, 93, MAT.dark, 0.016); P(4.95, 1.7, 24, 26, MAT.dark, 0.014);                                                   // centre spine & sill line
    P(0.5, 0.45, -5, 70, MAT.dark, 0.008); P(-0.9, -0.95, -5, 70, MAT.dark, 0.008); P(0.5, -0.95, 68, 72, MAT.dark, 0.008);        // access panel
    const tss = sph(0.3, M(0x30373b, { m: 0.5, r: 0.4 }), 5.33, 0.36, 0, 1.0, 1.0, 1.0); gF.add(tss); gF.add(sph(0.14, MAT.glass, 5.58, 0.36, 0, 0.6, 1, 1));   // sensor ball capping the nose
    gF.add(cyl(0.2, 0.24, 0.35, hzD, 4.5, 0.08, 0, 'y', 14)); gF.add(sph(0.23, hzD, 4.5, -0.1, 0, 1.3, 0.9, 1.0)); gF.add(cyl(0.05, 0.05, 1.1, MAT.dark, 5.0, -0.1, 0, 'x', 10)); gF.add(cyl(0.075, 0.075, 0.22, MAT.steel, 5.55, -0.1, 0, 'x', 10));  // 20 mm chin turret + barrel
  } else {
    gx(3.7, 2.45, 52, 128);                                                    // windscreen
    patch2(gF, hull, SEG, 3.35, 2.4, 6, 46, glass, 0.012); P(2.6, 2.45, -5, 130, MAT.dark, 0.014); P(3.72, 3.55, 40, 140, MAT.dark, 0.014); P(3.7, 2.45, 89, 91, MAT.dark, 0.016);
    gx(2.3, 1.2, 8, 44); gx(0.55, -0.95, 8, 44); gx(-1.05, -1.9, 10, 44);    // pilot door window, sliding door window, aft window
    [2.4, 1.1, -1.0].forEach(x => P(x, x - 0.04, -42, 62, MAT.dark, 0.011));   // door seams
    P(2.4, -1.0, -43, -40, MAT.dark, 0.011); P(2.4, 1.1, 46, 49, MAT.dark, 0.011); P(0.45, -0.95, 46, 49, MAT.dark, 0.011);  // sill & header lines
    P(0.2, 0.1, 6, 40, MAT.dark, 0.013); P(-0.2, -0.3, -30, 0, hzD, 0.013);
    gF.add(cyl(0.12, 0.14, 0.28, MAT.dark, 3.45, 0.2, 0, 'y', 14)); gF.add(sph(0.27, M(0x2c3236, { m: 0.5, r: 0.35 }), 3.45, -0.07, 0)); gF.add(sph(0.12, MAT.glass, 3.66, -0.04, 0, 0.6, 1, 1));  // AAQ-30 sensor ball on its neck
  }
  // transmission / engine deck: sunk into the roof, so it reads as part of the airframe
  const deck = loft(attack ? [{ x: 1.9, w: 0.1, t: 0.1, b: 0.3, y: 1.55, n: 2.4 }, { x: 1.2, w: 0.5, t: 0.3, b: 0.5, y: 1.55, n: 3 }, { x: -1.4, w: 0.55, t: 0.3, b: 0.5, y: 1.52, n: 3 }, { x: -2.3, w: 0.35, t: 0.2, b: 0.4, y: 1.45, n: 2.6 }]
    : [{ x: 1.9, w: 0.1, t: 0.1, b: 0.3, y: 1.55, n: 2.4 }, { x: 1.2, w: 0.7, t: 0.38, b: 0.55, y: 1.52, n: 3.2 }, { x: -1.2, w: 0.8, t: 0.38, b: 0.55, y: 1.5, n: 3.2 }, { x: -2.65, w: 0.5, t: 0.28, b: 0.5, y: 1.35, n: 2.8 }], hz, { seg: 28, sub: 5 }); gF.add(deck);
  sign.forEach(s => { gF.add(cyl(0.12, 0.13, 0.7, MAT.burnt, -2.55, attack ? 1.42 : 1.4, s * (attack ? 0.3 : 0.38), 'x', 12)); });
  const gT = mb.part('Tail Boom & Rotor', attack ? 'Slim tail boom with 4-bladed tail rotor on a canted pylon.' : 'Tail boom with 4-bladed tail rotor, stabilizer.', [-4, 2, 0]);
  { const f = foil({ side: 1, x: 0, y: 0, z: 0, rc: 2.3, tc: 1.1, span: 2.2, sweep: 1.0, th: 0.09 }, hz), g = new THREE.Group(); f.rotation.x = -Math.PI / 2; g.add(f); g.position.set(-6.9, 0.95, 0); gT.add(g); }
  sign.forEach(s => gT.add(foil({ side: s, x: -6.9, y: 1.03, z: 0.05, rc: 1.2, tc: 0.8, span: 1.5, sweep: 0.2, th: 0.09 }, hz)));
  gT.add(sph(0.26, hzD, -8.65, 2.4, 0.04, 1.2, 1, 0.8)); gT.add(cyl(0.1, 0.12, 0.34, MAT.steel, -8.65, 2.4, 0.2, 'z', 10));   // tail-rotor gearbox on the fin
  const trp = rotorHub(4, 1.05, 0.2, { root: 0.16, hubR: 0.1, hubH: 0.16, pitch: 0.2 }); const tr = new THREE.Group(); tr.add(trp); tr.rotation.x = Math.PI / 2; tr.position.set(-8.65, 2.4, 0.4); gT.add(tr); mb.spin(tr, 'y', 38);
  const gR = mb.part('Main Rotor (4-blade)', 'Four-bladed composite main rotor — replaces the 2-blade rotor of earlier Hueys/Cobras.', [0, 5, 0]);
  const hubY = attack ? 2.15 : 2.35;
  const rt = rotorHub(4, attack ? 6.6 : 7.2, 0.45, { root: 0.7, hubR: 0.35, hubH: 0.4, pitch: 0.07, droop: 0.03, tipColor: 0x9aa0a4 }); const rtg = new THREE.Group(); rtg.add(rt); rtg.position.set(0.7, hubY, 0); gR.add(rtg); mb.spin(rtg, 'y', 16);
  gR.add(cyl(0.2, 0.3, hubY - 1.35, hzD, 0.7, (hubY + 1.35) / 2 - 0.05, 0, 'y', 14));   // mast fairing rooted in the deck
  const gE = mb.part('Twin Engines', 'Two GE T700 turboshaft engines (side-by-side cowlings).', [0, 2.5, 0]);
  sign.forEach(s => { gE.add(loft([{ x: 1.6, w: 0.08, t: 0.08, b: 0.08, y: attack ? 1.4 : 1.55, z: s * 0.4 }, { x: 0.9, w: 0.3, t: 0.32, b: 0.3, y: attack ? 1.4 : 1.55, z: s * 0.42 }, { x: -1.4, w: 0.3, t: 0.32, b: 0.3, y: attack ? 1.38 : 1.52, z: s * 0.42 }, { x: -2.3, w: 0.16, t: 0.16, b: 0.16, y: attack ? 1.38 : 1.5, z: s * 0.4 }], hz, { seg: 18, sub: 4 })); gE.add(sph(0.2, MAT.dark, 1.55, attack ? 1.4 : 1.55, s * 0.4, 0.6, 1, 1)); });
  const gW = mb.part(attack ? 'Stub Wings & Weapons' : 'Weapons & Sensors', attack ? 'Stub wings carry rockets, AGM-114 Hellfire / AIM-9 Sidewinder; 20 mm chin turret.' : 'Door guns, rockets, AGM-114 Hellfire; AAQ-30 target sight.', [0, -2, 2]);
  if (attack) sign.forEach(s => {
    gW.add(foil({ side: s, x: 1.6, y: 0.32, z: 0.4, rc: 1.3, tc: 1.0, span: 2.35, sweep: 0.1, th: 0.09 }, hz));
    gW.add(box(0.7, 0.14, 0.12, hzD, 1.15, 0.2, s * 1.9)); const rp = pod(2.0, 0.22, 0x4a5240); rp.position.set(1.1, -0.01, s * 1.9); gW.add(rp);
    gW.add(box(0.5, 0.12, 0.1, hzD, 1.15, 0.22, s * 2.5)); const hf = missile(1.8, 0.09, 0x4b5459); hf.position.set(1.1, 0.07, s * 2.5); gW.add(hf);
    const aim = missile(2.9, 0.063, 0xd0d3d5); aim.position.set(1.0, 0.32, s * 2.7); gW.add(aim);
  });
  else sign.forEach(s => {
    gW.add(foil({ side: s, x: 1.2, y: 0.42, z: 0.8, rc: 1.1, tc: 0.8, span: 1.1, sweep: 0.1, th: 0.1 }, hz));
    gW.add(box(0.6, 0.14, 0.1, hzD, 0.7, 0.3, s * 1.55)); const rp = pod(1.8, 0.2, 0x4a5240); rp.position.set(0.7, 0.08, s * 1.55); gW.add(rp);
  });
  if (!attack) { gW.add(cyl(0.035, 0.035, 0.7, MAT.steel, 0.6, 0.72, 1.0, 'y', 8)); gW.add(box(0.3, 0.14, 0.12, MAT.dark, 0.6, 1.06, 1.0)); gW.add(cyl(0.035, 0.035, 1.0, MAT.dark, 1.05, 1.06, 1.0, 'x', 8)); }   // M240 pintle gun, post anchored in the door sill
  const gG = mb.part('Skids', 'Fixed skid landing gear.', [0, -3, 0]); skidPair(gG, attack);
  if (attack) { mb.pin('Tandem cockpit', 'Pilot and gunner in line — narrow profile.', [3.8, 1.4, 0], gF); mb.pin('Stub wings', 'Weapons wings with rockets/missiles.', [1.3, 0.1, 2.2], gW); mb.pin('Chin turret', '20 mm gun under the nose.', [5.0, -0.2, 0], gF); }
  else { mb.pin('Wide cabin & sliding doors', 'Troop / utility configuration.', [0.2, 0.8, 1.15], gF); mb.pin('Twin engines', 'Twin turboshafts.', [-0.3, 1.9, 0], gE); mb.pin('Skids', 'Skid gear.', [0.9, -0.55, 1.05], gG); }
  mb.pin('4-blade main rotor', 'Four blades.', [0.7, hubY + 0.1, 0], gR);
  return mb.result();
}
// ===================== GROUND =====================
const tyre = (r = 0.6, w = 0.45) => wheel(r, w, { hubMat: M(0x4a4f52, { m: 0.7 }) });
export function buildACV(def) {
  const mb = new ModelBuilder(def), L = 9.3, olive = gp(0x4f5a40, { r: 0.7 }), oliveD = gp(0x3b4430, { r: 0.8 }), tan = gp(0x8f8362, { r: 0.8 });
  const gH = mb.part('Hull (V-shaped)', 'V-shaped hull for mine-blast protection; amphibious — waterjets let it swim from ship to shore.', [0, -1.5, 0]);
  gH.add(loft([{ x: 4.9, w: 0.9, t: 0.6, b: 0.1, y: 1.1, n: 4 }, { x: 4.2, w: 1.5, t: 1.1, b: 0.6, y: 1.35, n: 4 }, { x: 2.0, w: 1.65, t: 1.2, b: 0.75, y: 1.45, n: 4 }, { x: -3.5, w: 1.65, t: 1.2, b: 0.75, y: 1.45, n: 4 }, { x: -4.7, w: 1.55, t: 1.1, b: 0.5, y: 1.4, n: 4 }], olive, { seg: 16, sub: 3 }));
  gH.add(loft([{ x: 4.9, w: 0.2, t: 0.1, b: 0.0, y: 0.4, n: 3 }, { x: 3.0, w: 0.95, t: 0.2, b: 0.35, y: 0.55, n: 3 }, { x: -4.7, w: 1.2, t: 0.2, b: 0.4, y: 0.55, n: 3 }], oliveD, { seg: 6, sub: 2 })); // V belly
  gH.add(prism([[4.6, -1.2], [4.6, 1.2], [3.2, 1.4], [3.2, -1.4]], 2.6, 0.12, olive)); gH.add(box(0.1, 0.9, 1.7, MAT.glass, 4.1, 2.4, 0)); gH.add(box(5.5, 0.2, 2.6, oliveD, -0.5, 2.8, 0));
  sign.forEach(s => { gH.add(box(1.2, 0.8, 0.05, MAT.glass, 2.2, 2.2, s * 1.66)); gH.add(box(2.8, 0.25, 0.1, oliveD, -0.5, 0.95, s * 1.7)); }); gH.add(box(0.1, 1.6, 2.0, oliveD, -4.75, 1.5, 0)); gH.add(box(0.5, 0.8, 1.0, oliveD, 0.2, 3.0, 0));
  const gW = mb.part('Wheels', '8×8 wheeled drive (replacing tracked AAV-7).', [0, -3, 0]);
  [-3.6, -1.5, 1.6, 3.4].forEach((x, i) => sign.forEach(s => { const w = tyre(0.72, 0.52); w.position.set(x, 0.72, s * 1.85); gW.add(w); gW.add(at(box(0.3, 0.14, 0.6, MAT.dark), x, 1.0, s * 1.6)); }));
  [1, -1].forEach(s => { gW.add(at(box(0.04, 0.22, 3.4, oliveD), 0.2, 1.38, s * 1.7)); });
  const gR = mb.part('Remote Weapon Station', 'Roof-mounted RWS (.50 cal / Mk 19) operated from inside.', [0, 3, 0]);
  gR.add(box(1.1, 0.55, 1.0, M(0x2c3236, { r: 0.6, m: 0.4 }), 1.6, 3.2, 0)); gR.add(sph(0.2, MAT.glassTint, 2.2, 3.35, 0.2)); gR.add(cyl(0.05, 0.05, 1.2, MAT.black, 2.7, 3.2, 0, 'x', 8)); gR.add(box(0.5, 0.3, 0.4, MAT.dark, 1.5, 3.55, 0));
  mb.pin('V-hull', 'Mine-blast hull.', [0, 0.9, 1.7], gH); mb.pin('8 wheels', 'Wheeled, not tracked.', [-3.6, 0.7, 2.1], gW); mb.pin('RWS', 'Remote weapon station.', [1.8, 3.6, 0], gR);
  return mb.result();
}
export function buildHIMARS(def) {
  const mb = new ModelBuilder(def), gr = gp(0x5f6247, { r: 0.7 }), grD = gp(0x45472f, { r: 0.8 });
  const gC = mb.part('Cab & Chassis', 'FMTV 6×6 truck chassis (M1140); armored crew cab seats three Marines.', [4, 0, 0]);
  gC.add(loft([{ x: 5.4, w: 0.9, t: 0.8, b: 0.1, y: 1.0, n: 4 }, { x: 4.9, w: 1.2, t: 1.2, b: 0.2, y: 1.1, n: 4 }, { x: 3.5, w: 1.2, t: 1.6, b: 0.4, y: 1.45, n: 4 }, { x: 2.0, w: 1.2, t: 1.55, b: 0.4, y: 1.45, n: 4 }], gr, { seg: 14, sub: 2 })); gC.add(box(0.1, 0.85, 1.9, MAT.glass, 4.1, 2.45, 0)); sign.forEach(s => { gC.add(box(1.4, 0.85, 0.05, MAT.glass, 3.1, 2.4, s * 1.22)); gC.add(box(1.4, 0.2, 0.3, grD, 3.1, 1.2, s * 1.2)); gC.add(box(0.5, 0.5, 0.18, MAT.dark, 4.5, 1.35, s * 1.1)); gC.add(at(box(0.5, 0.35, 0.12, MAT.dark), 3.6, 2.4, s * 1.28)); });
  gC.add(box(1.0, 0.4, 2.3, grD, 5.7, 0.95, 0)); gC.add(box(7.6, 0.5, 2.3, grD, -0.8, 0.85, 0)); gC.add(box(2.4, 0.5, 0.9, grD, 2.8, 0.55, 0)); gC.add(box(0.8, 0.35, 0.08, MAT.black, 5.3, 1.3, 0)); gC.add(tube([[6.2, 1.3, -0.6], [6.4, 1.1, 0], [6.2, 1.3, 0.6]], 0.06, MAT.dark, 6));
  [3.6, -0.7, -2.4].forEach(x => sign.forEach(s => { const w = tyre(0.66, 0.5); w.position.set(x, 0.66, s * 1.25); gC.add(w); }));
  const gL = mb.part('Launcher Pod', 'Rear launcher holds ONE pod of six GMLRS rockets (or one ATACMS); can fire GMLRS to ~70 km, ATACMS to ~300 km.', [-4, 3, 0]);
  gL.add(box(4.4, 0.7, 2.2, grD, -1.6, 1.4, 0)); gL.add(box(3.6, 0.5, 1.8, gr, -1.6, 1.9, 0)); gL.add(cyl(0.35, 0.35, 0.3, MAT.dark, -0.2, 2.2, 0, 'y', 14)); sign.forEach(s => { gL.add(box(0.6, 0.1, 0.6, grD, -3.3, 1.0, s * 1.4)); gL.add(cyl(0.12, 0.12, 0.9, MAT.steel, -3.3, 0.55, s * 1.5, 'y', 8)); gL.add(box(0.5, 0.06, 0.5, MAT.dark, -3.3, 0.1, s * 1.5)); });
  const podG = new THREE.Group(); podG.add(box(4.6, 1.5, 2.3, gp(0x6d6f52), 0, 0, 0)); for (let i = 0; i < 6; i++) { const k = i % 3, r = Math.floor(i / 3); podG.add(cyl(0.2, 0.2, 0.08, MAT.black, 2.32, 0.35 - r * 0.7, -0.75 + k * 0.75, 'x', 12)); const m = missile(4.0, 0.115, 0xb6b9ba, { tip: 0x303437 }); m.position.set(0.1, 0.35 - r * 0.7, -0.75 + k * 0.75); podG.add(m); }
  podG.add(box(4.6, 0.04, 2.34, MAT.dark, 0, 0.78, 0)); podG.position.set(-1.0, 3.1, 0); podG.rotation.z = 0.45; gL.add(podG);
  mb.pin('Six-tube launcher pod', 'One pod of six rockets.', [-1.0, 3.5, 0], gL); mb.pin('6×6 truck', 'Wheeled, high mobility.', [0, 0.7, 1.5], gC); mb.pin('Armored cab', '3-Marine crew.', [3.4, 2.2, 0], gC);
  return mb.result();
}
export function buildLAV(def) {
  const mb = new ModelBuilder(def), ol = gp(0x4f5a3d, { r: 0.7 }), olD = gp(0x3a432c, { r: 0.8 });
  const gH = mb.part('Hull', 'Welded aluminum amphibious hull; two propellers at the rear for swimming.', [0, -1, 0]);
  gH.add(loft([{ x: 4.2, w: 0.5, t: 0.3, b: 0.2, y: 0.9, n: 4 }, { x: 3.6, w: 1.2, t: 0.5, b: 0.4, y: 1.05, n: 4 }, { x: 2.6, w: 1.3, t: 0.95, b: 0.5, y: 1.2, n: 4 }, { x: -1.0, w: 1.3, t: 0.95, b: 0.5, y: 1.2, n: 4 }, { x: -3.6, w: 1.25, t: 0.95, b: 0.5, y: 1.2, n: 4 }, { x: -3.9, w: 1.1, t: 0.7, b: 0.4, y: 1.1, n: 4 }], ol, { seg: 16, sub: 3 }));
  gH.add(prism([[3.8, -0.6], [3.8, 0.6], [2.5, 1.0], [2.5, -1.0]], 1.78, 0.06, olD)); gH.add(box(1.0, 0.04, 0.9, olD, -0.8, 2.15, 0.4)); gH.add(box(0.9, 0.5, 0.5, olD, 1.1, 2.1, -0.7)); gH.add(box(0.1, 0.3, 1.2, MAT.glass, 2.5, 1.7, 0));
  sign.forEach(s => { gH.add(box(0.6, 0.3, 0.05, MAT.glass, 1.6, 1.55, s * 1.3)); gH.add(box(1.2, 0.5, 0.04, olD, -1.8, 1.2, s * 1.31)); gH.add(box(0.5, 0.3, 0.3, olD, 3.0, 1.0, s * 1.0)); gH.add(box(0.7, 0.2, 0.3, MAT.dark, -3.6, 1.7, s * 1.1)); });
  [1, -1].forEach(s => { gH.add(cyl(0.34, 0.34, 0.6, M(0x23282c, { m: 0.6 }), -4.15, 0.65, s * 0.6, 'x', 14)); const pr = propeller(0.5, 3, { chord: 0.15, spinnerR: 0.12, scim: 0.02 }); pr.position.set(-4.55, 0.65, s * 0.6); pr.rotation.y = Math.PI; gH.add(pr); });
  gH.add(box(0.1, 0.8, 1.8, olD, -3.95, 1.1, 0)); gH.add(box(1.6, 0.04, 1.0, MAT.dark, 3.4, 1.62, 0));
  const gW = mb.part('8×8 Wheels', 'Eight road wheels, 2 propellers at rear for amphibious operation.', [0, -3, 0]);
  [2.7, 1.1, -1.3, -2.9].forEach(x => sign.forEach(s => { const w = tyre(0.55, 0.45); w.position.set(x, 0.55, s * 1.25); gW.add(w); gW.add(at(box(0.3, 0.1, 0.5, MAT.dark), x, 0.8, s * 1.0)); }));
  const gT = mb.part('Turret (25 mm Bushmaster)', 'M242 Bushmaster 25 mm chain gun + coaxial M240 7.62 mm; turret is set toward the front-center.', [0, 4, 0]);
  gT.add(loft([{ x: 1.8, w: 0.55, t: 0.3, b: 0.1, y: 2.0, n: 3.5 }, { x: 1.2, w: 0.95, t: 0.55, b: 0.2, y: 2.0, n: 3.5 }, { x: 0.0, w: 1.0, t: 0.62, b: 0.2, y: 2.0, n: 3.5 }, { x: -0.7, w: 0.8, t: 0.5, b: 0.2, y: 2.0, n: 3.5 }], gp(0x45502f, { r: 0.7 }), { seg: 16, sub: 3 }));
  gT.add(cyl(0.11, 0.11, 2.7, MAT.dark, 2.9, 2.2, 0, 'x', 12)); gT.add(cyl(0.16, 0.16, 0.8, MAT.steel, 1.9, 2.2, 0, 'x', 12)); gT.add(cyl(0.05, 0.05, 1.4, MAT.black, 2.2, 2.0, 0.4, 'x', 8)); gT.add(box(0.5, 0.5, 0.6, MAT.dark, 1.4, 2.85, -0.4)); sign.forEach(s => gT.add(cyl(0.12, 0.12, 0.35, MAT.dark, 0.9, 2.1, s * 1.05, 'z', 10)));
  mb.pin('25 mm Bushmaster', 'Main gun.', [2.9, 2.4, 0], gT); mb.pin('8 wheels', 'Eight-wheel drive.', [1.1, 0.6, 1.5], gW);
  return mb.result();
}
