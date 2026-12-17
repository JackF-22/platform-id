// High-detail aircraft (lofted fuselages, airfoil wings, real fittings).  +X nose, +Y up, +Z starboard, metres.
import * as THREE from 'three';
import { M, SK, C, box, cyl, sph, cone, frustum, prism, loft, foil, foilPair, vfoil, wingLine, wingRib, grp, at, tube, ModelBuilder } from './geo.js';
import { MAT, missile, fuelTank, bomb, pod, pylon, launcherRail, wheel, gearLeg, nozzle, turbofan, fanFace, rotorBlade, rotorHub, propeller, proprotor, canopy, skinDecal, skinPatch, cfm56, antennaBlade, probe, windowsRow, light, seam } from './parts.js';

export const navy = (c = 0x8e969c, o = {}) => SK(c, { tex: 'panel', r: 0.5, m: 0.25, bump: 0.18, ...o });
const sign = [1, -1];

// ===================== F/A-18E/F SUPER HORNET + EA-18G GROWLER =====================
export function buildHornet(def) {
  const grow = def.id === 'ea18g', mb = new ModelBuilder(def), hz = navy(0x80888e), hzD = navy(0x636b71), hzL = navy(0x979ea3), under = navy(0xb3b9bd);
  const gF = mb.part('Fuselage', 'Single-seat/two-seat fuselage with a tapered radome nose. Growler is derived from the two-seat F/A-18F.', [0, 0, 0]);
  // forward fuselage / centre / aft in one smooth loft
  const fus = loft([
    { x: 9.0, w: 0.02, t: 0.02, b: 0.02, y: -0.02 }, { x: 8.4, w: 0.26, t: 0.26, b: 0.24, y: 0 }, { x: 7.0, w: 0.58, t: 0.55, b: 0.46, y: 0.02 }, { x: 5.4, w: 0.8, t: 0.7, b: 0.52, y: 0.08 },
    { x: 3.6, w: 0.92, t: 0.82, b: 0.62, y: 0.1, n: 2.6 }, { x: 1.2, w: 1.02, t: 0.82, b: 0.62, y: 0.06, n: 3 }, { x: -1.6, w: 1.12, t: 0.72, b: 0.58, y: 0.0, n: 3 }, { x: -4.6, w: 1.18, t: 0.62, b: 0.55, y: -0.02, n: 3.2 }, { x: -7.2, w: 1.22, t: 0.52, b: 0.5, y: -0.04, n: 3 }, { x: -8.6, w: 1.12, t: 0.46, b: 0.46, y: -0.05, n: 2.6 }, { x: -8.9, w: 1.0, t: 0.42, b: 0.42, y: -0.05, n: 2.6 },
  ], hz, { seg: 40, sub: 3 }); gF.add(fus); fus.updateMatrixWorld(true);
  gF.add(loft([{ x: 9.2, w: 0.01, t: 0.01, b: 0.01, y: -0.02 }, { x: 8.7, w: 0.2, t: 0.2, b: 0.2, y: 0 }, { x: 7.4, w: 0.5, t: 0.46, b: 0.42, y: 0.02 }, { x: 6.6, w: 0.6, t: 0.55, b: 0.46, y: 0.04 }], hzD, { seg: 30, sub: 3 })); // radome
  gF.add(cyl(0.012, 0.012, 0.9, MAT.steel, 9.25, -0.02, 0, 'x', 6)); // pitot, rooted in radome tip
  if (!grow) gF.add(skinDecal(fus, [7.2, 3, 0], [0, -1, 0], 0.5, 0.26, MAT.dark)); // M61 muzzle panel flush on nose
  // canopy: one continuous bubble sunk into the skin (no stray boxes), tinted rather than pure black
  const cgl = M(0x1b2a33, { m: 0.55, r: 0.12 });
  gF.add(canopy(grow || def.twoSeat ? 0.5 : 2.15, 5.45, { w: 0.6, h: 0.66, y: 0.6, mat: cgl, frame: false }));
  // dorsal spine + speed brake
  const spine = loft([{ x: 1.0, w: 0.08, t: 0.02, b: 0.0, y: 0.6 }, { x: -0.5, w: 0.55, t: 0.25, b: 0.05, y: 0.62 }, { x: -3.5, w: 0.85, t: 0.2, b: 0.05, y: 0.55 }, { x: -7.5, w: 0.9, t: 0.14, b: 0.05, y: 0.45 }, { x: -8.8, w: 0.7, t: 0.06, b: 0.0, y: 0.4 }], hz, { seg: 24, sub: 3 }); gF.add(spine); spine.updateMatrixWorld(true);
  gF.add(skinDecal(spine, [-4.4, 3, 0], [0, -1, 0], 1.5, 0.8, hzD)); // speed brake panel lies on the spine
  // intakes (rectangular with sloping lip) + LERX
  sign.forEach(s => {
    const sh = loft([{ x: 4.2, w: 0.46, t: 0.55, b: 0.52, y: -0.28, z: s * 1.02, n: 4 }, { x: 3.0, w: 0.52, t: 0.58, b: 0.55, y: -0.26, z: s * 1.05, n: 4 }, { x: 0.5, w: 0.6, t: 0.55, b: 0.52, y: -0.2, z: s * 1.08, n: 3.4 }, { x: -2.0, w: 0.7, t: 0.5, b: 0.5, y: -0.1, z: s * 0.85, n: 3 }], hzL, { seg: 24, sub: 3 }); gF.add(sh);
    gF.add(box(0.06, 0.98, 0.8, MAT.black, 4.17, -0.28, s * 1.03)); // dark intake mouth recessed into the duct (flush with the lip)
    // LERX
    const lx = prism([[5.4, 0.55 * s], [3.9, 0.9 * s], [1.4, 1.78 * s], [0.4, 1.9 * s], [0.4, 0.5 * s]], 0.0, 0.09, hz, 0.025); lx.position.y = -0.03; gF.add(lx);
  });
  sign.forEach(q => gF.add(skinDecal(fus, [6.4, 0.1, q * 3], [0, 0, -q], 0.2, 0.2, MAT.dark))); // nose sensor windows
  gF.add(skinDecal(fus, [0.3, -3, 0], [0, 1, 0], 1.3, 0.6, hzD)); // belly panel
  // --- wings ---
  const gW = mb.part('Wings', 'Straight-ish trapezoid wing with leading-edge extensions (LERX) blending into the fuselage. 11 weapon stations. Hinged tips fold.', [0, 3.5, 0]);
  sign.forEach(s => {
    gW.add(foil({ side: s, x: 0.9, y: -0.12, z: 0.7, rc: 4.5, tc: 1.35, span: 6.1, sweep: 2.1, sweepK: 0.0, th: 0.055, dih: 0.12, camber: 0.012 }, hz));
    // LE flap / TE flaps / aileron lines
    { const wo = { side: s, x: 0.9, y: -0.12, z: 0.7, rc: 4.5, tc: 1.35, span: 6.1, sweep: 2.1, th: 0.055, dih: 0.12 }; gW.add(wingLine(wo, 0.72, 0.08, 0.92, MAT.dark)); gW.add(wingLine(wo, 0.14, 0.08, 0.92, MAT.dark)); gW.add(wingRib(wo, 0.55, 0.72, 1.0, MAT.dark)); }
    // wing fold hinge
    // wingtip rail (AIM-9 / ALQ-218)
    if (grow) { const p = pod(3.6, 0.17, 0x363d42); p.position.set(-1.7, 0.0, s * 6.78); gW.add(p); }
    else { const rl = launcherRail(2.9); rl.position.set(-1.7, 0.0, s * 6.8); gW.add(rl); const aim = missile(2.9, 0.063, 0xd0d3d5, { finSpan: 0.17 }); aim.position.set(-1.7, -0.02, s * 6.8); gW.add(aim); }
  });
  // --- tail group ---
  const gT = mb.part('Tail', 'Twin vertical tails canted outward ~20° and all-moving horizontal stabilators.', [-7, 2.5, 0]);
  sign.forEach(s => {
    gT.add(foil({ side: s, x: -5.2, y: -0.05, z: 0.8, rc: 2.9, tc: 1.0, span: 3.7, sweep: 1.95, th: 0.05, dih: -0.15 }, hz)); // stabilators
    const fnn = vfoil({ x: 0, y: 0, z: 0, rc: 3.5, tc: 1.35, span: 3.1, sweep: 1.7, th: 0.055, cant: s * 0.34, px: -3.6, py: 0.4, pz: s * 0.78 }, hz); gT.add(fnn);
    gT.add(at(sph(0.07, s > 0 ? MAT.navg : MAT.navr), -6.6, 3.3, s * 1.83)); // nav light
  });
  gT.add(cyl(0.06, 0.06, 1.7, MAT.steel, -8.55, -0.5, 0, 'x', 6)); gT.add(at(box(1.0, 0.08, 0.35, MAT.dark), -7.9, -0.52, 0)); // tail hook
  // --- engines / nozzles ---
  const gE = mb.part('Engines (F414 x2)', 'Two F414-GE-400 turbofans, afterburning; large paired exhaust nozzles.', [-10, 0, 0]);
  sign.forEach(s => {
    const ng = nozzle(0.56, 1.6, { petals: 16 }); ng.position.set(-9.9, -0.04, s * 0.54); gE.add(ng); gE.add(cyl(0.44, 0.44, 0.03, MAT.black, -9.7, -0.04, s * 0.54, 'x', 20));
    const ex = loft([{ x: -2, w: 0.62, t: 0.5, b: 0.45, y: 0, z: s * 0.62 }, { x: -5, w: 0.66, t: 0.52, b: 0.48, y: 0, z: s * 0.62 }, { x: -7.6, w: 0.52, t: 0.5, b: 0.5, y: -0.04, z: s * 0.54 }, { x: -8.4, w: 0.55, t: 0.55, b: 0.55, y: -0.04, z: s * 0.54 }], M(0x3d4246, { m: 0.8, r: 0.5 }), { seg: 24 }); gE.add(ex);
    gE.add(at(turbofan(0.5, 2.6), -3.4, -0.0, s * 0.62)); // engine core visible when exploded
  });
    // --- stores & gear ---
  const gS = mb.part(grow ? 'Electronic Attack Pods' : 'Weapons & Stores', grow ? 'ALQ-99 jamming pods under wings/fuselage and ALQ-218 receivers at the wingtips; no gun.' : 'AIM-9 on the wingtip rails, AIM-120s, bombs, drop tanks; M61 20 mm cannon in the nose.', [0, -4, 0]);
  const WO = { x: 0.9, z: 0.7, rc: 4.5, tc: 1.35, span: 6.1, sweep: 2.1 }, wMid = (z, f = 0.45) => { const t = (z - WO.z) / WO.span, ch = WO.rc + (WO.tc - WO.rc) * t; return WO.x - WO.sweep * t - f * ch; };   // chord-wise store position under the wing
  const stations = [[0.2, 2.45], [0.4, 4.35], [0.3, 5.7]];
  sign.forEach(s => {
    // inner pylon: tank or ALQ-99 pod
    const wY = z => -0.12 + 0.12 * (z - 0.7) / 6.1 - 0.03; const p1 = pylon(0.4, 1.8); p1.position.set(wMid(2.45), wY(2.45), s * 2.45); gS.add(p1);
    const t1 = grow ? pod(4.0, 0.3, 0x30363a, true) : fuelTank(4.5, 0.43); t1.position.set(wMid(2.45), wY(2.45) - 0.52, s * 2.45); gS.add(t1);
    const p2 = pylon(0.35, 1.5); p2.position.set(wMid(4.35), wY(4.35), s * 4.35); gS.add(p2);
    const t2 = grow ? pod(3.5, 0.26, 0x30363a, true) : bomb(2.3, 0.2); t2.position.set(wMid(4.35), wY(4.35) - 0.42, s * 4.35); gS.add(t2);
    const p3 = pylon(0.3, 1.2); p3.position.set(wMid(5.7), wY(5.7), s * 5.7); gS.add(p3);
    const m3 = grow ? new THREE.Group() : missile(3.66, 0.09, 0xdfe2e4); m3.position.set(wMid(5.7), wY(5.7) - 0.3, s * 5.7); gS.add(m3);
    // fuselage AIM-120 on intake-side stations
    if (!grow) { const am = missile(3.66, 0.09, 0xdfe2e4); am.position.set(2.0, -0.7, s * 1.3); gS.add(am); } else { const am = pod(2.8, 0.17, 0x363d42); am.position.set(2.0, -0.7, s * 1.3); gS.add(am); }
  });
  { const p = pylon(0.3, 1.8); p.position.set(0.0, -0.5, 0); gS.add(p); const t = grow ? pod(4.0, 0.3, 0x30363a, true) : fuelTank(4.5, 0.43); t.position.set(0.0, -0.88, 0); gS.add(t); }
  const gG = mb.part('Landing Gear & Hook', 'Heavy carrier landing gear: twin-wheel nose gear with launch bar; stressed for 20 ft/s arrested landings.', [0, -4.5, 0]);
  { const n = gearLeg(1.25, { r: 0.3, w: 0.18, twin: true }); n.position.set(4.9, -0.5, 0); gG.add(n); gG.add(at(box(0.7, 0.05, 0.05, MAT.steel), 4.5, -1.5, 0, 0, 0.5)); 
    sign.forEach(s => { const m = gearLeg(1.45, { r: 0.45, w: 0.28, strutR: 0.08 }); m.position.set(-1.9, -0.1, s * 1.45); gG.add(m); }); }
  // pins
  if (grow) { mb.pin('Wingtip ALQ-218 pods', 'Growler: pods at the wingtips (F/A-18 carries AIM-9s there).', [1, -0.02, 6.78], gS); mb.pin('Underwing ALQ-99 pods', 'Large jamming pods on the wing pylons = Electronic Attack.', [0.55, -0.75, 2.45], gS); }
  else { mb.pin('Wingtip AIM-9 rails', 'Standard Super Hornet wingtip missile rails.', [1.0, -0.02, 6.8], gS); mb.pin('Underwing stores', 'Fewer jamming pods than the Growler.', [0.7, -0.55, 4.35], gS); }
  mb.pin('Twin canted tails', 'Twin vertical stabilizers canted outward.', [-5.6, 2.6, 1.9], gT); mb.pin('Square intakes', 'Super Hornet rectangular, angled air intakes (Legacy Hornet intakes are rounded).', [4.3, -0.3, 1.1], gF); mb.pin('Twin engines', 'Two F414 engines.', [-9.2, 0, 0.62], gE);
  mb.pin('LERX', 'Leading edge extensions.', [2.2, 0.15, 1.5], gF);
  return mb.result();
}

// ===================== F-35C LIGHTNING II =====================
export function buildF35(def) {
  const mb = new ModelBuilder(def), hz = navy(0x6c747a, { r: 0.55 }), hzD = navy(0x545b60, { r: 0.6 }), hzL = navy(0x7e868b);
  const gF = mb.part('Fuselage', 'Faceted stealth fuselage with internal weapons bays — no external pylons required for the stealth config.', [0, 0, 0]);
  const fus = loft([
    { x: 7.9, w: 0.02, t: 0.02, b: 0.02, y: -0.02 }, { x: 7.2, w: 0.3, t: 0.26, b: 0.24, y: 0, n: 2.8 }, { x: 5.6, w: 0.62, t: 0.5, b: 0.42, y: 0.08, n: 3 }, { x: 3.6, w: 0.88, t: 0.72, b: 0.5, y: 0.1, n: 3 },
    { x: 1.2, w: 1.06, t: 0.74, b: 0.5, y: 0.08, n: 3.2 }, { x: -1.8, w: 1.08, t: 0.62, b: 0.46, y: 0.02, n: 3.2 }, { x: -4.6, w: 1.02, t: 0.5, b: 0.45, y: 0, n: 3 }, { x: -6.6, w: 0.82, t: 0.44, b: 0.42, y: 0, n: 2.8 }, { x: -7.5, w: 0.7, t: 0.46, b: 0.46, y: 0, n: 2.4 }, { x: -7.6, w: 0.62, t: 0.44, b: 0.44, y: 0 },
  ], hz, { seg: 34, sub: 3 }); gF.add(fus); fus.updateMatrixWorld(true);
  gF.add(canopy(1.4, 5.0, { w: 0.58, h: 0.62, y: 0.6, mat: M(0x1b2a33, { m: 0.55, r: 0.12 }), frame: false })); // single bubble sunk into the skin
  // spine fairing
  gF.add(loft([{ x: 1.2, w: 0.1, t: 0.04, b: 0, y: 0.7 }, { x: -1.0, w: 0.7, t: 0.3, b: 0.1, y: 0.7 }, { x: -4.5, w: 0.75, t: 0.22, b: 0.1, y: 0.55 }, { x: -7.1, w: 0.55, t: 0.08, b: 0.05, y: 0.4 }], hz, { seg: 24, sub: 3 }));
  sign.forEach(s => {
    // DSI cheek bump (diverterless) + intake mouth
    gF.add(loft([{ x: 3.6, w: 0.12, t: 0.15, b: 0.2, y: -0.4, z: s * 0.9, n: 3 }, { x: 2.8, w: 0.42, t: 0.5, b: 0.5, y: -0.35, z: s * 0.98, n: 3 }, { x: 1.0, w: 0.45, t: 0.5, b: 0.5, y: -0.3, z: s * 1.0, n: 3 }, { x: -0.6, w: 0.4, t: 0.45, b: 0.4, y: -0.2, z: s * 0.9 }], hzL, { seg: 22, sub: 3 }));
    gF.add(box(0.06, 0.62, 0.5, MAT.black, 3.58, -0.28, s * 0.98)); // intake mouth recessed in the cheek
    gF.add(skinDecal(fus, [5.0, 0.1, s * 3], [0, 0, -s], 0.28, 0.28, MAT.dark)); // DAS window flush
  });
  gF.add(box(0.5, 0.35, 0.5, MAT.glassTint, 5.6, -0.46, 0)); // EOTS
  gF.add(cyl(0.012, 0.012, 1.0, MAT.steel, 8.4, -0.02, 0, 'x', 6));
  gF.add(skinDecal(fus, [-1.2, -3, 0], [0, 1, 0], 2.2, 1.1, hzD)); // bay door panel on the belly
  gF.add(at(antennaBlade(0.3, 0.3), 0.2, 0.85, 0.2));
  const gW = mb.part('Wings (large, folding tips)', 'F-35C has the largest wing (13.1 m span) with folding wingtips and larger control surfaces for carrier landings.', [0, 3.5, 0]);
  sign.forEach(s => { gW.add(foil({ side: s, x: 0.4, y: -0.1, z: 0.8, rc: 5.4, tc: 1.0, span: 5.8, sweep: 3.8, th: 0.045, dih: 0.1, camber: 0.01 }, hz));
    { const wo = { side: s, x: 0.4, y: -0.1, z: 0.8, rc: 5.4, tc: 1.0, span: 5.8, sweep: 3.8, th: 0.045, dih: 0.1 }; gW.add(wingLine(wo, 0.74, 0.08, 0.95, MAT.dark)); gW.add(wingLine(wo, 0.15, 0.08, 0.95, MAT.dark)); gW.add(wingRib(wo, 0.62, 0.74, 1.0, MAT.dark)); } });
  const gT = mb.part('Tail', 'Twin canted vertical tails and all-moving horizontal tails (larger on C).', [-6, 2.5, 0]);
  sign.forEach(s => { gT.add(foil({ side: s, x: -4.6, y: -0.05, z: 0.9, rc: 3.4, tc: 1.1, span: 2.9, sweep: 2.0, th: 0.045, dih: -0.08 }, hz));
    gT.add(vfoil({ rc: 3.1, tc: 1.3, span: 2.5, sweep: 1.5, th: 0.05, cant: s * 0.5, px: -4.5, py: 0.45, pz: s * 0.85 }, hz)); gT.add(at(sph(0.06, s > 0 ? MAT.navg : MAT.navr), -6.2, 2.45, s * 1.75)); });
  gT.add(cyl(0.05, 0.05, 1.8, MAT.steel, -7.0, -0.46, 0, 'x', 6)); gT.add(at(box(0.5, 0.08, 0.3, MAT.dark), -7.8, -0.48, 0));
  const gE = mb.part('Engine (F135 x1)', 'ONE Pratt & Whitney F135 turbofan — single-engine stealth fighter.', [-9, 0, 0]);
  { const ng = nozzle(0.55, 1.4, { petals: 18, flare: 0.82 }); ng.position.set(-8.9, 0, 0); gE.add(ng); gE.add(cyl(0.44, 0.44, 0.03, MAT.black, -8.7, 0, 0, 'x', 20)); gE.add(at(turbofan(0.62, 3.3), -3.6, 0, 0));
    gE.add(loft([{ x: -1.0, w: 0.7, t: 0.5, b: 0.5 }, { x: -4.5, w: 0.66, t: 0.5, b: 0.5 }, { x: -7.6, w: 0.52, t: 0.42, b: 0.42 }], M(0x3d4246, { m: 0.8, r: 0.5 }), { seg: 24 })); }
  const gB = mb.part('Internal Weapons Bays', 'Stealth config: two bays hold AIM-120s and bombs inside the airframe, so nothing hangs from the wings. (Beast-mode adds external pylons.)', [0, -3, 0]);
  sign.forEach(s => { const m = missile(3.66, 0.09, 0xdfe2e4); m.position.set(-0.4, -0.12, s * 0.55); gB.add(m); const b = bomb(2.2, 0.17); b.position.set(0.9, -0.12, s * 0.3); gB.add(b); });
  const gL = mb.part('Landing Gear', 'Strengthened gear and tailhook for carrier arrested landings.', [0, -4, 0]);
  { const n = gearLeg(1.15, { r: 0.3, w: 0.2, twin: true }); n.position.set(4.1, -0.35, 0); gL.add(n); gL.add(at(box(0.9, 0.05, 0.05, MAT.steel), 3.6, -1.6, 0, 0, 0.5));
    sign.forEach(s => { const m = gearLeg(1.1, { r: 0.42, w: 0.26, strutR: 0.08 }); m.position.set(-1.2, -0.2, s * 1.25); gL.add(m); }); }
  mb.pin('Single engine nozzle', 'Only one engine (Hornet has two).', [-8.4, 0, 0], gE); mb.pin('Large wing / fold tips', 'Biggest wing of the F-35 family for carrier approach speed.', [-1.5, 0, 5.0], gW);
  mb.pin('DSI intake', 'Diverterless supersonic inlet — no splitter plate.', [2.9, -0.3, 1.0], gF); mb.pin('Canted twin tails', 'Slanted twin verticals.', [-5.4, 2.2, 1.5], gT); mb.pin('Faceted stealth shape', 'Edge alignment for low RCS.', [5.5, 0.3, 0], gF);
  return mb.result();
}

// ===================== E-2D ADVANCED HAWKEYE =====================
export function buildE2(def) {
  const mb = new ModelBuilder(def), hz = navy(0x848c92), hzD = navy(0x676f75), hzL = navy(0xa1a8ad);
  const gF = mb.part('Fuselage', 'Round fuselage with a nose radome and an in-flight refueling probe (E-2D).', [0, 0, 0]);
  const fus = loft([{ x: 8.9, w: 0.04, t: 0.04, b: 0.04, y: 0.2 }, { x: 8.2, w: 0.5, t: 0.48, b: 0.42, y: 0.25 }, { x: 6.6, w: 1.0, t: 0.95, b: 0.85, y: 0.25 }, { x: 5.0, w: 1.22, t: 1.15, b: 1.0, y: 0.28 }, { x: 2.0, w: 1.3, t: 1.2, b: 1.05, y: 0.28 }, { x: -2.0, w: 1.28, t: 1.15, b: 1.0, y: 0.28 }, { x: -5.0, w: 1.0, t: 0.9, b: 0.8, y: 0.34 }, { x: -7.2, w: 0.55, t: 0.5, b: 0.45, y: 0.5 }, { x: -8.7, w: 0.2, t: 0.18, b: 0.18, y: 0.7 }], hz, { seg: 36, sub: 3 }); gF.add(fus); fus.updateMatrixWorld(true);
  gF.add(loft([{ x: 9.0, w: 0.03, t: 0.03, b: 0.03, y: 0.2 }, { x: 8.4, w: 0.46, t: 0.44, b: 0.4, y: 0.25 }, { x: 7.3, w: 0.8, t: 0.78, b: 0.7, y: 0.25 }], hzD, { seg: 28, sub: 3 }));
  gF.add(probe(1.3, 0.03)); gF.children[gF.children.length - 1].position.set(7.4, 0.95, 0); // probe
  // cockpit glass and cabin windows are decals hugging the skin (no separate canopy shape)
  gF.add(skinDecal(fus, [6.5, 4, 0], [0, -1, 0], 0.7, 0.8, MAT.glass)); gF.add(skinDecal(fus, [5.7, 4, 0], [0, -1, 0], 0.9, 0.8, MAT.glass));
  sign.forEach(s => {
    gF.add(skinDecal(fus, [6.2, 0.75, s * 4], [0, 0, -s], 0.9, 0.34, MAT.glass)); gF.add(skinDecal(fus, [5.1, 0.8, s * 4], [0, 0, -s], 0.8, 0.34, MAT.glass));
    gF.add(skinDecal(fus, [3.3, 0.6, s * 4], [0, 0, -s], 0.5, 0.45, MAT.dark)); gF.add(skinDecal(fus, [-3.0, 0.6, s * 4], [0, 0, -s], 1.2, 1.3, hzD));
    for (let k = 0; k < 3; k++) gF.add(skinDecal(fus, [-1.6 + k * 0.55, 0.6, s * 4], [0, 0, -s], 0.2, 0.26, MAT.glass));
  });
  gF.add(at(antennaBlade(0.5, 0.45), 4.2, 1.38, 0)); gF.add(at(antennaBlade(0.45, 0.4), -3.5, 1.15, 0.0));
  const gR = mb.part('Rotodome (AN/APY-9)', 'The 24-foot rotating radome on pylons — the biggest tell. Provides 360° airborne early warning.', [0, 5, 0]);
  const dome = new THREE.Group(); const dm = navy(0xb4bac0, { r: 0.7, m: 0.05, bump: 0.1 });
  { const pr = [[0, -0.36], [2.4, -0.36], [3.1, -0.32], [3.5, -0.2], [3.64, -0.07], [3.66, 0], [3.64, 0.07], [3.5, 0.2], [3.1, 0.32], [2.4, 0.36], [0, 0.36]].map(([r, y]) => new THREE.Vector2(r, y)); const dg = new THREE.LatheGeometry(pr, 72); const dmm = dm.clone(); dmm.side = THREE.DoubleSide; dome.add(new THREE.Mesh(dg, dmm)); dome.add(cyl(0.9, 0.9, 0.3, hzD, 0, -0.45, 0, 'y', 24)); }   // slim, smooth-edged lens-shaped rotodome
  dome.position.set(-0.3, 3.5, 0); gR.add(dome); mb.spin(dome, 'y', 1.2);
  [[1.9], [-2.2]].forEach(([x]) => { gR.add(at(frustum(1.7, 0.36, 1.1, 0.3, 1.85, hz), x, 1.3, 0)); }); gR.add(at(box(2.8, 0.5, 0.35, hz), -0.15, 1.5, 0));
  const gW = mb.part('Wings & Turboprops', 'High straight wing with two T56 turboprops each driving an 8-bladed composite propeller; wings fold for deck handling.', [0, 4, 0]);
  sign.forEach(s => { gW.add(foil({ side: s, x: 3.8, y: 1.15, z: 0.8, rc: 3.7, tc: 1.9, span: 11.5, sweep: 0.4, th: 0.12, dih: 0.3 }, hz)); { const wo = { side: s, x: 3.8, y: 1.15, z: 0.8, rc: 3.7, tc: 1.9, span: 11.5, sweep: 0.4, th: 0.12, dih: 0.3 }; gW.add(wingLine(wo, 0.74, 0.1, 0.95, MAT.dark)); gW.add(wingRib(wo, 0.6, 0.74, 1.0, MAT.dark)); }
    const nac = loft([{ x: 6.1, w: 0.05, t: 0.05, b: 0.05 }, { x: 5.6, w: 0.5, t: 0.5, b: 0.5 }, { x: 4.4, w: 0.68, t: 0.72, b: 0.68 }, { x: 0.5, w: 0.7, t: 0.7, b: 0.78 }, { x: -2.0, w: 0.62, t: 0.6, b: 0.7 }, { x: -3.4, w: 0.22, t: 0.22, b: 0.22 }], hz, { seg: 28, sub: 3 }); nac.position.set(0, 0.78, s * 3.9); gW.add(nac);
    const pr = propeller(2.1, 8, { chord: 0.3, scim: 0.1 }); pr.position.set(6.2, 0.78, s * 3.9); gW.add(pr); mb.spin(pr, 'x', 22);
    gW.add(cyl(0.08, 0.08, 1.4, MAT.burnt, -2.0, 0.55, s * 4.4, 'x', 8)); });
  const gT = mb.part('Four-Fin Tail', 'Horizontal stabilizer with FOUR vertical fins — two inboard, two outboard. Unique among Navy aircraft.', [-6, 3, 0]);
  sign.forEach(s => { gT.add(foil({ side: s, x: -5.4, y: 0.95, z: 0, rc: 2.9, tc: 1.8, span: 5.0, sweep: 0.2, th: 0.1, dih: 0.0 }, hz));
    [[1.75, 3.3, 1.6], [4.85, 2.6, 1.3]].forEach(([z, h, ch], k) => gT.add(vfoil({ rc: 2.8, tc: ch, span: h, sweep: 1.5, th: 0.09, px: -5.4, py: 1.0, pz: s * z }, hz)));
    gT.add(at(sph(0.07, s > 0 ? MAT.navg : MAT.navr), -7.0, 3.6, s * 4.85)); });
  gT.add(cyl(0.06, 0.06, 1.8, MAT.steel, -7.6, 0.1, 0, 'x', 6)); gT.add(at(box(0.5, 0.08, 0.35, MAT.dark), -8.4, 0.08, 0));
  const gG = mb.part('Landing Gear', 'Tricycle gear: twin-wheel nose leg with catapult launch bar; mains retract into the nacelles.', [0, -4, 0]);
  { const n = gearLeg(1.5, { r: 0.3, w: 0.18, twin: true }); n.position.set(5.0, -0.7, 0); gG.add(n); sign.forEach(s => { const m = gearLeg(1.4, { r: 0.46, w: 0.3, twin: true, strutR: 0.08 }); m.position.set(0.2, 0.1, s * 3.9); gG.add(m); }); }
  mb.pin('Rotodome', '24-ft rotating radar dome.', [-0.3, 4.0, 0], gR); mb.pin('4 vertical fins', 'Four vertical stabilizers.', [-6.5, 3.5, 4.8], gT); mb.pin('8-blade props ×2', 'Two turboprops (twin-engine).', [6.2, 0.78, 3.9], gW); mb.pin('Refueling probe', 'Added on E-2D for in-flight refueling.', [8.6, 1.05, 0], gF);
  return mb.result();
}

// ===================== P-8A POSEIDON / E-6B MERCURY =====================
export function buildAirliner(def) {
  const e6 = def.id === 'e6b', mb = new ModelBuilder(def), wh = SK(0xe9ecee, { tex: 'panel', r: 0.4, m: 0.15, bump: 0.12 }), gr = navy(0xa6adb2, { r: 0.45 }), gd = navy(0x7a8288);
  const L = e6 ? 46.6 : 39.5, h = L / 2, R = 1.9, bodyM = e6 ? wh : gr;
  const gF = mb.part('Fuselage', e6 ? 'Boeing 707 derivative (E-6B): long narrow fuselage with few windows, extra antennas along the spine and belly.' : 'Boeing 737-800 derivative: long narrow fuselage with only a few windows, a radome nose and a belly ISR/ASW radome.', [0, 0, 0]);
  const fus = loft([
    { x: h, w: 0.05, t: 0.05, b: 0.05, y: -0.340 }, { x: h - 0.25, w: 0.496, t: 0.496, b: 0.496, y: -0.317 }, { x: h - 0.7, w: 0.817, t: 0.817, b: 0.817, y: -0.277 }, { x: h - 1.4, w: 1.126, t: 1.126, b: 1.126, y: -0.221 }, { x: h - 2.3, w: 1.392, t: 1.392, b: 1.392, y: -0.157 }, { x: h - 3.4, w: 1.614, t: 1.614, b: 1.614, y: -0.095 }, { x: h - 4.6, w: 1.772, t: 1.772, b: 1.772, y: -0.044 }, { x: h - 5.9, w: 1.869, t: 1.869, b: 1.869, y: -0.011 }, { x: h - 7.2, w: 1.900, t: 1.900, b: 1.900, y: -0.000 }, { x: h - 9.5, w: R, t: R, b: R },
    { x: -h + 14, w: R, t: R, b: R }, { x: -h + 8, w: R * 0.93, t: R * 0.93, b: R * 0.86, y: 0.15 }, { x: -h + 4.2, w: R * 0.62, t: R * 0.62, b: R * 0.55, y: 0.5 }, { x: -h + 1.2, w: R * 0.28, t: R * 0.28, b: R * 0.26, y: 0.85 }, { x: -h, w: 0.1, t: 0.1, b: 0.1, y: 1.0 },
  ], bodyM, { seg: 48, sub: 4, uvLen: 4 }); gF.add(fus); fus.updateMatrixWorld(true);
  const _ray = new THREE.Raycaster(), decal = (x, y, sd, w, hh, mat) => { _ray.set(new THREE.Vector3(x, y, sd * 6), new THREE.Vector3(0, 0, -sd)); const ht = _ray.intersectObject(fus)[0]; if (!ht) return new THREE.Group(); const n = ht.face.normal.clone(); const b = box(w, hh, 0.02, mat); b.position.copy(ht.point).addScaledVector(n, 0.004); const xa = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize(), ya = new THREE.Vector3().crossVectors(n, xa); b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa, ya, n)); return b; };  // window decals follow the skin
  sign.forEach(s => { gF.add(decal(h - 3.9, 0.85, s, 1.0, 0.34, MAT.glass)); gF.add(decal(h - 2.7, 0.85, s, 0.8, 0.34, MAT.glass)); gF.add(decal(h - 1.7, 0.8, s, 0.45, 0.3, MAT.glass)); });
  sign.forEach(s => { for (let k = 0; k < (e6 ? 4 : 2); k++) gF.add(decal(h - 8 + k * (e6 ? 0.66 : 2), 0.6, s, 0.26, 0.33, MAT.glass)); gF.add(skinPatch(fus, h - 11.6, h - 10.4, -0.9, 1.1, s, M(0x8a9298, { r: 0.6 }))); gF.add(skinPatch(fus, -h + 10.6, -h + 11.4, -0.75, 0.95, s, M(0x8a9298, { r: 0.6 }))); });
  gF.add(box(2.4, 0.06, 0.7, MAT.dark, 0, -R - 0.02, 0)); gF.add(seam(3, 0, -R, 0.8)); gF.add(at(antennaBlade(0.5, 0.6), h - 7, R, 0));
  if (!e6) { gF.add(loft([{ x: 0.8, w: 0.1, t: 0.1, b: 0.1, y: -R }, { x: -0.8, w: 0.7, t: 0.35, b: 0.7, y: -R - 0.1 }, { x: -4.2, w: 0.7, t: 0.35, b: 0.7, y: -R - 0.1 }, { x: -5.8, w: 0.12, t: 0.1, b: 0.1, y: -R }], navy(0x636b71), { seg: 20, sub: 3 })); // ventral radome
    gF.add(loft([{ x: h - 8.5, w: 0.1, t: 0.02, b: 0, y: R }, { x: h - 10, w: 0.5, t: 0.22, b: 0, y: R }, { x: h - 13, w: 0.5, t: 0.2, b: 0, y: R }, { x: h - 14.5, w: 0.1, t: 0.02, b: 0, y: R }], bodyM, { seg: 16 })); // refuel receptacle
    for (let i = 0; i < 6; i++) gF.add(cyl(0.1, 0.1, 0.06, MAT.dark, -8 - i * 0.35, -R - 0.02, 0.5, 'y', 8));  // sonobuoy launchers
    sign.forEach(s => gF.add(at(box(0.6, 0.3, 0.03, MAT.dark), -h + 9, 0.8, s * 1.7))); }
  else { gF.add(loft([{ x: 10, w: 0.1, t: 0.02, y: R }, { x: 8, w: 0.55, t: 0.5, y: R }, { x: 0, w: 0.5, t: 0.42, y: R }, { x: -5.5, w: 0.1, t: 0.02, y: R }], wh, { seg: 18, sub: 3 })); // dorsal canoe fairing
    [[-6, 0.85, 0.7], [2, 1.0, 0.8], [12, 0.7, 0.6], [-12, 0.7, 0.6]].forEach(([x, hh, ln]) => gF.add(at(antennaBlade(hh, ln, wh), x - ln * 0.4, R - 0.08, 0)));   // swept blade antennas (VHF/UHF/SATCOM) rooted in the skin
    gF.add(loft([{ x: -h + 6, w: 0.7, t: 0.3, y: -R + 0.2 }, { x: -h + 8, w: 0.7, t: 0.3, y: -R + 0.2 }, { x: -h + 9.5, w: 0.1, t: 0.1, y: -R + 0.2 }], wh, { seg: 12 })); gF.add(sph(0.5, MAT.dark, -h + 2.5, R * 0.52, 0)); }
  // wings
  const gW = mb.part('Swept Wing', e6 ? 'Swept 35° wing carrying FOUR engines.' : 'Swept wing with raked wingtips and two underwing engines; weapons pylons.', [0, 5, 0]);
  const wx = e6 ? 6.5 : 3.0, wy = -1.4, sp = e6 ? 20.5 : 17.2, rc = e6 ? 9.4 : 7.2, swp = e6 ? 13.5 : 8.8, dih = e6 ? 0.9 : 0.7;
  sign.forEach(s => { gF.add(at(box(8, 0.5, 2.2, bodyM), wx - 3, -R * 0.78, s * 1.4)); // belly fairing / wing-body fairing
    gW.add(foil({ side: s, x: wx, y: wy, z: 1.5, rc, tc: e6 ? 2.0 : 1.6, span: sp, sweep: swp, th: 0.095, dih, camber: 0.012 }, bodyM));
    if (!e6) gW.add(foil({ side: s, x: wx - swp - 1.6, y: wy + dih + 0.04, z: 1.5 + sp, rc: 1.6, tc: 0.45, span: 2.4, sweep: 3.9, th: 0.07, dih: 0.5, camber: 0.0 }, bodyM));
    { const wo = { side: s, x: wx, y: wy, z: 1.5, rc, tc: e6 ? 2.0 : 1.6, span: sp, sweep: swp, th: 0.095, dih }; gW.add(wingLine(wo, 0.72, 0.08, 0.92, MAT.dark, 0.05)); gW.add(wingLine(wo, 0.14, 0.08, 0.92, MAT.dark, 0.05)); gW.add(wingRib(wo, 0.55, 0.72, 1.0, MAT.dark, 0.05)); }
    gW.add(at(light(s > 0 ? 'g' : 'r', 0.1), e6 ? wx - swp - 2.1 : wx - swp - 5.75, wy + dih + (e6 ? 0.1 : 0.55), s * (sp + 1.5 + (e6 ? 0 : 2.4))));
  });
  const gE = mb.part(e6 ? 'Engines (CFM56 x4)' : 'Engines (CFM56 x2)', e6 ? 'FOUR turbofans — E-6B has four engines.' : 'TWO turbofans — P-8A has two engines.', [0, -3, 0]);
  const ez = e6 ? [5.4, 11.6] : [5.9], wyAt = z => wy + dih * (z - 1.5) / sp, exAt = z => wx - swp * (z - 1.5) / sp;
  ez.forEach(z => sign.forEach(s => { const t = cfm56(e6 ? 0.88 : 1.0, gr); t.position.set(exAt(z) + 2.7, wyAt(z) - 1.35, s * z); gE.add(t); })); // CFM56 on a swept pylon blended into the wing
  const gT = mb.part('Tail', e6 ? 'Conventional swept tail; large fin with dorsal fillet.' : 'Conventional swept tail (737-style).', [-8, 3, 0]);
  gT.add(vfoil({ rc: e6 ? 8.6 : 7.6, tc: e6 ? 2.6 : 2.6, span: e6 ? 8.2 : 7.0, sweep: e6 ? 6.6 : 5.6, th: 0.1, px: -h + 11.2, py: R * 0.55 }, bodyM)); gT.add(at(box(2.6, 0.5, 0.2, bodyM), -h + 10, R + 0.6, 0));
  gT.add(at(light('w', 0.08), -h + 4.0, R * 0.55 + (e6 ? 8.1 : 6.9), 0)); gT.add(at(box(2.3, 0.04, 0.04, MAT.dark), -h + 3.2, R * 0.55 + 3.5, 0.0));
  sign.forEach(s => gT.add(foil({ side: s, x: -h + 8.2, y: 0.75, z: 0.5, rc: 4.6, tc: 1.3, span: e6 ? 7.2 : 6.2, sweep: 3.7, th: 0.09, dih: 0.5 }, bodyM)));
  if (e6) { const gA = mb.part('Trailing-wire Antenna', 'VLF trailing-wire antenna reeled out behind the aircraft in the orbit to talk to submerged SSBNs (TACAMO).', [-8, 0, 0]); { const P0 = new THREE.Vector3(-h + 6.5, -R + 0.05, 0), P1 = new THREE.Vector3(-h - 22, -R - 3.2, 0), d = P1.clone().sub(P0), len = d.length(), ang = Math.atan2(d.y, d.x);
      const reel = box(1.6, 0.35, 0.7, MAT.dark, -h + 6.5, -R + 0.1, 0); gA.add(reel);                                   // reel housing bolted to the belly
      const wire = new THREE.Group(); wire.add(cyl(0.02, 0.02, len, MAT.dark, 0, 0, 0, 'x', 4)); wire.position.copy(P0).addScaledVector(d, 0.5); wire.rotation.z = ang; gA.add(wire);   // wire runs from the reel
      const dr = new THREE.Group(); dr.add(cyl(0.16, 0.16, 0.8, MAT.steel, 0, 0, 0, 'x', 10)); dr.position.copy(P1); dr.rotation.z = ang; gA.add(dr); }  // weighted drogue at the end
    }
  else { const gS = mb.part('Weapons Bay & Sonobuoys', 'Internal weapons bay (Mk 54 torpedoes, Harpoon) + sonobuoy launchers; 5 underwing hardpoints.', [0, -5, 0]);
    gS.add(box(5.5, 0.1, 1.5, MAT.dark, 4, -R + 0.05, 0)); for (let i = 0; i < 3; i++) { const t = bomb(2.8, 0.16, 0x3f4a3c); t.position.set(3.2 + i * 0.3, -R + 0.5, (i - 1) * 0.5); gS.add(t); }
    sign.forEach(s => { const hp = pylon(0.5, 1.8); hp.position.set(exAt(9.5) + 0.5, wyAt(9.5) - 0.08, s * 9.5); gS.add(hp); const m = missile(3.8, 0.17, 0x3b4249); m.position.set(exAt(9.5) + 0.5, wyAt(9.5) - 0.65, s * 9.5); gS.add(m); }); }
  const gG = mb.part('Landing Gear', 'Retractable tricycle gear: twin-wheel nose leg and two-wheel (P-8) or four-wheel (E-6B) main bogies.', [0, -4, 0]);
  { const n = gearLeg(2.0, { r: 0.45, w: 0.28, twin: true }); n.position.set(h - 6.6, -R + 1.1, 0); gG.add(n); sign.forEach(s => { const m = gearLeg(2.3, { r: 0.55, w: 0.3, twin: true, bogie: e6 ? 2 : 0, strutR: 0.1 }); m.position.set(wx - 3.2, -R + 0.3, s * 3.0); gG.add(m); }); }
  mb.pin(e6 ? 'Four engines' : 'Two engines', e6 ? 'E-6B: 4 engines vs P-8: 2 engines.' : 'P-8A: 2 engines (E-6: 4).', [exAt(5.9) + 3.2, wyAt(5.9) - 1.35, 5.9], gE);
  mb.pin('Raked wingtips', e6 ? 'Not on E-6B.' : 'P-8A has raked wingtips.', [wx - swp - 3.0, wy + dih + 0.4, sp + 3.0], gW);
  mb.pin(e6 ? 'Antenna array on spine' : 'Belly radome', e6 ? 'Blade antennas and satcom fairing.' : 'AN/APY-10 radar / sonobuoy ports.', [e6 ? 4 : -2.5, e6 ? R + 0.3 : -R - 0.4, 0], gF);
  return mb.result();
}

// ===================== MH-60R / MH-60S SEAHAWK =====================
export function buildSeahawk(def) {
  const R = def.id === 'mh60r', mb = new ModelBuilder(def), hz = navy(R ? 0x6a7278 : 0x7e868c, { r: 0.55, bump: 0.12 }), hzD = navy(0x4c5359);
  const gF = mb.part('Fuselage', 'Single-main-rotor utility helicopter airframe; tail pylon folds for ship stowage.', [0, 0, 0]);
  const fus = loft([{ x: 4.9, w: 0.05, t: 0.05, b: 0.05, y: 0.35 }, { x: 4.5, w: 0.5, t: 0.5, b: 0.4, y: 0.45 }, { x: 3.4, w: 1.0, t: 0.95, b: 0.78, y: 0.62 }, { x: 1.6, w: 1.18, t: 1.0, b: 0.8, y: 0.72 }, { x: -0.6, w: 1.2, t: 1.0, b: 0.8, y: 0.72 }, { x: -2.4, w: 1.05, t: 0.9, b: 0.65, y: 0.78 }, { x: -3.8, w: 0.55, t: 0.55, b: 0.4, y: 0.95 }], hz, { seg: 36, sub: 3 }); gF.add(fus);
  sign.forEach(s => { gF.add(skinDecal(fus, [3.55, 3, s * 0.42], [0, -1, 0], 0.75, 0.55, MAT.glass)); gF.add(skinDecal(fus, [2.6, 3, s * 0.5], [0, -1, 0], 0.5, 0.5, MAT.glass)); gF.add(skinDecal(fus, [3.3, 0.95, s * 4], [0, 0, -s], 0.9, 0.55, MAT.glass)); gF.add(skinDecal(fus, [1.9, 0.98, s * 4], [0, 0, -s], 1.0, 0.7, MAT.glass)); gF.add(skinDecal(fus, [-0.7, 0.8, s * 4], [0, 0, -s], 1.5, 0.95, hzD)); gF.add(skinDecal(fus, [2.6, 0.85, s * 4], [0, 0, -s], 0.05, 0.85, MAT.dark)); });
  // engine cowlings + IRSS exhausts
  const gE = mb.part('Engines & Cowlings', 'Two T700-GE-401C turboshafts on the cabin roof.', [0, 3, 0]);
  sign.forEach(s => { gE.add(loft([{ x: 2.0, w: 0.1, t: 0.1, b: 0.1, y: 1.85, z: s * 0.4 }, { x: 1.2, w: 0.34, t: 0.34, b: 0.2, y: 1.8, z: s * 0.42 }, { x: -1.4, w: 0.36, t: 0.36, b: 0.22, y: 1.78, z: s * 0.44 }, { x: -2.4, w: 0.22, t: 0.22, b: 0.14, y: 1.7, z: s * 0.46 }], hz, { seg: 20 })); gE.add(cyl(0.11, 0.14, 0.45, MAT.burnt, -2.6, 1.7, s * 0.56, 'x', 12)); });
  gE.add(box(2.8, 0.1, 0.9, hz, -0.3, 1.63, 0)); gE.add(cyl(0.2, 0.28, 0.6, hzD, 0.3, 1.9, 0, 'y', 14));
  const gT = mb.part('Tail', 'Tail boom, pylon, canted tail rotor, stabilator.', [-5, 2, 0]);
  gT.add(loft([{ x: -3.6, w: 0.55, t: 0.5, b: 0.4, y: 0.95 }, { x: -6.0, w: 0.34, t: 0.34, b: 0.28, y: 1.05 }, { x: -8.6, w: 0.2, t: 0.26, b: 0.2, y: 1.2 }, { x: -9.5, w: 0.14, t: 0.22, b: 0.14, y: 1.35 }], hz, { seg: 20, sub: 3 }));
  gT.add(vfoil({ rc: 2.4, tc: 1.1, span: 2.6, sweep: 1.1, th: 0.09, px: -7.6, py: 1.2, cant: 0 }, hz)); gT.add(at(box(0.8, 0.5, 0.28, hz), -9.0, 2.5, 0.0));
  sign.forEach(s => gT.add(foil({ side: s, x: -8.7, y: 1.2, z: 0.1, rc: 1.2, tc: 0.9, span: 1.9, sweep: 0.0, th: 0.09 }, hz)));
  const trp = rotorHub(4, 1.45, 0.24, { root: 0.2, hubR: 0.14, hubH: 0.22, pitch: 0.2 }); const tr = new THREE.Group(); tr.add(trp); tr.rotation.x = Math.PI / 2; tr.position.set(-9.45, 3.2, -0.42); gT.add(tr); mb.spin(tr, 'y', 38);
  gT.add(cyl(0.07, 0.07, 0.6, MAT.steel, -9.4, 3.2, -0.18, 'z', 8)); gT.add(at(box(0.3, 0.05, 0.2, MAT.navr), -9.9, 3.6, 0)); gT.add(at(light('w', 0.06), -9.9, 3.85, 0));
  const gR = mb.part('Main Rotor', 'Four-bladed articulated rotor (16.4 m diameter); blades fold for stowage.', [0, 5, 0]);
  const rt = rotorHub(4, 8.2, 0.52, { root: 0.8, hubR: 0.42, hubH: 0.5, pitch: 0.06, droop: 0.04 }); const rtg = new THREE.Group(); rtg.add(rt); rtg.position.set(0.3, 3.0, 0); gR.add(rtg); mb.spin(rtg, 'y', 14); gR.add(cyl(0.22, 0.34, 1.2, hzD, 0.3, 2.35, 0, 'y', 14));
  const gS = mb.part(R ? 'Sensors (Romeo)' : 'Sensors / Doors (Sierra)', R ? 'APS-147 multi-mode radar sphere (upturned), ALFS dipping sonar, sonobuoy launcher on the port side.' : 'FLIR turret sphere (downturned), cabin sliding doors, door guns; Hellfire/rockets on side stubs.', [4, -1, 0]);
  if (R) { gS.add(loft([{ x: 5.3, w: 0.05, t: 0.05, b: 0.05, y: 0.15 }, { x: 4.9, w: 0.5, t: 0.45, b: 0.5, y: 0.2 }, { x: 4.2, w: 0.7, t: 0.55, b: 0.62, y: 0.15 }], navy(0x3a4147), { seg: 22 })); gS.add(at(sph(0.38, MAT.dark), 4.9, -0.22, 0.0)); [0, 1, 2, 3].forEach(i => gS.add(cyl(0.1, 0.1, 0.8, MAT.dark, 0.6 - i * 0.34, 0.2, -1.17, 'y', 8)));
    gS.add(at(box(1.0, 0.5, 0.3, MAT.dark), 0.6, 0.4, -1.22)); const ft = pod(3.2, 0.22, 0x3b4247); ft.position.set(0.3, -0.2, 1.4); gS.add(ft); gS.add(box(1.0, 0.34, 0.5, hzD, 0.3, 0.02, 1.25)); }
  else { gS.add(sph(0.42, M(0x23292d, { m: 0.6, r: 0.3 }), 4.9, -0.12, 0)); gS.add(box(0.32, 0.3, 0.32, hzD, 4.6, 0.12, 0)); sign.forEach(s => { gS.add(box(1.3, 0.2, 1.4, hzD, 0.6, 0.34, s * 1.5));   // ESSS stub wing, rooted in the fuselage side
      [1.38, 1.86].forEach(z => { gS.add(box(0.5, 0.14, 0.07, MAT.steel, 0.65, 0.2, s * z)); const m = missile(1.8, 0.085, 0x3b4249); m.position.set(0.65, 0.1, s * z); gS.add(m); }); });
    gS.add(skinDecal(fus, [0.3, 0.95, 4], [0, 0, -1], 1.7, 1.2, M(0x6a7076))); gS.add(box(0.07, 0.35, 0.07, MAT.dark, 0.9, 0.9, 1.3)); gS.add(cyl(0.05, 0.05, 1.0, MAT.dark, 0.9, 1.08, 1.4, 'x', 6)); }
  const gG = mb.part('Landing Gear', R ? 'Main wheels forward + tail wheel MOVED FORWARD (Romeo) — closer to the cabin, for CRUDES-type carrier/small-deck landings.' : 'Main wheels + tail wheel far aft near the tail rotor (Sierra).', [0, -3, 0]);
  sign.forEach(s => { const m = gearLeg(1.0, { r: 0.33, w: 0.22, strutR: 0.07 }); m.position.set(-1.4, 0.2, s * 1.0); m.rotation.z = 0; gG.add(m); gG.add(cyl(0.05, 0.05, 1.0, MAT.steel, -1.1, -0.1, s * 0.8, 'x', 6)); });
  const tx = R ? -5.2 : -8.6; { const tw = gearLeg(1.0, { r: 0.2, w: 0.14, strutR: 0.05 }); tw.position.set(tx, 0.85, 0); gG.add(tw); }
  mb.pin(R ? 'Tail wheel: forward' : 'Tail wheel: aft', R ? 'Romeo: tail wheel sits well forward of the tail rotor.' : 'Sierra: tail wheel near the tail pylon.', [tx, -0.1, 0], gG);
  mb.pin(R ? 'Upturned radar sphere' : 'Downturned sensor sphere', R ? 'Romeo: sphere on the nose, upturned.' : 'Sierra: smaller FLIR sphere hanging below, downturned.', [4.9, R ? 0.2 : -0.12, 0], gS);
  mb.pin('Main rotor', '4-blade main rotor.', [0.3, 3.0, 0], gR);
  return mb.result();
}

// ===================== MV-22B / CMV-22B OSPREY =====================
export function buildOsprey(def) {
  const cmv = def.id === 'cmv22', mb = new ModelBuilder(def), hz = navy(cmv ? 0x80888e : 0x5c6450, { r: 0.55, bump: 0.15 }), hzD = navy(cmv ? 0x5f676d : 0x434a39);
  const gF = mb.part('Fuselage', 'Cargo fuselage with rear loading ramp; ' + (cmv ? 'CMV-22B adds extra fuel sponsons and a high-frequency (HF) antenna for long over-water carrier delivery.' : 'seats 24 troops.'), [0, 0, 0]);
  const fus = loft([{ x: 9.0, w: 0.05, t: 0.05, b: 0.05, y: 0.1 }, { x: 8.4, w: 0.55, t: 0.55, b: 0.45, y: 0.2 }, { x: 7.0, w: 1.0, t: 0.95, b: 0.8, y: 0.38 }, { x: 5.4, w: 1.25, t: 1.1, b: 0.95, y: 0.42, n: 2.4 }, { x: 2.0, w: 1.35, t: 1.18, b: 1.0, y: 0.45, n: 2.6 }, { x: -3.0, w: 1.35, t: 1.12, b: 0.95, y: 0.45, n: 2.6 }, { x: -6.5, w: 1.15, t: 0.9, b: 0.8, y: 0.62, n: 2.5 }, { x: -8.4, w: 0.82, t: 0.62, b: 0.5, y: 0.9, n: 2.4 }, { x: -9.1, w: 0.7, t: 0.45, b: 0.35, y: 1.0, n: 3 }], hz, { seg: 34, sub: 3 }); gF.add(fus);
  sign.forEach(s => { gF.add(skinDecal(fus, [7.3, 4, s * 0.3], [0, -1, 0], 0.7, 0.5, MAT.glass)); gF.add(skinDecal(fus, [6.4, 4, s * 0.45], [0, -1, 0], 0.7, 0.5, MAT.glass)); gF.add(skinDecal(fus, [6.4, 0.7, s * 4], [0, 0, -s], 1.2, 0.55, MAT.glass)); gF.add(skinDecal(fus, [4.5, 0.82, s * 4], [0, 0, -s], 0.8, 0.42, MAT.glass)); gF.add(skinDecal(fus, [0, 0.45, s * 4], [0, 0, -s], 2.6, 1.6, hzD)); [1.8, 0, -1.8].forEach(x => gF.add(skinDecal(fus, [x, 0.85, s * 4], [0, 0, -s], 0.3, 0.3, MAT.glass))); });
  gF.add(box(0.6, 0.45, 0.8, MAT.dark, 8.2, 0.1, 0)); gF.add(sph(0.28, MAT.glassTint, 8.3, -0.18, 0)); gF.add(at(antennaBlade(0.45, 0.4), 3.0, 1.62, 0)); gF.add(at(antennaBlade(0.4, 0.4), -3.5, 1.5, 0));
  { const rp = box(1.9, 0.12, 1.3, hzD); rp.position.set(-8.9, 0.42, 0); rp.rotation.z = -0.3; gF.add(rp); } // raised rear ramp, flush with the tail underside
  sign.forEach(s => { gF.add(loft([{ x: 4.0, w: 0.1, t: 0.1, b: 0.1, y: -0.5, z: s * 1.4 }, { x: 3.0, w: 0.5, t: 0.45, b: 0.5, y: -0.55, z: s * 1.52 }, { x: -1.5, w: 0.52, t: 0.5, b: 0.5, y: -0.55, z: s * 1.52 }, { x: -3.5, w: 0.3, t: 0.3, b: 0.3, y: -0.5, z: s * 1.45 }], cmv ? navy(0x70787e) : hz, { seg: 22, sub: 3 })); });
  if (cmv) { sign.forEach(s => gF.add(loft([{ x: 3.4, w: 0.1, t: 0.1, b: 0.1, y: -0.2, z: s * 1.9 }, { x: 2.0, w: 0.4, t: 0.4, b: 0.4, y: -0.2, z: s * 1.95 }, { x: -1.8, w: 0.4, t: 0.4, b: 0.4, y: -0.2, z: s * 1.95 }, { x: -3.2, w: 0.1, t: 0.1, b: 0.1, y: -0.2, z: s * 1.9 }], navy(0x70787e), { seg: 18 }))); gF.add(cyl(0.02, 0.02, 4, MAT.dark, -2.5, 1.72, 0, 'x', 4)); gF.add(at(box(0.1, 0.2, 0.1, MAT.steel), -0.6, 1.62, 0)); gF.add(at(box(0.1, 0.2, 0.1, MAT.steel), -4.4, 1.55, 0)); }
  const gW = mb.part('Wing', 'Straight high wing; rotates 90° to stow alongside the fuselage for shipboard storage.', [0, 3, 0]);
  sign.forEach(s => { gW.add(foil({ side: s, x: 3.6, y: 1.55, z: 0.8, rc: 3.3, tc: 2.9, span: 6.3, sweep: 0.15, th: 0.2, dih: 0.0 }, hz)); { const wo = { side: s, x: 3.6, y: 1.55, z: 0.8, rc: 3.3, tc: 2.9, span: 6.3, sweep: 0.15, th: 0.2, dih: 0.0 }; gW.add(wingLine(wo, 0.72, 0.1, 0.95, MAT.dark)); gW.add(wingRib(wo, 0.55, 0.72, 1.0, MAT.dark)); } });
  const gN = mb.part('Tilting Nacelles & Proprotors', 'Two 38-ft three-bladed proprotors on tilting engine nacelles (Rolls-Royce AE1107C). Helicopter mode for takeoff/landing, airplane mode for cruise.', [0, 6, 0]);
  const nac = []; sign.forEach(s => {
    const n = new THREE.Group(); n.position.set(3.3, 1.65, s * 7.0);
    n.add(loft([{ x: 2.4, w: 0.08, t: 0.08, b: 0.08 }, { x: 2.0, w: 0.5, t: 0.5, b: 0.5 }, { x: 1.2, w: 0.75, t: 0.75, b: 0.75 }, { x: -1.4, w: 0.8, t: 0.8, b: 0.78 }, { x: -2.6, w: 0.62, t: 0.6, b: 0.5 }, { x: -3.2, w: 0.3, t: 0.3, b: 0.3 }], hz, { seg: 28, sub: 3 }));
    n.add(cyl(0.2, 0.28, 0.7, MAT.burnt, -3.3, -0.25, 0, 'x', 12));
    const pr = proprotor(5.8, 3); pr.position.set(2.5, 0, 0); n.add(pr); mb.spin(pr, 'x', 18); gN.add(n); nac.push(n); });
  mb.toggle('Helicopter mode', on => nac.forEach(n => n.rotation.z = on ? Math.PI / 2 : 0), false);
  const gT = mb.part('H-Tail', 'Twin vertical stabilizers on the tips of the horizontal stabilizer.', [-6, 3, 0]);
  sign.forEach(s => { gT.add(foil({ side: s, x: -7.6, y: 1.45, z: 0.0, rc: 2.2, tc: 1.7, span: 2.9, sweep: 0.5, th: 0.1 }, hz)); gT.add(vfoil({ rc: 2.5, tc: 1.4, span: 2.7, sweep: 0.9, th: 0.1, px: -7.5, py: 1.45, pz: s * 2.9 }, hz)); gT.add(at(sph(0.06, s > 0 ? MAT.navg : MAT.navr), -8.5, 4.15, s * 2.9)); });
  const gG = mb.part('Landing Gear', 'Retractable tricycle gear.', [0, -4, 0]);
  { const n = gearLeg(1.2, { r: 0.28, w: 0.2, twin: true }); n.position.set(6.2, -0.4, 0); gG.add(n); sign.forEach(s => { const m = gearLeg(0.85, { r: 0.36, w: 0.24, twin: true, strutR: 0.08 }); m.position.set(-0.5, -0.85, s * 1.55); gG.add(m); }); }
  mb.pin('Tilting proprotors', 'Rotate between helicopter and airplane mode.', [5.8, 1.65, 7.0], gN); mb.pin('H-tail', 'Twin tails on horizontal stabilizer.', [-8, 3.2, 2.9], gT);
  if (cmv) mb.pin('Sponson fuel tanks', 'CMV-22B: added fuel tanks & HF antenna for COD range (replaces C-2A Greyhound).', [0.2, -0.2, 1.95], gF);
  return mb.result();
}
