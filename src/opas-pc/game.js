// Opas PC: Spielablauf auf dem Server. Der Server führt Zeiger, Fenster und Aufträge; Clients schicken nur ihren Zug.
import { PartyGame, shuffle, pick } from '../party.js';
import { OS } from './os.js';
import { neueBeobachtung, beinahe, schaue, schreibe } from './beobachtung.js';
import { MODI, mehrZeit, DAUERN, RUNDEN, STOERUNGEN } from '../../public/opas-pc/system/modi.js';
import { TAKT, neuerZeiger, vektor, kraft, ruckkraft, ruckhalt, zehrung, RUCK, bewege, tempo, verweile } from './zeiger.js';
import { topf, ziehe, verteile } from './missionen.js';
import { hoechstens, listenlaenge } from './einordnung.js';
import { titel } from './titel.js';

export { OS };
const ERWISCHT = 50;           // Punkte Abzug, wenn Opa jemanden erwischt
const ZUG_GILT = 600;          // ms, danach zählt ein Zug ohne Nachschub nicht mehr
const MAX_ZEILEN = 26;         // so viele Zeilen werden höchstens vorgelesen
const r2 = (n) => Math.round(n * 100) / 100;

export class OpasPC extends PartyGame {
  static kind = 'opas-pc';
  static minPlayers = 1;       // das freie Spiel geht allein, sonst prüft der Modus
  static maxPlayers = 8;

  constructor(code, opts = {}) {
    super(code, opts);
    this.ticker = opts.ticker || ((ms, fn) => { const t = setInterval(fn, ms); return () => clearInterval(t); });
    this.stop = null;          // hält den Takt an
    this.zug = {};             // letzter Zug je Spieler, wird nicht gespeichert
    this.layers = null;        // Layout, bis sich der PC ändert
    this.sent = ''; this.sentAt = 0;
  }

  defaults() { return { pc: null, z: neuerZeiger(), auftrag: {}, gruppe: [], lager: null, maulwurf: null, achsen: null, stoer: null, opa: null, blick: 0, blickBis: 0, achsenBis: 25, erwischt: {}, karten: [], tipps: {}, fertig: {}, wertung: null, stats: {}, benutzt: [], tage: [], ab: 0, t: 0, ruck: null, ruckAb: {}, ruckFrei: 0, rucke: 0, beob: neueBeobachtung() }; }
  defaultSettings() { return { modus: 'klassisch', runden: 3, dauer: 90, familie: true }; }
  applySettings(p) {
    const s = this.settings;
    if (typeof p.modus === 'string' && Object.hasOwn(MODI, p.modus)) s.modus = p.modus;
    if (RUNDEN.includes(p.runden)) s.runden = p.runden;
    if (DAUERN.includes(p.dauer)) s.dauer = p.dauer;
    if (typeof p.familie === 'boolean') s.familie = p.familie;
  }
  get modus() { return MODI[this.settings.modus]; }
  get runden() { return this.settings.modus === 'frei' ? 1 : this.settings.runden; }

  // ---------- Phasen ----------
  setPhase(phase, seconds = 0) {
    this.haltAn();
    super.setPhase(phase, seconds);
    if (phase === 'zerren') this.starteTakt();
  }
  reset() { this.haltAn(); super.reset(); this.zug = {}; this.layers = null; }
  haltAn() { this.stop?.(); this.stop = null; }
  dispose() { this.haltAn(); this.clearTimer(); }
  starteTakt() {
    this.haltAn(); this.zug = {}; this.layers = null; this.last = this.now();
    this.stop = this.ticker(TAKT, () => {
      const jetzt = this.now(), dt = Math.max(0.02, Math.min(0.15, (jetzt - this.last) / 1000)); this.last = jetzt;
      this.takt(dt);
    });
  }
  onResume() { if (this.phase === 'zerren') this.starteTakt(); }

  onStart() {
    const m = this.modus;
    if (this.players.length < m.min) throw new Error(`„${m.name}“ geht erst ab ${m.min} Leuten. Ihr seid ${this.players.length}.`);
    for (const p of this.players) this.d.stats[p.id] = { zug: 0, gegen: 0, treffer: 0, tarn: 0, geschafft: 0, erwischt: 0, mit: 0 };
    this.neuerTag();
  }
  neuerTag() {
    const d = this.d, ids = this.players.map((p) => p.id), fam = this.settings.familie, modus = this.settings.modus;
    this.round++;
    Object.assign(d, { pc: OS.fresh({ rand: this.rand, round: this.round, family: fam, endless: modus === 'frei' }), z: neuerZeiger(), auftrag: {}, gruppe: [], lager: null, maulwurf: null, achsen: null, stoer: null, opa: null, blick: 0, blickBis: 0, achsenBis: 25, erwischt: {}, karten: [], tipps: {}, fertig: {}, wertung: null, t: 0, ruck: null, ruckAb: Object.fromEntries(ids.map((id) => [id, RUCK.erst])), ruckFrei: 0, rucke: 0, beob: neueBeobachtung() });
    const alle = topf(OS.missions(), fam, hoechstens(this.settings.dauer, ids.length)), hole = (n, o = {}) => ziehe(alle, n, this.rand, { benutzt: d.benutzt, ...o });
    if (modus === 'lager') {
      const mix = shuffle(ids, this.rand), n = Math.floor(ids.length / 2), extra = ids.length % 2 && this.rand() < 0.5 ? 1 : 0;
      d.lager = Object.fromEntries(ids.map((id) => [id, mix.indexOf(id) < n + extra ? 'halunke' : 'enkel']));
      const gut = hole(5, { filter: (m) => m.seite === 'gut' }), boese = hole(5, { filter: (m) => m.seite === 'boese', schon: gut });
      d.gruppe = [...gut.map((m) => ({ ...m, lager: 'enkel' })), ...boese.map((m) => ({ ...m, lager: 'halunke' }))];
    } else if (modus === 'maulwurf') {
      d.maulwurf = pick(ids, this.rand);
      d.gruppe = hole(listenlaenge(ids.length), { filter: (m) => m.seite !== 'boese' && m.level <= 2 });
      const [h] = hole(1, { filter: (m) => m.seite === 'boese' && m.level >= 2, schon: d.gruppe });
      d.auftrag[d.maulwurf] = { haupt: h, neben: null };
      d.blick = 14;
    } else if (modus === 'koop' || modus === 'frei') {
      d.gruppe = hole(modus === 'koop' ? listenlaenge(ids.length) : 6, { filter: (m) => m.level <= 2 && (modus === 'frei' || m.seite !== 'boese') });
      if (modus === 'koop') this.richte();
    } else d.auftrag = verteile(alle, ids, this.rand, d.benutzt);
    if (modus === 'opa') d.opa = { k: 'weg', bis: r2(10 + this.rand() * 8), wen: [] };
    if (modus === 'wackel') d.stoer = { k: 'normal', seit: 0, bis: 8, wer: null };
    d.benutzt.push(...[...d.gruppe, ...Object.values(d.auftrag).flatMap((a) => [a.haupt, a.neben])].filter(Boolean).map((m) => m.id));
    // Meistens ist Opa schon im Internet, das spart allen das Einwählen
    d.pc.sys.online = ![...d.gruppe, ...Object.values(d.auftrag).flatMap((a) => [a.haupt, a.neben])].some((m) => m?.id === 'modem-an') && this.rand() < 0.8;
    this.setPhase('auftrag', modus === 'koop' || modus === 'frei' ? 14 : 18);
  }
  // Koop: jeder zieht nur in eine Richtung
  richte() {
    const ids = shuffle(this.players.filter((p) => p.connected).map((p) => p.id), this.rand);
    const arten = ids.length <= 1 ? ['alle'] : ids.length === 2 ? ['lr', 'ou'] : ids.length === 3 ? pick([['l', 'r', 'ou'], ['lr', 'o', 'u']], this.rand) : ['l', 'r', 'o', 'u'];
    this.d.achsen = Object.fromEntries(ids.map((id, i) => [id, arten[i % arten.length]]));
  }

  weiter() {
    const d = this.d;
    switch (this.phase) {
      case 'auftrag': this.setPhase('hochfahren', 7); break;
      case 'hochfahren': this.setPhase('zerren', this.settings.dauer + mehrZeit(this.players.length, this.settings.modus)); break;
      case 'zerren': OS.feierabend(d.pc); schreibe(d.beob, d.pc, this.players, { rand: this.rand, raten: !!this.modus.raten, rucke: d.rucke }); this.setPhase('herunterfahren', 5); break;
      case 'herunterfahren': {
        const zeilen = d.pc.log.length > MAX_ZEILEN ? d.pc.log.slice(-MAX_ZEILEN) : d.pc.log;
        d.tage.push({ tag: d.pc.day, runde: this.round, zeilen: zeilen.map(({ m, text, n }) => ({ m, text, n })) });
        d.ab = this.now(); d.pause = zeilen.length > 16 ? 1500 : zeilen.length > 10 ? 2000 : 2600;
        this.setPhase('verlauf', 3 + Math.max(1, zeilen.length) * d.pause / 1000 + 5); break;
      }
      case 'verlauf':
        if (this.settings.modus === 'frei') { this.werte(); this.setPhase('end'); }
        else if (!this.modus.raten) this.loese();
        else {
          if (this.modus.raten === 'auftrag') d.karten = shuffle(Object.entries(d.auftrag).filter(([, a]) => a.haupt).map(([wer, a], i) => ({ id: `k${i}`, text: a.haupt.text, wer })), this.rand);
          d.karten.forEach((k, i) => { k.id = `k${i}`; });
          this.setPhase('raten', 25 + this.players.length * 7);
        }
        break;
      case 'raten': this.loese(); break;
      case 'aufloesung': if (this.round < this.runden) this.neuerTag(); else this.setPhase('end'); break;
      default:
    }
  }
  loese() { this.werte(); this.setPhase('aufloesung'); }
  onTimeout() { this.weiter(); }
  onNext() { if (this.phase !== 'end' && this.phase !== 'lobby') this.weiter(); }
  pruefeFertig() {
    if (!['auftrag', 'raten'].includes(this.phase)) return;
    const da = this.players.filter((p) => p.connected);
    if (da.length && da.every((p) => this.d.fertig[p.id])) { this.d.fertig = {}; this.weiter(); }
  }
  onLeave() { this.pruefeFertig(); }
  doneFor(p) { return ['auftrag', 'raten'].includes(this.phase) && this.d.fertig[p.id]; }

  // ---------- Nachrichten ----------
  onMessage(id, msg) {
    const me = this.player(id); if (!me) return false;
    if (msg.t === 'zug') {
      if (this.phase !== 'zerren') return false;
      const v = vektor(msg.x, msg.y), jetzt = this.now(), alt = this.zug[id];
      if (!v || (alt && jetzt - alt.at < 25 && (v.x || v.y))) return false; // Schutz vor Dauerfeuer, Loslassen gilt immer
      this.zug[id] = { ...v, at: jetzt };
      return false;
    }
    if (msg.t === 'ruck') return this.rucke(id);
    if (!this.isCurrent(msg.expect)) return false;
    if (msg.t === 'fertig' && ['auftrag', 'raten'].includes(this.phase)) {
      this.d.fertig[id] = msg.an !== false; this.pruefeFertig(); return true;
    }
    if (msg.t === 'tipp' && this.phase === 'raten') {
      const art = this.modus.raten, t = (this.d.tipps[id] ||= {}), was = String(msg.was ?? ''), wer = String(msg.wer ?? '');
      if (art === 'auftrag') {
        const k = this.d.karten.find((x) => x.id === was);
        if (!k || k.wer === id || wer === id || !this.player(wer)) return false;
        for (const x of Object.keys(t)) if (t[x] === wer) delete t[x]; // jede Person nur einmal
        t[was] = wer;
      } else if (art === 'lager') {
        if (was === id || !this.player(was) || !['enkel', 'halunke'].includes(wer)) return false;
        t[was] = wer;
      } else if (art === 'maulwurf') {
        if (wer === id || !this.player(wer)) return false;
        t.maulwurf = wer;
      }
      return true;
    }
    return false;
  }

  // Ruck: kurz allein lenken. Immer nur einer, danach lädt er neu.
  rucke(id) {
    const d = this.d;
    if (this.phase !== 'zerren' || !this.modus.ruck || d.ruck || d.opa?.k === 'da' || d.t < d.ruckFrei || !(d.t >= (d.ruckAb[id] ?? RUCK.erst))) return false;
    const n = this.players.filter((p) => p.connected).length;
    if (n < 2) return false;
    d.ruck = { wer: id, bis: r2(d.t + RUCK.dauer) }; d.ruckFrei = r2(d.ruck.bis + RUCK.pause(n)); d.ruckAb[id] = r2(d.t + RUCK.dauer + RUCK.laden(n));
    d.rucke++;
    this.emit(null, { type: 'ton', n: 'ruck' });
    return true;
  }
  // Während eines Rucks: Dagegenhalten kostet den Griff Zeit, dafür lädt der eigene Ruck nicht. Mitziehen lädt ihn doppelt so schnell.
  ruckTakt(vs, dt, n) {
    const d = this.d, r = d.ruck;
    if (d.opa?.k === 'da' && this.player(r.wer)?.connected) { r.bis += dt; d.ruckFrei += dt; return false; } // solange Opa schaut, läuft kein Ruck ab
    const halt = ruckhalt(vs, r.wer), weg = zehrung(halt, n) * dt;
    r.bis -= weg; d.ruckFrei -= weg; if (r.wer in d.ruckAb) d.ruckAb[r.wer] -= weg;
    for (const [id, h] of Object.entries(halt)) {
      d.ruckAb[id] = (d.ruckAb[id] ?? RUCK.erst) - h * dt;
      const s = d.stats[id]; if (s && h > 0) s.mit = r2((s.mit || 0) + dt);
    }
    if (d.t < r.bis && this.player(r.wer)?.connected) return false;
    d.ruck = null; d.ruckFrei = r2(d.t + RUCK.pause(n));
    return true;
  }

  // ---------- Takt ----------
  io() { return { rand: this.rand, moving: tempo(this.d.z) > 25, sound: (n) => this.emit(null, { type: 'ton', n }), error: (id, err) => { this.fehler?.(id, err); console.error(`Opas PC, Programm ${id}:`, err?.message); } }; }
  zeigePC() { this.layers = null; this.emit(null, { type: 'pc', pc: OS.visible(this.d.pc) }); }

  takt(dt = TAKT / 1000) {
    if (this.phase !== 'zerren') return;
    const d = this.d, { pc, z } = d, jetzt = this.now();
    d.t += dt;
    let gross = this.modusTakt(dt); // true = voller Stand an alle

    const vs = [];
    for (const p of this.players) {
      const v = this.zug[p.id];
      if (!v || !p.connected || jetzt - v.at > ZUG_GILT || !(v.x || v.y)) continue;
      const w = this.wirkung(p.id, v);
      if (w.x || w.y) vs.push({ id: p.id, ...w });
    }
    const n = this.players.filter((p) => p.connected).length;
    if (d.ruck && this.ruckTakt(vs, dt, n)) gross = true;
    const k = this.verdreht(d.ruck ? ruckkraft(vs, d.ruck.wer) : kraft(vs, this.settings.modus === 'koop' ? n / 3 : vs.length));
    const st = d.stoer?.k;
    bewege(z, k, dt, { glatt: st === 'eis' ? 0.22 : 1, schwer: st === 'blei' ? 0.45 : 1 });
    const kl = Math.hypot(k.x, k.y);
    for (const v of vs) {
      const s = d.stats[v.id]; if (!s) continue;
      s.zug = r2(s.zug + Math.hypot(v.x, v.y) * dt);
      if (kl > 0.1) s.gegen = r2(s.gegen + Math.max(0, -(v.x * k.x + v.y * k.y) / kl) * dt);
    }

    const io = this.io();
    d.beob.weg = Math.round(d.beob.weg + tempo(z) * dt); schaue(d.beob, pc, z, vs, d.t);
    if (OS.step(pc, dt, io)) this.zeigePC();
    if (pc.grab) {
      const g = pc.t - pc.grab.since;
      z.prog = tempo(z) < 70 && g > 0.7 ? z.prog + dt / 0.9 : 0;
      if (z.prog >= 1 || g > 7) { OS.release(pc, z.x, z.y); z.prog = 0; z.pause = 0.5; this.layers = null; gross = true; }
    } else {
      this.layers ||= OS.layout(pc);
      const da = pc.screen ? null : OS.hit(this.layers, z.x, z.y), h = verweile(z, da, dt, this.flink(vs, kl));
      beinahe(d.beob, pc, this.layers, da, z.prog, !!h);
      if (h) { OS.click(pc, h, io, z); this.emit(null, { type: 'klick', x: Math.round(z.x), y: Math.round(z.y) }); this.layers = null; gross = true; }
    }
    if (this.pruefeAuftraege()) gross = true;
    if (this.phase !== 'zerren') { this.onChange(); return; } // alles geschafft
    if (gross) this.onChange();

    const f = this.faeden(vs), text = JSON.stringify([Math.round(z.x), Math.round(z.y), Math.round(Math.min(1, z.prog) * 100), f, d.ruck ? Math.max(0, Math.round((d.ruck.bis - d.t) / RUCK.dauer * 100)) : 0]);
    if (text === this.sent && jetzt - this.sentAt < 1000) return;
    this.sent = text; this.sentAt = jetzt;
    const [x, y, p, , r] = JSON.parse(text);
    this.emit(null, { type: 'z', x, y, p, f, ...(r ? { r } : {}) }); // r: wie viel Griff der laufende Ruck noch hat
  }
  // Der Klick lädt beim Ruck schneller. Wird heftig gegeneinander gezogen, lädt er langsam, sonst klickt nur der Zufall.
  flink(vs, kl) {
    if (this.d.ruck) return 1.4;
    const summe = vs.reduce((a, v) => a + Math.hypot(v.x, v.y), 0);
    return summe > 1.2 && kl * Math.sqrt(vs.length) < summe * 0.45 ? 0.3 : 1.2;
  }
  // Was ein Zug wirklich bewirkt (Koop-Richtung, Turbo)
  wirkung(id, v) {
    const a = this.d.achsen?.[id];
    let { x, y } = v;
    if (a && a !== 'alle') {
      if (!a.includes('l')) x = Math.max(0, x); if (!a.includes('r')) x = Math.min(0, x);
      if (!a.includes('o')) y = Math.max(0, y); if (!a.includes('u')) y = Math.min(0, y);
    }
    const s = this.d.stoer, f = s?.k === 'turbo' && s.wer === id ? 3 : 1;
    return { x: x * f, y: y * f };
  }
  verdreht(k) {
    const s = this.d.stoer; if (!s) return k;
    if (s.k === 'spiegel') return { x: -k.x, y: k.y };
    if (s.k === 'kopf') return { x: k.x, y: -k.y };
    if (s.k === 'dreh') return { x: -k.y, y: k.x };
    if (s.k === 'kreisel') { const w = (this.d.t - s.seit) * 0.55, c = Math.cos(w), q = Math.sin(w); return { x: k.x * c - k.y * q, y: k.x * q + k.y * c }; }
    return k;
  }
  // Fäden am Zeiger: [dx, dy] anonym nach Winkel sortiert, mit Spielernummer nur wenn der Modus es zeigt
  faeden(vs) {
    const offen = this.modus.faeden === 'namen' || (this.modus.faeden === 'blick' && this.d.blickBis > this.d.t);
    const i = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 20) * 5;
    const r = (v) => this.d.ruck?.wer === v.id; // vierter Wert: hier ruckt gerade jemand
    return vs.map((v) => (offen ? [i(v.x), i(v.y), this.players.findIndex((p) => p.id === v.id), ...(r(v) ? [1] : [])] : r(v) ? [i(v.x), i(v.y), null, 1] : [i(v.x), i(v.y)])).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  }

  modusTakt() {
    const d = this.d, t = d.t;
    let neu = false;
    if (d.maulwurf && t >= d.blick) { d.blickBis = r2(t + 4); d.blick = r2(t + 20); this.emit(null, { type: 'ton', n: 'blick' }); neu = true; }
    if (d.achsen) {
      if (t >= d.achsenBis || this.players.some((p) => p.connected && !d.achsen[p.id]) || Object.keys(d.achsen).some((id) => !this.player(id)?.connected)) { d.achsenBis = r2(t + 25); this.richte(); this.emit(null, { type: 'ton', n: 'wechsel' }); neu = true; }
    }
    if (d.stoer && t >= d.stoer.bis) {
      const da = this.players.filter((p) => p.connected), arten = Object.keys(STOERUNGEN).filter((k) => k !== d.stoer.k && (k !== 'normal' || this.rand() < 0.4));
      const k = pick(arten, this.rand);
      d.stoer = { k, seit: r2(t), bis: r2(t + (k === 'normal' ? 6 : 11)), wer: k === 'turbo' && da.length ? pick(da, this.rand).id : null };
      this.emit(null, { type: 'ton', n: 'funke' }); neu = true;
    }
    if (d.opa) {
      const o = d.opa;
      if (t >= o.bis) {
        if (o.k === 'weg') { d.opa = { k: 'kommt', bis: r2(t + 3.5), wen: [] }; this.emit(null, { type: 'ton', n: 'schritte' }); }
        else if (o.k === 'kommt') { d.opa = { k: 'da', seit: r2(t), bis: r2(t + 5), wen: [] }; this.emit(null, { type: 'ton', n: 'tuer' }); }
        else d.opa = { k: 'weg', bis: r2(t + 13 + this.rand() * 9 + Math.max(0, this.players.length - 4) * 4), wen: o.wen }; // zu acht dauert alles länger, also kommt er seltener
        neu = true;
      } else if (o.k === 'da' && t - o.seit > 0.8) {
        const jetzt = this.now();
        for (const p of this.players) {
          const v = this.zug[p.id];
          if (!v || !p.connected || jetzt - v.at > 300 || Math.hypot(v.x, v.y) < 0.2 || o.wen.includes(p.id)) continue;
          if (!o.wen.length) { // beim ersten Erwischen räumt Opa auf
            d.pc.wins = d.pc.wins.filter((w) => w.dlg); d.pc.menu = null; d.pc.grab = null; this.layers = null;
            OS.log(d.pc, 'Opa hat den Zeiger allein wandern sehen und alles zugemacht.');
            Object.assign(d.z, { x: 512, y: 330, vx: 0, vy: 0, prog: 0 });
          }
          o.wen.push(p.id); d.erwischt[p.id] = (d.erwischt[p.id] || 0) + 1; if (d.stats[p.id]) d.stats[p.id].erwischt++;
          this.emit(null, { type: 'ton', n: 'erwischt' }); neu = true;
        }
      }
    }
    return neu;
  }

  // Aufträge abhaken. true = jemandes Stand hat sich geändert
  pruefeAuftraege() {
    const d = this.d, ist = (m) => m && !m.fertig && Object.hasOwn(d.pc.flags, m.done);
    let neu = false;
    for (const [id, a] of Object.entries(d.auftrag)) for (const m of [a.haupt, a.neben]) if (ist(m)) { m.fertig = true; neu = true; this.emit(id, { type: 'geschafft', text: m.text }); }
    for (const m of d.gruppe) if (ist(m)) {
      m.fertig = true; neu = true;
      for (const p of this.players) if (!d.lager || d.lager[p.id] === m.lager) this.emit(p.id, { type: 'geschafft', text: m.text });
      if (this.settings.modus === 'koop' && this.deadline) this.arm(this.deadline - this.now() + (d.gruppe.length > 6 ? 3000 : 6000)); // Zeitbonus, bei der langen Liste kleiner
    }
    if (neu && d.gruppe.length && !d.lager && d.gruppe.every((m) => m.fertig) && this.settings.modus !== 'frei') this.weiter();
    return neu;
  }

  // ---------- Wertung ----------
  werte() {
    const d = this.d, modus = this.settings.modus, art = this.modus.raten;
    const w = { posten: Object.fromEntries(this.players.map((p) => [p.id, []])), fazit: '', entlarvt: {} };
    const gib = (id, text, punkte) => { if (punkte && w.posten[id]) w.posten[id].push([text, punkte]); };
    const andere = this.players.length - 1;
    if (art === 'auftrag') {
      for (const p of this.players) {
        const a = d.auftrag[p.id]; if (!a) continue;
        if (a.haupt?.fertig) gib(p.id, 'Auftrag geschafft', 300);
        if (a.neben?.fertig) gib(p.id, 'Nebenbei erledigt', 100);
        d.stats[p.id].geschafft += (a.haupt?.fertig ? 2 : 0) + (a.neben?.fertig ? 1 : 0);
        const karte = d.karten.find((k) => k.wer === p.id);
        w.entlarvt[p.id] = this.players.filter((q) => q.id !== p.id && karte && d.tipps[q.id]?.[karte.id] === p.id).map((q) => q.id);
        const richtig = d.karten.filter((k) => k.wer !== p.id && d.tipps[p.id]?.[k.id] === k.wer).length;
        gib(p.id, `${richtig}-mal richtig geraten`, richtig * 100); d.stats[p.id].treffer += richtig;
        if (a.haupt?.fertig && w.entlarvt[p.id].length * 2 < andere) { gib(p.id, 'Unerkannt geblieben', 150); }
        d.stats[p.id].tarn += andere - w.entlarvt[p.id].length;
        // ein Tag bei Opa endet nie im Minus
        gib(p.id, `${d.erwischt[p.id]}-mal von Opa erwischt`, -Math.min((d.erwischt[p.id] || 0) * ERWISCHT, w.posten[p.id].reduce((s, [, k]) => s + k, 0)));
      }
      const n = Object.values(d.auftrag).filter((a) => a.haupt?.fertig).length;
      w.fazit = n ? `${n} von ${Object.keys(d.auftrag).length} geheimen Aufträgen sind geglückt.` : 'Kein einziger geheimer Auftrag ist geglückt. Opas PC hat gewonnen.';
    } else if (modus === 'lager') {
      const summe = (l) => d.gruppe.filter((m) => m.lager === l && m.fertig).reduce((a, m) => a + m.level, 0), e = summe('enkel'), h = summe('halunke');
      const sieger = e === h ? null : e > h ? 'enkel' : 'halunke';
      w.fazit = sieger === 'enkel' ? 'Die Enkel haben Opas PC gerettet.' : sieger ? 'Die Halunken haben Opas PC ruiniert.' : 'Unentschieden. Opas PC läuft noch, aber er riecht komisch.';
      for (const p of this.players) {
        const l = d.lager[p.id], n = d.gruppe.filter((m) => m.lager === l && m.fertig).length;
        gib(p.id, `${n}-mal Auftrag der eigenen Seite`, n * 75); d.stats[p.id].geschafft += n;
        if (sieger === l) gib(p.id, 'Eure Seite gewinnt', 200);
        const richtig = this.players.filter((q) => q.id !== p.id && d.tipps[p.id]?.[q.id] === d.lager[q.id]).length;
        gib(p.id, `${richtig}-mal richtig geraten`, richtig * 50); d.stats[p.id].treffer += richtig;
        w.entlarvt[p.id] = this.players.filter((q) => d.tipps[q.id]?.[p.id] === l).map((q) => q.id);
        if (w.entlarvt[p.id].length * 2 < andere) gib(p.id, 'Unerkannt geblieben', 100);
        d.stats[p.id].tarn += andere - w.entlarvt[p.id].length;
      }
    } else if (modus === 'maulwurf') {
      const n = d.gruppe.filter((m) => m.fertig).length, offen = d.gruppe.length - n, mw = d.maulwurf;
      const richtig = this.players.filter((p) => p.id !== mw && d.tipps[p.id]?.maulwurf === mw).map((p) => p.id);
      w.entlarvt[mw] = richtig;
      for (const p of this.players) {
        if (p.id === mw) {
          // Je geschaffter Aufgabe zählen bis zu zwei verhinderte. Geht gar nichts, war das kein Kunststück.
          const zaehlt = Math.min(offen, n * 2, 4); gib(p.id, `${zaehlt}-mal erfolgreich sabotiert`, zaehlt * 100);
          if (d.auftrag[mw]?.haupt?.fertig) { gib(p.id, 'Eigener Auftrag geschafft', 200); d.stats[mw].geschafft += 2; }
          if (richtig.length * 2 < andere) gib(p.id, 'Unerkannt geblieben', 250);
          d.stats[p.id].tarn += andere - richtig.length;
        } else {
          gib(p.id, `${n}-mal gemeinsam erledigt`, n * 75); d.stats[p.id].geschafft += n;
          if (richtig.includes(p.id)) { gib(p.id, 'Maulwurf gefunden', 200); d.stats[p.id].treffer += 2; }
        }
      }
      w.fazit = `${this.player(mw)?.name || 'Jemand'} war der Maulwurf. ${n ? `${n} von ${d.gruppe.length} Aufgaben habt ihr trotzdem geschafft.` : 'Von euren Aufgaben ist keine einzige geschafft.'}`;
    } else {
      const n = d.gruppe.filter((m) => m.fertig).length;
      if (modus === 'koop') for (const p of this.players) { gib(p.id, `${n}-mal gemeinsam erledigt`, n * 100); if (n === d.gruppe.length) gib(p.id, 'Alles geschafft', 200); d.stats[p.id].geschafft += n; }
      w.fazit = n === d.gruppe.length ? 'Alles geschafft! Opa fragt sich, wer hier aufgeräumt hat.' : n ? `${n} von ${d.gruppe.length} Aufgaben geschafft.` : 'Nichts geschafft. Aber der Zeiger war viel unterwegs.';
    }
    w.plus = Object.fromEntries(this.players.map((p) => [p.id, w.posten[p.id].reduce((a, [, n]) => a + n, 0)]));
    for (const p of this.players) p.score += w.plus[p.id];
    d.wertung = w;
  }

  // ---------- Ansicht ----------
  view(id, role) {
    const d = this.d, out = { minPlayers: this.modus.min, runden: this.runden, fertig: !!d.fertig[id] };
    if (this.phase === 'lobby') return out;
    out.tag = d.pc.day;
    // eigene Aufträge; die der anderen erst in der Auflösung
    // prog: wo es losgeht. Steht nur bei Aufträgen, die diese Person kennen darf
    const kurz = (m) => m && { id: m.id, text: m.text, level: m.level, fertig: !!m.fertig, prog: m.prog };
    if (role === 'player') {
      const a = d.auftrag[id];
      out.auftrag = a ? { haupt: kurz(a.haupt), neben: kurz(a.neben) } : null;
      if (d.lager) out.lager = d.lager[id];
      if (d.maulwurf) out.maulwurf = d.maulwurf === id;
    }
    // Listen, die alle kennen dürfen. Im Lagermodus nur die der eigenen Seite.
    if (d.gruppe.length && (!d.lager || role === 'player')) out.gruppe = d.gruppe.filter((m) => !d.lager || m.lager === d.lager[id]).map(kurz);
    if (['hochfahren', 'zerren', 'herunterfahren'].includes(this.phase)) {
      out.pc = OS.visible(d.pc); out.z = { x: Math.round(d.z.x), y: Math.round(d.z.y) };
      out.achsen = d.achsen; out.opa = d.opa; out.erwischt = d.erwischt;
      out.stoer = d.stoer && { k: d.stoer.k, wer: d.stoer.wer };
      out.blick = d.blickBis > d.t;
      if (this.modus.ruck && this.players.length > 1) { // Sekunden, bis der eigene Ruck geladen ist. Wer ruckt, erfährt nur die Person selbst
        out.ruck = d.ruck ? { ich: d.ruck.wer === id, noch: r2(Math.max(0, d.ruck.bis - d.t)) } : null;
        if (role === 'player') out.ruckIn = r2(Math.max(0, Math.max(d.ruckAb[id] ?? RUCK.erst, d.ruckFrei) - d.t));
      }
    }
    if (['verlauf', 'raten', 'aufloesung'].includes(this.phase)) { out.verlauf = d.tage.at(-1); out.ab = d.ab; out.pause = d.pause; }
    if (this.phase === 'raten' && role === 'player') {
      out.karten = d.karten.filter((k) => k.wer !== id).map((k) => ({ id: k.id, text: k.text }));
      out.tipps = d.tipps[id] || {};
    }
    if (this.phase === 'aufloesung' || this.phase === 'end') {
      out.wertung = d.wertung;
      out.alle = this.players.map((p) => ({ id: p.id, haupt: kurz(d.auftrag[p.id]?.haupt), neben: kurz(d.auftrag[p.id]?.neben), lager: d.lager?.[p.id], maulwurf: d.maulwurf === p.id }));
      if (d.gruppe.length) out.gruppe = d.gruppe.map((m) => ({ ...kurz(m), lager: m.lager }));
      out.tippsAlle = d.tipps; out.kartenAlle = d.karten;
    }
    if (this.phase === 'end') { out.tage = d.tage; out.titel = titel(this.players, d.stats, this.settings.modus); }
    return out;
  }
}
