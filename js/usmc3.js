// Detailed Marine ground vehicles: ACV, HIMARS, LAV-25.  +X forward, +Y up, +Z starboard, ground y=0.
import * as THREE from 'three';
import { M, SK, box, cyl, sph, prism, tube, at, ModelBuilder } from './geo.js';
import { MAT, missile, wheel, propeller } from './parts.js';

const sign = [1, -1];
const gp = (c, o = {}) => SK(c, { tex: 'panel', r: 0.7, m: 0.18, bump: 0.18, double: true, ...o });
const tyre = (r = 0.6, w = 0.45) => wheel(r, w, { hubMat: M(0x4a4f52, { m: 0.7 }) });
// extrude an XY side-profile polygon across Z (centred): angular armoured hulls
function profile(pts, w, mat, z = 0) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2 + z); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
// extrude a cross-section polygon [z,y] along X from x0 to x1
function strake(pts, x0, x1, mat) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), { depth: x1 - x0, bevelEnabled: false });
  g.rotateY(-Math.PI / 2); g.translate(x1, 0, 0); const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
}
const whip = (h, mat = MAT.steel) => cyl(0.018, 0.018, h, mat, 0, h / 2, 0, 'y', 4);
const tilt = (o, rx = 0, ry = 0, rz = 0) => { o.rotation.set(rx, ry, rz); return o; };
// armoured vision block / window with frame
function vision(w, h, x, y, z, ry = 0, mat = MAT.glass) { const g = new THREE.Group(); g.add(box(w + 0.1, h + 0.1, 0.04, MAT.dark)); g.add(box(w, h, 0.06, mat)); g.position.set(x, y, z); g.rotation.y = ry; return g; }
function lamp(x, y, z, r = 0.1, c = 0xffe9a0) { return sph(r, M(c, { r: 0.3 }), x, y, z); }
// wheel station: tyre + axle stub running into the hull + a fender arch shell that blends into the hull side (no floating slabs)
function station(g, xs, zc, r, w, arch) { xs.forEach(x => sign.forEach(s => { const t = tyre(r, w); t.position.set(x, r, s * zc); g.add(t);
  g.add(cyl(r * 0.2, r * 0.2, 0.9, MAT.steel, x, r, s * (zc - 0.5), 'z', 10));
  const a = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.13, r * 1.13, w + 0.14, 28, 1, true, Math.PI / 2, Math.PI), arch); a.geometry.rotateX(Math.PI / 2); a.position.set(x, r, s * zc); a.castShadow = true; g.add(a); })); }
// flat plate laid exactly on one edge (p0->p1, counter-clockwise polygon) of a side-profile hull: windscreens / vane on sloped armour
function plate(g, p0, p1, f0, f1, z, wid, mat, th = 0.05, lift = 0) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), f = (f0 + f1) / 2, off = th / 2 - 0.012 + lift;
  const m = box(L * (f1 - f0), th, wid, mat); m.position.set(p0[0] + dx * f + dy / L * off, p0[1] + dy * f - dx / L * off, z); m.rotation.z = Math.atan2(dy, dx); g.add(m); return m;
}
const glazed = (g, p0, p1, f0, f1, z, wid) => { plate(g, p0, p1, f0 - 0.04, f1 + 0.04, z, wid + 0.1, MAT.dark, 0.05, 0); plate(g, p0, p1, f0, f1, z, wid, MAT.glass, 0.05, 0.012); };

// =============================== ACV ===============================
export function buildACV(def) {
  const mb = new ModelBuilder(def), ol = gp(0x55603f), olD = gp(0x3b4430, { r: 0.8 }), tan = gp(0x8f8362, { r: 0.85 });
  const gH = mb.part('Hull (V-shaped)', 'V-shaped, armored hull deflects mine blasts; sealed and buoyant, so it swims from ship to shore on twin waterjets, steering with a bow trim vane.', [0, -0.4, 0]);
  gH.add(profile([[-4.75, 0.62], [4.45, 0.62], [5.05, 1.1], [5.05, 1.55], [4.3, 2.1], [-4.75, 2.1]], 2.5, ol));                       // lower hull
  gH.add(profile([[-4.7, 2.1], [4.3, 2.1], [3.45, 2.64], [-4.45, 2.64], [-4.7, 2.4]], 2.5, ol));                                          // upper hull / roof
  gH.add(profile([[-4.6, 0.55], [4.4, 0.55], [4.4, 0.7], [-4.6, 0.7]], 1.2, olD));                                                         // V keel
  plate(gH, [5.05, 1.55], [4.3, 2.1], 0.08, 0.5, 0, 2.0, olD, 0.04);   // trim vane folded flat on the glacis
  sign.forEach(s => { gH.add(lamp(5.03, 1.4, s * 1.0, 0.1));
    gH.add(box(2.4, 1.1, 0.05, olD, 0.6, 1.4, s * 1.25)); gH.add(box(0.05, 1.0, 0.04, MAT.dark, -0.55, 1.4, s * 1.3)); gH.add(box(0.05, 1.0, 0.04, MAT.dark, 1.75, 1.4, s * 1.3));  // side crew door w/ seams
    gH.add(vision(0.7, 0.35, 0.6, 1.8, s * 1.26)); gH.add(vision(0.7, 0.35, -2.3, 1.8, s * 1.26)); gH.add(box(0.4, 0.12, 0.1, MAT.dark, 1.9, 1.05, s * 1.27)); });
  [0.55, -0.55].forEach(z => glazed(gH, [5.05, 1.55], [4.3, 2.1], 0.5, 0.85, z, 0.8));   // driver / commander vision blocks sit ON the sloped glacis
  gH.add(box(0.1, 1.5, 2.0, olD, -4.78, 1.35, 0)); gH.add(box(0.06, 1.1, 1.6, ol, -4.83, 1.35, 0));                                          // rear ramp door
  gH.add(box(0.5, 0.3, 0.9, MAT.black, -4.85, 0.85, 0.7)); gH.add(box(0.5, 0.3, 0.9, MAT.black, -4.85, 0.85, -0.7));                       // waterjet outlets
  [0.8, -0.8].forEach(z => gH.add(cyl(0.22, 0.22, 0.2, MAT.dark, -4.86, 0.85, z, 'x', 14)));
  [-3.6, -1.9, 1.4, 3.0].forEach(x => gH.add(box(0.9, 0.18, 0.5, tan, x, 2.72, 0.7)));                                                       // roof stowage / hatches
  gH.add(cyl(0.34, 0.34, 0.14, olD, -1.0, 2.7, -0.55, 'y', 14)); gH.add(cyl(0.3, 0.3, 0.14, olD, 2.0, 2.7, -0.5, 'y', 14)); gH.add(cyl(0.3, 0.3, 0.14, olD, -2.8, 2.7, 0.55, 'y', 14));
  sign.forEach(s => {  gH.add(box(0.2, 0.15, 0.05, M(0xc02b20, { r: 0.4 }), -4.84, 1.9, s * 0.85)); });
  const gW = mb.part('Wheels', '8×8 wheeled drive replaces the tracked AAV-7; tall run-flat tires with central tire inflation.', [0, -1.6, 0]);
  station(gW, [3.1, 1.45, -1.6, -3.3], 1.32, 0.68, 0.5, olD);
  
  const gR = mb.part('Remote Weapon Station', 'Roof-mounted Kongsberg RWS (.50 cal M2 / 40 mm Mk 19), fired from inside the hull.', [0, 2.4, 0]);
  gR.add(cyl(0.62, 0.66, 0.14, olD, 1.6, 2.7, 0, 'y', 24)); gR.add(box(1.2, 0.5, 1.0, M(0x2c3236, { r: 0.6, m: 0.4 }), 1.6, 3.0, 0)); gR.add(box(0.9, 0.35, 0.8, ol, 1.55, 3.3, 0)); gR.add(sph(0.2, M(0x20282c, { m: 0.5, r: 0.3 }), 2.0, 3.3, 0.25)); gR.add(cyl(0.05, 0.05, 1.4, MAT.black, 2.5, 3.05, -0.15, 'x', 8)); gR.add(box(0.4, 0.25, 0.3, MAT.dark, 1.4, 3.55, 0));
  gR.add(whip(2.4)); gR.children[gR.children.length - 1].position.set(-3.8, 2.64, -0.7); gR.add(whip(1.6)); gR.children[gR.children.length - 1].position.set(-3.3, 2.64, 0.7);
  
  mb.pin('V-hull', 'Mine-blast hull.', [0, 0.9, 1.3], gH); mb.pin('8 wheels', 'Wheeled, not tracked.', [-3.3, 0.7, 1.7], gW); mb.pin('RWS', 'Remote weapon station.', [1.8, 3.7, 0], gR); mb.pin('Trim vane', 'Folds up on the bow; deployed to keep the bow up when swimming.', [5.5, 2.0, 0], gH);
  return mb.result();
}

// =============================== HIMARS ===============================
export function buildHIMARS(def) {
  const mb = new ModelBuilder(def), gr = gp(0x5f6247), grD = gp(0x45472f, { r: 0.85 }), frame = M(0x2a2d2e, { r: 0.8, m: 0.3 });
  const gC = mb.part('Cab & Chassis', 'FMTV 6×6 truck chassis (M1140); an armored cab-over crew cab seats three Marines.', [4, 0, 0]);
  gC.add(profile([[5.55, 0.95], [5.55, 2.35], [5.0, 3.15], [2.6, 3.15], [2.6, 0.95]], 2.4, gr));                                           // cab
  gC.add(box(7.4, 0.22, 0.2, frame, 1.2, 0.85, 0.7)); gC.add(box(7.4, 0.22, 0.2, frame, 1.2, 0.85, -0.7)); gC.add(box(7.4, 0.2, 1.6, frame, -0.9, 0.7, 0));  // frame rails & crossmember
  gC.add(box(0.2, 0.5, 2.5, grD, 5.7, 0.9, 0)); gC.add(box(0.08, 0.8, 1.7, frame, 5.58, 1.55, 0));                                          // bumper, grille
  for (let i = 0; i < 5; i++) gC.add(box(0.05, 0.05, 1.6, MAT.steel, 5.63, 1.25 + i * 0.14, 0)); sign.forEach(s => gC.add(lamp(5.58, 2.15, s * 0.95, 0.12)));
  glazed(gC, [5.55, 2.35], [5.0, 3.15], 0.12, 0.88, 0, 2.0);                                                                                 // windshield laid on the sloped cab front
  sign.forEach(s => { gC.add(vision(1.3, 0.75, 4.2, 2.45, s * 1.2)); gC.add(vision(0.7, 0.75, 3.2, 2.45, s * 1.2)); gC.add(box(0.5, 0.16, 0.3, MAT.dark, 2.9, 0.9, s * 1.25)); gC.add(box(0.5, 0.16, 0.3, MAT.dark, 2.9, 1.25, s * 1.25)); });   // steps
  sign.forEach(s => { gC.add(tube([[5.2, 2.9, s * 1.15], [5.4, 2.9, s * 1.5], [5.25, 2.2, s * 1.5]], 0.04, MAT.steel, 6)); gC.add(box(0.1, 0.5, 0.3, MAT.dark, 5.3, 2.55, s * 1.55)); });   // mirrors
  gC.add(box(1.2, 0.3, 1.2, gr, 3.9, 3.3, 0)); gC.add(cyl(0.38, 0.38, 0.14, grD, 3.4, 3.2, 0.4, 'y', 14)); gC.add(box(0.4, 1.4, 0.5, grD, 2.4, 2.0, 0.85)); gC.add(cyl(0.12, 0.12, 2.9, MAT.dark, 2.5, 2.45, -1.0, 'y', 10)); // roof gear, exhaust stack
  [3.7, -0.8, -2.5].forEach(x => sign.forEach(s => { const w = tyre(0.68, 0.5); w.position.set(x, 0.68, s * 1.2); gC.add(w); gC.add(cyl(0.13, 0.13, 0.8, MAT.steel, x, 0.68, s * 0.8, 'z', 10)); gC.add(box(0.5, 0.1, 1.0, MAT.dark, x, 0.52, s * 0.85));   // axle + leaf spring to the frame rail
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 0.64, 28, 1, true, Math.PI / 2, Math.PI), grD); a.geometry.rotateX(Math.PI / 2); a.position.set(x, 0.68, s * 1.2); gC.add(a); }));
  gC.add(cyl(0.3, 0.3, 0.9, M(0x3a3f42, { r: 0.6 }), 1.0, 0.7, 1.0, 'z', 14)); gC.add(cyl(0.3, 0.3, 0.9, M(0x3a3f42, { r: 0.6 }), 1.0, 0.7, -1.0, 'z', 14));  // fuel / air tanks
  const gL = mb.part('Launcher Pod', 'The rear launcher holds ONE pod of six GMLRS rockets (or one ATACMS missile); GMLRS reaches ~70 km, ATACMS ~300 km. Shown stowed (travel) on its turntable cradle.', [-4, 3, 0]);
  gL.add(box(5.0, 0.4, 2.3, grD, -1.9, 1.15, 0)); gL.add(box(4.4, 0.4, 2.0, gr, -1.9, 1.55, 0)); gL.add(cyl(0.7, 0.7, 0.3, MAT.dark, -1.9, 1.85, 0, 'y', 24));      // flatbed, sub-frame, turntable
  sign.forEach(s => { gL.add(box(0.6, 0.1, 0.6, grD, -4.2, 1.0, s * 1.4)); gL.add(cyl(0.12, 0.12, 0.94, MAT.steel, -4.2, 0.5, s * 1.5, 'y', 8)); gL.add(box(0.5, 0.06, 0.5, MAT.dark, -4.2, 0.03, s * 1.5)); gL.add(box(0.7, 0.55, 0.18, frame, -1.2, 1.62, s * 1.08)); gL.add(box(0.5, 0.12, 0.2, frame, -3.4, 1.4, s * 1.2)); });   // stabilisers to the ground, cradle brackets
  const pod = new THREE.Group(); pod.add(box(4.4, 1.5, 2.2, gp(0x6d6f52), 0, 0, 0)); pod.add(box(4.46, 0.06, 2.26, grD, 0, 0.75, 0)); pod.add(box(4.46, 0.06, 2.26, grD, 0, -0.75, 0)); sign.forEach(s => pod.add(box(4.46, 1.56, 0.06, grD, 0, 0, s * 1.1)));
  for (let i = 0; i < 6; i++) { const k = i % 3, r = Math.floor(i / 3), y = 0.38 - r * 0.76, z = -0.78 + k * 0.78; pod.add(cyl(0.36, 0.36, 0.05, MAT.steel, -2.2, y, z, 'x', 20)); pod.add(cyl(0.3, 0.3, 0.07, MAT.black, -2.2, y, z, 'x', 20)); }
  // pod hangs on a hinge at its forward-bottom edge so it can elevate into the firing position (tube mouths rise, facing aft/up)
  const hinge = new THREE.Group(); hinge.position.set(0.3, 1.85, 0); pod.position.set(-2.2, 0.75, 0); hinge.add(pod); gL.add(hinge);
  sign.forEach(s => gL.add(box(0.5, 0.5, 0.14, frame, 0.3, 2.05, s * 1.2)));   // hinge brackets on the cradle
  const rams = [-1, 1].map(sd => { const r = new THREE.Group(); r.add(cyl(0.08, 0.08, 1, MAT.steel, 0, 0, 0, 'x', 10)); r.add(cyl(0.12, 0.12, 0.5, M(0x2a2d2e, { r: 0.5, m: 0.6 }), -0.25, 0, 0, 'x', 10)); r.position.z = sd * 0.75; gL.add(r); return r; });
  const A = [-0.9, 2.0], Bl = [-1.8, 0.12], place = th => { hinge.rotation.z = -th; const c = Math.cos(-th), sn = Math.sin(-th), bx = 0.3 + Bl[0] * c - Bl[1] * sn, by = 1.85 + Bl[0] * sn + Bl[1] * c, dx = bx - A[0], dy = by - A[1], len = Math.hypot(dx, dy);   // hydraulic rams track the pod
    rams.forEach(r => { r.position.x = (A[0] + bx) / 2; r.position.y = (A[1] + by) / 2; r.rotation.z = Math.atan2(dy, dx); r.scale.x = Math.max(0.2, len); }); };
  place(0); let th = 0, raf = 0;
  const tween = to => { cancelAnimationFrame(raf); const from = th, t0 = performance.now(), dur = 2600 * Math.max(0.15, Math.abs(to - from) / 0.96);   // smooth eased raise / stow
    const tick = now => { const u = Math.min(1, (now - t0) / dur), e = u * u * (3 - 2 * u); th = from + (to - from) * e; place(th); if (u < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); };
  mb.toggle('Firing position', on => tween(on ? 0.96 : 0), false);
  mb.pin('Six-tube launcher pod', 'One pod of six rockets.', [-2.5, 3.5, 0], gL); mb.pin('6×6 truck', 'Wheeled, high mobility.', [0, 0.7, 1.5], gC); mb.pin('Armored cab', '3-Marine crew.', [3.4, 2.6, 0], gC); mb.pin('Stabilizer legs', 'Lowered to the ground while firing.', [-4.2, 0.4, 1.5], gL);
  return mb.result();
}

// =============================== LAV-25 ===============================
export function buildLAV(def) {
  const mb = new ModelBuilder(def), ol = gp(0x4f5a3d), olD = gp(0x3a432c, { r: 0.85 });
  const gH = mb.part('Hull', 'Welded aluminum amphibious hull with a sloped glacis; two propellers at the rear drive it through the water (the front trim vane folds on the glacis).', [0, -0.4, 0]);
  gH.add(profile([[-3.9, 0.6], [3.2, 0.6], [4.15, 1.2], [3.7, 1.75], [3.0, 2.05], [-3.9, 2.05]], 2.2, ol));                                  // lower hull (sloped nose)
  gH.add(profile([[-3.85, 2.05], [2.7, 2.05], [1.9, 2.4], [-3.6, 2.4], [-3.85, 2.3]], 1.9, ol));                                           // upper deck / troop compartment
  plate(gH, [4.15, 1.2], [3.7, 1.75], 0.1, 0.9, 0, 1.9, olD, 0.04); [0.7, -0.7].forEach(z => glazed(gH, [3.7, 1.75], [3.0, 2.05], 0.3, 0.8, z, 0.55));   // trim vane, driver vision blocks laid on the sloped nose
  sign.forEach(s => gH.add(strake([[s * 1.1, 2.05], [s * 0.95, 2.05], [s * 0.95, 2.32]], -3.85, 2.0, ol)));   // sloped strake closing the ledge between lower hull and narrower upper deck
  sign.forEach(s => { gH.add(lamp(4.0, 1.35, s * 0.8, 0.09)); gH.add(box(1.5, 0.9, 0.05, olD, -0.7, 1.35, s * 1.11)); gH.add(vision(0.4, 0.3, -2.1, 1.75, s * 1.1)); });   // crew side hatches
  gH.add(box(0.1, 1.3, 1.9, olD, -3.95, 1.25, 0)); gH.add(box(0.06, 1.0, 1.3, ol, -3.98, 1.3, 0));                                            // rear ramp
  [1, -1].forEach(s => { gH.add(cyl(0.3, 0.3, 0.7, M(0x23282c, { m: 0.6 }), -4.1, 0.75, s * 0.6, 'x', 14)); const pr = propeller(0.46, 3, { chord: 0.14, spinnerR: 0.1, scim: 0.02 }); pr.position.set(-4.5, 0.75, s * 0.6); pr.rotation.y = Math.PI; gH.add(pr); gH.add(box(0.2, 0.15, 0.25, M(0xc02b20, { r: 0.4 }), -3.97, 1.95, s * 0.8)); });
  [-3.4, -2.0, -0.6].forEach(x => gH.add(cyl(0.3, 0.3, 0.14, olD, x, 2.43, -0.45, 'y', 12))); gH.add(box(1.0, 0.08, 0.7, olD, -2.7, 2.44, 0.45));
  gH.add(whip(2.2)); gH.children[gH.children.length - 1].position.set(-3.5, 2.4, 0.8);
  const gW = mb.part('8×8 Wheels', 'Eight road wheels (four per side, front two pairs steer).', [0, -1.6, 0]);
  station(gW, [2.6, 1.1, -1.3, -2.9], 1.2, 0.56, 0.45, olD);
  const gT = mb.part('Turret (25 mm Bushmaster)', 'M242 Bushmaster 25 mm chain gun + coaxial M240 7.62 mm; two-man turret sits right of center with smoke-grenade launchers on both cheeks.', [0, 2.6, 0]);
  gT.add(cyl(0.9, 0.95, 0.14, olD, 0.2, 2.45, 0, 'y', 28)); gT.add(profile([[-1.0, 2.4], [1.4, 2.4], [1.1, 3.0], [-0.5, 3.0], [-1.0, 2.8]], 1.5, gp(0x45502f)));
  gT.add(profile([[-0.2, 3.0], [0.8, 3.0], [0.6, 3.25], [-0.1, 3.25]], 0.9, gp(0x4f5a3d)));
  gT.add(cyl(0.1, 0.1, 2.6, MAT.dark, 2.8, 2.72, 0, 'x', 12)); gT.add(cyl(0.16, 0.16, 0.7, MAT.steel, 1.5, 2.72, 0, 'x', 12)); gT.add(cyl(0.05, 0.05, 1.4, MAT.black, 2.0, 2.55, 0.4, 'x', 8)); gT.add(box(0.45, 0.3, 0.4, olD, 0.5, 3.4, -0.2));
  sign.forEach(s => { for (let i = 0; i < 4; i++) gT.add(cyl(0.07, 0.07, 0.4, MAT.dark, 1.1, 2.55 + i * 0.12, s * 0.78, 'x', 8)); gT.add(vision(0.4, 0.22, 0.2, 2.95, s * 0.76, 0)); });
  gT.add(box(0.6, 0.06, 0.6, olD, 0.3, 3.3, 0.2)); gT.add(whip(1.8)); gT.children[gT.children.length - 1].position.set(-0.7, 2.9, -0.6);
  mb.pin('25 mm Bushmaster', 'Main gun.', [2.8, 2.9, 0], gT); mb.pin('8 wheels', 'Eight-wheel drive.', [1.1, 0.6, 1.5], gW); mb.pin('Rear propellers', 'Twin props for swimming.', [-4.5, 0.8, 0.6], gH);
  return mb.result();
}
