import * as THREE from 'three';
import { M, C, box, cyl, sph, cone, frustum, prism, fin, shipHull, loft, foil, ModelBuilder, rail, gritTex, tube, at } from './geo.js';
import { MAT } from './parts.js';
import { gun5, agsTurret, vls, ciws, ram, spyPanel, mast, latticeMast, stack, house, bridge, deckJet, deckHelo, rhib, lcac, bowDetails } from './shipfit.js';
const helo = (len = 14) => deckHelo(len / 15);
import * as S3 from './ships3.js';
import { carrierBuild as carrierBuild2, buildCG as buildCG2, buildDDG as buildDDG2, buildZumwalt as buildZumwalt2 } from './ships2.js';

const hz = M(C.haze), hzD = M(C.hazeD), hzL = M(C.hazeL), dk = M(C.deck), ns = M(C.nonskid, { r: 0.95 }), blk = M(C.black), gl = MAT.glass;
const wht = M(C.white), yel = M(C.yellow), org = M(C.orange), red = M(C.redSig);

// ---- reusable ship fittings ----
function deckLine(parent, pts, y, mat = wht, w = 0.35) { // painted stripe along a polyline in XZ
  for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1]; const L = Math.hypot(x1 - x0, z1 - z0);
    const m = box(L, 0.04, w, mat, (x0 + x1) / 2, y, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); parent.add(m); } }

// carrier flight deck outline
function carrierDeck(L, angle) {
  const hl = L / 2;
  return [[-hl, -17], [-hl + 12, 40], [hl * 0.55, 38], [hl - 18, 33], [hl, 12], [hl, -22], [hl - 35, -34], [hl * 0.2, -36], [-hl * 0.15, -38], [-hl + 8, -38 + 14]].map(([x, z]) => [x, z * 0.86]);
}
function carrierBuild(def, cls) {
  const mb = new ModelBuilder(def), L = 333, ford = cls === 'ford';
  const hull = shipHull({ rake: 3, L, B: 41, D: 12, F: 18, bs: 0.78, bp: 1.7, ss: 0.08, sm: 0.9, flare: 1.9, below: C.red, above: C.haze, sheer: 0.1, bowFlare: 1.2 });
  const gHull = mb.part('Hull', 'Steel hull below the flight deck: berthing, the hangar bay, magazines and machinery. 2 (A1B on Ford) nuclear reactors drive four shafts, giving 30+ knots.', [0, -35, 0]); gHull.add(hull);
  // Hangar
  const gHang = mb.part('Hangar Bay', 'Enclosed bay under the flight deck where aircraft are stored and maintained; elevators carry aircraft up to the flight deck.', [0, 12, 0]);
  gHang.add(box(L * 0.62, 8, 38, hz, -L * 0.04, 22, 0));
  // Flight deck
  const gDeck = mb.part('Flight Deck', 'Over 4.5 acres of angled flight deck. Catapults launch aircraft off the bow and waist; arresting wires catch landing aircraft on the angled landing area.', [0, 40, 0]);
  const deck = prism(carrierDeck(L), 25.8, 1.6, dk); gDeck.add(deck);
  gDeck.add(prism(carrierDeck(L).map(([x, z]) => [x * 0.985, z * 0.985]), 27.38, 0.08, ns));
  // landing area stripes (angled deck ~9 deg)
  deckLine(gDeck, [[-150, -12], [60, -36]], 27.5); deckLine(gDeck, [[-150, -26], [40, -40]], 27.5, wht, 0.25);
  deckLine(gDeck, [[120, -4], [-60, -4]], 27.5, yel, 0.3); deckLine(gDeck, [[120, 8], [-60, 8]], 27.5, yel, 0.3);
  // arresting wires
  for (let i = 0; i < 4; i++) { const w = box(0.2, 0.05, 20, blk, -112 + i * 11, 27.45, -20 - i * 1.6); w.rotation.y = 0.16; gDeck.add(w); }
  // elevators
  const elevPos = ford ? [[-60, 20], [ 20, 22], [-60, -34]] : [[-70, 24], [-5, 26], [60, 24], [-90, -32]];
  elevPos.forEach(([x, z]) => gDeck.add(box(26, 0.12, 15, M(0x6a7076), x, 27.46, z)));
  // catapults (4)
  [[ [60, 6], [150, 6] ], [ [60, -6], [150, -6] ], [ [95, 24], [140, 22] ], [ [60, 22], [100, 28] ]].forEach(([a, b]) => deckLine(gDeck, [a, b], 27.5, blk, 0.7));
  // Island
  const gIsl = mb.part('Island', ford ? 'Smaller, slimmer island set ~150 ft farther AFT and farther outboard than a Nimitz island. Houses the bridge, flight control ("Pri-Fly") and the Dual Band Radar. Fewer masts.' : 'Large starboard island: bridge, flight control (Pri-Fly), radars and the funnel-like uptake. Sits roughly amidships, with multiple lattice masts.', [0, 70, 0]);
  const ix = ford ? -52 : 6, iz = ford ? 34 : 33;
  if (ford) {
    gIsl.add(frustum(26, 8, 20, 6.4, 18, hz, ix, 27.4, iz, -2)); gIsl.add(frustum(18, 7, 14, 5.4, 9, hzL, ix - 1, 45.4, iz, -1));
    gIsl.add(box(10, 3, 6, gl, ix - 1, 54.5, iz)); gIsl.add(cyl(0.8, 1.2, 18, hzD, ix - 6, 63, iz, 'y', 8));
    const dbr = box(6, 5, 1.6, M(0x30363a), ix - 6, 70, iz); gIsl.add(dbr); gIsl.add(box(4, 4, 1.4, M(0x30363a), ix + 5, 62, iz - 2));
  } else {
    gIsl.add(frustum(40, 9.5, 30, 8, 17, hz, ix, 27.4, iz, -1)); gIsl.add(frustum(30, 9, 24, 7.4, 8, hzL, ix, 44.4, iz, -1));
    gIsl.add(box(16, 3, 8, gl, ix + 1, 53, iz)); gIsl.add(cone(2.2, 5, hzD, ix - 12, 56, iz));
    gIsl.add(cyl(0.9, 1.4, 22, hzD, ix - 8, 62, iz, 'y', 8)); gIsl.add(cyl(0.8, 1.2, 17, hzD, ix + 8, 59, iz, 'y', 8));
    gIsl.add(box(9, 0.6, 5, M(0x30363a), ix - 8, 72, iz)); gIsl.add(box(6, 4, 1.2, M(0x30363a), ix + 8, 67, iz));
  }
  // Defensive weapons
  const gWpn = mb.part('Self-Defense', 'RIM-162 ESSM / RAM launchers and Phalanx CIWS in sponsons around the deck edge.', [0, 22, 24]);
  const wp = ford ? [[120, 30], [-120, 36], [-130, -26], [100, -30]] : [[130, 32], [-100, 38], [-140, -24], [120, -28]];
  wp.forEach(([x, z], i) => { const c = ciws(i % 2 ? hzL : wht); c.position.set(x, 24.5, z); gWpn.add(c); });
  // Aircraft on deck
  const gAir = mb.part('Air Wing', 'Embarked air wing: ~65 aircraft — F/A-18E/F, EA-18G, F-35C, E-2D, MH-60R/S and CMV-22B.', [0, 55, 0]);
  [[-100, 4], [-92, 14], [-118, 12], [-120, 30], [-75, -10], [30, 14], [78, -14], [20, 30]].forEach(([x, z], i) => { const a = helo(10); a.position.set(x, 27.5, z); a.rotation.y = i * 0.6; gAir.add(a); });
  mb.hullDecalOn(hull, L * 0.28, 8, 4, 0.5, { color: '#f4f4f2' });
  // deck number on island? (hull number painted on island side & stern). Add island number
  gIsl.add(box(0.1, 0.1, 0.1, hz)); // keep group non-empty
  mb.pin('Angled flight deck', 'Landing area angled off the centerline so aircraft that miss the wires ("bolter") can go around without hitting parked jets.', [-70, 28, -26], gDeck);
  mb.pin(ford ? 'Island (far aft)' : 'Island (amidships)', ford ? 'Ford: island is smaller and ~140 ft further aft than Nimitz.' : 'Nimitz: bigger island, more amidships, with two prominent lattice masts.', [ix, 48, iz], gIsl);
  mb.pin(ford ? 'EMALS catapults' : 'Steam catapults', ford ? 'Ford replaces steam catapults with Electromagnetic Aircraft Launch System (EMALS) and AAG arresting gear.' : 'Four steam catapults: two on the bow, two in the waist.', [105, 28, 6], gDeck);
  mb.pin('Aircraft elevators', ford ? 'Ford: 3 elevators (two starboard, one port aft).' : 'Nimitz: 4 elevators (3 starboard, 1 port aft).', elevPos[0].length ? [elevPos[1][0], 28, elevPos[1][1]] : [0, 28, 0], gDeck);
  mb.pin('Hull number', ford ? 'Ford class: CVN 78–83.' : 'Nimitz class: CVN 68–77.', [L * 0.28, 24, 20], gHull);
  mb.pin('Phalanx CIWS', 'Close-in weapon system, last-ditch defense against missiles/small boats.', [wp[0][0], 27, wp[0][1]], gWpn);
  return mb.result();
}

function ddgFlightIIA() { return null; }

// ---------- Ticonderoga CG ----------
function buildCG(def) {
  const mb = new ModelBuilder(def), L = 173;
  const hull = shipHull({ rake: 3, L, B: 16.8, D: 9.5, F: 7.4, bs: 0.62, bp: 1.4, ss: 0.1, sm: 0.8, flare: 1.18, sheer: 0.1, bowFlare: 1.2 });
  const gH = mb.part('Hull', 'Spruance-derived hull with raised forecastle. Gas turbine propulsion (4× LM2500).', [0, -14, 0]); gH.add(hull);
  const y0 = 7.4;
  const gFwd = mb.part('Forward Weapons', 'Mk 45 5"/54 gun and Mk 41 VLS (Tomahawk, SM-2/SM-6, ESSM, ASROC).', [30, 10, 0]);
  const g1 = gun5(); g1.position.set(52, y0 + 1.3, 0); gFwd.add(g1); const v1 = vls(7, 6.5); v1.position.set(30, y0 + 1, 0); gFwd.add(v1);
  const gSup = mb.part('Superstructure', 'Forward deckhouse with the bridge; AEGIS SPY-1A radar panels are fixed on the deckhouse faces (four-faced array, no rotating dish).', [0, 22, 0]);
  gSup.add(frustum(40, 14, 34, 12, 8, hz, 0, y0, 0, 2)); gSup.add(frustum(18, 11, 14, 9, 5, hzL, 10, y0 + 8, 0, 0));
  gSup.add(box(10, 2.4, 9, gl, 12, y0 + 14, 0));
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => { const p = spyPanel(8, 8); p.position.set(14 + a * 0, y0 + 7, b * 6.2); gSup.add(p); });
  const spyF = spyPanel(6, 6.5); spyF.rotation.y = Math.PI / 2; spyF.position.set(19, y0 + 7, 0); gSup.add(spyF);
  const spyA = spyPanel(6, 6.5); spyA.rotation.y = Math.PI / 2; spyA.position.set(-17, y0 + 7, 0); gSup.add(spyA);
  const gUp = mb.part('Stacks & Masts', 'Twin raked stacks (one fore, one aft of the mast) and a forward pyramidal lattice mast ("pagoda").', [0, 38, 0]);
  const s1 = stack(7, 8.6, 7, hzD, -2); s1.position.set(-4, y0 + 8, 0); gUp.add(s1);
  const s2 = stack(7, 8.6, 7, hzD, -2); s2.position.set(-26, y0 + 8, 0); gUp.add(s2);
  const m = mast(20, 0.9); m.position.set(1, y0 + 14, 0); gUp.add(m);
  gUp.add(box(2.6, 0.5, 6, M(0x30363a), 1, y0 + 26, 0));
  const gAft = mb.part('Aft Weapons', 'Second Mk 45 5"/54 gun, second VLS bank, Harpoon canisters, and Phalanx CIWS. TWO 5-inch guns = Ticonderoga.', [-32, 10, 0]);
  const g2 = gun5(); g2.rotation.y = Math.PI; g2.position.set(-52, y0 + 1.3, 0); gAft.add(g2);
  const v2 = vls(7, 6.5); v2.position.set(-39, y0 + 1, 0); gAft.add(v2);
  const hz2 = box(10, 4.6, 12, hz, -43, y0 + 2.3, 0); gAft.add(hz2); // aft deckhouse (hangar)
  [[-14, 4], [-14, -4]].forEach(([x, z]) => gAft.add(cyl(0.7, 0.7, 6, M(0x353b3f), -17 + (z > 0 ? 0 : 0), y0 + 8.5, z * 1.4, 'x', 8)));
  const c = ciws(); c.position.set(18, y0 + 8, 0); gAft.add(c); const c2 = ciws(); c2.position.set(-31, y0 + 9, 0); gAft.add(c2);
  const gFly = mb.part('Helo Deck & Hangars', 'Aft flight deck and twin hangars for two SH-60 (MH-60R) helicopters.', [-22, 4, 0]);
  gFly.add(box(18, 0.5, 14, ns, -65, y0 + 0.2, 0)); const hh = helo(14); hh.position.set(-66, y0 + 0.4, 0); gFly.add(hh);
  mb.hullDecalOn(hull, 46, 5, 2.5, 0.5, { color: '#f4f4f2' }); mb.hullDecalOn(hull, -72, 3.4, 1.7, 0.5, {});
  mb.pin('Two 5" guns', 'One forward, one aft. A Burke has only ONE.', [52, y0 + 4, 0], gFwd);
  mb.pin('Second 5" gun', 'Aft gun: the giveaway vs. an Arleigh Burke.', [-52, y0 + 4, 0], gAft);
  mb.pin('SPY-1A panels', 'AEGIS Combat System fixed phased-array radar faces.', [14, y0 + 12, 0], gSup);
  mb.pin('Twin stacks / pagoda mast', 'Two stacks with a lattice mast between them.', [-14, y0 + 19, 0], gUp);
  mb.pin('Hull number', 'Ticonderoga class: CG 47–73.', [46, 7, 9], gH);
  return mb.result();
}

// ---------- Arleigh Burke DDG ----------
function buildDDG(def) {
  const mb = new ModelBuilder(def), L = 155;
  const hull = shipHull({ rake: 3, L, B: 18, D: 9.3, F: 6.4, bs: 0.6, bp: 1.4, ss: 0.1, sm: 0.82, flare: 1.34, sheer: 0.1, bowFlare: 1.4 });
  const gH = mb.part('Hull', 'Wide, heavily flared steel hull with a sonar dome. Four LM2500 gas turbines, 30+ knots.', [0, -14, 0]); gH.add(hull);
  const y0 = 6.4;
  const gFwd = mb.part('Forward Weapons', 'One Mk 45 5"/62 gun and a 29-cell Mk 41 VLS.', [28, 10, 0]);
  const g1 = gun5(); g1.position.set(44, y0 + 1.3, 0); gFwd.add(g1); const v1 = vls(7, 6); v1.position.set(26, y0 + 0.9, 0); gFwd.add(v1);
  const gSup = mb.part('Superstructure', 'Large, sloped deckhouse. SPY-1D(V) panels are mounted on the forward face AND flank of the house: TWO radar faces visible from the front.', [0, 22, 0]);
  gSup.add(frustum(46, 16, 34, 12, 9, hz, -2, y0, 0, 1)); gSup.add(frustum(20, 12, 14, 9, 5.5, hzL, 11, y0 + 9, 0, 0)); gSup.add(box(10, 2.2, 9.5, gl, 13, y0 + 14.8, 0));
  [[14, 1], [14, -1]].forEach(([x, s]) => { const p = spyPanel(8, 8); p.rotation.y = s * -0.7; p.position.set(x + 3, y0 + 6, s * 6.5); gSup.add(p); });
  const spy = spyPanel(8, 8); spy.rotation.y = Math.PI / 2; spy.position.set(20, y0 + 5, 0); spy.scale.set(1, 0.001, 0.01); gSup.add(spy);
  const gUp = mb.part('Stacks & Mast', 'Two angled stacks plus a single forward mast.', [0, 38, 0]);
  const s1 = stack(6, 8.2, 6.5, hzD, -2); s1.position.set(-5, y0 + 9, 0); gUp.add(s1); const s2 = stack(6, 8.2, 6.5, hzD, -2); s2.position.set(-22, y0 + 9, 0); gUp.add(s2);
  const m = mast(17, 0.8); m.position.set(7, y0 + 14, 0); gUp.add(m); gUp.add(box(3, 0.4, 5, M(0x30363a), 7, y0 + 25, 0));
  const gAft = mb.part('Aft Weapons', 'Second VLS bank (61 cells total), Phalanx CIWS, Harpoon launchers and torpedo tubes.', [-30, 10, 0]);
  const v2 = vls(8, 6.5); v2.position.set(-38, y0 + 0.9, 0); gAft.add(v2); const c = ciws(); c.position.set(-4, y0 + 15, 0); gAft.add(c);
  if (def.id === 'burke') { gAft.add(box(8, 4.4, 14, hz, -47, y0 + 2.2, 0)); }
  const gFly = mb.part('Helo Deck', 'Flight II A boats have twin helicopter hangars; early Flight I/II have a helo deck without hangars.', [-24, 4, 0]);
  gFly.add(box(20, 0.5, 15, ns, -63, y0 + 0.2, 0)); const hh = helo(14); hh.position.set(-62, y0 + 0.4, 0); gFly.add(hh);
  mb.hullDecalOn(hull, 40, 5, 2.5, 0.5); mb.hullDecalOn(hull, -72, 3.2, 1.6, 0.5);
  mb.pin('ONE 5" gun', 'Single gun forward of the VLS. (A Ticonderoga has two.)', [44, y0 + 4, 0], gFwd);
  mb.pin('Two SPY-1D faces', 'Angled radar panels on the forward deckhouse give the "two radars up front" look.', [17, y0 + 11, 0], gSup);
  mb.pin('Flared hull', 'Strongly flared, sloped sides reduce radar cross section.', [30, 5, 9], gH);
  mb.pin('Hull number', 'Arleigh Burke class: DDG 51+.', [40, 6, 9], gH);
  return mb.result();
}

// ---------- Zumwalt ----------
function buildZumwalt(def) {
  const mb = new ModelBuilder(def), L = 183;
  const hull = shipHull({ rake: 3, L, B: 24.6, D: 8.4, F: 7.4, bs: 0.7, bp: 2.4, ss: 0.12, sm: 0.7, tumble: 0.62, sheer: 0.1, bowFlare: 0 });
  const gH = mb.part('Wave-Piercing Tumblehome Hull', 'Hull narrows toward the deck (TUMBLEHOME) and the bow is a long wave-piercing stem. Radical stealth shaping; integrated electric drive.', [0, -14, 0]); gH.add(hull);
  const y0 = 7.4;
  const gAGS = mb.part('Advanced Gun Systems', 'Two 155 mm AGS mounts in stealth "faceted" turrets (TWO big guns is the Zumwalt tell). LRLAP rounds - program cancelled.', [32, 8, 0]);
  [[52], [32]].forEach(([x]) => { const t = agsTurret(); t.scale.set(0.85, 0.85, 0.85); t.position.set(x, y0, 0); gAGS.add(t); });
  const gVLS = mb.part('Peripheral VLS', '80 Mk 57 PVLS cells set around the EDGE of the deck rather than in a central block.', [0, 6, 26]);
  [1, -1].forEach(s => { for (let i = 0; i < 6; i++) gVLS.add(box(5, 0.5, 3, blk, 16 - i * 8, y0 + 0.25, s * 9.4)); });
  const gHouse = mb.part('Composite Deckhouse', 'Large composite deckhouse, flush with the hull sides, with integrated mast and flat radar arrays (no mast, no separate stacks).', [0, 26, 0]);
  gHouse.add(frustum(70, 14, 46, 9, 12, M(0x838b91), -20, y0, 0, -4)); gHouse.add(frustum(40, 9.5, 24, 6, 8, hz, -22, y0 + 12, 0, -3));
  gHouse.add(box(16, 2, 6, gl, -14, y0 + 17, 0));
  [1, -1].forEach(s => { const p = spyPanel(10, 8, M(0x2b3135)); p.rotation.y = s * 0.5; p.position.set(-5, y0 + 10, s * 5.6); gHouse.add(p); });
  const gHel = mb.part('Helo Deck & Hangars', 'Aft helo deck, two hangars (MH-60R + MQ-8 Fire Scout) and a small boat ramp.', [-30, 4, 0]);
  gHel.add(box(22, 0.5, 16, ns, -70, y0 + 0.2, 0));
  mb.hullDecalOn(hull, 38, 5, 2.5, 0.5);
  mb.pin('Two 155 mm AGS', 'Two big faceted gun turrets.', [48, y0 + 4, 0], gAGS);
  mb.pin('Tumblehome hull', 'Sides slope INWARD going up — opposite of every other flared combatant.', [30, 3, 8], gH);
  mb.pin('Peripheral VLS', 'Missile cells ring the deck edge.', [10, y0 + 1, 9.6], gVLS);
  mb.pin('Composite deckhouse', 'Angular, blocky, no conventional mast or stacks.', [-22, y0 + 8, 0], gHouse);
  mb.pin('Hull number', 'Zumwalt class: DDG 1000–1002.', [38, 6, 8], gH);
  return mb.result();
}

// ---------- LCS ----------
function camoTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#7d8489'; g.fillRect(0, 0, 256, 128);
  const cols = ['#5d6469', '#9aa1a6', '#444b50']; for (let i = 0; i < 40; i++) { g.fillStyle = cols[i % 3]; g.beginPath(); const x = Math.random() * 256, y = Math.random() * 128; g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x + (Math.random() - .5) * 90, y + (Math.random() - .5) * 40); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildFreedom(def) {
  const mb = new ModelBuilder(def), L = 115;
  const hull = shipHull({ rake: 3, L, B: 17.5, D: 3.9, F: 6, bs: 0.7, bp: 1.7, ss: 0.15, sm: 0.9, flare: 1.15, sheer: 0.1, bowFlare: 0.6, above: C.haze, below: C.red });
  hull.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  const gH = mb.part('Steel Monohull', 'Semi-planing steel monohull with a wide transom; four waterjets. Distinctive camouflage-style hull paint.', [0, -10, 0]); gH.add(hull);
  const camo = new THREE.Mesh(new THREE.BoxGeometry(L * 0.78, 4.2, 17.6 * 0.5), new THREE.MeshStandardMaterial({ map: camoTexture(), roughness: 0.9 })); camo.visible = false;
  // camouflage panels on hull sides
  [1, -1].forEach(s => { const p = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.8, 3.6), new THREE.MeshStandardMaterial({ map: camoTexture(), roughness: 0.9 })); p.position.set(-4, 3.2, s * 8.95); if (s < 0) p.rotation.y = Math.PI; gH.add(p); });
  const y0 = 6;
  const gGun = mb.part('57 mm Gun & Launchers', 'Mk 110 57 mm gun forward; SeaRAM and RAM launchers on the superstructure.', [32, 8, 0]); const g = frustum(4, 3.2, 2.6, 2.2, 1.8, hzD, 0, 0, 0, -.3); g.position.set(40, y0, 0); gGun.add(g); gGun.add(cyl(.1, .1, 3.2, blk, 43, y0 + 1, 0, 'x', 8));
  const gSup = mb.part('Aluminum Superstructure', 'Boxy aluminum deckhouse, large integral mast, angular stealth shaping.', [0, 22, 0]);
  gSup.add(frustum(36, 12.5, 30, 10, 6, hz, 8, y0, 0, 0)); gSup.add(frustum(14, 9, 10, 7, 4.5, hzL, 18, y0 + 6, 0, 0)); gSup.add(box(7, 1.8, 7.5, gl, 20, y0 + 8.6, 0));
  gSup.add(cyl(0.6, 1, 16, hzD, 4, y0 + 14, 0, 'y', 8)); gSup.add(sph(2.2, hzL, 4, y0 + 22, 0, 1, 0.9, 1)); gSup.add(frustum(5, 5, 4, 4, 4, hzD, -16, y0, 0, 0));
  const gDeck = mb.part('Flight Deck & Mission Bay', 'Aft flight deck for MH-60R/S and MQ-8; mission bay with boat launch ramp at the transom for mission modules.', [-26, 4, 0]);
  gDeck.add(box(22, 0.4, 17, ns, -40, y0 + 0.1, 0)); gDeck.add(box(22, 3.2, 16, hz, -22, y0 + 1.6, 0));
  mb.hullDecalOn(hull, 28, 4.4, 2.2, 0.5, {}); mb.pin('Camouflage hull', 'Freedom is the camo-painted, monohull LCS. (Odd hull numbers: LCS 1, 3, 5…)', [8, 3.5, 9.2], gH);
  mb.pin('Monohull', 'One hull — contrast with the three-hulled Independence.', [-10, 1, 8.8], gH);
  mb.pin('57 mm gun', 'Mk 110 57 mm main gun.', [40, y0 + 2.4, 0], gGun); mb.pin('Mast', 'Big integrated mast on the superstructure.', [4, y0 + 22, 0], gSup);
  return mb.result();
}
function buildIndependence(def) {
  const mb = new ModelBuilder(def), L = 127;
  const gH = mb.part('Trimaran Hull', 'Aluminum trimaran: a long central hull with two outriggers (amas) gives a massive, flat deck and shallow draft.', [0, -10, 0]);
  const hull = shipHull({ rake: 3, L: L * 0.95, B: 6.5, D: 3.5, F: 6, bs: 0.8, bp: 1.4, ss: 0.1, sm: 0.9, flare: 1.15, sheer: 0.1, bowFlare: 0 }); gH.add(hull);
  [1, -1].forEach(s => { const a = shipHull({ rake: 3, L: L * 0.55, B: 2.2, D: 2.8, F: 4.5, bs: 0.75, bp: 1.2, ss: 0.2, sm: 0.6, flare: 1, sheer: 0.1 }); a.position.set(-18, 0, s * 12); gH.add(a); gH.add(box(L * 0.4, 3, 12, M(0x60676c), -18, 4.5, s * 7)); });
  const y0 = 6;
  const gDeck = mb.part('Wide Flight Deck', 'Huge, flat deck wide enough for two helicopters at once (~1,000 m² deck). Cargo bay below with side/stern ramp.', [0, 26, 0]);
  gDeck.add(prism([[-L * .5, -15], [-L * .5, 15], [L * .22, 15], [L * .38, 6], [L * .38, -6], [L * .22, -15]].map(([x, z]) => [x * 0.98, z]), y0, 0.8, M(0x4b5156)));
  deckLine(gDeck, [[-60, 0], [-20, 0]], y0 + 0.82, yel, 0.4); [[-58, 6], [-58, -6]].forEach(([x, z]) => { const h = helo(12); h.position.set(x, y0 + 0.8, z); gDeck.add(h); });
  const gSup = mb.part('Angular Superstructure', 'Stealthy, faceted aluminum island with a squared-off, tapered mast; 57 mm gun forward.', [0, 22, 0]);
  gSup.add(frustum(24, 9, 18, 7, 7, hz, 22, y0 + 0.8, 0, 0)); gSup.add(frustum(12, 7, 8, 5, 5, hzL, 24, y0 + 7.8, 0, 0)); gSup.add(box(5, 1.6, 6, gl, 26, y0 + 11, 0));
  gSup.add(frustum(4, 4, 2.4, 2.4, 9, hzD, 20, y0 + 12.8, 0, -.5)); gSup.add(frustum(2.4, 2.4, 2.0, 2.0, 2.5, blk, 19.6, y0 + 21.8, 0, 0));
  gSup.add(frustum(4, 3, 2.6, 2.2, 1.8, hzD, 44, y0, 0, -0.3));
  mb.hullDecalOn(hull, 28, 4, 2, 0.5, {}); mb.pin('Trimaran', 'Three hulls: center hull + two outriggers. (Even hull numbers: LCS 2, 4, 6…)', [-18, 1, 12], gH);
  mb.pin('Huge flat deck', 'Far larger flight deck area than Freedom.', [-40, y0 + 2, 0], gDeck); mb.pin('Faceted island', 'Angular stealth superstructure, mast on the island.', [20, y0 + 20, 0], gSup);
  return mb.result();
}
// ---------- Avenger MCM ----------
function buildAvenger(def) {
  const mb = new ModelBuilder(def), L = 68;
  const hull = shipHull({ rake: 3, L, B: 11.9, D: 3.7, F: 3.8, bs: 0.65, bp: 1.3, ss: 0.12, sm: 0.85, flare: 1.05, sheer: 0.1, above: C.haze, below: C.red });
  const gH = mb.part('Fiberglass-sheathed Wooden Hull', 'Built of wood sheathed in fiberglass and non-magnetic materials so it will not trigger magnetic mines.', [0, -8, 0]); gH.add(hull);
  const y0 = 3.8;
  const gSup = mb.part('Pilot House & Mast', 'Small low-profile superstructure with a single squat stack and short mast.', [0, 14, 0]);
  gSup.add(frustum(18, 8, 14, 7, 4, hz, 12, y0, 0, 0)); gSup.add(box(7, 1.6, 6.4, gl, 14, y0 + 4.8, 0)); gSup.add(mast(8, 0.35)); gSup.children[gSup.children.length - 1].position.set(8, y0 + 4, 0);
  gSup.add(frustum(4, 4, 3, 3, 4, hzD, -4, y0, 0, 0)); gSup.add(box(10, 1.4, 7, hz, -12, y0 + 0.7, 0));
  const gGear = mb.part('Mine-Handling Gear', 'Trapezoidal / A-frame structure at the stern launches and recovers mine sweeping and neutralization gear (SLQ-48 ROV, sweep cables).', [-22, 6, 0]);
  gGear.add(frustum(8, 9.4, 3.2, 8, 8, M(0x65706f), -25, y0, 0, 2)); gGear.add(box(3, 1.2, 8, hzD, -29, y0 + 8, 0)); gGear.add(cyl(.4, .4, 9, hzD, -27, y0 + 4, 0, 'z', 8));
  const gGun = mb.part('Gun', '30 mm / .50 cal guns forward for self-defense.', [18, 6, 0]); gGun.add(cyl(.5, .6, 1.4, hzD, 25, y0 + .7, 0)); gGun.add(cyl(.1, .1, 2.4, blk, 26, y0 + 1.4, 0, 'x', 8));
  mb.hullDecalOn(hull, 14, 3, 1.5, 0.5); mb.pin('Mine-gear structure', 'Trapezoidal structure aft for launch/recovery.', [-25, y0 + 8, 0], gGear);
  mb.pin('Low profile', 'Small ship, MCM 1–14.', [10, y0 + 7, 0], gSup);
  return mb.result();
}
// ---------- Mark VI ----------
function buildMk6(def) {
  const mb = new ModelBuilder(def), L = 25.9;
  const hull = shipHull({ rake: 3, L, B: 5.3, D: 0.9, F: 1.5, bs: 0.6, bp: 1.3, ss: 0.1, sm: 0.95, flare: 1.05, sheer: 0.1, above: C.hazeD, below: C.red });
  const gH = mb.part('Aluminum Hull', 'Fast aluminum patrol hull with twin waterjets, ~35+ knots. Used by Navy Expeditionary Combat Command.', [0, -3, 0]); gH.add(hull);
  const y0 = 1.5, gC = mb.part('Cabin', 'Small enclosed pilothouse.', [0, 3.5, 0]); gC.add(frustum(8, 4.2, 6, 3.4, 2.1, hz, -1, y0, 0, 0)); gC.add(box(2.6, 0.9, 3.2, gl, 1.2, y0 + 1.6, 0)); gC.add(mast(3, .1));
  gC.children[gC.children.length - 1].position.set(-2, y0 + 2, 0);
  const gW = mb.part('Weapons', 'Bow-mounted Mk 38 25 mm gun, plus remote-operated .50 cal / 40 mm grenade launchers aft.', [4, 3, 0]);
  gW.add(cyl(.35, .45, .9, hzD, 7.6, y0 + .45, 0)); gW.add(cyl(.07, .07, 1.5, blk, 8.3, y0 + 1, 0, 'x', 8)); gW.add(cyl(.3, .3, .8, hzD, -7, y0 + .4, 1.6)); gW.add(cyl(.3, .3, .8, hzD, -7, y0 + .4, -1.6));
  mb.pin('Small, fast boat', '85 ft, high-speed patrol craft.', [0, y0 + 2.6, 0], gC); mb.pin('Bow gun', 'Mk 38 25 mm gun.', [8, y0 + 1.5, 0], gW);
  return mb.result();
}
// ---------- LSD ----------
function buildLSD(def) {
  const hv = def.id === 'harpersferry', mb = new ModelBuilder(def), L = 186;
  const hull = shipHull({ rake: 3, L, B: 25.6, D: 6.1, F: 10.5, bs: 0.7, bp: 1.4, ss: 0.08, sm: 0.9, flare: 1.08, sheer: 0.1 });
  const gH = mb.part('Hull & Well Deck', 'Flooding well deck at the stern lets the ship ballast down and float out LCACs / landing craft through the stern gate.', [0, -14, 0]); gH.add(hull);
  const y0 = 10.5; const gW = mb.part('Well Deck', hv ? 'Smaller well deck: only 2 LCACs (vs 4 in Whidbey Island class) – trades well deck for more cargo space.' : 'Large well deck: 4 LCAC (air-cushioned landing craft).', [-18, 6, 0]);
  const wl = hv ? 30 : 50; gW.add(box(wl, 0.4, 14, M(0x2b3236), -L / 2 + wl / 2 + 2, y0 + 0.2, 0));
  for (let i = 0; i < (hv ? 2 : 4); i++) { const l = lcac(); l.scale.set(0.8, 0.8, 0.8); l.position.set(-L / 2 + 14 + i * 12.5, y0 + 1.2, (i % 2 ? 1 : -1) * (hv ? 0 : 0)); l.position.z = hv ? (i ? 5 : -5) : (i % 2 ? 4 : -4); gW.add(l); }
  const gSup = mb.part('Superstructure', 'Boxy forward superstructure with two stacks; Whidbey: big aft flight deck over the well. Harpers Ferry: extra cargo deck amidships.', [0, 22, 0]);
  gSup.add(frustum(46, 20, 40, 18, 6, hz, 16, y0, 0, 0)); gSup.add(frustum(22, 15, 18, 13, 5, hzL, 22, y0 + 6, 0, 0)); gSup.add(box(9, 2, 15, gl, 30, y0 + 12, 0));
  gSup.add(stack(7, 7, 5, hzD, -1)); gSup.children[gSup.children.length - 1].position.set(12, y0 + 6, 5); gSup.add(stack(7, 7, 5, hzD, -1)); gSup.children[gSup.children.length - 1].position.set(12, y0 + 6, -5);
  gSup.add(mast(14, .6)); gSup.children[gSup.children.length - 1].position.set(22, y0 + 11, 0);
  const gF = mb.part('Flight / Cargo Deck', hv ? 'Reduced flight deck (2 helo spots) and an enlarged cargo hold.' : 'Aft flight deck with 2 helicopter spots over the well deck.', [-8, 18, 0]);
  gF.add(box(hv ? 22 : 50, 0.6, 22, ns, hv ? -30 : -55, y0 + 0.2, 0));
  gF.add(box(hv ? 28 : 0.01, 4.5, 22, hz, hv ? -6 : 0, y0 + 2.4, 0));
  [1, -1].forEach(s => { const cr = cyl(.4, .5, 14, hzD, -2, y0 + 8, s * 12.2); gF.add(cr); gF.add(box(10, .5, .5, hzD, -2 + 3, y0 + 14, s * 12.2)); });
  mb.hullDecalOn(hull, 42, 5, 2.5, 0.5); mb.pin('Hull number', hv ? 'LSD 49–52 = Harpers Ferry (hull >48).' : 'LSD 41–48 = Whidbey Island.', [42, y0 - 3, 12], gH);
  mb.pin('Well deck', hv ? '2 LCAC.' : '4 LCAC.', [-62, y0 + 3, 0], gW);
  mb.pin('Stern gate', 'Opens so landing craft can enter/exit.', [-90, y0 - 4, 0], gW);
  mb.pin('Cranes', 'Two cranes beside the well deck.', [-2, y0 + 12, 12.4], gF);
  return mb.result();
}
// ---------- LPD ----------
function buildLPD(def) {
  const mb = new ModelBuilder(def), L = 208;
  const hull = shipHull({ rake: 3, L, B: 32, D: 7, F: 11, bs: 0.72, bp: 1.4, ss: 0.08, sm: 0.9, flare: 1.04, sheer: 0.1 });
  const gH = mb.part('Hull & Well Deck', 'Stealth-shaped hull with enclosed well deck for LCACs / AAVs and landing craft.', [0, -14, 0]); gH.add(hull);
  const y0 = 11;
  const gS = mb.part('Twin Angular Superstructures', 'Two trapezoidal (stealth) deckhouses — forward bridge house and aft house — with enclosed mast (AEM/S) with fixed radar panels. The "two trapezoids" are the giveaway.', [0, 24, 0]);
  gS.add(frustum(28, 22, 18, 14, 14, hz, 28, y0, 0, 0)); gS.add(frustum(14, 12, 10, 9, 8, hzL, 26, y0 + 14, 0, 0)); gS.add(box(6, 2.5, 8, gl, 30, y0 + 20, 0));
  gS.add(frustum(8, 8, 5, 5, 26, M(0x80878d), 18, y0 + 14, 0, 0)); gS.add(frustum(6, 6, 6, 6, 5, M(0x30363a), 18, y0 + 40, 0, 0));
  gS.add(frustum(26, 24, 16, 14, 12, hz, -22, y0, 0, 0)); gS.add(frustum(8, 8, 5, 5, 20, M(0x80878d), -22, y0 + 12, 0, 0));
  const gF = mb.part('Flight Deck & Hangar', 'Aft flight deck for 2 CH-53 / MV-22 and hangar for aircraft; secondary aviation platform.', [-10, 20, 0]);
  gF.add(box(48, 0.6, 28, ns, -78, y0 + 0.3, 0)); gF.add(box(26, 7, 24, hz, -52, y0 + 3.5, 0)); const hh = helo(14); hh.position.set(-76, y0 + 0.6, 0); gF.add(hh);
  const gW = mb.part('Well Deck', 'Floods to launch LCACs / landing craft through the stern gate.', [-22, -4, 0]); gW.add(box(46, 0.5, 14, M(0x2b3236), -60, y0 - 3, 0)); const l = lcac(); l.position.set(-60, y0 - 1.5, 0); l.scale.set(.8, .8, .8); gW.add(l);
  const gB = mb.part('Boats & Self-Defense', 'RAM launchers, Mk 46 30 mm, small boats.', [0, 8, 22]);
  [1, -1].forEach(s => { const r = rhib(8); r.position.set(8, y0 + 2, s * 15); gB.add(r); }); const c = ciws(); c.position.set(52, y0 + 1, 0); gB.add(c);
  mb.hullDecalOn(hull, 46, 6, 3, 0.5); mb.pin('Two trapezoid houses', 'Both deckhouses have sloped trapezoidal profile.', [24, y0 + 10, 0], gS); mb.pin('Enclosed mast', 'Hexagonal AEM/S enclosed mast with panel radars.', [18, y0 + 30, 0], gS);
  mb.pin('Hull number', 'San Antonio class: LPD 17+.', [46, 8, 16], gH);
  return mb.result();
}
// ---------- LHD / LHA ----------
function buildAmphib(def) {
  const am = def.id === 'america', mb = new ModelBuilder(def), L = 257;
  const hull = shipHull({ rake: 3, L, B: 32, D: 8.1, F: 13, bs: 0.78, bp: 1.7, ss: 0.07, sm: am ? 0.95 : 0.8, flare: 1.35, sheer: 0.1 });
  const gH = mb.part('Hull', am ? 'America (LHA 6–9) has a squared stern and NO well deck (aviation-centric), giving much more hangar volume.' : 'Wasp (LHD 1–8) hull with a stern well deck gate, a notch at the stern for LCACs.', [0, -30, 0]); gH.add(hull);
  const gD = mb.part('Flight Deck', 'Full-length flat flight deck for V/STOL (F-35B, AV-8B), MV-22, and helicopters. 8–9 helicopter spots.', [0, 36, 0]);
  gD.add(prism([[-L * .5, -16], [-L * .5, 16], [L * .5 - 30, 16], [L * .5 - 6, 13], [L * .5 - 6, -12], [L * .5 - 30, -16]].map(([x, z]) => [x, z * 1.22]), 13.2, 1.2, dk));
  gD.add(prism([[-L * .5 + 2, -14], [-L * .5 + 2, 14], [L * .5 - 32, 14], [L * .5 - 8, 11], [L * .5 - 8, -10], [L * .5 - 32, -14]].map(([x, z]) => [x, z * 1.2]), 14.38, 0.04, ns));
  deckLine(gD, [[100, 0], [-100, 0]], 14.5, yel, 0.4);
  for (let i = 0; i < 6; i++) { const h = helo(11); h.position.set(-90 + i * 22, 14.4, (i % 2 ? 9 : -9)); gD.add(h); }
  const gI = mb.part('Island', am ? 'Smaller, sleeker island with a SINGLE funnel/uptake integrated into the island.' : 'Large island with TWO distinct funnels / stacks and numerous masts.', [0, 58, 0]);
  if (am) { gI.add(frustum(26, 8, 20, 6.6, 11, hz, -16, 14.4, 21, -1)); gI.add(frustum(15, 7, 11, 5.4, 6, hzL, -16, 25.4, 21, 0)); gI.add(box(8, 2, 6.6, gl, -14, 33, 21)); gI.add(cyl(.8, 1.2, 14, hzD, -22, 37, 21, 'y', 8)); gI.add(box(6, 3, 1.4, M(0x30363a), -22, 44, 21)); gI.add(stack(5, 5, 3, hzD, -4)); gI.children[gI.children.length - 1].position.set(-26, 31, 21); }
  else { gI.add(frustum(42, 9.5, 34, 7.8, 14, hz, -12, 14.4, 21, -1)); gI.add(frustum(30, 8.8, 22, 7.4, 8, hzL, -12, 28.4, 21, -1)); gI.add(box(10, 2.4, 7.6, gl, -10, 36.4, 21)); gI.add(stack(6, 6, 7, hzD, -2)); gI.children[gI.children.length - 1].position.set(-26, 28, 21); gI.add(stack(6, 6, 7, hzD, -2)); gI.children[gI.children.length - 1].position.set(-4, 28, 21); gI.add(cyl(.8, 1.2, 16, hzD, -12, 40, 21, 'y', 8)); gI.add(box(6, 3, 1.4, M(0x30363a), -12, 50, 21)); }
  const gW = mb.part('Well Deck / Stern', am ? 'Squared stern — no well deck on LHA 6 and 7.' : 'Well deck for LCACs / AAVs; notch gate visible at stern.', [-40, -4, 0]);
  if (!am) { gW.add(box(8, 8, 26, M(0x22282b), -L / 2 - 0.5, 7, 0)); }
  const gE = mb.part('Elevators & Defenses', 'Deck-edge elevators (port aft + starboard fwd) move aircraft between hangar and deck; CIWS and Sea Sparrow / RAM.', [0, 20, 30]);
  [[-30, 25.5], [68, 22], [-84, -20]].forEach(([x, z]) => gE.add(box(20, 0.12, 12, M(0x6a7076), x, 14.45, z)));
  [[100, 21], [-110, 18], [-120, -20]].forEach(([x, z]) => { const c = ciws(); c.position.set(x, 11.5, z); gE.add(c); });
  mb.hullDecalOn(hull, L * .32, 7, 3.5, 0.5);
  mb.pin(am ? 'Single funnel island' : 'Twin funnel island', am ? 'Compact island with one stack.' : 'Two stacks side by side on the island.', [-12, 30, 21], gI);
  mb.pin(am ? 'Squared stern (no well deck)' : 'Stern well deck gate', am ? 'LHA 6–7: no well deck.' : 'Wasp class: well deck with stern gate.', [-L / 2, 8, 0], gW);
  mb.pin('V/STOL flight deck', 'Full-length deck for F-35B, MV-22 and helicopters.', [50, 15, 0], gD);
  mb.pin('Hull number', am ? 'America class: LHA 6–9+.' : 'Wasp class: LHD 1–8.', [L * .32, 10, 17], gH);
  return mb.result();
}

import { addShipDetail } from './shipdetail.js';
const RAW = {
  nimitz: d => carrierBuild2(d, 'nimitz'), ford: d => carrierBuild2(d, 'ford'),
  ticonderoga: buildCG2, burke: buildDDG2, zumwalt: buildZumwalt2,
  freedom: S3.buildFreedom, independence: S3.buildIndependence, avenger: S3.buildAvenger, mk6: S3.buildMk6,
  whidbey: S3.buildLSD, harpersferry: S3.buildLSD, sanantonio: S3.buildLPD, wasp: S3.buildAmphib, america: S3.buildAmphib,
};
export const SHIP_BUILDERS = Object.fromEntries(Object.entries(RAW).map(([id, fn]) => [id, d => { const m = fn(d); addShipDetail(m, id); return m; }]));
