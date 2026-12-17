import * as THREE from 'three';
import { buildHornet as buildHornet2, buildF35 as buildF352, buildE2 as buildE22, buildAirliner as buildAirliner2, buildSeahawk as buildSeahawk2, buildOsprey as buildOsprey2 } from './air2.js';
import { M, C, box, cyl, sph, cone, frustum, prism, fin, lathe, ModelBuilder } from './geo.js';

const gray = M(0x8c949a, { m: 0.3, r: 0.5 }), grayD = M(0x5e666c, { m: 0.3, r: 0.55 }), grayL = M(0xaab1b6, { m: 0.25, r: 0.5 });
const canopyM = M(0x182733, { r: 0.08, m: 0.8 }), blk = M(0x16191c), steel = M(0x757d83, { m: 0.7, r: 0.35 }), white = M(0xe5e8ea), tire = M(0x101214);
const olive = M(0x56603f, { r: 0.8 }), oliveD = M(0x3d452b, { r: 0.85 }), msg = M(0x6a7076);

// ---- toolkit ----
const sphere = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => sph(r, mat, x, y, z, sx, sy, sz);
function body(x0, x1, fn, mat, sy = 1, sz = 1, seg = 28) { return lathe(x0, x1, fn, mat, seg, 48, sy, sz); }
function wing(g, { rx, rc, tc, span, sweep, y = 0, t = 0.2, mat = gray, dih = 0, inner = 0, both = true }) {
  const pts = [[rx, inner], [rx - sweep, span], [rx - sweep - tc, span], [rx - rc, inner]];
  [1, -1].forEach(s => { const m = prism(pts.map(([x, z]) => [x, z * s]), 0, t, mat); m.position.y = y; m.rotation.x = -dih * s; g.add(m); });
}
function vfin(g, pts, { x = 0, y = 0, z = 0, cant = 0, t = 0.14, mat = gray }) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.x = cant;
  grp.add(fin(pts, t, mat)); g.add(grp); return grp;
}
function prop(r, blades, mat, w = 0.35) {
  const g = new THREE.Group(); for (let i = 0; i < blades; i++) { const b = box(0.06, r, w, mat); b.geometry.translate(0, r / 2, 0); b.rotation.x = i / blades * Math.PI * 2; g.add(b); } g.add(cyl(r * .08, r * .1, 0.4, steel, 0, 0, 0, 'x', 10)); return g;
}
function rotor(r, blades, mat = blk, w = 0.5, thick = 0.05) {
  const g = new THREE.Group(); for (let i = 0; i < blades; i++) { const b = box(r, thick, w, mat); b.geometry.translate(r / 2, 0, 0); b.rotation.y = i / blades * Math.PI * 2; g.add(b); } g.add(cyl(0.3, 0.3, 0.3, steel, 0, 0, 0)); return g;
}
function gearStrut(g, x, y, z, h = 1.4, r = 0.28) { g.add(cyl(0.05, 0.05, h, steel, x, y, z)); const w = cyl(r, r, 0.22, tire, x, y - h / 2, z, 'z', 14); g.add(w); }

// =========== F/A-18E/F  &  EA-18G ===========
function buildHornet(def) {
  const grow = def.id === 'growler', mb = new ModelBuilder(def);
  const fr = x => { if (x > 5) return 0.95 * Math.pow(Math.max(1 - Math.pow((x - 5) / 4, 1.7), 0), 0.55) + 0.03; if (x < -6.5) return 0.6 + 0.35 * (x + 9.2) / 2.7; return 0.95; };
  const gF = mb.part('Fuselage', 'Single-seat/two-seat fuselage with a tapered radome nose. Growler is derived from the two-seat F/A-18F.', [0, 0, 0]);
  gF.add(body(-9.2, 9, fr, gray, 0.85, 1.2));
  gF.add(sphere(1, canopyM, 3.3, 0.65, 0, 2.0, 0.55, 0.62)); if (grow || def.twoSeat) gF.add(sphere(0.8, canopyM, 1.1, 0.62, 0, 1.4, 0.5, 0.58));
  [1, -1].forEach(s => { gF.add(frustum(3.6, 0.9, 3.1, 1.1, 1.15, grayD, 1.5, -0.55, s * 1.28, 0.1)); }); // rectangular intakes
  [1, -1].forEach(s => gF.add(prism([[5.2, 0], [0.8, 1.9 * s], [-1.6, 1.9 * s], [-1.6, 0]], 0.02, 0.1, gray))); // LERX
  const gW = mb.part('Wings', 'Straight-ish trapezoid wing with leading-edge extensions (LERX) blending into the fuselage. 11 weapon stations.', [0, 3.5, 0]);
  wing(gW, { rx: 0.9, rc: 4.6, tc: 1.1, span: 6.8, sweep: 2.2, y: -0.15, t: 0.2, inner: 0.7 });
  const gT = mb.part('Tail', 'Twin vertical tails canted outward ~20° and all-moving horizontal stabilators.', [-7, 2.5, 0]);
  [1, -1].forEach(s => vfin(gT, [[-7.4, 0], [-3.6, 0], [-4.2, 3.2], [-6.2, 3.2]], { y: 0.55, z: s * 0.8, cant: s * 0.35, t: 0.13 }));
  wing(gT, { rx: -5.6, rc: 3.0, tc: 1.1, span: 3.9, sweep: 1.8, y: -0.1, t: 0.15, inner: 0.9 });
  const gE = mb.part('Engines (F414 x2)', 'Two F414-GE-400 turbofans, afterburning; large paired exhaust nozzles.', [-10, 0, 0]);
  [1, -1].forEach(s => { gE.add(cyl(0.55, 0.45, 2.4, steel, -9.0, -0.05, s * 0.6, 'x', 18)); gE.add(cyl(0.45, 0.55, 1.2, grayD, -7.5, -0.05, s * 0.6, 'x', 18)); });
  const gS = mb.part(grow ? 'Electronic Attack Pods' : 'Weapons & Stores', grow ? 'ALQ-99 jamming pods under wings/fuselage and ALQ-218 receivers at the wingtips; no gun.' : 'AIM-9 on the wingtip rails, AIM-120s, bombs, drop tanks; M61 20 mm cannon in the nose.', [0, -4, 0]);
  if (grow) { [1, -1].forEach(s => { gS.add(cyl(0.2, 0.25, 3.6, M(0x30363a), 0.2, -0.65, s * 3.0, 'x', 14)); gS.add(cyl(0.22, 0.26, 3.2, M(0x30363a), 0.3, -0.65, s * 4.6, 'x', 14)); gS.add(cyl(0.2, 0.2, 4.2, M(0x30363a), 0.0, -0.55, s * 6.4, 'x', 14)); gS.add(cone(0.2, 0.7, M(0x30363a), 2.4, -0.55, s * 6.4, 'x')); gS.children[gS.children.length - 1].rotation.z = Math.PI / 2; });
    gS.add(cyl(0.3, 0.3, 4.2, M(0x30363a), 0.5, -1.0, 0, 'x', 14)); }
  else { [1, -1].forEach(s => { gS.add(cyl(0.3, 0.3, 3.4, grayL, 0.6, -0.7, s * 2.9, 'x', 14)); gS.add(cyl(0.07, 0.07, 2.9, white, 0.2, -0.1, s * 6.9, 'x', 8)); gS.add(cyl(0.08, 0.08, 3.6, grayD, 0.5, -0.6, s * 4.7, 'x', 8)); }); gS.add(cyl(0.3, 0.3, 3.4, grayL, 0.4, -0.9, 0, 'x', 14)); }
  gearStrut(gS, 3, -1.0, 0, 1.2, 0.2); gearStrut(gS, -2, -1.0, 1.4, 1.2, 0.3); gearStrut(gS, -2, -1.0, -1.4, 1.2, 0.3);
  if (grow) { mb.pin('Wingtip ALQ-218 pods', 'Growler: pods at the wingtips (F/A-18 carries AIM-9s there).', [0, -0.1, 6.9], gS); mb.pin('Underwing ALQ-99 pods', 'Large jamming pods on the wing pylons = Electronic Attack.', [0.3, -0.7, 4.6], gS); }
  else { mb.pin('Wingtip AIM-9 rails', 'Standard Super Hornet wingtip missile rails.', [0.2, -0.1, 6.9], gS); mb.pin('Underwing stores', 'Fewer jamming pods than the Growler.', [0.5, -0.7, 4.7], gS); }
  mb.pin('Twin canted tails', 'Twin vertical stabilizers canted outward.', [-5, 3, 1.8], gT); mb.pin('Square intakes', 'Super Hornet rectangular, angled air intakes.', [1.5, -0.5, 1.7], gF); mb.pin('Twin engines', 'Two F414 engines.', [-9, 0, 0.6], gE);
  mb.pin('LERX', 'Leading edge extensions.', [2, 0.1, 1.4], gF);
  return mb.result();
}
// =========== F-35C ===========
function buildF35(def) {
  const mb = new ModelBuilder(def);
  const fr = x => { if (x > 4.5) return 0.9 * Math.pow(Math.max(1 - Math.pow((x - 4.5) / 4.0, 1.5), 0), 0.5) + 0.04; if (x < -5.6) return 0.5 + 0.4 * (x + 8) / 2.4; return 0.9 + 0.1 * Math.sin((x + 5.6) / 10 * Math.PI) * 0.2; };
  const gF = mb.part('Fuselage', 'Faceted stealth fuselage with internal weapons bays — no external pylons required for the stealth config.', [0, 0, 0]);
  gF.add(body(-8, 8.6, fr, gray, 0.78, 1.28, 6)); gF.add(sphere(1, canopyM, 2.4, 0.6, 0, 2.1, 0.5, 0.58));
  [1, -1].forEach(s => gF.add(frustum(2.8, 0.2, 2.4, 1.0, 0.9, grayD, 0.5, -0.45, s * 1.0, 0.4))); // DSI
  const gW = mb.part('Wings (large, folding tips)', 'F-35C has the largest wing (13.1 m span) with folding wingtips and larger control surfaces for carrier landings.', [0, 3.5, 0]);
  wing(gW, { rx: 0.3, rc: 5.4, tc: 1.7, span: 6.55, sweep: 3.2, y: -0.12, t: 0.15, inner: 0.8 });
  const gT = mb.part('Tail', 'Twin canted vertical tails and all-moving horizontal tails (larger on C).', [-6, 2.5, 0]);
  [1, -1].forEach(s => vfin(gT, [[-6.2, 0], [-3.4, 0], [-4.0, 2.6], [-5.2, 2.6]], { y: 0.5, z: s * 0.85, cant: s * 0.45, t: 0.12 }));
  wing(gT, { rx: -4.6, rc: 3.0, tc: 1.1, span: 3.1, sweep: 1.7, y: -0.05, t: 0.12, inner: 0.9 });
  const gE = mb.part('Engine (F135 x1)', 'ONE Pratt & Whitney F135 turbofan — single-engine stealth fighter.', [-9, 0, 0]);
  gE.add(cyl(0.65, 0.5, 2.8, steel, -7.7, 0, 0, 'x', 20));
  mb.pin('Single engine nozzle', 'Only one engine (Hornet has two).', [-8.5, 0, 0], gE); mb.pin('Large wing / fold tips', 'Biggest wing of the F-35 family for carrier approach speed.', [-1, -0.1, 5.5], gW);
  mb.pin('DSI intake', 'Diverterless supersonic inlet — no splitter plate.', [1, -0.4, 1.2], gF); mb.pin('Canted twin tails', 'Slanted twin verticals.', [-4.6, 2.2, 1.4], gT); mb.pin('Faceted stealth shape', 'Edge alignment for low RCS.', [4.5, 0.2, 0], gF);
  const gL = mb.part('Landing Gear', 'Strengthened gear and tailhook for carrier arrested landings.', [0, -4, 0]); gearStrut(gL, 3, -1, 0, 1.2, 0.22); gearStrut(gL, -1.5, -1, 1.3, 1.2, 0.3); gearStrut(gL, -1.5, -1, -1.3, 1.2, 0.3);
  return mb.result();
}
// =========== E-2D ===========
function buildE2(def) {
  const mb = new ModelBuilder(def);
  const fr = x => { if (x > 6.5) return 1.15 * Math.pow(Math.max(1 - Math.pow((x - 6.5) / 2.3, 2), 0), 0.5) + 0.05; if (x < -4) return 0.35 + 0.8 * Math.max((x + 8.5) / 4.5, 0); return 1.15; };
  const gF = mb.part('Fuselage', 'Round fuselage with a nose radome and an in-flight refueling probe (E-2D).', [0, 0, 0]);
  gF.add(body(-8.5, 8.9, fr, gray, 1, 1)); gF.add(cyl(0.05, 0.05, 1.8, steel, 9, 0.9, 0, 'x', 6)); gF.add(sphere(0.9, canopyM, 6.4, 0.8, 0, 1.4, 0.5, 0.8));
  const gR = mb.part('Rotodome (AN/APY-9)', 'The 24-foot rotating radome on pylons — the biggest tell. Provides 360° airborne early warning.', [0, 5, 0]);
  const dome = new THREE.Group(); dome.add(cyl(3.65, 3.65, 0.7, grayL, -0.8, 3.3, 0, 'y', 40)); dome.add(cyl(3.0, 3.65, 0.25, grayL, -0.8, 3.0, 0, 'y', 40)); gR.add(dome); mb.spin(dome, 'y', 1.2);
  gR.add(cyl(0.2, 0.3, 1.5, grayD, 1.2, 2.0, 0.0)); gR.add(cyl(0.2, 0.3, 1.5, grayD, -2.6, 2.0, 0.0));
  const gW = mb.part('Wings & Turboprops', 'High straight wing with two T56 turboprops each driving an 8-bladed composite propeller; wings fold for deck handling.', [0, 4, 0]);
  wing(gW, { rx: 2.4, rc: 3.4, tc: 2.1, span: 12.3, sweep: 0.5, y: 1.1, t: 0.4, inner: 0.8 });
  const props = [];
  [1, -1].forEach(s => { gW.add(cyl(0.7, 0.7, 4.4, grayD, 2.2, 0.8, s * 4.2, 'x', 18)); gW.add(cone(0.7, 1.4, grayD, 4.9, 0.8, s * 4.2, 'x')); gW.children[gW.children.length - 1].rotation.z = -Math.PI / 2; const p = prop(2.1, 8, blk, 0.3); p.position.set(5.2, 0.8, s * 4.2); gW.add(p); mb.spin(p, 'x', 20); });
  const gT = mb.part('Four-Fin Tail', 'Horizontal stabilizer with FOUR vertical fins — two inboard, two outboard. Unique among Navy aircraft.', [-6, 3, 0]);
  wing(gT, { rx: -6.2, rc: 2.8, tc: 2.2, span: 4.9, sweep: 0.2, y: 0.9, t: 0.2, inner: 0 });
  [[0.1], [-0.1], [2.5], [-2.5]].forEach(([z], i) => vfin(gT, [[-8.2, 0], [-5.4, 0], [-6.0, i < 2 ? 3.4 : 2.6], [-7.5, i < 2 ? 3.4 : 2.6]], { y: 0.9, z: z * 1, cant: 0, t: 0.15 }));
  mb.pin('Rotodome', '24-ft rotating radar dome.', [-0.8, 4.8, 0], gR); mb.pin('4 vertical fins', 'Four vertical stabilizers.', [-6.5, 3.5, 2.4], gT); mb.pin('8-blade props ×2', 'Two turboprops (twin-engine).', [5.2, 0.8, 4.2], gW); mb.pin('Refueling probe', 'Added on E-2D for in-flight refueling.', [9.5, 0.9, 0], gF);
  return mb.result();
}
// =========== P-8A / E-6B ===========
function buildAirliner(def) {
  const e6 = def.id === 'e6b', mb = new ModelBuilder(def);
  const L = e6 ? 46.6 : 39.5, R = 1.9, half = L / 2;
  const fr = x => { if (x > half - 6) return R * Math.pow(Math.max(1 - Math.pow((x - (half - 6)) / 6, 2.2), 0), 0.5) + 0.03; if (x < -half + 12) return 0.2 + (R - 0.2) * Math.pow(Math.max((x + half) / 12, 0), 0.8); return R; };
  const gF = mb.part('Fuselage', e6 ? 'Boeing 707 derivative (E-6B): long narrow fuselage with few windows, extra antennas along the spine and belly.' : 'Boeing 737-800 derivative: long narrow fuselage with only a few windows, a radome nose and a belly ISR/ASW radome.', [0, 0, 0]);
  gF.add(body(-half, half, fr, white, 1, 1, 24)); gF.add(box(2, 0.7, 2.2, canopyM, half - 4.6, 0.8, 0)); gF.add(box(0.25, 0.25, 2.4, M(0x20282c), half - 5.8, 0.5, 0));
  if (!e6) { gF.add(sph(1.4, grayD, -2.5, -R + 0.3, 0, 2.8, 0.3, 0.7)); gF.add(box(2.2, 0.35, 0.8, M(0x3b4247), 6, -R + 0.2, 0)); } else { gF.add(box(5, 0.4, 0.8, steel, 4, R + 0.1, 0)); gF.add(sph(1.2, grayD, 12, R - 0.2, 0, 2.2, 0.5, 0.9)); gF.add(box(0.1, 1.4, 0.6, steel, -6, R + 0.6, 0)); gF.add(box(0.1, 1.4, 0.6, steel, 1, R + 0.7, 0)); }
  const gW = mb.part('Swept Wing', e6 ? 'Swept 35° wing carrying FOUR engines.' : 'Swept wing with raked wingtips and two underwing engines; weapons pylons.', [0, 5, 0]);
  const sp = e6 ? 22.6 : 18.8, swp = e6 ? 13 : 9.5; wing(gW, { rx: half * 0.14, rc: e6 ? 10 : 8.5, tc: 2.3, span: sp, sweep: swp, y: -1.2, t: 0.4, dih: 0.1, inner: 1.5 });
  if (!e6) [1, -1].forEach(s => { const m = prism([[-4.2 + 3.0, 0], [-4.2 - 2.0, 2.4 * s], [-4.2 - 3.0, 2.4 * s], [-4.2 - 2.2, 0]], 0, 0.1, white); m.position.set(half * 0.14 - swp - 2.3 + 1.3 + 4, -1.2 + Math.sin(0.1) * sp + 0.2, sp * s - 0.1 * s); gW.add(m); });
  const gE = mb.part(e6 ? 'Engines (CFM56 x4)' : 'Engines (CFM56 x2)', e6 ? 'FOUR turbofans — E-6B has four engines.' : 'TWO turbofans — P-8A has two engines.', [0, -3, 0]);
  const ez = e6 ? [5.6, 11.8] : [5.9];
  ez.forEach((z, i) => [1, -1].forEach(s => { const e = cyl(0.85, 0.95, 3.8, grayL, half * 0.14 + 4 - (z - 5) * 0.55, -2.4 + (i * 0.2), s * z, 'x', 20); gE.add(e); gE.add(cyl(0.7, 0.7, 0.8, blk, half * 0.14 + 6.2 - (z - 5) * 0.55, -2.4 + (i * 0.2), s * z, 'x', 20)); gE.add(cyl(0.2, 0.2, 0.3, M(0x333333), half * 0.14 + 6.6 - (z - 5) * 0.55, -2.4 + (i * 0.2), s * z, 'x')); }));
  const gT = mb.part('Tail', e6 ? 'Conventional swept tail; large fin with dorsal fillet.' : 'Conventional swept tail (737-style).', [-8, 3, 0]);
  const tx = -half; vfin(gT, [[tx + 10, 0], [tx + 1.5, 0], [tx + 1.5 + (e6 ? 2.5 : 1.5), e6 ? 8.5 : 7], [tx + 5.8, e6 ? 8.5 : 7]], { y: R * 0.7, t: 0.35 });
  wing(gT, { rx: tx + 8, rc: 5.4, tc: 1.8, span: e6 ? 7.4 : 6.5, sweep: 3.4, y: 0.3, t: 0.2, inner: 0.5 });
  if (e6) { const gA = mb.part('Trailing-wire Antenna', 'VLF trailing-wire antenna reeled out behind the aircraft in the orbit to talk to submerged SSBNs (TACAMO).', [-8, 0, 0]); gA.add(cyl(0.05, 0.05, 14, M(0x333333), tx - 7, 0.4, 0, 'x', 4)); gA.add(sph(0.35, steel, tx - 14, 0.4, 0)); }
  else { const gS = mb.part('Weapons Bay & Sonobuoys', 'Internal weapons bay (Mk 54 torpedoes, Harpoon) + sonobuoy launchers; 5 underwing hardpoints.', [0, -5, 0]); gS.add(box(5, 0.3, 1.4, M(0x2c3236), 5, -R + 0.1, 0)); [1, -1].forEach(s => gS.add(cyl(0.2, 0.2, 3.2, grayD, 3, -1.9, s * 9, 'x', 12))); }
  mb.pin(e6 ? 'Four engines' : 'Two engines', e6 ? 'E-6B: 4 engines vs P-8: 2 engines.' : 'P-8A: 2 engines (E-6: 4).', [half * 0.14 + 4, -2.4, 5.9], gE); mb.pin('Raked wingtips', e6 ? 'Not on E-6B.' : 'P-8A has raked wingtips.', [-5, -0.6, sp], gW);
  mb.pin(e6 ? 'Antenna array on spine' : 'Belly radome', e6 ? 'Blade antennas and satcom fairing.' : 'AN/APY-10 radar / sonobuoy ports.', [e6 ? 4 : -2.5, e6 ? R + 0.3 : -R, 0], gF);
  return mb.result();
}
// =========== MH-60R / MH-60S ===========
function buildSeahawk(def) {
  const R = def.id === 'mh60r', mb = new ModelBuilder(def);
  const gF = mb.part('Fuselage', 'Single-main-rotor utility helicopter airframe; tail pylon folds for ship stowage.', [0, 0, 0]);
  gF.add(body(-3.2, 4.8, x => x > 3 ? 1.1 * Math.sqrt(Math.max(1 - ((x - 3) / 1.8) ** 2, 0)) + 0.04 : 1.1, M(R ? 0x7b838a : 0x8b9399), 1.05, 0.95, 18));
  gF.add(sphere(0.8, canopyM, 3.7, 0.55, 0, 1.2, 0.55, 0.9)); gF.add(box(2.4, 1.2, 0.04, canopyM, 0.8, 0.45, 1.05)); gF.add(box(2.4, 1.2, 0.04, canopyM, 0.8, 0.45, -1.05));
  const gT = mb.part('Tail', 'Tail boom, pylon, canted tail rotor, stabilator.', [-5, 2, 0]);
  gT.add(body(-10.4, -3, x => 0.16 + 0.5 * (x + 10.4) / 7.4 * 1, gray, 0.95, 0.8, 14)); gT.add(prism([[-9.4, -1.8], [-9.4, 1.8], [-8.4, 1.8], [-8.4, -1.8]], 0.55, 0.08, gray));
  vfin(gT, [[-10.2, 0], [-8.4, 0], [-9.1, 2.4], [-10.1, 2.3]], { y: 0.4, t: 0.1 }); const tr = rotor(1.2, 4, blk, 0.22); tr.rotation.x = Math.PI / 2; tr.position.set(-10.2, 2.3, 0.35); gT.add(tr); mb.spin(tr, 'y', 36);
  const gR = mb.part('Main Rotor', 'Four-bladed articulated rotor (16.4 m diameter); blades fold for stowage.', [0, 5, 0]);
  const rt = rotor(8.2, 4, M(0x1c2023), 0.55, 0.06); rt.position.set(0.3, 2.35, 0); gR.add(rt); mb.spin(rt, 'y', 14); gR.add(cyl(0.18, 0.24, 1.0, steel, 0.3, 1.9, 0));
  const gE = mb.part('Engines & Cowlings', 'Two T700-GE-401C turboshafts on the cabin roof.', [0, 3, 0]); [1, -1].forEach(s => gE.add(cyl(0.35, 0.35, 3.0, gray, 0.2, 1.35, s * 0.4, 'x', 14)));
  const gS = mb.part(R ? 'Sensors (Romeo)' : 'Sensors / Doors (Sierra)', R ? 'APS-147 multi-mode radar sphere (upturned), ALFS dipping sonar, sonobuoy launcher on the port side.' : 'FLIR turret sphere (downturned), cabin sliding doors, door guns; Hellfire/rockets on side stubs.', [4, -1, 0]);
  if (R) { gS.add(sphere(0.62, M(0x3a4147), 4.7, -0.15, 0)); gS.add(box(0.5, 0.5, 0.6, grayD, 4.4, -0.55, 0)); [0, 1, 2].forEach(i => gS.add(cyl(0.12, 0.12, 0.7, blk, 0.4 - i * 0.4, -0.2, -1.12, 'x', 8))); gS.add(cyl(0.3, 0.3, 3.2, steel, -0.5, -0.9, 1.3, 'x', 12)); }
  else { gS.add(sphere(0.5, M(0x232a2f), 4.8, -0.95, 0)); gS.add(box(0.3, 0.5, 0.3, grayD, 4.6, -0.55, 0)); [1, -1].forEach(s => { gS.add(box(1.6, 0.18, 1.2, grayD, 0.4, -0.35, s * 1.55)); gS.add(cyl(0.12, 0.12, 1.4, grayL, 0.6, -0.55, s * 1.9, 'x', 8)); }); gS.add(box(1.6, 1.2, 0.02, M(0x6a7076), 0.3, 0.2, 1.08)); }
  const gG = mb.part('Landing Gear', R ? 'Main wheels forward + tail wheel MOVED FORWARD (Romeo) — closer to the cabin, for CRUDES-type carrier/small-deck landings.' : 'Main wheels + tail wheel far aft near the tail rotor (Sierra).', [0, -3, 0]);
  [1, -1].forEach(s => { gG.add(cyl(0.07, 0.07, 1.1, steel, -0.6, -0.9, s * 1.1)); gG.add(cyl(0.33, 0.33, 0.28, tire, -0.6, -1.5, s * 1.25, 'z', 14)); });
  const tx = R ? -5.0 : -9.3; gG.add(cyl(0.05, 0.05, 1.2, steel, tx, -0.5, 0)); gG.add(cyl(0.2, 0.2, 0.2, tire, tx, -1.1, 0, 'z', 12));
  mb.pin(R ? 'Tail wheel: forward' : 'Tail wheel: aft', R ? 'Romeo: tail wheel sits well forward of the tail rotor.' : 'Sierra: tail wheel near the tail pylon.', [tx, -0.9, 0], gG);
  mb.pin(R ? 'Upturned radar sphere' : 'Downturned sensor sphere', R ? 'Romeo: sphere on the nose, upturned.' : 'Sierra: smaller FLIR sphere hanging below, downturned.', [4.7, R ? -0.15 : -0.95, 0], gS);
  mb.pin('Main rotor', '4-blade main rotor.', [0.3, 2.4, 0], gR);
  return mb.result();
}
// =========== MV-22 / CMV-22B ===========
function buildOsprey(def) {
  const cmv = def.id === 'cmv22', mb = new ModelBuilder(def);
  const gF = mb.part('Fuselage', 'Cargo fuselage with rear loading ramp; ' + (cmv ? 'CMV-22B adds extra fuel sponsons and a high-frequency (HF) antenna for long over-water carrier delivery.' : 'seats 24 troops.'), [0, 0, 0]);
  gF.add(body(-8.5, 8.8, x => x > 6.3 ? 1.35 * Math.sqrt(Math.max(1 - ((x - 6.3) / 2.5) ** 2, 0)) + 0.05 : 1.35, olive, 0.95, 1.0, 22)); gF.add(sphere(0.85, canopyM, 6.9, 0.5, 0, 1.5, 0.6, 0.9));
  gF.add(box(3.2, 1.6, 0.1, oliveD, -7.8, 0.2, 0)); gF.add(prism([[-8.4, -1.2], [-8.4, 1.2], [-11, 1.0], [-11, -1.0]], -0.2, 0.2, oliveD));
  if (cmv) { [1, -1].forEach(s => gF.add(box(5.0, 0.8, 0.6, M(0x4d553c), 0.4, -0.95, s * 1.4))); gF.add(box(2.2, 0.18, 0.5, steel, -2.5, 1.55, 0)); }
  const gW = mb.part('Wing', 'Straight high wing; rotates 90° to stow alongside the fuselage for shipboard storage.', [0, 3, 0]);
  wing(gW, { rx: 3.1, rc: 3.0, tc: 2.8, span: 7.0, sweep: 0.2, y: 1.15, t: 0.3, mat: olive, inner: 0.8 });
  const gN = mb.part('Tilting Nacelles & Proprotors', 'Two 38-ft three-bladed proprotors on tilting engine nacelles (Rolls-Royce AE1107C). Helicopter mode for takeoff/landing, airplane mode for cruise.', [0, 6, 0]);
  const nac = []; [1, -1].forEach(s => { const n = new THREE.Group(); n.position.set(3.0, 1.45, s * 7.0); n.add(cyl(0.75, 0.75, 3.6, oliveD, -0.8, 0, 0, 'x', 18)); n.add(cone(0.75, 1.2, oliveD, 1.6, 0, 0, 'x')); n.children[n.children.length - 1].rotation.z = -Math.PI / 2; const r = prop(5.8, 3, M(0x1e2124), 0.7); r.position.set(2.2, 0, 0); n.add(r); mb.spin(r, 'x', 18); gN.add(n); nac.push(n); });
  const tilt = on => nac.forEach(n => n.rotation.z = on ? Math.PI / 2 - 0.0 : 0); mb.toggle('Helicopter mode', tilt, false);
  const gT = mb.part('H-Tail', 'Twin vertical stabilizers on the tips of the horizontal stabilizer.', [-6, 3, 0]);
  wing(gT, { rx: -7.6, rc: 2.2, tc: 1.6, span: 2.9, sweep: 0.6, y: 1.5, t: 0.2, mat: olive, inner: 0 });
  [1, -1].forEach(s => vfin(gT, [[-9.0, 0], [-6.8, 0], [-7.4, 2.8], [-8.6, 2.8]], { y: 1.5, z: s * 2.8, t: 0.15, mat: olive }));
  const gG = mb.part('Landing Gear', 'Retractable tricycle gear.', [0, -4, 0]); gearStrut(gG, 5, -0.9, 0, 1.0, 0.25); gearStrut(gG, -1, -1.0, 1.4, 1.0, 0.28); gearStrut(gG, -1, -1.0, -1.4, 1.0, 0.28);
  mb.pin('Tilting proprotors', 'Rotate between helicopter and airplane mode.', [5.2, 1.45, 7.0], gN); mb.pin('H-tail', 'Twin tails on horizontal stabilizer.', [-8, 3.2, 2.8], gT);
  if (cmv) mb.pin('Sponson fuel tanks', 'CMV-22B: added fuel tanks & HF antenna for COD range (replaces C-2A Greyhound).', [0.4, -1.0, 1.5], gF);
  return mb.result();
}

export const AIR_BUILDERS = {
  fa18: d => buildHornet2(d), ea18g: d => buildHornet2(d), f35c: buildF352, e2d: buildE22, p8a: buildAirliner2, e6b: buildAirliner2,
  mh60r: buildSeahawk2, mh60s: buildSeahawk2, cmv22: buildOsprey2, mv22: buildOsprey2,
};
export { gearStrut, prop, rotor, wing, vfin, body };
