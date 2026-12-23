// „Opas Geburtstag“: Opas Haus in 3D, Familie gegen verkleidete Betrüger (oder gegen den Computer).
// Der Server führt alles und schickt nur Wege. Regeln und Schnittstelle: docs/opas-geburtstag.md
//
// Geheimhaltung: Betrüger und Computergäste laufen durch dieselben Funktionen und ändern sich nur im Takt.
// Alles, was sie unterscheidet, steht in h.geheim und h.beute[].wo und kommt nur über view() an die Betrüger selbst.
// Geheime Vorgänge lösen deshalb nie einen Stand an alle aus, sondern nur einen an die betroffene Person (stand()).
import { shuffle, pick, isTvId } from '../party.js';
import { OS } from './game.js';
import { OpasTelefon } from './anruf.js';
import { topf, ziehe } from './missionen.js';
import { STATIONEN, RAEUME, TEMPO, frei, weg, laenge, raumVon } from '../../public/opas-pc/haus/karte.js';
import { HAUS, PUNKTE, BEUTE, AUFGABEN, ZEICHEN, NAMEN, VERWANDT, GESCHENKE, FRAGEN, ANTWORTEN, STOTTERN, GEPLAUDER, OPA, EMPOERT, ERTAPPT, RANGEHEN, TITEL, RESTTITEL, tutAn, betruegerFuer, rundenFuer } from '../../public/opas-pc/haus/texte.js';

const TAKT = 100, r2 = (n) => Math.round(n * 100) / 100, zahl = (v) => typeof v === 'number' && Number.isFinite(v);
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const winkel = (a, b) => (Math.round(Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI) + 360) % 360;
const NICHT_AM_PC = /^(sys-|karten-|minen-|defrag-|modem-)/; // zu lang oder am Telefon hängend
const MINI = { halten: 3000, takt: 1800, folge: 1500 };      // so lange dauert ein Minispiel mindestens
const VOLL_ABSTAND = 600;                                    // so dicht folgen volle Stände höchstens aufeinander
const VOLL_ALLE = 5000;                                      // spätestens dann bekommen alle (und der Speicher) den vollen Stand
const AUTO = '~';                                            // Vorsatz, wenn der Computer einen Betrüger spielt

// ---------- Plätze an den Stationen: der erste ist der richtige, die anderen weichen aus ----------
const PLAETZE = {};
function plaetze(s) {
  if (PLAETZE[s]) return PLAETZE[s];
  const q = STATIONEN[s], out = [[q.x, q.z]];
  for (const r of [0.65, 1.1]) for (let w = 0; w < 360; w += 45) {
    const x = r2(q.x + r * Math.sin(w * Math.PI / 180)), z = r2(q.z + r * Math.cos(w * Math.PI / 180));
    if (raumVon(x, z) === q.raum && [0.34, 0.67, 1].every((k) => frei(q.x + (x - q.x) * k, q.z + (z - q.z) * k)) && out.every((p) => abstand(p, [x, z]) > 0.5)) out.push([x, z]);
  }
  return (PLAETZE[s] = out);
}
// Wege zwischen festen Plätzen kommen oft vor, die Suche kostet rund 1 ms
const WEGE = new Map();
function wegVon(a, b) {
  const k = `${r2(a[0])},${r2(a[1])},${r2(b[0])},${r2(b[1])}`; let w = WEGE.get(k);
  if (!w) { w = weg(a[0], a[1], b[0], b[1]); if (WEGE.size > 1500) WEGE.clear(); WEGE.set(k, w); }
  return w.map((p) => [...p]);
}

const leereRunde = () => ({ fig: {}, geheim: {}, hirn: {}, wer: {}, rollen: {}, tat: {}, rede: {}, gesagt: {}, genervt: {}, wurf: [], beute: [], liste: [], ziel: 0, geschafft: 0, mehr: 0, dunkelBis: 0, klingelBis: 0, klingeln: 0, licht: {}, anrufe: [],
  pc: null, z: { x: 512, y: 330 }, pcVon: null, pcZeit: 0, neu: [], besuch: {}, verdacht: [], wagenAb: 0, strahl: [], konto: {}, zurueck: {}, weg: {}, plaudern: 0, opa: 0, beginn: 0, betrueger: 0, ende: null, nr: 0, rollenBis: 0 });
const neuesHaus = () => ({ start: 0, dran: {}, stats: {}, warten: [], benutzt: [], ...leereRunde() });
const LEER_STATS = () => ({ schritte: 0, pc: 0, telefon: 0, erwischt: 0, irrtum: 0, gefragt: 0, geliefert: 0, antwort: 0, ertappt: 0 });

export class OpasHaus extends OpasTelefon {
  get imHaus() { return this.settings.modus === 'haus' || this.settings.modus === 'hauskoop'; }
  get koop() { return this.settings.modus === 'hauskoop'; }
  defaults() { return { ...super.defaults(), haus: null }; }
  applySettings(p) { super.applySettings(p); if (p.modus === 'haus' || p.modus === 'hauskoop') this.settings.modus = p.modus; }
  get runden() { return this.imHaus ? rundenFuer(this.d.haus?.start || this.players.length, this.koop) : super.runden; }
  get h() { return this.d.haus; }

  // ---------- Phasen ----------
  setPhase(phase, seconds = 0) { super.setPhase(phase, seconds); if (phase === 'feier') this.starteFeier(); }
  onResume() {
    if (!this.imHaus) return super.onResume();
    if (this.phase === 'lobby') return;
    this.d.haus = { ...neuesHaus(), ...this.d.haus };
    // Alter Stand: Damals verhaspelten sich auch echte Gäste. Ihre Antworten dürfen jetzt nicht als Beweis gelten.
    if ('wuerfe' in this.d.haus) { delete this.d.haus.wuerfe; this.d.haus.gesagt = {}; }
    if (this.phase === 'feier') this.starteFeier();
  }
  starteFeier() {
    this.haltAn(); this.wunsch = {}; this.vor = {}; this.unterwegs = new Set(); this.rede = {}; this.voll = false; this.letzter = this.now(); this.pcUhr = this.now();
    this.stop = this.ticker(TAKT, () => this.hausTakt());
  }
  onStart() {
    if (!this.imHaus) return super.onStart();
    if (!this.koop && this.players.length < 2) throw new Error('Für Familie gegen Betrüger braucht ihr mindestens zwei Leute. Allein geht „Alle gegen den Computer“.');
    this.d.haus = neuesHaus(); this.h.start = this.players.length;
    this.neueRunde();
  }
  weiter() {
    if (!this.imHaus) return super.weiter();
    this.d.fertig = {};
    if (this.phase === 'rolle') this.oeffne();
    else if (this.phase === 'feier') this.schluss('betrueger', 'zeit');
    else if (this.phase === 'aufklaerung') { if (this.round < this.runden) this.neueRunde(); else this.setPhase('end'); }
  }
  onNext() { if (!this.imHaus) return super.onNext(); if (this.phase === 'rolle' || this.phase === 'aufklaerung') this.weiter(); }
  doneFor(p) { return this.imHaus ? ['rolle', 'aufklaerung'].includes(this.phase) && !!this.d.fertig[p.id] : super.doneFor(p); }
  pruefeFertig() {
    if (!this.imHaus) return super.pruefeFertig();
    if (!['rolle', 'aufklaerung'].includes(this.phase)) return;
    const da = this.players.filter((p) => p.connected);
    if (da.length && da.every((p) => this.d.fertig[p.id])) this.weiter();
  }
  // Wer mitten im Spiel dazukommt, schaut zu und spielt ab der nächsten Runde mit
  join(id, name, asAudience = false) {
    const neu = this.imHaus && !['lobby', 'end'].includes(this.phase) && !asAudience && !this.player(id) && !this.audience.has(id);
    super.join(id, name, asAudience);
    if (neu && this.h && this.audience.has(id) && !isTvId(id)) this.h.warten.push(id);
  }
  nachruecken() {
    const phase = this.phase, dabei = this.h.warten; this.h.warten = [];
    this.phase = 'lobby'; // nur in der Lobby nimmt join() echte Mitspieler auf
    try { for (const id of dabei) { const a = this.audience.get(id); if (!a || this.players.length >= this.constructor.maxPlayers) continue; this.audience.delete(id); this.join(id, a.name); } } finally { this.phase = phase; }
  }
  onLeave(id) {
    if (!this.imHaus) return super.onLeave(id);
    if (this.phase === 'feier') { this.h.weg[id] = this.now(); if (this.h.rollen[id] === 'familie') this.lass(id); this.voll = true; }
    this.pruefeFertig();
  }

  // ---------- Neue Runde ----------
  neueRunde() {
    this.nachruecken();
    const alt = this.h, h = (this.d.haus = { ...alt, ...leereRunde() });
    this.round++; this.d.fertig = {};
    const da = this.players.filter((p) => p.connected), aktiv = (da.length ? da : this.players).map((p) => p.id);
    for (const p of this.players) { h.dran[p.id] ??= 0; h.stats[p.id] ??= LEER_STATS(); }
    // Wer am seltensten Betrüger war, ist dran. Ist nur noch einer da, spielt der Computer die Betrüger.
    const auto = this.koop || aktiv.length < 2, n = auto ? HAUS.koop[aktiv.length] : betruegerFuer(aktiv.length);
    const betr = auto ? Array.from({ length: n }, (_, i) => AUTO + i) : shuffle(aktiv, this.rand).sort((a, b) => h.dran[a] - h.dran[b]).slice(0, n);
    h.betrueger = n;
    for (const id of aktiv) { h.rollen[id] = betr.includes(id) ? 'betrueger' : 'familie'; h.konto[id] = {}; h.licht[id] = 1; if (h.rollen[id] === 'betrueger') h.dran[id]++; }
    h.klingeln = HAUS.klingelTrick;
    h.beute = BEUTE.map((b) => ({ id: b.id, wo: 'da', fig: null, um: 0, auf: false, geliefert: false }));
    // Opa und Familie
    this.stelle({ id: 'opa', art: 'opa', name: 'Opa Heinz', aussehen: 80 }, [-3.2, -4.6]);
    aktiv.filter((id) => h.rollen[id] === 'familie').forEach((pid, i) => {
      const p = this.player(pid), f = `f${i}`;
      this.stelle({ id: f, art: 'familie', pid, name: p.name, farbe: p.color, avatar: p.avatar, aussehen: Math.floor(this.rand() * 1e6) }, [r2(-3.5 + i * 0.9), 1.9]);
      h.wer[pid] = f;
    });
    // Gäste: erst alle erfinden, dann ausgeloste davon zu Betrügern machen
    const ids = Array.from({ length: HAUS.gaeste[n] }, () => this.neuerGast());
    shuffle(ids, this.rand).slice(0, n).forEach((f, i) => this.verkleide(f, betr[i]));
    // Aufgaben
    const nf = Object.values(h.rollen).filter((r) => r === 'familie').length;
    h.ziel = (auto ? HAUS.zielAuto : HAUS.ziel)[aktiv.length];
    const alle = topf(OS.missions(), this.settings.familie, 3).filter((m) => m.level === 1 && m.seite !== 'boese' && !NICHT_AM_PC.test(m.id));
    const np = nf > 1 ? HAUS.pcAufgaben : 1, pcs = ziehe(alle, np, this.rand, { benutzt: this.d.benutzt });
    this.d.benutzt.push(...pcs.map((m) => m.id));
    h.pc = OS.fresh({ rand: this.rand, round: this.round, family: this.settings.familie, pannen: false }); h.pc.sys.online = true;
    h.pcNoch = pcs.map((m, i) => ({ ab: Math.floor(i * h.ziel / 2), text: m.text, done: m.done, prog: m.prog }));
    this.nachfuellen();
    this.setPhase('rolle', HAUS.rolle);
  }
  stelle(f, [x, z]) {
    this.h.fig[f.id] = { ...f, von: [x, z], weg: [], t: this.now(), ende: 0, ziel: null, blick: 0, tut: null, traegt: null, beule: false };
    return f.id;
  }
  neuerGast(ort) {
    const h = this.h, da = Object.values(h.geheim), w = this.rand() < 0.5 ? 'w' : 'm', neu = (liste, k) => { const f = liste.filter((x) => !da.some((g) => g[k] === x)); return pick(f.length ? f : liste, this.rand); };
    const f = `g${h.nr++}`, name = neu(NAMEN[w], 'name'), s = pick(Object.keys(STATIONEN).filter((k) => k !== 'pc'), this.rand);
    h.geheim[f] = { pid: null, name, g: w, verwandt: neu(VERWANDT[w], 'verwandt'), geschenk: neu(GESCHENKE, 'geschenk'), weiss: { verwandt: true, geschenk: true }, beute: null, akt: null };
    // gerade Saat = Frauenname, ungerade = Männername
    this.stelle({ id: f, art: 'gast', name, aussehen: Math.floor(this.rand() * 5e5) * 2 + (w === 'm' ? 1 : 0) }, ort || (this.rand() < 0.6 ? this.platz(s, f) : this.irgendwo()));
    h.fig[f].blick = Math.floor(this.rand() * 360);
    h.hirn[f] = { k: 'pause', bis: this.now() + this.rand() * 3000, zuletzt: [], beule: 0, um: 0 };
    return f;
  }
  // Von der eigenen Verkleidung kennt man nur die Hälfte: Verwandtschaft oder Geschenk
  verkleide(f, pid) {
    const h = this.h, g = h.geheim[f], v = this.rand() < 0.5;
    Object.assign(g, { pid, weiss: { verwandt: v, geschenk: !v } });
    h.wer[pid] = f;
    if (pid[0] === AUTO) h.hirn[f].plan = null;
    h.hirn[f].ab = Math.max(this.now(), this.beginnt()) + 3000 + this.rand() * 9000;
    (h.namen ||= {})[pid] = [...(h.namen[pid] || []), h.fig[f].name];
  }
  beginnt() { return this.phase === 'feier' ? 0 : this.now() + HAUS.rolle * 1000; }
  irgendwo() {
    for (let i = 0; i < 30; i++) { const r = RAEUME[pick(['wohnzimmer', 'wohnzimmer', 'kueche', 'flur', 'flur', 'schlafzimmer', 'garten'], this.rand)], p = [r2(r.x1 + this.rand() * (r.x2 - r.x1)), r2(r.z1 + this.rand() * (r.z2 - r.z1))]; if (frei(...p) && !this.besetzt(p, null)) return p; }
    return [2, 2];
  }
  oeffne() {
    const h = this.h, t = this.now(); h.beginn = t;
    // Computergäste sind nicht alle gleichzeitig losgelaufen
    for (const [f, k] of Object.entries(h.hirn)) { k.bis = t + this.rand() * 5000; if (k.ab) k.ab = t + 3000 + this.rand() * 9000; h.fig[f].t = t; }
    h.anrufe = [t + (35 + this.rand() * 40) * 1000, t + (110 + this.rand() * 50) * 1000]; h.wagenAb = t + this.wagenPause; h.plaudern = t + 4000; h.opa = t + 9000;
    this.setPhase('feier', HAUS.feier);
  }

  // ---------- Figuren ----------
  pos(f, t = this.now()) {
    if (!f.weg.length || t >= f.ende) return f.weg.length ? f.weg.at(-1) : f.von;
    let rest = Math.max(0, t - f.t) / 1000 * TEMPO, [x, z] = f.von;
    for (const [a, b] of f.weg) { const l = Math.hypot(a - x, b - z); if (rest <= l) return l ? [x + (a - x) * rest / l, z + (b - z) * rest / l] : [a, b]; rest -= l; x = a; z = b; }
    return [x, z];
  }
  laeuft(f) { return this.now() < f.ende; }
  steht(f) { return f.weg.length ? f.weg.at(-1) : f.von; } // hier steht sie oder will sie hin
  besetzt(p, ich, eng = 0.5) { return Object.values(this.h.fig).some((f) => f.id !== ich && !f.raus && abstand(this.steht(f), p) < eng); }
  platz(s, ich, vorn = false) {
    const l = plaetze(s), fuer = s === 'pc' && !vorn ? l.slice(1) : l; // der Stuhl am PC ist für die Familie
    return fuer.find((p) => !this.besetzt(p, ich)) || pick(fuer.slice(1).length ? fuer.slice(1) : fuer, this.rand);
  }
  nahe(f, s, weit = HAUS.station) { const q = STATIONEN[s]; return !!q && abstand(this.pos(f), [q.x, q.z]) <= weit; }
  station(f) { return !this.laeuft(f) && f.ziel && this.nahe(f, f.ziel) ? f.ziel : Object.keys(STATIONEN).find((s) => this.nahe(f, s, 0.8)) || null; }
  geh(f, ziel, s = null) {
    const von = this.pos(f), w = abstand(von, ziel) < 0.05 ? [] : wegVon(von, ziel), t = this.now(), q = STATIONEN[s], e = w.at(-1) || von;
    f.von = [r2(von[0]), r2(von[1])]; f.weg = w; f.t = t; f.ende = t + Math.round(laenge(von[0], von[1], w) / TEMPO * 1000); f.ziel = s;
    f.blick = q ? (abstand(e, [q.x, q.z]) < 0.1 ? q.blick : winkel(e, [q.mx, q.mz])) : w.length ? winkel(w.at(-2) || von, e) : f.blick;
    this.emit(null, { type: 'geh', f: f.id, von: f.von, weg: w, t, blick: f.blick });
  }
  halt(f, blick = f.blick) {
    const p = this.pos(f), lief = this.laeuft(f); if (!lief && blick === f.blick) return;
    f.von = [r2(p[0]), r2(p[1])]; f.weg = []; f.t = this.now(); f.ende = 0; f.blick = blick; if (lief) f.ziel = null;
    this.emit(null, { type: 'geh', f: f.id, von: f.von, weg: [], t: f.t, blick });
  }
  zeigFig(f) {
    const o = { id: f.id, art: f.art };
    if (f.art === 'familie') Object.assign(o, { pid: f.pid, farbe: f.farbe, avatar: f.avatar });
    return Object.assign(o, { name: f.name, aussehen: f.aussehen, von: f.von, weg: f.weg, t: f.t, blick: f.blick, tut: f.tut, traegt: f.traegt, beule: f.beule });
  }
  setz(f, neu) {
    if (Object.keys(neu).every((k) => f[k] === neu[k])) return;
    if (neu.tut && f.art === 'gast' && neu.tut !== 'reden') { const s = this.station(f), l = s && (this.h.besuch[s] ||= []); if (l) { this.h.besuch[s] = [{ f: f.id, t: this.now() }, ...l.filter((x) => x.f !== f.id)].slice(0, 6); } }
    Object.assign(f, neu); this.emit(null, { type: 'fig', f: this.zeigFig(f) });
  }
  sprich(f, text) { this.emit(null, { type: 'sag', f: f.id, text }); }
  melde(text, art = 'info', wem = null) { this.emit(wem, { type: 'meldung', text, art }); }
  klang(n, wem = null) { this.emit(wem, { type: 'ton', n }); }
  stand(pid) { if (this.player(pid)) this.emit(pid, { type: 'state', state: this.viewFor(pid) }); }
  notiz(text, wert = 1) { this.h.strahl.push({ t: Math.round((this.now() - this.h.beginn) / 1000), text, wert }); if (this.h.strahl.length > 80) this.h.strahl.shift(); }
  werIst(pid) { return pid[0] === AUTO ? 'Ein Betrüger' : this.player(pid)?.name || 'Jemand'; }
  zaehl(pid, k, stat, n = 1) { const c = this.h.konto[pid], s = this.h.stats[pid]; if (c) c[k] = (c[k] || 0) + n; if (s && stat) s[stat] += n; }
  // Lenkt gerade ein Mensch diese Figur?
  mensch(g) { return !!g.pid && g.pid[0] !== AUTO && !g.auto && !!this.player(g.pid)?.connected; }

  // ---------- Nachrichten ----------
  onMessage(id, msg) {
    if (!this.imHaus) return super.onMessage(id, msg);
    if (!this.player(id) || !this.isCurrent(msg.expect)) return false;
    if (msg.t === 'fertig' && ['rolle', 'aufklaerung'].includes(this.phase)) { this.d.fertig[id] = msg.an !== false; this.pruefeFertig(); return true; }
    if (this.phase !== 'feier') return false;
    const h = this.h, rolle = h.rollen[id], f = h.fig[h.wer[id]], t = this.now();
    if (!rolle) return false;
    // höchstens 15 Nachrichten pro Sekunde und Person
    const r = (this.rede[id] ||= { ab: t, n: 0 }); if (t - r.ab > 1000) { r.ab = t; r.n = 0; } if (++r.n > 15) return false;
    if (msg.t === 'trick') { if (rolle === 'betrueger') this.trick(id, f, msg.k); return false; }
    if (!f) return false;
    const fest = h.wurf.some((w) => w.f === f.id || w.wer === f.id), gefragt = h.rede[f.id];
    if (msg.t === 'antwort') { if (gefragt && !gefragt.n && [0, 1, 2].includes(msg.n)) { gefragt.n = msg.n + 1; h.tat[id] = null; this.stand(id); } return false; }
    if (fest || gefragt) return false; // wird gerade festgehalten oder ausgefragt
    switch (msg.t) {
      case 'geh': {
        let w = null;
        if (Object.hasOwn(STATIONEN, msg.s)) w = { s: msg.s };
        else if (typeof msg.f === 'string' && Object.hasOwn(h.fig, msg.f) && msg.f !== f.id) w = { f: msg.f, seit: t };
        else if (zahl(msg.x) && zahl(msg.z) && raumVon(msg.x, msg.z)) w = { p: [r2(msg.x), r2(msg.z)] };
        if (!w) return false;
        this.wunsch[f.id] = w; delete this.vor[f.id]; return false;
      }
      case 'tu': this.vor[f.id] = { t: 'tu', was: typeof msg.was === 'string' ? msg.was : null, bis: t + 15000 }; return false;
      case 'weg': delete this.wunsch[f.id]; delete this.vor[f.id]; if (rolle === 'familie') { this.lass(id); this.stand(id); } else if (h.geheim[f.id].akt) this.brichAb(f.id); return false;
      case 'mini': if (rolle === 'familie') this.mini(id, f, msg); return false;
      case 'frag': case 'raus': {
        if (rolle !== 'familie' || typeof msg.f !== 'string' || !Object.hasOwn(h.fig, msg.f) || (msg.t === 'frag' && msg.was != null && !Object.hasOwn(FRAGEN, msg.was))) return false;
        this.vor[f.id] = { t: msg.t, f: msg.f, was: msg.was, bis: t + 8000 };
        if (abstand(this.pos(f), this.pos(h.fig[msg.f])) > HAUS.nah) this.wunsch[f.id] = { f: msg.f, seit: t }; // erst hinlaufen
        else this.fuehreAus(f, id);
        return false;
      }
      case 'maus': case 'zieh': if (h.pcVon === id) this.hausMaus(id, msg); return false;
      default: return false;
    }
  }
  // Vorgemerktes ausführen, sobald die Figur angekommen oder nah genug ist
  fuehreAus(f, pid) {
    const v = this.vor[f.id], h = this.h; if (!v) return;
    if (this.now() > v.bis) { delete this.vor[f.id]; return; }
    if (v.t === 'tu') {
      const w = this.wunsch[f.id]; if (w || (this.laeuft(f) && !(f.ziel && this.nahe(f, f.ziel, 0.5)))) return;
      delete this.vor[f.id];
      if (h.rollen[pid] === 'familie') this.tuFamilie(pid, f, v.was); else this.tuGast(f.id, v.was);
      return;
    }
    const z = h.fig[v.f]; if (!z) { delete this.vor[f.id]; return; }
    if (abstand(this.pos(f), this.pos(z)) > HAUS.nah) return;
    delete this.vor[f.id]; delete this.wunsch[f.id];
    if (v.t === 'frag') this.frag(pid, f, z, v.was); else this.raus(pid, f, z);
  }

  // ---------- Familie an den Stationen ----------
  // Was jemand gerade angefangen hat, loslassen
  lass(pid) {
    const h = this.h, x = h.tat[pid], f = h.fig[h.wer[pid]];
    for (const a of h.liste) for (const s of a.schritte || []) if (s.von === pid) s.von = null;
    if (h.pcVon === pid) { h.pcVon = null; this.voll = true; }
    for (const [z, r] of Object.entries(h.rede)) if (r.pid === pid) this.redeEnde(z, null);
    h.wurf = h.wurf.filter((w) => { if (w.pid !== pid) return true; const z = h.fig[w.f]; if (z) this.setz(z, { tut: null }); const g = h.geheim[w.f]; if (g?.pid && h.tat[g.pid]) { h.tat[g.pid] = null; this.stand(g.pid); } return false; });
    if (x) h.tat[pid] = null;
    if (f) this.setz(f, { tut: null });
  }
  tuFamilie(pid, f, was) {
    const h = this.h, s = this.station(f), t = this.now(); this.lass(pid);
    if (!s) { this.stand(pid); return; }
    if (s === 'telefon' && h.klingelBis > t) {
      h.klingelBis = 0; this.zaehl(pid, 'telefon', 'telefon'); this.setz(f, { tut: 'telefon' }); h.tat[pid] = { k: 'telefon', seit: t, bis: t + 1500 };
      this.sprich(f, pick(RANGEHEN, this.rand)); this.klang('abgehoben'); this.voll = true; this.stand(pid); return;
    }
    if (s === 'sicherung' && h.dunkelBis > t) { h.dunkelBis = 0; this.melde(`${f.name} hat das Licht wieder eingeschaltet.`, 'gut'); this.klang('licht'); this.voll = true; return; }
    const offen = h.liste.filter((a) => !a.fertig && !a.pc && (!was || a.id === was)).map((a) => ({ a, n: a.schritte.findIndex((q) => !q.fertig) })).filter(({ a, n }) => a.schritte[n].station === s);
    const los = offen.find(({ a, n }) => !a.schritte[n].von);
    if (los) {
      const q = los.a.schritte[los.n]; q.von = pid;
      h.tat[pid] = { k: q.spiel, aufgabe: los.a.id, schritt: los.n, text: q.text, station: s, seit: t, min: MINI[q.spiel], bis: t + 25000, ...(q.spiel === 'folge' ? { zeichen: shuffle(ZEICHEN, this.rand).slice(0, 4) } : {}) };
      this.setz(f, { tut: 'tisch' }); this.voll = true; this.stand(pid); return;
    }
    if (offen.length) { this.melde('Hier hilft schon jemand. Zu zweit wird es nur unordentlich.', 'info', pid); return; }
    if (s === 'pc') return this.setzDich(pid, f);
    this.melde('Hier gibt es gerade nichts zu tun.', 'info', pid); this.stand(pid);
  }
  mini(pid, f, m) {
    const h = this.h, x = h.tat[pid], t = this.now(); if (!x || !Object.hasOwn(MINI, x.k)) return;
    const a = h.liste.find((q) => q.id === x.aufgabe), s = a?.schritte[x.schritt];
    if (!s || s.fertig || s.von !== pid) { this.lass(pid); this.stand(pid); return; }
    if (m.ok !== true || (x.k === 'folge' && Array.isArray(m.wert) && m.wert.join() !== x.zeichen.join())) { x.seit = t; this.klang('daneben', pid); this.stand(pid); return; }
    if (t - x.seit < x.min * 0.9) return; // schneller geht es nicht
    s.fertig = true; s.von = null; h.tat[pid] = null; this.zaehl(pid, 'schritt', 'schritte');
    this.setz(f, { tut: null, traegt: s.traegt || null }); this.klang('fertig', pid);
    if (a.schritte.every((q) => q.fertig)) this.erledigt(a, pid); if (this.phase === 'feier') { this.voll = true; this.stand(pid); }
  }
  erledigt(a, pid) {
    const h = this.h; a.fertig = true; h.geschafft++;
    this.melde(`Erledigt: ${a.text}`, 'gut'); this.klang('erledigt');
    if (h.geschafft >= h.ziel) { this.notiz(`${this.werIst(pid)} erledigt die letzte Aufgabe. Die Party ist gerettet!`, 9); this.schluss('familie', 'liste'); return; }
    this.nachfuellen();
  }
  // Immer nur ein paar Aufgaben zeigen, dann bleibt die Liste auf dem Handy lesbar und es gibt trotzdem genug zu tun
  nachfuellen() {
    const h = this.h, nf = Object.values(h.rollen).filter((r) => r === 'familie').length;
    const fertig = h.liste.filter((a) => a.fertig); if (fertig.length > 2) h.liste = h.liste.filter((a) => !a.fertig || fertig.indexOf(a) >= fertig.length - 2);
    for (;;) {
      const offen = h.liste.filter((a) => !a.fertig);
      if (offen.length >= Math.min(8, nf + 3) || h.geschafft + offen.length >= h.ziel) return;
      const p = h.pcNoch.find((q) => h.geschafft >= q.ab || h.geschafft + offen.length + h.pcNoch.length >= h.ziel);
      if (p) { h.pcNoch = h.pcNoch.filter((q) => q !== p); delete h.pc.flags[p.done]; h.liste.push({ id: `pc${h.nr++}`, text: p.text, pc: true, prog: p.prog, done: p.done, fertig: false }); continue; }
      let frisch = AUFGABEN.filter((a) => !h.benutzt.includes(a.id) && !offen.some((o) => o.art === a.id));
      if (!frisch.length) { h.benutzt = []; frisch = AUFGABEN.filter((a) => !offen.some((o) => o.art === a.id)); }
      // möglichst dort, wo noch keine andere Aufgabe beginnt
      const los = new Set(offen.filter((a) => !a.pc).map((a) => a.schritte.find((s) => !s.fertig)?.station)), gut = frisch.filter((a) => !los.has(a.schritte[0].station)), a = pick(gut.length ? gut : frisch, this.rand);
      h.benutzt.push(a.id); h.liste.push({ id: `a${h.nr++}`, art: a.id, text: a.text, schritte: a.schritte.map((s) => ({ ...s, fertig: false, von: null })), fertig: false });
    }
  }

  // ---------- Opas PC ----------
  setzDich(pid, f) {
    const h = this.h, wer = h.pcVon && h.pcVon !== pid && h.pcVon;
    if (wer) { this.melde(`Am PC sitzt schon ${this.werIst(wer)}.`, 'info', pid); return; }
    if (h.klingelBis > this.now()) { this.melde('Das Telefon klingelt, das Internet ist weg. Erst muss jemand rangehen!', 'alarm', pid); return; }
    const q = STATIONEN.pc; if (abstand(this.pos(f), [q.x, q.z]) > 0.05) this.geh(f, [q.x, q.z], 'pc');
    h.pcVon = pid; h.pcZeit = this.pcUhr = this.now(); h.tat[pid] = { k: 'pc', seit: this.now(), bis: null }; this.setz(f, { tut: 'pc' }); this.voll = true; this.stand(pid);
  }
  pcIo(pid) { return { rand: this.rand, moving: true, sound: (n) => this.klang(n, pid), error: (id, err) => { this.fehler?.(id, err); console.error(`Opas PC, Programm ${id}:`, err?.message); } }; }
  zeigHausPC(pid) { this.emit(pid, { type: 'pc', pc: OS.visible(this.h.pc), z: this.h.z }); }
  hausMaus(pid, m) {
    const h = this.h, pc = h.pc, grenz = (v, b) => Math.round(Math.max(0, Math.min(b, v)));
    if (!zahl(m.x) || !zahl(m.y) || h.klingelBis > this.now() || pc.screen || pc.busy) return;
    if (m.t === 'zieh' && (!zahl(m.x2) || !zahl(m.y2))) return;
    h.pcZeit = this.now(); h.z = { x: grenz(m.x, 1023), y: grenz(m.y, 767) };
    const io = this.pcIo(pid), k = OS.hit(OS.layout(pc), h.z.x, h.z.y);
    if (m.t === 'zieh') { if (k?.t !== 'title') return; OS.click(pc, k, io, h.z); h.z = { x: grenz(m.x2, 1023), y: grenz(m.y2, 767) }; OS.release(pc, h.z.x, h.z.y); }
    else if (k && (k.t !== 'desk' || pc.menu)) { OS.click(pc, k, io, h.z); pc.grab = null; }
    this.emit(pid, { type: 'klick', x: h.z.x, y: h.z.y }); this.zeigHausPC(pid); this.pruefePC(pid);
  }
  pruefePC(pid) {
    const h = this.h;
    for (const a of h.liste) if (a.pc && !a.fertig && Object.hasOwn(h.pc.flags, a.done)) {
      this.zaehl(pid, 'pc', 'pc'); this.notiz(`${this.werIst(pid)} bezwingt Opas PC: ${a.text}`, 3); this.emit(pid, { type: 'geschafft', text: a.text });
      const letzte = !h.liste.some((b) => b.pc && !b.fertig && b !== a); this.erledigt(a, pid); this.voll = true;
      if (this.phase !== 'feier') return;
      if (letzte && !h.liste.some((b) => b.pc && !b.fertig)) this.lass(pid);
    }
  }

  // ---------- Ansprechen ----------
  frag(pid, f, z, was) {
    const h = this.h, t = this.now(), g = h.geheim[z.id];
    if (z.art === 'opa') { this.sprich(z, pick(OPA, this.rand)); return; }
    if (z.art !== 'gast' || z.raus) return;
    if (h.dunkelBis > t) { this.melde('Zu dunkel! Du hast gerade die Stehlampe ausgefragt.', 'info', pid); return; }
    if (h.rede[z.id] || h.wurf.some((w) => w.f === z.id)) { this.melde(`${z.name} redet gerade schon mit jemandem.`, 'info', pid); return; }
    if (h.genervt[z.id] > t) { this.melde(`${z.name} möchte jetzt in Ruhe essen.`, 'info', pid); return; }
    // Ohne Wunsch kommt die Frage dran, die dieser Gast noch nicht beantwortet hat
    was ||= pick(['verwandt', 'geschenk'].filter((k, _, l) => !h.gesagt[z.id]?.[k] || l.every((q) => h.gesagt[z.id][q])), this.rand);
    this.lass(pid); const a = this.pos(f), b = this.pos(z);
    delete this.wunsch[z.id]; delete this.vor[z.id]; if (g.akt) this.brichAb(z.id);
    this.halt(f, winkel(a, b)); this.halt(z, winkel(b, a)); this.setz(f, { tut: 'reden' }); this.setz(z, { tut: 'reden' });
    // Echte Gäste und Betrüger brauchen ungefähr gleich lang
    const r = (h.rede[z.id] = { pid, was, seit: t, bis: t + HAUS.reden * 1000, ab: 0, n: 0, wahl: null });
    if (this.mensch(g)) {
      r.wahl = shuffle([g[was], ...this.falsche(g, was, 2)], this.rand);
      h.tat[g.pid] = { k: 'frage', was, frage: FRAGEN[was], von: f.id, antworten: r.wahl, seit: t, bis: r.bis }; this.stand(g.pid);
    } else this.denkNach(z.id);
    h.tat[pid] = { k: 'reden', f: z.id, name: z.name, was, frage: FRAGEN[was], seit: t, bis: r.bis };
    this.sprich(f, FRAGEN[was]); this.zaehl(pid, 'gefragt', 'gefragt'); this.stand(pid);
  }
  // Der Computer überlegt so lange wie ein Mensch, der drei Antworten liest
  denkNach(fid) { const r = this.h.rede[fid], u = (this.rand() + this.rand() + this.rand()) / 3; r.ab = Math.min(r.bis - 100, r.seit + 1200 + u * 3600); r.wahl = null; r.n = 0; }
  falsche(g, was, n) { return shuffle((was === 'verwandt' ? VERWANDT[g.g] : GESCHENKE).filter((x) => x !== g[was]), this.rand).slice(0, n); }
  redeTakt() {
    const h = this.h, t = this.now();
    for (const [fid, r] of Object.entries(h.rede)) {
      const g = h.geheim[fid], z = h.fig[fid]; if (!z || !g) { delete h.rede[fid]; continue; }
      if (!r.ab && !r.n && !this.mensch(g)) this.denkNach(fid); // Verbindung weg: der Computer antwortet weiter
      if (r.n) { if (t - r.seit < 1200) continue; const text = r.wahl[r.n - 1]; if (text === g[r.was]) this.zaehl(g.pid, 'antwort', 'antwort'); this.redeEnde(fid, text); }
      else if (r.ab ? t >= r.ab : t >= r.bis) {
        // Echte Gäste wissen immer Bescheid. Nur ein Betrüger des Computers muss raten, solange er die Gästeliste nicht gelesen hat.
        const raet = !!g.pid && g.pid[0] === AUTO && !g.weiss[r.was];
        this.redeEnde(fid, !r.ab ? '' : raet && this.rand() < 0.67 ? this.falsche(g, r.was, 1)[0] : g[r.was]);
      }
    }
  }
  // text: null = abgebrochen, '' = gestottert
  redeEnde(fid, text) {
    const h = this.h, r = h.rede[fid], z = h.fig[fid], g = h.geheim[fid], t = this.now(); delete h.rede[fid];
    const f = h.fig[h.wer[r.pid]]; h.tat[r.pid] = null;
    if (z) this.setz(z, { tut: null }); if (f) this.setz(f, { tut: null });
    if (h.hirn[fid]) Object.assign(h.hirn[fid], { k: 'pause', bis: t + 300 + this.rand() * 2500, um: 0 });
    if (text !== null && z) {
      const satz = text ? pick(ANTWORTEN[r.was], this.rand).replace('@', text) : pick(STOTTERN, this.rand);
      this.sprich(z, satz[0].toUpperCase() + satz.slice(1)); (h.gesagt[fid] ||= { verwandt: null, geschenk: null })[r.was] = text || 'nur gestottert'; h.genervt[fid] = t + HAUS.genervt * 1000;
    }
    if (g && this.mensch(g)) { h.tat[g.pid] = null; this.stand(g.pid); }
    this.stand(r.pid);
  }

  // ---------- Rauswerfen ----------
  raus(pid, f, z) {
    const h = this.h, t = this.now(), g = h.geheim[z.id];
    if (z.art !== 'gast' || z.raus) return;
    if (h.dunkelBis > t) { this.melde('Zu dunkel! Du hast die Garderobe gepackt.', 'info', pid); return; }
    if (h.wurf.some((w) => w.f === z.id)) return;
    this.lass(pid); if (h.rede[z.id]) this.redeEnde(z.id, null); if (g.akt) this.brichAb(z.id);
    delete this.wunsch[z.id]; delete this.vor[z.id];
    const a = this.pos(f), b = this.pos(z); this.halt(f, winkel(a, b)); this.halt(z, winkel(b, a));
    this.setz(f, { tut: 'rauswurf' }); this.setz(z, { tut: 'reden' });
    h.wurf.push({ pid, wer: f.id, f: z.id, bis: t + HAUS.wurf * 1000 }); h.tat[pid] = { k: 'rauswurf', f: z.id, name: z.name, seit: t, bis: t + HAUS.wurf * 1000 };
    if (this.mensch(g)) { h.tat[g.pid] = { k: 'gepackt', von: f.id, seit: t, bis: t + HAUS.wurf * 1000 }; this.stand(g.pid); }
    this.stand(pid);
  }
  wurfTakt() {
    const h = this.h, t = this.now();
    for (const w of h.wurf.filter((q) => t >= q.bis)) {
      h.wurf = h.wurf.filter((q) => q !== w); const z = h.fig[w.f], f = h.fig[w.wer], g = h.geheim[w.f]; h.tat[w.pid] = null; if (f) this.setz(f, { tut: null }); if (!z) continue;
      if (g.pid) {
        const b = h.beute.find((q) => q.fig === z.id) || h.beute.filter((q) => q.geliefert && q.wer === g.pid).sort((x, y) => y.um - x.um)[0], wer = this.werIst(g.pid), name = b && BEUTE.find((q) => q.id === b.id).name; this.zaehl(w.pid, 'erwischt', 'erwischt'); this.zaehl(g.pid, 'ertappt', 'ertappt');
        this.notiz(`${f.name} wirft ${z.name} raus. Darunter steckte ${g.pid[0] === AUTO ? 'ein Betrüger' : wer}${b ? ` und ${name} ist wieder da` : ''}!`, 7);
        this.melde(`Erwischt! ${z.name} war ein Betrüger.${b ? ` ${name[0].toUpperCase()}${name.slice(1)} ist wieder da.` : ''}`, 'gut'); this.klang('erwischt'); this.sprich(z, pick(ERTAPPT, this.rand));
        if (b) { Object.assign(b, { wo: 'da', fig: null, um: 0, auf: false, geliefert: false, gemeldet: false }); h.verdacht = h.verdacht.filter((v) => v.beute !== b.id); }
        g.beute = null; h.zurueck[g.pid] = t + HAUS.draussen * 1000; h.tat[g.pid] = { k: 'wartet', seit: t, bis: h.zurueck[g.pid] }; delete h.wer[g.pid]; h.neu.push({ um: h.zurueck[g.pid], pid: g.pid }); g.pid = null;
      } else {
        h.ziel += HAUS.irrtum; this.nachfuellen(); this.zaehl(w.pid, 'irrtum', 'irrtum'); this.notiz(`${f.name} wirft ${z.name} raus. Leider ein echter Gast.`, 5);
        this.melde(`${z.name} war ein echter Gast und geht beleidigt nach Hause. Das muss wieder gutgemacht werden: zwei Aufgaben mehr.`, 'schlecht'); this.klang('irrtum'); this.sprich(z, pick(EMPOERT, this.rand)); h.neu.push({ um: t + HAUS.draussen * 1000, pid: null });
      }
      this.schickHeim(z);
      // Meist zwei echte Gäste verabschieden sich auch, aber das Haus wird nie leer. Dann kommen drei Neue auf einmal, und keiner weiß, wer davon echt ist.
      h.neu.at(-1).mit = 2;
      const da = Object.keys(h.geheim).filter((k) => !h.fig[k].raus), viele = da.length + h.neu.length * 3 - HAUS.gaeste[h.betrueger];
      const los = shuffle(da.filter((k) => !h.geheim[k].pid && !h.rede[k] && !h.wurf.some((q) => q.f === k)), this.rand).slice(0, Math.max(0, Math.min(viele, da.length - 5)));
      for (const k of los) this.schickHeim(h.fig[k]);
      this.voll = true;
    }
  }
  schickHeim(z) { z.raus = true; delete this.wunsch[z.id]; delete this.vor[z.id]; this.setz(z, { tut: null, beule: false }); this.geh(z, [r2(8.8 + this.rand() * 1.4), -5.4]); }
  ankunft() {
    const h = this.h, t = this.now();
    for (const [id, f] of Object.entries(h.fig)) if (f.raus && t >= f.ende) { delete h.fig[id]; delete h.geheim[id]; delete h.hirn[id]; delete h.gesagt[id]; delete h.genervt[id]; this.voll = true; }
    for (const n of h.neu.filter((q) => t >= q.um)) {
      h.neu = h.neu.filter((q) => q !== n);
      const drei = shuffle([[9, -5.2], [9.9, -5.3], [9.4, -4.4], [8.8, -3.6]], this.rand).slice(0, 1 + n.mit).map((p) => this.neuerGast(p));
      if (n.pid) { this.verkleide(pick(drei, this.rand), n.pid); delete h.zurueck[n.pid]; h.tat[n.pid] = null; }
      this.melde('Es klingelt: Neue Gäste sind da!', 'info'); this.klang('klingel'); this.voll = true;
    }
  }

  // ---------- Betrüger an den Stationen ----------
  // Was hier gerade geht, für die Knöpfe beim Client und als Vorauswahl
  kann(fid) {
    const h = this.h, f = h.fig[fid], g = h.geheim[fid], s = this.station(f), out = []; if (!s) return out;
    if (g.beute && this.now() >= h.wagenAb && (s === 'lieferwagen' || s === 'gebuesch')) out.push('abgeben');
    const b = BEUTE.find((q) => q.station === s); if (b && !g.beute && h.beute.find((q) => q.id === b.id).wo === 'da') out.push('klau');
    if (s === 'pinnwand') out.push('liste');
    if (s === 'sicherung' && (g.pid[0] === AUTO || h.licht[g.pid] > 0) && h.dunkelBis <= this.now()) out.push('licht');
    return [...out, 'tarn'];
  }
  tuGast(fid, was) {
    const h = this.h, f = h.fig[fid], g = h.geheim[fid], t = this.now(), geht = this.kann(fid), k = was && geht.includes(was) ? was : was ? null : geht[0];
    if (g.akt) this.brichAb(fid);
    if (!k) { // abseits der Stationen: mit jemandem plaudern
      if (!geht.length && Object.values(h.fig).some((q) => q.id !== fid && !this.laeuft(q) && abstand(this.pos(q), this.pos(f)) < 1.6)) { g.akt = { k: 'tarn', seit: t, bis: t + 3000 + this.rand() * 4000 }; this.setz(f, { tut: 'reden' }); }
      if (this.mensch(g)) this.stand(g.pid); return;
    }
    const s = this.station(f), dauer = { klau: HAUS.klau, abgeben: HAUS.abgeben, licht: 1, liste: 12, tarn: 3 + this.rand() * 5 }[k];
    g.akt = { k, s, seit: t, bis: t + dauer * 1000 }; this.setz(f, { tut: tutAn(s) });
    if (this.mensch(g)) this.stand(g.pid);
  }
  brichAb(fid) { const g = this.h.geheim[fid], f = this.h.fig[fid]; if (!g?.akt) return; g.akt = null; if (f) this.setz(f, { tut: null }); if (this.mensch(g)) this.stand(g.pid); }
  aktTakt(fid) {
    const h = this.h, g = h.geheim[fid], f = h.fig[fid], a = g.akt, t = this.now(); if (!a) return;
    if (a.k === 'liste' && t - a.seit >= HAUS.lesen * 1000 && !(g.weiss.verwandt && g.weiss.geschenk)) { g.weiss = { verwandt: true, geschenk: true }; if (this.mensch(g)) this.stand(g.pid); }
    if (t < a.bis) return;
    g.akt = null;
    const neu = { tut: null }, wer = this.werIst(g.pid);
    if (a.k === 'klau') {
      const b = h.beute.find((q) => q.id === BEUTE.find((x) => x.station === a.s).id);
      if (b.wo === 'da') { Object.assign(b, { wo: 'tasche', fig: fid, dieb: fid, dunkel: h.dunkelBis > t, um: t, auf: false }); g.beute = b.id; neu.beule = true; this.notiz(`${wer} steckt als ${f.name} ${BEUTE.find((x) => x.id === b.id).name} ein.`, 4); }
    } else if (a.k === 'abgeben' && g.beute && t >= h.wagenAb) {
      const b = h.beute.find((q) => q.id === g.beute); Object.assign(b, { wo: 'wagen', fig: null, geliefert: true, wer: g.pid }); g.beute = null; neu.beule = false; h.wagenAb = t + this.wagenPause;
      this.zaehl(g.pid, 'geliefert', 'geliefert'); this.notiz(`${wer} bringt ${BEUTE.find((x) => x.id === b.id).name} ${a.s === 'gebuesch' ? 'durchs Gebüsch' : 'zum Lieferwagen'}.`, 6);
      for (const [pid, r] of Object.entries(h.rollen)) if (r === 'betrueger') { this.melde(`${wer} hat ${BEUTE.find((x) => x.id === b.id).name} abgeliefert.`, 'gut', pid); if (pid !== g.pid) { this.zaehl(pid, 'komplize'); this.stand(pid); } }
      if (b.auf) this.meldeLieferung(b);
    } else if (a.k === 'licht') { if (g.pid[0] !== AUTO) h.licht[g.pid]--; h.dunkelBis = t + HAUS.dunkel * 1000; this.notiz(`${wer} knipst das Licht aus.`, 3); this.melde('Das Licht ist aus! Am Sicherungskasten geht es wieder an.', 'alarm'); this.klang('dunkel'); this.voll = true; }
    this.setz(f, neu); if (this.mensch(g)) this.stand(g.pid);
    if (h.beute.filter((q) => q.geliefert).length >= HAUS.beute[h.betrueger]) this.schluss('betrueger', 'beute');
  }
  // Opa erinnert sich an drei Gäste, die zuletzt an der Stelle waren. Einer davon war es. Im Dunkeln hat er nichts gesehen.
  zeugen(b, q) {
    const h = this.h, da = (f) => h.fig[f] && !h.fig[f].raus && f !== b.dieb;
    if (b.dunkel) { this.melde('Es war stockdunkel. Opa hat niemanden erkannt.'); return; }
    if (!h.fig[b.dieb] || h.fig[b.dieb].raus) return;
    const andere = (h.besuch[q.station] || []).filter((x) => da(x.f) && x.f !== b.dieb).map((x) => x.f), rest = shuffle(Object.keys(h.geheim).filter((f) => da(f) && !andere.includes(f)), this.rand);
    const drei = shuffle([b.dieb, ...[...andere, ...rest].slice(0, HAUS.zeugen[h.betrueger] - 1 + (this.koop ? this.stufe - 1 : 0))], this.rand);
    h.verdacht = [{ beute: b.id, gaeste: drei, t: this.now() }, ...h.verdacht.filter((v) => v.beute !== b.id)].slice(0, 5);
    this.melde(`Opa hat dort zuletzt gesehen: ${drei.map((f) => h.fig[f].name).join(', ').replace(/, ([^,]*)$/, ' und $1')}.`);
  }
  meldeLieferung(b) { b.gemeldet = true; this.melde(`Ein Lieferwagen hupt zufrieden. ${BEUTE.find((q) => q.id === b.id).name.replace(/^./, (c) => c.toUpperCase())} ist über alle Berge.`, 'schlecht'); this.klang('hupe'); this.voll = true; }
  trick(pid, f, k) {
    const h = this.h, t = this.now();
    if (k === 'telefon' && h.klingeln > 0 && h.klingelBis <= t && !(h.trickAb > t)) { h.klingeln--; h.trickAb = t + 20000; this.klingle(); this.notiz(`${this.werIst(pid)} lässt Opas Telefon klingeln.`, 2); }
    else if (k === 'licht' && f && !h.rede[f.id] && !h.wurf.some((w) => w.f === f.id) && this.kann(f.id).includes('licht')) this.vor[f.id] = { t: 'tu', was: 'licht', bis: t + 3000 };
    this.stand(pid);
  }
  klingle() { this.h.klingelBis = this.now() + HAUS.klingeln * 1000; this.melde('Das Telefon klingelt! Solange ist das Internet weg.', 'alarm'); this.klang('telefon'); this.voll = true; }

  // ---------- Computergäste ----------
  // Lauter kleine Pausen und Umwege. Betrüger machen dieselben Dinge aus denselben Gründen, nur mit Hintergedanken.
  gastTakt(fid) {
    const h = this.h, f = h.fig[fid], k = h.hirn[fid], t = this.now(), r = this.rand;
    if (this.laeuft(f)) { if (k.um && t > k.um) { k.um = 0; this.entscheide(fid); } return; }
    if (t < k.bis) return;
    if (k.k === 'lauf') { const s = f.ziel; k.k = s ? 'vor' : k.zu ? 'plausch' : 'pause'; k.bis = t + (r() < 0.45 ? 0 : r() * 1400); if (s || k.zu) return; }
    if (k.k === 'vor') { this.setz(f, { tut: tutAn(f.ziel) }); k.k = 'tut'; k.bis = t + (r() < 0.35 ? 4800 + r() * 800 : 2500 + r() * 6500); return; }
    if (k.k === 'plausch') {
      const z = h.fig[k.zu]; k.zu = null; k.k = 'tut'; k.bis = t + 3000 + r() * 6000;
      if (!z || abstand(this.pos(z), this.pos(f)) > 1.6) { k.k = 'pause'; k.bis = t + 500; return; }
      this.halt(f, winkel(this.pos(f), this.pos(z))); this.setz(f, { tut: 'reden' }); return;
    }
    if (k.k === 'tut') {
      const draussen = f.ziel && STATIONEN[f.ziel].raum !== 'flur' && RAEUME[STATIONEN[f.ziel].raum].draussen, neu = { tut: null };
      if (f.beule && k.beule && ((draussen && r() < 0.6) || t > k.beule)) { neu.beule = false; k.beule = 0; } // aufgegessen
      else if (!f.beule && f.tut !== 'reden' && !draussen && r() < HAUS.beule) { neu.beule = true; k.beule = t + 25000 + r() * 35000; } // heimlich Kekse eingesteckt
      this.setz(f, neu); k.k = 'pause'; k.bis = t + (r() < 0.4 ? r() * 700 : r() < 0.85 ? 600 + r() * 3400 : 4000 + r() * 5000); return;
    }
    this.entscheide(fid);
  }
  entscheide(fid) {
    const h = this.h, f = h.fig[fid], k = h.hirn[fid], r = this.rand, w = r(); k.zu = null; k.k = 'lauf'; k.bis = 0; k.um = 0;
    if (f.tut) this.setz(f, { tut: null });
    if (w < 0.13) this.geh(f, this.irgendwo());
    else if (w < 0.25) {
      const mit = Object.values(h.fig).filter((q) => q.id !== fid && !q.raus && !this.laeuft(q) && !h.rede[q.id] && (q.art === 'gast' || r() < 0.3)), z = mit.length ? pick(mit, r) : null, p = z && this.neben(z, fid);
      if (p) { k.zu = z.id; this.geh(f, p); } else this.geh(f, this.irgendwo());
    } else {
      const zahlAn = (s) => Object.values(h.fig).filter((q) => q.art === 'gast' && !q.raus && q.ziel === s).length;
      const gew = Object.entries(BESUCH).map(([s, g]) => [s, k.zuletzt.includes(s) ? 0 : zahlAn(s) >= 2 ? g * 0.1 : f.beule && (s === 'lieferwagen' || s === 'gebuesch') ? g * 3.5 : g]);
      let n = r() * gew.reduce((a, [, g]) => a + g, 0); const [s] = gew.find(([, g]) => (n -= g) <= 0) || gew[0];
      k.zuletzt = [s, ...k.zuletzt].slice(0, 2); this.geh(f, this.platz(s, fid), s);
    }
    if (r() < 0.08 && this.laeuft(f)) k.um = this.now() + 600 + r() * Math.max(200, f.ende - this.now() - 800); // unterwegs umentschieden
  }
  neben(z, ich) { const [x, y] = this.steht(z); for (const w of shuffle([0, 60, 120, 180, 240, 300], this.rand)) { const p = [r2(x + Math.sin(w * Math.PI / 180)), r2(y + Math.cos(w * Math.PI / 180))]; if (frei(...p) && raumVon(...p) === raumVon(x, y) && !this.besetzt(p, ich, 0.6)) return p; } return null; }

  // ---------- Betrüger vom Computer ----------
  get stufe() { return this.koop ? Math.min(3, this.round) : 2; }
  // Der Lieferwagen nimmt immer nur ein Stück an und hat danach (und am Anfang) eine Weile keinen Platz
  get wagenPause() { return (this.koop ? HAUS.wagenAuto[this.stufe] : HAUS.wagen) * 1000; }
  // Schaut gerade jemand aus der Familie hin? Wer am PC sitzt, sieht nichts.
  gesehen(f) {
    const h = this.h, p = this.pos(f), raum = raumVon(...p), weit = [0, 2, 3.2, 4.2][this.stufe];
    if (h.dunkelBis > this.now()) return false;
    return Object.values(h.fig).some((q) => { if (q.art !== 'familie' || h.pcVon === q.pid || !this.player(q.pid)?.connected) return false; const o = this.pos(q); return raumVon(...o) === raum && abstand(o, p) < weit; });
  }
  autoTakt(fid) {
    const h = this.h, f = h.fig[fid], g = h.geheim[fid], k = h.hirn[fid], t = this.now(), r = this.rand, st = this.stufe;
    if (g.akt) return;
    const p = k.plan;
    if (!p) {
      if (this.laeuft(f) || f.tut || k.k === 'plausch' || t < k.ab) return this.gastTakt(fid);
      const offen = h.beute.filter((b) => b.wo === 'da' && !Object.values(h.hirn).some((q) => q.plan?.id === b.id));
      if (!g.beute && !(g.weiss.verwandt && g.weiss.geschenk) && r() < [0, 0.25, 0.6, 0.95][st] && !k.las) { k.las = true; k.plan = { was: 'liste', s: 'pinnwand', geduld: 0 }; }
      else if (g.beute && t < h.wagenAb - 4000) { k.ab = t + 1500; return this.gastTakt(fid); }
      else if (g.beute) k.plan = { was: 'abgeben', s: st > 1 ? this.ausgang() : 'lieferwagen', geduld: 1 };
      else if (st > 1 && !k.licht && r() < 0.2 && h.dunkelBis < t) { k.licht = true; k.plan = { was: 'licht', s: 'sicherung', geduld: 1 }; }
      else if (offen.length && t > h.wagenAb - [0, 60000, 26000, 20000][st]) { const b = pick(offen, r); k.plan = { was: 'klau', id: b.id, s: BEUTE.find((x) => x.id === b.id).station, geduld: st > 1 ? 2 : 1 }; }
      else { k.ab = t + 2500; return this.gastTakt(fid); }
      k.plan.bis = 0; f.tut && this.setz(f, { tut: null }); this.geh(f, this.platz(k.plan.s, fid), k.plan.s); return;
    }
    if (this.laeuft(f)) return;
    if (!p.bis) { p.bis = t + 200 + r() * 1200; return; }
    if (t < p.bis) return;
    if (f.ziel !== p.s) { k.plan = null; k.k = 'pause'; k.bis = t + 500; return; } // wurde unterbrochen
    if (p.fertig) { k.plan = null; k.k = 'pause'; k.bis = t + 300 + r() * 1800; k.ab = t + (g.beute ? r() * [0, 5000, 3000, 1500][st] : [0, 10000, 6000, 2500][st] * (0.6 + r())); return; }
    if (p.was === 'abgeben' && t < h.wagenAb) { this.tuGast(fid, 'tarn'); p.bis = 0; return; }
    if (p.was !== 'liste' && this.gesehen(f)) {
      if (p.geduld-- > 0) { this.tuGast(fid, 'tarn'); p.bis = 0; return; }
      if (st > 1 && r() < 0.5) { this.klingelAuto(); }
      if (r() < [0, 0.5, 0.4, 0.3][st]) { k.plan = null; k.k = 'pause'; k.bis = t; k.ab = t + 1500 + r() * 3500; return; }
    }
    if (!this.kann(fid).includes(p.was)) { k.plan = null; k.k = 'pause'; k.bis = t + 500; k.ab = t + 3000; return; }
    this.tuGast(fid, p.was); p.fertig = true; p.bis = 0;
    if (p.was === 'liste') g.akt.bis = t + 3500 + r() * 3000;
  }
  klingelAuto() { const h = this.h, t = this.now(); if (h.klingeln > 0 && h.klingelBis <= t && !(h.trickAb > t)) { h.klingeln--; h.trickAb = t + 20000; this.klingle(); this.notiz('Ein Betrüger lässt Opas Telefon klingeln.', 2); } }
  // Der Ausgang, an dem weniger Familie steht
  ausgang() { const n = (s) => Object.values(this.h.fig).filter((q) => q.art === 'familie' && abstand(this.pos(q), [STATIONEN[s].x, STATIONEN[s].z]) < 5).length, a = n('lieferwagen'), b = n('gebuesch'); return a === b ? pick(['lieferwagen', 'gebuesch'], this.rand) : a < b ? 'lieferwagen' : 'gebuesch'; }

  // ---------- Takt ----------
  hausTakt() {
    if (this.phase !== 'feier') return;
    const h = this.h, t = this.now();
    this.wegen(t); if (this.phase !== 'feier') return;
    // Wünsche der Menschen: nur hier wird gerechnet, höchstens viermal je Sekunde und Person
    for (const [pid, fid] of Object.entries(h.wer)) {
      const f = h.fig[fid]; if (!f || pid[0] === AUTO) continue;
      this.lauf(f, pid, t); this.fuehreAus(f, pid);
      if (this.phase !== 'feier') return;
      if (this.unterwegs.has(fid) && !this.laeuft(f) && !this.wunsch[fid]) { this.unterwegs.delete(fid); this.stand(pid); }
    }
    for (const fid of Object.keys(h.geheim)) {
      const g = h.geheim[fid], f = h.fig[fid]; if (f.raus || h.rede[fid] || h.wurf.some((w) => w.f === fid)) continue;
      this.aktTakt(fid); if (this.phase !== 'feier') return;
      if (g.pid && (g.pid[0] === AUTO || g.auto)) this.autoTakt(fid); else if (!this.mensch(g) && !g.akt) this.gastTakt(fid);
    }
    this.redeTakt(); this.wurfTakt(); this.ankunft(); this.opaTakt(t);
    // Entdeckte Diebstähle, Telefon, Licht
    if (h.dunkelBis && t >= h.dunkelBis) { h.dunkelBis = 0; this.voll = true; }
    for (const b of h.beute) if (b.wo !== 'da' && !b.auf && t - b.um >= HAUS.auffallen * 1000 && !h.dunkelBis) {
      const q = BEUTE.find((x) => x.id === b.id); b.auf = true; this.melde(q.weg, 'alarm'); this.zeugen(b, q); this.klang('alarm'); this.sprich(h.fig.opa, q.opa); this.voll = true; if (b.geliefert) this.meldeLieferung(b);
    }
    if (h.anrufe[0] <= t) { h.anrufe.shift(); if (h.klingelBis <= t) this.klingle(); }
    if (h.klingelBis && t >= h.klingelBis) {
      h.klingelBis = 0; this.voll = true;
      if (h.mehr < HAUS.mehrMax) { h.mehr++; h.ziel++; this.nachfuellen(); this.melde('Keiner ging ran. Jetzt will Oma Gerda auch noch etwas: eine Aufgabe mehr!', 'schlecht'); }
    }
    // Zeitlimits der Familie
    for (const [pid, x] of Object.entries(h.tat)) {
      if (!x || h.rollen[pid] !== 'familie') continue;
      if (x.bis && t >= x.bis && !['reden', 'rauswurf'].includes(x.k)) { this.lass(pid); this.voll = true; }
    }
    if (h.pcVon) {
      const pid = h.pcVon, dt = Math.min(0.5, (t - this.pcUhr) / 1000); this.pcUhr = t;
      if (dt > 0 && OS.step(h.pc, dt, this.pcIo(pid))) this.zeigHausPC(pid);
      this.pruefePC(pid); if (this.phase !== 'feier') return;
      if (h.pcVon === pid && t - h.pcZeit > HAUS.pcStill * 1000) { this.lass(pid); this.melde('Du bist am PC eingenickt und wieder aufgestanden.', 'info', pid); }
    }
    if ((this.voll && t - this.letzter >= VOLL_ABSTAND) || t - this.letzter > VOLL_ALLE) { this.voll = false; this.letzter = t; this.onChange(); }
  }
  lauf(f, pid, t) {
    const w = this.wunsch[f.id], h = this.h; if (!w) return;
    if (t - (f.neu || 0) < 250) return;
    if (h.rollen[pid] === 'familie') { if (h.tat[pid]) { const pc = h.pcVon === pid; this.lass(pid); if (!pc) this.stand(pid); } } else if (h.geheim[f.id].akt) this.brichAb(f.id);
    if (w.f) { // hinterherlaufen
      const z = h.fig[w.f]; if (!z || t - w.seit > 20000) { delete this.wunsch[f.id]; return; }
      const a = this.pos(f), b = this.laeuft(z) ? this.pos(z, t + 700) : this.pos(z), d = abstand(a, this.pos(z));
      if (d <= 1.4) { if (this.laeuft(f)) this.halt(f, winkel(a, this.pos(z))); if (!this.laeuft(z)) { delete this.wunsch[f.id]; this.stand(pid); } return; }
      if (this.laeuft(f) && w.zu && abstand(w.zu, b) < 0.8) return;
      if (t - (f.neu || 0) < 600 && w.zu) return;
      const p = [r2(b[0] + (a[0] - b[0]) / (abstand(a, b) || 1)), r2(b[1] + (a[1] - b[1]) / (abstand(a, b) || 1))];
      w.zu = b; f.neu = t; this.geh(f, frei(...p) && raumVon(...p) === raumVon(...b) ? p : b); return;
    }
    delete this.wunsch[f.id]; f.neu = t; this.unterwegs.add(f.id);
    if (w.s) this.geh(f, this.platz(w.s, f.id, h.rollen[pid] === 'familie' && !h.pcVon), w.s);
    else { let p = w.p; if (this.besetzt(p, f.id)) for (const [x, z] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) { const q = [r2(p[0] + x), r2(p[1] + z)]; if (frei(...q) && raumVon(...q) === raumVon(...p) && !this.besetzt(q, f.id)) { p = q; break; } } this.geh(f, p); }
  }
  // Getrennte Leute: Beute taucht wieder auf, und ohne Betrüger schickt die Firma Ersatz
  wegen(t) {
    const h = this.h, da = (pid) => this.player(pid)?.connected, betr = Object.keys(h.rollen).filter((p) => h.rollen[p] === 'betrueger'), fam = Object.keys(h.rollen).filter((p) => h.rollen[p] === 'familie');
    for (const pid of Object.keys(h.rollen)) if (da(pid)) { delete h.weg[pid]; const g = h.geheim[h.wer[pid]]; if (g?.auto) { g.auto = false; h.hirn[h.wer[pid]].plan = null; } } else h.weg[pid] ??= t;
    const lange = (pid) => h.weg[pid] && t - h.weg[pid] > 20000;
    for (const pid of betr) {
      const fid = h.wer[pid], g = h.geheim[fid]; if (!g || !lange(pid)) continue;
      if (betr.every(lange)) { if (!g.auto) { g.auto = true; h.hirn[fid].plan = null; h.hirn[fid].ab = t + 4000; } }
      else if (g.beute && !g.akt) { const b = h.beute.find((q) => q.id === g.beute); Object.assign(b, { wo: 'da', fig: null, um: 0 }); if (b.auf) { b.auf = false; this.melde(`Gefunden! ${BEUTE.find((q) => q.id === b.id).name.replace(/^./, (c) => c.toUpperCase())} lag nur daneben.`, 'gut'); this.voll = true; } g.beute = null; h.hirn[fid].beule = t + 20000; }
    }
    if (fam.length && fam.every(lange)) this.schluss('betrueger', 'allein');
  }
  opaTakt(t) {
    const h = this.h, o = h.fig.opa, r = this.rand;
    if (t >= h.opa) { h.opa = t + 16000 + r() * 16000; if (r() < 0.75) this.sprich(o, pick(OPA, r)); if (!this.laeuft(o) && r() < 0.4) { const p = pick([[-3.2, -4.6], [-6.8, -0.9], [-6.8, -0.9], [-3.6, -1.2], [1.2, 1.8], [5.6, -3.6], [-5.2, 2], [3, 5]], r); if (!this.besetzt(p, 'opa')) this.geh(o, p); } }
    if (t >= h.plaudern) { // alle Gäste kommen gleich oft dran, auch die falschen
      h.plaudern = t + 5000 + r() * 7000; const l = Object.keys(h.geheim).filter((f) => !h.fig[f].raus && !h.rede[f] && !h.wurf.some((w) => w.f === f)); if (l.length) this.sprich(h.fig[pick(l, r)], pick(GEPLAUDER, r));
    }
  }

  // ---------- Ende der Runde ----------
  schluss(sieger, grund) {
    const h = this.h; if (h.ende) return;
    const posten = Object.fromEntries(this.players.map((p) => [p.id, []])), koop = this.koop;
    for (const [pid, rolle] of Object.entries(h.rollen)) {
      const l = posten[pid], k = h.konto[pid], gib = (text, n) => { if (n) l.push([text, n]); }; if (!l) continue;
      const mal = (n, ein, text) => (n === 1 ? ein : `${n}-mal ${text}`);
      if (rolle === 'familie') {
        if (k.schritt) gib(mal(k.schritt, 'Ein Handgriff', 'mit angepackt'), k.schritt * PUNKTE.schritt);
        if (k.pc) gib(mal(k.pc, 'Opas PC bezwungen', 'Opas PC bezwungen'), k.pc * PUNKTE.pc);
        if (k.telefon) gib(mal(k.telefon, 'Ans Telefon gegangen', 'ans Telefon gegangen'), k.telefon * PUNKTE.telefon);
        if (k.erwischt) gib(mal(k.erwischt, 'Einen Betrüger rausgeworfen', 'einen Betrüger rausgeworfen'), k.erwischt * PUNKTE.erwischt);
      } else {
        if (k.geliefert) gib(mal(k.geliefert, 'Beute abgeliefert', 'Beute abgeliefert'), k.geliefert * PUNKTE.beute);
        if (k.komplize) gib('Komplizen haben geliefert', k.komplize * PUNKTE.komplize);
        if (k.antwort) gib(mal(k.antwort, 'Gut gelogen', 'gut gelogen'), k.antwort * PUNKTE.antwort);
      }
      if (rolle === sieger && grund !== 'allein') gib(rolle === 'familie' ? 'Die Party ist gerettet' : 'Die Betrüger gewinnen', PUNKTE.sieg);
      if (k.irrtum) gib(mal(k.irrtum, 'Einen echten Gast rausgeworfen', 'einen echten Gast rausgeworfen'), Math.max(k.irrtum * PUNKTE.irrtum, -l.reduce((a, [, n]) => a + n, 0))); // nie unter 0
    }
    const plus = Object.fromEntries(this.players.map((p) => [p.id, posten[p.id].reduce((a, [, n]) => a + n, 0)]));
    for (const p of this.players) p.score += plus[p.id];
    const n = h.beute.filter((b) => b.geliefert).length;
    const fazit = { liste: 'Die Partyliste ist fertig. Opa bekommt seinen Geburtstag, wie er sein soll.', beute: `Der Lieferwagen ist voll und braust davon. Opa steht ohne ${n} Sachen da.`, zeit: `Um acht wollen alle los, und die Party ist nicht fertig. ${koop ? 'Der Computer' : 'Firma Krümel & Söhne'} lacht sich ins Fäustchen.`, allein: 'Von der Familie ist niemand mehr da. Die Runde zählt keinen Sieg.' }[grund];
    h.strahl.push({ t: Math.round((this.now() - h.beginn) / 1000), text: fazit, wert: 10 });
    h.ende = { sieger, grund, fazit };
    this.d.wertung = { posten, plus, fazit };
    h.tat = {}; h.rede = {}; h.wurf = []; h.pcVon = null; h.pc = null; h.klingelBis = 0; h.dunkelBis = 0;
    this.klang(sieger === 'familie' ? 'tada' : 'hupe');
    this.setPhase('aufklaerung', HAUS.aufklaerung); this.onChange();
  }
  hausTitel() {
    const s = this.h.stats, frei = [...this.players], out = {};
    for (const [k, name, satz] of TITEL) {
      const b = frei.filter((p) => s[p.id]?.[k] > 0).sort((x, y) => s[y.id][k] - s[x.id][k])[0]; if (!b) continue;
      out[b.id] = [name, satz(s[b.id][k])]; frei.splice(frei.indexOf(b), 1);
    }
    frei.forEach((p, i) => { out[p.id] = RESTTITEL[i % RESTTITEL.length]; });
    return out;
  }

  // ---------- Ansicht ----------
  view(id, role) {
    if (!this.imHaus) return super.view(id, role);
    const h = this.h, d = this.d, t = this.now(), out = { minPlayers: this.koop ? 1 : 2, runden: this.runden, fertig: !!d.fertig[id] };
    if (this.phase === 'lobby' || !h) return out;
    const rolle = role === 'player' ? h.rollen[id] || null : null, f = rolle && h.fig[h.wer[id]], g = rolle === 'betrueger' && f ? h.geheim[f.id] : null, x = rolle ? h.tat[id] : null;
    const noch = (bis) => (bis > t ? Math.ceil((bis - t) / 100) / 10 : 0), boese = rolle === 'betrueger';
    const o = (out.haus = {
      figuren: Object.values(h.fig).map((q) => this.zeigFig(q)), ich: f ? f.id : null, rolle,
      liste: h.liste.map((a) => ({ id: a.id, text: a.text, schritte: (a.schritte || []).map((s) => ({ station: s.station, text: s.text, spiel: s.spiel, fertig: s.fertig })), ...(a.pc ? { pc: true, ...(rolle === 'familie' ? { prog: a.prog } : {}) } : {}), fertig: a.fertig, wer: (a.schritte || []).filter((s) => s.von).map((s) => s.von) })),
      geschafft: h.geschafft, ziel: h.ziel,
      beute: h.beute.map((b) => { const q = BEUTE.find((y) => y.id === b.id); return { id: b.id, name: q.name, station: q.station, weg: boese ? b.wo !== 'da' : b.auf, geliefert: b.geliefert && (boese || b.auf) }; }),
      verdacht: h.verdacht.map((v) => ({ beute: v.beute, gaeste: v.gaeste.filter((f) => h.fig[f]), t: v.t })), beuteZiel: HAUS.beute[h.betrueger], betrueger: h.betrueger, rauswuerfe: Object.values(h.konto).reduce((a, k) => a + (k.irrtum || 0), 0), dunkel: noch(h.dunkelBis), telefon: noch(h.klingelBis), pcVon: h.pcVon ? h.wer[h.pcVon] : null, runden: this.runden,
    });
    // Was die Gäste gesagt haben, gleich neben dem, was auf der Gästeliste steht. Für alle Gäste gleich gebaut.
    if (!boese) o.befragt = Object.keys(h.gesagt).filter((k) => h.fig[k] && !h.fig[k].raus).map((k) => ({ f: k, antworten: ['verwandt', 'geschenk'].filter((was) => h.gesagt[k][was]).map((was) => ({ was, gesagt: h.gesagt[k][was], liste: h.geheim[k][was], stimmt: h.gesagt[k][was] === h.geheim[k][was] })) }));
    if (rolle && this.phase === 'feier') {
      const akt = g?.akt; o.tat = x || (akt ? { k: akt.k, seit: akt.seit, bis: akt.bis, station: akt.s } : null);
      if (o.tat?.k === 'liste') o.tat = { ...o.tat, zeilen: Object.keys(h.geheim).filter((k) => !h.fig[k].raus).map((k) => ({ f: k, name: h.geheim[k].name, verwandt: h.geheim[k].verwandt, geschenk: h.geheim[k].geschenk, gesagt: h.gesagt[k] || { verwandt: null, geschenk: null } })) };
      if (x?.k === 'pc') { o.pc = OS.visible(h.pc); o.z = h.z; }
    }
    if (boese && ['rolle', 'feier'].includes(this.phase)) {
      o.maske = g ? { name: g.name, verwandt: g.weiss.verwandt ? g.verwandt : null, geschenk: g.weiss.geschenk ? g.geschenk : null } : null;
      o.komplizen = Object.entries(h.wer).filter(([p]) => p !== id && h.rollen[p] === 'betrueger').map(([, k]) => k);
      o.tricks = { telefon: h.klingeln, licht: h.licht[id] || 0 }; o.beuteInTasche = g?.beute || null; o.wagenIn = noch(h.wagenAb); o.kann = g && this.phase === 'feier' ? this.kann(f.id) : [];
    }
    if (['aufklaerung', 'end'].includes(this.phase) && h.ende) {
      o.ende = h.ende; out.wertung = d.wertung;
      o.enttarnt = Object.entries(h.namen || {}).map(([p, namen]) => ({ pid: p[0] === AUTO ? null : p, f: h.wer[p] || null, namen }));
      const l = h.strahl.map((e, i) => ({ ...e, i })).sort((a, b) => b.wert - a.wert || a.i - b.i).slice(0, 12).sort((a, b) => a.t - b.t || a.i - b.i); o.strahl = l.map(({ t: s, text }) => ({ t: s, text }));
    }
    if (this.phase === 'end') out.titel = this.hausTitel();
    return out;
  }
}
// Wie gern Computergäste eine Station besuchen
const BESUCH = { pinnwand: 1.4, sparschwein: 1.2, keksdose: 1.5, sofa: 1.4, pc: 1.2, lieferwagen: 0.7, gebuesch: 0.9, kuehlschrank: 0.8, kuechentisch: 1, pflanze: 0.6, herd: 0.5, schrank: 0.5, tuer: 0.4, klingel: 0.3, steckdose: 0.3, sicherung: 0.5, telefon: 0.4 };
