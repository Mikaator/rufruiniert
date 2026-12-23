// Opas Geburtstag: ganze Partien in beiden Modi, Geheimhaltung, Speichern, Trennen, Eingaben, Opas PC, Punkte. Ohne Netz, mit künstlicher Uhr.
import assert from 'node:assert/strict';
import { OpasHaus } from '../src/opas-pc/haus.js';
import { OS } from '../src/opas-pc/game.js';
import { WEG } from './opas-pc-wege.mjs';
import { STATIONEN, frei } from '../public/opas-pc/haus/karte.js';
import { HAUS, AUFGABEN, BEUTE, NAMEN, VERWANDT, GESCHENKE, betruegerFuer, rundenFuer } from '../public/opas-pc/haus/texte.js';

const zufall = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const kopie = (x) => JSON.parse(JSON.stringify(x)), ok = (t) => console.log(`✓ ${t}`);

class Partie {
  constructor(n, modus, seed) {
    this.t = 1e6; this.jobs = []; this.post = []; this.imTakt = false; this.r = zufall(seed + 5); this.voll = 0;
    this.opts = { rand: zufall(seed), now: () => this.t, ticker: () => () => {}, cancel: (j) => { this.jobs = this.jobs.filter((x) => x !== j); },
      schedule: (ms, fn) => { const j = { at: this.t + ms, fn }; this.jobs.push(j); return j; }, onChange: () => { this.voll++; }, emit: (id, m) => this.post.push({ id, m: kopie(m), takt: this.imTakt }) };
    this.g = new OpasHaus('TEST', this.opts); this.ids = Array.from({ length: n }, (_, i) => `p${i}`);
    this.ids.forEach((id, i) => this.g.join(id, `Leute ${i}`)); this.g.join('zu', 'Zuschauer', true);
    this.g.message('p0', { t: 'settings', patch: { modus } }); assert.equal(this.g.settings.modus, modus);
  }
  get h() { return this.g.d.haus; }
  sag(id, m) { return this.g.message(id, { ...m, expect: { phase: this.g.phase, round: this.g.round } }); }
  vor(ms) {
    const ende = this.t + ms;
    while (this.t < ende) {
      this.t = Math.min(ende, this.t + 100);
      for (const j of this.jobs.filter((x) => x.at <= this.t)) if (this.jobs.includes(j)) { this.jobs = this.jobs.filter((x) => x !== j); j.fn(); }
      if (this.g.phase === 'feier') { this.imTakt = true; this.g.hausTakt(); this.imTakt = false; }
    }
  }
  neu() { const s = JSON.stringify(this.g.toJSON()); this.g.dispose(); this.jobs = []; this.g = OpasHaus.fromJSON(JSON.parse(s), this.opts); for (const id of this.ids) this.g.join(id); return s.length; }
  start() { this.g.message('p0', { t: 'start' }); assert.equal(this.g.phase, 'rolle'); return this; }
  los() { this.ids.forEach((id) => this.sag(id, { t: 'fertig' })); assert.equal(this.g.phase, 'feier'); return this; }
  wer(rolle) { return Object.keys(this.h.rollen).filter((p) => this.h.rollen[p] === rolle); }
  fig(pid) { return this.h.fig[this.h.wer[pid]]; }
  // Figur ohne Laufweg hinstellen
  stell(f, s) { const q = STATIONEN[s]; Object.assign(f, { von: [q.x, q.z], weg: [], t: this.t, ende: 0, ziel: s, tut: null }); }
  ruhe() { for (const k of Object.values(this.h.hirn)) { k.bis = this.t + 1e7; k.um = 0; } for (const f of Object.values(this.h.fig)) if (f.art === 'gast' && !f.raus) Object.assign(f, { von: this.g.pos(f).map((v) => v), weg: [], ende: 0, tut: null }); this.h.anrufe = []; }
}

// ---------- Texte ----------
{
  for (const a of AUFGABEN) { assert.ok(a.schritte.length >= 1 && a.schritte.length <= 3); for (const s of a.schritte) { assert.ok(STATIONEN[s.station], a.id); assert.ok(['halten', 'takt', 'folge'].includes(s.spiel)); } }
  assert.equal(new Set(AUFGABEN.map((a) => a.id)).size, AUFGABEN.length);
  for (const l of [NAMEN.w, NAMEN.m, VERWANDT.w, VERWANDT.m, GESCHENKE]) { assert.equal(new Set(l).size, l.length); assert.ok(l.length > 13); }
  for (const b of BEUTE) assert.ok(STATIONEN[b.station]);
  for (let n = 2; n <= 8; n++) assert.ok(rundenFuer(n) * betruegerFuer(n) >= n, 'jeder ist einmal Betrüger');
  ok('Aufgaben, Gäste und Beute passen zur Karte');
}

// ---------- Geheimhaltung ----------
const GEHEIM = ['maske', 'komplizen', 'tricks', 'beuteInTasche', 'kann', 'wagenIn', 'ende', 'enttarnt', 'strahl'];
function keinLeck(x) {
  const { g, h } = x; if (!['rolle', 'feier'].includes(g.phase)) return;
  const wem = [...x.wer('familie'), 'zu', 'tv-1'], sicht = () => wem.map((id) => JSON.stringify(g.viewFor(id))), vorher = sicht();
  for (const id of wem) { const s = g.viewFor(id).haus; for (const k of GEHEIM) assert.ok(!(k in s), `${k} verraten`); }
  for (const f of g.viewFor('zu').haus.figuren.filter((q) => q.art === 'gast')) assert.deepEqual(Object.keys(f), ['id', 'art', 'name', 'aussehen', 'von', 'weg', 't', 'blick', 'tut', 'traegt', 'beule']);
  for (const p of g.viewFor('zu').players) assert.ok(!('rolle' in p));
  // Andere Gäste zu Betrügern erklären und unentdeckte Diebstähle zurücknehmen: Von außen darf sich nichts ändern
  const alt = kopie(h.geheim), beute = kopie(h.beute), wer = { ...h.wer }, ks = Object.keys(h.geheim);
  const pids = ks.map((k) => h.geheim[k].pid); ks.forEach((k, i) => { h.geheim[k].pid = pids[(i + 1) % ks.length]; h.geheim[k].akt = null; h.geheim[k].beute = null; if (h.geheim[k].pid) h.wer[h.geheim[k].pid] = k; });
  for (const b of h.beute) if (!b.auf) Object.assign(b, { wo: 'da', fig: null, geliefert: false });
  assert.deepEqual(sicht(), vorher, 'Der Stand der Familie hängt von den Betrügern ab');
  h.geheim = alt; h.beute = beute; h.wer = wer;
}
function pruefePost(x) {
  const oeffentlich = { geh: ['type', 'f', 'von', 'weg', 't', 'blick'], sag: ['type', 'f', 'text'], fig: ['type', 'f'], ton: ['type', 'n'], meldung: ['type', 'text', 'art'] };
  for (const { id, m, takt } of x.post) {
    if (id === null) { assert.deepEqual(Object.keys(m), oeffentlich[m.type], `öffentliche Nachricht ${m.type}`); if (m.type === 'fig' && m.f.art === 'gast') assert.ok(m.f.tut !== 'klau' && !('pid' in m.f)); }
    if (id === null && m.type === 'geh' && m.f[0] === 'g' && !takt) assert.equal(m.weg.length, 0, 'Gäste laufen nur im Takt los');
  }
  x.post = [];
}

// ---------- Mitspieler, die über Nachrichten spielen ----------
function handle(x) {
  const { g, h, r } = x;
  for (const id of x.ids) {
    if (g.phase !== 'feier') return;
    const f = x.fig(id), a = h.tat[id]; if (!f || !g.player(id).connected) continue;
    if (a?.k === 'frage') { x.sag(id, { t: 'antwort', n: Math.floor(r() * 3) }); continue; }
    if (['halten', 'takt', 'folge'].includes(a?.k)) { x.sag(id, { t: 'mini', ok: true, wert: a.zeichen }); continue; }
    if (a?.k === 'pc') { const q = h.liste.find((z) => z.pc && !z.fertig); if (q && r() < 0.1) h.pc.flags[q.done] = 1; continue; }
    if (a?.k === 'liste') { x.sag(id, { t: 'weg' }); continue; }
    if (a || g.laeuft(f) || h.geheim[f.id]?.akt) continue;
    if (h.rollen[id] === 'familie') {
      const w = r(), gast = Object.keys(h.geheim)[Math.floor(r() * 5)];
      if (w < 0.06) x.sag(id, { t: 'frag', f: gast, was: r() < 0.5 ? 'verwandt' : 'geschenk' }); else if (w < 0.075) x.sag(id, { t: 'raus', f: gast });
      else { const q = h.liste.filter((z) => !z.fertig)[Math.floor(r() * 4)]; const s = h.klingelBis > x.t ? 'telefon' : !q ? 'pinnwand' : q.pc ? 'pc' : q.schritte.find((z) => !z.fertig).station; x.sag(id, { t: 'geh', s }); x.sag(id, { t: 'tu' }); }
    } else { const s = h.geheim[f.id].beute ? g.ausgang() : BEUTE[Math.floor(r() * 5)].station; if (r() < 0.03) x.sag(id, { t: 'trick', k: 'telefon' }); x.sag(id, { t: 'geh', s }); x.sag(id, { t: 'tu' }); }
  }
}

// ---------- Ganze Partien ----------
const enden = {}; let groesse = 0, standGroesse = 0;
for (const modus of ['haus', 'hauskoop']) for (const n of modus === 'haus' ? [2, 3, 5, 8] : [1, 2, 3, 5, 8]) {
  const x = new Partie(n, modus, n * 17 + modus.length).start(), warBetrueger = new Set(); let summe = Object.fromEntries(x.ids.map((i) => [i, 0]));
  for (let runde = 1; ; runde++) {
    assert.equal(x.g.phase, 'rolle'); assert.equal(x.g.round, runde); x.wer('betrueger').forEach((p) => warBetrueger.add(p));
    assert.equal(x.wer('betrueger').length, modus === 'haus' ? betruegerFuer(n) : 0);
    assert.ok(x.h.liste.some((a) => a.pc && !a.fertig), 'jede Runde beginnt mit einer Aufgabe an Opas PC');
    keinLeck(x); groesse = Math.max(groesse, x.neu()); keinLeck(x); x.los();
    let i = 0;
    while (x.g.phase === 'feier') {
      x.vor(500); if (x.g.phase !== 'feier') break; handle(x);
      if (++i % 25 === 0) { keinLeck(x); pruefePost(x); standGroesse = Math.max(standGroesse, JSON.stringify(x.g.viewFor('zu')).length); }
      if (i === 60) { groesse = Math.max(groesse, x.neu()); assert.equal(x.g.phase, 'feier'); }
      for (const f of Object.values(x.h.fig)) { const p = x.g.pos(f); assert.ok(p.every(Number.isFinite)); }
      assert.ok(i < 500, 'die Feier hört nie auf');
    }
    pruefePost(x); assert.equal(x.g.phase, 'aufklaerung'); enden[x.h.ende.grund] = (enden[x.h.ende.grund] || 0) + 1; x.neu();
    const v = x.g.viewFor('zu'); assert.ok(v.haus.ende.fazit && v.haus.strahl.length && v.haus.enttarnt.length >= x.h.betrueger);
    for (const p of x.ids) { assert.ok(v.wertung.plus[p] >= 0, 'nie unter null'); assert.equal(v.wertung.posten[p].reduce((a, [, k]) => a + k, 0), v.wertung.plus[p]); summe[p] += v.wertung.plus[p]; assert.equal(x.g.player(p).score, summe[p]); }
    if (runde % 2) x.vor(HAUS.aufklaerung * 1000 + 100); else x.sag('p0', { t: 'next' });
    if (x.g.phase === 'end') { assert.equal(runde, rundenFuer(n, modus === 'hauskoop')); break; }
  }
  if (modus === 'haus') assert.equal(warBetrueger.size, n, 'jeder war einmal Betrüger');
  x.neu(); const titel = x.g.viewFor('p0').titel; for (const p of x.ids) assert.ok(titel[p][0] && titel[p][1] && !/undefined|NaN/.test(titel[p].join()));
  x.g.message('p0', { t: 'again' }); assert.equal(x.g.phase, 'lobby');
}
assert.ok(groesse < 120000, `Spielstand ${groesse} Zeichen`); assert.ok(standGroesse < 14000, `Stand ${standGroesse} Zeichen`);
ok(`${Object.values(enden).reduce((a, b) => a + b, 0)} Runden in beiden Modi mit Neustart in jeder Phase, ohne Leck (Enden: ${JSON.stringify(enden)}, Spielstand ${Math.round(groesse / 1000)} KB, Stand ${Math.round(standGroesse / 1000)} KB)`);

// ---------- Opas PC mit echten Mausklicks ----------
{
  let geloest = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const x = new Partie(3, 'haus', seed * 31).start().los(); x.ruhe(); const id = x.wer('familie')[0], a = x.h.liste.find((q) => q.pc); assert.ok(a && !a.fertig);
    x.stell(x.fig(id), 'pc'); x.sag(id, { t: 'tu' }); x.vor(100); assert.equal(x.h.pcVon, id); assert.equal(x.g.viewFor(id).haus.tat.k, 'pc'); assert.ok(x.g.viewFor(id).haus.pc && !x.g.viewFor(x.wer('familie')[1]).haus.pc);
    const pc = () => x.h.pc, m = OS.missions().find((q) => q.done === a.done); assert.ok(WEG[m.id], m.id);
    const klick = (f) => { const l = OS.layout(pc()); for (const h of l.flatMap((q) => q.hits)) if (f(h)) for (const u of [0.5, 0.2, 0.8]) for (const v of [0.5, 0.2, 0.8]) { const X = Math.round(h.x + h.w * u), Y = Math.round(h.y + h.h * v), t = OS.hit(l, X, Y); if (t && f(t)) { x.sag(id, { t: 'maus', x: X, y: Y }); x.vor(1100); return true; } } return false; };
    const auf = (prog) => { if (pc().wins.some((w) => w.id === prog)) return; for (let i = 0; i < 6 && !pc().wins.some((w) => w.id === prog); i++) klick((h) => h.t === 'open' && h.arg === prog) || klick((h) => h.t === 'icon' && pc().icons[h.arg]?.id === prog && !pc().icons[h.arg].korb) || klick((h) => h.t === 'all') || klick((h) => h.t === 'start'); x.vor(1500); };
    auf(m.prog); let prog = m.prog; const weg = [...WEG[m.id]];
    while (weg.length && x.g.phase === 'feier' && !a.fertig) {
      const s = weg.shift(); if (typeof s === 'function') { weg.unshift(...s({ st: pc().progs, sys: pc().sys, os: (q) => OS.api(pc(), q, x.g.pcIo(id)) })); continue; }
      if (s[0] === '#') { for (let i = 0; i < +s.slice(1); i++) { x.vor(1000); x.h.pcZeit = x.t; } continue; } if (s[0] === '@') { prog = s.slice(1); auf(prog); continue; }
      const da = s[0] === '!' ? klick((h) => h.t === 'dbtn' && pc().wins.find((w) => w.key === h.layer)?.dlg.buttons[h.arg]?.label === s.slice(1)) : klick((h) => h.t === 'node' && h.id === prog && h.arg === s);
      assert.ok(da, `${m.id}: „${s}“ ist nicht anklickbar`);
    }
    x.vor(300); assert.ok(a.fertig, `${m.id} über die Maus nicht geschafft`); assert.equal(x.h.konto[id].pc, 1); geloest++;
  }
  ok(`${geloest} von 8 Aufgaben an Opas PC mit echten Klicks erledigt`);
}

// ---------- Einzelne Regeln ----------
const szene = (n = 3, seed = 7) => { const x = new Partie(n, 'haus', seed).start().los(); x.ruhe(); x.b = x.wer('betrueger')[0]; x.f = x.wer('familie')[0]; x.bf = x.fig(x.b); x.ff = x.fig(x.f); return x; };
{ // Diebstahl: niemand außer dem Dieb merkt etwas, bis er auffällt
  const x = szene(); x.stell(x.bf, 'sparschwein'); x.post = []; const voll = x.voll;
  x.sag(x.b, { t: 'tu', was: 'klau' }); assert.ok(!x.post.some((p) => p.id !== x.b), 'Nachricht außerhalb des Takts'); x.vor(HAUS.klau * 1000 + 200);
  assert.equal(x.g.viewFor(x.b).haus.beuteInTasche, 'schwein'); assert.ok(x.bf.beule);
  assert.ok(!x.g.viewFor(x.f).haus.beute.some((b) => b.weg)); assert.ok(x.voll - voll <= 2, 'Diebstahl löst keinen Stand an alle aus');
  assert.ok(!x.post.some((p) => p.id === null && p.m.type === 'meldung')); keinLeck(x);
  x.vor(HAUS.auffallen * 1000); const v = x.g.viewFor(x.f).haus; assert.ok(v.beute.find((b) => b.id === 'schwein').weg); assert.equal(v.verdacht[0].gaeste.length, HAUS.zeugen[1]); assert.ok(v.verdacht[0].gaeste.includes(x.bf.id));
  // abliefern geht erst, wenn der Lieferwagen da ist
  x.h.wagenAb = x.t + 5000; x.stell(x.bf, 'lieferwagen'); assert.ok(!x.g.kann(x.bf.id).includes('abgeben')); x.sag(x.b, { t: 'tu', was: 'abgeben' }); x.vor(4000); assert.ok(x.h.geheim[x.bf.id].beute);
  x.vor(1200); x.sag(x.b, { t: 'tu' }); x.vor(HAUS.abgeben * 1000 + 200); assert.ok(x.h.wagenAb > x.t + (HAUS.wagen - 2) * 1000, 'der Lieferwagen nimmt nur alle paar Sekunden etwas an'); assert.ok(x.g.viewFor(x.f).haus.beute.find((b) => b.id === 'schwein').geliefert); assert.ok(!x.bf.beule);
  // Rauswurf holt das gelieferte Stück zurück, danach kommen drei Neue
  const ziel = x.h.ziel; x.stell(x.bf, 'tuer'); x.stell(x.ff, 'tuer'); const alt = x.bf.id; x.sag(x.f, { t: 'raus', f: alt }); assert.equal(x.h.tat[x.b].k, 'gepackt'); assert.equal(x.sag(x.b, { t: 'geh', s: 'pc' }), false); x.vor(1700);
  assert.equal(x.h.konto[x.f].erwischt, 1); assert.equal(x.h.ziel, ziel, 'richtige Rauswürfe kosten nichts'); assert.equal(x.g.viewFor(x.f).haus.rauswuerfe, 0); assert.ok(!x.h.beute.some((b) => b.geliefert)); assert.equal(x.g.viewFor(x.b).haus.ich, null); assert.equal(x.g.viewFor(x.b).haus.tat.k, 'wartet');
  x.vor(HAUS.draussen * 1000 + 200); assert.ok(x.fig(x.b) && x.fig(x.b).id !== alt); x.vor(12000); assert.equal(Object.keys(x.h.geheim).length, HAUS.gaeste[1]); keinLeck(x);
}
{ // Unschuldige rauswerfen kostet jedes Mal eine Aufgabe, auch beim fünften Mal, Punkte nie unter null
  const x = szene(3, 11);
  const ziel = x.h.ziel, offen = () => x.h.liste.filter((a) => !a.fertig).length; assert.ok(offen() <= ziel);
  for (let i = 1; i <= 5; i++) { const z = Object.keys(x.h.geheim).find((k) => !x.h.geheim[k].pid && !x.h.fig[k].raus); x.stell(x.ff, 'pinnwand'); x.stell(x.h.fig[z], 'pinnwand'); x.sag(x.f, { t: 'raus', f: z }); x.vor(1700); assert.equal(x.h.konto[x.f].irrtum, i); assert.equal(x.h.ziel, ziel + i * HAUS.irrtum); assert.equal(x.g.viewFor(x.f).haus.rauswuerfe, i); x.vor(12000); }
  while (x.g.phase === 'feier') x.vor(500); assert.equal(x.h.ende.grund, 'zeit'); assert.equal(x.g.d.wertung.plus[x.f], 0);
}
{ // Ausfragen: gleiche Nachrichten bei echten Gästen und Betrügern
  const folge = (betr, seed) => { const x = szene(3, seed), z = betr ? x.bf : x.h.fig[Object.keys(x.h.geheim).find((k) => !x.h.geheim[k].pid)]; x.h.plaudern = x.h.opa = x.t + 1e7; x.stell(z, 'sofa'); x.stell(x.ff, 'sofa'); x.g.letzter = x.t; x.post = []; x.sag(x.f, { t: 'frag', f: z.id, was: 'geschenk' }); const ab = x.t; if (betr) { assert.equal(x.g.viewFor(x.b).haus.tat.antworten.length, 3); x.vor(700); x.sag(x.b, { t: 'antwort', n: 1 }); } while (x.h.rede[z.id]) x.vor(100); return { d: x.t - ab, form: x.post.filter((p) => p.id === null || p.id === x.f).map((p) => `${p.id === null ? 'alle' : 'ich'}:${p.m.type}`).join() }; };
  const b = folge(true, 21), g = folge(false, 21); assert.equal(b.form, g.form); assert.ok(b.d >= 1200, 'niemand antwortet übermenschlich schnell');
  const zeiten = Array.from({ length: 30 }, (_, i) => folge(false, 40 + i).d); assert.ok(Math.min(...zeiten) >= 1200 && Math.max(...zeiten) <= HAUS.reden * 1000 + 200 && new Set(zeiten).size > 10);
  ok(`Diebstahl, Rauswurf, Ausfragen: von außen nicht zu unterscheiden (Antworten nach ${Math.min(...zeiten) / 1000} bis ${Math.max(...zeiten) / 1000} s)`);
}
{ // Echte Gäste sagen immer das Richtige, ein Betrüger verrät sich durch eine falsche oder keine Antwort, die Familie sieht den Vergleich sofort
  const frage = (x, z, was) => { x.stell(z, 'sofa'); x.stell(x.ff, 'sofa'); delete x.h.genervt[z.id]; x.sag(x.f, { t: 'frag', f: z.id, ...(was ? { was } : {}) }); assert.ok(x.h.rede[z.id]); return x.h.rede[z.id].was; };
  const eintrag = (x, z) => x.g.viewFor(x.f).haus.befragt.find((b) => b.f === z.id)?.antworten;
  for (let seed = 60; seed < 80; seed++) {
    const x = szene(3, seed), z = x.h.fig[Object.keys(x.h.geheim).find((k) => !x.h.geheim[k].pid)], a = frage(x, z); x.vor(HAUS.reden * 1000 + 200); const b = frage(x, z); x.vor(HAUS.reden * 1000 + 200);
    assert.notEqual(a, b, 'die zweite Frage ist die andere'); assert.equal(eintrag(x, z).length, 2); assert.ok(eintrag(x, z).every((e) => e.stimmt && e.gesagt === e.liste)); keinLeck(x);
  }
  const x = szene(3, 81), g = x.h.geheim[x.bf.id]; frage(x, x.bf, 'geschenk'); let w = x.g.viewFor(x.b).haus.tat.antworten; x.sag(x.b, { t: 'antwort', n: w.findIndex((q) => q !== g.geschenk) }); x.vor(1500);
  assert.deepEqual(eintrag(x, x.bf).map((e) => [e.was, e.liste, e.stimmt]), [['geschenk', g.geschenk, false]]); assert.ok(!('befragt' in x.g.viewFor(x.b).haus), 'Betrüger bekommen die Gästeliste nicht geschenkt'); keinLeck(x);
  frage(x, x.bf, 'geschenk'); w = x.g.viewFor(x.b).haus.tat.antworten; x.sag(x.b, { t: 'antwort', n: w.indexOf(g.geschenk) }); x.vor(1500); assert.equal(eintrag(x, x.bf)[0].stimmt, true); assert.equal(x.h.konto[x.b].antwort, 1);
  frage(x, x.bf, 'verwandt'); x.vor(HAUS.reden * 1000 + 200); assert.equal(eintrag(x, x.bf).find((e) => e.was === 'verwandt').stimmt, false, 'Schweigen verrät auch');
  x.stell(x.ff, 'pinnwand'); x.h.liste = x.h.liste.filter((a) => a.pc); x.sag(x.f, { t: 'tu', was: 'liste' }); x.vor(200); assert.ok(!x.h.tat[x.f]);
  x.stell(x.bf, 'pinnwand'); x.h.geheim[x.bf.id].weiss = { verwandt: false, geschenk: false }; x.sag(x.b, { t: 'tu', was: 'liste' }); x.vor(HAUS.lesen * 1000 + 200); const m = x.g.viewFor(x.b).haus; assert.ok(m.maske.verwandt && m.maske.geschenk && m.tat.zeilen.length);
  ok('Falsche Antworten sind ein Beweis, richtige Gäste irren nie, Betrüger lernen an der Pinnwand');
}
{ // Minispiel zu früh, falsche Folge, fremde Rolle, Unfug
  const x = szene(5, 3), a = x.h.liste.find((q) => !q.pc), s = a.schritte[0]; x.stell(x.ff, s.station); x.sag(x.f, { t: 'tu', was: a.id }); x.vor(100);
  const y = x.h.tat[x.f]; assert.equal(y.k, s.spiel); x.sag(x.f, { t: 'mini', ok: true, wert: y.zeichen }); assert.ok(!s.fertig, 'zu schnell');
  x.vor(y.min + 100); x.sag(x.f, { t: 'mini', ok: false }); x.sag(x.f, { t: 'mini', ok: true, wert: y.zeichen }); assert.ok(!s.fertig, 'nach einem Fehler von vorn'); x.vor(y.min + 100); x.sag(x.f, { t: 'mini', ok: true, wert: y.zeichen }); assert.ok(s.fertig);
  const vorher = JSON.stringify([x.h.beute, x.h.ziel, x.h.liste, x.h.konto]);
  const unfug = [{ t: 'geh', x: NaN, z: 1 }, { t: 'geh', x: 1e9, z: 1 }, { t: 'geh', x: '1', z: 2 }, { t: 'geh', s: '__proto__' }, { t: 'geh', s: 'constructor' }, { t: 'geh', f: 'toString' }, { t: 'geh' }, { t: 'tu', was: {} }, { t: 'tu', was: 'klau' }, { t: 'mini', ok: true }, { t: 'frag', f: 'g99', was: 'verwandt' }, { t: 'frag', f: x.bf.id, was: 'constructor' }, { t: 'raus', f: '__proto__' }, { t: 'raus' }, { t: 'raus', f: x.ff.id }, { t: 'trick', k: 'telefon' }, { t: 'antwort', n: 1 }, { t: 'maus', x: 5, y: 5 }, { t: 'zieh', x: 1, y: 1 }, { t: 'quatsch' }, { t: 'next' }];
  for (const m of unfug) { x.stell(x.ff, 'klingel'); try { x.sag(x.f, m); } catch (e) { assert.match(e.message, /Host/); } x.vor(1200); for (const id of ['zu', 'tv-1', 'fremd']) assert.equal(x.sag(id, m.t === 'next' ? { t: 'tu' } : m), false); }
  assert.equal(JSON.stringify([x.h.beute, x.h.ziel, x.h.liste, x.h.konto]), vorher); assert.equal(x.g.phase, 'feier'); assert.equal(x.h.klingeln, HAUS.klingelTrick);
  x.stell(x.bf, 'tuer'); for (const m of [{ t: 'raus', f: x.h.wer[x.wer('betrueger')[1]] }, { t: 'frag', f: x.bf.id, was: 'verwandt' }, { t: 'mini', ok: true }, { t: 'tu', was: 'klau' }, { t: 'tu', was: 'abgeben' }]) { x.sag(x.b, m); x.vor(300); } assert.equal(Object.keys(x.h.rede).length + x.h.wurf.length, 0); assert.ok(!x.h.beute.some((b) => b.wo !== 'da'));
  assert.equal(x.g.message(x.f, { t: 'geh', s: 'pc', expect: { phase: 'feier', round: 99 } }), false);
  x.post = []; for (let i = 0; i < 200; i++) x.sag(x.f, { t: 'geh', s: i % 2 ? 'pc' : 'tuer' }); x.vor(1000); assert.ok(x.post.filter((p) => p.m.type === 'geh' && p.m.f === x.ff.id).length <= 5, 'Dauerfeuer wird gedrosselt');
  ok('Ungültige Eingaben, falsche Rollen, zu schnelle Minispiele und Dauerfeuer prallen ab');
}
{ // Telefon, Licht, PC
  const x = szene(3, 5); x.stell(x.ff, 'pc'); x.sag(x.f, { t: 'tu' }); x.vor(100); x.sag(x.b, { t: 'trick', k: 'telefon' }); assert.ok(x.h.klingelBis > x.t); x.post = []; x.sag(x.f, { t: 'maus', x: 40, y: 750 }); assert.ok(!x.post.some((p) => p.m.type === 'klick'), 'Modem ist weg');
  const z = x.wer('familie')[1]; x.stell(x.fig(z), 'telefon'); x.sag(z, { t: 'tu' }); x.vor(100); assert.equal(x.h.klingelBis, 0); assert.equal(x.h.konto[z].telefon, 1); x.sag(x.f, { t: 'maus', x: 40, y: 750 }); assert.ok(x.post.some((p) => p.id === x.f && p.m.type === 'klick'));
  const ziel = x.h.ziel; x.vor(21000); assert.equal(x.h.pcVon, null, 'eingenickt'); x.sag(x.b, { t: 'trick', k: 'telefon' }); x.vor(HAUS.klingeln * 1000 + 200); assert.equal(x.h.ziel, ziel + 1); x.sag(x.b, { t: 'trick', k: 'telefon' }); assert.equal(x.h.klingelBis, 0, 'nur zweimal je Runde');
  x.stell(x.bf, 'sicherung'); x.sag(x.b, { t: 'trick', k: 'licht' }); x.vor(1300); assert.ok(x.h.dunkelBis > x.t); x.stell(x.ff, 'sicherung'); x.sag(x.f, { t: 'raus', f: x.bf.id }); x.vor(100); assert.equal(x.h.wurf.length, 0, 'im Dunkeln kein Rauswurf'); x.sag(x.f, { t: 'tu' }); x.vor(100); assert.equal(x.h.dunkelBis, 0);
  ok('Telefon, Modem, Einnicken und Licht');
}
{ // Trennen und Verlassen
  let x = szene(5, 9); x.stell(x.ff, 'pc'); x.sag(x.f, { t: 'tu' }); x.vor(100); assert.equal(x.h.pcVon, x.f); x.g.leave(x.f); assert.equal(x.h.pcVon, null, 'PC wird frei');
  const f2 = x.wer('familie')[1], a = x.h.liste.find((q) => !q.pc); x.stell(x.fig(f2), a.schritte[0].station); x.sag(f2, { t: 'tu', was: a.id }); x.vor(100); assert.equal(a.schritte[0].von, f2); x.g.leave(f2); assert.equal(a.schritte[0].von, null, 'Station wird frei');
  const f3 = x.wer('familie')[2]; x.stell(x.fig(f3), 'sofa'); x.stell(x.bf, 'sofa'); x.sag(f3, { t: 'raus', f: x.bf.id }); x.g.leave(f3); x.vor(200); assert.equal(x.h.wurf.length, 0); assert.equal(x.h.tat[x.b], null, 'losgelassen'); x.g.join(f3); x.sag(f3, { t: 'frag', f: x.bf.id, was: 'verwandt' }); x.g.leave(x.b); x.vor(7000); assert.equal(Object.keys(x.h.rede).length, 0, 'Computer antwortet für Getrennte'); assert.ok(x.h.gesagt[x.bf.id].verwandt);
  for (const k of Object.values(x.h.hirn)) k.bis = x.t; const ort = x.g.pos(x.bf); let weg = 0; for (let i = 0; i < 40; i++) { x.vor(1000); if (Math.hypot(x.g.pos(x.bf)[0] - ort[0], x.g.pos(x.bf)[1] - ort[1]) > 1) weg++; } assert.ok(weg, 'Figur läuft weiter wie ein Gast'); keinLeck(x);
  x.g.join('neu', 'Nachzügler'); assert.equal(x.g.viewFor('neu').you.role, 'audience'); assert.equal(x.g.viewFor('neu').haus.rolle, null); x.g.join(x.b); x.g.join(x.f); x.g.join(f2); while (x.g.phase === 'feier') x.vor(500); assert.equal(x.g.phase, 'aufklaerung'); x.sag('p0', { t: 'next' }); assert.equal(x.g.viewFor('neu').you.role, 'player'); assert.ok(x.h.rollen.neu); assert.ok(x.g.audience.has('zu'));
  x = szene(2, 13); x.g.leave(x.b); x.vor(25000); assert.ok(x.h.geheim[x.bf.id].auto, 'Computer springt ein'); x.g.join(x.b); x.vor(100); assert.ok(!x.h.geheim[x.bf.id].auto);
  x.g.leave(x.f); x.vor(21000); assert.equal(x.h.ende.grund, 'allein'); x.g.leave(x.b); for (let i = 0; i < 40 && x.g.phase !== 'end'; i++) x.vor(30000); assert.equal(x.g.phase, 'end', 'läuft auch ohne Leute aus');
  const alt = new Partie(3, 'haus', 2).start(); const s = kopie(alt.g.toJSON()); delete s.d.haus.verdacht; delete s.d.haus.besuch; delete s.d.haus.weg; s.phase = 'feier'; const y = OpasHaus.fromJSON(s, alt.opts); alt.g = y; alt.vor(5000); assert.equal(y.phase, 'feier');
  { // Stand von vor der Vereinfachung: noch mit Rauswurf-Vorrat, mitten in der Feier
    const p = szene(5, 31), q = kopie(p.g.toJSON()), w = q.d.haus; Object.assign(w, { wuerfe: 0, ziel: 22, wagenAb: p.t + 30000 }); const echt = Object.keys(w.geheim).find((k) => !w.geheim[k].pid); w.gesagt[echt] = { verwandt: 'der Verhaspelte', geschenk: null }; w.konto[p.f].irrtum = 3;
    p.g.dispose(); p.jobs = []; p.g = OpasHaus.fromJSON(q, p.opts); p.ids.forEach((id) => p.g.join(id)); p.vor(3000); assert.equal(p.g.viewFor(p.f).haus.rauswuerfe, 3); assert.deepEqual(p.g.viewFor(p.f).haus.befragt, [], 'alte Versprecher sind kein Beweis'); keinLeck(p); p.ruhe();
    const f = p.fig(p.f), b = p.fig(p.b); p.stell(f, 'tuer'); p.stell(b, 'tuer'); p.sag(p.f, { t: 'raus', f: b.id }); p.vor(1700); assert.equal(p.h.konto[p.f].erwischt, 1, 'Rauswerfen geht auch ohne alten Vorrat');
    while (p.g.phase === 'feier') p.vor(500); assert.equal(p.g.phase, 'aufklaerung'); p.sag('p0', { t: 'next' }); assert.equal(p.g.phase, 'rolle'); p.los();
  }
  const t = new OpasHaus('ALT', alt.opts); t.join('a', 'A'); const u = kopie(t.toJSON()); delete u.d.haus; u.settings.modus = 'klassisch'; assert.equal(OpasHaus.fromJSON(u, alt.opts).viewFor('a').haus, undefined);
  assert.throws(() => { const q = new Partie(1, 'haus', 1); q.g.message('p0', { t: 'start' }); }, /mindestens zwei/);
  ok('Trennen, Zurückkommen, Nachrücken, leere Räume und alte Spielstände');
}
{ // Computergäste wirken lebendig und stehen nicht ineinander
  const x = new Partie(3, 'haus', 77).start().los(); const orte = {}, tut = new Set(); let eng = 0, paare = 0, beulen = 0;
  for (let i = 0; i < 180 && x.g.phase === 'feier'; i++) { x.vor(1000); if (x.g.phase !== 'feier') break; const l = Object.values(x.h.fig).filter((f) => f.art === 'gast' && !x.g.laeuft(f)); for (const f of l) { if (f.ziel) (orte[f.id] ||= new Set()).add(f.ziel); tut.add(f.tut); if (f.beule) beulen++; assert.ok(frei(...x.g.pos(f)), 'steht im Möbel'); } for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { paare++; const p = x.g.pos(l[a]), q = x.g.pos(l[b]); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.4) eng++; } }
  assert.ok(eng / paare < 0.004, `Figuren ineinander: ${eng} von ${paare}`); assert.ok(beulen > 20); for (const k of ['naschen', 'lesen', 'reden', null]) assert.ok(tut.has(k)); assert.ok(Object.values(orte).filter((o) => o.size >= 4).length >= 6);
  ok('Computergäste naschen, plaudern, wandern und stehen sich nicht auf den Füßen');
}
console.log('Alles gut.');
process.exit(0);
