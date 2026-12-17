import * as THREE from 'three';
import { M, C, box, cyl, sph, cone, frustum, fin, lathe, loft, foil, tube, at, grp, ModelBuilder, panelMap } from './geo.js';
import { MAT, propeller } from './parts.js';

// ---- anechoic tile hull texture (dark rubber tiles) ----
let _tile;
function tileTex() {
  if (_tile) return _tile;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#2f3840'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32 % 2) * 32; x < 256 + 64; x += 64) { const v = 38 + Math.random() * 14; g.fillStyle = `rgb(${v},${v + 8},${v + 14})`; g.fillRect(x + 1.5, y + 1.5, 61, 29); }
  g.strokeStyle = 'rgba(10,14,18,0.8)'; g.lineWidth = 2; for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (_tile = t);
}
function hullMat(len, R, color = 0xffffff, op = true) {
  const t = tileTex().clone(); t.needsUpdate = true; t.repeat.set(Math.max(Math.round(2 * Math.PI * R / 4), 4), Math.max(Math.round(len / 4), 1));
  return new THREE.MeshStandardMaterial({ color, map: t, bumpMap: t, bumpScale: 0.35, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide, transparent: false, opacity: 1 });
}
// lathe with cosine-clustered stations so the rounded bow / tapered stern stay smooth
function hullLathe(x0, x1, fn, mat, seg, n) {
  const pts = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos(Math.PI * i / n)); pts.push(new THREE.Vector2(Math.max(fn(x), 0.001), x)); }
  const g = new THREE.LatheGeometry(pts, seg); g.rotateZ(-Math.PI / 2); return new THREE.Mesh(g, mat);
}
const skin = m => { m.userData.skin = true; return m; };
const steel = M(0x9ea6ac, { m: 0.7, r: 0.35 }), dkst = M(0x4d555b, { m: 0.5, r: 0.5 }), gold = M(C.gold, { m: 0.6, r: 0.3 }), dark = M(0x1d2328, { r: 0.7 });
const reactorM = M(0xd9772b, { emissive: 0x4a2208, r: 0.4 }), tubeM = M(0x2f3a42, { m: 0.5, r: 0.4 }), greenM = M(0x4b8a5a, { r: 0.6 }), blueM = M(0x3f78a8, { r: 0.6 }), redM = M(0xa9433a, { r: 0.6 }), pipeM = M(0xb9bfc4, { m: 0.8, r: 0.3 }), copperM = M(C.copper, { m: 0.85, r: 0.3 });

function profile(L, R, rnd, tf = 0.1) {
  return x => { const t = (x + L / 2) / L; // 0 stern .. 1 bow
    if (t > 1 - rnd) { const u = (t - (1 - rnd)) / rnd; return R * Math.pow(Math.max(1 - Math.pow(u, 2.2), 0), 0.5); }
    if (t < 0.2) return R * (tf + (1 - tf) * Math.pow(Math.sin(t / 0.2 * Math.PI / 2), 0.8));
    return R; };
}
const torpedo = (len = 6, r = 0.27) => { const g = new THREE.Group(); g.add(loft([{ x: len / 2, w: 0.03, t: 0.03, b: 0.03 }, { x: len / 2 - 0.5, w: r * 0.85, t: r * 0.85, b: r * 0.85 }, { x: len / 2 - 1.2, w: r, t: r, b: r }, { x: -len / 2 + 0.3, w: r, t: r, b: r }, { x: -len / 2, w: r * 0.7, t: r * 0.7, b: r * 0.7 }], M(0xb7bdc1, { m: 0.5, r: 0.35 }), { seg: 16, sub: 2 })); g.add(cyl(r * 1.02, r * 1.02, 0.12, M(0xd8b436), len / 2 - 1.5, 0, 0, 'x', 16)); g.add(cyl(r * 1.02, r * 1.02, 0.5, MAT.dark, -len / 2 + 0.3, 0, 0, 'x', 16)); return g; };
function ctrlSurfaces(g, x, R, span, mat) { // x = leading-edge x at the root; roots are buried in the tapered tail
  const k = R / 5, o = { x, y: 0, z: R * 0.1, rc: 4.2 * k, tc: 2.0 * k, span, sweep: 1.2 * k, th: 0.1 };
  [1, -1].forEach(sd => g.add(foil({ ...o, side: sd }, mat)));
  [1, -1].forEach(sd => { const f = foil({ ...o, side: 1 }, mat), h = new THREE.Group(); f.rotation.x = sd * -Math.PI / 2; h.add(f); g.add(h); });
}

function buildSub(def, v) {
  const mb = new ModelBuilder(def), L = v.L, R = v.R;
  const tf = v.prop.pumpjet ? 0.3 : 0.1, prof = profile(L, R, v.nose, tf), xa = f => -L / 2 + L * f, secs = v.sections, gs = {}, hullM = fl => hullMat(fl, R);
  secs.forEach((s, i) => {
    const g = mb.part(s.name, s.desc, [s.ex, 0, 0]); gs[s.key] = g;
    const sk = skin(hullLathe(xa(s.f0), xa(s.f1), prof, hullM((s.f1 - s.f0) * L), 48, Math.max(28, Math.round((s.f1 - s.f0) * L * 0.9))));  g.add(sk);
    s.fill && s.fill(g, xa(s.f0), xa(s.f1), R, mb);
  });
  // ---------- sail ----------
  const sx = xa(v.sail.f), sailH = v.sail.h, sy = R * 0.95, gS = mb.part('Sail (Fairwater)', v.sail.desc, [0, v.sail.ex, 0]);
  const sailMat = hullMat(v.sail.len, R * 0.6, 0xb8c0c6);
  const sl = v.sail.len, sth = v.sail.th, y0 = sy - 0.9;
  let sail;
  if (v.sail.round) { sail = loft([{ x: sx + sl / 2, w: sth * 0.38, t: 0.9, b: 0.9, y: y0, n: 3 }, { x: sx + sl * 0.42, w: sth * 0.5, t: sailH * 0.86 + 0.6, b: 0.9, y: y0, n: 3.4 }, { x: sx + sl * 0.2, w: sth * 0.5, t: sailH + 0.6, b: 0.9, y: y0, n: 4 }, { x: sx - sl * 0.4, w: sth * 0.5, t: sailH + 0.6, b: 0.9, y: y0, n: 4 }, { x: sx - sl / 2, w: sth * 0.36, t: sailH * 0.9 + 0.6, b: 0.9, y: y0, n: 3 }], sailMat, { seg: 40, sub: 5 }); }
  else sail = loft([{ x: sx + sl / 2, w: sth * 0.4, t: sailH + 0.6, b: 0.9, y: y0, n: 4.5 }, { x: sx + sl / 2 - 0.5, w: sth * 0.5, t: sailH + 0.6, b: 0.9, y: y0, n: 5 }, { x: sx - sl / 2 + 1.6, w: sth * 0.5, t: sailH + 0.55, b: 0.9, y: y0, n: 5 }, { x: sx - sl / 2, w: sth * 0.3, t: sailH * 0.9 + 0.5, b: 0.9, y: y0, n: 3.5 }], sailMat, { seg: 40, sub: 5 });
  skin(sail); gS.add(sail);
  const top = sy + sailH - 0.3;
  // masts: attack periscope, search periscope/photonics, snorkel, radar, comms (bases sunk into the sail top so none float)
  const sink = 0.9, mast = (dx, dz, h, r, head) => { gS.add(cyl(r, r * 1.2, h + sink, M(0x3a434a, { m: 0.6, r: 0.4 }), sx + dx, top - sink + (h + sink) / 2, dz, 'y', 12)); if (head) gS.add(head(sx + dx, top + h, dz)); };
  mast(-sl * 0.18, 0.55, 2.2, 0.16, (x, y, z) => cone(0.16, 0.5, steel, x, y + 0.25, z)); mast(0.0, -0.55, 2.7, 0.18, (x, y, z) => sph(0.24, dkst, x, y + 0.1, z));
  mast(sl * 0.2, 0.4, 1.7, 0.13, (x, y, z) => box(0.55, 0.3, 0.3, dkst, x, y + 0.1, z)); mast(-sl * 0.34, -0.4, 1.4, 0.11, (x, y, z) => box(0.6, 0.05, 0.06, steel, x, y, z));
  if (v.sail.photonic) gS.add(cyl(0.42, 0.42, 1.1 + sink, dkst, sx + 1, top - sink + (1.1 + sink) / 2, 0, 'y', 14));
  [1, -1].forEach(s => { gS.add(box(1.2, 0.9, 0.05, dark, sx + sl * 0.1, sy + sailH * 0.45, s * (sth * 0.5))); }); // access hatches (skin-flush plates)
  if (v.sail.planes) [1, -1].forEach(s => { gS.add(foil({ side: s, x: sx + sl * 0.25, y: sy + sailH * 0.6, z: sth * 0.2, rc: 3.4, tc: 2.4, span: 4.4 + sth * 0.3, sweep: 0.5, th: 0.09 }, M(0x3b454c, { m: 0.3, r: 0.5 }))); });
  gS.add(box(sl * 0.5, sailH * 0.5, sth * 0.6, M(0x5a6a76), sx, sy + sailH * 0.4, 0)); // control room blob inside the sail (visible in X-ray)
  // ---------- stern / propulsor ----------
  const gP = mb.part('Propulsor & Control Surfaces', v.prop.desc, [-v.prop.ex, 0, 0]); const stm = M(0x3b454c, { m: 0.3, r: 0.5 });
  const xs = xa(0);
  ctrlSurfaces(gP, xa(v.prop.pumpjet ? 0.08 : 0.065), R, R * 1.25, stm);
  const hubM = M(0x20262a, { m: 0.4 });
  if (v.prop.pumpjet) {
    // tail hub continues the hull; stators run from the hub to the shroud ring; rotor spins inside the shroud
    const hr = tf * R, hubL = 2.4;
    gP.add(lathe(xs - hubL, xs + 0.05, x => { const d = Math.max((xs - x) / hubL, 0); return hr * Math.sqrt(Math.max(1 - d * d, 0.0001)); }, hubM, 32, 24));
    const sx0 = xs - 1.9, sx1 = xs + 2.5, ro = x => R * (0.66 + 0.025 * Math.sin((x - sx0) / (sx1 - sx0) * Math.PI)), th = R * 0.05;
    gP.add(shroud(lathe(sx0, sx1, ro, M(0x1f252a, { m: 0.5, r: 0.45, double: true }), 48, 12)));
    gP.add(shroud(lathe(sx0, sx1, x => ro(x) - th, M(0x15191c, { m: 0.5, r: 0.6, double: true }), 48, 12)));
    [sx0, sx1].forEach(x => { const t = new THREE.Mesh(new THREE.TorusGeometry(ro(x) - th / 2, th / 2, 8, 48), M(0x1f252a, { m: 0.5, r: 0.45 })); t.rotation.y = Math.PI / 2; t.position.x = x; gP.add(t); });
    const blade = (len, rIn, rOut, pitch, mat) => { const b = box(len, rOut - rIn, 0.08, mat); b.geometry.rotateY(pitch); b.geometry.translate(0, (rIn + rOut) / 2, 0); return b; };
    for (let i = 0; i < 9; i++) { const b = blade(1.0, R * 0.2, ro(xs + 1.2) - th * 0.5, 0.25, MAT.dark); b.position.set(xs + 1.2, 0, 0); b.rotation.x = i / 9 * Math.PI * 2; gP.add(b); }
    const rot = new THREE.Group(); for (let i = 0; i < 9; i++) { const b = blade(0.9, R * 0.17, R * 0.64, 0.5, M(C.copper, { m: 0.85, r: 0.35 })); b.rotation.x = i / 9 * Math.PI * 2; rot.add(b); } rot.position.x = xs - 0.7; gP.add(rot); mb.spin(rot, 'x', 14);
  } else {
    // conical tail hub flows out of the hull into the shaft and propeller spinner
    gP.add(lathe(xs - 2.2, xs + 0.05, x => { const d = (xs - x) / 2.2; return Math.max(R * 0.1 * (1 - 0.55 * Math.max(d, 0) ** 1.5), 0.2); }, hubM, 24, 12));
    gP.add(cyl(0.2, 0.2, 2.0, steel, xs - 2.3, 0, 0, 'x', 12));
    const pr = propeller(R * 1.0, 7, { mat: M(C.copper, { m: 0.9, r: 0.3 }), chord: R * 0.34, spinnerR: 0.55, scim: R * 0.18 }); pr.position.x = xs - 2.9; pr.rotation.y = Math.PI; gP.add(pr); mb.spin(pr, 'x', 8);
  }
  if (v.bowPlanes) { const gB = mb.part('Bow Planes', v.bowPlanes.desc, [v.bowPlanes.ex, 0, 0]); [1, -1].forEach(s => gB.add(foil({ side: s, x: xa(0.855) + 1.5, y: R * 0.12, z: R * 0.86, rc: 3.0, tc: 1.6, span: 4.0, sweep: 0.5, th: 0.1 }, stm))); }
  v.pins.forEach(([label, desc, f, y, z, key]) => mb.pin(label, desc, [xa(f), y * R, z * R], key === 'sail' ? gS : key === 'prop' ? gP : gs[key] || null));
  mb.root.userData.waterY = R * 0.5; mb.root.userData.sailTop = sy + sailH;
  mb.hullDecal(xa(0.82), 0.1, R * 0.98, 2.6, 1.3, { color: '#c9ced1' });
  return mb.result();
}
function shroud(m) { m.userData.skin = false; return m; }

// ---------- compartment interiors ----------
const sonarFill = (nTubes, big = 8) => (g, x0, x1, R) => {
  g.add(sph(R * 0.64, gold, x1 - R * 0.9, 0, 0));
  g.add(cyl(R * 0.5, R * 0.5, 3, dkst, x1 - R * 1.9, 0, 0, 'x', 24));
  g.add(box(R * 0.6, 0.15, R * 1.6, dkst, x1 - R * 3.2, -R * 0.1, 0));
  for (let i = 0; i < nTubes; i++) { const a = (i + 0.5) / nTubes * Math.PI * 2; const y = Math.sin(a) * R * 0.46, z = Math.cos(a) * R * 0.46; g.add(cyl(0.34, 0.34, 7.0, tubeM, x1 - R * 3.8, y, z, 'x', 14)); const t = torpedo(5.2, 0.27); t.position.set(x1 - R * 3.8 - 0.4, y, z); g.add(t); g.add(cyl(0.42, 0.42, 0.18, dkst, x1 - R * 3.8 + 3.55, y, z, 'x', 14)); }
  g.add(box(2.2, 0.12, R * 1.3, dkst, x1 - R * 5.2, -R * 0.62, 0)); // weapons shipping deck
};
const decksFill = (g, x0, x1, R) => {
  const len = x1 - x0; [[-R * .55, blueM], [-R * .05, greenM], [R * .4, redM]].forEach(([y, m]) => g.add(box(len * .9, 0.14, R * 1.15, m, (x0 + x1) / 2, y, 0)));
  for (let i = 0; i < 6; i++) g.add(box(len * .1, R * .35, R * .8, M(0x5c6d7a, { r: 0.7 }), x0 + len * (0.12 + i * .15), -R * .3, 0));
  for (let i = 0; i < 8; i++) { const cz = (i % 2 ? 1 : -1) * R * 0.4, cx = x0 + len * (0.1 + i * 0.1); g.add(box(1.2, 0.5, 0.7, M(0x3a424a), cx, R * 0.48, cz)); g.add(box(0.9, 0.35, 0.05, M(0x6ab0d8, { emissive: 0x1a4a66 }), cx, R * 0.66, cz * 0.96)); } // control-room consoles
  g.add(cyl(0.2, 0.2, R * 1.6, MAT.steel, x0 + len * 0.5, R * 0.2, 0, 'y', 10)); g.add(cyl(0.9, 0.9, R * 0.18, dkst, x0 + len * 0.5, R * 0.4, 0, 'y', 16)); // periscope well
  for (let k = 0; k < 6; k++) for (let b = 0; b < 3; b++) g.add(box(1.3, 0.28, 0.7, M(0x5d7a8f), x0 + len * (0.1 + k * 0.14), -R * 0.55 + 0.5 + b * 0.55 - R * 0.0, -R * 0.52)); // racks
};
const vlsFill = (n, rows = 2) => (g, x0, x1, R) => { const per = Math.ceil(n / rows), len = x1 - x0; for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) { const x = x0 + len * (0.08 + 0.84 * i / (per - 1 || 1)), z = (r - (rows - 1) / 2) * R * 0.5; g.add(cyl(R * .17, R * .17, R * 1.2, M(0x56626b, { m: .5, r: 0.4 }), x, R * 0.05, z, 'y', 18)); g.add(cyl(R * .18, R * .18, 0.1, M(0x2e373d), x, R * 0.66, z, 'y', 18)); } };
const reactorFill = (g, x0, x1, R) => { const xc = (x0 + x1) / 2;
  g.add(cyl(R * .34, R * .34, R * 1.1, reactorM, xc, 0, 0, 'y', 28)); g.add(sph(R * .34, reactorM, xc, R * 0.55, 0, 1, 0.6, 1)); g.add(sph(R * .34, reactorM, xc, -R * 0.55, 0, 1, 0.6, 1));
  g.add(cyl(R * .38, R * .38, R * 0.1, dkst, xc, R * 0.2, 0, 'y', 28)); g.add(cyl(R * .38, R * .38, R * 0.1, dkst, xc, -R * 0.2, 0, 'y', 28));
  [1, -1].forEach(s => { g.add(cyl(R * .24, R * .24, R * .95, dkst, xc + R * .62, 0, s * R * .38, 'y', 20)); g.add(sph(R * .24, dkst, xc + R * .62, R * 0.47, s * R * .38, 1, 0.6, 1)); g.add(tube([[xc + R * 0.3, R * 0.1, s * R * 0.14], [xc + R * 0.5, R * 0.2, s * R * 0.32], [xc + R * 0.62, R * 0.1, s * R * 0.38]], 0.12, pipeM, 8)); g.add(cyl(R * .1, R * .1, R * 0.8, pipeM, xc - R * 0.5, -R * .1, s * R * .5, 'x', 10)); });
  g.add(box(x1 - x0, 0.15, R * 1.3, dkst, xc, -R * .6, 0)); };
const engineFill = (g, x0, x1, R) => { const xc = (x0 + x1) / 2, len = x1 - x0;
  [1, -1].forEach(s => { g.add(cyl(R * .24, R * .26, len * .34, steel, xc + len * .18, R * .28, s * R * .3, 'x', 22)); g.add(cyl(R * .2, R * .26, len * .24, dkst, xc - len * 0.08, R * .28, s * R * .3, 'x', 22)); g.add(cyl(R * .3, R * .3, 0.15, dkst, xc + len * .36, R * .28, s * R * .3, 'x', 22)); });
  g.add(box(len * .15, R * .7, R * .9, dkst, xc - len * .24, 0, 0)); g.add(cyl(R * .1, R * .1, len * 1.04, steel, xc, -R * .1, 0, 'x', 12)); for (let i = 0; i < 4; i++) g.add(box(0.5, R * 0.2, R * 0.3, dkst, x0 + len * (0.2 + i * 0.2), -R * 0.3, 0));
  g.add(cyl(R * .38, R * .38, len * .2, blueM, x0 + len * .12, -R * .1, 0, 'x', 20)); g.add(cyl(R * .3, R * .3, len * .16, M(0xb3472c, { r: 0.5 }), x0 + len * .5, -R * .38, 0, 'x', 18));
  [1, -1].forEach(s => g.add(tube([[xc + len * 0.3, R * 0.15, s * R * 0.3], [xc + len * 0.4, -R * 0.2, s * R * 0.55], [xc + len * 0.46, -R * 0.4, s * R * 0.4]], 0.1, pipeM, 8))); };

const VARIANTS = {
  la: { L: 110, R: 5.0, nose: 0.1, bowPlanes: null,
    sail: { f: 0.64, len: 11, th: 3.4, h: 6.2, round: false, planes: true, ex: 24, desc: 'Squared-off, tall sail with a hard right-angle leading edge, located FARTHER AFT than Virginia. Early boats carry fairwater planes on the sail.' },
    prop: { ex: 16, desc: 'Single 7-blade propeller; cruciform stern planes and rudder.' },
    sections: [
      { key: 'bow', name: 'Bow / Sonar & Torpedo Room', desc: 'BQQ-5 spherical sonar array in the bow; four 21" torpedo tubes (Mk 48 ADCAP / Harpoon / Tomahawk) angled out amidships; 12 VLS tubes in later Flight IIs/IIIs.', f0: 0.8, f1: 1, ex: 30, fill: (g, x0, x1, R) => { sonarFill(4)(g, x0, x1, R); } },
      { key: 'fwd', name: 'Forward Compartments (Ops / Crew)', desc: 'Control room (below sail), radio room, wardroom, crew berthing and mess.', f0: 0.5, f1: 0.8, ex: 15, fill: decksFill },
      { key: 'rx', name: 'Reactor Compartment', desc: 'One S6G pressurized-water nuclear reactor — shielded; produces steam that drives the main turbines (~35,000 shp).', f0: 0.33, f1: 0.5, ex: 0, fill: reactorFill },
      { key: 'eng', name: 'Engine Room', desc: 'Main steam turbines, reduction gears, generators and the shaft; one screw.', f0: 0.08, f1: 0.33, ex: -14, fill: engineFill },
    ],
    pins: [['Sail: hard right angle', 'LA sail: sharp vertical leading edge, further back.', 0.67, 1.7, 0, 'sail'], ['Fairwater planes', 'Older Los Angeles boats have dive planes on the sail.', 0.69, 1.9, 0.9, 'sail'], ['Reactor (S6G)', 'Single reactor plant.', 0.42, 0.3, 0, 'rx'], ['Hull numbers', 'SSN 688–773.', 0.82, 0.1, 1, null], ['Bow sonar sphere', 'Spherical array in the nose.', 0.94, 0, 0, 'bow'], ['Propeller', 'Conventional 7-blade screw.', 0.0, 0, 0, 'prop']] },
  seawolf: { L: 108, R: 6.0, nose: 0.1, bowPlanes: { ex: 12, desc: 'Retractable bow planes (not sail planes). Seawolf is faster and quieter.' },
    sail: { f: 0.7, len: 9, th: 3.2, h: 3.6, round: false, planes: false, ex: 20, desc: 'Short, low sail with no fairwater planes (planes are bow mounted).' },
    prop: { ex: 16, desc: 'Quiet pump-jet propulsor.', pumpjet: true },
    sections: [
      { key: 'bow', name: 'Bow / Sonar & Torpedo Room', desc: 'BQQ-5D sonar; EIGHT 26.5" torpedo tubes (more than other fast attacks); can carry 50 weapons.', f0: 0.8, f1: 1, ex: 30, fill: (g, x0, x1, R) => sonarFill(8)(g, x0, x1, R) },
      { key: 'fwd', name: 'Forward Compartments', desc: 'Control, crew spaces, mess.', f0: 0.5, f1: 0.8, ex: 15, fill: decksFill },
      { key: 'rx', name: 'Reactor Compartment', desc: 'One S6W reactor; designed for high speed (35+ kn) with very low noise signature.', f0: 0.33, f1: 0.5, ex: 0, fill: reactorFill },
      { key: 'eng', name: 'Engine Room', desc: 'Turbines + quieted machinery; pumpjet.', f0: 0.08, f1: 0.33, ex: -14, fill: engineFill },
    ],
    pins: [['Hull numbers 21–23', 'Seawolf has only 3 boats: SSN 21, 22, 23 — the hull number is the quickest tell.', 0.82, 0.1, 1, null], ['Bow planes', 'No sail planes.', 0.84, 0.3, 1.2, 'bow'], ['Eight torpedo tubes', 'Largest tube battery of any US fast attack.', 0.88, 0, 0.5, 'bow'], ['Low sail', 'Short sail height.', 0.7, 1.4, 0, 'sail'], ['Pump-jet', 'Shrouded propulsor.', 0.03, 0, 0, 'prop']] },
  virginia: { L: 115, R: 5.2, nose: 0.14, bowPlanes: { ex: 12, desc: 'Retractable bow planes — Virginia does not use sail planes.' },
    sail: { f: 0.8, len: 13, th: 3.4, h: 5.4, round: true, planes: false, photonic: true, ex: 24, desc: 'Sail is farther FORWARD and ROUNDED at the front. Photonics masts replace optical periscopes.' },
    prop: { ex: 16, desc: 'Large-skew pump-jet propulsor, X-form-like stern planes.', pumpjet: true },
    sections: [
      { key: 'bow', name: 'Bow / Sonar & VLS', desc: 'Large spherical bow sonar array; four 21" torpedo tubes in the bow; 12 VLS tubes in 2 × 6 Virginia Payload Tubes (Block I–III). Block V adds VPM hull plug.', f0: 0.8, f1: 1, ex: 30, fill: (g, x0, x1, R) => { sonarFill(4)(g, x0, x1, R); vlsFill(12, 2)(g, x1 - R * 5.4, x1 - R * 1.8, R); } },
      { key: 'fwd', name: 'Forward Compartments (Control / Crew)', desc: 'Control room w/ large-screen, crew spaces, lock-out trunk for SOF (swimmer lock-out).', f0: 0.5, f1: 0.8, ex: 15, fill: decksFill },
      { key: 'rx', name: 'Reactor Compartment', desc: 'S9G reactor, designed to last the life of the ship (no refuel).', f0: 0.33, f1: 0.5, ex: 0, fill: reactorFill },
      { key: 'eng', name: 'Engine Room', desc: 'Turbines, generators, shaft to pumpjet.', f0: 0.08, f1: 0.33, ex: -14, fill: engineFill },
    ],
    pins: [['Sail: rounded & forward', 'Virginia: sail rounded at the front, closer to the bow than Los Angeles.', 0.8, 1.7, 0, 'sail'], ['Photonics masts', 'No optical periscope penetrations.', 0.81, 3, 0, 'sail'], ['VPT (12 VLS tubes)', 'Virginia Payload Tubes in the bow.', 0.9, 0.2, 0, 'bow'], ['Hull numbers', 'SSN 774+.', 0.82, 0.1, 1, null], ['Pump-jet', 'Quiet shrouded propulsor.', 0.03, 0, 0, 'prop']] },
  ohio: { L: 170, R: 6.5, nose: 0.07, bowPlanes: null,
    sail: { f: 0.74, len: 14, th: 3.6, h: 6.0, round: false, planes: true, ex: 28, desc: 'Tall sail with fairwater planes, located forward of the missile deck.' },
    prop: { ex: 16, desc: 'One large 7-blade propeller; cruciform stern planes.' },
    sections: [
      { key: 'bow', name: 'Bow / Sonar & Torpedo Room', desc: 'Spherical sonar; four 21" torpedo tubes (Mk 48).', f0: 0.86, f1: 1, ex: 36, fill: (g, x0, x1, R) => sonarFill(4)(g, x0, x1, R) },
      { key: 'fwd', name: 'Forward Compartments', desc: 'Control, crew spaces. SSGN: lock-out chamber / ADS dry-deck shelter attach point.', f0: 0.64, f1: 0.86, ex: 22, fill: decksFill },
      { key: 'mis', name: 'Missile Compartment (24 tubes)', desc: 'Humpback missile deck: 24 Trident II D5 SLBM tubes (SSBN). SSGN: 22 tubes w/ 7 Tomahawks each (154 total); 2 tubes are lock-out chambers.', f0: 0.3, f1: 0.64, ex: 0, fill: (g, x0, x1, R, mb) => { vlsFill(24, 2)(g, x0, x1, R);
        // faired missile deck: a lofted hump that rises out of the hull crown and tapers back into it at both ends
        const len = x1 - x0, y0 = R * 0.78, W = R * 0.5, T = R * 0.54, n = 2.6, e = 4, tp = len * 0.07;
        const sec = (x, k) => ({ x, w: W * (0.4 + 0.6 * k), t: Math.max(R * 0.99 - y0 - 0.02, 0.05) + (T - (R * 0.99 - y0)) * k, b: R * 0.3, y: y0, n: n });
        const hump = loft([sec(x0 - 0.5, 0), sec(x0 + tp * 0.5, 0.25), sec(x0 + tp, 0.8), sec(x0 + tp * 1.8, 1), sec(x1 - tp * 1.8, 1), sec(x1 - tp, 0.8), sec(x1 - tp * 0.5, 0.25), sec(x1 + 0.5, 0)], hullMat(len, R * 0.55), { seg: 40, sub: 3 });
        g.add(skin(hump));
        const hy = z => y0 + T * Math.pow(Math.max(1 - Math.pow(Math.abs(z) / W, n), 0), 1 / n);
        for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const z = (r ? 1 : -1) * R * 0.27; g.add(cyl(R * 0.19, R * 0.19, 0.12, M(0x2a3238, { r: 0.5, m: 0.4 }), x0 + len * (0.1 + 0.8 * i / 11), hy(z) - 0.03, z, 'y', 24)); }
      } },
      { key: 'rx', name: 'Reactor Compartment', desc: 'One S8G reactor.', f0: 0.19, f1: 0.3, ex: -10, fill: reactorFill },
      { key: 'eng', name: 'Engine Room', desc: 'Turbines, generators.', f0: 0.06, f1: 0.19, ex: -22, fill: engineFill },
    ],
    pins: [['"Humpback" missile deck', 'Raised missile-tube fairing running aft of the sail — the signature Ohio feature.', 0.46, 1.4, 0, 'mis'], ['Fairwater planes', 'Planes mounted on the sail.', 0.76, 1.9, 0.8, 'sail'], ['24 missile hatches', '24 Trident D5 tubes (SSBN) or 22 Tomahawk tubes (SSGN: 154 TLAMs).', 0.46, 1.5, 0.3, 'mis'], ['Hull numbers', 'SSBN 726–743; SSGN 726–729 (Ohio, Michigan, Florida, Georgia).', 0.84, 0.1, 1, null], ['Propeller', '7-blade screw.', 0.0, 0, 0, 'prop']] },
};
export const SUB_BUILDERS = { losangeles: d => buildSub(d, VARIANTS.la), seawolf: d => buildSub(d, VARIANTS.seawolf), virginia: d => buildSub(d, VARIANTS.virginia), ohio: d => buildSub(d, VARIANTS.ohio) };
