// Detailed small ships & amphibs: LCS (Freedom / Independence), Avenger MCM, Mark VI, LSD, LPD, LHD/LHA.
// +X bow, +Y up, +Z starboard, waterline y=0.
import * as THREE from 'three';
import { M, C, box, cyl, sph, cone, frustum, prism, loft, shipHull, ModelBuilder, rail, gritTex, tube } from './geo.js';
import { MAT } from './parts.js';
import { gun5, vls, ciws, ram, spyPanel, latticeMast, stack, house, bridge, deckJet, deckHelo, rhib, lcac, bowDetails } from './shipfit.js';
import { inPoly, fitOnDeck, stripe, dashed, edgeRails, fyOf, pa, deckMat, HZ as hz, HZD as hzD, HZL as hzL } from './ships2.js';

const blk = MAT.black, wht = M(0xe8eaec, { r: 0.6 }), yel = M(0xd8b436, { r: 0.6 }), orange = M(0xe0652a, { r: 0.7 }), dkm = M(0x2b3236, { r: 0.8 }), radarM = M(0x30363a, { r: 0.5, m: 0.4 }), gl = MAT.glass;
const helo = (len = 14) => deckHelo(len / 15);
const seeded = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };

// disruptive camouflage patches that follow the flared hull side
function camoPatches(hull, x0, x1, seed = 3) {
  const g = new THREE.Group(), R = seeded(seed), cols = [0x7a858d, 0x5d6870, 0x9aa4ab].map(c => M(c, { r: 0.85 }));
  for (let x = x0; x < x1;) {
    const len = 2.5 + R() * 4.5, xc = Math.min(x + len / 2, x1), st = hull.userData.at(xc), ang = Math.atan2(st.b * (st.fl - 1), st.f);
    [1, -1].forEach(s => {
      const h = 0.8 + R() * 1.6, yc = st.f * (0.25 + R() * 0.55), z = st.b * (1 + (st.fl - 1) * yc / st.f) + 0.04;
      const p = box(len, h, 0.03, cols[Math.floor(R() * 3)], xc, yc, s * z); p.rotation.x = s * ang; g.add(p);
    });
    x += len * (0.55 + R() * 0.5);
  }
  return g;
}
// painted landing spot: white ring + cross
function spot(parent, x, y, z, r = 3.5, deck = M(0x4b5156)) {
  parent.add(cyl(r, r, 0.04, wht, x, y, z, 'y', 36)); parent.add(cyl(r - 0.28, r - 0.28, 0.06, deck, x, y + 0.01, z, 'y', 36));
  parent.add(box(r * 1.5, 0.07, 0.25, wht, x, y + 0.03, z)); parent.add(box(0.25, 0.07, r * 1.5, wht, x, y + 0.03, z));
}
const whip = (h, mat = MAT.steel) => cyl(0.03, 0.03, h, mat, 0, h / 2, 0, 'y', 4);
function lifeRaft(m = orange) { const g = new THREE.Group(), c = new THREE.Group(); c.add(cyl(0.45, 0.45, 1.6, m, 0, 0.5, 0, 'z', 14)); c.add(box(0.2, 0.1, 1.6, MAT.dark, 0, 0.05, 0)); c.rotation.y = Math.PI / 2; g.add(c); return g; }   // canister lies fore-aft on its cradle
function lightBar(parent, x, y, z, n = 3, w = 0.6) { for (let i = 0; i < n; i++) parent.add(sph(0.07, M(0xffe9a0, { r: 0.3 }), x + (i - (n - 1) / 2) * w, y, z)); }
function rhibCradle(len = 8, w = 1.6) { const g = new THREE.Group(); g.add(rhib(len)); g.add(box(len * 0.9, 0.3, w, hzD, 0, -0.1, 0)); return g; }
// half-width of the flared hull side at height y (station x)
function sideZ(hull, x, y) { const st = hull.userData.at(x); return st.b * (1 + (st.fl - 1) * Math.min(Math.max(y, 0) / st.f, 1)); }
// cantilevered sponson shelf with tapered bracket, welded to the hull side (side s = +1 starboard / -1 port); returns the centre z for gear on top
function sponson(parent, hull, x, y, s, w = 5, d = 5, mat = M(0x6f7a80, { r: 0.7 })) {
  const ze = sideZ(hull, x, y), zc = ze + d / 2 - 1.2;
  parent.add(box(w, 0.5, d, mat, x, y - 0.25, s * zc));
  parent.add(frustum(w * 0.45, d, w * 0.95, d, 2.6, mat, x, y - 3.1, s * zc, 0));
  return s * zc;
}
// radar dish with rotating group
function dishRadar(mb, parent, x, y, z, w = 5, speed = 2.5) { const d = new THREE.Group(); d.add(box(0.28, 1.3, w, radarM)); d.add(box(0.5, 0.5, 0.5, hzD, 0, -0.9, 0)); d.position.set(x, y, z); parent.add(d); mb.spin(d, 'y', speed); return d; }
// deckhouse window strips on each side of a box house
// window strip hugging a sloped house side: base/top half-depth z0->z1 over height h; centred on z-offset zc
function windowBand(parent, x, y, zc, len, z0, z1, h, yrel, hh = 0.9) { const zh = z0 + (z1 - z0) * yrel / h, tilt = Math.atan2(z0 - z1, h); [1, -1].forEach(s => { const b = box(len, hh, 0.06, gl, x, y + yrel, zc + s * (zh + 0.04)); b.rotation.x = -s * tilt; parent.add(b); }); }

// ===================================== FREEDOM (LCS 1,3,...) =====================================
export function buildFreedom(def) {
  const mb = new ModelBuilder(def), L = 115;
  const hull = shipHull({ rake: 3, L, B: 17.5, D: 3.9, F: 6, bs: 0.72, bp: 1.7, ss: 0.15, sm: 0.9, flare: 1.15, sheer: 0.1, bowFlare: 0.6, above: C.haze, below: C.red });
  const fy = fyOf(hull);
  const gH = mb.part('Steel Monohull', 'Semi-planing steel monohull with a wide transom; four waterjets (two steerable outer, two boost inner) give 40+ knots. Painted in a disruptive "dazzle" camouflage.', [0, -10, 0]);
  gH.add(hull); gH.add(camoPatches(hull, -52, 44, 7)); gH.add(edgeRails(hull, -56, 52, fy(0) - 0.1, 4)); gH.add(bowDetails(52, fy(52) - 0.2, 3.6));
  [-6.2, -2.1, 2.1, 6.2].forEach((z, i) => gH.add(cyl(i % 3 === 0 ? 0.95 : 0.75, 0.95, 1.9, MAT.burnt, -L / 2 - 0.6, -1.4, z, 'x', 18)));   // waterjet outlets
  const y0 = fy(0);
  const gGun = mb.part('57 mm Gun', 'Mk 110 57 mm gun on the bow, in a faceted stealth shield, controlled by the MK 46 electro-optical director.', [34, 8, 0]);
  gGun.add(pa(cyl(1.6, 1.9, 0.6, dkm, 0, 0, 0, 'y', 20), 40, fy(40), 0));
  { const t = new THREE.Group(); t.add(frustum(3.6, 2.8, 2.4, 2.0, 1.9, M(0x8a9298, { r: 0.6 }), 0, 0.3, 0, 0.7)); t.add(cyl(0.11, 0.11, 3.6, MAT.black, 2.8, 1.3, 0, 'x', 10)); t.add(cyl(0.18, 0.18, 0.9, MAT.black, 1.2, 1.3, 0, 'x', 10)); t.position.set(40, fy(40), 0); gGun.add(t); }
  gGun.add(pa(box(2.4, 1.7, 2.2, hzD), 31, fy(31) + 0.85, 0)); // anchor handling / forward stores
  const gSup = mb.part('Aluminum Superstructure', 'Boxy, angular aluminum deckhouse with an integrated mast and a large forward-sloping bridge window band.', [0, 22, 0]);
  gSup.add(pa(house(34, 14, 6.6, 28, 11, hz, { dx: 1.2, rows: 2 }), 6, y0, 0)); gSup.add(pa(house(18, 10, 4.2, 12, 7.5, hzL, { dx: 1, rows: 1 }), 12, y0 + 6.6, 0));
  gSup.add(pa(bridge(9.5, 11.5, 2.6, hzL), 15, y0 + 11.6, 0)); gSup.add(pa(box(8.4, 0.3, 12.5, hzD), 15, y0 + 13.1, 0)); [1, -1].forEach(s => gSup.add(pa(box(3.5, 0.28, 2.4, hzL), 15.8, y0 + 11.2, s * 7.4)));  // bridge wings
  const mastG = new THREE.Group(); mastG.add(frustum(6.4, 6.4, 3.6, 3.6, 9.5, hz, 0, 0, 0, -0.3)); mastG.add(frustum(4.2, 4.2, 2.2, 2.2, 3.6, hzD, 0, 9.5, 0, 0)); mastG.add(box(4.6, 0.3, 4.6, hzD, 0, 13.3, 0)); mastG.add(sph(1.5, M(0xd9dde0, { r: 0.4 }), 0, 14.7, 0, 1, 0.9, 1)); mastG.add(whip(4.5)); mastG.children[mastG.children.length - 1].position.y = 13.3; mastG.position.set(3, y0 + 6.6, 0); gSup.add(mastG);
  [1, -1].forEach(s => gSup.add(pa(spyPanel(3.2, 3.2), 6, y0 + 9.4, s * 3.1, -s * Math.PI / 2 + (s > 0 ? 0 : 0))));
  gSup.add(pa(stack(3.4, 3.4, 2.6, hzD, -0.4), -8.5, y0 + 6.6, 3.6)); gSup.add(pa(stack(3.4, 3.4, 2.6, hzD, -0.4), -8.5, y0 + 6.6, -3.6)); // uptakes
  windowBand(gSup, 6, y0, 0, 26, 7, 5.5, 6.6, 3.2, 1.0);
  const gDeck = mb.part('Flight Deck & Hangar', 'Aft flight deck for an MH-60R/S plus MQ-8 Fire Scout; a roller-door hangar sits between deck and superstructure. SeaRAM defends the hangar roof.', [-26, 4, 0]);
  gDeck.add(pa(box(25, 0.5, 16.2, deckMat(0.1, '#474d52')), -44, y0 + 0.25, 0));
  gDeck.add(pa(box(22, 5.2, 14.6, hz), -21, y0 + 2.6, 0)); gDeck.add(pa(box(0.3, 4.2, 10, dkm), -32.2, y0 + 2.6, 0)); // hangar + roller door
  gDeck.add(pa(ram(), -15, y0 + 5.2, 0)); gDeck.add(pa(box(3, 1.2, 3, hzD), -26, y0 + 5.8, 4));
  spot(gDeck, -45, y0 + 0.52, 0, 3.8, M(0x474d52)); const h1 = helo(14); h1.position.set(-44, y0 + 0.55, 0); gDeck.add(h1);
  dashed(gDeck, [-56, 0], [-33, 0], y0 + 0.53, 2.4, 1.6, yel, 0.25);
  gDeck.add(edgeRails({ userData: { at: x => ({ b: 8.0, fl: 1.0 }) } }, -56, -34, y0 + 0.5, 4));
  [-L / 2 - 0.2].forEach(x => { gDeck.add(pa(box(0.5, 2.8, 12, dkm), x, y0 - 0.9, 0)); }); // stern ramp / door frame
  const gBoat = mb.part('Boats & Mission Bay', 'Side-launched 11 m RHIBs in davit cradles; the mission bay under the flight deck takes modular mission packages (surface warfare / ASW / mine countermeasures).', [0, 4, 22]);
  [1, -1].forEach(s => { const r = rhibCradle(9, 1.2); r.scale.z = 0.7; r.position.set(-9, y0 + 0.4, s * 8.0); gBoat.add(r); gBoat.add(pa(box(0.5, 2.4, 0.5, hzD), -13.2, y0 + 1.2, s * 8.0)); gBoat.add(pa(box(0.5, 2.4, 0.5, hzD), -4.8, y0 + 1.2, s * 8.0)); });
  [1, -1].forEach(s => gBoat.add(pa(lifeRaft(), 18, y0 + 0.55, s * 8.0)));
  mb.hullDecalOn(hull, 30, 4.4, 2.2, 0.5, {}); mb.hullDecalOn(hull, -50, 3.6, 1.8, 0.5, {});
  mb.pin('Camouflage hull', 'Freedom is the camo-painted, monohull LCS. (Odd hull numbers: LCS 1, 3, 5…)', [8, 3.5, 9.2], gH);
  mb.pin('Monohull', 'One hull — contrast with the three-hulled Independence.', [-10, 1, 8.8], gH);
  mb.pin('57 mm gun', 'Mk 110 57 mm main gun.', [42, fy(42) + 3.2, 0], gGun); mb.pin('Integrated mast', 'Tall enclosed mast with radar and sensors built into the superstructure.', [3, y0 + 21, 0], gSup);
  mb.pin('Flight deck', 'Aft deck for MH-60 and MQ-8.', [-44, y0 + 2, 0], gDeck);
  return mb.result();
}

// ===================================== INDEPENDENCE (LCS 2,4,...) =====================================
export function buildIndependence(def) {
  const mb = new ModelBuilder(def), L = 127, y0 = 8.2;
  const gH = mb.part('Trimaran Hull', 'Aluminum trimaran: a slender central hull with two outriggers (amas) gives a massive, flat deck, shallow draft and great stability. ~40+ knots.', [0, -10, 0]);
  const hull = shipHull({ rake: 3, L: L * 0.95, B: 6.8, D: 3.8, F: 7, bs: 0.8, bp: 1.4, ss: 0.1, sm: 0.9, flare: 1.15, sheer: 0.05, bowFlare: 0, above: C.haze }); gH.add(hull);
  [1, -1].forEach(s => { const a = shipHull({ rake: 2, L: L * 0.58, B: 2.5, D: 2.4, F: 4.5, bs: 0.78, bp: 1.2, ss: 0.2, sm: 0.7, flare: 1, sheer: 0.05 }); a.position.set(-16, 0, s * 12.2); gH.add(a); gH.add(box(L * 0.5, 2.6, 5.6, M(0x606a70), -16, 5.2, s * 9)); });
  // wet-deck / side walls under the wide deck
  const outline = [[-L * 0.49, -16], [-L * 0.49, 16], [L * 0.17, 16], [L * 0.30, 7], [L * 0.43, 1.3], [L * 0.43, -1.3], [L * 0.30, -7], [L * 0.17, -16]];   // wide deck sweeps down to meet the bow of the centre hull
  const gD = mb.part('Wide Flight Deck', 'Huge, flat deck (~1,000 m²) with room for two helicopters at once; a mission bay and stern ramp sit under it. This deck is what makes the Independence look so wide.', [0, 26, 0]);
  gD.add(prism(outline, 4.4, 2.6, M(0x7b858b))); gD.add(prism(outline.map(([x, z]) => [x * 0.985, z * 0.985]), y0 - 1.2, 1.4, deckMat(0.1, '#474d52')));
  gD.add(prism(outline.map(([x, z]) => [x * 0.97, z * 0.97]), y0 + 0.2, 0.08, deckMat(0.11, '#4b5156')));
  gD.add(rail([[-L * 0.49, 15.4], [L * 0.17, 15.4], [L * 0.30, 6.5], [L * 0.42, 1.0]], y0 + 0.2, 1.05)); gD.add(rail([[-L * 0.49, -15.4], [L * 0.17, -15.4], [L * 0.30, -6.5], [L * 0.42, -1.0]], y0 + 0.2, 1.05));
  spot(gD, -48, y0 + 0.3, -6, 3.8); spot(gD, -48, y0 + 0.3, 6, 3.8); [-6, 6].forEach(z => { const h = helo(13); h.position.set(-48, y0 + 0.3, z); h.rotation.y = z < 0 ? 0 : 0; gD.add(h); });
  dashed(gD, [-60, 0], [-12, 0], y0 + 0.28, 3, 2, yel, 0.3); dashed(gD, [-60, -14], [-60, 14], y0 + 0.28, 3, 2, wht, 0.25);
  const gSup = mb.part('Angular Superstructure', 'Faceted, stealth-shaped aluminum island with a tapering squared-off mast; a 57 mm gun sits forward on the narrow bow section.', [0, 22, 0]);
  gSup.add(pa(frustum(26, 14, 18, 10, 6.4, hz, 0, 0, 0, 1.6), 6, y0, 0)); gSup.add(pa(frustum(16, 10, 10, 7, 4.5, hzL, 0, 0, 0, 1.4), 9, y0 + 6.4, 0)); gSup.add(pa(bridge(7.4, 9.6, 2.4, hzL), 12, y0 + 10.9, 0));
  gSup.add(pa(frustum(4.6, 4.6, 3.0, 3.0, 11, hzD, 0, 0, 0, 0), 2, y0 + 6.4, 0)); gSup.add(pa(frustum(3.0, 3.0, 2.2, 2.2, 5, hz, 0, 0, 0, 0), 2, y0 + 17.4, 0)); gSup.add(pa(box(3.4, 0.3, 3.4, hzD), 2, y0 + 22.5, 0));
  gSup.add(pa(sph(1.3, M(0xd9dde0, { r: 0.4 }), 0, 0, 0, 1, 0.9, 1), 2, y0 + 23.6, 0)); gSup.add(pa(whip(4), 2, y0 + 22.6, 0));
  [1, -1].forEach(s => { gSup.add(pa(spyPanel(3.2, 3.2), 3.6, y0 + 10, s * 2.0, -s * Math.PI / 2.6)); gSup.add(pa(stack(3.0, 4.2, 2.2, hzD, -0.3), -11, y0 + 6.6, s * 5.5)); });
  windowBand(gSup, 6, y0, 0, 22, 7, 5, 6.4, 3.4, 1.0);
  gSup.add(pa(ram(), -20, y0 + 6.6, 0)); gSup.add(pa(box(20, 6.6, 18, hz), -18, y0 + 3.3, 0)); gSup.add(pa(box(0.3, 5, 11, dkm), -28.2, y0 + 3.0, 0)); // hangar
  const gGun = mb.part('57 mm Gun & Bow', 'Mk 110 57 mm gun forward on the tapered bow deck.', [34, 8, 0]);
  { const t = new THREE.Group(); t.add(cyl(1.6, 1.9, 0.6, dkm, 0, 0, 0, 'y', 20)); t.add(frustum(3.6, 2.8, 2.4, 2.0, 1.9, M(0x8a9298, { r: 0.6 }), 0, 0.3, 0, 0.7)); t.add(cyl(0.11, 0.11, 3.6, MAT.black, 2.8, 1.3, 0, 'x', 10)); t.position.set(L * 0.28, y0 + 0.2, 0); gGun.add(t); }
  gGun.add(pa(bowDetails(L * 0.36 - 1, y0 + 0.2, 2.0), 0, 0, 0));
  const gB = mb.part('Boats & Mission Bay', 'Rigid inflatable boats launch from a side door and the stern ramp; mission modules (SUW/MCM/ASW) fit in the bay.', [0, 4, 22]);
  [1, -1].forEach(s => { const r = rhibCradle(9); r.position.set(-8, y0 + 0.3, s * 12.6); gB.add(r); });
  mb.hullDecalOn(hull, 26, 4, 2, 0.5, {}); mb.pin('Trimaran', 'Three hulls: center hull + two outriggers. (Even hull numbers: LCS 2, 4, 6…)', [-16, 1, 12.2], gH);
  mb.pin('Huge flat deck', 'Far larger flight deck area than Freedom.', [-38, y0 + 2, 0], gD); mb.pin('Faceted island', 'Angular stealth superstructure with mast on the island.', [2, y0 + 20, 0], gSup);
  mb.pin('57 mm gun', 'Mk 110 on the bow.', [L * 0.28 + 2, y0 + 3, 0], gGun);
  return mb.result();
}

// ===================================== AVENGER (MCM 1) =====================================
export function buildAvenger(def) {
  const mb = new ModelBuilder(def), L = 68;
  const hull = shipHull({ rake: 2, L, B: 11.9, D: 3.7, F: 3.8, bs: 0.68, bp: 1.3, ss: 0.12, sm: 0.85, flare: 1.04, sheer: 0.12, above: C.haze, below: C.red });
  const fy = fyOf(hull), y0 = fy(0);
  const gH = mb.part('Fiberglass-sheathed Wooden Hull', 'Built of oak and Douglas fir, sheathed in fiberglass, with non-magnetic engines, so she will not trigger magnetic mines. Slow (14 kn) but extremely quiet.', [0, -8, 0]);
  gH.add(hull); gH.add(edgeRails(hull, -30, 28, y0 - 0.1, 3)); gH.add(bowDetails(30, fy(30) - 0.2, 2.2));
  gH.add(cyl(0.5, 0.5, 1.1, MAT.burnt, -L / 2 - 0.2, -1.6, 0, 'x', 14)); [1.8, -1.8].forEach(z => gH.add(cyl(0.9, 0.9, 0.25, MAT.dark, -L / 2 + 3, -3.45, z, 'y', 14)));  // rudder & props
  const gSup = mb.part('Pilot House & Mast', 'Compact pilot house with 360° visibility, a tall lattice mast carrying radar, and a single squat stack aft of it.', [0, 14, 0]);
  gSup.add(pa(house(20, 8.4, 3.4, 16, 7, hz, { dx: 0.8, rows: 1 }), 6, y0, 0)); gSup.add(pa(bridge(8, 7.2, 2.3, hzL), 9, y0 + 4.55, 0)); gSup.add(pa(box(8.6, 0.25, 7.8, hzD), 9, y0 + 5.9, 0));
  gSup.add(pa(latticeMast(8, 2.4, 1, { levels: 3 }), 5, y0 + 3.4, 0)); gSup.add(pa(box(2.2, 0.3, 3.6, radarM), 5, y0 + 11.5, 0));
  gSup.add(pa(stack(3.4, 4.4, 2.8, hzD, -0.3), -3.5, y0 + 3.4, 0)); gSup.add(pa(box(8, 3.4, 6.6, hz), -3.5, y0 + 1.7, 0));   // aft engine casing the stack stands on
  gSup.add(pa(box(8, 1.6, 6.6, hz), -10, y0 + 0.8, 0)); [1, -1].forEach(s => gSup.add(pa(lifeRaft(), 2, y0 + 3.4, s * 2.9)));
  const gGear = mb.part('Mine-Handling Gear', 'A-frame, winches, reels and a large crane aft launch and recover sweep gear, the SLQ-48 mine neutralization vehicle (an ROV on a cable) and mine-hunting sonar.', [-22, 6, 0]);
  gGear.add(pa(box(14, 0.35, 10, deckMat(0.12, '#474d52')), -22, y0 + 0.2, 0));
  // A-frame gantry across the stern
  [1, -1].forEach(s => { gGear.add(tube([[-28, y0, s * 4], [-28.5, y0 + 5.2, s * 1.4]], 0.17, hzD, 8)); });
  gGear.add(tube([[-28.5, y0 + 5.2, -1.4], [-28.5, y0 + 5.2, 1.4]], 0.2, hzD, 8)); gGear.add(cyl(0.14, 0.14, 4, MAT.steel, -28.5, y0 + 4.2, 0, 'y', 6));
  // winch / reel drums
  [3, -3].forEach(s => gGear.add(cyl(1.5, 1.5, 1.8, M(0x5a6268), -20, y0 + 1.6, s, 'z', 18))); gGear.add(cyl(1.1, 1.1, 2.6, orange, -16, y0 + 1.2, 0, 'z', 18));
  // SLQ-48 vehicle on deck
  { const r = new THREE.Group(); r.add(loft([{ x: 1.2, w: 0.05, t: 0.05, b: 0.05 }, { x: 0.5, w: 0.55, t: 0.5, b: 0.4 }, { x: -1.2, w: 0.6, t: 0.5, b: 0.4 }, { x: -1.5, w: 0.2, t: 0.2, b: 0.2 }], orange, { seg: 12 })); r.position.set(-23, y0 + 0.78, 2.3); gGear.add(r); }
  gGear.add(pa(rhib(6.2), -10, y0 + 1.45, -0.3));   // boat stowed on the aft casing
  gGear.add(pa(cyl(0.3, 0.3, 4.4, hzD, 0, 0, 0, 'y', 10), -8, y0 + 2.4, 2.5)); gGear.add(tube([[-8, y0 + 4.5, 2.5], [-14, y0 + 6.5, 2.5]], 0.14, hzD, 6));  // boom crane
  const gGun = mb.part('Guns', '.50 cal machine guns and a 30 mm self-defense mount (on some hulls) forward, with a small bow chock and capstan.', [18, 6, 0]);
  gGun.add(pa(cyl(0.5, 0.6, 1.2, hzD, 0, 0, 0, 'y', 12), 24, fy(24) + 0.6, 0)); gGun.add(pa(cyl(0.12, 0.12, 2.0, blk, 0, 0, 0, 'x', 8), 25.2, fy(24) + 1.0, 0)); gGun.add(pa(box(1.2, 1.1, 1.2, hz), 21, fy(21) + 0.55, 0));
  mb.hullDecalOn(hull, 14, 3, 1.5, 0.5); mb.pin('Mine-gear aft', 'Gantry, winches and sweep gear aft are the giveaway.', [-24, y0 + 6, 0], gGear);
  mb.pin('Wooden hull', 'Non-magnetic wooden hull. Avenger class: MCM 1–14.', [10, 2, 5.5], gH); mb.pin('Low profile', 'Small ship, short mast.', [6, y0 + 11, 0], gSup);
  return mb.result();
}

// ===================================== MARK VI =====================================
export function buildMk6(def) {
  const mb = new ModelBuilder(def), L = 25.9;
  const hull = shipHull({ rake: 1.5, L, B: 5.3, D: 0.9, F: 1.5, bs: 0.62, bp: 1.3, ss: 0.1, sm: 0.95, flare: 1.08, sheer: 0.3, above: C.haze, below: C.red });
  const fy = fyOf(hull), y0 = fy(0);
  const gH = mb.part('Aluminum Hull', 'Fast aluminum patrol hull with twin waterjets, 35+ knots, a foam-filled fender collar and a small stern boat ramp. Run by Navy Expeditionary Combat Command.', [0, -3, 0]);
  gH.add(hull);
  [1, -1].forEach(s => { const fm = M(0x2a2f33, { r: 0.95 }), pts = []; for (let x = -10.5; x <= 6.01; x += 1.65) pts.push([x, fy(x) - 0.3, s * (sideZ(hull, x, fy(x) - 0.3) + 0.12)]);
    gH.add(tube(pts, 0.3, fm, 12)); [pts[0], pts[pts.length - 1]].forEach(p => gH.add(sph(0.3, fm, p[0], p[1], p[2]))); });  // fender collar follows the hull gunwale
  [1, -1].forEach(s => gH.add(cyl(0.34, 0.34, 0.9, MAT.burnt, -L / 2 - 0.4, -0.2, s * 1.1, 'x', 12)));
  gH.add(pa(box(2.4, 0.18, 3.0, hzD), -L / 2 + 1.4, y0 + 0.1, 0));
  const gC = mb.part('Pilothouse', 'Enclosed pilothouse with wraparound windows, hardtop and a mast with radar, comms whips and an electro-optical sensor.', [0, 3.5, 0]);
  gC.add(pa(frustum(8.4, 4.2, 6.6, 3.6, 2.2, hz, 0, 0, 0, 0.6), -2, y0, 0)); { const fw = box(0.06, 0.8, 3.2, gl, 2.04, y0 + 1.4, 0); fw.rotation.z = 0.136; gC.add(fw); } windowBand(gC, -1.8, y0, 0, 5.2, 2.1, 1.8, 2.2, 1.4, 0.8);
  gC.add(pa(box(7.2, 0.18, 3.8, hzD), -2.2, y0 + 2.3, 0)); gC.add(pa(box(0.5, 1.1, 0.8, hzD), -3, y0 + 2.9, 0)); gC.add(pa(box(1.4, 0.18, 0.5, radarM), -3, y0 + 3.5, 0));
  [-4.6, -3.4].forEach((x, i) => { const w = whip(2.2 + i); w.position.set(x, y0 + 2.4, i ? -1.2 : 1.2); gC.add(w); }); gC.add(pa(sph(0.28, radarM, 0, 0, 0), -1.6, y0 + 2.6, 0));
  gC.add(pa(box(3.5, 1.1, 3.4, hz), -9.2, y0 + 0.55, 0)); gC.add(pa(box(2.4, 0.9, 2.4, hzL), -11.2, y0 + 0.45, 0)); [1, -1].forEach(s => gC.add(pa(cyl(0.2, 0.2, 1.2, hzD, 0, 0, 0, 'y', 8), -8.4, y0 + 1.5, s * 1.2)));   // exhaust trunks / engine hatches
  const gW = mb.part('Weapons', 'Mk 38 Mod 2 25 mm chain gun on the bow, remote .50 cal / 40 mm grenade launcher mounts amidships and aft, plus pintle-mounted machine guns.', [4, 3, 0]);
  gW.add(pa(cyl(0.4, 0.5, 0.55, hzD, 0, 0, 0, 'y', 12), 8.8, fy(8.8) + 0.3, 0)); gW.add(pa(box(1.0, 0.7, 0.8, M(0x7a8288), 0, 0, 0), 8.9, fy(8.8) + 0.9, 0)); gW.add(pa(cyl(0.065, 0.065, 1.6, blk, 0, 0, 0, 'x', 8), 9.9, fy(8.8) + 1.0, 0));
  [1, -1].forEach(s => { gW.add(pa(cyl(0.25, 0.3, 0.6, hzD, 0, 0, 0, 'y', 10), -6.6, y0 + 0.3, s * 1.7)); gW.add(pa(cyl(0.05, 0.05, 1.0, blk, 0, 0, 0, 'x', 6), -6.0, y0 + 0.85, s * 1.7)); });
  gW.add(pa(cyl(0.3, 0.3, 0.6, hzD, 0, 0, 0, 'y', 10), -11.2, y0 + 1.2, 0)); gW.add(pa(cyl(0.055, 0.055, 0.9, blk, 0, 0, 0, 'x', 6), -10.7, y0 + 1.6, 0));
  gW.add(rail([[-11.8, 1.9], [-4, 2.0], [4, 1.7], [7, 0.8]], y0, 0.9)); gW.add(rail([[-11.8, -1.9], [-4, -2.0], [4, -1.7], [7, -0.8]], y0, 0.9));
  mb.hullDecalOn(hull, 4, 2.4, 1.1, 0.6);
  mb.pin('Small, fast boat', '85 ft, high-speed patrol craft.', [-2, y0 + 3.2, 0], gC); mb.pin('Bow gun', 'Mk 38 25 mm gun.', [9, y0 + 2, 0], gW); mb.pin('Fender collar', 'Foam collar around the hull for boarding and coming alongside.', [0, y0 + 0.3, 2.9], gH);
  return mb.result();
}

// ===================================== LSD: WHIDBEY ISLAND / HARPERS FERRY =====================================
export function buildLSD(def) {
  const hv = def.id === 'harpersferry', mb = new ModelBuilder(def), L = 186;
  const hull = shipHull({ rake: 3, L, B: 25.6, D: 6.1, F: 10.5, bs: 0.7, bp: 1.4, ss: 0.08, sm: 0.9, flare: 1.08, sheer: 0.1, above: C.haze });
  const fy = fyOf(hull), y0 = fy(0);
  const gH = mb.part('Hull & Well Deck', 'Flooding well deck at the stern lets the ship ballast down and float out LCACs / landing craft through the stern gate.', [0, -14, 0]);
  gH.add(hull); gH.add(edgeRails(hull, -88, 82, y0 - 0.1, 4)); gH.add(bowDetails(86, fy(86) - 0.2, 5));
  gH.add(pa(box(0.8, 7.2, 20, dkm), -L / 2 - 0.1, y0 - 4.4, 0)); gH.add(pa(box(0.5, 0.5, 22, hzD), -L / 2 - 0.05, y0 - 0.5, 0));   // stern gate frame
  const gW = mb.part('Well Deck', hv ? 'Smaller well deck: only 2 LCACs (vs 4 in Whidbey Island class); the freed space is a large cargo-vehicle deck.' : 'Large well deck: 4 LCAC (air-cushioned landing craft); the stern gate lowers to become a ramp.', [-18, 6, 0]);
  const wl = hv ? 30 : 50; gW.add(pa(box(wl, 0.4, 15, M(0x2b3236)), -L / 2 + wl / 2 + 2, 3.1, 0));
  for (let i = 0; i < (hv ? 2 : 4); i++) { const l = lcac(); l.scale.setScalar(0.62); l.position.set(-L / 2 + 14 + i * 12.5, 3.3, hv ? (i ? 3.8 : -3.8) : (i % 2 ? 3.4 : -3.4)); gW.add(l); }
  { const l = lcac(); l.scale.setScalar(0.7); l.position.set(-L / 2 - 8, 0.62, 0); gW.add(l); gW.add(pa(box(12, 0.3, 16, M(0x3a4147)), -L / 2 - 6, 0.47, 0)); }  // one craft leaving over the lowered gate
  const gSup = mb.part('Superstructure', 'Boxy forward superstructure with two stacks and a lattice mast. Whidbey: huge aft flight deck over the well. Harpers Ferry: extra cargo deck amidships.', [0, 22, 0]);
  gSup.add(pa(house(52, 22, 9, 44, 18, hz, { dx: 1.5, rows: 2 }), 22, y0, 0)); gSup.add(pa(house(30, 16, 5.5, 22, 12, hzL, { dx: 1.2, rows: 2 }), 26, y0 + 9, 0));
  gSup.add(pa(bridge(11, 16, 3, hzL), 33, y0 + 14.5, 0)); gSup.add(pa(box(10, 0.3, 17, hzD), 33, y0 + 16, 0)); [1, -1].forEach(s => gSup.add(pa(box(4, 0.3, 3, hzL), 34.4, y0 + 13.9, s * 9.2)));
  [1, -1].forEach(s => gSup.add(pa(stack(8, 7, 5.6, hzD, -1.4), 8, y0 + 9, s * 5.6))); gSup.add(pa(box(20, 0.6, 7, hzD), 8, y0 + 9, 0));
  gSup.add(pa(latticeMast(17, 5.6, 2.2, { levels: 5 }), 24, y0 + 14.5, 0)); dishRadar(mb, gSup, 24, y0 + 32, 0, 5, 2.2); gSup.add(pa(box(2.2, 0.4, 5.2, radarM), 24, y0 + 24, 0));
  gSup.add(pa(ciws(), 52.5, fy(52.5), 0)); gSup.add(pa(ciws(), 0, y0 + 9.3, 0)); gSup.add(pa(ram(), 57, fy(57), 5.5)); [1, -1].forEach(s => { const r = rhibCradle(8, 2.4); r.scale.z = 0.9; r.position.set(6, y0 + 0.45, s * 12.5); gSup.add(r); });
  windowBand(gSup, 22, y0, 0, 44, 11, 9, 9, 3.4, 1.1); gSup.add(pa(sph(1.2, M(0xd9dde0, { r: 0.4 }), 0, 0, 0, 1, 0.9, 1), 24, y0 + 35, 0));
  const gF = mb.part('Flight / Cargo Deck', hv ? 'Reduced flight deck (2 helo spots) and an enlarged cargo-vehicle hold.' : 'Aft flight deck with 2 helicopter spots over the well deck.', [-8, 18, 0]);
  gF.add(pa(box(hv ? 24 : 54, 0.6, 24, deckMat(0.07, '#474d52')), hv ? -76 : -63, y0 + 0.2, 0));
  if (hv) gF.add(pa(box(30, 5.4, 24, hz), -48, y0 + 2.7, 0));
  spot(gF, hv ? -77 : -80, y0 + 0.55, 0, 4.2); const hz1 = helo(15); hz1.position.set(hv ? -77 : -80, y0 + 0.6, 0); gF.add(hz1); if (!hv) { spot(gF, -56, y0 + 0.55, 0, 4.2); const h2 = helo(15); h2.position.set(-56, y0 + 0.6, 0); gF.add(h2); }
  [1, -1].forEach(s => { gF.add(pa(cyl(0.45, 0.55, 15, hzD, 0, 0, 0, 'y', 10), -22, y0 + 7.5, s * 11.9)); gF.add(pa(box(14, 0.55, 0.6, hzD), -15, y0 + 14.5, s * 11.9)); gF.add(pa(box(3, 1.8, 2, hz), -22, y0 + 1, s * 11.9)); });
  if (!hv) gF.add(rail([[-90, 11.8], [-36, 11.8]], y0 + 0.5, 1.05)), gF.add(rail([[-90, -11.8], [-36, -11.8]], y0 + 0.5, 1.05));
  mb.hullDecalOn(hull, 42, 5, 2.5, 0.5); mb.pin('Hull number', hv ? 'LSD 49–52 = Harpers Ferry (hull >48).' : 'LSD 41–48 = Whidbey Island.', [42, y0 - 3, 12], gH);
  mb.pin('Well deck', hv ? '2 LCAC.' : '4 LCAC.', [-62, y0 - 4, 0], gW); mb.pin('Stern gate', 'Opens so landing craft can enter/exit.', [-L / 2, y0 - 4, 0], gW);
  mb.pin('Cranes', 'Two cranes beside the well deck.', [-22, y0 + 12, 12.4], gF); mb.pin('Twin stacks', 'Two funnels behind the mast.', [8, y0 + 16, 5.6], gSup);
  return mb.result();
}

// ===================================== LPD: SAN ANTONIO =====================================
export function buildLPD(def) {
  const mb = new ModelBuilder(def), L = 208;
  const hull = shipHull({ rake: 3, L, B: 32, D: 7, F: 11, bs: 0.72, bp: 1.4, ss: 0.08, sm: 0.9, flare: 1.04, sheer: 0.1, above: C.haze });
  const fy = fyOf(hull), y0 = fy(0);
  const gH = mb.part('Hull & Well Deck', 'Stealth-shaped hull with an enclosed well deck for LCACs / AAVs, and a vehicle stowage deck with ramps. ~25 knots.', [0, -14, 0]);
  gH.add(hull); gH.add(edgeRails(hull, -96, 90, y0 - 0.1, 4)); gH.add(bowDetails(94, fy(94) - 0.2, 5.5));
  gH.add(pa(box(0.8, 8, 21, dkm), -L / 2 - 0.1, y0 - 4.5, 0));
  const gS = mb.part('Twin Angular Superstructures', 'Two stealth-shaped trapezoidal deckhouses — a forward bridge/combat house and an aft house/hangar — joined by the same flat roof line. The "two trapezoids" are the giveaway.', [0, 24, 0]);
  gS.add(pa(frustum(30, 24, 18, 14, 13, hz, 0, 0, 0, 0), 26, y0, 0)); gS.add(pa(frustum(16, 14, 11, 9, 7, hzL, 0, 0, 0, 0), 27, y0 + 13, 0)); gS.add(pa(bridge(8, 12, 2.6, hzL), 30.5, y0 + 20, 0)); gS.add(pa(box(8.4, 0.3, 12.6, hzD), 30.5, y0 + 21.5, 0));
  windowBand(gS, 26, y0, 0, 22, 12, 7, 13, 5.5, 1.3);
  // AEM/S enclosed mast: hexagonal tower with radar panels
  const am = new THREE.Group(); am.add(cyl(4.2, 5.2, 24, M(0x8a9298, { r: 0.6 }), 0, 12, 0, 'y', 6)); am.add(cyl(5.4, 4.4, 3, M(0x30363a, { r: 0.6 }), 0, 25.5, 0, 'y', 6)); am.add(cyl(4.6, 4.6, 0.4, hzD, 0, 27.2, 0, 'y', 6)); am.add(whip(4)); am.children[am.children.length - 1].position.y = 27.2;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const p = spyPanel(3.2, 3.2); p.position.set(Math.cos(a) * 4.1, 14, Math.sin(a) * 4.1); p.rotation.y = -a; am.add(p); }
  am.position.set(22.5, y0 + 13, 0); gS.add(am);
  gS.add(pa(frustum(26, 24, 16, 14, 12, hz, 0, 0, 0, 0), -26, y0, 0)); windowBand(gS, -26, y0, 0, 20, 12, 7, 12, 4.5, 1.1); gS.add(pa(box(5, 1.4, 5, hzD), -26, y0 + 12, 0));
  gS.add(pa(frustum(8, 8, 5, 5, 4, M(0x80878d), 0, 0, 0, 0), -26, y0 + 12.4, 0)); gS.add(pa(ciws(), -30, y0 + 12, 0)); gS.add(pa(ram(), 40, y0, 8));
  [1, -1].forEach(s => { gS.add(pa(stack(6, 6, 2.6, hzD, -0.4), -21.2, y0 + 12, s * 5.4)); gS.add(pa(cyl(0.9, 0.9, 1.6, MAT.dark, 0, 0, 0, 'y', 14), 58, y0 + 0.8, s * 11.8)); });
  const gF = mb.part('Flight Deck & Hangar', 'Aft flight deck for 1 CH-53 / 2 MV-22 and a hangar for aircraft; secondary aviation platform.', [-10, 20, 0]);
  gF.add(pa(box(55, 0.6, 28, deckMat(0.07, '#474d52')), -76.5, y0 + 0.3, 0)); gF.add(pa(box(26, 7.4, 24, hz), -52, y0 + 3.7, 0)); gF.add(pa(box(0.3, 6, 16, dkm), -65.1, y0 + 3.4, 0));
  spot(gF, -84, y0 + 0.65, 0, 5); spot(gF, -68, y0 + 0.65, 0, 5); const hh = helo(16); hh.position.set(-84, y0 + 0.7, 0); gF.add(hh);
  gF.add(rail([[-104, 13.8], [-64, 13.8]], y0 + 0.6, 1.05)); gF.add(rail([[-104, -13.8], [-64, -13.8]], y0 + 0.6, 1.05));
  const gW = mb.part('Well Deck', 'Floods to launch LCACs / landing craft through the stern gate; AAVs and vehicles drive in from the vehicle deck.', [-22, -4, 0]);
  gW.add(pa(box(46, 0.5, 14, M(0x2b3236)), -60, 3.2, 0)); const l = lcac(); l.position.set(-62, 3.45, 0); l.scale.setScalar(0.7); gW.add(l);
  const gB = mb.part('Boats & Self-Defense', 'Davit-launched RHIBs, RAM launchers, Mk 46 30 mm guns and CIWS.', [0, 8, 22]);
  [1, -1].forEach(s => { const r = rhibCradle(9); r.position.set(4, y0 + 2.4, s * 14.6); gB.add(r); gB.add(pa(box(0.5, 4.2, 0.5, hzD), -0.3, y0 + 2.1, s * 14.6)); gB.add(pa(box(0.5, 4.2, 0.5, hzD), 8.3, y0 + 2.1, s * 14.6)); });
  gB.add(pa(ciws(), 66, fy(66), 0)); [1, -1].forEach(s => { gB.add(pa(ram(), 72, fy(72), s * 8)); });
  mb.hullDecalOn(hull, 46, 6, 3, 0.5); mb.pin('Two trapezoid houses', 'Both deckhouses have a sloped trapezoidal profile.', [26, y0 + 10, 0], gS); mb.pin('Enclosed mast', 'Hexagonal AEM/S enclosed mast with panel radars.', [20, y0 + 36, 0], gS);
  mb.pin('Hull number', 'San Antonio class: LPD 17+.', [46, 8, 16], gH); mb.pin('Hangar & flight deck', 'Aft deck for MV-22 / CH-53 / helicopters.', [-80, y0 + 2, 0], gF);
  return mb.result();
}

// ===================================== LHD / LHA =====================================
export function buildAmphib(def) {
  const am = def.id === 'america', mb = new ModelBuilder(def), L = 257, DY = 14.4;
  const hull = shipHull({ rake: 3, L, B: 32, D: 8.1, F: 13, bs: 0.78, bp: 1.7, ss: 0.07, sm: am ? 0.95 : 0.8, flare: 1.35, sheer: 0.1, above: C.haze });
  const fy = fyOf(hull);
  const gH = mb.part('Hull', am ? 'America (LHA 6–9) has a squared stern and NO well deck (aviation-centric), giving much more hangar volume.' : 'Wasp (LHD 1–8) hull with a stern well deck gate, a notch at the stern for LCACs.', [0, -30, 0]);
  gH.add(hull); gH.add(bowDetails(112, fy(112) - 0.2, 6));
  [1, -1].forEach(s => { for (let i = 0; i < 4; i++) { const x = -66 + i * 8; gH.add(pa(rhibCradle(9, 2.6), x, 9.5, s * (sideZ(hull, x, 9.5) + 1.0))); } });   // boats hang against the flared hull side
  const gD = mb.part('Flight Deck', 'Full-length flat flight deck for V/STOL (F-35B, AV-8B), MV-22 and helicopters; 9 landing spots. Painted with spot numbers, centerline and deck-edge lights.', [0, 36, 0]);
  // flight-deck outline follows the hull's own deck edge all the way round the bow (no overhang, no gutter)
  const ez = x => { const st = hull.userData.at(x); return st.b * st.fl - 0.1; };
  const dxs = []; for (let x = -L / 2; x < L / 2 - 3; x += 7) dxs.push(x); dxs.push(L / 2 - 3);
  const dkPts = [...dxs.map(x => [x, ez(x)]), ...dxs.slice().reverse().map(x => [x, -ez(x)])];
  gD.add(prism(dkPts, 13.2, 1.2, M(0x3e444a)));
  const topPts = dkPts.map(([x, z]) => [x * 0.99, z * 0.985]); gD.add(prism(topPts, DY - 0.02, 0.06, deckMat(0.05, '#555c61')));
  dashed(gD, [L * .5 - 16, 0], [-L * .5 + 10, 0], DY + 0.06, 5, 3, yel, 0.4); dashed(gD, [L * .5 - 22, -8], [-L * .5 + 8, -8], DY + 0.06, 4, 3, wht, 0.22); dashed(gD, [L * .5 - 22, 8], [-L * .5 + 8, 8], DY + 0.06, 4, 3, wht, 0.22);
  const spots = [-104, -78, -52, -26, 0, 26, 52, 78, 104];   // numbered landing spots along the deck (alternate sides)
  spots.forEach((x, i) => { const z = i % 2 ? 9.5 : -9.5; if (i !== 4) spot(gD, x, DY + 0.03, z, 3.6, M(0x555c61)); });
  const rxs = []; for (let x = -L * .5 + 4; x < L * .5 - 14; x += 6) rxs.push(x);
  [1, -1].forEach(s => gD.add(rail(rxs.map(x => [x, s * (ez(x) - 0.35)]), DY, 1.1)));   // deck-edge safety rail stands on the deck, inside the edge
  [-1, 1].forEach(s => { for (let x = -120; x < 100; x += 10) gD.add(box(0.5, 0.2, 0.5, M(0xff4d2e, { r: 0.4 }), x, DY + 0.11, s * (ez(x) - 0.9))); });
  // parked aircraft
  [[-104, -9.5], [-78, 9.5], [-52, -9.5], [26, 9.5], [78, 9.5], [104, -9.5]].forEach(([x, z], i) => { const h = helo(12); h.position.set(x, DY + 0.05, z); h.rotation.y = i % 2 ? 0.2 : -0.2; gD.add(h); });
  [[-12, 9.5, 0.9], [-30, -10.5, 0.9], [14, 9.5, 0.9], [-112, 9.5, 0.9]].forEach(([x, z, sc]) => { const j = deckJet('hornet', { fold: true }); j.scale.setScalar(sc * 0.82); j.position.set(x, DY + 0.05, z); j.rotation.y = Math.PI; gD.add(j); });
  [[34, 16], [68, 16], [-70, -16]].forEach(([x0, z0]) => { const [x, z] = fitOnDeck(x0, z0, 10, 6, topPts); gD.add(pa(box(20, 0.06, 12, M(0x6a7076)), x, DY + 0.04, z)); stripe(gD, [[x - 10, z - 6], [x + 10, z - 6], [x + 10, z + 6], [x - 10, z + 6], [x - 10, z - 6]], DY + 0.08, yel, 0.3); });
  // island
  const gI = mb.part('Island', am ? 'America’s island is smaller and sleeker, with a SINGLE funnel/uptake integrated into it.' : 'Wasp’s island is large, with TWO distinct funnels / stacks and numerous masts.', [0, 58, 0]);
  const iz = 18.5;
  // island rests on a deck-edge sponson that carries it out to the hull side
  gI.add(box(am ? 28 : 44, 2.6, 3.4, M(C.haze, { r: 0.85 }), am ? -16 : -12, DY - 1.3 + 0.02, 21.9));
  if (am) {
    gI.add(frustum(26, 8.4, 20, 6.8, 11, hz, -16, DY, iz, -1)); gI.add(frustum(15, 6.6, 11, 5.6, 6, hzL, -16, DY + 11, iz, 0)); gI.add(bridge(8, 7, 2.4, hzL).translateX(-14).translateY(DY + 18.2).translateZ(iz)); gI.add(box(9, 0.28, 7.6, hzD, -14, DY + 19.6, iz));
    gI.add(cyl(1, 1.4, 12, hzD, -14, DY + 25.7, iz, 'y', 10)); gI.add(box(6, 3, 1.4, radarM, -14, DY + 32.5, iz)); gI.add(pa(stack(5.4, 5, 3.4, hzD, -2), -25, DY + 11, iz)); gI.add(pa(ram(), -20, DY + 17, iz));
  } else {
    gI.add(frustum(42, 9.8, 34, 8, 14, hz, -12, DY, iz, -1)); gI.add(frustum(20, 8.2, 15, 7.2, 8, hzL, -8, DY + 14, iz, -0.5)); gI.add(bridge(10, 7.2, 2.6, hzL).translateX(-6.5).translateY(DY + 23.3).translateZ(iz)); gI.add(box(11, 0.28, 7.8, hzD, -6.5, DY + 24.88, iz));
    gI.add(pa(stack(5.6, 5.2, 7, hzD, -2), -27, DY + 14, iz)); gI.add(pa(stack(5.6, 5.2, 7, hzD, -2), -21, DY + 14, iz));
    gI.add(pa(latticeMast(14, 4.2, 1.8, { levels: 4 }), -13.6, DY + 22, iz)); gI.add(box(2, 0.4, 5.6, radarM, -13.6, DY + 36.1, iz));
  }
  dishRadar(mb, gI, am ? -14 : -13.6, DY + (am ? 35.15 : 37.4), iz, 5.4, 2.4); gI.add(pa(ciws(), am ? -7.9 : 2.9, DY + (am ? 11 : 14), iz));
  windowBand(gI, am ? -16 : -12, DY, iz, am ? 22 : 34, am ? 4.2 : 4.9, am ? 3.4 : 4.0, am ? 11 : 14, 6.4, 1.3);
  const gW = mb.part('Well Deck / Stern', am ? 'Squared stern — no well deck on LHA 6 and 7.' : 'Well deck for LCACs / AAVs; the gate is visible at the stern.', [-40, -4, 0]);
  if (!am) { gW.add(pa(box(1.2, 9, 24, M(0x22282b)), -L / 2 - 0.2, 7, 0)); gW.add(pa(box(40, 0.5, 14, M(0x2b3236)), -L / 2 + 22, 4, 0)); const lc = lcac(); lc.scale.setScalar(0.7); lc.position.set(-L / 2 + 22, 5, 0); gW.add(lc); }
  else gW.add(pa(box(1.4, 11, 26, hzD), -L / 2 - 0.1, 7, 0));
  const gE = mb.part('Elevators & Defenses', 'Deck-edge elevators (port aft + starboard fwd) move aircraft between hangar and deck; CIWS, Sea Sparrow and RAM guard the sponsons.', [0, 20, 30]);
  [[100, 1], [-110, 1], [-120, -1], [96, -1]].forEach(([x, sg]) => { const c = ciws(); c.position.set(x, 11.5, sponson(gE, hull, x, 11.5, sg, 5, 5.5)); gE.add(c); });
  [[60, 1], [-96, 1]].forEach(([x, sg]) => { const r = ram(); r.position.set(x, 11.5, sponson(gE, hull, x, 11.5, sg, 5, 5.5)); gE.add(r); });
  mb.hullDecalOn(hull, L * .32, 7, 3.5, 0.5);
  mb.pin(am ? 'Single funnel island' : 'Twin funnel island', am ? 'Compact island with one stack.' : 'Two stacks side by side on the island.', [-12, DY + 18, 21], gI);
  mb.pin(am ? 'Squared stern (no well deck)' : 'Stern well deck gate', am ? 'LHA 6–7: no well deck.' : 'Wasp class: well deck with stern gate.', [-L / 2, 8, 0], gW);
  mb.pin('V/STOL flight deck', 'Full-length deck for F-35B, MV-22 and helicopters.', [50, DY + 1, 0], gD);
  mb.pin('Hull number', am ? 'America class: LHA 6–9+.' : 'Wasp class: LHD 1–8.', [L * .32, 10, 17], gH);
  return mb.result();
}
