import * as THREE from 'three';
import { OrbitControls } from '../lib/OrbitControls.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { Ocean } from './ocean.js';
import { DeckView } from './decks.js';
import { SHIP_BUILDERS } from './ships.js';
import { SUB_BUILDERS } from './subs.js';
import { AIR_BUILDERS } from './air.js';
import { USMC_BUILDERS } from './usmc.js';

const BUILDERS = { ...SHIP_BUILDERS, ...SUB_BUILDERS, ...AIR_BUILDERS, ...USMC_BUILDERS };

function gradientTex(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function waterTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#143a52'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${120 + Math.random() * 80},${180 + Math.random() * 60},220,${0.02 + Math.random() * 0.05})`; g.lineWidth = 1 + Math.random() * 1.5; g.beginPath(); const x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 4, x + 30, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function fadeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}
function buildEnv(renderer) {
  const sc = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: gradientTex([[0, '#2a3138'], [0.42, '#5d7284'], [0.52, '#a9bccb'], [0.75, '#cfe0ee'], [1, '#f2f7fb']]) }));
  sc.add(dome);
  const panel = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.96, k * 0.88), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  panel(30, 14, 22, 30, 16, 9); panel(24, 10, -28, 14, -10, 3.2); panel(40, 6, 0, 40, -30, 2.2);
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromScene(sc, 0.03); pm.dispose(); return rt.texture;
}
const SKY = {
  sea: gradientTex([[0, '#0b1a2b'], [0.55, '#25445c'], [0.85, '#6d8ea3'], [1, '#a9bfc9']]),
  air: gradientTex([[0, '#0a1626'], [0.5, '#244463'], [0.8, '#5f88a8'], [1, '#b6cfdc']]),
  ground: gradientTex([[0, '#16212c'], [0.5, '#3b5368'], [0.85, '#8a9aa3'], [1, '#c4bfae']]),
};

// Fit a loaded glTF scene to the procedural model's footprint (so camera/water/pins work), optional per-model overrides in models/manifest.json
function wrapGlb(scene, proc, id) {
  const pb = new THREE.Box3().setFromObject(proc.root), ps = pb.getSize(new THREE.Vector3());
  const root = new THREE.Group(), inner = new THREE.Group(); inner.add(scene); root.add(inner);
  const cfg = (window.__MODEL_CFG && window.__MODEL_CFG[id]) || {};
  inner.rotation.y = cfg.rotY ?? 0; inner.rotation.x = cfg.rotX ?? 0;
  const gb = new THREE.Box3().setFromObject(inner), gs = gb.getSize(new THREE.Vector3());
  const k = cfg.scale ?? (ps.x / Math.max(gs.x, 1e-6)); inner.scale.setScalar(k);
  const b2 = new THREE.Box3().setFromObject(inner), c = b2.getCenter(new THREE.Vector3());
  inner.position.set(-c.x, (cfg.waterY !== undefined ? cfg.waterY : pb.min.y) - b2.min.y, -c.z);
  // parts = top-level children of the model, exploded radially
  const parts = []; const kids = [...scene.children];
  kids.forEach((ch, i) => { const g = new THREE.Group(); g.name = ch.name || 'Part ' + (i + 1); scene.add(g); g.add(ch); const cb = new THREE.Box3().setFromObject(g), cc = cb.getCenter(new THREE.Vector3()).sub(c.clone());
    const dir = new THREE.Vector3(cc.x * 0, cc.y, cc.z).normalize(); parts.push({ name: g.name, desc: 'Part of the supplied 3D model.', group: g, explode: dir.multiplyScalar(ps.length() * 0.18 / k) }); });
  return { root, parts, pins: [], decals: [], toggles: [], spinners: [], setHull: () => {} , real: true };
}
export class Viewer {
  constructor(el) {
    this.el = el; el.classList.add('viewer');
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.localClippingEnabled = true; this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 0.92;
    this.canvas = this.renderer.domElement; el.appendChild(this.canvas);
    this.pinLayer = document.createElement('div'); this.pinLayer.className = 'pin-layer'; el.appendChild(this.pinLayer);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 5000);
    this.controls = new OrbitControls(this.camera, this.canvas); this.controls.enableDamping = true; this.controls.dampingFactor = 0.08; this.controls.maxPolarAngle = Math.PI * 0.98; this.controls.autoRotateSpeed = 0.8;
    this.envTex = buildEnv(this.renderer); this.scene.environment = this.envTex; this.scene.environmentIntensity = 0.5;
    const hemi = new THREE.HemisphereLight(0xcfe3f2, 0x28323a, 0.45); this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.1); sun.position.set(0.6, 1, 0.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; this.scene.add(sun); this.scene.add(sun.target); this.sun = sun;
    const fill = new THREE.DirectionalLight(0x7ea6c4, 0.9); fill.position.set(-0.7, 0.3, -0.8); this.scene.add(fill);
    this.deckView = new DeckView(this); this.deckT = 0; this.ocean = new Ocean(this.scene); this.water = this.ocean.mesh; this.t0 = performance.now();
    this.ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: 0x6f6850, roughness: 1, transparent: true, alphaMap: fadeTex(), depthWrite: false })); this.ground.rotation.x = -Math.PI / 2; this.scene.add(this.ground);
    this.grid = new THREE.GridHelper(1, 20, 0x4f7ea0, 0x2b4a60); this.grid.material.transparent = true; this.grid.material.opacity = 0.35; this.scene.add(this.grid);
    this.holder = new THREE.Group(); this.scene.add(this.holder);
    this.silMat = new THREE.MeshBasicMaterial({ color: 0x0a0d10 });
    Object.assign(this, { model: null, plat: null, explodeT: 0, explodeCur: 0, xray: false, silhouette: false, labels: true, spin: true, showWater: true, highlighted: -1, pinEls: [], frame: 0, activePin: -1, radius: 10, flight: null, last: performance.now() });
    this.raycaster = new THREE.Raycaster();
    this.onPin = null;
    new ResizeObserver(() => this.resize()).observe(el); this.resize();
    this.controls.addEventListener('start', () => { this.flight = null; });
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  resize() { const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  clear() {
    if (this.deckView) { this.deckView.dispose(); this.deckT = 0; this.pinLayer.classList.remove('decks'); }
    if (this.model) { this.holder.remove(this.model.root); this.model = null; }
    this.pinLayer.innerHTML = ''; this.pinEls = []; this.activePin = -1; this.highlighted = -1;
  }
  load(p, { hull, glb } = {}) {
    this.clear(); this.plat = p;
    const build = BUILDERS[p.id]; if (!build) throw new Error('No builder for ' + p.id);
    let model = build(p);
    if (glb) model = wrapGlb(glb, model, p.id);
    this.model = model;
    // independent materials per mesh
    model.root.traverse(o => { if (o.isMesh) { o.castShadow = !(o.userData.decal); o.receiveShadow = true; o.material = o.material.clone(); if (o.material.side === THREE.FrontSide) o.material.side = THREE.DoubleSide; o.userData.baseOpacity = o.material.opacity; o.userData.baseTransparent = o.material.transparent; o.userData.baseEmissive = o.material.emissive ? o.material.emissive.clone() : null; } });
    const box = new THREE.Box3().setFromObject(model.root); const sph = box.getBoundingSphere(new THREE.Sphere());
    const c = box.getCenter(new THREE.Vector3()); model.root.position.set(-c.x, 0, -c.z);
    const dim = box.getSize(new THREE.Vector3()); this.radius = Math.max(dim.x, dim.z * 1.15, dim.y * 1.4) * 0.5;
    if (p.group === 'surface' || p.group === 'amphib') { const th = this.radius * 0.07, bb = new THREE.Box3(), sz = new THREE.Vector3(); model.root.updateMatrixWorld(true);
      model.root.traverse(o => { if (o.isMesh && !o.userData.decal && !o.userData.skin) { bb.setFromObject(o); bb.getSize(sz); if (Math.max(sz.x, sz.y, sz.z) >= th) o.userData.skin = true; } }); } this.center = new THREE.Vector3(0, c.y, 0);
    this.holder.add(model.root);
    this.hasSkin = false; model.root.traverse(o => { if (o.userData.skin) this.hasSkin = true; });
    // environment
    this.scene.background = SKY[p.env] || SKY.sea; const R = this.radius;
    const bottom = box.min.y;
    this.water.visible = p.env === 'sea'; this.ground.visible = p.env === 'ground'; this.grid.visible = p.env !== 'sea';
    const wy = model.root.userData.waterY ?? 0; this.waterY = wy;
    this.water.position.y = wy; this.water.material.opacity = p.group === 'sub' ? 0.6 : 0.93; this.explodeScale = p.group === 'sub' ? 0.55 : 1; this.ocean.setSize(R, dim, wy, p.group === 'sub' ? 'sub' : 'ship'); this.submerged = false;
    this.ground.scale.setScalar(R * 6); this.ground.position.y = box.min.y - 0.02;
    this.grid.scale.setScalar(R * 5); this.grid.position.y = p.env === 'air' ? box.min.y - R * 0.5 : box.min.y - 0.01;
    this.scene.fog = null;
    { const sh = this.sun.shadow.camera, e = R * 1.25; sh.left = -e; sh.right = e; sh.top = e; sh.bottom = -e; sh.near = 0.1; sh.far = R * 8; sh.updateProjectionMatrix();
      this.sunDir = new THREE.Vector3(0.55, 1, 0.45).normalize(); this.sun.target.position.copy(this.center); this.sun.position.copy(this.center).addScaledVector(this.sunDir, R * 3); this.sun.target.updateMatrixWorld(); }
    this.water.receiveShadow = true; this.ground.receiveShadow = true;
    this.camera.near = R * 0.02; this.camera.far = R * 60; this.camera.updateProjectionMatrix();
    // pins
    model.pins.forEach((pin, i) => {
      const b = document.createElement('button'); b.className = 'pin'; b.dataset.i = i; b.innerHTML = `<i>${i + 1}</i><span>${pin.label}</span>`;
      b.addEventListener('click', ev => { ev.stopPropagation(); this.selectPin(i); this.onPin && this.onPin(i, pin); });
      this.pinLayer.appendChild(b); this.pinEls.push(b);
    });
    // explode scale: normalised so parts separate well relative to size
    this._zk = 1; this.explodeT = this.explodeCur = 0; this.applyExplode(0);
    this.setHull(hull ?? '');
    this.applyModes();
    // default view
    this.resetView(true);
    model.toggles.forEach(t => t.fn(t.on));
    if (!glb) this.tryRealModel(p, hull);
    return model;
  }
  // If models/<id>.glb exists, swap in the real model (see models/README.md)
  async tryRealModel(p, hull) {
    try {
      const r = await fetch(`models/${p.id}.glb`, { method: 'HEAD', cache: 'no-store' }); if (!r.ok) return;
      const gltf = await new GLTFLoader().loadAsync(`models/${p.id}.glb`);
      if (this.plat !== p) return;
      const keep = this.getAngles(), ex = this.explodeT; this.load(p, { hull, glb: gltf.scene }); this.setAngles(keep); this.setExplode(ex);
    } catch (e) { console.warn('real model failed for', p.id, e); }
  }
  setHull(text) { this.hullText = text; this.model && this.model.setHull(text); this.applyModes(); }
  resetView(instant = false, az = -0.55, el = 0.38) {
    const R = this.radius, dist = R / (Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * Math.min(1, this.camera.aspect * 1.05)) * 0.8;
    this.setTarget(this.center); this.flyTo(az, el, dist, instant);
  }
  setTarget(v) { this.controls.target.copy(v); }
  flyTo(az, el, dist, instant = false) {
    // az around Y, el elevation from horizontal. Camera looks at target; model front (+X) faces right at az = 0 from +Z side? place camera on +Z (starboard) side.
    const t = this.controls.target, to = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(t);
    if (instant) { this.camera.position.copy(to); this.controls.update(); this.flight = null; return; }
    this.flight = { from: this.camera.position.clone(), to, t: 0 };
  }
  randomView() { const az = (Math.random() < 0.5 ? 1 : -1) * (0.25 + Math.random() * 2.3), el = 0.12 + Math.random() * 0.5; const R = this.radius; this.flyTo(az, el, R / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * (1.15 + Math.random() * 0.2), true); }
  getAngles() { const o = this.camera.position.clone().sub(this.controls.target); const s = new THREE.Spherical().setFromVector3(o); return { phi: s.phi, theta: s.theta, r: s.radius }; }
  setAngles(a, keepDist = true) { const o = this.camera.position.clone().sub(this.controls.target); const s = new THREE.Spherical().setFromVector3(o); s.phi = a.phi; s.theta = a.theta; this.camera.position.setFromSpherical(s).add(this.controls.target); this.camera.lookAt(this.controls.target); }
  // ---- modes ----
  setExplode(t) { this.explodeT = t; }
  hasDecks() { return !!this.plat && ['surface', 'amphib', 'sub'].includes(this.plat.group) && !(this.model && this.model.real); }
  setDecks(t) {
    this.deckT = t; const dv = this.deckView; if (!this.model || !this.hasDecks()) return;
    if (t > 0.001) { if (!dv.built) dv.build(); dv.applyT(t); dv.show(true); this.model.root.visible = false; this.pinLayer.classList.add('decks'); }
    else { dv.show(false); dv.xrayFloors(this.xray && this.plat.group !== 'sub'); this.model.root.visible = true; this.pinLayer.classList.remove('decks'); this.controls.target.y = this.center.y; }
  }
  applyExplode(t) {
    if (!this.model) return; const k = this.explodeScale || 1;
    // on land / in the air nothing may sink below the ground plane: lift the whole assembly by the deepest downward move
    let lift = 0; if (this.plat && this.plat.env !== 'sea') this.model.parts.forEach(p => { lift = Math.max(lift, -p.explode.y * t * k); });
    this.model.parts.forEach(p => { p.group.position.copy(p.explode).multiplyScalar(t * k); p.group.position.y += lift; });
    // keep the spread-out parts in frame on land / in the air: pull the camera back and re-centre as the parts separate
    if (this.plat && this.plat.env !== 'sea' && this.controls && this.center) {
      const zk = 1 + 0.9 * t, prev = this._zk || 1, ty = this.center.y + lift * 0.5 + (t > 0 ? this.radius * 0.12 * t : 0), dy = ty - this.controls.target.y;
      const off = this.camera.position.clone().sub(this.controls.target).multiplyScalar(zk / prev); this.controls.target.y = ty; this.camera.position.copy(this.controls.target).add(off); this._zk = zk; this.controls.update();
    }
  }
  setXray(on) { this.xray = on; this.applyModes(); }
  setSilhouette(on) { this.silhouette = on; this.applyModes(); }
  setLabels(on) { this.labels = on; this.pinLayer.style.display = on ? '' : 'none'; }
  setSea(on) { this.showWater = on; this.applyModes(); }
  applyModes() {
    if (!this.model) return;
    this.scene.overrideMaterial = this.silhouette ? this.silMat : null;
    if (this.silhouette) this.scene.background = new THREE.Color(0xdde4e8);
    else this.scene.background = SKY[this.plat.env] || SKY.sea;
    this.water.visible = this.plat.env === 'sea' && this.showWater && !this.silhouette;
    this.grid.visible = this.plat.env !== 'sea' && !this.silhouette; this.ground.visible = this.plat.env === 'ground' && !this.silhouette;
    this.model.decals.forEach(d => { d.visible = !!this.hullText && !this.silhouette; });
    this.model.root.traverse(o => { if (!o.isMesh || !o.userData.skin) return; const m = o.material; m.transparent = this.xray || o.userData.baseTransparent; m.opacity = this.xray ? 0.16 : o.userData.baseOpacity; m.depthWrite = !this.xray; m.needsUpdate = true; });
    if (this.deckView && this.plat.group !== 'sub' && this.hasDecks()) this.deckView.xrayFloors(this.xray && this.deckT < 0.001);
    this.sun.intensity = this.silhouette ? 0 : 2.4;
  }
  setSubmerged(on) { if (!this.model) return; this.submerged = on; this.water.position.y = on ? (this.model.root.userData.sailTop || 0) + this.radius * 0.12 : this.waterY; this.water.material.opacity = on ? 0.5 : 0.6; this.ocean.mesh.position.y = this.water.position.y; }
  highlightPart(i) {
    this.highlighted = i; if (!this.model) return;
    this.model.parts.forEach((p, k) => p.group.traverse(o => { if (!o.isMesh) return; const m = o.material; if (!m.emissive) return;
      if (i < 0) { m.emissive.copy(o.userData.baseEmissive || new THREE.Color(0)); if (!o.userData.skin) { m.opacity = o.userData.baseOpacity; m.transparent = o.userData.baseTransparent; } }
      else if (k === i) { m.emissive.set(0x7a5410); m.opacity = o.userData.baseOpacity; m.transparent = o.userData.baseTransparent; }
      else { m.emissive.copy(o.userData.baseEmissive || new THREE.Color(0)); m.transparent = true; m.opacity = Math.min(o.userData.baseOpacity, 0.18); }
      m.needsUpdate = true; }));
    if (this.xray) this.applyModes();
  }
  selectPin(i) { this.activePin = i; this.pinEls.forEach((b, k) => b.classList.toggle('active', k === i)); }
  isolatePartForPin(i) { /* reserved */ }
  // ---- loop ----
  loop(now) {
    requestAnimationFrame(this.loop);
    if (!this.el.offsetParent) return;
    const dt = Math.min((now - this.last) / 1000, 0.05); this.last = now;
    if (this.flight) { this.flight.t = Math.min(this.flight.t + dt / 0.7, 1); const e = 1 - Math.pow(1 - this.flight.t, 3); this.camera.position.lerpVectors(this.flight.from, this.flight.to, e); if (this.flight.t >= 1) this.flight = null; }
    this.explodeCur += (this.explodeT - this.explodeCur) * Math.min(dt * 6, 1); if (Math.abs(this.explodeT - this.explodeCur) < 0.0005) this.explodeCur = this.explodeT; this.applyExplode(this.explodeCur);
    if (this.model && this.spin) this.model.spinners.forEach(s => { s.obj.rotation[s.axis] += s.speed * dt; });
    this.controls.autoRotate = !!this.autoRotate; this.controls.update();
    this.deckView.updateLabels();
    this.ocean.update((now - this.t0) / 1000, this.water.visible, true, this.submerged);
    this.renderer.render(this.scene, this.camera);
    this.updatePins();
  }
  updatePins() {
    if (!this.model || !this.labels) return; this.frame++;
    const w = this.el.clientWidth, h = this.el.clientHeight, v = new THREE.Vector3(), camPos = this.camera.position;
    this.model.pins.forEach((pin, i) => {
      pin.anchor.getWorldPosition(v); const d = v.distanceTo(camPos); const p = v.clone().project(this.camera); const el = this.pinEls[i];
      const vis = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; el.style.display = vis ? '' : 'none'; if (!vis) return;
      el.style.transform = `translate(${(p.x * 0.5 + 0.5) * w}px, ${(-p.y * 0.5 + 0.5) * h}px)`;
      if ((this.frame + i) % 8 === 0 && !this.xray) { this.raycaster.set(camPos, v.clone().sub(camPos).normalize()); this.raycaster.far = d; const hits = this.raycaster.intersectObject(this.model.root, true).filter(x => x.object.isMesh && x.object.material.opacity > 0.5 && !x.object.userData.decal); pin.occluded = hits.length > 0 && hits[0].distance < d - this.radius * 0.03; el.classList.toggle('occluded', !!pin.occluded); }
    });
  }
  snapshotAngle() { return this.getAngles(); }
}
