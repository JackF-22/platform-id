// Detail pass applied to every ship: boot-top, scuppers, rust streaks, anchor & hawsepipe, windlass, bitts, hatches, vents, jackstaff, ensign.
// Reads the shipHull() section data, so everything hugs the real hull shape.  +X bow, +Y up, +Z starboard.
import * as THREE from 'three';
import { M, box, cyl, sph } from './geo.js';
import { MAT } from './parts.js';

const dark = M(0x15191c, { r: 0.7 }), rustM = new THREE.MeshBasicMaterial({ color: 0x6b3a22, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const steel = M(0x6f777c, { r: 0.55, m: 0.4 }), deckGrey = M(0x5a6165, { r: 0.9 }), chain = M(0x2b2f31, { r: 0.6, m: 0.5 });
let flagTex = null;
function ensignTexture() {
  if (flagTex) return flagTex;
  const c = document.createElement('canvas'); c.width = 260; c.height = 137; const g = c.getContext('2d');
  for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f2f2f2' : '#b22234'; g.fillRect(0, i * 137 / 13, 260, 137 / 13 + 1); }
  g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, 104, 74); g.fillStyle = '#fff';
  for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) g.fillRect(8 + k * 16 + (r % 2 ? 8 : 0), 6 + r * 7.5, 3.5, 3.5);
  flagTex = new THREE.CanvasTexture(c); flagTex.colorSpace = THREE.SRGBColorSpace; return flagTex;
}
// zone config per platform: deck = [[x0,x1]...] forecastle/open-deck ranges free of weapons; flag = put a flagstaff at the stern
const CFG = {
  ticonderoga: { deck: [[64, 78]], flag: true }, burke: { deck: [[56, 70]], flag: true }, zumwalt: { deck: [[70, 84]], flag: true },
  freedom: { deck: [[47, 54]], flag: true }, independence: { deck: null, flag: false }, avenger: { deck: [[27, 31]], flag: true }, mk6: { deck: null, flag: false, sideLight: true },
  whidbey: { deck: [[62, 84]], flag: true }, harpersferry: { deck: [[62, 84]], flag: true }, sanantonio: { deck: [[80, 98]], flag: true },
  nimitz: { deck: null, flag: false }, ford: { deck: null, flag: false }, wasp: { deck: null, flag: false }, america: { deck: null, flag: false },
};

export function addShipDetail(model, id) {
  const cfg = CFG[id]; if (!cfg || !model.parts.length) return;
  const host = model.parts[0].group; let hull = null;
  host.traverse(o => { if (!hull && o.userData && o.userData.at) hull = o; }); if (!hull) return;
  const bb = new THREE.Box3().setFromObject(hull), L = bb.max.x - bb.min.x, x0 = bb.min.x, x1 = bb.max.x, at = x => hull.userData.at(Math.max(x0 + 0.5, Math.min(x1 - 0.5, x)));
  // bow rake shifts the hull surface forward (by rake*u^2*(0.55..1) from waterline to deck): look up the station that is really under world x at height-fraction fr
  const rake = Math.max(0, Math.min(14, x1 + x0)), Lh = -2 * x0, atF = (x, fr) => { let xs = x; for (let i = 0; i < 4; i++) { const u = Math.max((xs / Lh + 0.5 - 0.82) / 0.18, 0); xs = x - rake * u * u * (0.55 + 0.45 * fr); } return at(xs); };
  const g = new THREE.Group(); g.name = 'detail';
  const small = L < 60;
  // ---- hull-side detail ----
  for (let x = x0 + 3; x < x1 - 6; x += small ? 1.2 : 1.6) {
    const st = atF(x + 0.8, 0.06); if (st.b < 1.0) continue; const ang = Math.atan2(st.b * (st.fl - 1), st.f);
    [1, -1].forEach(s => {
      const yb = Math.min(0.4, st.f * 0.1), zb = st.b * (1 + (st.fl - 1) * yb / st.f) + 0.035; const bt = box(small ? 1.5 : 2.0, 0.42, 0.05, dark, x + 0.8, yb, s * zb); bt.rotation.x = s * ang; g.add(bt);          // black boot-top at the waterline
    });
  }
  const sp = small ? 3 : 7.3;
  for (let x = x0 + 5, i = 0; x < x1 - 10; x += sp, i++) {
    const st = atF(x, 0.93); if (st.b < 1.5) continue; const ang = Math.atan2(st.b * (st.fl - 1), st.f), yy = st.f - Math.max(0.5, st.f * 0.07);
    [1, -1].forEach(s => {
      const z = st.b * (1 + (st.fl - 1) * yy / st.f) + 0.04; const sc = box(small ? 0.5 : 0.9, small ? 0.2 : 0.32, 0.05, dark, x, yy, s * z); sc.rotation.x = s * ang; g.add(sc);               // scuppers / freeing ports
      if (i % 3 === 1) { const h = Math.min(st.f * 0.42, 3.2), yc = yy - h / 2 - 0.2, zz = st.b * (1 + (st.fl - 1) * yc / st.f) + 0.025; const rs = box(0.3, h, 0.02, rustM, x, yc, s * zz); rs.rotation.x = s * ang; g.add(rs); }   // rust streak
    });
  }
  // ---- anchor in hawsepipe ----
  if (!small) {
    const ax = x1 - Math.max(7, L * 0.055), st = atF(ax, 0.66), ang = Math.atan2(st.b * (st.fl - 1), st.f), yy = st.f * 0.66, z = st.b * (1 + (st.fl - 1) * yy / st.f) + 0.1;
    [1, -1].forEach(s => {
      const a = new THREE.Group(); a.add(cyl(0.45, 0.45, 0.2, dark, 0, 0, 0, 'z', 14)); a.add(box(0.28, 1.5, 0.22, M(0x2a2e31, { r: 0.6, m: 0.5 }), 0, -0.8, 0.05)); a.add(box(1.1, 0.25, 0.22, M(0x2a2e31, { r: 0.6, m: 0.5 }), 0, -1.45, 0.05)); a.add(box(0.3, 0.9, 0.25, steel, 0.0, 0.0, 0.0));
      a.position.set(ax, yy, s * z); a.rotation.x = s * ang; g.add(a);
      const h = Math.min(st.f * 0.6, 5), yc = yy - h / 2, zz = st.b * (1 + (st.fl - 1) * yc / st.f) + 0.03; const rs = box(0.45, h, 0.02, rustM, ax, yc - 0.6, s * zz); rs.rotation.x = s * ang; g.add(rs);
    });
  }
  // ---- open-deck fittings (forecastle) ----
  (cfg.deck || []).forEach(([a, b]) => {
    const fy = x => atF(x, 1).f, w = x => { const q = atF(x, 1); return q.b * q.fl; };
    const xm = (a + b) / 2;
    // windlass + chain stopper + cable run
    [1, -1].forEach(s => { const c = new THREE.Group(); c.add(cyl(0.55, 0.65, 0.9, steel, 0, 0.45, 0, 'y', 16)); c.add(cyl(0.7, 0.7, 0.14, dark, 0, 0.95, 0, 'y', 16)); c.add(cyl(0.12, 0.12, 0.35, steel, 0, 1.2, 0, 'y', 8)); c.position.set(a + (b - a) * 0.3, fy(a + (b - a) * 0.3), s * Math.min(2.4, w(a) * 0.3)); g.add(c); });
    g.add(box(b - a, 0.1, 0.8, chain, (a + b) / 2 + 2, fy(xm) + 0.06, 0));
    for (let i = 0; i < 6; i++) g.add(box(0.5, 0.12, 0.7, dark, a + 2 + i * (b - a - 3) / 5, fy(a + 2 + i * (b - a - 3) / 5) + 0.13, 0));  // chain links
    // bitts & chocks along each edge
    [a + 1, xm + 1, b - 0.5].forEach(x => [1, -1].forEach(s => { const z = (w(x) - 0.9) * s, fyy = fy(x); const bt = new THREE.Group(); bt.add(cyl(0.2, 0.26, 0.7, steel, 0, 0.35, -0.3, 'y', 10)); bt.add(cyl(0.2, 0.26, 0.7, steel, 0, 0.35, 0.3, 'y', 10)); bt.add(box(0.5, 0.12, 1.1, steel, 0, 0.72, 0)); bt.position.set(x, fyy, z); g.add(bt); }));
    // hatches, vents
    [[a + 1.6, 1.2], [xm - 1, -1.4], [b - 2.5, 1.0]].forEach(([x, z]) => { const hh = new THREE.Group(); hh.add(box(1.4, 0.16, 1.1, deckGrey)); hh.add(box(0.1, 0.1, 0.5, dark, 0, 0.12, 0)); hh.position.set(x, fy(x) + 0.08, z); g.add(hh); });
    [[xm + 2, -1.6], [b - 1.2, -0.6]].forEach(([x, z]) => { const v = new THREE.Group(); v.add(cyl(0.22, 0.28, 0.8, steel, 0, 0.4, 0, 'y', 12)); v.add(cyl(0.5, 0.18, 0.28, steel, 0, 0.95, 0, 'y', 14)); v.position.set(x, fy(x), z); g.add(v); });
    // jackstaff at the stem
    const jx = Math.min(b + 1.5, x1 - 2.2); const j = new THREE.Group(); j.add(cyl(0.04, 0.05, 2.0, steel, 0, 1.0, 0, 'y', 6)); j.add(box(0.5, 0.34, 0.02, M(0x2b3a78, { r: 0.7 }), 0.27, 1.8, 0)); j.position.set(jx, fy(jx), 0); g.add(j);
  });
  // ---- ensign on a stern flagstaff ----
  if (cfg.flag) {
    const fxs = x0 + (small ? 1.2 : 2.2), fyy = at(fxs).f, fs = new THREE.Group(); fs.add(cyl(0.05, 0.07, 3.4, steel, 0, 1.7, 0, 'y', 6)); fs.add(sph(0.1, M(0xd8c46a, { m: 0.8, r: 0.3 }), 0, 3.45, 0));
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.0), new THREE.MeshStandardMaterial({ map: ensignTexture(), side: THREE.DoubleSide, roughness: 0.85 })); fl.position.set(-1.0, 2.9, 0); fs.add(fl);
    fs.rotation.z = 0.12; fs.position.set(fxs, fyy, small ? 0 : 0.0); g.add(fs);
  }
  host.add(g);
}
