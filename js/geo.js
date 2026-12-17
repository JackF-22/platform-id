// Geometry toolkit + ModelBuilder used by every platform model.
// Conventions: +X = bow/nose, +Y = up, +Z = STARBOARD. Units = metres. Water line at y = 0.
import * as THREE from 'three';

const matCache = new Map();
export function M(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, roughness: o.r ?? 0.7, metalness: o.m ?? 0.15,
    flatShading: !!o.flat, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: o.opacity !== undefined, opacity: o.opacity ?? 1,
    vertexColors: !!o.vc, emissive: o.emissive ?? 0x000000,
  });
  matCache.set(key, m);
  return m;
}
export const C = {
  haze: 0x8d959b, hazeD: 0x6d757b, hazeL: 0xa9b0b5, deck: 0x585e63, nonskid: 0x43484c,
  black: 0x14181b, rubber: 0x1b2024, red: 0x6b2b24, white: 0xe8eaec, yellow: 0xd9b43a,
  orange: 0xd9772b, glass: 0x1d2a33, green: 0x4b5a3d, tan: 0x8a7b5c, olive: 0x4a5236,
  steel: 0x9ea6ac, copper: 0xb26b3c, blue: 0x2f6f9a, gold: 0xe8b04a, redSig: 0xc2362f,
};

// ---------- primitives ----------
function place(mesh, x = 0, y = 0, z = 0) { mesh.position.set(x, y, z); return mesh; }
export function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  return place(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z);
}
// cylinder along Y by default; axis: 'x'|'y'|'z'
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, axis = 'y', seg = 20) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  if (axis === 'x') g.rotateZ(-Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  return place(new THREE.Mesh(g, mat), x, y, z);
}
export function sph(r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat);
  m.scale.set(sx, sy, sz); return place(m, x, y, z);
}
export function cone(r, h, mat, x = 0, y = 0, z = 0, axis = 'y') { return cyl(0, r, h, mat, x, y, z, axis); }

// Tapered block: bottom rect (w0 along X, d0 along Z) -> top rect (w1,d1), top shifted by dx along X.
export function frustum(w0, d0, w1, d1, h, mat, x = 0, y = 0, z = 0, dx = 0) {
  const v = [], hw0 = w0 / 2, hd0 = d0 / 2, hw1 = w1 / 2, hd1 = d1 / 2;
  const P = [
    [-hw0, 0, -hd0], [hw0, 0, -hd0], [hw0, 0, hd0], [-hw0, 0, hd0],
    [-hw1 + dx, h, -hd1], [hw1 + dx, h, -hd1], [hw1 + dx, h, hd1], [-hw1 + dx, h, hd1],
  ];
  const faces = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
  for (const f of faces) for (const i of f) v.push(...P[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.material = mat; return place(m, x, y, z);
}

// Extruded planform. pts = [[x,z],...] ; thickness t ; y0 = bottom. (wings, decks, fins lying flat)
export function prism(pts, y0, t, mat, bevel = 0) {
  const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, steps: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  return new THREE.Mesh(g, mat);
}
// Extruded side-profile (vertical fin / sail). pts = [[x,y],...] extruded across Z (thickness t, centred on z)
export function fin(pts, t, mat, x = 0, y = 0, z = 0) {
  const s = new THREE.Shape(); pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2);
  return place(new THREE.Mesh(g, mat), x, y, z);
}
// Body of revolution along X. fn(x)->radius for x in [x0,x1]. Optional sy/sz squash.
export function lathe(x0, x1, fn, mat, seg = 28, n = 40, sy = 1, sz = 1) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; pts.push(new THREE.Vector2(Math.max(fn(x), 0.001), x)); }
  const g = new THREE.LatheGeometry(pts, seg); g.rotateZ(-Math.PI / 2);
  if (sy !== 1 || sz !== 1) g.scale(1, sy, sz);
  const m = new THREE.Mesh(g, mat); return m;
}
export function mirrorZ(obj) { const c = obj.clone(); c.position.z *= -1; c.rotation.y *= -1; c.scale.z *= -1; return c; }

// ---------- ship hull loft ----------
// o: {L, B (waterline beam), D (draft), F (freeboard), n, bs (bow taper start 0..1), bp (bow power), ss(stern taper end), sm (stern min beam frac),
//     flare, sheer, tumble, dFn, colors}
export function shipHull(o) {
  const n = o.n ?? 36, stations = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; // 0 stern .. 1 bow
    let b = 1;
    const bs = o.bs ?? 0.6, bp = o.bp ?? 1.5, ss = o.ss ?? 0.12, sm = o.sm ?? 0.85;
    if (t > bs) b = Math.max(1 - Math.pow((t - bs) / (1 - bs), bp), 0.015);
    else if (t < ss) b = sm + (1 - sm) * Math.pow(t / ss, 0.8);
    const x = (t - 0.5) * o.L;
    const dr = (o.dFn ? o.dFn(t) : 1 - 0.45 * Math.pow(t, 5)) * o.D;
    const fb = o.F * (1 + (o.sheer ?? 0.35) * Math.pow(t, 3)) * (o.fFn ? o.fFn(t) : 1);
    const flare = (o.flare ?? 1.12) * (1 + 0.2 * Math.pow(t, 3) * (o.bowFlare ?? 1)) ;
    stations.push({ x, t, b: b * o.B / 2, d: dr, f: fb, fl: (o.tumble ? o.tumble : flare) });
  }
  const colBelow = new THREE.Color(o.below ?? C.red), colAbove = new THREE.Color(o.above ?? C.haze);
  const pos = [], col = [], idx = [], uvs = [];
  const ring = s => { const rk = (o.rake ?? 0) * Math.pow(Math.max((s.t - 0.82) / 0.18, 0), 2) / Math.max(s.f, 1); return [
    [s.b * s.fl, s.f, colAbove, rk * s.f], [s.b, 0, colAbove, rk * 0.55 * s.f], [s.b, 0, colBelow, rk * 0.55 * s.f], [s.b * 0.9, -s.d * 0.4, colBelow, rk * 0.15 * s.f], [s.b * 0.5, -s.d * 0.88, colBelow, 0], [0, -s.d, colBelow, 0],
  ]; };
  // right side ring list, mirrored for left; sides built as strips
  const side = sgn => {
    const rings = stations.map(ring);
    const m = rings[0].length;
    for (let j = 0; j < m - 1; j++) {
      const base = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        for (const jj of [j, j + 1]) {
          const [z, y, c, dxr] = rings[i][jj];
          // colour of segment j: use colour of the lower point of the pair
          const cc = rings[i][j + 1][2];
          pos.push(stations[i].x + dxr, y, z * sgn); col.push(cc.r, cc.g, cc.b); uvs.push(stations[i].x / 16, y / 4);
        }
      }
      for (let i = 0; i < n; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  };
  side(1); side(-1);
  // deck strip
  const dbase = pos.length / 3;
  for (let i = 0; i <= n; i++) { const s = stations[i]; for (const sg of [1, -1]) { pos.push(s.x, s.f, s.b * s.fl * sg); col.push(...[0.34, 0.37, 0.39]); uvs.push(s.x / 6, s.b * s.fl * sg / 6); } }
  for (let i = 0; i < n; i++) { const a = dbase + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  // transom cap
  const s0 = stations[0], cb = pos.length / 3;
  const cap = [[s0.b * s0.fl, s0.f], [s0.b, 0], [s0.b * 0.9, -s0.d * 0.4], [s0.b * 0.5, -s0.d * 0.88], [0, -s0.d], [-s0.b * 0.5, -s0.d * 0.88], [-s0.b * 0.9, -s0.d * 0.4], [-s0.b, 0], [-s0.b * s0.fl, s0.f]];
  cap.forEach(([z, y]) => { pos.push(s0.x, y, z); col.push(colAbove.r, colAbove.g, colAbove.b); uvs.push(z / 16, y / 4); });
  for (let k = 1; k < cap.length - 1; k++) idx.push(cb, cb + k, cb + k + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const pm = plateMap();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: pm, bumpMap: pm, bumpScale: 0.6, roughness: 0.72, metalness: 0.12, side: THREE.DoubleSide }));
  mesh.userData.stations = stations;
  mesh.userData.at = (x) => { // interpolate station by x
    const t = x / o.L + 0.5, f = Math.min(Math.max(t * n, 0), n), i = Math.min(Math.floor(f), n - 1), u = f - i, a = stations[i], b = stations[i + 1];
    const L = (p, q) => p + (q - p) * u; return { b: L(a.b, b.b), f: L(a.f, b.f), d: L(a.d, b.d), fl: L(a.fl, b.fl) };
  };
  return mesh;
}


// ================= DETAIL TOOLKIT (v2) =================
// ---- procedural surface textures (canvas) ----
const texCache = new Map();
function canvasTex(key, w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; texCache.set(key, t); return t;
}
// aircraft skin: panel lines, rivet rows, light weathering streaks. (grayscale; multiplied by material colour)
export function panelMap() {
  return canvasTex('panel', 512, 512, (g, w, h) => {
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${150 + Math.random() * 90},${150 + Math.random() * 90},${150 + Math.random() * 90},0.22)`; g.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 120, 10 + Math.random() * 60); }
    g.strokeStyle = 'rgba(40,44,48,0.55)'; g.lineWidth = 1.4;
    const cols = [0, 150, 310, 440], rows = [0, 90, 200, 330, 420];
    cols.forEach(x => { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, h); g.stroke(); });
    rows.forEach(y => { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); g.stroke(); });
    g.fillStyle = 'rgba(30,34,38,0.45)';
    cols.forEach(x => { for (let y = 6; y < h; y += 14) { g.fillRect(x + 5, y, 1.5, 1.5); g.fillRect(x - 5, y, 1.5, 1.5); } });
    for (let i = 0; i < 28; i++) { g.fillStyle = 'rgba(25,28,30,0.10)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 30 + Math.random() * 90); }
  });
}
// ship hull plating: horizontal strakes, vertical butts, rust streaks
export function plateMap() {
  return canvasTex('plate', 512, 256, (g, w, h) => {
    g.fillStyle = '#ececec'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const v = 205 + Math.random() * 40; g.fillStyle = `rgba(${v},${v},${v},0.35)`; g.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 120, 20 + Math.random() * 60); }
    g.strokeStyle = 'rgba(40,44,48,0.38)'; g.lineWidth = 1.2;
    for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); g.stroke(); }
    for (let r = 0; r < 4; r++) for (let x = (r % 2) * 64; x < w; x += 128) { g.beginPath(); g.moveTo(x + 0.5, r * 64); g.lineTo(x + 0.5, r * 64 + 64); g.stroke(); }
  });
}
// non-skid flight/helicopter deck: speckle grit
export function gritMap(base = '#5a6064') {
  return canvasTex('grit' + base, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 70 + Math.random() * 60; g.fillStyle = `rgba(${v},${v},${v},0.28)`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
    for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(15,17,19,0.14)'; g.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 100, 8 + Math.random() * 18); }
  });
}
// SPY-1 phased-array face: dense dot grid
export function spyMap() {
  return canvasTex('spy', 256, 256, (g, w, h) => {
    g.fillStyle = '#23292d'; g.fillRect(0, 0, w, h);
    for (let y = 4; y < h; y += 6) for (let x = 4; x < w; x += 6) { g.fillStyle = 'rgba(140,155,165,0.55)'; g.fillRect(x, y, 3, 3); }
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
  });
}
export function gritTex(rep = 0.15, base = '#5a6064') { const t = gritMap(base).clone(); t.needsUpdate = true; t.repeat.set(rep, rep); return t; }
// lit-window strip for ship superstructure
export function windowMap(rows = 2) {
  return canvasTex('win' + rows, 512, 64 * rows, (g, w, h) => {
    g.fillStyle = '#9aa2a7'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let x = 6; x < w; x += 22) { g.fillStyle = '#1b2832'; g.fillRect(x, r * 64 + 14, 14, 30); g.fillStyle = 'rgba(160,200,230,0.35)'; g.fillRect(x, r * 64 + 14, 14, 8); }
  });
}
// skinned (textured) PBR material
export function SK(color, { tex = 'panel', repeat = [1, 1], r = 0.5, m = 0.25, bump = 0.5, double = false } = {}) {
  const key = 'SK' + color + tex + repeat + r + m + bump + double;
  if (matCache.has(key)) return matCache.get(key);
  const map = tex === 'plate' ? plateMap() : tex === 'grit' ? gritMap() : panelMap();
  const mat = new THREE.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale: bump, roughness: r, metalness: m, side: double ? THREE.DoubleSide : THREE.FrontSide });
  mat.userData.repeat = repeat; matCache.set(key, mat); return mat;
}

// ---- smooth cross-section loft (fuselages, nacelles, pods, missiles, ship masts...) ----
// secs: [{x, w, t, b, y=0, n=2.2, z=0}] w=half-width, t=height above y, b=depth below y, n=superellipse exponent (2=ellipse, 4=boxy)
// Catmull-Rom smoothing between sections. Ends should taper to ~0 for closed noses.
function cr(p0, p1, p2, p3, t) { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
export function loft(secs, mat, { seg = 36, sub = 4, uvLen = 3, flatEnds = false } = {}) {
  const keys = ['x', 'w', 't', 'b', 'y', 'n', 'z'], def = { y: 0, n: 2.2, z: 0, b: 0, t: 0, w: 0 };
  const S = secs.map(s => ({ ...def, ...s })); const N = S.length, rings = [];
  const get = (i, k) => S[Math.min(Math.max(i, 0), N - 1)][k];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < sub; j++) {
    const u = j / sub, r = {}; keys.forEach(k => { r[k] = k === 'x' ? get(i, 'x') + (get(i + 1, 'x') - get(i, 'x')) * u : cr(get(i - 1, k), get(i, k), get(i + 1, k), get(i + 2, k), u); }); rings.push(r);
  }
  rings.push({ ...S[N - 1] });
  const pos = [], uv = [], idx = [], R = rings.length;
  rings.forEach((r, i) => {
    const w = Math.max(r.w, 0.002), t = Math.max(r.t, 0.002), b = Math.max(r.b, 0.002), e = 2 / Math.max(r.n, 1.2);
    for (let k = 0; k < seg; k++) {
      const a = k / seg * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      const z = r.z + w * Math.sign(c) * Math.pow(Math.abs(c), e), y = r.y + (sn >= 0 ? t : b) * Math.sign(sn) * Math.pow(Math.abs(sn), e);
      pos.push(r.x, y, z); uv.push(k / seg * 4, r.x / uvLen);
    }
  });
  // duplicate seam column for UV continuity
  for (let i = 0; i < R; i++) { const o = (i * seg) * 3; pos.push(pos[o], pos[o + 1], pos[o + 2]); uv.push(4, rings[i].x / uvLen); }
  const seamBase = R * seg;
  for (let i = 0; i < R - 1; i++) for (let k = 0; k < seg; k++) {
    const a = i * seg + k, kn = (k + 1) % seg, d = i * seg + kn, a2 = (i + 1) * seg + k, d2 = (i + 1) * seg + kn;
    const dd = k === seg - 1 ? seamBase + i : d, dd2 = k === seg - 1 ? seamBase + i + 1 : d2;
    idx.push(a, a2, dd, a2, dd2, dd);
  }
  // flat end caps (closed solids)
  [[0, false], [R - 1, true]].forEach(([i, rev]) => { const c = pos.length / 3, r = rings[i]; pos.push(r.x, r.y, r.z); uv.push(0.5, r.x / uvLen);
    for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; if (rev) idx.push(a, b, c); else idx.push(b, a, c); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, mat); return mesh;
}
// ---- tapered airfoil wing / stabiliser surface (one side; call with side=-1 for the other) ----
// o: {x: LE x at root, y, z: root offset, rc: root chord, tc: tip chord, span, sweep: LE shift aft at tip, dih: tip rise, th: thickness ratio, droop: tip y drop, side}
export function foil(o, mat) {
  const side = o.side ?? 1, ns = o.ns ?? 7, nc = 14, th = o.th ?? 0.08, pos = [], uv = [], idx = [];
  const prof = u => 5 * th * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4);
  const ringOf = (s) => {
    const ch = o.rc + (o.tc - o.rc) * s, lx = (o.x ?? 0) - (o.sweep ?? 0) * s - ((o.sweepK ?? 0) * s * s), y0 = (o.y ?? 0) + (o.dih ?? 0) * s - (o.droop ?? 0) * s * s, z = (o.z ?? 0) + o.span * s;
    const out = [];
    for (let i = 0; i <= nc; i++) { const u = i / nc, uu = (1 - Math.cos(u * Math.PI)) / 2; out.push([lx - uu * ch, y0 + prof(uu) * ch * (o.camber ? 1 : 1) + (o.camber ?? 0) * ch * uu * (1 - uu) * 4 * 0.25, z * side, uu, s]); }
    for (let i = nc - 1; i >= 1; i--) { const u = i / nc, uu = (1 - Math.cos(u * Math.PI)) / 2; out.push([lx - uu * ch, y0 - prof(uu) * ch + (o.camber ?? 0) * ch * uu * (1 - uu) * 4 * 0.25, z * side, uu, s]); }
    return out;
  };
  const rings = []; for (let k = 0; k <= ns; k++) rings.push(ringOf(Math.pow(k / ns, o.spanPow ?? 1)));
  const m = rings[0].length;
  rings.forEach(r => r.forEach(([x, y, z, u, s]) => { pos.push(x, y, z); uv.push(u * 2, s * o.span / 4); }));
  for (let k = 0; k < ns; k++) for (let i = 0; i < m; i++) {
    const a = k * m + i, b = k * m + (i + 1) % m, c = (k + 1) * m + i, d = (k + 1) * m + (i + 1) % m;
    if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  // tip cap
  const tc0 = pos.length / 3; let cx = 0, cy = 0, cz = 0; rings[ns].forEach(([x, y, z]) => { cx += x; cy += y; cz += z; }); const L = m;
  pos.push(cx / L, cy / L, cz / L); uv.push(0, 0);
  for (let i = 0; i < m; i++) { const a = ns * m + i, b = ns * m + (i + 1) % m; if (side > 0) idx.push(a, b, tc0); else idx.push(b, a, tc0); }
  // root cap
  const rc0 = pos.length / 3; cx = cy = cz = 0; rings[0].forEach(([x, y, z]) => { cx += x; cy += y; cz += z; }); pos.push(cx / L, cy / L, cz / L); uv.push(0, 0);
  for (let i = 0; i < m; i++) { const a = i, b = (i + 1) % m; if (side > 0) idx.push(b, a, rc0); else idx.push(a, b, rc0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
export function foilPair(o, mat) { const g = new THREE.Group(); g.add(foil({ ...o, side: 1 }, mat)); g.add(foil({ ...o, side: -1 }, mat)); return g; }
// vertical fin as airfoil (rises in +Y), optional cant (rotation about X) — built by rotating a wing surface
export function vfoil(o, mat) {
  const f = foil({ ...o, side: 1 }, mat); const g = new THREE.Group();
  // foil spans +Z; rotate so span points +Y
  f.rotation.x = -Math.PI / 2; g.add(f); g.rotation.x = o.cant ?? 0; if (o.px !== undefined) g.position.set(o.px ?? 0, o.py ?? 0, o.pz ?? 0); return g;
}
// small helpers used everywhere
export const grp = (...kids) => { const g = new THREE.Group(); kids.flat().forEach(k => k && g.add(k)); return g; };
export function at(obj, x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0) { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); return obj; }
export function tube(pts, r, mat, seg = 8) { // pipe along a polyline
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); return new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(pts.length * 6, 8), r, seg, false), mat);
}
// railing: posts + 2 rails along polyline [[x,z],...] at deck height y
export function rail(pts, y, h = 1.1, mat = M(0x9aa1a6, { m: 0.4 })) {
  const g = new THREE.Group();
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(Math.round(L / 1.8), 1);
    for (let k = 0; k <= n; k++) g.add(cyl(0.025, 0.025, h, mat, x0 + (x1 - x0) * k / n, y + h / 2, z0 + (z1 - z0) * k / n, 'y', 4));
    [h, h * 0.5].forEach(hh => { const r = cyl(0.02, 0.02, L, mat, (x0 + x1) / 2, y + hh, (z0 + z1) / 2, 'x', 4); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); g.add(r); });
  }
  return g;
}

// ---------- canvas textures ----------
export function hullNumberTexture(text, { color = '#f2f2f0', bg = null, font = 'bold 150px "Arial Narrow", "Helvetica Neue", Arial, sans-serif', w = 512, h = 256 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font; g.fillText(text, w / 2, h / 2 + 8);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- Model builder ----------
export class ModelBuilder {
  constructor(def) {
    this.def = def;
    this.root = new THREE.Group();
    this.parts = []; this.pins = []; this.decals = [];
    this.skinParts = []; this.toggles = []; this.spinners = [];
  }
  // explode: [x,y,z] metres at full explosion
  part(name, desc, explode = [0, 0, 0], { skin = false } = {}) {
    const g = new THREE.Group(); g.name = name; this.root.add(g);
    const p = { name, desc, group: g, explode: new THREE.Vector3(...explode), skin };
    this.parts.push(p); return g;
  }
  add(group, ...meshes) { meshes.flat().forEach(m => m && group.add(m)); return group; }
  pin(label, desc, pos, partGroup) {
    const a = new THREE.Object3D(); a.position.set(...pos); (partGroup || this.root).add(a);
    this.pins.push({ label, desc, anchor: a });
  }
  // Hull-number decals (port + starboard) placed at (x, y) with half-width z. The viewer calls setHull().
  hullDecal(x, y, zOff, w, h, { color = '#f2f2f0', parent = this.root, rotY = 0 } = {}) {
    const mk = (sgn) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(x, y, zOff * sgn); if (sgn < 0) m.rotation.y = Math.PI; m.rotation.y += sgn * rotY;
      m.userData.decal = { color }; parent.add(m); this.decals.push(m); return m;
    };
    mk(1); mk(-1);
  }
  // Decal conforming to the lofted hull side at x (yFrac = fraction of freeboard up the side)
  hullDecalOn(hull, x, w, h, yFrac = 0.5, { color = '#f2f2f0', parent = this.root } = {}) {
    const s = hull.userData.at(x), y = s.f * yFrac, z = s.b * (1 + (s.fl - 1) * yFrac) + 0.12, ang = Math.atan2(s.b * (s.fl - 1), s.f);
    [1, -1].forEach(sg => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(x, y, z * sg); if (sg > 0) m.rotation.set(-ang, 0, 0); else m.rotation.set(ang, Math.PI, 0);
      m.userData.decal = { color }; parent.add(m); this.decals.push(m); });
  }
  setHull(text) {
    for (const m of this.decals) {
      if (m.material.map) m.material.map.dispose();
      m.material.map = hullNumberTexture(text, { color: m.userData.decal.color }); m.material.needsUpdate = true; m.visible = !!text;
    }
  }
  spin(obj, axis = 'y', speed = 30) { this.spinners.push({ obj, axis, speed }); }
  toggle(label, fn, on = false) { this.toggles.push({ label, fn, on }); }
  result() { return { root: this.root, parts: this.parts, pins: this.pins, decals: this.decals, toggles: this.toggles, spinners: this.spinners, setHull: t => this.setHull(t) }; }
}

// thin panel line painted ON a foil() wing: constant-chord-fraction line (u) from span fraction a..b, or rib (chordwise) at span fraction s from chord u0..u1
const _prof = (th, u) => 5 * th * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4);
function _wpt(o, s, u) { const side = o.side ?? 1, ch = o.rc + (o.tc - o.rc) * s, lx = (o.x ?? 0) - (o.sweep ?? 0) * s - ((o.sweepK ?? 0) * s * s), y0 = (o.y ?? 0) + (o.dih ?? 0) * s - (o.droop ?? 0) * s * s; return [lx - u * ch, y0 + _prof(o.th ?? 0.08, u) * ch + 0.012, ((o.z ?? 0) + o.span * s) * side]; }
function _seg(p, q, mat, w) { const dx = q[0] - p[0], dz = q[2] - p[2], len = Math.hypot(dx, dz); const b = new THREE.Mesh(new THREE.BoxGeometry(len, 0.01, w), mat); b.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); b.rotation.y = -Math.atan2(dz, dx); return b; }
export function wingLine(o, u, a, b, mat, w = 0.035) { return _seg(_wpt(o, a, u), _wpt(o, b, u), mat, w); }
export function wingRib(o, s, u0, u1, mat, w = 0.035) { return _seg(_wpt(o, s, u0), _wpt(o, s, u1), mat, w); }
