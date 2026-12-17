// High-detail surface combatants.  +X bow, +Y up, +Z starboard, water at y=0.
import * as THREE from 'three';
import { M, C, SK, box, cyl, sph, cone, frustum, prism, loft, foil, shipHull, ModelBuilder, rail, gritTex, tube, at, grp } from './geo.js';
import { MAT } from './parts.js';
import { gun5, agsTurret, vls, ciws, ram, spyPanel, latticeMast, stack, house, bridge, deckJet, deckHelo, rhib, lcac, bowDetails, F } from './shipfit.js';

const hz = M(0x8a9298, { r: 0.6, m: 0.15 }), hzD = M(0x6a7278, { r: 0.65, m: 0.2 }), hzL = M(0xa6adb2, { r: 0.55, m: 0.15 }), dk = M(0x4e5559, { r: 0.9, m: 0.05 });
const blk = MAT.black, wht = M(0xe8eaec, { r: 0.6 }), yel = M(0xd8b436, { r: 0.6 }), radarM = M(0x30363a, { r: 0.5, m: 0.4 });
const deckMat = (rep = 0.12, base = '#5a6064') => new THREE.MeshStandardMaterial({ map: gritTex(rep, base), roughness: 0.95, metalness: 0.05 });
function stripe(parent, pts, y, mat = wht, w = 0.35) { for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0); const m = box(L, 0.05, w, mat, (x0 + x1) / 2, y, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); parent.add(m); } }
function dashed(parent, p0, p1, y, dash = 3, gap = 2, mat = wht, w = 0.35) { const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.floor(L / (dash + gap)), a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); for (let i = 0; i < n; i++) { const t = (i * (dash + gap) + dash / 2) / L; const m = box(dash, 0.05, w, mat, p0[0] + (p1[0] - p0[0]) * t, y, p0[1] + (p1[1] - p0[1]) * t); m.rotation.y = -a; parent.add(m); } }
function edgeRails(hull, x0, x1, y, step = 4, side = [1, -1]) { const g = new THREE.Group(); side.forEach(s => { const pts = []; for (let x = x0; x <= x1; x += step) { const st = hull.userData.at(x); pts.push([x, s * (st.b * st.fl - 0.35)]); } g.add(rail(pts, y, 1.05)); }); return g; }
// same, but each rail run follows the sheered deck height (hull sections' .f)
function edgeRailsF(hull, x0, x1, step = 4) { const g = new THREE.Group(); [1, -1].forEach(s => { let prev = null; for (let x = x0; x <= x1 + 1e-6; x += step) { const st = hull.userData.at(x), p = [x, s * (st.b * st.fl - 0.35)]; if (prev) g.add(rail([prev, p], hull.userData.at((prev[0] + x) / 2).f - 0.1, 1.05)); prev = p; } }); return g; }
const helo = (len = 14) => deckHelo(len / 15);
const fyOf = hull => x => hull.userData.at(x).f;
const hwOf = (hull, x) => { const s = hull.userData.at(x); return s.b * s.fl; };
const pa = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };

// ============================ CARRIERS ============================

// ---- keep painted markings / parked gear on the deck: clip to the deck outline polygon ----
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const inMargin = (x, z, P, m) => inPoly(x, z, P) && inPoly(x + m, z, P) && inPoly(x - m, z, P) && inPoly(x, z + m, P) && inPoly(x, z - m, P);
function clipIntervals(p0, p1, P, m) { const n = Math.max(40, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 0.5)), out = []; let st = null;
  for (let i = 0; i <= n; i++) { const t = i / n, ok = inMargin(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, P, m); if (ok && st === null) st = t; if (st !== null && (!ok || i === n)) { const e = ok ? t : (i - 1) / n; if (e > st) out.push([st, e]); st = null; } } return out; }
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function stripeIn(parent, p0, p1, y, mat, w, P, m = 0.8) { clipIntervals(p0, p1, P, m).forEach(([a, b]) => stripe(parent, [lerp2(p0, p1, a), lerp2(p0, p1, b)], y, mat, w)); }
function dashedIn(parent, p0, p1, y, dash, gap, mat, w, P, m = 0.8) { clipIntervals(p0, p1, P, m).forEach(([a, b]) => dashed(parent, lerp2(p0, p1, a), lerp2(p0, p1, b), y, dash, gap, mat, w)); }
// nudge a footprint (half-size mx,mz) toward the deck centreline until it sits fully on the deck
function fitOnDeck(x, z, mx, mz, P) { const ok = (zz) => [[mx, mz], [mx, -mz], [-mx, mz], [-mx, -mz]].every(([dx, dz]) => inPoly(x + dx, zz + dz, P)); let zz = z, k = 0; while (!ok(zz) && k++ < 200) zz -= Math.sign(zz) * 0.5; return [x, zz]; }
function carrierDeckPts(L) { const hl = L / 2; return [[-hl, -17], [-hl + 12, 40], [hl * 0.55, 38], [hl - 20, 31], [hl - 4, 11], [hl - 4, -19], [hl - 35, -34], [hl * 0.2, -36], [-hl * 0.15, -38], [-hl + 8, -24]].map(([x, z]) => [x, z * 0.86]); }
export function carrierBuild(def, cls) {
  const mb = new ModelBuilder(def), L = 333, ford = cls === 'ford';
  const pts = carrierDeckPts(L), deckEdge = (x, sg) => { let z = 5; while (inPoly(x, sg * (z + 0.25), pts)) z += 0.25; return z; };
  const hull = shipHull({ L, B: 41, D: 12, F: 18, bs: 0.78, bp: 4.5, ss: 0.08, sm: 0.9, flare: 1.62, below: C.red, above: 0x858d93, sheer: 0.05, bowFlare: 1.2, rake: 5 });
  const gHull = mb.part('Hull', 'Steel hull below the flight deck: berthing, the hangar bay, magazines and machinery. 2 (A1B on Ford) nuclear reactors drive four shafts, giving 30+ knots.', [0, -35, 0]); gHull.add(hull);
  // sponsons, anchor, bulb, screw guards
  [1, -1].forEach(s => { [-90, 60, 105].forEach(x => gHull.add(box(16, 1.2, 6, M(0x40474c), x, 25.2, s * (deckEdge(x, s) - 2.4)))); for (let x = -120; x <= 100; x += 4) gHull.add(box(4.2, 0.5, 1.4, M(0x40474c), x, 25.5, s * (deckEdge(x, s) - 0.5))); });
  gHull.add(sph(3, hz, L / 2 - 6, -6, 0, 3.5, 1.4, 1));
  [1, -1].forEach(s => { gHull.add(cyl(0.5, 0.6, 30, MAT.dark, -L / 2 + 8, -5, s * 6, 'x', 8)); gHull.add(cyl(0.5, 0.6, 22, MAT.dark, -L / 2 + 9, -8, s * 11, 'x', 8)); gHull.add(cyl(3.0, 3.0, 0.5, M(0x8c6a3c, { m: 0.9, r: 0.35 }), -L / 2 - 2, -8, s * 11, 'x', 5)); gHull.add(cyl(3.0, 3.0, 0.5, M(0x8c6a3c, { m: 0.9, r: 0.35 }), -L / 2 - 2, -8, s * 4, 'x', 5)); });
  // ---- hangar ----
  const gHang = mb.part('Hangar Bay', 'Enclosed bay under the flight deck where aircraft are stored and maintained; elevators carry aircraft up to the flight deck.', [0, 12, 0]);
  gHang.add(prism(pts.map(([x, z]) => [x, z]), 18, 7.85, hz)); gHang.add(box(L * 0.6, 0.3, 36, M(0x40474c), -L * 0.04, 18.2, 0)); for (let i = 0; i < 8; i++) gHang.add(box(0.5, 7, 36.5, hzD, -L * 0.3 + i * 24, 22, 0));
  [1, -1].forEach(s => { for (let i = 0; i < 4; i++) gHang.add(box(10, 5.5, 0.15, MAT.dark, -90 + i * 40, 21.5, s * (deckEdge(-90 + i * 40, s) + 0.02))); });
  // ---- flight deck ----
  const gDeck = mb.part('Flight Deck', 'Over 4.5 acres of angled flight deck. Catapults launch aircraft off the bow and waist; arresting wires catch landing aircraft on the angled landing area.', [0, 40, 0]);
  gDeck.add(prism(pts, 25.8, 1.6, deckMat(0.12)));
  gDeck.add(prism(pts.map(([x, z]) => [x * 1.004, z * 1.012]), 25.7, 0.25, M(0x30363a)));
  // edge walkway line + landing area markings
  stripe(gDeck, [...pts, pts[0]].map(([x, z]) => [x * 0.99, z * 0.985]), 27.42, wht, 0.3);
  // angled landing area: dashed centreline + two solid edge lines, clipped to the deck; arresting wires cross it
  { const sl = -0.158, zc = x => -6 + sl * (x + 150), ang = Math.atan(-sl), off = 10.5 / Math.cos(ang), A = x => [x, zc(x)];
    dashedIn(gDeck, A(-158), A(60), 27.45, 4, 3, wht, 0.35, pts); stripeIn(gDeck, [-158, zc(-158) + off], [60, zc(60) + off], 27.45, wht, 0.4, pts); stripeIn(gDeck, [-158, zc(-158) - off], [60, zc(60) - off], 27.45, wht, 0.4, pts);
    const pv = [Math.sin(ang), Math.cos(ang)]; for (let i = 0; i < 4; i++) { const cx = -122 + i * 11, cz = zc(cx); stripeIn(gDeck, [cx - pv[0] * 12, cz - pv[1] * 12], [cx + pv[0] * 12, cz + pv[1] * 12], 27.5, M(0x2a2f33, { m: 0.8, r: 0.4 }), 0.18, pts, 0.6); } }
  stripeIn(gDeck, [120, 0], [-60, 0], 27.45, yel, 0.3, pts); dashedIn(gDeck, [150, 4], [-70, 4], 27.45, 5, 4, yel, 0.25, pts); dashedIn(gDeck, [150, -4], [-70, -4], 27.45, 5, 4, yel, 0.25, pts);
  // elevators with edge striping
  const elevPos = ford ? [[-60, 22], [20, 24], [-62, -34]] : [[-70, 25], [-5, 27], [60, 25], [-92, -31]];
  elevPos.forEach(([x0e, z0e], ei) => { const [x, z] = fitOnDeck(x0e, z0e, 13, 7.5, pts); elevPos[ei] = [x, z]; gDeck.add(box(26, 0.14, 15, M(0x666d72), x, 27.46, z)); stripe(gDeck, [[x - 13, z - 7.5], [x + 13, z - 7.5], [x + 13, z + 7.5], [x - 13, z + 7.5], [x - 13, z - 7.5]], 27.55, yel, 0.4); });
  // catapults: track slot + shuttle + JBD
  const cats = [[[40, 9], [142, 6]], [[40, -9], [142, -6]], [[76, 26], [135, 20]], [[48, 22], [95, 28]]];
  cats.forEach(([a, b], i) => { stripeIn(gDeck, a, b, 27.5, blk, 0.5, pts, 0.8); stripeIn(gDeck, a, b, 27.55, M(0x555c61), 0.14, pts, 0.8); const jx = a[0] - 6, jz = a[1]; const jbd = box(0.4, 3.2, 8, M(0x6a7076, { m: 0.5 })); jbd.position.set(jx, 27.6 + 1.2, jz); jbd.rotation.z = 0.55; gDeck.add(jbd); });
  // LSO platform, deck-edge lights, "safety nets" along waist
  gDeck.add(box(5, 1.4, 3, M(0x40474c), -157, 25.2, -(deckEdge(-157, -1) + 0.9))); gDeck.add(box(2.2, 0.8, 1.5, M(0xd8742a), -157, 26.2, -(deckEdge(-157, -1) + 0.9)));
  // ---- island ----
  const gIsl = mb.part('Island', ford ? 'Smaller, slimmer island set ~150 ft farther AFT and farther outboard than a Nimitz island. Houses the bridge, flight control ("Pri-Fly") and the Dual Band Radar. Fewer masts.' : 'Large starboard island: bridge, flight control (Pri-Fly), radars and the funnel-like uptake. Sits roughly amidships, with multiple lattice masts.', [0, 70, 0]);
  const ix = ford ? -52 : 6, y0 = 27.4, isW = ford ? 26 : 40, isD = ford ? 8 : 9.5;
  let iz = 20; { let zEdge = 99; for (let x = ix - isW / 2; x <= ix + isW / 2; x += 1) { let z = 20; while (inPoly(x, z + 0.25, pts)) z += 0.25; zEdge = Math.min(zEdge, z); } iz = zEdge - isD / 2 - 0.4; }   // island stands fully on the deck, outboard edge at the deck edge
  if (ford) {
    gIsl.add(pa(house(26, 8, 18, 20, 6.4, hz, { dx: -2, rows: 3 }), ix, y0, iz)); gIsl.add(pa(house(18, 6.2, 9, 14, 5.4, hzL, { dx: -1, rows: 2 }), ix - 1, y0 + 18, iz));
    gIsl.add(pa(bridge(12, 7.4, 3.4, hzL), ix - 1, y0 + 28.7, iz)); gIsl.add(pa(bridge(7, 6.6, 3, hzL), ix - 2, y0 + 32.0, iz));
    gIsl.add(pa(frustum(8, 3, 6, 2.4, 20, hzD, 0, 0, 0, -1), ix - 8, y0 + 18, iz - 1)); // radar mast stalk
    [1, -1].forEach(s => { const p = box(0.5, 5.5, 5.8, radarM); p.position.set(ix - 8 - 1 + 0.4, y0 + 33, iz - 1 + s * 1.55); p.rotation.y = Math.PI / 2; gIsl.add(p); });   // DBR arrays flush on the radar tower sides
    gIsl.add(pa(latticeMast(14, 2.4, 1.2), ix - 9, y0 + 38, iz - 1));
    const sp = new THREE.Group(); sp.add(box(0.3, 1.6, 6)); sp.children[0].material = radarM; sp.position.set(ix - 2, y0 + 34.4, iz); gIsl.add(sp); mb.spin(sp, 'y', 2.2);
  } else {
    gIsl.add(pa(house(40, 9.5, 17, 30, 8, hz, { dx: -1, rows: 3 }), ix, y0, iz)); gIsl.add(pa(house(22, 7.6, 8, 18, 6.6, hzL, { dx: -1, rows: 2 }), ix + 3, y0 + 17, iz));
    gIsl.add(pa(bridge(16, 7.4, 3.2, hzL), ix + 2, y0 + 26.6, iz)); gIsl.add(pa(bridge(11, 7.0, 3.2, hzL), ix + 1, y0 + 29.8, iz)); gIsl.add(pa(box(14, 0.5, 7.6, hzD), ix + 1, y0 + 31.6, iz));
    gIsl.add(pa(stack(7, 6.5, 14, hzD, -1.5), ix - 10, y0 + 17, iz));
    gIsl.add(pa(latticeMast(20, 4.0, 1.6), ix - 3, y0 + 31.85, iz)); gIsl.add(pa(latticeMast(14, 3.0, 1.4), ix + 6, y0 + 31.85, iz));
    const spn = new THREE.Group(); spn.add(box(0.5, 2.6, 8, radarM)); spn.add(box(0.8, 0.4, 1.2, hzD)); spn.position.set(ix - 3, y0 + 53.1, iz); gIsl.add(spn); mb.spin(spn, 'y', 2.4); // SPS-48 style
    const sp2 = new THREE.Group(); sp2.add(box(0.4, 1.4, 6, radarM)); sp2.position.set(ix + 6, y0 + 47.5, iz); gIsl.add(sp2); mb.spin(sp2, 'y', 3.0);
    gIsl.add(pa(sph(1.6, wht, 0, 0, 0, 1, 0.8, 1), ix + 1.5, y0 + 32.6, iz - 1.5)); gIsl.add(pa(cone(1.1, 3.5, hzL), ix + 1.5, y0 + 33.4, iz + 2.5));
  }
  // ---- self-defense ----
  const gWpn = mb.part('Self-Defense', 'RIM-162 ESSM / RAM launchers and Phalanx CIWS in sponsons around the deck edge.', [0, 22, 24]);
  const wp = ford ? [[120, 30], [-120, 36], [-130, -26], [100, -30]] : [[130, 32], [-100, 38], [-140, -24], [120, -28]];
  const edgeZ = (x, sg) => { let z = 20; while (inPoly(x, sg * (z + 0.25), carrierDeckPts(L))) z += 0.25; return z; };
  wp.forEach(([x, z0], i) => { const sg = Math.sign(z0), z = sg * (edgeZ(x, sg) + 1.5); gWpn.add(box(10, 1.6, 8, M(0x40474c), x, 25.0, z)); const c = i % 2 ? ram() : ciws(); c.position.set(x, 25.8, z); gWpn.add(c); });
  [[-20, 35], [-80, -33]].forEach(([x, z]) => { gWpn.add(box(7, 1.0, 5, M(0x40474c), x, 25.3, z)); const c = ram(); c.position.set(x, 25.8, z); gWpn.add(c); });
  // ---- air wing ----
  const gAir = mb.part('Air Wing', 'Embarked air wing: ~65 aircraft — F/A-18E/F, EA-18G, F-35C, E-2D, MH-60R/S and CMV-22B.', [0, 55, 0]);
  const jets = [[-105, 6], [-95, 17], [-125, 18], [-122, 33], [-75, 5], [-60, 28], [-30, 36], [20, 33], [112, 24], [88, 8], [128, 22], [-8, 33]];
  jets.forEach(([x0j, z0j], i) => { const e2 = i % 6 === 3, [x, z] = fitOnDeck(x0j, z0j, e2 ? 9 : 6, e2 ? 9 : 6, pts); const j = deckJet(e2 ? 'e2' : 'hornet', { fold: i % 2 }); j.position.set(x, 27.4, z); j.rotation.y = (i % 2 ? 1 : -1) * (0.15 + (i % 3) * 0.2) + (i > 7 ? Math.PI : 0); gAir.add(j); });
  [[-50, -22], [90, -20]].forEach(([x0h, z0h], i) => { const [x, z] = fitOnDeck(x0h, z0h, 6, 6, pts); const h = deckHelo(0.9); h.position.set(x, 27.5, z); h.rotation.y = 0.4 + i; gAir.add(h); });
  mb.hullDecalOn(hull, L * 0.28, 8, 4, 0.5, { color: '#f4f4f2' }); gIsl.add(box(0.1, 0.1, 0.1, hz));
  mb.pin('Angled flight deck', 'Landing area angled off the centerline so aircraft that miss the wires ("bolter") can go around without hitting parked jets.', [-70, 28, -26], gDeck);
  mb.pin(ford ? 'Island (far aft)' : 'Island (amidships)', ford ? 'Ford: island is smaller and ~140 ft further aft than Nimitz.' : 'Nimitz: bigger island, more amidships, with two prominent lattice masts.', [ix, y0 + 22, iz], gIsl);
  mb.pin(ford ? 'EMALS catapults' : 'Steam catapults', ford ? 'Ford replaces steam catapults with Electromagnetic Aircraft Launch System (EMALS) and AAG arresting gear.' : 'Four steam catapults: two on the bow, two in the waist.', [105, 28, 6], gDeck);
  mb.pin('Aircraft elevators', ford ? 'Ford: 3 elevators (two starboard, one port aft).' : 'Nimitz: 4 elevators (3 starboard, 1 port aft).', [elevPos[1][0], 28, elevPos[1][1]], gDeck);
  mb.pin('Hull number', ford ? 'Ford class: CVN 78–83.' : 'Nimitz class: CVN 68–77.', [L * 0.28, 24, 20], gHull);
  mb.pin('Phalanx CIWS', 'Close-in weapon system, last-ditch defense against missiles/small boats.', [wp[0][0], 29, wp[0][1]], gWpn);
  return mb.result();
}

// ============================ TICONDEROGA / BURKE ============================
function sprayCommon(mb, hull, gH, y0) { return null; }
export function buildCG(def) {
  const mb = new ModelBuilder(def), L = 173, y0 = 7.4;
  const hull = shipHull({ L, B: 16.8, D: 9.5, F: 7.4, bs: 0.62, bp: 1.4, ss: 0.1, sm: 0.8, flare: 1.18, sheer: 0.22, bowFlare: 1.2, rake: 3, above: 0x858d93 });
  const gH = mb.part('Hull', 'Spruance-derived hull with raised forecastle. Gas turbine propulsion (4× LM2500).', [0, -14, 0]); gH.add(hull);
  gH.add(sph(2.4, M(0x7a2c24), 64, -6.6, 0, 3.4, 1.15, 0.95)); gH.add(edgeRailsF(hull, -80, 78)); gH.add(bowDetails(72, fyOf(hull)(72) - 0.2, hwOf(hull, 72) - 0.7));
  const fy = fyOf(hull), gFwd = mb.part('Forward Weapons', 'Mk 45 5"/54 gun and Mk 41 VLS (Tomahawk, SM-2/SM-6, ESSM, ASROC).', [30, 10, 0]);
  gFwd.add(pa(gun5(), 56, fy(56), 0)); gFwd.add(pa(vls(9, 6.5), 34, fy(34), 0)); gFwd.add(pa(box(3.2, 1.8, 3.2, hzD), 46, fy(46) + 0.9, 0)); gFwd.add(pa(box(5, 1.6, 3.6, hzD), 42, fy(42) + 0.8, 0));
  const gSup = mb.part('Superstructure', 'Forward deckhouse with the bridge; AEGIS SPY-1A radar panels are fixed on the deckhouse faces (four-faced array, no rotating dish).', [0, 22, 0]);
  gSup.add(pa(house(40, 14, 8, 34, 12, hz, { dx: 2, rows: 2 }), 0, y0, 0)); gSup.add(pa(house(20, 11, 6.5, 15, 9, hzL, { rows: 2 }), 10, y0 + 8, 0));
  gSup.add(pa(bridge(10, 9.6, 2.8, hzL), 13, y0 + 15.9, 0)); gSup.add(pa(box(9, 0.3, 11, hzD), 13, y0 + 17.5, 0));
  { const py = y0 + 8 + 3.3;   // SPY-1A panels flush on the faces of the upper house (side, forward, aft)
    [1, -1].forEach(s => { const p = spyPanel(5.6, 5.6); p.position.set(10, py, s * 5.1); p.rotation.y = -s * Math.PI / 2; gSup.add(p); });
    const f = spyPanel(5.6, 5.6); f.position.set(18.9, py, 0); gSup.add(f); const q = spyPanel(5.6, 5.6); q.position.set(1.2, py, 0); q.rotation.y = Math.PI; gSup.add(q); }
  const gUp = mb.part('Stacks & Masts', 'Twin raked stacks (one fore, one aft of the mast) and a forward pyramidal lattice mast ("pagoda").', [0, 38, 0]);
  gUp.add(pa(stack(8, 9, 8, hzD, -2), -4, y0 + 8, 0)); gUp.add(pa(stack(8, 9, 15.5, hzD, -2), -27, y0, 0)); gUp.add(pa(box(9, 1.2, 10, hzD), -4, y0 + 8, 0));
  gUp.add(pa(latticeMast(18, 7, 2.4, { levels: 6 }), 6, y0 + 14.4, 0)); gUp.add(pa(box(2.8, 0.5, 6.4, radarM), 6, y0 + 32.6, 0)); const dish = new THREE.Group(); dish.add(box(0.3, 1.2, 6, radarM)); dish.position.set(6, y0 + 33.2, 0); gUp.add(dish); mb.spin(dish, 'y', 2.5);
  const gAft = mb.part('Aft Weapons', 'Second Mk 45 5"/54 gun, second VLS bank, Harpoon canisters, and Phalanx CIWS. TWO 5-inch guns = Ticonderoga.', [-32, 10, 0]);
  gAft.add(pa(gun5(), -52, fy(-52), 0, Math.PI)); gAft.add(pa(vls(9, 6.5), -40, fy(-40), 0));
  [1, -1].forEach(s => { gAft.add(pa(box(6, 0.2, 3.2, hzD), -12.4, y0 + 8.1, s * 4.4)); [0, 1, 2, 3].forEach(i => gAft.add(pa(cyl(0.36, 0.36, 5, hzD, 0, 0, 0, 'x', 10), -12.4, y0 + 8.46, s * (3.2 + i * 0.7)))); });
  gAft.add(pa(ciws(), 24.5, fy(24.5), 0)); gAft.add(pa(ciws(), -47.5, fy(-47.5), 0));
  const gFly = mb.part('Helo Deck & Hangars', 'Aft flight deck and twin hangars for two SH-60 (MH-60R) helicopters.', [-22, 4, 0]);
  gFly.add(pa(box(23, 0.5, 14, new THREE.MeshStandardMaterial({ map: gritTex(0.25, '#4b5156'), roughness: 0.95 }), 0, 0, 0), -71.5, y0 + 0.2, 0)); const hh = helo(14); hh.position.set(-69, y0 + 0.45, 0); gFly.add(hh);
  gFly.add(pa(cyl(3.5, 3.5, 0.05, M(0xe8eaec), 0, 0, 0, 'y', 28), -69, y0 + 0.47, 0)); gFly.add(pa(box(12, 0.06, 0.3, yel), -69, y0 + 0.5, 0)); gFly.add(rail([[-60, 6.8], [-83, 6.8], [-83, -6.8], [-60, -6.8]], y0 + 0.45, 1.0));
  mb.pin('Two 5" guns', 'One forward, one aft. A Burke has only ONE.', [56, fy(56) + 4, 0], gFwd); mb.pin('Second 5" gun', 'Aft gun: the giveaway vs. an Arleigh Burke.', [-52, y0 + 4, 0], gAft);
  mb.pin('SPY-1A panels', 'AEGIS Combat System fixed phased-array radar faces.', [14, y0 + 12, 0], gSup); mb.pin('Twin stacks / pagoda mast', 'Two stacks with a lattice mast between them.', [-14, y0 + 19, 0], gUp);
  mb.pin('Hull number', 'Ticonderoga class: CG 47–73.', [46, 7, 9], gH);
  return mb.result();
}
export function buildDDG(def) {
  const mb = new ModelBuilder(def), L = 155, y0 = 6.4;
  const hull = shipHull({ L, B: 18, D: 9.3, F: 6.4, bs: 0.6, bp: 1.4, ss: 0.1, sm: 0.82, flare: 1.34, sheer: 0.22, bowFlare: 1.4, rake: 3.5, above: 0x858d93 });
  const gH = mb.part('Hull', 'Wide, heavily flared steel hull with a sonar dome. Four LM2500 gas turbines, 30+ knots.', [0, -14, 0]); gH.add(hull);
  gH.add(sph(2.6, M(0x24303a), 52, -6.2, 0, 3.0, 1.1, 0.8)); gH.add(edgeRailsF(hull, -72, 68)); gH.add(bowDetails(62, fyOf(hull)(62) - 0.2, hwOf(hull, 62) - 0.7));
  const fy = fyOf(hull), gFwd = mb.part('Forward Weapons', 'One Mk 45 5"/62 gun and a 29-cell Mk 41 VLS.', [28, 10, 0]);
  gFwd.add(pa(gun5(M(0x7a8288)), 46, fy(46), 0)); gFwd.add(pa(vls(8, 6), 30, fy(30), 0)); gFwd.add(pa(box(3.4, 1.6, 3.2, hzD), 38, fy(38) + 0.8, 0));
  const gSup = mb.part('Superstructure', 'Large, sloped deckhouse. SPY-1D(V) panels are mounted on the forward face AND flank of the house: TWO radar faces visible from the front.', [0, 22, 0]);
  gSup.add(pa(house(46, 16, 9, 34, 12, hz, { dx: 1, rows: 2 }), -2, y0, 0)); gSup.add(pa(house(20, 12, 5.5, 14, 9, hzL, { rows: 2 }), 4, y0 + 9, 0)); gSup.add(pa(bridge(10, 9.6, 2.6, hzL), 6, y0 + 14.8, 0)); gSup.add(pa(box(9, 0.3, 11, hzD), 6, y0 + 16.3, 0));
  { const py = y0 + 9 + 2.8;   // four SPY-1D panels angled on the corners of the upper house
    [1, -1].forEach(s => { const pf = spyPanel(4.8, 5.0); pf.position.set(12.7, py, s * 2.3); pf.rotation.y = -s * Math.PI / 4; gSup.add(pf); const pr = spyPanel(4.8, 5.0); pr.position.set(-4.7, py, s * 2.3); pr.rotation.y = -s * 3 * Math.PI / 4; gSup.add(pr); }); }
  const gUp = mb.part('Stacks & Mast', 'Two angled stacks plus a single forward mast.', [0, 38, 0]);
  gUp.add(pa(stack(7, 8.2, 6.5, hzD, -2), -3, y0 + 9, 0)); gUp.add(pa(stack(7, 8.2, 6.5, hzD, -2), -13, y0 + 9, 0)); gUp.add(pa(box(8, 1.0, 9, hzD), -3, y0 + 9, 0)); gUp.add(pa(box(8, 1.0, 9, hzD), -13, y0 + 9, 0));
  gUp.add(pa(latticeMast(16, 5.5, 2.0, { levels: 5 }), 3, y0 + 14.4, 0)); gUp.add(pa(box(3, 0.4, 5, radarM), 3, y0 + 30.2, 0)); const dish = new THREE.Group(); dish.add(box(0.3, 1.2, 5.5, radarM)); dish.position.set(3, y0 + 28.3, 0); gUp.add(dish); mb.spin(dish, 'y', 2.5);
  const gAft = mb.part('Aft Weapons', 'Second VLS bank (61 cells total), Phalanx CIWS, Harpoon launchers and torpedo tubes.', [-30, 10, 0]);
  gAft.add(pa(vls(9, 6.5), -38, fy(-38), 0)); gAft.add(pa(ciws(), 23.5, fy(23.5), 0)); gAft.add(pa(ciws(), -47, y0 + 4.65, 0));
  if (def.id === 'burke') { gAft.add(pa(box(8, 4.4, 14, hz), -47, y0 + 2.2, 0)); gAft.add(pa(box(7, 0.3, 12, hzD), -47, y0 + 4.5, 0)); }
  [1, -1].forEach(s => { [0, 1, 2, 3].forEach(i => gAft.add(pa(cyl(0.4, 0.4, 3.2, hzD, 0, 0, 0, 'x', 10), -29, fy(-29) + 0.4, s * (3.3 + i * 0.85)))); });
  const gFly = mb.part('Helo Deck', 'Flight II A boats have twin helicopter hangars; early Flight I/II have a helo deck without hangars.', [-24, 4, 0]);
  gFly.add(pa(box(24, 0.5, 15, new THREE.MeshStandardMaterial({ map: gritTex(0.25, '#4b5156'), roughness: 0.95 })), -63, y0 + 0.2, 0)); const hh = helo(14); hh.position.set(-64, y0 + 0.45, 0); gFly.add(hh); gFly.add(pa(cyl(3.5, 3.5, 0.05, M(0xe8eaec), 0, 0, 0, 'y', 28), -64, y0 + 0.47, 0)); gFly.add(rail([[-52, 7.3], [-75, 7.3], [-75, -7.3], [-52, -7.3]], y0 + 0.45, 1.0));
  mb.hullDecalOn(hull, 40, 5, 2.5, 0.5); mb.hullDecalOn(hull, -72, 3.2, 1.6, 0.5);
  mb.pin('ONE 5" gun', 'Single gun forward of the VLS. (A Ticonderoga has two.)', [46, fy(46) + 4, 0], gFwd); mb.pin('Two SPY-1D faces', 'Angled radar panels on the forward deckhouse give the "two radars up front" look.', [17, y0 + 11, 0], gSup);
  mb.pin('Flared hull', 'Strongly flared, sloped sides reduce radar cross section.', [30, 5, 9], gH); mb.pin('Hull number', 'Arleigh Burke class: DDG 51+.', [40, 6, 9], gH);
  return mb.result();
}
export function buildZumwalt(def) {
  const mb = new ModelBuilder(def), L = 183, y0 = 7.4;
  const hull = shipHull({ L, B: 24.6, D: 8.4, F: 7.4, bs: 0.7, bp: 2.4, ss: 0.12, sm: 0.7, tumble: 0.62, sheer: 0.1, bowFlare: 0, rake: 10, above: 0x7e868c });
  const gH = mb.part('Wave-Piercing Tumblehome Hull', 'Hull narrows toward the deck (TUMBLEHOME) and the bow is a long wave-piercing stem. Radical stealth shaping; integrated electric drive.', [0, -14, 0]); gH.add(hull);
  const gAGS = mb.part('Advanced Gun Systems', 'Two 155 mm AGS mounts in stealth "faceted" turrets (TWO big guns is the Zumwalt tell). LRLAP rounds - program cancelled.', [32, 8, 0]);
  const fyz = fyOf(hull); [52, 32].forEach(x => gAGS.add(pa(agsTurret(), x, fyz(x), 0)));
  const gVLS = mb.part('Peripheral VLS', '80 Mk 57 PVLS cells set around the EDGE of the deck rather than in a central block.', [0, 6, 26]);
  [1, -1].forEach(s => { for (let i = 0; i < 6; i++) gVLS.add(pa(vls(6, 2.4, M(0x4d5459)), 16 - i * 8.2, fyz(16 - i * 8.2), s * 6.3)); });
  const gHouse = mb.part('Composite Deckhouse', 'Large composite deckhouse, flush with the hull sides, with integrated mast and flat radar arrays (no mast, no separate stacks).', [0, 26, 0]);
  const zm = M(0x7e868c, { r: 0.55, m: 0.25 }), zg = M(0x1c2a33, { r: 0.25, m: 0.5 }), zp = M(0x2b3135);
  gHouse.add(pa(frustum(70, 10, 46, 7.2, 12, zm, 0, 0, 0, -4), -20, y0 - 0.1, 0)); gHouse.add(pa(frustum(40, 7.0, 24, 5, 8, hzD, 0, 0, 0, -3), -22, y0 + 12, 0));
  gHouse.add(pa(box(24.4, 0.3, 5.4, hzD), -25, y0 + 20.1, 0));
  { const gl = new THREE.Group(), pl = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.4), zg); pl.rotation.y = Math.PI / 2; gl.add(pl); const ph = Math.atan2(11, 8); gl.rotation.z = ph; gl.position.set(-7.5 + 0.04 * Math.cos(ph), y0 + 16 + 0.04 * Math.sin(ph), 0); gHouse.add(gl); }   // bridge glazing lies on the sloped front face
  [1, -1].forEach(s => { for (let i = 0; i < 3; i++) { const p = spyPanel(9, 5.5, zp); p.position.set(-6 - i * 12, y0 + 6.5, s * 4.3); p.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; gHouse.add(p); } });
  gHouse.add(pa(cyl(0.3, 0.3, 4, zp, 0, 0, 0), -18, y0 + 22, 0));
  const gHel = mb.part('Helo Deck & Hangars', 'Aft helo deck, two hangars (MH-60R + MQ-8 Fire Scout) and a small boat ramp.', [-30, 4, 0]);
  { const hp = []; for (let x = -89; x <= -64; x += 2.5) hp.push([x, fyz(x) > 0 ? hwOf(hull, x) - 0.3 : 0]); const back = hp.map(([x, z]) => [x, -z]).reverse(); gHel.add(prism([...hp, ...back], y0 - 0.05, 0.5, deckMat(0.25, '#4b5156')));
    gHel.add(pa(frustum(9, 10.4, 7.4, 9, 4.2, zm, 0, 0, 0, 0), -59.5, y0 - 0.1, 0)); gHel.add(pa(box(0.12, 3.0, 6.6, M(0x30363a)), -63.7, y0 + 1.7, 0));
    gHel.add(pa(deckHelo(0.95), -77, y0 + 0.45, 0)); gHel.add(pa(cyl(3.6, 3.6, 0.05, wht, 0, 0, 0, 'y', 28), -77, y0 + 0.47, 0)); }
  mb.hullDecalOn(hull, 38, 5, 2.5, 0.5);
  mb.pin('Two 155 mm AGS', 'Two big faceted gun turrets.', [48, y0 + 4, 0], gAGS); mb.pin('Tumblehome hull', 'Sides slope INWARD going up — opposite of every other flared combatant.', [30, 3, 8], gH);
  mb.pin('Peripheral VLS', 'Missile cells ring the deck edge.', [10, y0 + 1, 9.6], gVLS); mb.pin('Composite deckhouse', 'Angular, blocky, no conventional mast or stacks.', [-22, y0 + 8, 0], gHouse);
  mb.pin('Hull number', 'Zumwalt class: DDG 1000–1002.', [38, 6, 8], gH);
  return mb.result();
}

export { inPoly, fitOnDeck, stripe, dashed, edgeRails, fyOf, pa, deckMat, hz as HZ, hzD as HZD, hzL as HZL, dk as DK };
