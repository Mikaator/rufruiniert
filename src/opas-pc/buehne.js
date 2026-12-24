// Opas Haus als Bühne: Figuren, Wege, Sprechblasen und Abschnitte für die beiden 3D-Spiele
// („Ab zum Kuchen!“ in kuchen.js, „Opa hat genuschelt“ in genuschelt.js). Regeln: docs/opas-geburtstag.md
import { shuffle, pick, isTvId } from '../party.js';
import { OpasTelefon } from './anruf.js';
import { STATIONEN, TEMPO, frei, weg, laenge, raumVon } from '../../public/opas-pc/haus/karte.js';
import { NAMEN } from '../../public/opas-pc/haus/texte.js';

const TAKT = 100;
export const r2 = (n) => Math.round(n * 100) / 100;
export const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const winkel = (a, b) => (Math.round(Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI) + 360) % 360;

// Plätze an den Stationen: der erste ist der richtige, die anderen weichen aus
const PLAETZE = {};
export function plaetze(s) {
  if (PLAETZE[s]) return PLAETZE[s];
  const q = STATIONEN[s], out = [[q.x, q.z]];
  for (const r of [0.65, 1.1]) for (let w = 0; w < 360; w += 45) {
    const x = r2(q.x + r * Math.sin(w * Math.PI / 180)), z = r2(q.z + r * Math.cos(w * Math.PI / 180));
    if (raumVon(x, z) === q.raum && [0.34, 0.67, 1].every((k) => frei(q.x + (x - q.x) * k, q.z + (z - q.z) * k)) && out.every((p) => abstand(p, [x, z]) > 0.5)) out.push([x, z]);
  }
  return (PLAETZE[s] = out);
}
const WEGE = new Map(); // eine Wegsuche kostet rund 1 ms
function wegVon(a, b) {
  const k = `${r2(a[0])},${r2(a[1])},${r2(b[0])},${r2(b[1])}`; let w = WEGE.get(k);
  if (!w) { w = weg(a[0], a[1], b[0], b[1]); if (WEGE.size > 1500) WEGE.clear(); WEGE.set(k, w); }
  return w.map((p) => [...p]);
}

export class OpasBuehne extends OpasTelefon {
  // Unterklassen: spielName (Modus), neuesSpiel(), hausTick(t), abschnittEnde(name)
  get imHaus() { return this.settings.modus === 'haus' || this.settings.modus === 'hauskoop'; }
  get h() { return this.d.buehne; }
  defaults() { return { ...super.defaults(), buehne: null }; }
  applySettings(p) { super.applySettings(p); if (p.modus === 'haus' || p.modus === 'hauskoop') this.settings.modus = p.modus; }
  onResume() {
    if (!this.imHaus) return super.onResume();
    if (this.phase === 'lobby') return;
    // Räume aus der Zeit vor 3.3 spielten ein anderes Spiel: zurück in die Lobby, alle bleiben
    if (this.h?.modus !== this.settings.modus) return this.reset();
    if (this.phase === 'haus') this.starteHaus();
  }
  setPhase(phase, seconds = 0) { super.setPhase(phase, seconds); if (phase === 'haus') this.starteHaus(); else if (this.imHaus) this.haltAn(); }
  starteHaus() { this.haltAn(); this.vor = {}; this.rate = {}; this.stop = this.ticker(TAKT, () => this.hausTakt()); }
  hausTakt() {
    if (this.phase !== 'haus') return;
    const t = this.now(), h = this.h;
    for (const [f, v] of Object.entries(this.vor)) { // Vorgemerktes, sobald die Figur angekommen ist
      const q = h.fig[f]; if (!q) delete this.vor[f]; else if (!this.laeuft(q)) { delete this.vor[f]; v(q); }
    }
    this.hausTick(t);
    if (this.phase === 'haus' && h.bis && t >= h.bis) { h.bis = 0; this.abschnittEnde(h.teil); }
  }
  // Ein Abschnitt der Runde. Die Ansicht bleibt stehen, deshalb ist das keine eigene Phase
  abschnitt(name, sek) { const t = this.now(); Object.assign(this.h, { teil: name, seit: t, bis: sek ? t + sek * 1000 : 0 }); this.vor = {}; this.d.fertig = {}; this.onChange(); }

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
  da() { return this.players.filter((p) => p.connected); }
  dabei(id) { return !!this.h?.wer[id]; }
  bereit() { const l = this.da().filter((p) => this.dabei(p.id)); return l.length > 0 && l.every((p) => this.d.fertig[p.id]); }
  // höchstens 12 Nachrichten pro Sekunde und Person
  zuViel(id) { const t = this.now(), r = (this.rate[id] ||= { ab: t, n: 0 }); if (t - r.ab > 1000) { r.ab = t; r.n = 0; } return ++r.n > 12; }

  // ---------- Figuren ----------
  stelle(f, [x, z], blick = 0) {
    this.h.fig[f.id] = { ...f, von: [r2(x), r2(z)], weg: [], t: this.now(), ende: 0, ziel: null, blick, tut: null, traegt: f.traegt || null };
    return this.h.fig[f.id];
  }
  opa(p, blick = 0) { return this.stelle({ id: 'opa', art: 'opa', name: 'Opa Heinz', aussehen: 80 }, p, blick); }
  mensch(pid, id, p, blick = 0) {
    const q = this.player(pid); this.h.wer[pid] = id;
    return this.stelle({ id, art: 'familie', pid, name: q.name, farbe: q.color, avatar: q.avatar, aussehen: this.h.kleider[pid] ??= Math.floor(this.rand() * 1e6) }, p, blick);
  }
  gastName(w) { const h = this.h, l = NAMEN[w].filter((n) => !h.namen.includes(n)), n = pick(l.length ? l : NAMEN[w], this.rand); h.namen.push(n); return n; }
  pos(f, t = this.now()) {
    if (!f.weg.length || t >= f.ende) return f.weg.length ? f.weg.at(-1) : f.von;
    let rest = Math.max(0, t - f.t) / 1000 * (f.tempo || TEMPO), [x, z] = f.von;
    for (const [a, b] of f.weg) { const l = Math.hypot(a - x, b - z); if (rest <= l) return l ? [x + (a - x) * rest / l, z + (b - z) * rest / l] : [a, b]; rest -= l; x = a; z = b; }
    return [x, z];
  }
  laeuft(f) { return this.now() < f.ende; }
  steht(f) { return f.weg.length ? f.weg.at(-1) : f.von; } // hier steht sie oder will sie hin
  besetzt(p, ich, eng = 0.5) { return Object.values(this.h.fig).some((f) => f.id !== ich && abstand(this.steht(f), p) < eng); }
  platz(s, ich) { const l = plaetze(s); return l.find((p) => !this.besetzt(p, ich)) || pick(l.slice(1), this.rand); }
  // Freier Platz neben einer anderen Figur
  neben(z, ich, r = 0.85) {
    const [x, y] = this.steht(z), von = this.pos(this.h.fig[ich]), l = [];
    for (let w = 0; w < 360; w += 45) { const p = [r2(x + r * Math.sin(w * Math.PI / 180)), r2(y + r * Math.cos(w * Math.PI / 180))]; if (raumVon(...p) === raumVon(x, y) && frei(...p) && !this.besetzt(p, ich, 0.4)) l.push(p); }
    return l.sort((a, b) => abstand(a, von) - abstand(b, von))[0] || [x, y];
  }
  geh(f, ziel, blick = null) {
    const von = this.pos(f), w = abstand(von, ziel) < 0.05 ? [] : wegVon(von, ziel), t = this.now(), e = w.at(-1) || von;
    f.von = [r2(von[0]), r2(von[1])]; f.weg = w; f.t = t; f.ende = t + Math.round(laenge(von[0], von[1], w) / (f.tempo || TEMPO) * 1000); f.tut = null;
    f.blick = Array.isArray(blick) ? winkel(e, blick) : blick ?? (w.length ? winkel(w.at(-2) || von, e) : f.blick);
    this.emit(null, { type: 'geh', f: f.id, von: f.von, weg: w, t, blick: f.blick });
  }
  halt(f, blick = f.blick) {
    const p = this.pos(f); f.von = [r2(p[0]), r2(p[1])]; f.weg = []; f.t = this.now(); f.ende = 0; f.blick = blick;
    this.emit(null, { type: 'geh', f: f.id, von: f.von, weg: [], t: f.t, blick });
  }
  zeigFig(f) {
    const o = { id: f.id, art: f.art };
    if (f.art === 'familie') Object.assign(o, { pid: f.pid, farbe: f.farbe, avatar: f.avatar });
    if (f.tempo) o.tempo = f.tempo;
    return Object.assign(o, { name: f.name, aussehen: f.aussehen, von: f.von, weg: f.weg, t: f.t, blick: f.blick, tut: f.tut, traegt: f.traegt });
  }
  setz(f, neu) { if (Object.keys(neu).every((k) => f[k] === neu[k])) return; Object.assign(f, neu); this.emit(null, { type: 'fig', f: this.zeigFig(f) }); }
  sprich(f, text) { if (f) this.emit(null, { type: 'sag', f: f.id, text }); }
  melde(text, art = 'info', wem = null) { this.emit(wem, { type: 'meldung', text, art }); }
  klang(n, wem = null) { this.emit(wem, { type: 'ton', n }); }
  mische(l) { return shuffle([...l], this.rand); }
  wahl(l) { return pick(l, this.rand); }
  grund() { return { modus: this.settings.modus, fig: {}, wer: {}, warten: [], kleider: {}, namen: [], teil: '', seit: 0, bis: 0, stats: {} }; }
  sicht(id) { const h = this.h; return { figuren: Object.values(h.fig).map((f) => this.zeigFig(f)), ich: h.wer[id] || null, teil: h.teil, seit: h.seit, bis: h.bis }; }
}
