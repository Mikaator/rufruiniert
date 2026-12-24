// 3D-Ansicht von „Opas Geburtstag“. Zeigt nur, was der Server sagt; Regeln stehen in docs/opas-geburtstag.md.
import { WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, Mesh, InstancedMesh, MeshLambertMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, PointLight, SpotLight, Matrix4, Vector3, Quaternion, BufferGeometry, BufferAttribute, PCFShadowMap, DoubleSide, AdditiveBlending } from './drei.js';
import { STATIONEN, HINDERNISSE } from './karte.js';
import { haus as baueHaus, atlas, bodenschatten, AO, BEUTE, beuteGeometrie, TELEFON, telefonGeometrie, stuhlGeometrie, BALLONS, ballonGeometrie, schnurGeometrie, kegelGeometrie, ringGeometrie, zielGeometrie, SESSEL, WEICHE } from './modelle.js';
import { Figur, dingeFrei } from './figuren.js';

// Platz, den Kopfzeile, Partyliste und Knöpfe verdecken. haus.rand = {oben,unten,links,rechts} ersetzt das
const freiraum = (b, h) => (b >= 900 && h > 560 ? { oben: 62, unten: 70, links: 0, rechts: 0 } : h > b ? { oben: 110, unten: 84, links: 0, rechts: 0 } : { oben: 58, unten: 50, links: 0, rechts: 0 });
const VERDECKT = '.p-top, .hb-oben > *, .hb-unten > *';
// Antippbare Körper der Stationen: [x1, x2, y1, y2, z1, z2]
const KOERPER = {
  pc: [-7.1, -4.95, 0, 1.3, -5.9, -4.75], steckdose: [-4.55, -4.05, 0.1, 0.5, -5.95, -5.85], telefon: [-1, 0, 0, 0.95, 0.1, 0.6], sofa: [-1.95, -0.85, 0, 0.95, -3.7, -1.5], pflanze: [0.15, 0.95, 0, 1.35, -5.9, -5.3],
  herd: [2.65, 3.35, 0, 1.2, -5.9, -5.2], kuehlschrank: [6.45, 7.25, 0, 1.9, -5.9, -5.2], keksdose: [4.7, 5.3, 0.4, 1.3, -5.8, -5.25], kuechentisch: [2.5, 4.7, 0, 1.15, -3.25, -2.2], pinnwand: [1.45, 2.95, 0.95, 1.95, 0, 0.12],
  sicherung: [-7.35, -6.65, 0.9, 1.85, 0, 0.25], tuer: [7.7, 8.15, 0, 2.1, 0.85, 2.15], klingel: [8.1, 8.5, 0.5, 1.4, 0.3, 0.7], schrank: [-7.95, -7.05, 0, 2.05, 4, 6], sparschwein: [-1.8, -1, 0, 1.2, 5.1, 6.1], gebuesch: [5.1, 6.9, 0, 0.8, 6.4, 7], lieferwagen: [10.9, 12.7, 0, 1.95, -4.6, -1.4],
};
const ORT = Object.fromEntries(Object.entries(KOERPER).map(([k, [a, b, c, d, e, f]]) => [k, [(a + b) / 2, d, (e + f) / 2, c]]));
const NACHT = { himmel: new Color('#0d1526'), tag: new Color('#bfe0dc') };
const el = (tag, stil, text) => { const e = document.createElement(tag); Object.assign(e.style, stil); if (text != null) e.textContent = text; return e; };
const SVG = 'http://www.w3.org/2000/svg', svg = (w, teile) => { const s = document.createElementNS(SVG, 'svg'); s.setAttribute('viewBox', '0 0 40 40'); s.setAttribute('width', w); s.setAttribute('height', w); s.style.display = 'block'; for (const [t, a] of teile) { const e = document.createElementNS(SVG, t); for (const k in a) e.setAttribute(k, a[k]); s.append(e); } return s; };
const ZEICHEN = {
  aufgabe: ['#ffcf3f', [['rect', { x: 17, y: 9, width: 6, height: 14, rx: 3, fill: '#4a3208' }], ['circle', { cx: 20, cy: 29, r: 3.4, fill: '#4a3208' }]]],
  beute: ['#a873e8', [['path', { d: 'M15 11h10l-2 5c6 3 8 8 8 11 0 4-3 5-11 5S9 31 9 27c0-3 2-8 8-11z', fill: '#fff' }], ['rect', { x: 14.5, y: 14.5, width: 11, height: 3, rx: 1.5, fill: '#5b2f96' }]]],
  alarm: ['#f0503c', [['path', { d: 'M20 8c-6 0-8 5-8 10v6l-3 4h22l-3-4v-6c0-5-2-10-8-10z', fill: '#fff' }], ['circle', { cx: 20, cy: 31, r: 3, fill: '#fff' }]]],
};
const SCHRIFT = 'system-ui, "Segoe UI", Roboto, sans-serif';
const V = new Vector3(), Q = new Quaternion(), S = new Vector3(), M = new Matrix4(), HOCH = new Vector3(0, 1, 0), mix = (a, b, t) => a + (b - a) * t;

export class Haus3D {
  constructor(eltern, { ruhig = false } = {}) {
    this.el = eltern; this.ruhig = !!ruhig; this.onTipp = null; this.uhr = null; this.liste = new Map(); this.folgt = null; this.zeichen = []; this.aus = []; this.rand = null; this.zielt = null; this.nacht = 0; this.sollNacht = 0; this.klingel = false; this.stufe = 0; this.zeiten = []; this.t = 0; this.blick = null; this.abstand = 0; this.fort = [];
    this.kasten = el('div', { position: 'absolute', inset: '0', overflow: 'hidden', touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', background: '#bfe0dc' }); if (getComputedStyle(eltern).position === 'static') { eltern.style.position = 'relative'; this.warStatisch = true; } eltern.append(this.kasten);
    this.schicht = el('div', { position: 'absolute', inset: '0', overflow: 'hidden', pointerEvents: 'none', font: `700 13px/1.2 ${SCHRIFT}` });
    this.hinweis = el('div', { position: 'absolute', inset: '0', display: 'none', placeItems: 'center', textAlign: 'center', padding: '24px', boxSizing: 'border-box', background: '#2c2622', color: '#fff6e4', font: `600 17px/1.45 ${SCHRIFT}` }); this.hinweis.setAttribute('role', 'alert');
    try { this.aufbau(); } catch (e) { this.kaputt = true; console.error('3D-Ansicht:', e); this.r?.dispose(); this.melde('Dein Browser kann die 3D-Ansicht gerade nicht zeigen. Schalte die Hardwarebeschleunigung ein oder nimm einen aktuellen Browser wie Chrome, Firefox oder Safari.'); }
    this.kasten.append(this.schicht, this.hinweis);
  }
  melde(text) { this.hinweis.textContent = text || ''; this.hinweis.style.display = text ? 'grid' : 'none'; }
  horch(ziel, art, fn, o) { ziel.addEventListener(art, fn, o); this.aus.push(() => ziel.removeEventListener(art, fn, o)); }
  merk(x) { this.fort.push(x); return x; }

  aufbau() {
    const cv = this.cv = el('canvas', { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', touchAction: 'none' }); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Opas Haus von oben');
    const r = this.r = new WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', stencil: false }); this.kasten.append(cv);
    r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; const sz = this.sz = new Scene(); sz.background = NACHT.tag.clone(); sz.fog = new Fog('#bfe0dc', 30, 60); this.kam = new PerspectiveCamera(32, 1, 1, 120);
    // Licht: Himmel, Sonne (nachts Mond), eine Lampe in der Küche, ein Strahler (tagsüber Stehlampe, im Dunkeln Taschenlampe)
    this.himmel = new HemisphereLight('#fff6e6', '#b08a6a', 1.75); this.sonne = new DirectionalLight('#ffe9c4', 2.5); this.sonne.position.set(-4, 16, 9.5); this.sonne.target.position.set(2, 0, 0.5); this.sonne.castShadow = true; const sc = this.sonne.shadow; sc.mapSize.set(2048, 2048); sc.bias = -0.0006; sc.normalBias = 0.025; sc.radius = 2.2;
    this.lampe = new PointLight('#ffc37a', 9, 7, 1.7); this.strahl = new SpotLight('#ffcf8a', 26, 6, 0.95, 0.8, 1.5); sz.add(this.himmel, this.sonne, this.sonne.target, this.lampe, this.strahl, this.strahl.target); this.schattenBox();
    // Haus
    const h = baueHaus(), tex = this.merk(atlas(Math.min(4, r.capabilities.getMaxAnisotropy()))); this.stoff = this.merk(new MeshLambertMaterial({ vertexColors: true, map: tex })); this.bunt = this.merk(new MeshLambertMaterial({ vertexColors: true })); const wandStoff = this.merk(new MeshLambertMaterial({ vertexColors: true, map: tex, transparent: true }));
    this.loch = { uLoch: { value: [0, 0, 1, 0] }, uStark: { value: 0 } }; wandStoff.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.loch); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uLoch; uniform float uStark;\nvoid main() {').replace('#include <opaque_fragment>', 'float lochD = length((gl_FragCoord.xy - uLoch.xy) / vec2(1.0, 1.25)) / uLoch.z; float lochA = (1.0 - smoothstep(0.55, 1.0, lochD)) * step(vViewPosition.z, uLoch.w) * uStark; diffuseColor.a *= 1.0 - 0.86 * lochA;\n#include <opaque_fragment>'); };
    const netz = (g, m, schatten) => { this.merk(g); const n = new Mesh(g, m); n.receiveShadow = true; n.castShadow = !!schatten; if (schatten && g.userData.schatten) { n.onBeforeShadow = () => g.setDrawRange(0, g.userData.schatten); n.onAfterShadow = () => g.setDrawRange(0, Infinity); } sz.add(n); return n; };
    this.fest = netz(h.fest, this.stoff, true); this.wand = netz(h.wand, wandStoff, true); this.wand.renderOrder = 2; this.leuchtStoff = this.merk(new MeshBasicMaterial({ vertexColors: true, map: tex })); netz(h.leucht, this.leuchtStoff).receiveShadow = false;
    // Weiche Bodenschatten
    const at = this.merk(bodenschatten(h.aoWand)), ag = new BufferGeometry(); ag.setAttribute('position', new BufferAttribute(new Float32Array([AO.x1, 0.026, AO.z2, AO.x2, 0.026, AO.z2, AO.x2, 0.026, AO.z1, AO.x1, 0.026, AO.z1]), 3)); ag.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); ag.setIndex([0, 1, 2, 0, 2, 3]); const am = netz(ag, this.merk(new MeshBasicMaterial({ map: at, transparent: true, depthWrite: false }))); am.renderOrder = 1; am.receiveShadow = false;
    // Bewegliches
    this.beute = {}; for (const [k, o] of Object.entries(BEUTE)) { const m = this.beute[k] = netz(beuteGeometrie(k), this.stoff); m.position.set(...o.p); m.rotation.y = o.ry; }
    const tg = telefonGeometrie(); this.telefon = netz(tg.geraet, this.bunt); this.telefon.position.set(...TELEFON); this.hoerer = netz(tg.hoerer, this.bunt); this.hoerer.position.set(TELEFON[0], TELEFON[1] + 0.165, TELEFON[2] - 0.04); this.stuhl = netz(stuhlGeometrie(), this.stoff, true); this.stuhl.position.set(-6, 0, -4.5); this.stuhl.rotation.y = Math.PI;
    netz(schnurGeometrie(), this.bunt); this.ballons = new InstancedMesh(this.merk(ballonGeometrie()), this.bunt, BALLONS.length); this.ballons.frustumCulled = false; BALLONS.forEach((b, i) => { this.ballons.setMatrixAt(i, M.makeTranslation(b.x, b.y, b.z)); this.ballons.setColorAt(i, new Color(b.f)); }); sz.add(this.ballons); this.merk(this.ballons);
    // Bodenzeichen: Schattenfleck unter jeder Figur, Farbring unter der Familie, Ziel
    const fg = new BufferGeometry(), fp = [0, 0, 0], fc = [0.2, 0.1, 0.07, 0.5], fi = []; for (let i = 0; i < 16; i++) { const w = i / 16 * Math.PI * 2; fp.push(Math.cos(w), 0, Math.sin(w)); fc.push(0.2, 0.1, 0.07, 0); fi.push(0, (i + 1) % 16 + 1, i + 1); } fg.setAttribute('position', new BufferAttribute(new Float32Array(fp), 3)); fg.setAttribute('color', new BufferAttribute(new Float32Array(fc), 4)); fg.setIndex(fi);
    const inst = (g, m, n, o) => { const i = this.merk(new InstancedMesh(this.merk(g), this.merk(m), n)); i.frustumCulled = false; i.renderOrder = o; i.count = 0; sz.add(i); return i; };
    this.flecken = inst(fg, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), 40, 1.1); this.ringe = inst(ringGeometrie(0.27, 0.345), new MeshBasicMaterial({ transparent: true, opacity: 0.92, depthWrite: false }), 16, 1.2); this.ringe.setColorAt(0, new Color());
    this.zielStoff = this.merk(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false })); this.zielRing = netz(zielGeometrie(), this.zielStoff); this.zielRing.receiveShadow = false; this.zielRing.visible = false; this.zielRing.renderOrder = 1.3;
    this.kegel = netz(kegelGeometrie(), this.merk(new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }))); this.kegel.receiveShadow = false; this.kegel.visible = false; this.kegel.renderOrder = 4;
    // Ereignisse
    const drück = new Map(); this.horch(cv, 'pointerdown', (e) => { if (e.button) return; drück.set(e.pointerId, [e.clientX, e.clientY, performance.now()]); });
    this.horch(cv, 'pointerup', (e) => { const d = drück.get(e.pointerId), allein = drück.size === 1; drück.delete(e.pointerId); if (d && allein && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 14 && performance.now() - d[2] < 700) this.tipp(e.clientX, e.clientY); }); this.horch(cv, 'pointercancel', (e) => drück.delete(e.pointerId)); this.horch(cv, 'pointerleave', (e) => { if (e.pointerType === 'mouse') drück.delete(e.pointerId); }); this.horch(cv, 'contextmenu', (e) => e.preventDefault());
    this.horch(cv, 'webglcontextlost', (e) => { e.preventDefault(); if (this.zu) return; this.verloren = true; this.melde('Einen Moment, Opa sucht die Brille …'); this.warte = setTimeout(() => this.melde('Die 3D-Ansicht ist abgestürzt. Bitte lade die Seite neu, dein Spiel läuft weiter.'), 5000); }); this.horch(cv, 'webglcontextrestored', () => { clearTimeout(this.warte); this.verloren = false; this.melde(''); this.zeiten.length = 0; });
    this.horch(document, 'visibilitychange', () => { this.letzte = 0; this.zeiten.length = 0; if (document.hidden) { cancelAnimationFrame(this.raf); this.raf = 0; } else if (!this.raf && !this.zu) this.raf = requestAnimationFrame(this.bild); });
    this.ro = new ResizeObserver(() => this.groesse()); this.ro.observe(this.kasten); this.bild = this.bild.bind(this); this.groesse(); this.raf = document.hidden ? 0 : requestAnimationFrame(this.bild);
  }
  schattenBox() { // Schattenkamera genau um Haus und Garten legen
    const c = this.sonne.shadow.camera; c.position.copy(this.sonne.position); c.up.set(0, 1, 0); c.lookAt(this.sonne.target.position); c.updateMatrixWorld(true); const inv = new Matrix4().copy(c.matrixWorld).invert(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const x of [-8.6, 13]) for (const y of [0, 2.7]) for (const z of [-6.4, 7.4]) { V.set(x, y, z).applyMatrix4(inv); [V.x, V.y, V.z].forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); } c.left = lo[0]; c.right = hi[0]; c.bottom = lo[1]; c.top = hi[1]; c.near = Math.max(0.5, -hi[2] - 3); c.far = -lo[2] + 1; c.updateProjectionMatrix();
  }
  groesse() {
    const b = this.kasten.clientWidth, h = this.kasten.clientHeight; if (!b || !h || this.kaputt) return; this.b = b; this.h = h; const grenze = [2, 1.5, 1.25, 1, 0.8, 0.8][this.stufe]; this.pv = Math.min(window.devicePixelRatio || 1, grenze); this.r.setPixelRatio(this.pv); this.r.setSize(b, h, false); this.kam.aspect = b / h; const R = this.R = this.rand || freiraum(b, h); this.kam.setViewOffset(b, h, (R.rechts - R.links) / 2, (R.unten - R.oben) / 2, b, h); this.kam.updateProjectionMatrix(); this.passt = null; for (const f of this.liste.values()) if (f.schild) f.schild.b = 0; if (this.raf && !document.hidden) this.zeichne(0);
  }

  // ---------- Schnittstelle ----------
  figuren(liste, jetzt) {
    if (jetzt != null) this.versatz = jetzt - performance.now(); if (this.kaputt || this.zu) return; const da = new Set(); for (const d of liste || []) { da.add(d.id); this.setz(d); } for (const id of [...this.liste.keys()]) if (!da.has(id)) this.entferne(id);
  }
  setz(d) {
    let f = this.liste.get(d.id); const gleich = f && ['aussehen', 'art', 'farbe'].every((k) => d[k] === undefined || d[k] === f.d[k]);
    if (f && !gleich) { const alt = f.d; this.entferne(d.id); d = { ...alt, ...d }; f = null; }
    if (!f) { if (!Array.isArray(d.von)) return; f = new Figur({ weg: [], t: 0, ...d }, d.art === 'schatten' ? (this.schwarz ||= this.merk(new MeshBasicMaterial({ color: '#17121c' }))) : this.bunt, this.bunt); this.liste.set(d.id, f); this.sz.add(f.netz); this.schild(f); }
    else { const e = { ...d }, a = f.d; if (e.t === a.t && JSON.stringify(e.weg) === JSON.stringify(a.weg) && JSON.stringify(e.von) === JSON.stringify(a.von)) { delete e.weg; delete e.von; delete e.t; } const name = e.name !== undefined && e.name !== a.name; f.daten(e); if (name) this.schild(f); }
  }
  entferne(id) { const f = this.liste.get(id); if (!f) return; f.ende(); f.schild?.e.remove(); f.blase?.e.remove(); this.liste.delete(id); }
  geh({ f, von, weg, t, blick }) { this.liste.get(f)?.geh({ von, weg, t, blick }); }
  figur(d) { if (d && !this.kaputt && !this.zu) this.setz(d); }
  folge(id) { if (this.folgt === (id ?? null)) return; const alt = this.liste.get(this.folgt); if (alt) { alt.lampe = false; alt.trage(); } this.folgt = id ?? null; this.passt = null; }
  // Ein Zimmer ganz zeigen: [x1, x2, z1, z2]. null = wieder das ganze Haus
  raum(r) { const k = r ? r.join() : ''; if (k === (this.raumK || '')) return; this.raumK = k; this.zimmer = r || null; this.passt = null; }
  schnitt() { this.blick = null; } // Kamera springt, statt zu schwenken
  ziel(z) { this.zielt = z ?? null; }
  markiere(liste) {
    for (const z of this.zeichen) z.e.remove(); this.zeichen = []; for (const { s, art } of liste || []) { if (!ORT[s] || !ZEICHEN[art]) continue; const [f, teile] = ZEICHEN[art], e = el('div', { position: 'absolute', left: '0', top: '0', width: '34px', height: '34px', willChange: 'transform' }), k = el('div', { position: 'absolute', inset: '0', borderRadius: '50%', background: f, border: '3px solid #fff', boxSizing: 'border-box', boxShadow: '0 3px 8px rgba(40,20,10,.35)' }), p = el('div', { position: 'absolute', left: '50%', top: '50%', width: '12px', height: '12px', margin: '-6px', background: '#fff', borderRadius: '2px' }); k.append(svg(28, teile)); e.append(p, k); this.schicht.append(e); this.zeichen.push({ s, art, e, p, n: this.zeichen.length }); }
  }
  weg(liste) { this.fehlt = new Set(liste || []); for (const k in this.beute || {}) this.beute[k].visible = !this.fehlt.has(k); }
  dunkel(an) { this.sollNacht = an ? 1 : 0; if (this.ruhig) this.nacht = this.sollNacht; }
  klingelt(an) { this.klingel = !!an; if (!this.schicht) return; if (an && !this.ring) { this.ring = el('div', { position: 'absolute', left: '0', top: '0', padding: '4px 10px', borderRadius: '12px 12px 12px 2px', background: '#f0503c', color: '#fff', font: `800 14px/1.2 ${SCHRIFT}`, whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(40,20,10,.35)' }, 'Ring ring!'); this.schicht.append(this.ring); } if (!an && this.ring) { this.ring.remove(); this.ring = null; } }
  sag(id, text) {
    const f = this.liste.get(id); if (!f) return; f.blase?.e.remove(); f.blase = null; if (!text) return; const t = String(text), e = el('div', { position: 'absolute', left: '0', top: '0', maxWidth: `${Math.min(230, (this.b || 300) - 24)}px`, width: 'max-content', boxSizing: 'border-box', padding: '7px 11px', borderRadius: '13px', background: '#fffdf6', color: '#2b211b', font: `600 14px/1.28 ${SCHRIFT}`, boxShadow: '0 3px 10px rgba(40,20,10,.32)', overflowWrap: 'anywhere', willChange: 'transform' }, t), z = el('div', { position: 'absolute', left: '50%', bottom: '-5px', width: '11px', height: '11px', marginLeft: '-5.5px', background: '#fffdf6', transform: 'rotate(45deg)', borderRadius: '2px' }); e.append(z); this.schicht.append(e); f.blase = { e, z, bis: this.t + 2.4 + Math.min(5, t.length * 0.055), b: 0 }; f.redet = Math.min(4, 0.6 + t.length * 0.05);
  }
  ende() {
    if (this.zu) return; this.zu = true; cancelAnimationFrame(this.raf); clearTimeout(this.warte); this.ro?.disconnect(); for (const f of this.aus) f(); this.aus = []; for (const id of [...this.liste.keys()]) this.entferne(id); for (const x of this.fort) x.dispose?.(); this.fort = []; dingeFrei(); this.sonne?.shadow.dispose(); if (this.r && !this.kaputt) { this.r.renderLists.dispose(); this.r.dispose(); this.r.forceContextLoss(); } this.sz?.clear(); this.kasten.remove(); if (this.warStatisch) this.el.style.position = ''; this.onTipp = null;
  }

  // Bild einer Figur von vorn als Data-URL, für Knöpfe und Karten
  portraet(d) {
    if (this.kaputt || this.zu || this.verloren) return ''; const k = [d.art, d.aussehen, d.farbe, d.traegt].join('|'); this.bilder ||= new Map(); if (this.bilder.has(k)) return this.bilder.get(k);
    const n = 176, f = new Figur({ ...d, id: 'bild', von: [0, 0], weg: [], t: 0, blick: 0, tut: null }, this.bunt, this.bunt), sz = new Scene(); sz.background = new Color('#cfe3d6'); const h = new HemisphereLight('#fff6e6', '#b08a6a', 2.3), s = new DirectionalLight('#ffe9c4', 2.2); s.position.set(-2, 4, 5); sz.add(h, s, f.netz); f.tick(0.001, 1, 0, [0, 0], true); f.netz.rotation.y = -0.2;
    const kam = new PerspectiveCamera(24, 1, 0.5, 20); kam.position.set(0, 1.42 * f.g, 2.9); kam.lookAt(0, 1.27 * f.g, 0); const r = this.r, pv = r.getPixelRatio(), auf = r.shadowMap.enabled; let url = '';
    try { r.shadowMap.enabled = false; r.setPixelRatio(1); r.setSize(n, n, false); r.render(sz, kam); url = this.cv.toDataURL('image/jpeg', 0.86); } finally { r.setPixelRatio(pv); r.setSize(this.b, this.h, false); r.shadowMap.enabled = auf; f.ende(); }
    if (this.raf) this.zeichne(0); this.bilder.set(k, url); return url;
  }

  // ---------- Schilder ----------
  schild(f) {
    f.schild?.e.remove(); f.schild = null; if (f.d.art === 'schatten' || !f.d.name) return; const d = f.d, fam = d.art === 'familie', opa = d.art === 'opa', e = el('div', { position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', padding: fam || opa ? '3px 8px' : '2px 6px', borderRadius: '9px', font: `${fam || opa ? 700 : 600} ${fam || opa ? 13 : 12}px/1.2 ${SCHRIFT}`, color: '#fff', background: fam ? 'rgba(38,28,24,.86)' : opa ? '#a3372b' : 'rgba(38,28,24,.6)', willChange: 'transform', transition: 'opacity .15s' });
    if (fam) { e.append(el('span', { display: 'inline-block', width: '9px', height: '9px', borderRadius: '50%', background: d.farbe || '#fff', marginRight: '5px', boxShadow: '0 0 0 1.5px #fff' })); } e.append(document.createTextNode(String(d.name ?? ''))); this.schicht.append(e); f.schild = { e, b: 0 };
  }
  tafeln() { // Lage der Bedienfelder über dem Bild, alle halbe Sekunde neu gemessen
    if (this.t < this.tafelZeit) return this.tafelListe; this.tafelZeit = this.t + 0.5; const k = this.kasten.getBoundingClientRect(); return (this.tafelListe = [...document.querySelectorAll(VERDECKT)].map((e) => e.getBoundingClientRect()).filter((q) => q.width > 4 && q.height > 4).map((q) => [q.left - k.left, q.top - k.top < 24 ? -999 : q.top - k.top, q.right - k.left, q.bottom - k.top]));
  }
  punkt(x, y, z) { V.set(x, y, z).project(this.kam); return [(V.x + 1) / 2 * this.b, (1 - V.y) / 2 * this.h, V.z]; }
  schilder() {
    const tafeln = this.tafeln(), belegt = [...tafeln], frei = (x, y, b, h) => !belegt.some((q) => x < q[2] && x + b > q[0] && y < q[3] && y + h > q[1]), pm = this.pxm, R = this.R, raus = (x, y, b, h) => { for (const [a, c, e, f] of tafeln) { if (x >= e || x + b <= a || y >= f || y + h <= c) continue; const w = [[e + 3 - x, 0], [0, f + 3 - y], [a - 3 - b - x, 0], [0, c - 3 - h - y]].filter(([p, q]) => x + p >= 0 && x + p + b <= this.b && y + q >= 0 && y + q + h <= this.h).sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]))[0]; if (!w || Math.abs(w[0] + w[1]) > 70) return null; x += w[0]; y += w[1]; } return tafeln.some((q) => x < q[2] && x + b > q[0] && y < q[3] && y + h > q[1]) ? null : [x, y]; }, lege = (o, x, y, auf, muss) => {
      if (!o.b) { o.b = o.e.offsetWidth; o.h = o.e.offsetHeight; } let ny = y, ok = frei(x, ny, o.b, o.h); for (let i = 0; !ok && i < auf; i++) { ny -= 6; ok = frei(x, ny, o.b, o.h); } if (!ok) { ny = y; for (let i = 0; !ok && i < auf; i++) { ny += 6; ok = frei(x, ny, o.b, o.h); } } if (!ok && !muss) return false; if (!ok) ny = y; belegt.push([x - 2, ny - 1, x + o.b + 2, ny + o.h + 1]); return ny; };
    const zeig = (o, x, y) => { if (!(Math.abs(o.x - x) + Math.abs(o.y - y) < 0.3)) { o.x = x; o.y = y; o.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } if (o.o !== 1) { o.o = 1; o.e.style.opacity = '1'; } }, weg = (o) => { if (o.o !== 0) { o.o = 0; o.e.style.opacity = '0'; } };
    const f = [...this.liste.values()].map((q) => { const [x, y, z] = this.punkt(q.x, (q.sitz ? 1.55 : 1.78) * q.g + (q.v.hut === 'party' ? 0.3 : ['turm', 'afro'].includes(q.v.f[0]) ? 0.12 : 0), q.zz); return { q, x, y, z, w: (q.d.id === this.folgt ? 0 : q.d.art === 'familie' ? 1 : q.d.art === 'opa' ? 2 : 3) + z * 0.5 }; }).sort((a, b) => a.w - b.w);
    const amRand = [];
    for (const z of this.zeichen) { const [mx, my, mz] = ORT[z.s], wipp = this.ruhig ? 0 : Math.sin(this.t * 3 + z.n) * 3; let [x, y] = this.punkt(mx, my + 0.12, mz); y -= 26 - wipp; let l = 24 + R.links, r = this.b - 24 - R.rechts, o = 24 + R.oben, u = this.h - 24 - R.unten, cx = Math.max(l, Math.min(r, x)), cy = Math.max(o, Math.min(u, y)), drin = Math.abs(cx - x) < 1 && Math.abs(cy - y) < 1, seit = cx === l || cx === r, w = drin ? Math.PI / 2 : Math.atan2(y - cy, x - cx), g = drin ? (this.folgt ? 1 : 0.72) : 0.74; if (!drin) for (let v = 0; v < 12 && amRand.some((q) => Math.hypot(q[0] - cx, q[1] - cy) < 29); v++) { if (seit) cy = cy + 30 > u ? o + (v * 7) : cy + 30; else cx = cx + 30 > r ? l + (v * 7) : cx + 30; } if (!drin) amRand.push([cx, cy]); belegt.push([cx - 15, cy - 15, cx + 15, cy + 15]); z.px = cx; z.py = cy; z.drin = drin; z.e.style.transform = `translate(${(cx - 17).toFixed(1)}px,${(cy - 17).toFixed(1)}px) scale(${g})`; z.p.style.transform = `translate(${(Math.cos(w) * 16).toFixed(1)}px,${(Math.sin(w) * 16).toFixed(1)}px) rotate(${(w * 180 / Math.PI + 45).toFixed(0)}deg)`; z.e.style.opacity = drin ? '1' : '.88'; }
    // Erst Sprechblasen, dann Namen: eigene Figur, Familie, Opa, Gäste
    for (const o of f) { const s = o.q.blase; if (!s) continue; if (this.t > s.bis) { s.e.remove(); o.q.blase = null; continue; } if (!s.b) { s.b = s.e.offsetWidth; s.h = s.e.offsetHeight; } if (o.x < -40 || o.x > this.b + 40 || o.y < -20 || o.y > this.h + 60) { weg(s); continue; } const p = raus(Math.max(8, Math.min(this.b - s.b - 8, o.x - s.b / 2)), Math.max(8, o.y - s.h - 28), s.b, s.h); if (!p) { weg(s); continue; } const x = p[0], ny = lege(s, x, p[1], 30, true), e = raus(x, Math.max(4, ny), s.b, s.h) || p; zeig(s, x, e[1]); s.z.style.left = `${Math.max(14, Math.min(s.b - 14, o.x - x)).toFixed(0)}px`; }
    for (const o of f) { const s = o.q.schild, gast = o.q.d.art === 'gast'; if (!s) continue; if (!s.b) { s.b = s.e.offsetWidth; s.h = s.e.offsetHeight; } if (o.x < -30 || o.x > this.b + 30 || o.y < 4 || o.y > this.h + 40 || (gast && pm < (this.zimmer ? 20 : 36))) { weg(s); continue; } const p = raus(Math.max(3, Math.min(this.b - s.b - 3, o.x - s.b / 2)), o.y - s.h, s.b, s.h), ny = p ? lege(s, p[0], p[1], gast ? 2 : 9, o.q.d.id === this.folgt) : false; if (ny === false) weg(s); else zeig(s, p[0], ny); }
    if (this.ring) { const [x, y] = this.punkt(TELEFON[0], 1.15, TELEFON[2]), b = this.ring.offsetWidth || 80, wa = this.ruhig ? 0 : Math.sin(this.t * 45) * 4; this.ring.style.transform = `translate(${Math.max(6 + R.links, Math.min(this.b - b - 6 - R.rechts, x - 10)).toFixed(1)}px,${Math.max(6 + R.oben, Math.min(this.h - 34 - R.unten, y - 26)).toFixed(1)}px) rotate(${wa.toFixed(1)}deg)`; }
  }

  // ---------- Antippen ----------
  tipp(cx, cy) {
    if (!this.onTipp || this.kaputt || this.verloren) return; const k = this.cv.getBoundingClientRect(), px = (cx - k.left) * this.b / k.width, py = (cy - k.top) * this.h / k.height, boden = this.boden(px, py); this.kam.updateMatrixWorld(); let best = null;
    const prüf = (r, was, vorzug) => { const mx = (r[0] + r[2]) / 2, my = (r[1] + r[3]) / 2, hb = Math.max(24, (r[2] - r[0]) / 2), hh = Math.max(24, (r[3] - r[1]) / 2), dx = Math.abs(px - mx) / hb, dy = Math.abs(py - my) / hh; if (dx > 1 || dy > 1) return; const innen = px >= r[0] && px <= r[2] && py >= r[1] && py <= r[3], w = Math.hypot(dx, dy) + (innen ? 0 : 0.8) - vorzug; if (!best || w < best.w) best = { w, ...was }; };
    for (const [s, q] of Object.entries(KOERPER)) prüf(this.kasten2(q), { s }, s === 'klingel' ? 0.35 : 0);
    for (const z of this.zeichen) if (Math.hypot(px - z.px, py - z.py) < 24) { const w = Math.hypot(px - z.px, py - z.py) / 24 - 0.9; if (!best || w < best.w) best = { w, s: z.s }; }
    for (const f of this.liste.values()) { if (f.d.id === this.folgt) continue; const h = (f.sitz ? 1.35 : 1.65) * f.g; prüf(this.kasten2([f.x - 0.27, f.x + 0.27, 0.05, h, f.zz - 0.2, f.zz + 0.2]), { f: f.d.id }, 0.45); }
    this.onTipp({ s: best?.s ?? null, f: best?.f ?? null, x: boden[0], z: boden[1] });
  }
  kasten2([a, b, c, d, e, f]) { let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9; for (const x of [a, b]) for (const y of [c, d]) for (const z of [e, f]) { const [p, q] = this.punkt(x, y, z); x1 = Math.min(x1, p); x2 = Math.max(x2, p); y1 = Math.min(y1, q); y2 = Math.max(y2, q); } return [x1, y1, x2, y2]; }
  boden(px, py) { // Bildpunkt auf den Boden, aus Möbeln heraus nach vorn geschoben
    V.set(px / this.b * 2 - 1, 1 - py / this.h * 2, 0.5).unproject(this.kam).sub(this.kam.position); const t = V.y < -1e-4 ? -this.kam.position.y / V.y : 60; let x = this.kam.position.x + V.x * t, z = this.kam.position.z + V.z * t; x = Math.max(-7.65, Math.min(11.65, x)); z = Math.max(-5.65, Math.min(6.65, z));
    for (const [a, b, c, d] of [...WEICHE, ...HINDERNISSE]) if (x > a - 0.3 && x < c + 0.3 && z > b - 0.3 && z < d + 0.3) { const w = [[a - 0.35, z], [c + 0.35, z], [x, d + 0.35], [x, b - 0.35]].filter(([p, q]) => p > -7.7 && p < 11.7 && q > -5.7 && q < 6.7).sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z))[0]; if (w) [x, z] = w; } return [Math.round(x * 100) / 100, Math.round(z * 100) / 100];
  }

  // ---------- Kamera ----------
  kamera(dt) {
    const f = this.folgt && this.liste.get(this.folgt), k = this.kam, tan = Math.tan(k.fov * Math.PI / 360), hoch = this.b < this.h, R = this.R; let x, z, y, D, w;
    if (f) { w = (hoch ? 50 : 47) * Math.PI / 180; D = Math.max((hoch ? 6.1 : 9) / (2 * tan * k.aspect), (this.h < 520 ? 7.6 : hoch ? 0 : 9.2) / (2 * tan)); const hb = D * tan * k.aspect * (this.b - R.links - R.rechts) / this.b, klemm = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)); x = klemm(f.x, (hoch ? -8.7 : -9.1) + hb, 13.2 - hb); if (Math.abs(f.x - x) > hb * 0.72) x = f.x - Math.sign(f.x - x) * hb * 0.72; z = klemm(f.zz, hoch ? -2.5 : -3.2, hoch ? 4.6 : 4.4); y = 0.75; }
    else { w = (hoch ? 58 : 52) * Math.PI / 180; const Z = this.zimmer, XX = Z ? [Z[0], Z[1]] : [-8.4, 12.8], ZZ = Z ? [Z[2], Z[3]] : [-6.1, 7.15]; x = Z ? (XX[0] + XX[1]) / 2 : 2.05; y = 0.4; z = Z ? (ZZ[0] + ZZ[1]) / 2 : hoch ? 0.5 : 0.35; if (!this.passt) { let a = Z ? 5 : 10, b = 170; const t = (d) => { k.position.set(x, y + Math.sin(w) * d, z + Math.cos(w) * d); k.lookAt(x, y, z); k.updateMatrixWorld(); for (const X of XX) for (const Y of [0, 2.3]) for (const T of ZZ) { const [p, q] = this.punkt(X, Y > 1 && T > 0 ? 0.6 : Y, T); if (p < R.links + 8 || p > this.b - R.rechts - 8 || q < R.oben + 8 || q > this.h - R.unten - 8) return false; } return true; }; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (t(m)) b = m; else a = m; } this.passt = b; } D = this.passt; }
    const b = this.blick, q = !b || this.ruhig ? 1 : 1 - Math.exp(-dt * (this.wechsel > 0 ? 3 : 5)); if (!b) this.blick = [x, y, z, D, w]; else { const s = this.ruhig ? [x, y, z, D, w] : null; [x, y, z, D, w].forEach((v, i) => { b[i] = s ? s[i] : mix(b[i], v, q); }); }
    const c = this.blick; k.position.set(c[0], c[1] + Math.sin(c[4]) * c[3], c[2] + Math.cos(c[4]) * c[3]); k.lookAt(c[0], c[1], c[2]); k.far = c[3] + 60; k.near = Math.max(1, c[3] * 0.35); k.updateProjectionMatrix(); k.updateMatrixWorld(); this.sz.fog.near = c[3] + 9; this.sz.fog.far = c[3] + 34; this.pxm = this.h / (2 * tan * c[3]);
    // Loch in den Wänden vor der verfolgten Figur
    const verdeckt = f && ((f.zz < 0.1 && f.zz > -2.1) || (f.zz > 0.9 && f.zz < 3.1)) ? 1 : 0; this.loch.uStark.value += (verdeckt - this.loch.uStark.value) * (1 - Math.exp(-dt * 9)); if (f) { const [a, e] = this.punkt(f.x, 0.8, f.zz); V.set(f.x, 0.8, f.zz).applyMatrix4(k.matrixWorldInverse); this.loch.uLoch.value = [a * this.pv, (this.h - e) * this.pv, 1.25 * this.pxm * this.pv, -V.z - 0.12]; }
  }

  // ---------- Bild ----------
  bild(jetzt) {
    this.raf = requestAnimationFrame(this.bild); if (this.verloren || !this.b) return; if (!this.kasten.isConnected || !this.kasten.clientWidth) { this.letzte = 0; return; }
    const roh = this.letzte ? jetzt - this.letzte : 16; this.letzte = jetzt; this.zeichne(Math.min(0.1, Math.max(0, roh / 1000))); this.bremse(roh);
  }
  bremse(ms) { // zu langsam: Auflösung senken. Bringt das nichts (Bildrate vom Gerät begrenzt), zurück und Schluss
    if (ms > 250 || this.fertigGebremst) return; const z = this.zeiten; z.push(ms); if (z.length < 70) return; const m = [...z.slice(20)].sort((a, b) => a - b)[25]; z.length = 0; if (this.probe) { if (m > this.probe * 0.93) { if (++this.vergeblich > 1) { this.stufe = Math.max(0, this.stufe - 2); this.fertigGebremst = true; this.schattenGut(); this.groesse(); return; } } else this.vergeblich = 0; } if (m > 21 && this.stufe < 5) { this.probe = m; this.vergeblich ??= 0; do this.stufe++; while (this.stufe < 4 && [2, 1.5, 1.25, 1, 0.8][this.stufe] >= (window.devicePixelRatio || 1)); this.schattenGut(); this.groesse(); } else this.probe = 0;
  }
  schattenGut() { const s = this.sonne.shadow, n = this.stufe > 1 ? 1024 : 2048; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; } this.sparSchatten = this.stufe >= 5; }
  zeichne(dt) {
    const t = this.t += dt, jetzt = this.uhr ? this.uhr() : performance.now() + (this.versatz || 0), ruhig = this.ruhig, alle = [...this.liste.values()], n = this.nacht += (this.sollNacht - this.nacht) * (1 - Math.exp(-dt * 5));
    // Plätze: Wer steht, rückt etwas zur Seite; am Sofa und am PC wird gesessen
    const steher = alle.filter((f) => f.steht > 0), ich = this.folgt && this.liste.get(this.folgt); let pcBesetzt = false;
    for (const f of alle) { const o = f.weg.at(-1), tut = f.d.tut; let e = [0, 0]; f.drehe = undefined; f.sitz = 0; f.wand = false; const nah = (s, r) => Math.hypot(o[0] - STATIONEN[s].x, o[1] - STATIONEN[s].z) < r;
      if (f.steht > 0) { const wand = nah('pinnwand', 1.3) || nah('sicherung', 0.9); f.wand = wand;
        if (tut === 'pc' && nah('pc', 0.8)) { f.sitz = 1; e = [-6 - o[0], -4.42 - o[1]]; f.drehe = Math.PI; pcBesetzt = true; } else if (Math.abs(o[0] + 2.4) < 0.45 && o[1] > -3.75 && o[1] < -1.45 && (!tut || tut === 'naschen' || tut === 'lesen' || tut === 'reden') && !f.d.traegt && f.steht > 0.3) { f.sitz = 2; e = [-1.62 - o[0], Math.max(-3.2, Math.min(-2, o[1])) - o[1]]; f.drehe = -Math.PI / 2; }
        else if (f.d.art === 'opa' && !tut && f.steht > 0.3 && Math.hypot(o[0] - SESSEL.x, o[1] - SESSEL.z) < 1) { f.sitz = 2; f.drehe = SESSEL.blick * Math.PI / 180; e = [SESSEL.x + Math.sin(f.drehe) * 0.04 - o[0], SESSEL.z + Math.cos(f.drehe) * 0.04 - o[1]]; }
        else { if (nah('pflanze', 0.5) && (tut || f.d.traegt === 'giesskanne')) f.drehe = Math.PI * 0.8; for (const g of steher) if (g !== f) { const p = g.weg.at(-1), dx = o[0] - p[0], dz = o[1] - p[1], d = Math.hypot(dx, dz); if (d < 0.52) { const w = d > 0.02 ? Math.atan2(dx, dz) : (f.id > g.id ? 1.57 : -1.57), m = (0.52 - d) / 2; e[0] += Math.sin(w) * m; e[1] += Math.cos(w) * m * 0.4; } } const L = Math.hypot(...e); if (L > 0.5) e = e.map((v) => v * 0.5 / L); } }
      const lampe = f === ich && n > 0.4; if (f.lampe !== lampe || f.wandAlt !== f.wand) { f.lampe = lampe; f.wandAlt = f.wand; f.trage(); } f.fern = this.pxm < 66; if (this.b) { const [a, b] = this.punkt(f.x, 0.8, f.zz), r = 1.9 * (this.pxm || 50); f.netz.visible = f.neu || (a > -r && a < this.b + r && b > -r && b < this.h + r); } f.tick(dt, t, jetzt, e, ruhig); }
    this.kamera(dt);
    // Bodenflecken und Ringe
    let i = 0, k = 0; Q.identity(); for (const f of alle) { if (i >= 40) break; const fl = this.flecken; M.compose(V.set(f.x, 0.03, f.zz), Q, S.set(0.36 * f.g, 1, 0.34 * f.g)); fl.setMatrixAt(i++, M); if (f.d.art === 'familie' && k < 16) { const e = f === ich ? 1.16 + (ruhig ? 0 : Math.sin(t * 4) * 0.05) : 1; M.compose(V.set(f.x, 0.034, f.zz), Q, S.set(e, 1, e)); this.ringe.setMatrixAt(k, M); this.ringe.setColorAt(k++, (this.farb ||= new Color()).set(f.d.farbe || '#fff')); } } this.flecken.count = i; this.ringe.count = k; this.flecken.instanceMatrix.needsUpdate = this.ringe.instanceMatrix.needsUpdate = true; this.ringe.instanceColor.needsUpdate = true;
    // Ziel
    const z = this.zielt, zf = typeof z === 'string' && this.liste.get(z), zo = Array.isArray(z) ? z : zf ? [zf.x, zf.zz] : STATIONEN[z] ? [STATIONEN[z].x, STATIONEN[z].z] : null; this.zielRing.visible = !!zo; if (zo) { this.zielRing.position.set(zo[0], 0.04, zo[1]); const e = (zf ? 1.2 : 0.85) + (ruhig ? 0 : Math.sin(t * 5) * 0.07); this.zielRing.scale.set(e, 1, e); if (!ruhig) this.zielRing.rotation.y = t * 1.2; this.zielStoff.color.set(zf ? '#ffcf3f' : '#ffffff'); }
    // Telefon, Stuhl, Ballons
    const kl = this.klingel && !ruhig, takt = kl && t % 1.6 < 1.1 ? 1 : 0, amTelefon = alle.some((f) => f.ding?.k === 'hoerer'); this.telefon.rotation.z = takt * Math.sin(t * 52) * 0.07; this.telefon.position.y = TELEFON[1] + takt * Math.abs(Math.sin(t * 26)) * 0.035; this.hoerer.visible = !amTelefon; this.hoerer.position.y = TELEFON[1] + 0.165 + takt * (0.03 + Math.abs(Math.sin(t * 31)) * 0.05); this.hoerer.rotation.z = takt * Math.sin(t * 47) * 0.22; const sg = this.klingel ? 1 + takt * 0.18 : 1; this.telefon.scale.setScalar(sg); this.hoerer.scale.setScalar(sg);
    this.stuhl.position.z += ((pcBesetzt ? -4.45 : -4.78) - this.stuhl.position.z) * (1 - Math.exp(-dt * 8)); if (!ruhig) { BALLONS.forEach((b, j) => { Q.setFromAxisAngle(V.set(1, 0, 0.6).normalize(), Math.sin(t * 0.9 + j * 1.7) * 0.09); M.compose(V.set(b.x + Math.sin(t * 0.7 + j) * 0.02, b.y + Math.sin(t * 1.1 + j * 2) * 0.015, b.z), Q, S.set(1, 1, 1)); this.ballons.setMatrixAt(j, M); }); this.ballons.instanceMatrix.needsUpdate = true; }
    this.licht(n, ich); this.schilder();
    this.r.shadowMap.autoUpdate = !this.sparSchatten || (this.bildNr = (this.bildNr || 0) + 1) % 2 === 0; const a = performance.now(); this.r.render(this.sz, this.kam); this.info = { calls: this.r.info.render.calls, dreiecke: this.r.info.render.triangles, zeichnen: performance.now() - a };
  }
  licht(n, ich) {
    const F = (this.f1 ||= new Color()), tag = 1 - n; this.himmel.intensity = mix(1.75, 0.62, n); this.himmel.color.copy(F.set('#fff6e6')).lerp((this.f2 ||= new Color('#6f8fd8')), n); this.himmel.groundColor.copy(F.set('#b08a6a')).lerp((this.f3 ||= new Color('#1c2440')), n); this.sonne.intensity = mix(2.5, 0.55, n); this.sonne.color.copy(F.set('#ffe9c4')).lerp((this.f4 ||= new Color('#8fb0ff')), n); this.sz.background.copy(NACHT.tag).lerp(NACHT.himmel, n); this.sz.fog.color.copy(this.sz.background); this.leuchtStoff.color.setRGB(mix(1, 0.1, n), mix(1, 0.12, n), mix(1, 0.2, n));
    this.kegel.visible = n > 0.05 && !!ich; if (n > 0.5 && ich) { const s = Math.sin(ich.w), c = Math.cos(ich.w), hx = ich.x + s * 0.42 + c * 0.16, hz = ich.zz + c * 0.42 - s * 0.16; this.strahl.position.set(hx, 0.98, hz); this.strahl.target.position.set(ich.x + s * 5, 0.1, ich.zz + c * 5); this.strahl.angle = 0.46; this.strahl.penumbra = 0.65; this.strahl.distance = 8.5; this.strahl.decay = 1; this.strahl.intensity = 46 * (n - 0.5) * 2; this.lampe.position.set(ich.x, 1.9, ich.zz + 0.7); this.lampe.intensity = 5.5 * n; this.lampe.distance = 3.4; this.lampe.decay = 1.4; this.kegel.position.set(hx, 0.98, hz); this.kegel.rotation.set(0.17, ich.w, 0, 'YXZ'); this.kegel.material.opacity = 0.15 * n; }
    else { this.strahl.position.set(-7.3, 2.5, -0.7); this.strahl.target.position.set(-6.4, 0, -1.7); this.strahl.angle = 1.0; this.strahl.penumbra = 1; this.strahl.distance = 7; this.strahl.decay = 1.2; this.strahl.intensity = 20 * tag * tag; this.lampe.position.set(3.6, 2.1, -4.3); this.lampe.intensity = 7 * tag * tag; this.lampe.distance = 6; this.lampe.decay = 1.5; this.kegel.material.opacity = 0; }
  }
}
