// „Betrüger am Telefon“: Jeder Senior hat einen eigenen PC mit normaler Maus. Ein Anrufer will drei Dinge von ihm,
// zwei sind harmlos, eins ist die Falle. Baut auf OpasPC auf, alle anderen Modi bleiben unberührt.
import { clean, shuffle, pick } from '../party.js';
import { OpasPC, OS } from './game.js';
import { topf, ziehe } from './missionen.js';
import { ANRUF, tageFuer, ALLE_MODI, SPIELE } from '../../public/opas-pc/system/modi.js';

const TAKT = 100, r2 = (n) => Math.round(n * 100) / 100;
const MAX_BAND = 140;          // so viele Zeilen merkt sich ein Gespräch
const WEG_NACH = 25;           // Sekunden ohne Verbindung, dann endet das Gespräch
// Braucht einen Rechtsklick, Kartenglück oder langes Warten: am Telefon kaum zu erklären
const NICHT = /^(sys-ordnung|sys-ordner|karten-|minen-|defrag-fertig)/;
const FIRMA = ['Direktor Schnitzel', 'Frau Dr. Keks', 'Inspektor Gurke', 'Herr von und zu Toast', 'Kapitän Kabel', 'Fräulein Pudding', 'Oberrat Socke', 'Professor Knödel'];
const SENIOREN = ['Opa Heinz', 'Oma Gerda', 'Opa Willi', 'Oma Trude', 'Opa Kurt', 'Oma Hilde', 'Opa Egon', 'Oma Erna'];
// Wie verdächtig klingt eine Bitte? Die drei Bitten eines Anrufs kommen immer aus derselben Gruppe, sonst verrät der Text die Falle.
export const KLANG = [
  /* Alltag */ `mail-kettebruch mail-retten mail-schwiegermutter-nein bank-sparen datei-gedicht musik-aus musik-endlos brief-gerda brief-tanz brief-radiweg malen-wisch viren-pruefung modem-an
    modem-streicheln system-voll system-stumm kal-wecker kal-schlaf kal-arzt ahnen-krause druck-abbruch install-auswurf rechner-rouladen sys-vorlesen sys-zettelweg sys-staub sys-aus sys-neu`,
  /* Unfug */ `mail-schwiegermutter netz-fuss netz-heinz netz-kommentar netz-schummel foto-fuss-hintergrund foto-bart foto-kopf klatsch-auflegen klatsch-lieb klatsch-pfarrer musik-krause musik-schnarchen brief-comic
    malen-schwarz modem-aus system-latein system-1974 system-krause system-wurst kegel-waldi kegel-kaiser ahnen-adel druck-99 druck-stau druck-schreien install-abbruch sys-hilferuf sys-buchstabe sys-frueher sys-zukunft
    datei-name haus-geheim`,
  /* Tut weh */ `mail-alleweg mail-kette mail-frikadellen foto-alleweg foto-gerdaweg datei-testament kal-hochzeit kal-alles haus-null haus-streichen haus-likoer klatsch-tot klatsch-sperren ahnen-heinz ahnen-rudi netz-rouladen
    sys-garantie system-werk brief-amt brief-zerreissen bank-frieden bank-dispoweg kegel-krause kegel-freibier malen-museum defrag-chaos`,
  /* Klingt nach Betrug */ `mail-prinz bank-pluendern bank-dispo bank-boot datei-passwort viren-loeschen viren-frei system-gast netz-orgel netz-alpaka netz-maeher netz-vase defrag-format kegel-klauen`,
].map((l) => l.split(/\s+/).filter(Boolean));
// Auf „Warum?“ stottert der Anrufer bei der Falle meistens, bei Harmlosem selten. Einmal darf er bei Harmlosem absichtlich stottern.
export const STOTTERN = { falle: 0.8, harmlos: 0.2 };
const ANTWORT = {
  stottert: ['Ä-äh, das ist, ähm, wegen der Vorschrift!', 'W-warum? Also, äh, weil, nun ja, darum!', 'Oh, ähm, da muss ich, hust, kurz im Handbuch …', 'D-das ist, äh, ganz, ganz normal. Glaube ich.'],
  ruhig: ['Das ist reine Routine, das machen heute alle.', 'Das steht so auf meinem Zettel, Punkt vier.', 'Damit Ihr Computer wieder gut schläft.', 'Weil heute Dienstag ist. Dienstags machen wir das immer.'],
};
export const PUNKTE = { harmlos: 100, reinfall: -150, erkannt: 100, provision: 75, beuteMax: 300, beuteMin: 150, getaeuscht: 50,
  helfer: 100, wette: 40 }; // helfer: für beide, wenn die Fernhilfe etwas Harmloses erledigt

const zahl = (v) => typeof v === 'number' && Number.isFinite(v);

export class OpasTelefon extends OpasPC {
  get amTelefon() { return this.settings.modus === 'anruf'; }
  defaults() { return { ...super.defaults(), calls: [], dran: {}, seite: 0, tstats: {}, namen: { a: [], s: [] } }; }
  defaultSettings() { return { ...super.defaultSettings(), modus: 'anruf', dauer: 120, durch: 1 }; }
  get modus() { return ALLE_MODI[this.settings.modus]; }
  applySettings(p) { super.applySettings(p); if (typeof p.modus === 'string' && Object.hasOwn(SPIELE, p.modus)) this.settings.modus = p.modus; if ([1, 2].includes(p.durch)) this.settings.durch = p.durch; }
  get runden() { return this.amTelefon ? tageFuer(this.d.start || this.players.length, this.settings.durch) : super.runden; }

  // ---------- Phasen ----------
  setPhase(phase, seconds = 0) { super.setPhase(phase, seconds); if (phase === 'telefon') this.starteTelefon(); }
  onResume() { if (this.phase === 'telefon') this.starteTelefon(); else super.onResume(); }
  starteTelefon() {
    this.haltAn(); this.last = this.now(); this.neu = {}; this.gesichert = this.now(); this.offen = false;
    this.stop = this.ticker(TAKT, () => {
      const jetzt = this.now(), dt = Math.max(0.02, Math.min(0.5, (jetzt - this.last) / 1000)); this.last = jetzt;
      this.telefonTakt(dt);
    });
  }

  onStart() {
    if (!this.amTelefon) return super.onStart();
    if (this.players.length < 2) throw new Error('Zum Telefonieren braucht ihr mindestens zwei Leute.');
    this.d.start = this.players.length;
    this.telefonTag();
  }

  telefonTag() {
    const d = this.d; this.round++;
    for (const p of this.players) { d.dran[p.id] ??= 0; d.tstats[p.id] ??= { beute: 0, reinfall: 0, erkannt: 0, harmlos: 0, worte: 0, zurueck: 0, fern: 0, aufgelegt: 0 }; }
    // Wer am seltensten angerufen hat, ist dran. Bei ungerader Zahl betreut ein Anrufer zwei Senioren.
    const folge = shuffle(this.players.map((p) => p.id), this.rand).sort((a, b) => d.dran[a] - d.dran[b]);
    const n = Math.floor(folge.length / 2), anrufer = folge.slice(0, n), senioren = shuffle(folge.slice(n), this.rand);
    anrufer.forEach((id) => { d.dran[id]++; });
    const an = shuffle(FIRMA, this.rand), sn = shuffle(SENIOREN, this.rand);
    const alle = topf(OS.missions(), this.settings.familie, 3).filter((m) => m.level <= 2 && !NICHT.test(m.id));
    d.calls = senioren.map((senior, i) => {
      const doppelt = senioren.length > n && (i === 0 || i === n), auftraege = this.dreiBitten(alle);
      d.benutzt.push(...auftraege.map((m) => m.id));
      const pc = OS.fresh({ rand: this.rand, round: this.round + i, family: this.settings.familie, pannen: false });
      pc.sys.online = !auftraege.some((m) => m.id === 'modem-an');
      return { id: `c${i}`, senior, anrufer: anrufer[i % n], doppelt, als: an[i % n], sname: sn[i], pc, z: { x: 512, y: 330 },
        auftraege: auftraege.map((m) => ({ id: m.id, text: m.text, done: m.done, prog: m.prog, level: m.level })), falle: null,
        band: [], blasen: ANRUF.blasen, fern: null, fernNr: 0, frage: false, zurueck: null, zurueckWeg: false, sauber: [], bitten: [], warum: {}, bohrt: null, blufft: false, hand: 's', geholfen: 0, wetten: {}, ende: null, tipp: null, weg: 0 };
    });
    d.fertig = {}; d.wertung = null; d.seite = 0;
    this.setPhase('dienst', 35);
  }

  dreiBitten(alle) {
    const { benutzt } = this.d, los = KLANG.map((g) => { const l = alle.filter((m) => g.includes(m.id)); return { l, w: (0.2 + l.filter((m) => !benutzt.includes(m.id)).length) * this.rand() }; }).sort((a, b) => b.w - a.w);
    for (const { l } of los) { const drei = ziehe(l, 3, this.rand, { benutzt }); if (drei.length === 3 && drei.filter((m) => benutzt.includes(m.id)).length < 2) return drei; }
    return ziehe(alle, 3, this.rand, { benutzt });
  }

  weiter() {
    if (!this.amTelefon) return super.weiter();
    const d = this.d;
    switch (this.phase) {
      case 'dienst':
        for (const c of d.calls) c.falle ||= pick(c.auftraege, this.rand).id;
        d.fertig = {}; this.setPhase('telefon', this.settings.dauer); break;
      case 'telefon':
        for (const c of d.calls) if (!c.ende) this.beende(c, 'zeit');
        d.fertig = {};
        if (d.calls.some((c) => this.ratet(c))) this.setPhase('verdacht', 25); else this.zumMitschnitt();
        break;
      case 'verdacht': this.zumMitschnitt(); break;
      case 'mitschnitt':
        if (d.seite < d.calls.length - 1) { d.seite++; this.setPhase('mitschnitt', this.mitZeit()); } else this.setPhase('abrechnung');
        break;
      case 'abrechnung': if (this.round < this.runden) this.telefonTag(); else this.setPhase('end'); break;
      default:
    }
  }
  zumMitschnitt() {
    const d = this.d; d.fertig = {};
    for (const c of d.calls) c.pc = null; // wird nicht mehr gebraucht, spart Speicher
    this.rechneAb(); d.seite = 0; this.setPhase('mitschnitt', this.mitZeit());
  }
  mitZeit() { this.d.ab = this.now(); return 5 + this.auszug(this.d.calls[this.d.seite]).length * ANRUF.zeile / 1000 + 10; }
  ratet(c) { return !!c.ende && c.ende.art !== 'falle' && c.ende.art !== 'sauber'; }
  pruefeFertig() {
    if (!this.amTelefon) return super.pruefeFertig();
    if (!['dienst', 'verdacht'].includes(this.phase)) return;
    const da = this.players.filter((p) => p.connected);
    if (da.length && da.every((p) => this.doneFor(p))) this.weiter();
  }
  doneFor(p) {
    if (!this.amTelefon) return super.doneFor(p);
    if (this.phase === 'dienst') return !!this.d.fertig[p.id];
    if (this.phase === 'verdacht') return !this.d.calls.some((c) => c.senior === p.id && this.ratet(c) && !c.tipp);
    return false;
  }

  // ---------- Nachrichten ----------
  onMessage(id, msg) {
    if (!this.amTelefon) return super.onMessage(id, msg);
    const d = this.d;
    if (!this.player(id) || !this.isCurrent(msg.expect)) return false;
    if (msg.t === 'fertig' && this.phase === 'dienst') { d.fertig[id] = msg.an !== false; this.pruefeFertig(); return true; }
    const c = d.calls.find((x) => x.id === msg.c); if (!c) return false;
    const senior = c.senior === id, anrufer = c.anrufer === id;
    if (msg.t === 'wette') return this.wette(c, id, msg.auf);
    if (!senior && !anrufer) return false;
    if (msg.t === 'falle' && anrufer && this.phase === 'dienst') {
      if (!c.auftraege.some((m) => m.id === msg.m)) return false;
      c.falle = msg.m; return true;
    }
    if (msg.t === 'tipp' && senior && this.phase === 'verdacht') {
      if (!this.ratet(c) || !c.auftraege.some((m) => m.id === msg.m && !m.fertig)) return false;
      c.tipp = msg.m; this.pruefeFertig(); return true;
    }
    if (this.phase !== 'telefon' || c.ende) return false;
    switch (msg.t) {
      case 'maus': case 'zieh': return this.maus(c, senior, msg);
      case 'zeig': // Zeiger des Seniors für den Anrufer, flüchtig
        if (!senior || !zahl(msg.x) || !zahl(msg.y)) return false;
        this.setzeZ(c, msg.x, msg.y); this.emit(c.anrufer, { type: 'zeig', c: c.id, x: c.z.x, y: c.z.y }); return false;
      case 'bitte': return anrufer && this.ansagen(c, msg.m);
      case 'sag': return this.sag(c, senior ? 's' : 'a', id, msg.text);
      case 'blase': {
        const text = clean(msg.text, 90);
        if (!anrufer || !text || c.blasen <= 0 || c.zurueck) return false;
        c.blasen--; OS.notify(c.pc, `${c.als}, Firma Krümel & Söhne`, text, this.tio(c)); this.zeile(c, 'b', text); this.zeig(c); return true;
      }
      case 'fernfrage': // Anrufer möchte kurz selbst klicken
        if (!anrufer || c.frage || c.fern || c.fernNr >= ANRUF.fernMax || c.zurueck) return false;
        c.frage = true; this.zu(c, { type: 'ton', n: 'blick' }); return true;
      case 'fern':
        if (!senior || !c.frage) return false;
        c.frage = false;
        if (msg.ja) { c.fernNr++; d.tstats[c.anrufer].fern++; c.fern = { bis: r2(c.pc.t + ANRUF.fern) }; this.zeile(c, 'p', `${c.sname} lässt ${c.als} an die Maus.`); }
        else this.zeile(c, 'p', `${c.sname} lässt niemanden an die Maus.`);
        return true;
      case 'fernweg': if (!senior || !c.fern) return false; c.fern = null; this.zeile(c, 'p', `${c.sname} reißt die Maus wieder an sich.`); return true;
      case 'warum': { // Der Senior bohrt bei einer angesagten Bitte nach
        const m = senior && !c.zurueck && !c.bohrt && this.offeneBitten(c).find((x) => x.id === msg.m);
        if (!m || c.warum?.[m.id] || Object.keys(c.warum || {}).length >= ANRUF.warumMax) return false;
        c.bohrt = { m: m.id, bis: r2(c.pc.t + ANRUF.warum), stottert: this.rand() < STOTTERN[m.id === c.falle ? 'falle' : 'harmlos'] };
        this.zeile(c, 's', `Und warum? „${m.text}“`); return true;
      }
      case 'bluff': // Der Anrufer stottert mit Absicht, obwohl die Bitte harmlos ist
        if (!anrufer || !this.kannBluffen(c)) return false;
        c.blufft = true; c.bohrt.stottert = true; return true;
      case 'zurueck': // bei der echten Firma nachfragen: ein harmloser Auftrag wird bestätigt
        if (!senior || c.zurueck || c.zurueckWeg || c.bohrt) return false;
        c.zurueckWeg = true; c.frage = false; c.fern = null; c.zurueck = { bis: r2(c.pc.t + ANRUF.zurueck) }; d.tstats[id].zurueck++;
        this.zeile(c, 'p', `${c.sname} ruft bei der echten Firma an.`); this.zu(c, { type: 'ton', n: 'modem' }); return true;
      case 'auflegen': if (!senior || c.pc.t < ANRUF.auflegenAb) return false; d.tstats[id].aufgelegt++; this.beende(c, 'aufgelegt'); return true;
      default: return false;
    }
  }
  // Alte gespeicherte Gespräche kennen bitten, warum, bohrt, blufft, wetten, hand und geholfen noch nicht
  offeneBitten(c) { return (c.bitten || []).map((id) => c.auftraege.find((m) => m.id === id)).filter((m) => m && !m.fertig); }
  ansagen(c, id) { // steht danach auf dem Zettel des Seniors
    const m = c.auftraege.find((x) => x.id === id);
    if (!m || m.fertig || c.zurueck || c.bitten?.includes(id)) return false;
    (c.bitten ||= []).push(id); this.zeile(c, 'w', m.text); return true;
  }
  kannBluffen(c) { return !!c.bohrt && !c.bohrt.stottert && !c.blufft && c.bohrt.m !== c.falle; }
  antworte(c) {
    const { m, stottert } = c.bohrt, art = stottert ? 'stottert' : 'ruhig'; c.bohrt = null; (c.warum ||= {})[m] = art;
    this.zeile(c, 'a', pick(ANTWORT[art], this.rand));
  }
  // Wer fertig telefoniert hat, wettet auf ein anderes Gespräch. Eine Wette je Gespräch, sie bleibt geheim und gilt.
  wetteOffen(c, id) { return !c.ende && c.senior !== id && c.anrufer !== id && !c.wetten?.[id] && this.hoert(id) && this.settings.dauer - c.pc.t > ANRUF.wettSchluss; }
  wette(c, id, auf) {
    if (this.phase !== 'telefon' || !['falle', 'durch'].includes(auf) || !this.wetteOffen(c, id)) return false;
    (c.wetten ||= {})[id] = auf; return true;
  }
  setzeZ(c, x, y) { c.z = { x: Math.round(Math.max(0, Math.min(1023, x))), y: Math.round(Math.max(0, Math.min(767, y))) }; }

  // Klick oder Fenster verschieben. Der Senior darf immer, der Anrufer nur während der Fernhilfe.
  maus(c, senior, m) {
    if (!zahl(m.x) || !zahl(m.y) || (!senior && !c.fern) || c.pc.screen || c.pc.busy) return false;
    const pc = c.pc, io = this.tio(c); this.setzeZ(c, m.x, m.y); c.hand = senior ? 's' : 'a';
    const h = OS.hit(OS.layout(pc), c.z.x, c.z.y);
    if (m.t === 'zieh') {
      if (h?.t !== 'title' || !zahl(m.x2) || !zahl(m.y2)) return false;
      OS.click(pc, h, io, c.z); this.setzeZ(c, m.x2, m.y2); OS.release(pc, c.z.x, c.z.y);
    } else if (h && (h.t !== 'desk' || pc.menu)) { OS.click(pc, h, io, c.z); pc.grab = null; }
    this.zu(c, { type: 'klick', c: c.id, x: c.z.x, y: c.z.y });
    this.nachPC(c); this.zeig(c);
    return !!c.ende;
  }
  sag(c, k, id, roh) {
    const text = clean(roh, 160), jetzt = this.now(); this.neu ||= {};
    if (!text || c.zurueck || jetzt - (this.neu[id] || 0) < 350) return false;
    this.neu[id] = jetzt; this.d.tstats[id].worte += text.split(' ').length;
    this.zeile(c, k, text); return false;
  }
  zeile(c, k, text) {
    const z = { n: (c.band.at(-1)?.n ?? 0) + 1, k, text };
    c.band.push(z); if (c.band.length > MAX_BAND) c.band.shift();
    this.offen = true;
    if (k !== 'v') this.zu(c, { type: 'zeile', c: c.id, z });
  }
  // an beide Beteiligten und an alle, die gerade mithören
  hoerer(c) { return [...new Set([c.senior, c.anrufer, ...this.players.filter((p) => this.hoert(p.id)).map((p) => p.id)])]; }
  hoert(id) { const meine = this.d.calls.filter((c) => c.senior === id || c.anrufer === id); return meine.length > 0 && meine.every((c) => c.ende); }
  zu(c, payload) { for (const id of this.hoerer(c)) this.emit(id, payload); }
  zeig(c) { this.offen = true; this.zu(c, { type: 'pc', c: c.id, pc: OS.visible(c.pc) }); }
  tio(c) { return { rand: this.rand, moving: true, sound: (n) => this.zu(c, { type: 'ton', n }), error: (id, err) => { this.fehler?.(id, err); console.error(`Opas PC, Programm ${id}:`, err?.message); } }; }

  // Verlauf mitschneiden und prüfen, ob ein Auftrag erfüllt ist
  nachPC(c) {
    const l = c.pc.log.at(-1);
    if (l && c.logZuletzt !== `${l.m}|${l.text}`) { c.logZuletzt = `${l.m}|${l.text}`; this.zeile(c, 'v', l.text); }
    for (const m of c.auftraege) {
      if (m.fertig || !Object.hasOwn(c.pc.flags, m.done)) continue;
      m.fertig = true; m.um = c.pc.t;
      if (c.hand === 'a' && m.id !== c.falle) c.geholfen = (c.geholfen || 0) + 1;
      if (m.id === c.falle) { this.beende(c, 'falle'); return true; }
      this.zeile(c, 'h', m.text); this.zu(c, { type: 'geschafft', c: c.id, text: m.text });
    }
    if (c.auftraege.every((m) => m.fertig || m.id === c.falle)) { this.beende(c, 'sauber'); return true; }
    return false;
  }
  beende(c, art) {
    c.ende = { art, t: r2(c.pc.t), ...(art === 'falle' && c.hand === 'a' ? { fern: true } : {}) }; c.fern = null; c.frage = false; c.zurueck = null; c.bohrt = null;
    this.zeile(c, 'p', { falle: 'Klack. Die Falle ist zugeschnappt!', sauber: 'Alles Harmlose ist erledigt, die Falle liegt frei. Aufgelegt!', aufgelegt: `${c.sname} hat aufgelegt.`, zeit: 'Das Telefonat ist zu Ende.', getrennt: 'Die Leitung ist tot.' }[art]);
    this.zu(c, { type: 'ton', n: art === 'falle' ? 'erwischt' : art === 'sauber' ? 'tada' : 'aus' });
  }

  telefonTakt(dt) {
    if (this.phase !== 'telefon') return;
    let voll = false;
    for (const c of this.d.calls) {
      if (c.ende) continue;
      const da = this.player(c.senior)?.connected && this.player(c.anrufer)?.connected;
      c.weg = da ? 0 : r2(c.weg + dt);
      const wach = OS.step(c.pc, dt, this.tio(c));
      if (this.nachPC(c)) voll = true;
      if (wach) this.zeig(c);
      if (c.ende) continue;
      if (c.fern && c.pc.t >= c.fern.bis) { c.fern = null; voll = true; }
      if (c.bohrt && c.pc.t >= c.bohrt.bis) { this.antworte(c); voll = true; }
      if (c.zurueck && c.pc.t >= c.zurueck.bis) {
        c.zurueck = null; voll = true;
        const frei = c.auftraege.filter((m) => !m.fertig && m.id !== c.falle), m = frei.length ? pick(frei, this.rand) : null;
        if (m) { c.sauber.push(m.id); this.emit(c.senior, { type: 'ton', n: 'ding' }); }
      }
      if (c.weg > WEG_NACH) { this.beende(c, 'getrennt'); voll = true; }
    }
    if (this.d.calls.every((c) => c.ende)) {
      this.d.schluss ||= this.now();
      if (this.now() - this.d.schluss > 3500) { this.d.schluss = 0; this.weiter(); this.onChange(); return; }
    } else this.d.schluss = 0;
    // Zuschauer, TV und Speicher bekommen spätestens alle zwei Sekunden den vollen Stand
    if (voll || (this.offen && this.now() - this.gesichert > 2000)) { this.offen = false; this.gesichert = this.now(); this.onChange(); }
  }

  // ---------- Abrechnung ----------
  rechneAb() {
    const d = this.d, posten = Object.fromEntries(this.players.map((p) => [p.id, []])), gib = (id, text, n) => { if (n) posten[id]?.push([text, n]); };
    for (const c of d.calls) {
      const h = c.auftraege.filter((m) => m.fertig && m.id !== c.falle).length, s = d.tstats[c.senior], a = d.tstats[c.anrufer], teil = c.doppelt ? 0.5 : 1;
      gib(c.senior, `${h}-mal Harmloses erledigt`, h * PUNKTE.harmlos); s.harmlos += h;
      gib(c.anrufer, `${h}-mal Provision von ${c.sname}`, Math.round(h * PUNKTE.provision * teil));
      gib(c.senior, 'Fernhilfe hat wirklich geholfen', c.geholfen ? PUNKTE.helfer : 0);
      gib(c.anrufer, `${c.sname} wirklich geholfen`, c.geholfen ? Math.round(PUNKTE.helfer * teil) : 0);
      if (c.ende.art !== 'getrennt') for (const [id, auf] of Object.entries(c.wetten || {})) if ((auf === 'falle') === (c.ende.art === 'falle')) gib(id, `Wette auf ${c.sname} gewonnen`, PUNKTE.wette);
      if (c.ende.art === 'falle') {
        const rest = Math.max(0, 1 - c.ende.t / this.settings.dauer), beute = Math.round((PUNKTE.beuteMin + (PUNKTE.beuteMax - PUNKTE.beuteMin) * rest) * teil / 10) * 10;
        if (!c.ende.fern) gib(c.senior, 'In die Falle getappt', Math.max(PUNKTE.reinfall, -h * PUNKTE.harmlos)); // ein Tag endet nie im Minus. Klickt der Anrufer selbst, behält der Senior alles.
        gib(c.anrufer, `${c.sname} ist reingefallen`, beute); s.reinfall++; a.beute++;
      } else if (c.ende.art === 'sauber' || c.tipp === c.falle) { gib(c.senior, 'Falle erkannt', PUNKTE.erkannt); s.erkannt++; }
      else if (c.ende.art !== 'getrennt') gib(c.anrufer, `${c.sname} ahnt noch immer nichts`, Math.round(PUNKTE.getaeuscht * teil));
    }
    const plus = Object.fromEntries(this.players.map((p) => [p.id, posten[p.id].reduce((x, [, n]) => x + n, 0)]));
    for (const p of this.players) p.score += plus[p.id];
    const f = d.calls.filter((c) => c.ende.art === 'falle').length;
    d.wertung = { posten, plus, fazit: f === 0 ? 'Heute ist niemand reingefallen. Firma Krümel & Söhne weint.' : f === d.calls.length ? 'Alle sind reingefallen. Firma Krümel & Söhne feiert.' : `${f} von ${d.calls.length} Senioren sind reingefallen.` };
  }
  // Was beim Mitschnitt läuft: Anfang und Schluss eines langen Gesprächs
  auszug(c) {
    const l = c.band;
    return l.length <= ANRUF.auszug ? l : [...l.slice(0, 5), { n: 0, k: 'p', text: `(${l.length - ANRUF.auszug} Zeilen später)` }, ...l.slice(5 - ANRUF.auszug)];
  }
  telefonTitel() {
    const s = this.d.tstats, frei = [...this.players], out = {};
    const T = [['beute', 'Goldene Zunge', (n) => `${n}-mal jemanden in die Falle gelockt.`], ['erkannt', 'Falten, aber nicht dumm', (n) => `${n}-mal die Falle erkannt.`], ['reinfall', 'Traumkunde', (n) => `${n}-mal vertrauensvoll reingefallen.`],
      ['fern', 'Fremder an der Maus', (n) => `${n}-mal an fremden Computern geklickt.`], ['zurueck', 'Ruft lieber selbst an', (n) => `${n}-mal bei der echten Firma nachgefragt.`], ['aufgelegt', 'Schneller Hörer', (n) => `${n}-mal einfach aufgelegt.`],
      ['harmlos', 'Hilfsbereite Seele', (n) => `${n} harmlose Bitten erfüllt.`], ['worte', 'Quasselstrippe', (n) => `${n} Wörter ins Telefon gesprochen.`]];
    for (const [k, name, satz] of T) {
      const b = frei.filter((p) => s[p.id]?.[k] > 0).sort((x, y) => s[y.id][k] - s[x.id][k])[0]; if (!b) continue;
      out[b.id] = [name, satz(s[b.id][k])]; frei.splice(frei.indexOf(b), 1);
    }
    frei.forEach((p, i) => { out[p.id] = [['Stille Leitung', 'Besetztzeichen', 'Falsch verbunden', 'Kein Anschluss'][i % 4] + (i > 3 ? ` ${i}` : ''), 'War da, hat aber kaum etwas gesagt.']; });
    return out;
  }

  // ---------- Ansicht ----------
  // Der Senior erfährt nie, welche Aufträge es gibt oder welcher die Falle ist, bevor aufgelegt wurde.
  view(id, role) {
    if (!this.amTelefon) return super.view(id, role);
    const d = this.d, out = { minPlayers: 2, runden: this.runden, fertig: !!d.fertig[id] };
    if (this.phase === 'lobby') return out;
    const person = (c) => ({ id: c.id, senior: c.senior, anrufer: c.anrufer, als: c.als, sname: c.sname });
    if (['dienst', 'telefon', 'verdacht'].includes(this.phase)) {
      const meine = d.calls.filter((c) => c.senior === id || c.anrufer === id);
      out.rolle = role !== 'player' ? null : meine.some((c) => c.anrufer === id) ? 'anrufer' : 'senior';
      const hoert = role !== 'player' || (this.phase === 'telefon' && this.hoert(id));
      out.hoert = hoert && this.phase === 'telefon';
      out.calls = (hoert ? d.calls : meine).map((c) => {
        const o = person(c), a = c.anrufer === id, s = c.senior === id;
        if (this.phase === 'telefon') {
          Object.assign(o, { pc: OS.visible(c.pc), z: c.z, band: c.band.filter((z) => z.k !== 'v').slice(-60), ende: c.ende, blasen: c.blasen, frage: c.frage, fernNr: c.fernNr, zurueckWeg: c.zurueckWeg,
            fern: c.fern && r2(Math.max(0, c.fern.bis - c.pc.t)), zurueck: c.zurueck && r2(Math.max(0, c.zurueck.bis - c.pc.t)), auflegenIn: r2(Math.max(0, ANRUF.auflegenAb - c.pc.t)) });
          if (s) o.sauber = c.auftraege.filter((m) => c.sauber.includes(m.id)).map((m) => ({ text: m.text, prog: m.prog, fertig: !!m.fertig }));
          if (s) Object.assign(o, { bitten: this.offeneBitten(c).map((m) => ({ id: m.id, text: m.text, warum: c.warum?.[m.id] || null })), warumUebrig: ANRUF.warumMax - Object.keys(c.warum || {}).length, bohrt: !!c.bohrt });
          if (a) o.bohrt = c.bohrt && { text: c.auftraege.find((m) => m.id === c.bohrt.m).text, falle: c.bohrt.m === c.falle, stottert: c.bohrt.stottert, bluff: this.kannBluffen(c) };
          if (!s && !a && role === 'player') { o.wette = c.wetten?.[id] || null; o.darfWetten = this.wetteOffen(c, id); }
        }
        if (a) { o.auftraege = c.auftraege.map((m) => ({ id: m.id, text: m.text, prog: m.prog, fertig: !!m.fertig, gesagt: !!c.bitten?.includes(m.id) })); o.falle = c.falle; }
        if (s && this.phase === 'verdacht' && this.ratet(c)) { o.auswahl = c.auftraege.map((m) => ({ id: m.id, text: m.text, prog: m.prog, fertig: !!m.fertig })); o.tipp = c.tipp; }
        if (this.phase === 'verdacht') o.ende = c.ende;
        return o;
      });
    }
    if (this.phase === 'mitschnitt') {
      const c = d.calls[d.seite];
      out.seite = d.seite; out.seiten = d.calls.length; out.ab = d.ab;
      out.mit = { ...person(c), zeilen: this.auszug(c), ende: c.ende, falle: c.falle, tipp: c.tipp, auftraege: c.auftraege.map((m) => ({ id: m.id, text: m.text, fertig: !!m.fertig })) };
    }
    if (['abrechnung', 'end'].includes(this.phase)) { out.wertung = d.wertung; out.paare = d.calls.map((c) => ({ ...person(c), art: c.ende.art, erkannt: c.tipp === c.falle })); }
    if (this.phase === 'end') out.titel = this.telefonTitel();
    return out;
  }
}
