// Tests für die 3D-Spiele „Ab zum Kuchen!“ und „Opa hat genuschelt“: node test/opas-haus.mjs
import assert from 'node:assert/strict';
import { OpasGenuschelt } from '../src/opas-pc/genuschelt.js';
import { merkmale } from '../public/opas-pc/haus/aussehen.js';
import { STATIONEN, frei } from '../public/opas-pc/haus/karte.js';
import { KUCHEN, NUSCHEL, AUSSAGEN, ORT, rundenFuer, betruegerFuer } from '../public/opas-pc/haus/texte.js';

const zufall = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const kopie = (x) => JSON.parse(JSON.stringify(x));
class Partie {
  constructor(n, modus, saat) {
    this.t = 1e6; this.jobs = []; this.takte = new Set(); this.post = [];
    this.opts = { now: () => this.t, rand: zufall(saat), schedule: (ms, fn) => { const j = { um: this.t + ms, fn }; this.jobs.push(j); return j; }, cancel: (j) => { this.jobs = this.jobs.filter((x) => x !== j); },
      ticker: (ms, fn) => { const k = { ms, fn, um: this.t + ms }; this.takte.add(k); return () => this.takte.delete(k); }, emit: (id, m) => { this.post.push([id, m]); if (this.post.length > 4000) this.post.splice(0, 2000); }, onChange: () => {} };
    this.g = new OpasGenuschelt('TEST', this.opts); this.ids = Array.from({ length: n }, (_, i) => `p${i}`);
    this.ids.forEach((id) => this.g.join(id, `Name${id}`)); this.g.message('p0', { t: 'settings', patch: { modus } }); assert.equal(this.g.settings.modus, modus);
  }
  start() { this.g.message('p0', { t: 'start' }); return this; }
  vor(ms) { for (const ende = this.t + ms; this.t < ende;) { this.t += 100; for (const j of [...this.jobs]) if (j.um <= this.t && this.jobs.includes(j)) { this.jobs.splice(this.jobs.indexOf(j), 1); j.fn(); } for (const k of [...this.takte]) if (this.takte.has(k)) k.fn(); } return this; }
  bis(teil, max = 200000) { for (let i = 0; i < max && !(this.g.phase === 'haus' && this.g.h.teil === teil); i += 100) this.vor(100); assert.equal(this.g.h.teil, teil); return this; }
  s(id) { return this.g.viewFor(id).haus; }
  neu() { const s = kopie(this.g.toJSON()); this.g.dispose(); this.takte.clear(); this.jobs = []; this.g = OpasGenuschelt.fromJSON(s, this.opts); this.ids.forEach((id) => this.g.join(id)); return this; }
}

// ---------- Ab zum Kuchen! ----------
{ // Der Lügner steht an jeder der drei Stellen gleich oft, die Beute wechselt von Fall zu Fall
  const platz = [0, 0, 0];
  for (let saat = 1; saat <= 600; saat++) {
    const g = new Partie(2, 'hauskoop', saat * 7919).start().g, alt = g.h.beute[0], weg = g.h.dieb;
    for (const q of g.h.gaeste) if (!g.passt(q, g.h.merk.length)) q.wo = 'raus';
    g.verdaechtige(); platz[g.h.aussagen.findIndex((a) => a.f === weg)]++; g.neuerFall(); assert.notEqual(g.h.beute[0], alt);
  }
  assert.ok(Math.min(...platz) > 150, `Platz des Lügners: ${platz}`); console.log('  Platz des Lügners bei 600 Fällen:', platz.join(' / '));
}
for (let n = 1; n <= 8; n++) for (let saat = 1; saat <= 6; saat++) {
  const x = new Partie(n, 'hauskoop', saat * 31 + n).start(), g = x.g;
  for (let fall = 1; fall <= 3; fall++) {
    const h = g.h; assert.equal(g.round, fall); assert.equal(h.teil, 'klau'); assert.equal(h.gaeste.length, KUCHEN.gaeste[n]);
    assert.equal(h.gaeste.filter((q) => g.passt(q, h.merk.length)).length, 3, 'genau drei passen');
    assert.ok(g.passt(h.gaeste.find((q) => q.f === h.dieb), h.merk.length), 'der Dieb passt immer');
    for (const q of h.gaeste) { const m = merkmale(h.fig[q.f].aussehen); for (const k of ['hut', 'brille', 'bart']) assert.equal(m[k], q.m[k], 'man sieht, was der Server meint'); assert.equal(h.fig[q.f].traegt === 'geschenk', q.m.hand); assert.ok(frei(...h.fig[q.f].von)); }
    assert.equal(x.s('p0').merk.length, 0); assert.ok(!JSON.stringify(g.viewFor('p0')).includes('"dieb"') || x.s('p0').ergebnis === null);
    for (let i = 0; i < 400 && g.h.teil !== 'verdacht'; i++) {
      if (g.h.teil === 'stoerung') { for (const id of x.ids) g.message(id, { t: 'hin' }); x.vor(1000); continue; }
      if (g.h.teil === 'sortieren') { const o = g.offen(); x.ids.forEach((id, k) => { const q = o[k % o.length]; if (q && !g.vor[h.wer[id]]) g.message(id, { t: 'raus', f: q.f }); }); }
      x.vor(500);
    }
    assert.equal(g.h.teil, 'verdacht'); assert.equal(h.aussagen.filter((a) => a.luege).length, 1); assert.equal(new Set(h.aussagen.map((a) => a.ort)).size, 3);
    assert.ok(h.aussagen.every((a) => STATIONEN[a.ort] && AUSSAGEN[a.ort]));
    let v = x.s('p0'); assert.ok(v.aussagen.every((a) => !a.bild && !('luege' in a)), 'erst hingehen, dann sehen');
    const a0 = h.aussagen[0]; g.message('p0', { t: 'sieh', f: a0.f }); x.vor(9000); v = x.s('p0'); assert.ok(v.aussagen[0].bild); assert.ok(!v.aussagen[1].bild);
    if (n > 1) assert.ok(!x.s('p1').aussagen[0].bild, 'nur wer da war, sieht es');
    const falsch = saat === 2 && fall === 1; for (const id of x.ids) g.message(id, { t: 'zeig', f: falsch ? h.aussagen.find((a) => !a.luege).f : h.dieb });
    const kekse = h.kekse; x.vor(3500); assert.equal(g.h.teil, 'ende'); assert.equal(g.h.kekse, kekse - (falsch ? 1 : 0)); assert.equal(x.s('p0').ergebnis.ok, !falsch);
    for (const id of x.ids) g.message(id, { t: 'fertig' });
  }
  assert.equal(g.phase, 'end'); assert.equal(g.h.ausgang, 'gewonnen'); assert.ok(g.viewFor('p0').titel.p0);
  g.message('p0', { t: 'again' }); assert.equal(g.phase, 'lobby');
}
console.log('✓ Kuchen: drei Fälle mit 1 bis 8 Leuten, Merkmale sichtbar und lösbar');
{ // Niemand tut etwas: Es geht trotzdem weiter und endet
  const x = new Partie(2, 'hauskoop', 5).start(); x.vor(900000); assert.equal(x.g.phase, 'end'); assert.equal(x.g.h.ausgang, 'verloren');
  const y = new Partie(1, 'hauskoop', 9).start().bis('sortieren'), g = y.g, passend = g.h.gaeste.filter((q) => g.passt(q, 2)), bis = g.h.bis;
  g.message('p0', { t: 'raus', f: passend[0].f }); y.vor(9000); assert.equal(g.h.bis, bis, 'der erste Irrtum ist geschenkt'); assert.equal(passend[0].wo, 'da');
  g.message('p0', { t: 'raus', f: passend[1].f }); y.vor(9000); assert.equal(g.h.bis, bis - KUCHEN.irrtum * 1000);
  const z = y;
  for (const m of [{ t: 'raus', f: '__proto__' }, { t: 'zu' }, { t: 'sieh', f: 5 }, { t: 'zeig', f: null }, { t: 'geh', x: NaN, z: 1 }, { t: 'geh', x: 1e9, z: -1e9 }, { t: 'urteil' }]) z.g.message('p0', m);
}
console.log('✓ Kuchen: Zeitablauf, geschenkter Irrtum, Unsinn vom Client');

// ---------- Opa hat genuschelt ----------
for (let n = 1; n <= 8; n++) {
  const x = new Partie(n, 'haus', n * 7).start(), g = x.g, dran = new Set();
  assert.equal(g.runden, rundenFuer(n, false));
  for (let runde = 1; runde <= g.runden; runde++) {
    const h = g.h; assert.equal(h.teil, 'rolle'); assert.equal(h.boese.length, betruegerFuer(n)); for (const id of x.ids) if (h.rollen[id] === 'betrueger') dran.add(id);
    for (let i = 0; i < h.leute.length; i++) for (let j = 0; j < i; j++) { const [a, b] = [h.fig[h.leute[i]].von, h.fig[h.leute[j]].von]; assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5, 'keiner steht im anderen'); }
    for (const id of x.ids) g.message(id, { t: 'fertig' }); const taub = [];
    for (let mal = 0; mal < 3; mal++) {
      x.bis('horch'); assert.equal(h.mal, mal); assert.ok(!h.boese.includes(h.taub)); taub.push(h.taub);
      const sicht = (id) => { const v = x.s(id); return JSON.stringify([v.hoert, v.ort, v.bis, v.fehlt]); };
      for (const id of x.ids) { const f = h.wer[id], v = x.s(id); assert.equal(v.hoert, h.boese.includes(f) || h.taub === f ? 'mmpf' : h.ort); assert.equal(v.ort, null); assert.ok(!v.boese && !('taub' in v)); }
      g.join('tv:1', 'TV', true); assert.equal(g.viewFor('tv:1').haus.ort, null); void sicht;
      x.bis('lauf'); assert.equal(x.s('p0').bis, 0, 'das Ende der Musik bleibt geheim'); const ab = x.t;
      x.vor(3000); for (const id of x.ids) g.message(id, { t: 'ort', s: h.boese.includes(h.wer[id]) || h.taub === h.wer[id] ? h.ziel[h.leute.find((f) => h.ziel[f])] || g.zimmer.orte[0] : h.ort });
      x.bis('steh'); assert.ok(x.t - ab >= 12900 && x.t - ab <= 21300);
      for (const id of x.ids) if (x.s(id).rolle === 'familie' && h.taub !== h.wer[id]) assert.equal(h.steht[h.wer[id]], h.ort, `wer hört und geht, steht richtig (${h.ort}, ${n})`);
      assert.equal(!!h.fehlt, h.boese.some((f) => h.steht[f] === h.ort));
      x.bis('zeig'); const z = g.zeiger(); for (const id of x.ids) { const f = h.wer[id]; g.message(id, { t: 'zeig', f }); assert.ok(h.finger[f] !== f); const ziel = h.boese[0] !== f ? h.boese[0] : g.verdaechtig().find((q) => q !== f); g.message(id, { t: 'zeig', f: ziel }); if (z.includes(f)) assert.equal(h.finger[f], ziel); else assert.equal(h.finger[f], undefined); g.message(id, { t: 'ausrede', n: 0 }); }
    }
    assert.equal(new Set(taub).size, 3, 'jedes Mal ein anderer');
    x.bis('finale').bis('ende'); const v = x.s('p0'); assert.ok(v.ende.sieger); assert.equal(v.boese.length, betruegerFuer(n)); if (n > 1) assert.equal(v.ende.sieger, 'familie');
    for (const id of x.ids) g.message(id, { t: 'fertig' });
  }
  assert.equal(g.phase, 'end'); if (n > 1 && n < 5 || n > 6) assert.equal(dran.size, n, 'jeder war dran'); assert.ok(g.viewFor('p0').titel);
}
console.log('✓ Genuschelt: 1 bis 8 Leute, Geheimnisse bleiben geheim, jeder zeigt einmal');
{ // Computer als Gegner: weder aussichtslos noch geschenkt. Allein als Betrüger, der nur hinterherläuft
  let sieg = 0, falsch = 0; const N = 60; for (let i = 0; i < N; i++) { const x = new Partie(1, 'haus', 1000 + i).start(), g = x.g; x.bis('ende', 400000); g.message('p0', { t: 'fertig' }); const h = g.h; assert.equal(h.rollen.p0, 'betrueger'); g.markAway('p0'); x.bis('ende', 400000); if (h.ende.sieger === 'betrueger') sieg++; falsch += h.spuren.filter((s) => s.falsch.includes(h.boese[0])).length; }
  console.log(`  allein als Betrüger: ${Math.round(sieg / N * 100)} % entkommen, steht ${(falsch / N).toFixed(1)}-mal von 3 falsch`); let gut = 0, weg = 0; for (let i = 0; i < N; i++) { const x = new Partie(1, 'haus', 5000 + i).start(), g = x.g; for (let m = 0; m < 3; m++) { x.bis('lauf').vor(4000); g.message('p0', { t: 'ort', s: g.h.ort }); x.bis('zeig').vor(5000); g.message('p0', { t: 'zeig', f: g.verdacht(g.h.wer.p0) }); weg += g.h.steht[g.h.boese[0]] !== g.h.ort; } x.bis('ende'); if (g.h.ende.sieger === 'familie') gut++; }
  console.log(`  allein als Familie, zeigt halbwegs klug: ${Math.round(gut / N * 100)} % erwischt, Betrüger steht ${(weg / N).toFixed(1)}-mal falsch`); assert.ok(gut / N > 0.35 && gut / N < 0.95);
  assert.ok(sieg / N > 0.2 && sieg / N < 0.85);
}
// ---------- Speichern, alte Räume ----------
for (const modus of ['haus', 'hauskoop']) { const x = new Partie(4, modus, 3).start(); for (let i = 0; i < 40; i++) { x.vor(4000).neu(); } assert.ok(['haus', 'end'].includes(x.g.phase)); }
{ const x = new Partie(3, 'haus', 2); const s = kopie(x.g.toJSON()); for (const phase of ['rolle', 'feier', 'aufklaerung', 'end']) { const q = kopie({ ...s, phase, round: 2, d: { ...s.d, haus: { fig: {} } } }); delete q.d.buehne; const g = OpasGenuschelt.fromJSON(q, x.opts); assert.equal(g.phase, 'lobby'); assert.equal(g.players.length, 3); g.viewFor('p0'); x.ids.forEach((id) => g.join(id)); g.message('p0', { t: 'start' }); assert.equal(g.phase, 'haus'); g.dispose(); } }
{ const x = new Partie(4, 'haus', 8).start().bis('lauf'), g = x.g; g.join('neu', 'Spät'); assert.equal(g.viewFor('neu').you.role, 'audience'); g.leave('p2'); x.vor(300000); g.viewFor('neu'); for (let i = 0; i < 12 && g.phase !== 'end'; i++) x.vor(100000); assert.ok(g.player('neu')); }
for (const z of NUSCHEL.zimmer) for (const s of z.orte) assert.ok(ORT[s] && STATIONEN[s]);
console.log('✓ Speichern in jedem Abschnitt, Räume aus 3.2 gehen in die Lobby, Nachzügler und Verschwundene');
