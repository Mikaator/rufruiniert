// „Opa hat genuschelt“: Opa flüstert der Familie einen Ort zu, Betrüger hören nur „Mmpf“ und müssen abgucken.
// Regeln und Schnittstelle: docs/opas-geburtstag.md
//
// Geheim bleiben: wer Betrüger ist, wer nichts verstanden hat, welcher Ort gilt (bis alle stehen) und wann die Musik endet.
import { r2, abstand } from './buehne.js';
import { OpasKuchen } from './kuchen.js';
import { STATIONEN, frei } from '../../public/opas-pc/haus/karte.js';
import { NUSCHEL, ORT, AUSREDEN, PUNKTE, ERTAPPT, EMPOERT, betruegerFuer, rundenFuer } from '../../public/opas-pc/haus/texte.js';

const STAT = () => ({ treffer: 0, richtig: 0, falsch: 0, entkommen: 0, enttarnt: 0 });
const TITEL = [
  ['entkommen', 'Schnurrbart des Jahres', (n) => (n > 1 ? `Ist ${n}-mal als Betrüger entkommen.` : 'Ist als Betrüger entkommen.')],
  ['treffer', 'Spürnase', (n) => `Hat ${n}-mal auf einen Betrüger gezeigt.`],
  ['enttarnt', 'Schlechter Schauspieler', () => 'Wurde enttarnt. Der Schnurrbart hing schief.'],
  ['richtig', 'Opa-Versteher', (n) => `Stand ${n}-mal richtig.`],
  ['falsch', 'Orientierungslos', (n) => `Stand ${n}-mal falsch.`],
];
const REST = [['Stehlampe', 'Stand gut und hat geleuchtet.'], ['Ehrengast', 'Wurde bedient.'], ['Sofakissen', 'War die ganze Zeit da.']];

export class OpasGenuschelt extends OpasKuchen {
  get imNuschel() { return this.settings.modus === 'haus'; }
  get runden() { return this.imNuschel ? rundenFuer(this.h?.start || this.players.length, false) : super.runden; }

  onStart() {
    if (!this.imNuschel) return super.onStart();
    this.d.buehne = { ...this.grund(), start: this.players.length, dran: {} };
    this.neueRunde();
  }
  neueRunde() {
    this.nachruecken(); const h = this.h; this.round++;
    const l = this.players.filter((p) => p.connected), aktiv = (l.length ? l : this.players).map((p) => p.id), n = aktiv.length;
    Object.assign(h, { fig: {}, wer: {}, namen: [], leute: [], boese: [], rollen: {}, hirn: {}, taubAlt: [], mal: 0, spuren: [], ende: null, art: n >= 4 ? 'alle' : n > 1 ? 'gaeste' : 'allein' });
    for (const id of aktiv) { h.dran[id] ??= 0; h.stats[id] ??= STAT(); }
    const b = n === 1 ? (this.round % 2 === 0 ? aktiv : []) : this.mische(aktiv).sort((x, y) => h.dran[x] - h.dran[y]).slice(0, betruegerFuer(n));
    for (const id of aktiv) { h.rollen[id] = b.includes(id) ? 'betrueger' : 'familie'; if (b.includes(id)) h.dran[id]++; }
    if (h.art === 'alle') { // jeder trägt seinen Namen
      this.mische(aktiv).forEach((id, i) => this.mensch(id, `f${i}`, [0, 0])); h.leute = Object.values(h.wer); h.boese = b.map((id) => h.wer[id]);
    } else { // der Betrüger steckt namenlos unter Computergästen
      aktiv.filter((id) => h.rollen[id] === 'familie').forEach((id, i) => this.mensch(id, `f${i}`, [0, 0]));
      const gaeste = Array.from({ length: b.length && n === 1 ? 5 : 4 }, (_, i) => { const a = 24 + Math.floor(this.rand() * 5e5); return this.stelle({ id: `g${i}`, art: 'gast', name: this.gastName(a % 2 ? 'm' : 'w'), aussehen: a }, [0, 0]).id; });
      h.leute = [...Object.values(h.wer), ...gaeste]; h.boese = [this.wahl(gaeste)]; if (b[0]) h.wer[b[0]] = h.boese[0];
    }
    for (const f of h.leute) h.fig[f].tempo = NUSCHEL.tempo;
    this.opa([0, 0]); h.fig.opa.tempo = NUSCHEL.tempo; this.stelleAuf();
    this.setPhase('haus'); this.abschnitt('rolle', NUSCHEL.rolle);
  }
  get zimmer() { return NUSCHEL.zimmer[this.h.mal]; }
  // Alle locker in die Mitte des Zimmers
  stelleAuf() {
    const h = this.h, z = this.zimmer, l = []; for (const f of h.leute) h.fig[f].von = [99, 99];
    for (let r = 0; l.length < h.leute.length && r < 6; r++) for (let i = 0; i < 9 && l.length < h.leute.length; i++) {
      const p = [r2(z.mitte[0] + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.85), r2(z.mitte[1] + (r % 2 ? 1 : -1) * Math.ceil(r / 2) * 0.7)];
      if (frei(...p) && p[0] > z.box[0] + 0.4 && p[0] < z.box[1] - 0.4 && p[1] > z.box[2] && p[1] < z.box[3]) l.push(p);
    }
    this.mische(h.leute).forEach((f, i) => { const q = h.fig[f]; this.stelle({ ...q, traegt: null }, l[i] || z.mitte, 0); });
    this.stelle({ ...h.fig.opa, traegt: null }, z.opa, 60);
  }
  lenkt(f) { const h = this.h, id = Object.keys(h.wer).find((p) => h.wer[p] === f); return id && this.player(id)?.connected ? id : null; }
  verdaechtig() { const h = this.h; return h.art === 'alle' ? h.leute : h.leute.filter((f) => h.fig[f].art === 'gast'); }
  zeiger() { // wer einen Finger hat
    const h = this.h; if (h.art === 'alle') return h.leute; if (h.art === 'allein' && h.rollen[Object.keys(h.rollen)[0]] === 'betrueger') return h.leute.filter((f) => !h.boese.includes(f));
    return h.leute.filter((f) => h.fig[f].art === 'familie');
  }

  // ---------- Ablauf ----------
  abschnittEnde(teil) {
    if (!this.imNuschel) return super.abschnittEnde(teil);
    const h = this.h;
    if (teil === 'rolle') this.horche();
    else if (teil === 'horch') this.laufe();
    else if (teil === 'steh') this.zeigt();
    else if (teil === 'zeig') { if (h.mal + 1 < NUSCHEL.mal) { h.mal++; this.stelleAuf(); this.horche(); } else this.finale(); }
    else if (teil === 'finale') this.schluss();
    else if (teil === 'ende') this.weiterNuschel();
  }
  horche() {
    const h = this.h, orte = this.zimmer.orte, brav = h.leute.filter((f) => !h.boese.includes(f)), kann = h.art === 'alle' ? brav : brav.filter((f) => h.fig[f].art === 'gast'), neu = kann.filter((f) => !h.taubAlt.includes(f));
    h.ort = this.wahl(orte); h.taub = this.wahl(neu.length ? neu : kann); h.taubAlt.push(h.taub); h.ziel = {}; h.wechsel = {}; h.finger = {}; h.ausrede = {}; h.steht = {}; h.fehlt = null; h.endeUm = 0;
    this.abschnitt('horch', NUSCHEL.horch); this.klang('blick');
  }
  laufe() {
    const h = this.h, [a, b] = h.mal ? NUSCHEL.lauf : NUSCHEL.ersterLauf, t = this.now(); h.hirn = {};
    for (const f of h.leute) h.hirn[f] = { ab: t + (h.boese.includes(f) || f === h.taub ? 3500 + this.rand() * 3000 : 2000 + this.rand() * 5000), n: 0, finten: [0, 0, 1, 1, 1, 2][Math.floor(this.rand() * 6)] };
    this.abschnitt('lauf', 0); h.endeUm = t + (a + this.rand() * (b - a)) * 1000; // steht nie in der Ansicht
  }
  lauf(f, s) { const h = this.h, q = STATIONEN[s]; if (h.ziel[f] === s) return; if (h.ziel[f]) h.wechsel[f] = (h.wechsel[f] || 0) + 1; h.ziel[f] = s; this.geh(h.fig[f], this.platz(s, f), [q.mx, q.mz]); }
  // Computergäste (und Leute, deren Verbindung weg ist)
  denkt(f, t) {
    const h = this.h, k = h.hirn[f]; if (!k || t < k.ab) return; k.n++;
    if (!h.boese.includes(f) && f !== h.taub) {
      if (k.n <= k.finten) { this.lauf(f, this.wahl(this.zimmer.orte.filter((s) => s !== h.ort && s !== h.ziel[f]))); k.ab = t + 3000 + this.rand() * 4000; } else { this.lauf(f, h.ort); k.ab = Infinity; }
      return;
    }
    // Nichts verstanden: dorthin, wo die meisten hinlaufen
    const zahl = {}; for (const [g, s] of Object.entries(h.ziel)) if (g !== f) zahl[s] = (zahl[s] || 0) + 1;
    const max = Math.max(0, ...Object.values(zahl)), vorn = Object.keys(zahl).filter((s) => zahl[s] === max); k.ab = t + 2500 + this.rand() * 2500;
    if (!max) { if (k.n > 2) this.lauf(f, this.wahl(this.zimmer.orte)); return; }
    if (!h.ziel[f]) this.lauf(f, this.wahl(vorn)); else if (!vorn.includes(h.ziel[f]) && this.rand() < 0.55) this.lauf(f, this.wahl(vorn));
  }
  hausTick(t) {
    if (!this.imNuschel) return super.hausTick(t);
    const h = this.h;
    if (h.teil === 'lauf') { for (const f of h.leute) if (!this.lenkt(f)) this.denkt(f, t); if (t >= h.endeUm) this.musikAus(); }
    if (h.teil === 'zeig') {
      for (const f of h.leute) { const k = h.hirn[f]; if (this.lenkt(f) || !k || !k.sagt || t < k.sagt) continue; k.sagt = 0; if (h.steht[f] !== h.ort && this.rand() < 0.8) this.redeRaus(f, this.wahl(AUSREDEN)); }
      const l = this.zeiger();
      if (!l.some((f) => this.lenkt(f))) for (const f of l) { const k = h.hirn[f]; if (k.zeigt && t >= k.zeigt) { k.zeigt = 0; this.deute(f, this.verdacht(f)); this.onChange(); } }
      const mit = l.filter((f) => this.lenkt(f) || h.art === 'allein'); if (mit.length && mit.every((f) => h.finger[f]) && h.bis > t + 2500) { h.bis = t + 2500; this.onChange(); }
    }
    if (h.teil === 'finale' && h.kerze && t >= h.kerze.ab) { const q = h.kerze; q.i++; q.ab = t + 1900; this.geh(h.fig.opa, q.orte[q.i % q.orte.length], 0); }
  }
  musikAus() {
    const h = this.h; for (const f of h.leute) { const q = h.fig[f], s = h.ziel[f], p = this.pos(q); if (this.laeuft(q)) this.halt(q); h.steht[f] = s && abstand(p, [STATIONEN[s].x, STATIONEN[s].z]) <= 1.4 ? s : null; const id = this.lenkt(f); if (id) h.stats[id][h.steht[f] === h.ort ? 'richtig' : 'falsch']++; }
    h.fehlt = h.boese.some((f) => h.steht[f] === h.ort) ? ORT[h.ort][3] : null;
    h.spuren.push({ ort: h.ort, richtig: h.leute.filter((f) => h.steht[f] === h.ort), falsch: h.leute.filter((f) => h.steht[f] !== h.ort), fehlt: h.fehlt });
    this.abschnitt('steh', NUSCHEL.steh); this.klang('aus'); this.sprich(h.fig.opa, `${ORT[h.ort][2]}, hab ich gesagt!`);
  }
  zeigt() {
    const h = this.h, t = this.now(); h.finger = {}; h.auswahl = {};
    for (const f of h.leute) { h.hirn[f] = { ...h.hirn[f], sagt: t + 1500 + this.rand() * 5000, zeigt: t + 3000 + this.rand() * 6000 }; if (h.steht[f] !== h.ort) h.auswahl[f] = this.mische(AUSREDEN).slice(0, 3); }
    this.abschnitt('zeig', NUSCHEL.zeig[h.mal]);
  }
  redeRaus(f, text) { const h = this.h; if (h.ausrede[f]) return; h.ausrede[f] = text; this.sprich(h.fig[f], text); }
  deute(f, z) { const h = this.h, q = h.fig[f]; if (!z) return; h.finger[f] = z; const a = this.steht(q), b = this.steht(h.fig[z]); q.blick = (Math.round(Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI) + 360) % 360; q.tut = 'zeigen'; this.emit(null, { type: 'fig', f: this.zeigFig(q) }); }
  // Worauf Computergäste zeigen: nur auf das, was alle gesehen haben
  verdacht(ich) {
    const h = this.h, punkte = (f) => h.spuren.reduce((s, q) => s + (q.falsch.includes(f) ? (q.fehlt ? 0.4 : 2) : q.fehlt ? 0.8 : -1.5), 0) + (h.wechsel[f] || 0) * 0.3 + this.rand() * 2.6;
    return this.verdaechtig().filter((f) => f !== ich).map((f) => [f, punkte(f)]).sort((a, b) => b[1] - a[1])[0]?.[0];
  }
  finale() {
    const h = this.h, zahl = {}; for (const f of Object.values(h.finger)) zahl[f] = (zahl[f] || 0) + 1;
    const l = Object.keys(zahl).sort((a, b) => zahl[b] - zahl[a]), vorn = l.filter((f) => zahl[f] === zahl[l[0]]), los = h.art !== 'alle' && vorn.length > 1;
    h.urteil = { wer: vorn.length === 1 ? vorn[0] : los ? this.wahl(vorn) : null, gleich: vorn.length > 1, los, vorn: (vorn.length > 1 ? vorn : l).slice(0, 2), zahl };
    const z = this.zimmer; this.abschnitt('finale', NUSCHEL.finale); const orte = [];
    for (const f of h.leute) if (h.fig[f].tut) this.setz(h.fig[f], { tut: null });
    h.urteil.vorn.forEach((f, i) => { const p = [r2(z.mitte[0] + (i ? 1.3 : -1.3)), z.mitte[1]]; this.geh(h.fig[f], p, 0); orte.push([r2(p[0] + (i ? -0.75 : 0.75)), r2(p[1] + 0.35)]); });
    this.setz(h.fig.opa, { traegt: 'kuchen' }); if (orte.length) { h.kerze = { orte, i: 0, ab: this.now() + 1500 }; this.geh(h.fig.opa, orte[0], 0); } else h.kerze = null;
    this.klang('schritte'); this.onChange();
  }
  schluss() {
    const h = this.h, u = h.urteil, ok = !!u.wer && h.boese.includes(u.wer), sieger = ok ? 'familie' : 'betrueger'; h.kerze = null;
    h.ende = { sieger, wer: u.wer, gleich: u.gleich && !u.los, niemand: !u.vorn.length }; const plus = {};
    for (const [id, r] of Object.entries(h.rollen)) {
      const p = this.player(id), f = h.wer[id], s = h.stats[id]; if (!p) continue; let n = 0;
      if (r === 'familie') { if (ok) n += PUNKTE.familie; if (h.boese.includes(h.finger[f])) { n += PUNKTE.treffer; s.treffer++; } }
      else { if (!ok) { n += PUNKTE.betrueger; s.entkommen++; } else if (u.wer === f) s.enttarnt++; n += PUNKTE.richtig * h.spuren.filter((q) => q.richtig.includes(f)).length; }
      p.score += n; plus[id] = n;
    }
    h.plus = plus; this.abschnitt('ende', 40); this.klang(ok ? 'tada' : 'erwischt');
    if (u.wer) this.sprich(h.fig[u.wer], this.wahl(ok ? ERTAPPT : EMPOERT));
    for (const f of h.leute) if (h.boese.includes(f) !== ok && f !== u.wer) this.setz(h.fig[f], { tut: 'jubeln' });
    this.onChange();
  }
  weiterNuschel() { if (this.round < this.runden) this.neueRunde(); else { this.setPhase('end'); this.onChange(); } }
  weiter() {
    if (!this.imNuschel) return super.weiter(); if (this.phase !== 'haus') return; const t = this.h.teil;
    if (t === 'rolle' || t === 'ende') this.abschnittEnde(t);
  }
  onNext() { return this.imNuschel ? this.weiter() : super.onNext(); }
  doneFor(p) { return this.imNuschel ? this.phase === 'haus' && (['rolle', 'ende'].includes(this.h.teil) ? !!this.d.fertig[p.id] : this.h.teil === 'zeig' && !!this.h.finger[this.h.wer[p.id]]) : super.doneFor(p); }
  pruefeFertig() { if (!this.imNuschel) return super.pruefeFertig(); if (this.phase === 'haus' && ['rolle', 'ende'].includes(this.h.teil) && this.bereit()) this.weiter(); }

  onMessage(id, m) {
    if (!this.imNuschel) return super.onMessage(id, m);
    if (this.phase !== 'haus' || !this.player(id) || !this.dabei(id) || !this.isCurrent(m.expect) || this.zuViel(id)) return false;
    const h = this.h, f = h.wer[id];
    if (m.t === 'fertig' && ['rolle', 'ende'].includes(h.teil)) { this.d.fertig[id] = m.an !== false; this.pruefeFertig(); return true; }
    if (m.t === 'ort' && h.teil === 'lauf' && this.zimmer.orte.includes(m.s)) { this.lauf(f, m.s); return false; }
    if (m.t === 'zeig' && h.teil === 'zeig' && this.zeiger().includes(f) && m.f !== f && this.verdaechtig().includes(m.f)) { this.deute(f, m.f); return true; }
    if (m.t === 'ausrede' && h.teil === 'zeig' && h.auswahl[f]?.[m.n]) { this.redeRaus(f, h.auswahl[f][m.n]); return true; }
    return false;
  }

  // ---------- Ansicht ----------
  view(id, role) {
    if (!this.imNuschel) return super.view(id, role);
    const h = this.h, out = { minPlayers: 1, runden: this.runden, fertig: !!this.d.fertig[id] };
    if (this.phase === 'lobby' || !h) return out;
    const f = h.wer[id] || null, r = h.rollen[id] || null, vorbei = ['steh', 'zeig', 'finale', 'ende'].includes(h.teil), alles = h.teil === 'ende' || this.phase === 'end';
    out.haus = {
      ...this.sicht(id), spiel: 'nuschel', rolle: r, art: h.art, mal: h.mal, zimmer: h.mal, orte: this.zimmer.orte, betrueger: h.boese.length,
      // Wer nichts versteht, bekommt genau dasselbe, egal ob Betrüger oder Pechvogel
      hoert: ['horch', 'lauf'].includes(h.teil) && f ? (h.boese.includes(f) || h.taub === f ? 'mmpf' : h.ort) : null,
      ort: vorbei ? h.ort : null, steht: vorbei ? h.steht : {}, fehlt: vorbei ? h.fehlt : null,
      spuren: h.spuren, zeiger: this.zeiger(), verdaechtig: this.verdaechtig(), finger: h.teil === 'zeig' || h.teil === 'finale' || alles ? h.finger : {},
      ausreden: h.teil === 'zeig' && f && !h.ausrede[f] ? h.auswahl[f] || null : null, letzte: h.mal + 1 === NUSCHEL.mal,
      urteil: h.teil === 'finale' ? { vorn: h.urteil.vorn, zahl: h.urteil.zahl } : null,
      ...(alles && h.ende ? { ende: h.ende, boese: h.boese.map((q) => ({ f: q, pid: Object.keys(h.wer).find((p) => h.wer[p] === q) || null })), plus: h.plus } : {}),
    };
    if (this.phase === 'end') out.titel = this.titelAus(TITEL, REST);
    return out;
  }
}
