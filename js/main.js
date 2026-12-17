import { GROUPS, PLATFORMS, byId, randomHull } from './data.js';
import { Viewer } from './viewer.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------------- persistence ----------------
const KEY = 'platformid.v1';
const store = Object.assign({ learned: {}, stats: {} }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => localStorage.setItem(KEY, JSON.stringify(store));

// ---------------- state ----------------
const S = { mode: 'study', id: 'nimitz', tab: 'overview', pin: -1, part: -1, cmpB: 'ford', filter: '', sync: true };
const TB = { explode: 0, xray: false, labels: true, sil: false, spin: true, auto: false, sub: false, sea: true };
const Q = { groups: new Set(GROUPS.map(g => g.id)), sil: false, n: 0, right: 0, streak: 0, best: 0, cur: null, last: null };
const vA = new Viewer($('#viewA')); let vB = null;
const viewers = () => (S.mode === 'compare' && vB ? [vA, vB] : [vA]);
const each = fn => viewers().forEach(fn);

// ---------------- sidebar ----------------
function renderSide() {
  const side = $('#side');
  if (S.mode === 'quiz') return renderQuizSide(side);
  side.innerHTML = `<div class="search"><input id="q" placeholder="Search platforms…" value="${esc(S.filter)}"></div>` + GROUPS.map(g => {
    const items = PLATFORMS.filter(p => p.group === g.id && (!S.filter || (p.cls + p.abbr + p.type).toLowerCase().includes(S.filter.toLowerCase())));
    if (!items.length) return '';
    return `<div class="grp">${g.name}</div>` + items.map(p => `<button class="item ${p.id === S.id ? 'on' : ''} ${store.learned[p.id] ? 'learned' : ''}" data-id="${p.id}"><span class="ab">${esc(p.abbr)}</span><span class="nm">${esc(p.cls)}<small>${esc(p.type)}</small></span><span class="ck"></span></button>`).join('');
  }).join('');
  $('#q').oninput = e => { S.filter = e.target.value; const pos = e.target.selectionStart; renderSide(); const i = $('#q'); i.focus(); i.setSelectionRange(pos, pos); };
  side.querySelectorAll('.item').forEach(b => b.onclick = () => { document.body.classList.remove('menu'); select(b.dataset.id); });
}
function renderQuizSide(side) {
  const rows = PLATFORMS.map(p => { const s = store.stats[p.id] || { r: 0, w: 0 }, t = s.r + s.w, pc = t ? Math.round(100 * s.r / t) : 0; return `<div class="mrow"><span>${esc(p.cls)} <span style="color:var(--dim)">${esc(p.abbr)}</span></span><div class="mb"><i class="${t ? (pc < 50 ? 'low' : pc < 80 ? 'mid' : '') : ''}" style="width:${t ? pc : 0}%"></i></div></div>`; }).join('');
  side.innerHTML = `<div class="sidepad"><h3>Photo-test scope</h3>${GROUPS.map(g => `<label class="chk"><input type="checkbox" data-g="${g.id}" ${Q.groups.has(g.id) ? 'checked' : ''}>${g.name} <span style="color:var(--dim);font-size:12px">(${PLATFORMS.filter(p => p.group === g.id).length})</span></label>`).join('')}
    <h3>Difficulty</h3><label class="chk"><input type="checkbox" id="qsil" ${Q.sil ? 'checked' : ''}>Silhouette only (black shape)</label>
    <p>On the real test the photo shows the hull number when the class needs it. Missed platforms come up more often.</p>
    <h3>Mastery</h3><div class="mastery">${rows}</div>
    <div class="row" style="margin-top:14px"><button class="btn" id="resetStats">Reset stats</button></div></div>`;
  side.querySelectorAll('[data-g]').forEach(c => c.onchange = () => { c.checked ? Q.groups.add(c.dataset.g) : Q.groups.delete(c.dataset.g); if (!Q.groups.size) { Q.groups.add(c.dataset.g); c.checked = true; } nextQuestion(); });
  $('#qsil').onchange = e => { Q.sil = e.target.checked; vA.setSilhouette(Q.sil && !(Q.cur && Q.cur.done)); };
  $('#resetStats').onclick = () => { if (confirm('Reset all quiz stats?')) { store.stats = {}; save(); renderSide(); } };
}
function updateProgress() { const n = Object.keys(store.learned).filter(k => store.learned[k]).length; $('#progText').textContent = `${n} / ${PLATFORMS.length} learned`; $('#progBar').style.width = (100 * n / PLATFORMS.length) + '%'; }

// ---------------- toolbar ----------------
function renderToolbar(opts = {}) {
  const p = vA.plat, tb = $('#toolbar'), m = vA.model; if (!p || !m) { tb.innerHTML = ''; return; }
  const quiz = S.mode === 'quiz' && !opts.reveal;
  const btn = (k, label, cond = true) => cond ? `<button class="tb ${TB[k] ? 'on' : ''}" data-k="${k}">${label}</button>` : '';
  tb.innerHTML = quiz
    ? `<button class="tb ${Q.sil ? 'on' : ''}" data-act="sil">Silhouette</button><button class="tb" data-act="angle">New angle</button><button class="tb" data-act="reset">Reset view</button>`
    : `<label class="slider">Break apart <input type="range" id="exp" min="0" max="1" step="0.01" value="${TB.explode}"></label>${vA.hasDecks() ? `<label class="slider">Decks <input type="range" id="dks" min="0" max="1" step="0.01" value="${TB.decks || 0}"></label>` : ''}<span class="sep"></span>
       ${btn('xray', 'X-ray', vA.hasSkin)}${btn('labels', 'Labels')}${btn('sil', 'Silhouette')}${btn('spin', 'Spin rotors', m.spinners.length > 0)}${btn('auto', 'Turntable')}${btn('sub', 'Dive', p.group === 'sub')}${btn('sea', 'Water', p.env === 'sea')}
       <span class="sep"></span>${m.toggles.map((t, i) => `<button class="tb ${t.on ? 'on' : ''}" data-tg="${i}">${t.label}</button>`).join('')}${p.hull ? '<button class="tb" data-act="hull">Hull # ⟳</button>' : ''}<button class="tb" data-act="reset">Reset view</button>`;
  const dks = $('#dks'); if (dks) dks.oninput = () => { TB.decks = +dks.value; each(v => v.setDecks(TB.decks)); };
  const exp = $('#exp'); if (exp) exp.oninput = () => { TB.explode = +exp.value; each(v => v.setExplode(TB.explode)); };
  tb.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; TB[k] = !TB[k]; b.classList.toggle('on', TB[k]); applyTB(); });
  tb.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => { const t = m.toggles[+b.dataset.tg]; t.on = !t.on; t.fn(t.on); b.classList.toggle('on', t.on); });
  tb.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
    const a = b.dataset.act;
    if (a === 'reset') each(v => v.resetView()); if (a === 'angle') vA.randomView();
    if (a === 'sil') { Q.sil = !Q.sil; vA.setSilhouette(Q.sil); b.classList.toggle('on', Q.sil); const c = $('#qsil'); if (c) c.checked = Q.sil; }
    if (a === 'hull') { each(v => { const h = randomHull(v.plat); v.setHull(h); }); updateTags(); }
  });
}
function applyTB() {
  each(v => { v.setXray(TB.xray); v.setLabels(TB.labels); v.setSilhouette(TB.sil); v.spin = TB.spin; v.autoRotate = TB.auto; v.setSea(TB.sea); if (v.plat && v.plat.group === 'sub') v.setSubmerged(TB.sub); });
}
function resetTB() { Object.assign(TB, { decks: 0, explode: 0, xray: false, labels: true, sil: false, spin: true, auto: false, sub: false, sea: true }); }

function tagHTML(v) { const p = v.plat; if (!p) return ''; return `${esc(p.cls)} <small>${esc(p.hull && v.hullText ? p.hull.prefix + ' ' + v.hullText : p.abbr)} · ${esc(p.type)}</small>`; }
function updateTags() { $('#tagA').innerHTML = tagHTML(vA); if (vB) $('#tagB').innerHTML = tagHTML(vB); }

// ---------------- mode switching ----------------
function setMode(m) {
  S.mode = m; $('#app').dataset.mode = m; document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  if (m === 'compare' && !vB) { vB = new Viewer($('#viewB')); vB.controls.addEventListener('change', () => syncFrom(vB, vA)); vA.controls.addEventListener('change', () => syncFrom(vA, vB)); }
  setTimeout(() => { vA.resize(); vB && vB.resize(); }, 30);
  if (m === 'study') { resetTB(); select(S.id); }
  if (m === 'quiz') { vA.setSilhouette(false); nextQuestion(); }
  if (m === 'compare') { resetTB(); loadCompare(S.id, S.cmpB === S.id ? defaultPartner(S.id) : S.cmpB); }
  renderSide();
}
let syncing = false;
function syncFrom(a, b) { if (S.mode !== 'compare' || !S.sync || syncing || !b || !a.model || !b.model) return; syncing = true; b.setAngles(a.getAngles()); syncing = false; }
document.querySelectorAll('#modes button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
$('#burger').onclick = () => document.body.classList.toggle('menu');

// ---------------- STUDY ----------------
function select(id) {
  S.id = id; S.pin = -1; S.part = -1;
  if (S.mode === 'compare') return loadCompare(id, S.cmpB === id ? defaultPartner(id) : S.cmpB);
  if (S.mode === 'quiz') return;
  const p = byId[id]; resetTB(); vA.setSilhouette(false); vA.setLabels(true); vA.autoRotate = false; vA.setExplode(0);
  vA.load(p, { hull: randomHull(p) }); vA.onPin = i => { S.pin = i; S.tab = 'tells'; renderPanel(); };
  $('#tagA').innerHTML = tagHTML(vA); applyTB(); renderToolbar(); renderPanel();
  document.querySelectorAll('.item').forEach(b => b.classList.toggle('on', b.dataset.id === id));
}
function flat() { return PLATFORMS.map(p => p.id); }
function step(d) { const f = flat(), i = (f.indexOf(S.id) + d + f.length) % f.length; select(f[i]); renderSide(); }

function renderPanel() {
  const panel = $('#panel');
  if (S.mode === 'quiz') return renderQuizPanel();
  if (S.mode === 'compare') return renderComparePanel();
  const p = byId[S.id], m = vA.model; if (!m) return;
  const learned = !!store.learned[p.id];
  const tabs = [['overview', 'Overview'], ['tells', 'Tells'], ['parts', 'Parts']];
  let body = '';
  if (S.tab === 'overview') body = `<div class="pad">
      <div class="sec"><h3>Mission</h3><p>${esc(p.mission)}</p></div>
      ${p.role ? `<div class="sec"><h3>Role</h3><p>${esc(p.role)}</p></div>` : ''}
      <div class="sec"><h3>How to answer on the test</h3><p>“This is a <b style="color:var(--amber2)">${esc(p.cls)}</b> — <b>${esc(p.abbr)}</b>, ${esc(p.type)} — because ${esc((p.tells[0] || '').charAt(0).toLowerCase() + (p.tells[0] || '').slice(1))}.”</p></div>
      <div class="row"><button class="btn ${learned ? 'ok' : 'pri'}" id="learn">${learned ? '✓ Learned' : 'Mark as learned'}</button><button class="btn" id="prev">← Prev</button><button class="btn" id="next">Next →</button></div>
      <div class="legend">Tip: open <b>Parts</b> and drag <b>Break apart</b> to see inside. Use <kbd>←</kbd> <kbd>→</kbd> to step through platforms.</div></div>`;
  if (S.tab === 'tells') body = `<div class="pad">
      ${S.pin >= 0 && m.pins[S.pin] ? `<div class="pinbox"><b>${S.pin + 1}. ${esc(m.pins[S.pin].label)}</b><p>${esc(m.pins[S.pin].desc)}</p></div>` : ''}
      <div class="sec"><h3>Know the tells (your “because…”)</h3>${p.tells.map(t => `<div class="tell">${esc(t)}</div>`).join('')}</div>
      <div class="sec pinlist"><h3>Features on the model</h3>${m.pins.map((pi, i) => `<button data-pin="${i}" class="${i === S.pin ? 'on' : ''}"><i>${i + 1}</i>${esc(pi.label)}</button>`).join('')}</div>
      ${p.vs && p.vs.length ? `<div class="sec"><h3>Easily confused with</h3>${p.vs.map(v => `<button class="pair" data-vs="${v}">${esc(byId[v].cls)} <small>${esc(byId[v].abbr)}</small> · compare →</button>`).join('')}</div>` : ''}</div>`;
  if (S.tab === 'parts') body = `<div class="pad"><div class="sec"><h3>Break it apart — click a part</h3>${m.parts.map((pt, i) => `<button class="part ${i === S.part ? 'on' : ''}" data-part="${i}"><b><i>${String(i + 1).padStart(2, '0')}</i>${esc(pt.name)}</b><p>${esc(pt.desc)}</p></button>`).join('')}</div>
      <div class="row"><button class="btn pri" id="explode">Explode</button><button class="btn" id="assemble">Reassemble</button></div></div>`;
  panel.innerHTML = `<div class="ph"><div class="kick">${esc(GROUPS.find(g => g.id === p.group).name)}</div><h1>${esc(p.cls)}</h1><div class="sub">${esc(p.type)}</div>
    <div class="chips"><span class="chip">ABBR <b>${esc(p.abbr)}</b></span>${p.hullText ? `<span class="chip">HULL <b>${esc(p.hullText)}</b></span>` : ''}</div></div>
    <div class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${S.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}`;
  panel.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; renderPanel(); });
  panel.querySelectorAll('[data-pin]').forEach(b => b.onclick = () => { S.pin = +b.dataset.pin; vA.selectPin(S.pin); renderPanel(); });
  panel.querySelectorAll('[data-part]').forEach(b => b.onclick = () => { const i = +b.dataset.part; S.part = S.part === i ? -1 : i; vA.highlightPart(S.part); renderPanel(); });
  panel.querySelectorAll('[data-vs]').forEach(b => b.onclick = () => { S.cmpB = b.dataset.vs; setMode('compare'); });
  const L = $('#learn'); if (L) L.onclick = () => { store.learned[p.id] = !store.learned[p.id]; save(); updateProgress(); renderPanel(); renderSide(); };
  const pv = $('#prev'), nx = $('#next'); if (pv) pv.onclick = () => step(-1); if (nx) nx.onclick = () => step(1);
  const ex = $('#explode'), as = $('#assemble'); if (ex) ex.onclick = () => { TB.explode = 1; vA.setExplode(1); renderToolbar(); }; if (as) as.onclick = () => { TB.explode = 0; vA.setExplode(0); vA.highlightPart(-1); S.part = -1; renderToolbar(); renderPanel(); };
  if (S.tab !== 'parts') vA.highlightPart(-1);
}

// ---------------- QUIZ ----------------
function weight(p) { const s = store.stats[p.id] || { r: 0, w: 0 }; return Math.max(0.35, 1 + 2 * s.w - 0.5 * s.r) * (p.id === Q.last ? 0.05 : 1); }
function nextQuestion() {
  const pool = PLATFORMS.filter(p => Q.groups.has(p.group)); const ws = pool.map(weight); let r = Math.random() * ws.reduce((a, b) => a + b, 0), p = pool[0];
  for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) { p = pool[i]; break; } }
  Q.last = p.id;
  const near = [...p.vs.map(v => byId[v]), ...shuffle(PLATFORMS.filter(x => x.group === p.group && x.id !== p.id && !p.vs.includes(x.id))), ...shuffle(PLATFORMS.filter(x => x.group !== p.group))];
  const seen = new Set([p.cls]); const opts = [p]; for (const x of near) { if (opts.length >= 6) break; if (Q.groups.has(x.group) && !seen.has(x.cls)) { seen.add(x.cls); opts.push(x); } }
  const others = [...p.vs.map(v => byId[v]), ...shuffle(PLATFORMS.filter(x => x.group === p.group && x.id !== p.id)), ...shuffle(PLATFORMS.filter(x => x.id !== p.id))];
  const rsn = [pick(p.tells)]; for (const x of others) { if (rsn.length >= 4) break; const t = pick(x.tells); if (!rsn.includes(t) && !p.tells.includes(t)) rsn.push(t); }
  Q.cur = { p, opts: shuffle(opts), reasons: shuffle(rsn), correctReason: rsn[0], step: 1, picked: null, rpicked: null, done: false };
  vA.setLabels(false); vA.spin = false; vA.autoRotate = false; vA.setExplode(0); vA.setXray(false);
  vA.load(p, { hull: randomHull(p) }); vA.setLabels(false); vA.setSilhouette(Q.sil); vA.randomView(); vA.pinLayer.style.display = 'none';
  $('#tagA').innerHTML = ''; renderToolbar(); renderPanel(); renderSideStatsOnly();
}
function renderSideStatsOnly() { if (S.mode === 'quiz') renderSide(); }
function renderQuizPanel() {
  const c = Q.cur, panel = $('#panel'); if (!c) return; const p = c.p;
  const acc = Q.n ? Math.round(100 * Q.right / Q.n) : 0;
  let html = `<div class="pad q"><div class="qhead"><span>PHOTO TEST · Q${Q.n + (c.done ? 0 : 1)}</span><span class="scorebar"><span><b>${Q.right}</b>/${Q.n} (${acc}%)</span><span>streak <b>${Q.streak}</b></span></span></div>`;
  if (c.step === 1) html += `<h2>What class is this?</h2><div class="qs">Rotate the model. ${p.hull ? 'Read the hull number painted on the side.' : 'Use the shape and equipment.'} Then <b>type</b> the class name (or its designation, e.g. “Nimitz”, “E-6B”).</div><form id="ansf" autocomplete="off"><input id="ans" class="ans" type="text" placeholder="Type your answer…" autocapitalize="off" spellcheck="false"><div class="row" style="margin-top:8px"><button class="btn pri" type="submit" style="flex:1">Submit ⏎</button><button class="btn" type="button" id="idk">I don’t know</button></div></form>`;
  if (c.step === 2) html += `<h2>${c.picked === p.id ? 'Correct — now justify it.' : (c.typed ? 'Not quite — you typed “' + esc(c.typed) + '”. ' : 'Not quite — ') + 'see why.'}</h2><div class="qs">Pick the reason that identifies a <b style="color:var(--amber2)">${esc(p.cls)}</b>. (The test wants hull number or a distinguishing feature.)</div>` + c.reasons.map((r, i) => `<button class="opt reason" data-r="${i}"><span class="k">${i + 1}</span><span class="t">${esc(r)}</span></button>`).join('');
  if (c.step === 3) html += `<div class="reveal"><div class="big">${c.picked === p.id ? '<em>✓</em> ' : '✗ '}${esc(p.cls)} <span style="color:var(--amber2)">${esc(p.abbr)}</span></div><div style="color:var(--mut);margin:4px 0 10px">${esc(p.type)}${p.hullText ? ' · ' + esc(p.hullText) : ''}</div>${p.tells.map(t => `<div class="tell">${esc(t)}</div>`).join('')}<div class="sec" style="margin:12px 0 0"><h3>Mission</h3><p style="font-size:13.5px">${esc(p.mission)}</p></div></div>
      <div class="row" style="margin-top:14px"><button class="btn pri" id="nextq" style="flex:1">Next photo ⏎</button></div><div class="legend">Labels and Break-apart are on below the model — poke around before moving on.</div>`;
  panel.innerHTML = html + '</div>';
  const af = $('#ansf'); if (af) { af.onsubmit = e => { e.preventDefault(); const v = $('#ans').value.trim(); if (!v) return; const g = matchAnswer(v); c.typed = v; answerClass(g === c.p.id ? g : (g || 'none')); }; $('#idk').onclick = () => { c.typed = ''; answerClass('none'); }; setTimeout(() => { const i = $('#ans'); if (i) i.focus(); }, 30); }
  panel.querySelectorAll('[data-r]').forEach(b => b.onclick = () => answerReason(+b.dataset.r));
  const nq = $('#nextq'); if (nq) nq.onclick = nextQuestion;
  if (c.step === 2) { panel.querySelectorAll('[data-o]').forEach(() => 0); }
}
// ---- typed-answer matching: class name, unique abbreviation, or distinctive keyword; tolerant of small typos ----
const nz = t => t.toLowerCase().replace(/[‘’'`]/g, '').replace(/\bclass\b/g, '').replace(/[^a-z0-9]/g, '');
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
let ALIAS = null;
function buildAliases() {
  const tokCount = {}, abCount = {}; const toks = p => p.cls.toLowerCase().replace(/[‘’'`]/g, '').split(/[^a-z0-9]+/).filter(t => t.length >= 4 && !['class', 'tanker', 'island', 'ferry', 'high', 'mobility', 'artillery', 'rocket', 'system', 'personnel', 'carrier'].includes(t));
  PLATFORMS.forEach(p => { new Set(toks(p)).forEach(t => tokCount[t] = (tokCount[t] || 0) + 1); abCount[nz(p.abbr)] = (abCount[nz(p.abbr)] || 0) + 1; });
  const extra = { mk6: ['mk6', 'markvi', 'mark6', 'mkvi'], losangeles: ['la', '688', 'la688'], sanantonio: ['sanantonio'], harpersferry: ['harpersferry', 'harpers'], whidbey: ['whidbeyisland', 'whidbey'], himars: ['himars'], cmv22: ['cmv22', 'cmv22b', 'cmv22bosprey'], mv22: ['mv22', 'mv22b', 'mv22osprey'], acv: ['acv', 'acvp'], lav25: ['lav', 'lav25'] };
  ALIAS = PLATFORMS.map(p => { const a = new Set([nz(p.cls), ...(extra[p.id] || [])]); toks(p).forEach(t => { if (tokCount[t] === 1) a.add(t); }); if (abCount[nz(p.abbr)] === 1 && nz(p.abbr) !== 'na') a.add(nz(p.abbr)); return { id: p.id, a: [...a].filter(x => x.length >= 2) }; });
}
function matchAnswer(v) {
  if (!ALIAS) buildAliases(); const q = nz(v); if (!q) return null;
  for (const e of ALIAS) if (e.a.includes(q)) return e.id;
  let best = null, bd = 9; for (const e of ALIAS) for (const a of e.a) { const lim = a.length >= 9 ? 2 : a.length >= 5 ? 1 : 0; const d = lev(q, a); if (d <= lim && d < bd) { bd = d; best = e.id; } }
  return best;
}
function answerClass(id) {
  const c = Q.cur; if (c.step !== 1) return; c.picked = id; const ok = id === c.p.id; Q.n++; if (ok) { Q.right++; Q.streak++; Q.best = Math.max(Q.best, Q.streak); } else Q.streak = 0;
  const s = store.stats[c.p.id] || (store.stats[c.p.id] = { r: 0, w: 0 }); ok ? s.r++ : s.w++; save(); c.step = 2; renderPanel();
}
function answerReason(i) {
  const c = Q.cur; if (c.step !== 2) return; c.rpicked = i; const ok = c.reasons[i] === c.correctReason;
  const btns = [...document.querySelectorAll('[data-r]')]; btns.forEach((b, k) => { b.disabled = true; if (c.reasons[k] === c.correctReason) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); else b.classList.add('dim'); });
  setTimeout(() => reveal(), ok ? 650 : 1500);
}
function reveal() {
  const c = Q.cur; if (!c || c.step === 3) return; c.step = 3; c.done = true;
  vA.setSilhouette(false); vA.setLabels(true); vA.pinLayer.style.display = ''; vA.spin = true; TB.labels = true; $('#tagA').innerHTML = tagHTML(vA); vA.onPin = null;
  renderToolbar({ reveal: true }); renderPanel(); renderSide(); updateAfterQuiz();
}
function updateAfterQuiz() { /* hook */ }

// ---------------- COMPARE ----------------
function defaultPartner(id) { const p = byId[id]; return (p.vs && p.vs[0]) || PLATFORMS.find(x => x.group === p.group && x.id !== id).id; }
function loadCompare(a, b) {
  S.id = a; S.cmpB = b; S.pin = -1; const pa = byId[a], pb = byId[b];
  resetTB(); [vA, vB].forEach(v => { v.setSilhouette(false); v.setLabels(true); v.setExplode(0); v.autoRotate = false; });
  vA.load(pa, { hull: randomHull(pa) }); vB.load(pb, { hull: randomHull(pb) }); vB.resize(); vA.resize();
  vA.onPin = vB.onPin = null; setTimeout(() => { vA.resetView(true); vB.resetView(true); }, 40);
  updateTags(); renderToolbar(); renderPanel(); document.querySelectorAll('.item').forEach(x => x.classList.toggle('on', x.dataset.id === a));
}
function renderComparePanel() {
  const a = byId[S.id], b = byId[S.cmpB], panel = $('#panel');
  const pairs = []; PLATFORMS.forEach(p => (p.vs || []).forEach(v => { if (!pairs.some(([x, y]) => (x === p.id && y === v) || (x === v && y === p.id))) pairs.push([p.id, v]); }));
  panel.innerHTML = `<div class="ph"><div class="kick">Spot the difference</div><h1>Compare</h1><div class="sub">Views are locked together so you can flip between angles.</div></div>
    <div class="pad"><div class="sec"><h3>Platform B</h3><select id="selB">${GROUPS.map(g => `<optgroup label="${g.name}">${PLATFORMS.filter(p => p.group === g.id && p.id !== a.id).map(p => `<option value="${p.id}" ${p.id === b.id ? 'selected' : ''}>${esc(p.cls)} (${esc(p.abbr)})</option>`).join('')}</optgroup>`).join('')}</select>
    <label class="chk"><input type="checkbox" id="syncc" ${S.sync ? 'checked' : ''}>Lock camera angles</label></div>
    <div class="sec"><h3>The tells</h3><div class="cmp"><div><h4>${esc(a.cls)}</h4><ul>${a.tells.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div><div><h4>${esc(b.cls)}</h4><ul>${b.tells.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div></div></div>
    <div class="sec"><h3>Classic look-alike pairs</h3>${pairs.map(([x, y]) => `<button class="pair" data-pair="${x}|${y}">${esc(byId[x].cls)} <small>vs</small> ${esc(byId[y].cls)}</button>`).join('')}</div></div>`;
  $('#selB').onchange = e => loadCompare(S.id, e.target.value);
  $('#syncc').onchange = e => { S.sync = e.target.checked; if (S.sync) syncFrom(vA, vB); };
  panel.querySelectorAll('[data-pair]').forEach(bt => bt.onclick = () => { const [x, y] = bt.dataset.pair.split('|'); loadCompare(x, y); renderSide(); });
}

// ---------------- keys ----------------
addEventListener('keydown', e => {
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (S.mode === 'study') { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }
  if (S.mode === 'quiz' && Q.cur) {
    const n = parseInt(e.key); const c = Q.cur;
    if (n >= 1 && c.step === 2 && c.reasons[n - 1]) answerReason(n - 1);
    if ((e.key === ' ' || e.key === 'Enter') && c.step === 3) { e.preventDefault(); nextQuestion(); }
  }
});
setTimeout(() => { const h = $('#hint'); if (h) h.style.opacity = 0; }, 7000);

// ---------------- boot ----------------
const qs = new URLSearchParams(location.search); if (qs.get('p') && byId[qs.get('p')]) S.id = qs.get('p'); if (qs.get('mode')) S.mode = qs.get('mode');
if (qs.get('bare')) document.body.classList.add('bare');
window.__app = { S, setMode, select, vA };
updateProgress(); renderSide(); setMode(S.mode);
if (qs.get('explode')) { TB.explode = +qs.get('explode'); vA.setExplode(TB.explode); vA.explodeCur = TB.explode; }
if (qs.get('decks')) { TB.decks = +qs.get('decks'); vA.setDecks(TB.decks); renderToolbar(); }
if (qs.get('xray')) { TB.xray = true; applyTB(); }
if (qs.get('sil')) { TB.sil = true; applyTB(); }
if (qs.get('az')) vA.resetView(true, +qs.get('az'), +(qs.get('el') || 0.3));
if (qs.get('tab')) { S.tab = qs.get('tab'); renderPanel(); }
if (qs.get('water') === '0') { TB.sea = false; applyTB(); }
if (qs.get('labels') === '0') { TB.labels = false; applyTB(); }
if (qs.get('toggle') !== null && vA.model) { const t = vA.model.toggles[+qs.get('toggle')]; if (t) { t.on = true; t.fn(true); renderToolbar(); } }
