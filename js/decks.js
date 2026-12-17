// Vertical "deck pull-apart": slices a ship / sub into horizontal bands with clipping planes, lifts the bands apart,
// and caps each band with a generated deck-plan floor (corridors, compartments, labels).
import * as THREE from 'three';

function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

const PALETTES = {
  berth: { base: '#3b4a57', rooms: [['BERTHING', '#4d6b86'], ['BERTHING', '#4d6b86'], ['HEAD', '#6c8a9e'], ['MESS', '#8a7a3f'], ['GALLEY', '#9a6a3a'], ['SICKBAY', '#4f8a6a'], ['LAUNDRY', '#6a6f8a'], ['STORES', '#5b5348']] },
  mach: { base: '#3d3f42', rooms: [['ENGINE RM', '#b3652a'], ['REDUCTION GEARS', '#8a5a3a'], ['GENERATORS', '#a8892e'], ['AUX MACH', '#6b6f73'], ['SWITCHBOARD', '#3d6a8a'], ['FUEL / FW', '#2d4f70'], ['PUMPS', '#4a7a88']] },
  tank: { base: '#24313c', rooms: [['BALLAST TANK', '#27506f'], ['FUEL TANK', '#6b5a2a'], ['FRESH WATER', '#2c6a7a'], ['VOID', '#2a3238'], ['TRIM TANK', '#27506f'], ['BATTERY / SHAFT ALLEY', '#5a4a3a']] },
  weap: { base: '#3b3f35', rooms: [['MAGAZINE', '#8a3a30'], ['VLS CELLS', '#7a4a4a'], ['TORPEDO ROOM', '#8a5a3a'], ['ARMORY', '#6a3a3a'], ['SONAR EQUIP', '#4a6a8a'], ['COMBAT SYS', '#3f7a5a'], ['CIC', '#2f8a5a']] },
  ops: { base: '#2f3d38', rooms: [['CIC / CONTROL', '#2f8a5a'], ['RADIO', '#3a7a8a'], ['NAV', '#4a6f99'], ['WARDROOM', '#8a6a3a'], ['COMMS', '#4a7a6a'], ['OPS', '#3a6a5a'], ['MEDICAL', '#4f8a6a']] },
  hangar: { base: '#454b50', rooms: [['HANGAR BAY', '#6f7479'], ['MAINT SHOP', '#7a6a4a'], ['PARTS STORES', '#5b5348'], ['ORDNANCE', '#8a3a30'], ['FLT DECK CTRL', '#3f7a5a']] },
  well: { base: '#2b3a44', rooms: [['WELL DECK', '#2f566e'], ['VEHICLE STOWAGE', '#5b6a4a'], ['CARGO', '#6a5f4a'], ['TROOP BERTHING', '#4d6b86'], ['LCAC / CRAFT', '#3f6a5a']] },
};

function planTexture(kind, seed, L, W, label) {
  const pal = PALETTES[kind] || PALETTES.berth, aspect = Math.max(L / Math.max(W, 1), 1), cw = 1536, ch = Math.max(Math.min(Math.round(cw / aspect), 768), 160);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'), R = rng(seed);
  g.fillStyle = pal.base; g.fillRect(0, 0, cw, ch);
  // central passageway
  const cy = ch / 2, pw = ch * 0.07; g.fillStyle = '#a7aeb3'; g.fillRect(0, cy - pw / 2, cw, pw);
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.setLineDash([14, 14]); g.beginPath(); g.moveTo(0, cy); g.lineTo(cw, cy); g.stroke(); g.setLineDash([]);
  // compartments both sides
  [[0, cy - pw / 2], [cy + pw / 2, ch]].forEach(([y0, y1]) => {
    let x = 0, guard = 0;
    while (x < cw && guard++ < 120) {
      const w = Math.min(cw - x, ch * (0.28 + R() * 0.7)), room = pal.rooms[Math.floor(R() * pal.rooms.length)];
      g.fillStyle = room[1]; g.globalAlpha = 0.9; g.fillRect(x + 3, y0 + 3, w - 6, y1 - y0 - 6); g.globalAlpha = 1;
      g.strokeStyle = 'rgba(10,14,18,0.8)'; g.lineWidth = 3; g.strokeRect(x + 3, y0 + 3, w - 6, y1 - y0 - 6);
      // furnishing: bunks / machinery rings / consoles
      g.fillStyle = 'rgba(0,0,0,0.28)';
      if (room[0].includes('BERTH')) { for (let b = 0; b < 3; b++) for (let k = 0; k < Math.floor(w / 44); k++) g.fillRect(x + 12 + k * 44, y0 + 12 + b * (y1 - y0 - 24) / 3, 36, (y1 - y0 - 24) / 3 - 6); }
      else if (/ENGINE|GENERATOR|REDUCTION|PUMP/.test(room[0])) { g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 5; for (let k = 0; k < Math.floor(w / 60); k++) { g.beginPath(); g.arc(x + 32 + k * 60, (y0 + y1) / 2, Math.min(22, (y1 - y0) / 3), 0, 7); g.stroke(); } }
      else if (/CIC|CONTROL|NAV|OPS|COMMS|RADIO|COMBAT|SONAR/.test(room[0])) { g.fillStyle = 'rgba(150,230,200,0.35)'; for (let k = 0; k < Math.floor(w / 34); k++) g.fillRect(x + 10 + k * 34, y0 + 12, 22, 12); g.fillRect(x + 10, y1 - 28, w - 20, 10); }
      else if (/MAGAZINE|VLS|TORPEDO|ORDNANCE/.test(room[0])) { for (let k = 0; k < Math.floor(w / 36); k++) for (let r = 0; r < 2; r++) { g.beginPath(); g.arc(x + 20 + k * 36, y0 + (y1 - y0) * (0.33 + r * 0.34), 11, 0, 7); g.fill(); } }
      else if (/TANK|VOID|FUEL|WATER/.test(room[0])) { g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x + 8, y0 + 12 + k * 14); g.lineTo(x + w - 8, y0 + 12 + k * 14); g.stroke(); } }
      g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = `600 ${Math.max(12, Math.round(ch * 0.04))}px "IBM Plex Mono", monospace`; g.textBaseline = 'top'; if (w > 120) g.fillText(room[0], x + 10, y0 + 8);
      x += w;
    }
  });
  g.fillStyle = 'rgba(255,255,255,0.95)'; g.font = `700 ${Math.round(ch * 0.07)}px "Barlow Condensed", Arial Narrow, sans-serif`; g.textBaseline = 'middle'; g.fillText(label, 16, cy - pw * 1.6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function bandsFor(viewer, box, hullBox) {
  const p = viewer.plat, y0 = box.min.y, y1 = box.max.y;
  if (p.group === 'sub') {
    const R = hullBox.max.y;
    return [
      { name: 'Lower level — ballast tanks, batteries & weapons stowage', lo: y0, hi: -R * 0.42, kind: 'tank' },
      { name: 'Middle level — crew berthing, mess, machinery & reactor', lo: -R * 0.42, hi: R * 0.12, kind: 'berth' },
      { name: 'Upper level — control room, ops & main passageway', lo: R * 0.12, hi: R * 1.02, kind: 'ops' },
      { name: 'Sail, masts & casing' + (p.id === 'ohio' ? ' (missile hatches)' : ''), lo: R * 1.02, hi: y1 + 0.1, kind: null },
    ];
  }
  const top = hullBox.max.y, aboveH = y1 - top, carrier = p.id === 'nimitz' || p.id === 'ford', amph = p.group === 'amphib';
  const wl = Math.min(0, y1), mid = wl + (top - wl) * 0.5;
  const B = [
    { name: 'Double bottom — fuel, ballast & shaft alleys', lo: y0, hi: y0 + (wl - y0) * 0.5, kind: 'tank' },
    { name: 'Engineering — engine rooms, generators & auxiliary machinery', lo: y0 + (wl - y0) * 0.5, hi: wl, kind: 'mach' },
    { name: amph ? 'Troop berthing, mess & stores' : 'Berthing, messing & damage-control decks', lo: wl, hi: mid, kind: 'berth' },
    { name: carrier ? 'Gallery deck — hangar-level shops & magazines' : amph ? 'Well deck & vehicle stowage' : 'Main deck — weapons, magazines & VLS', lo: mid, hi: top, kind: carrier ? 'weap' : amph ? 'well' : 'weap' },
    { name: carrier ? 'Hangar bay & flight deck' : amph ? 'Hangar, flight deck & island' : 'Superstructure — bridge, CIC & radar house', lo: top, hi: top + aboveH * 0.45, kind: carrier ? 'hangar' : 'ops' },
    { name: carrier ? 'Island upper levels, masts & radars' : 'Masts, radars & antennas', lo: top + aboveH * 0.45, hi: y1 + 0.1, kind: null },
  ];
  return B.filter(b => b.hi - b.lo > 0.05);
}

export class DeckView {
  constructor(viewer) {
    this.v = viewer; this.group = new THREE.Group(); this.group.visible = false; viewer.scene.add(this.group); this.bands = []; this.labels = []; this.t = 0; this.built = false;
  }
  build() {
    const v = this.v, m = v.model; if (!m) return; this.dispose(); const root = m.root; root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    // hull extents: the "Hull" part for ships, all skin meshes for subs
    const hullBox = new THREE.Box3(); const hullMeshes = [];
    const takeMeshes = obj => obj.traverse(o => { if (o.isMesh && !o.userData.decal) { hullMeshes.push(o); hullBox.expandByObject(o); } });
    if (v.plat.group === 'sub') root.traverse(o => { if (o.isMesh && o.userData.skin) { hullMeshes.push(o); hullBox.expandByObject(o); } }); else if (m.parts[0]) takeMeshes(m.parts[0].group);
    if (hullBox.isEmpty()) hullBox.copy(box);
    this.bandDefs = bandsFor(v, box, hullBox); const H = box.max.y - box.min.y; this.gap = H * 0.3 + 3; this.box = box;
    const rc = new THREE.Raycaster(), L = box.max.x - box.min.x;
    this.bandDefs.forEach((b, i) => {
      const lo = new THREE.Plane(new THREE.Vector3(0, 1, 0), -b.lo), hi = new THREE.Plane(new THREE.Vector3(0, -1, 0), b.hi);
      const clone = root.clone(true); clone.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; o.material.clippingPlanes = [lo, hi]; o.material.clipShadows = false; o.material.transparent = o.userData.baseTransparent || false; o.material.opacity = o.userData.baseOpacity ?? 1; o.castShadow = false; } });
      { const orig = []; root.traverse(o => { if (o.isMesh) orig.push(o); }); let k = 0, bb = new THREE.Box3();
        clone.traverse(o => { if (!o.isMesh) return; const src = orig[k++]; if (!src) return; bb.setFromObject(src); if (bb.max.y < b.lo - 0.05 || bb.min.y > b.hi + 0.05) o.visible = false; }); }
      const bg = new THREE.Group(); bg.add(clone); this.group.add(bg);
      // floor slab from hull cross-section at the band's bottom (sampled by ray casting)
      if (b.kind && hullMeshes.length) {
        const y = b.lo + 0.15, top = [], bot = [], n = 56;
        for (let k = 0; k <= n; k++) {
          const x = box.min.x + (box.max.x - box.min.x) * k / n;
          rc.set(new THREE.Vector3(x, y, box.max.z + 10), new THREE.Vector3(0, 0, -1)); let h = rc.intersectObjects(hullMeshes, false).find(r => r.point.y > -1e9);
          rc.set(new THREE.Vector3(x, y, box.min.z - 10), new THREE.Vector3(0, 0, 1)); let h2 = rc.intersectObjects(hullMeshes, false)[0];
          if (h && h2 && h.point.z - h2.point.z > 0.4) { top.push([x, h.point.z - 0.1]); bot.push([x, h2.point.z + 0.1]); }
        }
        if (top.length > 4) {
          const pts = [...top, ...bot.reverse()], shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
          const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
          const zs = pts.map(p => p[1]), zmin = Math.min(...zs), zmax = Math.max(...zs), xmin = Math.min(...pts.map(p => p[0])), xmax = Math.max(...pts.map(p => p[0]));
          const pos = geo.attributes.position, uv = []; for (let q = 0; q < pos.count; q++) uv.push((pos.getX(q) - xmin) / (xmax - xmin), 1 - (pos.getZ(q) - zmin) / (zmax - zmin));
          geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
          const tex = planTexture(b.kind, 1000 + i * 77 + v.plat.id.length * 13, xmax - xmin, zmax - zmin, `DECK ${this.bandDefs.length - i - 1 || 'TOP'} · ${b.name.split(' — ')[0].toUpperCase()}`);
          const floor = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide })); floor.position.set(0, y, 0); floor.position.x -= root.position.x; floor.position.z -= root.position.z; floor.receiveShadow = true; floor.position.set(0, y, 0); bg.add(floor);
        }
      }
      this.bands.push({ def: b, lo, hi, group: bg, clone });
      const el = document.createElement('div'); el.className = 'decklabel'; el.innerHTML = `<i>${this.bandDefs.length - i}</i><span>${b.name}</span>`; v.pinLayer.appendChild(el); this.labels.push(el);
    });
    this.built = true; this.applyT(this.t);
  }
  applyT(t) {
    this.t = t; const v = this.v; if (!this.built) return;
    this.bands.forEach((b, i) => { const off = i * this.gap * t; b.group.position.y = off; b.lo.constant = -(b.def.lo) - 0 + 0; b.lo.constant = -(b.def.lo + off); b.hi.constant = b.def.hi + off; });
    const stack = (this.bands.length - 1) * this.gap * t;
    if (v.controls) {
      if (this.baseDist === undefined || t < 0.001) this.baseDist = v.camera.position.distanceTo(v.controls.target) - (this.lastPush || 0);
      v.controls.target.y = v.center.y + stack * 0.5; const dir = v.camera.position.clone().sub(v.controls.target).normalize(); this.lastPush = stack * 1.7;
      v.camera.position.copy(v.controls.target).addScaledVector(dir, this.baseDist + this.lastPush); v.controls.update();
    }
  }
  // X-ray on a ship: keep the real model, add the (un-separated) deck-plan floors inside it, hide the cloned shells
  xrayFloors(on) {
    if (on && !this.built) this.build(); if (!this.built) return;
    this.bands.forEach(b => { b.clone.visible = !on; });
    if (on) { this.applyT(0); this.group.visible = true; this.labels.forEach(l => { l.style.display = 'none'; }); }
    else if (this.t < 0.001) { this.group.visible = false; }
  }
  show(on) { this.group.visible = on; this.labels.forEach(l => { l.style.display = on ? '' : 'none'; }); }
  updateLabels() {
    if (!this.group.visible || this.t < 0.001) return; const v = this.v, w = v.el.clientWidth, h = v.el.clientHeight, p = new THREE.Vector3();
    this.bands.forEach((b, i) => { p.set(this.box.max.x * 0.0 + (this.box.max.x - this.box.min.x) * 0.0, (b.def.lo + b.def.hi) / 2 + i * this.gap * this.t, this.box.max.z + 1); p.x = (this.box.max.x + this.box.min.x) / 2 - v.model.root.position.x * 0; p.z = this.box.max.z + 0.5;
      const q = p.clone().project(v.camera), el = this.labels[i]; if (q.z > 1) { el.style.display = 'none'; return; } el.style.display = ''; el.style.transform = `translate(${(q.x * 0.5 + 0.5) * w}px, ${(-q.y * 0.5 + 0.5) * h}px)`; });
  }
  dispose() {
    this.bands.forEach(b => { b.group.traverse(o => { if (o.isMesh) { o.material.dispose && o.material.dispose(); if (o.material.map && o.material.map.dispose) o.material.map.dispose(); if (o.geometry && o.parent && o.parent.parent === b.group) {} } }); this.group.remove(b.group); });
    this.labels.forEach(l => l.remove()); this.bands = []; this.labels = []; this.built = false; this.group.visible = false;
  }
}
