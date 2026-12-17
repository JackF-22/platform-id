import * as THREE from 'three';
import { M, C, box, cyl, sph, cone, frustum, prism, fin, lathe, ModelBuilder } from './geo.js';
import { gearStrut, prop, rotor, wing, vfin, body } from './air.js';

const gray = M(0x7b838a, { m: 0.3, r: 0.55 }), grayD = M(0x575f64), olive = M(0x56603f, { r: 0.8 }), oliveD = M(0x3d452b, { r: 0.85 }), tan = M(0x8a7b5c, { r: 0.85 });
const canopyM = M(0x182733, { r: 0.08, m: 0.8 }), blk = M(0x16191c), steel = M(0x757d83, { m: 0.7, r: 0.35 }), tire = M(0x0f1113), white = M(0xe5e8ea);
const wheel = (r = 0.55, w = 0.4) => cyl(r, r, w, tire, 0, 0, 0, 'z', 18);

// ================= KC-130J =================
function buildKC130(def) {
  const mb = new ModelBuilder(def), L = 29.8, half = L / 2;
  const gF = mb.part('Fuselage', 'Wide, round cargo fuselage with rear ramp. Cargo / troop / refueling tanker.', [0, 0, 0]);
  gF.add(body(-half, half, x => x > half - 4 ? 1.9 * Math.sqrt(Math.max(1 - ((x - (half - 4)) / 4) ** 2, 0)) + 0.05 : (x < -half + 7 ? 0.5 + 1.4 * Math.max((x + half) / 7, 0) : 1.9), M(0x727a80), 1.05, 1, 22));
  gF.add(box(2.4, 0.7, 2.6, canopyM, half - 4.3, 1.4, 0)); gF.add(box(0.6, 1.2, 1.1, tan, -half + 0.5, 0.7, 0));
  const gW = mb.part('High Wing', 'Straight high-mounted wing carrying FOUR turboprops; large wing area for short-field operations.', [0, 4.5, 0]);
  wing(gW, { rx: 3.2, rc: 4.2, tc: 2.7, span: 20.2, sweep: 0.5, y: 1.7, t: 0.5, mat: M(0x727a80), inner: 1.2 });
  const gE = mb.part('Four Turboprops', 'Four Rolls-Royce AE2100D3 turboprops with six-bladed scimitar props.', [0, 1, 6]);
  [5.2, 9.5].forEach(z => [1, -1].forEach(s => { gE.add(cyl(0.65, 0.65, 4, grayD, 3.2, 1.6, s * z, 'x', 18)); const p = prop(2.1, 6, blk, 0.45); p.position.set(5.4, 1.6, s * z); gE.add(p); mb.spin(p, 'x', 18); }));
  const gH = mb.part('Refueling Pods', 'Under-wing hose-and-drogue refueling pods outboard of the outer engines — the KC-130 tell.', [0, -3, 8]);
  [1, -1].forEach(s => { gH.add(cyl(0.45, 0.45, 4.2, M(0xa0a6aa), 3, 0.9, s * 13.5, 'x', 16)); gH.add(cone(0.45, 1.2, M(0xa0a6aa), 5.5, 0.9, s * 13.5, 'x')); gH.children[gH.children.length - 1].rotation.z = -Math.PI / 2; });
  const gT = mb.part('T-Tail', 'T-tail: horizontal stabilizers mounted atop the big vertical fin.', [-5, 3, 0]);
  vfin(gT, [[-half + 6, 0], [-half + 0.2, 0.3], [-half + 0.8, 6.8], [-half + 4.2, 6.8]], { y: 1.2, t: 0.35, mat: M(0x727a80) });
  wing(gT, { rx: -half + 3.8, rc: 3.4, tc: 1.7, span: 6.4, sweep: 0.6, y: 7.9, t: 0.2, mat: M(0x727a80), inner: 0 });
  const gG = mb.part('Landing Gear', 'Main gear in sponsons on the lower fuselage.', [0, -4, 0]); [1, -1].forEach(s => { gG.add(box(4, 1.0, 1.2, M(0x687077), -1, -1.5, s * 2)); const w = wheel(0.7, 0.5); w.position.set(-1, -2.2, s * 2.2); gG.add(w); }); gearStrut(gG, 9, -1.4, 0, 1, 0.5);
  mb.pin('Four turboprops', 'KC-130: four engines.', [3.2, 1.6, 5.2], gE); mb.pin('Drogue pods', 'Refueling pods under outer wings.', [3, 0.9, 13.5], gH); mb.pin('T-tail', 'Horizontal stab on top of the fin.', [-half + 2.4, 8, 0], gT);
  return mb.result();
}
// ================= MQ-9A =================
function buildMQ9(def) {
  const mb = new ModelBuilder(def);
  const gF = mb.part('Fuselage', 'Slim fuselage with a bulbous nose housing satellite antenna and sensors (EO/IR ball under the nose).', [0, 0, 0]);
  gF.add(body(-4.2, 5.2, x => x > 3.5 ? 0.62 * Math.sqrt(Math.max(1 - ((x - 3.5) / 1.7) ** 2, 0)) + 0.04 : (x < -2 ? 0.2 + 0.4 * (x + 4.2) / 2.2 : 0.62), M(0x9aa0a4), 1.1, 0.95, 18));
  gF.add(sph(0.38, M(0x20262a), 4.2, -0.62, 0)); gF.add(sph(0.8, M(0xb0b5b8), 4.1, 0.6, 0, 1.6, 0.55, 0.6));
  const gW = mb.part('Long Straight Wings', '66 ft span, long thin straight wings for endurance (27+ hours). Four hardpoints for Hellfire / LGBs.', [0, 3, 0]);
  wing(gW, { rx: 1.4, rc: 1.6, tc: 0.9, span: 10.1, sweep: 0.3, y: 0.0, t: 0.12, mat: M(0x9aa0a4), inner: 0.4 });
  [1, -1].forEach(s => [2.6, 5.2].forEach(z => { gW.add(cyl(0.12, 0.12, 1.6, grayD, 1.2, -0.28, s * z, 'x', 8)); gW.add(cyl(0.09, 0.09, 1.8, M(0x4b5459), 1.2, -0.45, s * z, 'x', 8)); }));
  const gT = mb.part('Inverted V-Tail', 'Distinctive V-tail slanting DOWN-and-out below the boom with the tail wheel/prop clearance.', [-4, -3, 0]);
  [1, -1].forEach(s => { const m = prism([[-3.4, 0], [-4.2, 2.4], [-4.9, 2.4], [-4.7, 0]], 0, 0.1, M(0x9aa0a4)); m.rotation.x = -s * 0.75; m.rotation.z = 0; m.scale.z = s; m.position.set(0, 0, 0); gT.add(m); });
  const gE = mb.part('Pusher Propeller & Engine', 'Honeywell TPE331 turboprop driving a 3-blade pusher prop at the rear.', [-4, 0, 0]); gE.add(cyl(0.45, 0.4, 1.4, grayD, -4.4, 0, 0, 'x', 14)); const p = prop(1.0, 3, blk, 0.3); p.position.set(-5.2, 0, 0); gE.add(p); mb.spin(p, 'x', 22);
  const gG = mb.part('Landing Gear', 'Fixed-ish tricycle gear.', [0, -3, 0]); gearStrut(gG, 3.3, -0.7, 0, 0.8, 0.18); gearStrut(gG, -1.3, -0.7, 0.7, 0.8, 0.2); gearStrut(gG, -1.3, -0.7, -0.7, 0.8, 0.2);
  mb.pin('Inverted V-tail', 'Tail surfaces slope DOWN.', [-4.3, -0.9, 1.4], gT); mb.pin('Rear pusher propeller', 'Propeller at the BACK.', [-5.2, 0, 0], gE); mb.pin('Bulbous nose', 'Satcom dome + sensor ball.', [4.3, 0.6, 0], gF);
  return mb.result();
}
// ================= UH-1Y / AH-1Z =================
function buildHuey(def) {
  const attack = def.id === 'ah1z', mb = new ModelBuilder(def), mat = M(attack ? 0x626a4a : 0x5a6444, { r: 0.8 });
  const gF = mb.part('Fuselage', attack ? 'NARROW tandem cockpit (pilot behind gunner) — a gunship profile.' : 'Wider cabin with sliding doors for 6–8 troops; twin-engine utility airframe.', [0, 0, 0]);
  if (attack) { gF.add(body(-2.4, 5.0, x => x > 3.3 ? 0.55 * Math.sqrt(Math.max(1 - ((x - 3.3) / 1.7) ** 2, 0)) + 0.04 : 0.55, mat, 1.6, 0.9, 16)); gF.add(sph(0.6, canopyM, 4.0, 0.62, 0, 1.4, 0.8, 0.55)); gF.add(sph(0.6, canopyM, 2.4, 0.9, 0, 1.4, 0.8, 0.55)); gF.add(cyl(0.25, 0.25, 0.9, grayD, 5.1, -0.55, 0, 'x', 10)); gF.add(cyl(0.05, 0.05, 1.0, blk, 5.8, -0.55, 0, 'x', 6)); gF.add(sph(0.3, blk, 5.3, 0.45, 0)); }
  else { gF.add(body(-2.8, 3.9, x => x > 2.7 ? 1.0 * Math.sqrt(Math.max(1 - ((x - 2.7) / 1.2) ** 2, 0)) + 0.05 : 1.0, mat, 1.05, 1.0, 18)); gF.add(box(1.4, 0.8, 1.9, canopyM, 3.1, 0.4, 0)); [1, -1].forEach(s => gF.add(box(1.8, 1.1, 0.04, M(0x30383a), 0.3, 0.2, s * 1.03))); gF.add(sph(0.35, blk, 4.1, -0.45, 0)); }
  const gT = mb.part('Tail Boom & Rotor', attack ? 'Slim tail boom with 4-bladed tail rotor on a canted pylon.' : 'Tail boom with 4-bladed tail rotor, stabilizer.', [-4, 2, 0]);
  gT.add(body(-8.4, -2.2, x => 0.12 + 0.35 * (x + 8.4) / 6.2, mat, 1, 0.8, 12)); vfin(gT, [[-8.4, 0], [-7.0, 0], [-7.7, 1.9], [-8.5, 2.1]], { y: 0.1, t: 0.1, mat });
  const tr = rotor(0.95, 4, blk, 0.2); tr.rotation.x = Math.PI / 2; tr.position.set(-8.3, 1.4, 0.2); gT.add(tr); mb.spin(tr, 'y', 36);
  gT.add(prism([[-7.4, -1.3], [-7.4, 1.3], [-6.7, 1.3], [-6.7, -1.3]], 0.4, 0.07, mat));
  const gR = mb.part('Main Rotor (4-blade)', 'Four-bladed composite main rotor — replaces the 2-blade rotor of earlier Hueys/Cobras.', [0, 5, 0]);
  const rt = rotor(attack ? 6.7 : 7.3, 4, M(0x1c2023), 0.45, 0.06); rt.position.set(0.7, attack ? 1.7 : 1.95, 0); gR.add(rt); mb.spin(rt, 'y', 16); gR.add(cyl(0.18, 0.25, 0.8, steel, 0.7, attack ? 1.3 : 1.55, 0));
  const gE = mb.part('Twin Engines', 'Two GE T700 turboshaft engines (side-by-side cowlings).', [0, 2.5, 0]); [1, -1].forEach(s => gE.add(cyl(0.38, 0.38, 2.4, grayD, -0.3, attack ? 1.0 : 1.2, s * 0.45, 'x', 14)));
  const gW = mb.part(attack ? 'Stub Wings & Weapons' : 'Weapons & Sensors', attack ? 'Stub wings carry rockets, AGM-114 Hellfire / AIM-9 Sidewinder; 20 mm chin turret.' : 'Door guns, rockets, AGM-114 Hellfire; AAQ-30 target sight.', [0, -2, 2]);
  if (attack) [1, -1].forEach(s => { gW.add(box(1.3, 0.1, 2.4, mat, 1.0, 0.05, s * 1.5)); gW.add(cyl(0.22, 0.22, 2.0, grayD, 1.0, -0.2, s * 1.8, 'x', 10)); gW.add(cyl(0.07, 0.07, 1.5, white, 0.9, -0.25, s * 2.55, 'x', 8)); gW.add(cyl(0.07, 0.07, 1.5, grayD, 0.9, -0.1, s * 2.6, 'x', 8)); });
  else [1, -1].forEach(s => { gW.add(box(1.0, 0.1, 1.5, mat, 0.6, -0.3, s * 1.5)); gW.add(cyl(0.2, 0.2, 1.4, grayD, 0.6, -0.5, s * 1.9, 'x', 10)); });
  const gG = mb.part('Skids', 'Fixed skid landing gear.', [0, -3, 0]);
  [1, -1].forEach(s => { gG.add(cyl(0.06, 0.06, attack ? 5.4 : 5.8, steel, 0.8, -1.15, s * 1.0, 'x', 6)); gG.add(cyl(0.05, 0.05, 0.9, steel, 2.2, -0.8, s * 1.0)); gG.add(cyl(0.05, 0.05, 0.9, steel, -0.9, -0.8, s * 1.0)); });
  if (attack) { mb.pin('Tandem cockpit', 'Pilot and gunner in line — narrow profile.', [3.2, 1.2, 0], gF); mb.pin('Stub wings', 'Weapons wings with rockets/missiles.', [1, 0, 2.2], gW); mb.pin('Chin turret', '20 mm gun under the nose.', [5.2, -0.5, 0], gF); }
  else { mb.pin('Wide cabin & sliding doors', 'Troop / utility configuration.', [0.2, 0.3, 1.1], gF); mb.pin('Twin engines', 'Twin turboshafts.', [-0.3, 1.5, 0], gE); mb.pin('Skids', 'Skid gear.', [0.8, -1.15, 1], gG); }
  mb.pin('4-blade main rotor', 'Four blades.', [0.7, 2.0, 0], gR);
  return mb.result();
}
// ================= Ground vehicles =================
function wheels8(g, y, zOff, xs, r = 0.55) { xs.forEach(x => [1, -1].forEach(s => { const w = wheel(r, 0.42); w.position.set(x, y, s * zOff); g.add(w); })); }
function buildACV(def) {
  const mb = new ModelBuilder(def), L = 9.3;
  const gH = mb.part('Hull (V-shaped)', 'V-shaped hull for mine-blast protection; amphibious — waterjets let it swim from ship to shore.', [0, -1.5, 0]);
  gH.add(frustum(L, 1.8, L, 3.1, 1.5, grayD, 0, 0.5, 0, 0)); gH.add(frustum(L * 0.9, 3.2, L * 0.85, 2.7, 0.9, olive, 0, 2.0, 0, 0)); gH.add(frustum(2, 3, 1.2, 2.4, 0.9, olive, L / 2 + 0.3, 1.3, 0, 0.2));
  const gW = mb.part('Wheels', '8×8 wheeled drive (replacing tracked AAV-7).', [0, -3, 0]); [-3.4, -1.2, 1.2, 3.4].forEach(x => [1, -1].forEach(s => { const w = wheel(0.7, 0.5); w.position.set(x, 0.7, s * 1.7); gW.add(w); }));
  const gR = mb.part('Remote Weapon Station', 'Roof-mounted RWS (.50 cal / Mk 19) operated from inside.', [0, 3, 0]); gR.add(box(1, 0.5, 0.9, M(0x2c3236), 1.8, 3.1, 0)); gR.add(cyl(0.05, 0.05, 1.0, blk, 2.5, 3.2, 0, 'x', 6));
  mb.pin('V-hull', 'Mine-blast hull.', [0, 1, 1.7], gH); mb.pin('8 wheels', 'Wheeled, not tracked.', [-3.4, 0.7, 1.9], gW); mb.pin('RWS', 'Remote weapon station.', [1.8, 3.4, 0], gR);
  return mb.result();
}
function buildHIMARS(def) {
  const mb = new ModelBuilder(def);
  const gC = mb.part('Cab & Chassis', 'FMTV 6×6 truck chassis (M1140); armored crew cab seats three Marines.', [4, 0, 0]);
  gC.add(frustum(2.6, 2.4, 2.3, 2.3, 2.0, M(0x6c6a4b), 3.6, 0.9, 0, 0.1)); gC.add(box(0.1, 0.8, 2.1, canopyM, 5.0, 2.2, 0)); gC.add(box(7.2, 0.5, 2.3, M(0x4d4b34), -0.6, 0.8, 0));
  [3.6, -0.5, -2.4].forEach(x => [1, -1].forEach(s => { const w = wheel(0.62, 0.45); w.position.set(x, 0.62, s * 1.2); gC.add(w); }));
  const gL = mb.part('Launcher Pod', 'Rear launcher holds ONE pod of six GMLRS rockets (or one ATACMS); can fire GMLRS to ~70 km, ATACMS to ~300 km.', [-4, 3, 0]);
  gL.add(box(3.8, 1.0, 2.1, M(0x5b5a40), -1.4, 1.9, 0)); const pod = box(4.2, 1.6, 2.2, M(0x6b6a49), -1.2, 2.9, 0); pod.rotation.z = 0.4; gL.add(pod);
  for (let i = 0; i < 6; i++) { const t = cyl(0.17, 0.17, 4.3, blk, -1.0, 3.0, -0.8 + (i % 3) * 0.8 + (i < 3 ? 0 : 0), 'x', 8); t.position.y += (i < 3 ? 0.4 : -0.2); t.rotation.z = 0.4; gL.add(t); }
  mb.pin('Six-tube launcher pod', 'One pod of six rockets.', [-1.2, 3.4, 0], gL); mb.pin('6×6 truck', 'Wheeled, high mobility.', [0, 0.7, 1.5], gC); mb.pin('Armored cab', '3-Marine crew.', [3.6, 1.9, 0], gC);
  return mb.result();
}
function buildLAV(def) {
  const mb = new ModelBuilder(def);
  const gH = mb.part('Hull', 'Welded aluminum amphibious hull; two propellers at the rear for swimming.', [0, -1, 0]);
  gH.add(frustum(7.0, 1.9, 6.4, 2.5, 1.3, M(0x56603f), 0, 0.7, 0, 0)); gH.add(frustum(1.8, 2.5, 0.6, 2.2, 0.9, M(0x56603f), 3.9, 0.9, 0, 0)); gH.add(frustum(6.0, 2.6, 5.2, 2.3, 0.4, M(0x565e3c), -0.6, 2.0, 0, 0.2));
  const gW = mb.part('8×8 Wheels', 'Eight road wheels, 2 propellers at rear for amphibious operation.', [0, -3, 0]); [2.6, 0.9, -1.4, -3.0].forEach(x => [1, -1].forEach(s => { const w = wheel(0.52, 0.45); w.position.set(x, 0.55, s * 1.2); gW.add(w); }));
  const gT = mb.part('Turret (25 mm Bushmaster)', 'M242 Bushmaster 25 mm chain gun + coaxial M240 7.62 mm; turret is set toward the front-center.', [0, 4, 0]);
  gT.add(frustum(2.2, 2.0, 1.6, 1.5, 0.8, M(0x4d5636), 1.0, 2.4, 0, 0.1)); gT.add(cyl(0.09, 0.09, 2.6, blk, 2.9, 3.0, 0, 'x', 8)); gT.add(cyl(0.05, 0.05, 1.3, blk, 2.4, 2.85, 0.3, 'x', 8));
  mb.pin('25 mm Bushmaster', 'Main gun.', [2.6, 3, 0], gT); mb.pin('8 wheels', 'Eight-wheel drive.', [0.9, 0.6, 1.5], gW);
  return mb.result();
}
import * as U2 from './usmc2.js';
import * as U3 from './usmc3.js';
export const USMC_BUILDERS = { kc130: U2.buildKC130, mq9: U2.buildMQ9, uh1y: U2.buildHuey, ah1z: U2.buildHuey, acv: U3.buildACV, himars: U3.buildHIMARS, lav25: U3.buildLAV };
