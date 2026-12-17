// Animated ocean: GPU-displaced swell + scrolling ripple normals + foam ring + wake. Water is built in world metres, centred on the model.
import * as THREE from 'three';

function noiseCanvas(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return c; }
// tileable ripple height -> normal map
function rippleNormal() {
  const N = 256, h = new Float32Array(N * N), waves = [];
  for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI * 2, f = 3 + Math.floor(Math.random() * 14); waves.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), Math.random() * 6.28, 1 / (1 + f * 0.25)]); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [fx, fy, ph, am] of waves) v += am * Math.sin(2 * Math.PI * (fx * x + fy * y) / N + ph); h[y * N + x] = v; }
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], l = Math.hypot(dx * 0.35, dy * 0.35, 1), o = (y * N + x) * 4;
    im.data[o] = (-dx * 0.35 / l * 0.5 + 0.5) * 255; im.data[o + 1] = (-dy * 0.35 / l * 0.5 + 0.5) * 255; im.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function fadeTex() { return new THREE.CanvasTexture(noiseCanvas(256, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, s * 0.12, s / 2, s / 2, s / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, s, s); })); }
// foam: soft noisy blobs, white on transparent
function foamTexture(streak) {
  const c = noiseCanvas(512, (g, s) => {
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < (streak ? 700 : 500); i++) {
      const x = Math.random() * s, y = Math.random() * s, r = (streak ? 2 : 3) + Math.random() * (streak ? 9 : 14), a = 0.05 + Math.random() * 0.22;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr;
      if (streak) { g.save(); g.translate(x, y); g.scale(5, 1); g.translate(-x, -y); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore(); } else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    }
  });
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// radial/elongated alpha masks for foam shapes
function ringMask() { return new THREE.CanvasTexture(noiseCanvas(256, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, s * 0.22, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); })); }
function wakeMask() { return new THREE.CanvasTexture(noiseCanvas(256, (g, s) => { // wedge widening toward +u (aft), fading
  const gr = g.createLinearGradient(0, 0, s, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, s * 0.42); g.lineTo(s, s * 0.02); g.lineTo(s, s * 0.98); g.lineTo(0, s * 0.58); g.closePath(); g.fill(); })); }

const WAVES = `
vec3 oceanWaves(vec2 p, float t) {
  float h = 0.0, dx = 0.0, dz = 0.0;
  // dir.x, dir.y, wavelength-multiplier, amplitude-multiplier, speed
  vec4 w0 = vec4( 0.92,  0.38, 1.00, 1.00);
  vec4 w1 = vec4(-0.45,  0.89, 0.62, 0.70);
  vec4 w2 = vec4( 0.20, -0.98, 0.38, 0.42);
  vec4 w3 = vec4(-0.85, -0.52, 0.26, 0.30);
  for (int i = 0; i < 4; i++) {
    vec4 w = i == 0 ? w0 : i == 1 ? w1 : i == 2 ? w2 : w3;
    float L = uLen * w.z, k = 6.2831853 / L, a = uAmp * w.w, ph = dot(w.xy, p) * k + t * sqrt(9.81 * k) * 0.9;
    h += a * sin(ph); dx += a * k * w.x * cos(ph); dz += a * k * w.y * cos(ph);
  }
  return vec3(dx, dz, h);
}`;

export class Ocean {
  constructor(scene) {
    this.uniforms = { uTime: { value: 0 }, uAmp: { value: 0.4 }, uLen: { value: 30 } };
    this.normal = rippleNormal(); this.fade = fadeTex();
    const mat = new THREE.MeshStandardMaterial({ color: 0x06263a, roughness: 0.3, metalness: 0.0, envMapIntensity: 0.5, normalMap: this.normal, normalScale: new THREE.Vector2(0.32, 0.32), transparent: true, opacity: 0.93, alphaMap: this.fade, depthWrite: false, side: THREE.DoubleSide });
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.uniforms);
      sh.vertexShader = 'uniform float uTime; uniform float uAmp; uniform float uLen;\n' + sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + WAVES)
        .replace('#include <beginnormal_vertex>', 'vec3 wv = oceanWaves(position.xz, uTime); vec3 objectNormal = normalize(vec3(-wv.x, 1.0, -wv.y));\n#ifdef USE_TANGENT\n vec3 objectTangent = vec3(tangent.xyz);\n#endif')
        .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, position.y + wv.z, position.z);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02,0.16,0.24), 0.5);');
    };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2), mat); this.mesh.renderOrder = -1; scene.add(this.mesh);
    // foam ring around hull + wake astern
    const mk = (mask, foam) => new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: foam, alphaMap: mask, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, color: 0xe8f4f6 }));
    this.foamMap = foamTexture(false); this.wakeMap = foamTexture(true);
    this.ring = mk(ringMask(), this.foamMap); this.wake = mk(wakeMask(), this.wakeMap); this.ring.renderOrder = this.wake.renderOrder = 1; scene.add(this.ring, this.wake);
    this.size = 1;
  }
  // R: model radius, dim: model bbox size, y: waterline, kind: 'ship'|'sub'|'other'
  setSize(R, dim, y, kind = 'ship') {
    const S = R * 40; this.size = S; this.mesh.geometry.dispose(); this.mesh.geometry = new THREE.PlaneGeometry(S, S, 220, 220).rotateX(-Math.PI / 2);
    this.uniforms.uLen.value = Math.max(R * 1.6, 6); this.uniforms.uAmp.value = Math.min(R * 0.0055 + 0.03, 1.3); this.mesh.position.y = y;
    this.normal.repeat.set(S / (R * 2.2), S / (R * 2.2)); this.fade.needsUpdate = true;
    const L = dim.x, B = Math.min(dim.z, L * (kind === 'sub' ? 0.14 : 0.2));
    this.ring.scale.set(L * 1.12, 1, B * 2.3); this.ring.position.set(0, y + 0.04, 0);
    this.wake.scale.set(L * 2.4, 1, B * 4.2); this.wake.position.set(-L * 0.85, y + 0.05, 0); this.wake.rotation.y = Math.PI; // mask widens toward +u; flip so it widens aft
    this.wakeMap.repeat.set(L / (R * 0.8), 1); this.foamMap.repeat.set(2, 1);
    this.kind = kind;
  }
  update(t, show, moving = true, submerged = false) {
    this.uniforms.uTime.value = t;
    this.normal.offset.set((t * 0.012) % 1, (t * 0.007) % 1);
    const f = show && !submerged;
    this.ring.visible = f; this.wake.visible = f && this.kind !== 'other';
    if (f) { this.wakeMap.offset.x = (t * 0.05) % 1; this.foamMap.offset.set((t * 0.01) % 1, (t * 0.006) % 1); }
  }
  setVisible(on) { this.mesh.visible = on; if (!on) { this.ring.visible = false; this.wake.visible = false; } }
}
