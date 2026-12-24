// „Ab zum Kuchen!“: Alle zusammen gegen den Computer. Opa nennt Merkmale, wer nicht passt, darf zum Kuchen.
// Von den letzten drei lügt genau einer. Regeln und Schnittstelle: docs/opas-geburtstag.md
import { OpasBuehne, abstand, r2 } from './buehne.js';
import { STATIONEN, RAEUME, frei } from '../../public/opas-pc/haus/karte.js';
import { merkmale } from '../../public/opas-pc/haus/aussehen.js';
import { KUCHEN, MERKMALE, AUSSAGEN, BEUTE, BEUTE_ORT, ZAHLWORT, FREUT, ERTAPPT, EMPOERT, RANGEHEN, opaSagt } from '../../public/opas-pc/haus/texte.js';

const STAT = () => ({ raus: 0, irrtum: 0, gesehen: 0, treffer: 0, retter: 0 });
const TITEL = [
  ['raus', 'Kuchentaxi', (n) => `Hat ${n} Gäste zum Kuchen gebracht.`],
  ['gesehen', 'Nachschauer', (n) => `Hat ${n}-mal im Haus nachgesehen.`],
  ['retter', 'Retter in der Not', () => 'War sofort am Telefon oder am Sicherungskasten.'],
  ['treffer', 'Spürnase', (n) => `Hat ${n}-mal auf den Richtigen gezeigt.`],
  ['irrtum', 'Brillenbedarf', (n) => `Hat sich ${n}-mal verguckt.`],
];
const REST = [['Kuchenwache', 'Hat aufgepasst, dass genug übrig bleibt.'], ['Ehrengast', 'War da. Das zählt.'], ['Krümelsammler', 'Hat unauffällig genascht.']];

export class OpasKuchen extends OpasBuehne {
  get imKuchen() { return this.settings.modus === 'hauskoop'; }
  get runden() { return this.imKuchen ? KUCHEN.faelle : super.runden; }

  onStart() {
    if (!this.imKuchen) return super.onStart();
    this.d.buehne = { ...this.grund(), kekse: KUCHEN.kekse, geschenkt: false, ausgang: null };
    this.neuerFall();
  }
  neuerFall() {
    this.nachruecken(); const h = this.h; this.round++;
    Object.assign(h, { fig: {}, wer: {}, namen: [], aussagen: [], gesehen: {}, urteil: {}, stimmen: {}, ergebnis: null, stoerung: null, idx: 0, rest: 0 });
    const leute = this.players.filter((p) => p.connected), da = leute.length ? leute : this.players, fall = this.round;
    for (const p of this.players) h.stats[p.id] ??= STAT();
    // Merkmale: Fall 1 immer Hut und Brille, danach wechselnd; im letzten Fall ist eins verneint
    h.merk = fall === 1 ? [{ k: 'hut', ja: true }, { k: 'brille', ja: true }]
      : fall === 2 ? this.mische(this.wahl([['hand', 'bart'], ['hand', 'hut'], ['bart', 'brille']])).map((k) => ({ k, ja: true }))
        : this.mische(['hut', 'brille', 'bart', 'hand']).slice(0, 3).map((k, i) => ({ k, ja: i !== 1 }));
    // Gäste: drei passen überall, die anderen fallen gleichmäßig verteilt bei einem der Merkmale heraus
    const raus = KUCHEN.gaeste[Math.min(8, da.length)] - 3, soll = [];
    for (let i = 0; i < raus; i++) { const n = i % h.merk.length; soll.push(Object.fromEntries(h.merk.map((m, j) => [m.k, j < n ? m.ja : j === n ? !m.ja : this.rand() < 0.5]))); }
    for (let i = 0; i < 3; i++) soll.push(Object.fromEntries(h.merk.map((m) => [m.k, m.ja])));
    const plaetze = this.verteile(soll.length);
    h.gaeste = this.mische(soll).map((m, i) => this.gast(`g${i}`, m, plaetze[i]));
    h.dieb = this.wahl(h.gaeste.filter((g) => this.passt(g, h.merk.length))).f;
    this.opa([-5.4, -1.2], 40);
    da.forEach((p, i) => this.mensch(p.id, `f${i}`, [r2(-2.6 + (i % 4) * 0.85), i < 4 ? 1.5 : 2.35]));
    // Der Dieb als Schatten: gleiche Merkmale, sonst irgendwer
    const [ding, ruf] = h.beute = this.wahl(BEUTE.filter((b) => b[0] !== h.beute?.[0])), s = STATIONEN[BEUTE_ORT[ding]], dieb = h.gaeste.find((g) => g.f === h.dieb);
    const sch = this.stelle({ id: 'schatten', art: 'schatten', name: '', aussehen: this.kleid(dieb.m), traegt: 'muell' }, [s.x, s.z], s.blick);
    this.setPhase('haus'); this.abschnitt('klau', KUCHEN.klau[fall - 1]);
    const weg = Object.values(RAEUME).filter((r) => !r.draussen).map((r) => [(r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2 + 0.6]).filter((p) => frei(...p)).sort((a, b) => abstand(b, [s.x, s.z]) - abstand(a, [s.x, s.z]))[0] || [2, 2];
    this.geh(sch, weg); this.sprich(h.fig.opa, ruf);
  }
  // Aussehen, das genau diese Merkmale hat
  kleid(m) {
    for (let i = 0; i < 6000; i++) { const n = 24 + Math.floor(this.rand() * 5e5), q = merkmale(n); if (q.hut !== null && ['hut', 'brille', 'bart'].every((k) => m[k] === undefined || m[k] === q[k])) return n; }
    return 24;
  }
  gast(f, m, p) {
    const aussehen = this.kleid(m), alle = { ...merkmale(aussehen), hand: !!m.hand };
    this.stelle({ id: f, art: 'gast', name: this.gastName(aussehen % 2 ? 'm' : 'w'), aussehen, traegt: alle.hand ? 'geschenk' : null }, p, Math.floor(this.rand() * 100 - 50 + 360) % 360);
    return { f, m: alle, wo: 'da' };
  }
  verteile(n) {
    const out = [], zimmer = ['wohnzimmer', 'kueche', 'flur', 'wohnzimmer', 'kueche'];
    for (let eng = 1.5; out.length < n && eng > 0.4; eng -= 0.15) for (let i = 0; i < 250 && out.length < n; i++) {
      const r = RAEUME[zimmer[out.length % zimmer.length]], p = [r2(r.x1 + 0.7 + this.rand() * (r.x2 - r.x1 - 1.4)), r2(r.z1 + 0.7 + this.rand() * (r.z2 - r.z1 - 1.7))];
      if (frei(...p) && !(p[1] > 1 && p[0] < 0.6 && p[0] > -3.4) && out.every((q) => abstand(p, q) > eng)) out.push(p);
    }
    while (out.length < n) out.push([2, 2]);
    return out;
  }
  // Passt ein Gast zu den ersten n Merkmalen?
  passt(g, n) { return this.h.merk.slice(0, n).every((m) => g.m[m.k] === m.ja); }
  offen() { return this.h.gaeste.filter((g) => g.wo === 'da' && !this.passt(g, this.h.idx + 1)); }

  // ---------- Ablauf ----------
  hausTick(t) {
    if (!this.imKuchen) return;
    const h = this.h;
    if (h.teil === 'verdacht') { // alle haben gezeigt: kurz stehen lassen, dann gilt es
      const l = this.da().filter((p) => this.dabei(p.id)), alle = l.length && l.every((p) => h.stimmen[p.id]);
      if (alle && h.bis > t + 3000) { h.bis = t + 3000; h.gilt = true; this.onChange(); }
    }
  }
  abschnittEnde(teil) {
    if (!this.imKuchen) return;
    const h = this.h;
    if (teil === 'klau') { delete h.fig.schatten; this.sortiere(KUCHEN.sortieren[this.round - 1] + KUCHEN.merkmal); }
    else if (teil === 'sortieren') {
      this.melde('Die Zeit ist um! Opa räumt selbst auf und isst dabei einen Keks.', 'schlecht'); this.klang('error'); h.kekse--;
      for (const g of h.gaeste) if (g.wo === 'da' && !this.passt(g, h.merk.length)) this.zumKuchen(g);
      if (h.kekse < 1) this.fallEnde(null); else this.verdaechtige();
    } else if (teil === 'stoerung') { this.melde('Opa hat es selbst erledigt. Mit viel Gebrummel.'); this.stoerungWeg(); }
    else if (teil === 'verdacht') this.urteile();
    else if (teil === 'ende') this.weiterKuchen();
  }
  sortiere(sek) {
    const h = this.h, m = h.merk[h.idx]; this.abschnitt('sortieren', sek); this.klang('ding'); this.sprich(h.fig.opa, opaSagt(m, h.idx === 0));
    if (!this.offen().length) this.naechstes();
  }
  naechstes() {
    const h = this.h; h.rest = Math.max(20, (h.bis - this.now()) / 1000);
    if (h.idx + 1 >= h.merk.length) return this.verdaechtige();
    if (h.idx === 0 && this.round > 1) {
      h.stoerung = this.round === 2 ? 'telefon' : 'licht'; this.abschnitt('stoerung', KUCHEN.hilfe);
      this.klang(h.stoerung === 'telefon' ? 'klingeln' : 'aus'); return;
    }
    h.idx++; this.sortiere(h.rest + KUCHEN.merkmal);
  }
  stoerungWeg(id) {
    const h = this.h; if (id) { h.stats[id].retter++; this.melde(h.stoerung === 'telefon' ? this.wahl(RANGEHEN) : `${this.player(id).name} hat das Licht wieder an.`, 'gut'); }
    h.stoerung = null; h.idx++; this.sortiere(h.rest + KUCHEN.merkmal);
  }
  zumKuchen(g) {
    const h = this.h, f = h.fig[g.f]; g.wo = 'raus'; const n = h.gaeste.filter((q) => q.wo === 'raus').length - 1;
    let p = null; for (let i = 0; i < 40 && !p; i++) { const q = [r2(1 + ((n + i) % 6) * 0.95), r2(4 + Math.floor((n + i) / 6) * 0.85)]; if (frei(...q) && !this.besetzt(q, f.id, 0.5)) p = q; }
    this.geh(f, p || [2.5, 5], 0);
  }
  verdaechtige() {
    const h = this.h, l = h.gaeste.filter((g) => g.wo === 'da'), orte = this.mische(Object.keys(AUSSAGEN)), viele = this.round >= 3;
    h.stimmen = {}; h.urteil = {}; h.gesehen = {}; h.gilt = false;
    h.aussagen = l.map((g, i) => {
      const [satz, wo, dinge] = AUSSAGEN[orte[i]], luege = g.f === h.dieb, a = this.wahl(dinge), n = viele ? 2 + Math.floor(this.rand() * 3) : 1;
      const da = luege && !viele ? this.wahl(dinge.filter((d) => d !== a)) : a, m = luege && viele ? this.wahl([2, 3, 4, 5].filter((q) => Math.abs(q - n) === 1)) : n, text = ([ein, mehr], z) => (z > 1 ? `${ZAHLWORT[z]} ${mehr}` : ein);
      return { f: g.f, ort: orte[i], satz: satz.replace('@', text(a, n)), wo, ist: text(da, m), bild: Array(m).fill(da[2]), luege };
    });
    this.abschnitt('verdacht', KUCHEN.verdacht[this.round - 1]);
    h.aussagen.forEach((a, i) => this.geh(h.fig[a.f], [[3.4, 1.7], [4.7, 1.7], [6, 1.7]][i], 0));
    this.klang('wechsel');
  }
  urteile() {
    const h = this.h, zahl = {}; for (const f of Object.values(h.stimmen)) zahl[f] = (zahl[f] || 0) + 1;
    const max = Math.max(0, ...Object.values(zahl)), vorn = h.aussagen.map((a) => a.f).filter((f) => (zahl[f] || 0) === max), f = this.wahl(vorn);
    for (const [p, q] of Object.entries(h.stimmen)) if (q === h.dieb && h.stats[p]) h.stats[p].treffer++;
    if (f !== h.dieb) h.kekse--;
    this.fallEnde(f, vorn.length > 1);
  }
  fallEnde(f, opaEntschied = false) {
    const h = this.h, a = h.aussagen.find((q) => q.luege), d = h.fig[h.dieb], ok = f === h.dieb;
    h.ergebnis = { ok, dieb: h.dieb, gewaehlt: f, opa: opaEntschied, satz: a?.satz || null, wo: a?.wo || null, ist: a?.ist || null };
    this.abschnitt('ende', KUCHEN.ende); this.klang(ok ? 'tada' : 'erwischt');
    if (ok) { this.sprich(d, this.wahl(ERTAPPT)); for (const q of Object.values(h.fig)) if (q.art === 'familie' && !this.laeuft(q)) this.setz(q, { tut: 'jubeln' }); }
    else { if (f) this.sprich(h.fig[f], this.wahl(EMPOERT)); this.geh(d, [9.4, 1.6]); }
  }
  weiterKuchen() {
    const h = this.h; if (h.kekse > 0 && this.round < KUCHEN.faelle) return this.neuerFall();
    h.ausgang = h.kekse > 0 ? 'gewonnen' : 'verloren'; this.setPhase('end'); this.onChange();
  }
  weiter() { if (!this.imKuchen) return super.weiter(); if (this.phase === 'haus' && this.h.teil === 'ende') this.weiterKuchen(); }
  onNext() { return this.imKuchen ? this.weiter() : super.onNext(); }
  doneFor(p) { return this.imKuchen ? this.phase === 'haus' && this.h.teil === 'ende' && !!this.d.fertig[p.id] : super.doneFor(p); }
  pruefeFertig() { if (!this.imKuchen) return super.pruefeFertig(); if (this.phase === 'haus' && this.h.teil === 'ende' && this.bereit()) this.weiterKuchen(); }
  onLeave(id) { if (!this.imKuchen) return super.onLeave(id); this.pruefeFertig(); }

  // ---------- Handgriffe ----------
  onMessage(id, m) {
    if (!this.imKuchen) return super.onMessage(id, m);
    if (this.phase !== 'haus' || !this.player(id) || !this.dabei(id) || !this.isCurrent(m.expect) || this.zuViel(id)) return false;
    const h = this.h, f = h.fig[h.wer[id]], g = typeof m.f === 'string' ? h.gaeste.find((q) => q.f === m.f) : null, a = g && h.aussagen.find((q) => q.f === g.f);
    if (m.t === 'fertig' && h.teil === 'ende') { this.d.fertig[id] = m.an !== false; this.pruefeFertig(); return true; }
    if (m.t === 'zu' && g && g.wo === 'da' && h.teil === 'sortieren') { delete this.vor[f.id]; const z = h.fig[g.f]; this.geh(f, this.neben(z, f.id), this.steht(z)); return false; }
    if (m.t === 'raus' && g && g.wo === 'da' && h.teil === 'sortieren') {
      const z = h.fig[g.f], tu = () => this.schicke(id, g);
      if (abstand(this.steht(f), this.steht(z)) > 1.1) this.geh(f, this.neben(z, f.id), this.steht(z));
      if (this.laeuft(f)) this.vor[f.id] = tu; else tu(); return false;
    }
    if (m.t === 'hin' && h.teil === 'stoerung') {
      const s = h.stoerung === 'telefon' ? 'telefon' : 'sicherung', q = STATIONEN[s]; this.geh(f, this.platz(s, f.id), [q.mx, q.mz]);
      this.vor[f.id] = () => { if (h.teil === 'stoerung') this.stoerungWeg(id); }; return false;
    }
    if (m.t === 'sieh' && a && h.teil === 'verdacht') {
      const q = STATIONEN[a.ort]; this.geh(f, this.platz(a.ort, f.id), [q.mx, q.mz]);
      this.vor[f.id] = (wer) => { if (h.teil !== 'verdacht') return; const l = (h.gesehen[id] ||= []); if (!l.includes(a.f)) { l.push(a.f); h.stats[id].gesehen++; } this.setz(wer, { tut: 'lesen' }); this.klang('blick', id); this.onChange(); };
      return false;
    }
    if (m.t === 'urteil' && a && h.teil === 'verdacht' && h.gesehen[id]?.includes(a.f)) { (h.urteil[a.f] ||= {})[id] = !!m.ja; return true; }
    if (m.t === 'zeig' && a && h.teil === 'verdacht') { h.stimmen[id] = a.f; return true; }
    if (m.t === 'geh' && typeof m.x === 'number' && typeof m.z === 'number' && Number.isFinite(m.x + m.z)) { delete this.vor[f.id]; this.geh(f, [r2(Math.max(-8, Math.min(12, m.x))), r2(Math.max(-6, Math.min(7, m.z)))]); }
    return false;
  }
  schicke(id, g) {
    const h = this.h, m = h.merk[h.idx], q = h.fig[g.f], w = MERKMALE[m.k]; if (h.teil !== 'sortieren' || g.wo !== 'da') return;
    if (this.passt(g, h.idx + 1)) { // Irrtum: Der Gast passt und bleibt
      h.stats[id].irrtum++; this.sprich(q, `Moment! Ich habe doch ${m.ja ? w.mit : w.ohne}!`); this.klang('error', id);
      if (this.round === 1 && !h.geschenkt) { h.geschenkt = true; this.melde('Nicht schlimm, der erste Irrtum ist geschenkt.', 'info', id); }
      else { h.bis = Math.max(this.now() + 3000, h.bis - KUCHEN.irrtum * 1000); this.melde(`${this.player(id).name} hat sich verguckt: ${KUCHEN.irrtum} Sekunden weniger.`, 'schlecht'); }
      this.onChange(); return;
    }
    h.stats[id].raus++; this.sprich(q, this.wahl(FREUT)); this.klang('geschafft', id); this.zumKuchen(g);
    if (!this.offen().length) this.naechstes(); else this.onChange();
  }

  // ---------- Ansicht ----------
  view(id, role) {
    if (!this.imKuchen) return super.view(id, role);
    const h = this.h, out = { minPlayers: 1, runden: KUCHEN.faelle, fertig: !!this.d.fertig[id] };
    if (this.phase === 'lobby' || !h) return out;
    const meins = h.gesehen[id] || [], zeigt = h.teil === 'ende';
    out.haus = {
      ...this.sicht(id), spiel: 'kuchen', kekse: h.kekse, beute: h.beute?.[2], beuteWeg: h.beute?.[0], stoerung: h.stoerung,
      merk: h.teil === 'klau' ? [] : h.merk.slice(0, ['sortieren', 'stoerung'].includes(h.teil) ? h.idx + 1 : h.merk.length), idx: h.idx, vieleMerkmale: h.merk.length,
      noch: h.teil === 'sortieren' ? this.offen().length : 0, da: h.gaeste.filter((g) => g.wo === 'da').map((g) => g.f), gilt: !!h.gilt,
      aussagen: h.aussagen.map((a) => ({ f: a.f, ort: a.ort, satz: a.satz, wo: a.wo, ...(meins.includes(a.f) || zeigt ? { ist: a.ist, bild: a.bild } : {}), urteil: h.urteil[a.f] || {}, stimmen: Object.keys(h.stimmen).filter((p) => h.stimmen[p] === a.f) })),
      meine: h.stimmen[id] || null, ergebnis: zeigt || this.phase === 'end' ? h.ergebnis : null, ausgang: h.ausgang,
      // Hilfe im allerersten Schritt: ein Gast, der gehen darf
      tipp: this.round === 1 && h.teil === 'sortieren' && h.idx === 0 && !h.gaeste.some((g) => g.wo === 'raus') ? this.offen()[0]?.f || null : null,
    };
    if (this.phase === 'end') out.titel = this.titelAus(TITEL, REST);
    return out;
  }
  titelAus(liste, rest) {
    const s = this.h.stats, frei = [...this.players], out = {};
    for (const [k, name, satz] of liste) { const b = frei.filter((p) => s[p.id]?.[k] > 0).sort((x, y) => s[y.id][k] - s[x.id][k])[0]; if (!b) continue; out[b.id] = [name, satz(s[b.id][k])]; frei.splice(frei.indexOf(b), 1); }
    frei.forEach((p, i) => { out[p.id] = rest[i % rest.length]; }); return out;
  }
}
