// Autokorrektur: Spielzustand. Jeder schreibt normal, alle anderen lesen verfluchte Wörter anders.
//
// Ein Fluch: { id, v: Opfer, by: Täter|null, o: Original, r: Ersatz (Schlüssel oder eigenes Wort), since, until, hits, found, known, only }
//   since/until  Nachrichtennummern, zwischen denen er wirkt (im Blitz fallen Flüche mitten im Chat)
//   known        nach der Auflösung bekannt, klebt aber noch („Klassisch“, „Selber tippen“)
//   only         Köder: wirkt nur in der Ansicht dieser einen Person („Alle gegen einen“)
// Gespeichert wird immer der Originaltext. Übersetzt wird erst in der Ansicht, für jede Person einzeln.
import { PartyGame, clean, shuffle, pick, isTvId } from '../party.js';
import { NOUNS, WORDS, GENERAL, FUNNY_KEYS, SCENARIOS, MODES, CHEEKY_KEYS, scenario } from './content.js';
import { fold, word, lemma, inflect, matches, translate, sideBySide, countHits, numberIn, tokens, customNoun } from './sprache.js';

export const EMOJIS = ['😂', '😮', '🤨', '❤️', '👍', '💀'];
export const FLIES = ['😂', '😱', '💀', '👏', '🔥', '🙈']; // fliegen während der Auflösung über alle Bildschirme
export const BONUS = [0, 25, 50]; // Zuschlag, wenn ein leichter, mittlerer oder schwerer Fluch fällt
export const MAX_TEXT = 240;
export const LIMITS = { rounds: [1, 2, 3, 4, 5], minutes: [2, 3, 4, 6] };
const MAX_MSGS = 400, MAX_STAGE = 8, STICKY = ['klassisch', 'selbst'];
const T = { curse: 50, curseSelf: 90, brief: 15, guess: 60, step: 12, chats: 90, vote: 35, score: 30, lock: 12 };
// Beispielsätze: [davor mit Artikel, Wort, danach]
const den = (n) => (n.sg && n.g === 'm' ? 'den' : n.sg && n.g === 'n' ? 'das' : 'die');
const PREVIEWS = [(n) => [`Ich kümmere mich um ${den(n)} `, inflect(n, 3), ''], (n) => [`Wer hat an ${den(n)} `, inflect(n, 3), ' gedacht?'], (n) => [`Vergesst bitte nicht ${den(n)} `, inflect(n, 3), ''],
  (n) => [`Ich habe von ${n.sg ? { m: 'dem', n: 'dem', f: 'der' }[n.g] : 'den'} `, inflect(n, 2), ' geträumt']];

const N = (x) => (typeof x === 'string' ? NOUNS[x] : x);
// Wie zwei bis drei Leute auf ein seltsames Wort eingehen könnten. x: Formen mit Artikel, v(a, b): Verb in Ein- oder Mehrzahl
const COMEBACKS = [(x) => `Was willst du denn mit ${x.dat}?`, (x, v) => `${v('Passt', 'Passen')} ${x.nom} überhaupt ins Auto?`, (x, v) => `Wo ${v('schläft', 'schlafen')} ${x.nom} heute Nacht?`, (x) => `Und wer putzt danach ${x.akk}?`,
  (x, v) => `${v('Ist', 'Sind')} ${x.nom} noch vom letzten Mal?`, (x) => `Kann man ${x.akk} auch mieten?`, (x, v) => `${v('Riecht', 'Riechen')} ${x.nom} immer so streng?`, (x, v) => `${v('Muss', 'Müssen')} ${x.nom} wirklich dabei sein?`,
  (x) => `Ich hab Angst vor ${x.dat}`, (x, v) => `Wie viel ${v('wiegt', 'wiegen')} ${x.nom}?`, (x, v) => `${v('Ist', 'Sind')} ${x.nom} frisch?`, (x) => `Nichts gegen ${x.akk}, aber warum?`];
const ANY = [(w) => `${w}? Wirklich ${w}?`, (w) => `Moment. Wieso ${w}?`, (w) => `Bei „${w}“ bin ich raus`, (w) => `Erklär mir das mit ${w} nochmal`];
function comebacks(noun, seen, n) {
  if (!noun) return [0, 1, 2].map((i) => ANY[(n + i) % ANY.length](seen));
  const many = !noun.sg || (matches(noun, seen) && fold(seen) !== fold(word(noun)) && numberIn(seen, noun) === 'pl'), g = noun.g, a = (cell, art) => `${art} ${inflect(noun, cell)}`;
  const x = many ? { nom: a(4, 'die'), dat: a(6, 'den'), akk: a(7, 'die') } : { nom: a(0, { m: 'der', f: 'die', n: 'das' }[g]), dat: a(2, g === 'f' ? 'der' : 'dem'), akk: a(3, den(noun)) };
  return [0, 5, 10].map((i) => COMEBACKS[(n * 7 + i) % COMEBACKS.length](x, (one, more) => (many ? more : one)));
}
const keyOf = (x) => fold(word(N(x)));
const act = (c, n) => n >= c.since && (c.until === null || n < c.until);

// Gespeicherte Stände aus älteren Versionen: Wörter und Themen, die es nicht mehr gibt, fallen heraus, statt die Partie abzubrechen
function repair(s) {
  if (!s?.d) return s;
  const d = { ...s.d }, ok = (c) => c && (typeof c.o === 'string' ? !!WORDS[c.o] : !!c.o) && (typeof c.r === 'string' ? !!NOUNS[c.r] : !!c.r), each = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, (v || []).filter(ok)]));
  for (const k of ['curses', 'log']) d[k] = (d[k] || []).filter(ok);
  d.opts = each(d.opts); d.chosen = each(d.chosen);
  for (const k of ['recent', 'played']) d[k] = (d[k] || []).filter((x) => scenario(x));
  if (d.scen && !scenario(d.scen)) d.scen = SCENARIOS[0].id;
  if (d.scen) d.roles = Object.fromEntries(Object.entries(d.roles || {}).map(([k, i]) => [k, i % scenario(d.scen).roles.length || 0]));
  return { ...s, d, settings: { ...s.settings, mode: Object.hasOwn(MODES, s.settings?.mode) ? s.settings.mode : 'klassisch' } };
}

export class Autokorrektur extends PartyGame {
  static kind = 'autokorrektur';
  static fromJSON(s, opts) { return super.fromJSON(repair(s), opts); }

  defaultSettings() { return { mode: 'klassisch', rounds: 3, minutes: 3, cheeky: false }; }
  defaults() {
    this.cache = new Map(); this.rate = new Map();
    return { scen: null, recent: this.d?.recent || [], played: [], roles: {}, turn: null, targets: {}, opts: {}, chosen: {}, curses: [], cid: 0, log: [],
      msgs: [], n: 0, ready: [], nudges: {}, stage: 0, lock: {}, claims: {}, cand: {}, guesses: {}, reveal: null, step: 0, moments: [], votes: {}, gains: {}, winner: null, stats: {}, best: [], turns: [] };
  }
  applySettings(p) {
    const s = this.settings;
    if (Object.hasOwn(MODES, p.mode)) s.mode = p.mode;
    if (LIMITS.rounds.includes(p.rounds)) s.rounds = p.rounds;
    if (LIMITS.minutes.includes(p.minutes)) s.minutes = p.minutes;
    if (typeof p.cheeky === 'boolean') s.cheeky = p.cheeky;
  }

  get mode() { return this.settings.mode; }
  get last() { return this.round >= this.settings.rounds; }
  here() { return this.players.filter((p) => p.connected); }
  allDone(list) { const h = this.here(); return h.length > 0 && h.every((p) => list(p.id)); }
  stat(id) { return (this.d.stats[id] ||= { msgs: 0, chars: 0, falls: 0, found: 0, fooled: 0, lure: 0, laughs: 0, moments: 0, culprit: 0, mole: 0, reacts: 0 }); }

  // ---------- Runde vorbereiten ----------
  onStart() { for (const p of this.players) this.stat(p.id); this.startRound(); }

  startRound() {
    const d = this.d, ids = this.players.map((p) => p.id);
    this.round++;
    this.cache.clear();
    const pool = SCENARIOS.filter((s) => !(this.settings.cheeky && s.kids)), fresh = pool.filter((s) => !d.recent.includes(s.id)); // „Frech“ nie dort, wo Kinder mitspielen
    d.scen = pick(fresh.length ? fresh : pool, this.rand).id;
    d.recent = [...d.recent, d.scen].slice(-15);
    d.played.push(d.scen);
    const roles = scenario(d.scen).roles;
    d.roles = {};
    let deck = [];
    for (const id of shuffle(ids, this.rand)) { if (!deck.length) deck = shuffle(roles.map((_, i) => i), this.rand); d.roles[id] = deck.pop(); }
    Object.assign(d, { targets: {}, opts: {}, chosen: {}, msgs: [], n: 0, ready: [], nudges: {}, stage: 0, lock: {}, claims: {}, cand: {}, guesses: {}, reveal: null, step: 0, moments: [], votes: {}, gains: {}, winner: null, turn: null });
    for (const c of d.curses) Object.assign(c, { since: 0, until: null, hits: 0 });

    if (this.mode === 'blitz') {
      for (const id of ids) for (let i = 0; i < 2; i++) this.addRandomCurse(id, 0);
      return this.setPhase('brief', T.brief);
    }
    const order = shuffle(ids, this.rand);
    const rotate = () => { // wer war am seltensten dran?
      const n = (id) => d.turns.filter((x) => x === id).length, min = Math.min(...order.map(n));
      const id = order.find((x) => n(x) === min); d.turns.push(id); return id;
    };
    if (this.mode === 'einer') {
      d.turn = rotate();
      const decoy = pick(ids.filter((x) => x !== d.turn), this.rand);
      for (const id of ids) d.targets[id] = id === d.turn ? decoy : d.turn;
    } else if (this.mode === 'maulwurf') {
      d.turn = rotate();
      const victims = order.filter((x) => x !== d.turn); // ein Ring ohne den Maulwurf …
      victims.forEach((v, i) => { d.targets[victims[(i + 1) % victims.length]] = v; });
      // … manchmal trifft der Fluch des Maulwurfs, dafür verpufft ein anderer
      const by = pick(victims, this.rand); d.targets[d.turn] = d.targets[by]; d.targets[by] = null;
    } else order.forEach((id, i) => { d.targets[id] = order[(i + 1) % order.length]; });
    this.deal();
    this.setPhase('curse', this.mode === 'selbst' ? T.curseSelf : T.curse);
  }
  picksNeeded() { return this.mode === 'einer' && this.players.length <= 4 ? 2 : 1; }

  // Vorschläge verteilen. Drei von vier liegen nahe, der letzte ist schwer und bringt dafür mehr Punkte.
  deal() {
    const d = this.d, ids = shuffle(Object.keys(d.targets), this.rand), plan = this.mode === 'selbst' ? [0, 0, 1, 0, 1, 2] : this.picksNeeded() > 1 ? [0, 0, 0, 1, 2] : [0, 0, 1, 2];
    const used = new Set(d.curses.flatMap((c) => [keyOf(c.o), keyOf(c.r)]));
    const tiers = Object.fromEntries(ids.map((id) => [id, this.tiers(d.targets[id])]));
    for (const id of ids) d.opts[id] = [];
    for (const lv of plan) for (const id of ids) {
      // Dasselbe Opfer bekommt kein Wort zweimal, auch nicht von zwei Leuten („Alle gegen einen“)
      const same = ids.filter((x) => x === id || (d.targets[x] && d.targets[x] === d.targets[id]));
      const own = new Set([...d.curses.filter((c) => c.v === d.targets[id]), ...same.flatMap((x) => d.opts[x])].flatMap((x) => [keyOf(x.o), keyOf(x.r)]));
      for (const k of [lv, 1, 0, 2]) { // ist eine Stufe leer, rückt die nächste nach
        const o = this.drawPair(tiers[id][k], used, own);
        if (o) { d.opts[id].push({ ...o, lv: k }); break; }
      }
    }
  }
  // Wie leicht rutscht einem Opfer ein Wort heraus? [gehört zu seiner Rolle, gehört zum Thema, passt überall]
  // Im Maulwurf-Modus hängt nichts am Opfer: sonst ließe sich erraten, wen es trifft.
  tiers(victim) {
    const sc = scenario(this.d.scen), role = this.mode === 'maulwurf' || !victim ? sc.w : sc.roles[this.d.roles[victim]].w, mix = (a) => shuffle(a, this.rand);
    const easy = mix(role), near = mix(sc.all.filter((w) => !role.includes(w)));
    // Kettenflüche wirken auch in späteren Themen, darum dort Wörter zuerst, die überall vorkommen
    if (this.mode === 'kette') easy.sort((a, b) => GENERAL.includes(b) - GENERAL.includes(a));
    return [easy, near, mix(GENERAL.filter((w) => !sc.all.includes(w)))];
  }
  // Alle Wörter für ein Opfer in derselben Mischung wie auf den Karten
  wordQueue(victim) {
    const t = this.tiers(victim), out = [];
    while (t.some((x) => x.length)) for (const k of [0, 0, 1, 2]) if (t[k].length) out.push(t[k].shift());
    return out;
  }
  // Am liebsten Wörter, die noch niemand hat, sonst wenigstens ein neues Ersatzwort
  drawPair(queue, used, own) {
    const sc = scenario(this.d.scen);
    for (const strict of [2, 1, 0]) for (const o of queue) {
      if (own.has(fold(o)) || (strict > 1 && used.has(fold(o)))) continue;
      const w = WORDS[o], spicy = this.settings.cheeky && w.x.length && this.rand() < 0.6;
      const r = [...(spicy ? shuffle(w.x, this.rand) : []), ...shuffle(w.r, this.rand)].find((x) => !own.has(fold(x)) && !(strict && used.has(fold(x))) && !sc.all.includes(x) && (this.settings.cheeky || !CHEEKY_KEYS.has(x)));
      if (!r) continue;
      used.add(fold(o)); used.add(fold(r));
      return { o, r, p: Math.floor(this.rand() * PREVIEWS.length) };
    }
    return null;
  }
  addCurse(v, by, o, r, extra = {}) {
    const c = { id: ++this.d.cid, v, by, o, r, round: this.round, since: 0, until: null, hits: 0, found: false, known: false, only: null, sample: null, ...extra };
    this.d.curses.push(c);
    return c;
  }
  addRandomCurse(v, since) {
    const used = new Set(this.d.curses.flatMap((c) => [keyOf(c.o), keyOf(c.r)])), own = new Set(this.d.curses.filter((c) => c.v === v).flatMap((c) => [keyOf(c.o), keyOf(c.r)]));
    const p = this.drawPair(this.wordQueue(v), used, own);
    if (p) this.addCurse(v, null, p.o, p.r, { since });
  }

  choose(id, msg) {
    const d = this.d, opts = d.opts[id];
    if (!opts) return false;
    if (this.mode === 'selbst') {
      const o = opts[Number(msg.pick)];
      if (!o) throw new Error('Such dir zuerst ein Wort aus.');
      const base = N(o.o), r = customNoun(base.g, msg.word, msg.plural);
      if (matches(base, word(r)) || matches(r, word(base))) throw new Error('Das ist dasselbe Wort. Denk dir ein anderes aus.');
      d.chosen[id] = [{ o: o.o, r, lv: o.lv }];
    } else {
      const ids = [...new Set((Array.isArray(msg.picks) ? msg.picks : []).map(Number))].filter((i) => opts[i]).slice(0, this.picksNeeded());
      if (ids.length < Math.min(this.picksNeeded(), opts.length)) throw new Error(`Such dir ${this.picksNeeded() === 1 ? 'einen Fluch' : 'zwei Flüche'} aus.`);
      d.chosen[id] = ids.map((i) => ({ o: opts[i].o, r: opts[i].r, lv: opts[i].lv }));
    }
    if (this.allDone((x) => d.chosen[x])) this.castCurses();
    return true;
  }
  castCurses() {
    const d = this.d;
    for (const [by, v] of Object.entries(d.targets)) {
      // Wer nicht gewählt hat, dem nimmt der Zufall die Wahl ab
      const list = d.chosen[by] || shuffle(d.opts[by], this.rand).slice(0, this.picksNeeded()).map((x) => ({ o: x.o, r: x.r, lv: x.lv }));
      d.chosen[by] = list;
      if (!v) continue;
      for (const { o, r, lv } of list) this.addCurse(v, by, o, r, { lv: lv || 0, ...(by === d.turn && this.mode === 'einer' ? { only: by } : {}) });
    }
    if (this.mode === 'einer') { // das Opfer sieht genauso viele Flüche auf dem Köder wie die anderen auf ihm
      const real = d.curses.filter((c) => !c.only).length, decoy = d.targets[d.turn];
      // „used“ nur aus den Ködern: fehlende Wörter wären sonst ein Hinweis auf die echten Flüche
      const q = this.wordQueue(decoy), used = new Set(d.curses.filter((c) => c.only).flatMap((c) => [keyOf(c.o), keyOf(c.r)]));
      while (d.curses.filter((c) => c.only).length < real) { const p = this.drawPair(q, used, used); if (!p) break; this.addCurse(decoy, null, p.o, p.r, { only: d.turn }); }
    }
    this.setPhase('brief', T.brief);
  }

  // ---------- Chat ----------
  chatSeconds() { return this.mode === 'blitz' ? this.settings.minutes * 30 : this.settings.minutes * 60; }
  startChat() {
    this.d.ready = [];
    this.setPhase('chat', this.chatSeconds());
    this.planNudges();
  }
  planNudges() {
    const total = this.chatSeconds() * 1000;
    [0.3, 0.6].forEach((f, i) => {
      if (this.d.stage > i) return;
      this.later(Math.max(500, this.deadline - total * (1 - f) - this.now()), () => { if (this.d.stage === i) { this.d.stage = i + 1; this.nudge(i); } });
    });
  }
  // Stichworte: Wörter, die noch nicht gefallen sind, sollen die anderen aus dem Opfer herauslocken.
  nudge(i) {
    const d = this.d, tell = (id, x) => (d.nudges[id] ||= []).push({ id: `${i}-${d.nudges[id]?.length || 0}`, ...x });
    for (const c of d.curses) {
      if (c.hits || c.known || c.until !== null) continue;
      const others = c.only ? [c.only] : shuffle(this.here().map((p) => p.id).filter((x) => x !== c.v), this.rand);
      const helpers = c.only ? others : [...new Set([...(c.by && c.by !== c.v && this.player(c.by)?.connected && this.mode !== 'maulwurf' ? [c.by] : []), ...others])].slice(0, i + 1);
      // Im Maulwurf-Modus verrät der Tipp nicht, wen er meint, sonst wüsste man, wer verflucht ist
      for (const h of helpers) if ((d.nudges[h] || []).length < 4) tell(h, { who: this.mode === 'maulwurf' ? null : c.v, q: WORDS[c.o].q });
    }
    const start = scenario(d.scen).start;
    for (const p of this.here()) if (!d.msgs.some((m) => m.id === p.id)) tell(p.id, { self: true, who: null, q: start[i % start.length] });
  }

  say(id, msg) {
    const d = this.d, cid = String(msg.cid || '').slice(0, 40);
    if (!this.player(id) || !cid) return false;
    if (d.msgs.some((m) => m.id === id && m.cid === cid)) return true; // nach Verbindungsabbruch doppelt geschickt
    const text = clean(String(msg.text ?? '').normalize('NFC').replace(/[\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ''), MAX_TEXT);
    if (!text) return false;
    const now = this.now(), times = (this.rate.get(id) || []).filter((t) => now - t < 6000);
    if (times.length >= 5 || d.msgs.length >= MAX_MSGS) { this.emit(id, { type: 'slow', cid, full: d.msgs.length >= MAX_MSGS }); return false; }
    times.push(now); this.rate.set(id, times);
    const m = { n: ++d.n, id, t: text, at: now, cid, rx: {} };
    if (d.msgs.some((x) => x.n === msg.re)) m.re = msg.re;
    d.msgs.push(m);
    for (const c of this.cursesOn(id, m.n)) if (!c.only) c.hits += countHits(text, N(c.o), N(c.r));
    return true;
  }
  // Antwortideen zum letzten seltsamen Wort. Rechnet nur mit dem Text, den diese Person ohnehin liest, und mit festen
  // Wortlisten, nie mit den Flüchen: So bekommt jeder Hilfe, und niemand erfährt daraus, wer verflucht ist.
  lure(me, msgs) {
    const sc = scenario(this.d.scen);
    for (const m of msgs.slice(-5).reverse()) {
      if (m.id === me) return null; // schon geantwortet
      const tok = tokens(m.t);
      for (let i = 1; i < tok.length; i += 2) {
        const w = tok[i]; if (!/^\p{Lu}/u.test(w)) continue;
        const key = FUNNY_KEYS.find((k) => !sc.all.includes(k) && matches(NOUNS[k], w));
        const odd = !key && this.mode === 'selbst' && i > 1 && w.length > 3 && !/[.!?]/.test(tok[i - 1]) && !Object.keys(WORDS).some((k) => matches(NOUNS[k], w));
        if (key || odd) return { n: m.n, say: comebacks(key ? NOUNS[key] : null, w, m.n) };
      }
    }
    return null;
  }
  // Reaktionen während der Auflösung: flüchtig, für alle sichtbar, gedrosselt pro Person und insgesamt
  fly(id, e) {
    if (!FLIES.includes(e) || (!this.player(id) && !this.audience.has(id))) return false;
    const now = this.now();
    for (const [key, max] of [[`f${id}`, 4], ['f*', 25]]) {
      const times = (this.rate.get(key) || []).filter((t) => now - t < 1000);
      this.rate.set(key, times);
      if (times.length >= max) return false;
    }
    this.rate.get(`f${id}`).push(now); this.rate.get('f*').push(now);
    this.emit(null, { type: 'fly', id: this.player(id) ? id : null, e });
    return false;
  }
  cursesOn(v, n) { return this.d.curses.filter((c) => c.v === v && act(c, n)); }

  // Was liest diese Person? viewer null = Publikum: sieht die verfluchte Fassung
  textFor(m, viewer) {
    if (m.id === viewer) return m.t;
    const key = `${m.n}|${viewer}`;
    let t = this.cache.get(key);
    if (t === undefined) {
      const on = this.cursesOn(m.id, m.n), rules = (list) => list.map((c) => [N(c.o), N(c.r)]), fwd = rules(on.filter((c) => !c.only));
      const back = viewer ? this.cursesOn(viewer, m.n).filter((c) => !c.only).map((c) => [N(c.r), N(c.o), this.lastNumber(viewer, N(c.o), m.n)]) : [];
      t = translate(m.t, fwd, back);
      // Köder zuletzt: sie wirken auf das, was das Opfer sonst gelesen hätte
      const bait = rules(on.filter((c) => c.only && c.only === viewer));
      if (bait.length) t = translate(t, bait);
      this.cache.set(key, t);
    }
    return t;
  }

  // Meist greifen die anderen auf, was das Opfer zuletzt schrieb. Damit wird aus „Dackel“ wieder „Zug“ und nicht „Züge“.
  lastNumber(id, noun, before) {
    const msgs = this.d.msgs;
    for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].n < before && msgs[i].id === id) { const x = numberIn(msgs[i].t, noun); if (x) return x; }
    return undefined;
  }

  react(id, msg) {
    const m = this.d.msgs.find((x) => x.n === msg.n);
    if (!m || m.id === id || !EMOJIS.includes(msg.e) || (!this.player(id) && !this.audience.has(id))) return false;
    if (m.rx[id] === msg.e) delete m.rx[id]; else m.rx[id] = msg.e;
    return true;
  }

  // Blitz: ein Wort aus den eigenen Nachrichten als verflucht melden
  claim(id, raw) {
    const d = this.d, w = clean(raw, 40);
    if (this.mode !== 'blitz' || !this.player(id) || !w) return false;
    if ((d.lock[id] || 0) > this.now()) throw new Error('Kurz warten, dann darfst du wieder melden.');
    if (!d.msgs.some((m) => m.id === id && tokens(m.t).some((t, i) => i % 2 && fold(t) === fold(w)))) throw new Error('Das Wort hast du noch nicht geschrieben.');
    const list = (d.claims[id] ||= []), c = this.cursesOn(id, d.n + 1).find((x) => matches(N(x.o), w));
    if (c) {
      c.found = true; c.until = d.n + 1;
      list.push({ w: word(N(c.o)), r: word(N(c.r)), ok: true });
      this.addRandomCurse(id, d.n + 1);
    } else { list.push({ w, ok: false }); d.lock[id] = this.now() + T.lock * 1000; }
    return true;
  }

  // ---------- Raten ----------
  startGuess() {
    if (this.mode === 'blitz') return this.resolve();
    for (const p of this.players) this.d.cand[p.id] = this.candidates(p.id);
    this.setPhase('guess', T.guess);
  }
  // Plausible Wörter zum Raten: was du geschrieben hast, dazu Wörter, die nie fielen. Ohne jede Markierung.
  candidates(id) {
    const d = this.d, mine = d.curses.filter((c) => c.v === id && !c.only), hidden = mine.filter((c) => !c.known).map((c) => c.o);
    const skip = new Set([...mine.filter((c) => c.known), ...d.log.filter((c) => c.v === id)].map((c) => keyOf(c.o)));
    const said = [], add = (w) => { if (!skip.has(fold(w)) && !said.includes(w)) said.push(w); };
    for (const m of d.msgs) if (m.id === id) tokens(m.t).forEach((t, i, all) => {
      if (i % 2 === 0) return;
      const known = Object.keys(WORDS).find((k) => matches(NOUNS[k], t));
      if (known) add(known);
      else if (/^\p{Lu}\p{L}{3,}$/u.test(t) && i > 1 && !/[.!?]/.test(all[i - 1])) add(t);
    });
    const out = new Set(hidden);
    for (const w of shuffle(said, this.rand)) if (out.size < 9) out.add(w);
    // Füllwörter in derselben Mischung, aus der auch Flüche stammen, bei „Kettenfluch“ auch aus früheren Runden
    const fill = [this.wordQueue(id)];
    if (this.mode === 'kette') for (const s of d.played.slice(0, -1)) fill.push(shuffle(scenario(s).all, this.rand));
    for (let i = 0; out.size < 14 && i < 60; i++) { const w = fill[i % fill.length].shift(); if (w && !skip.has(fold(w))) out.add(w); }
    return [...out].sort((a, b) => a.localeCompare(b, 'de'));
  }
  maxPicks(id) {
    if (this.mode === 'einer') return (this.players.length - 1) * this.picksNeeded();
    if (this.mode === 'kette') return this.d.curses.filter((c) => c.v === id).length;
    return 1;
  }
  guess(id, msg) {
    const d = this.d, cand = d.cand[id];
    if (!cand) return false;
    const seen = new Set(), picks = [];
    for (const x of Array.isArray(msg.picks) ? msg.picks.slice(0, 40) : []) {
      const w = String(x?.w ?? '');
      if (!cand.includes(w) || seen.has(w) || picks.length >= this.maxPicks(id)) continue;
      seen.add(w);
      picks.push({ w, who: x.who !== id && this.player(x.who) ? x.who : null });
    }
    d.guesses[id] = { picks, mole: this.mode === 'maulwurf' && msg.mole !== id && this.player(msg.mole) ? msg.mole : null, bet: this.mode === 'einer' && typeof msg.bet === 'boolean' ? msg.bet : null };
    if (this.allDone((x) => d.guesses[x])) this.resolve();
    return true;
  }

  // ---------- Auswerten ----------
  gain(id, label, pts) {
    if (!this.player(id) || !pts) return;
    const list = (this.d.gains[id] ||= []), same = list.find((x) => x.l === label);
    if (same) same.p += pts; else list.push({ l: label, p: pts });
  }
  resolve() {
    const d = this.d, mode = this.mode, real = d.curses.filter((c) => !c.only);
    for (const p of this.players) {
      const mine = d.msgs.filter((m) => m.id === p.id), s = this.stat(p.id);
      s.msgs += mine.length; s.chars += mine.reduce((n, m) => n + m.t.length, 0);
      s.laughs += mine.reduce((n, m) => n + Object.keys(m.rx).length, 0);
      s.reacts += d.msgs.filter((m) => m.rx[p.id]).length;
      if (mine.length >= 3) this.gain(p.id, 'Fleißig getippt', 25);
      let lure = 0;
      for (const m of mine) for (const c of real) if (c.v !== p.id && act(c, m.n)) lure += countHits(m.t, N(c.r), N(c.o));
      s.lure += lure; this.gain(p.id, 'Verwirrung gestiftet', Math.min(50, lure * 10));
    }
    let caught = false;
    for (const c of real) {
      this.stat(c.v).falls += c.hits;
      this.sample(c);
      if (c.known) { this.gain(c.by, 'Alter Fluch wirkt noch', Math.min(50, c.hits * 25)); continue; }
      const extra = c.hits && c.by ? BONUS[c.lv] || 0 : 0;
      const secret = mode === 'kette'; // dort steckt der Zuschlag in der Zeile darunter, sonst verriete er etwas über einen geheimen Fluch
      if (!secret) this.gain(c.by, `${c.lv > 1 ? 'Schwerer' : 'Mittlerer'} Fluch gefallen`, extra);
      const g = d.guesses[c.v]?.picks.find((x) => x.w === c.o);
      if (g) { c.found = true; caught = true; }
      c.whoOk = !!g && !!c.by && g.who === c.by;
      if (c.found) {
        this.stat(c.v).found++;
        this.gain(c.v, mode === 'blitz' ? 'Fluch entlarvt' : 'Fluch erkannt', mode === 'blitz' ? 100 : 150);
        if (c.whoOk) { this.gain(c.v, 'Täter erkannt', 50); this.stat(c.v).culprit++; }
        this.gain(c.by, 'Dein Fluch fiel auf', Math.min(75, c.hits * 25) + (secret ? extra : 0));
      } else if (c.hits && c.by) {
        this.gain(c.by, 'Fluch blieb unbemerkt', (mode === 'einer' ? 60 : 100) + Math.min(100, c.hits * 25) + (secret ? extra : 0));
        this.stat(c.by).fooled++;
      }
    }
    if (mode === 'einer') for (const p of this.players) if (d.guesses[p.id]?.bet === caught && p.id !== d.turn) this.gain(p.id, 'Richtig getippt', 50);
    if (mode === 'maulwurf') {
      const voters = this.players.filter((p) => p.id !== d.turn && d.guesses[p.id]?.mole), right = voters.filter((p) => d.guesses[p.id].mole === d.turn);
      for (const p of right) this.gain(p.id, 'Maulwurf enttarnt', 75);
      if (right.length * 2 < Math.max(1, voters.length)) { this.gain(d.turn, 'Als Maulwurf durchgekommen', 150); this.stat(d.turn).mole++; }
    }
    this.buildReveal();
    // Was ist danach noch aktiv? (ab jetzt ist der Chat zu, die Nachrichten stehen fertig in d.reveal)
    const done = (c) => c.only || c.found || !(STICKY.includes(mode) || mode === 'kette');
    d.log.push(...real.filter((c) => done(c) || (this.last && !c.known)).map((c) => this.logged(c)));
    d.curses = d.curses.filter((c) => !done(c));
    if (STICKY.includes(mode)) {
      for (const c of d.curses) if (!c.known) { c.known = true; if (!this.last) d.log.push(this.logged(c)); }
      for (const p of this.players) { const old = d.curses.filter((c) => c.v === p.id); if (old.length > 3) d.curses = d.curses.filter((c) => c !== old[0]); }
    }
    this.cache.clear();
    d.step = 0;
    this.setPhase('reveal', d.reveal.steps.length ? T.step : T.chats);
  }
  logged(c) { return { v: c.v, by: c.by, o: c.o, r: c.r, found: c.found, round: c.round, total: (c.total || 0) }; }
  // Die beste Stelle merken, an der ein Fluch zugeschlagen hat (für „Kettenfluch“ auch über Runden hinweg)
  sample(c) {
    c.total = (c.total || 0) + c.hits;
    const d = this.d, fwd = [[N(c.o), N(c.r)]], score = (m) => Object.keys(m.rx).length * 2 + Math.min(3, m.t.length / 30);
    const hit = d.msgs.filter((m) => m.id === c.v && act(c, m.n) && countHits(m.t, N(c.o), N(c.r)));
    if (!hit.length) return;
    const reply = (m) => d.msgs.find((x) => x.n > m.n && x.n <= m.n + 8 && x.id !== c.v && act(c, x.n) && countHits(x.t, N(c.r), N(c.o)));
    const m = hit.sort((a, b) => (reply(b) ? 4 : 0) + score(b) - (reply(a) ? 4 : 0) - score(a))[0], r = reply(m);
    c.sample = { parts: sideBySide(m.t, fwd), reply: r ? { id: r.id, parts: sideBySide(r.t, [[N(c.r), N(c.o)]]) } : null };
  }
  buildReveal() {
    const d = this.d, open = [], hidden = [];
    for (const c of d.curses) if (!c.only) (this.mode === 'kette' && !this.last && !c.found ? hidden : open).push(c);
    // Eine einzige Fassung für alle. Geheim gebliebene Flüche tauchen darin nicht auf: ihre Ersatzwörter werden
    // zurückübersetzt, außer beim Opfer selbst, das sonst sein eigenes Wort verändert sähe.
    const parts = (m) => sideBySide(m.t, open.filter((c) => c.v === m.id && act(c, m.n)).map((c) => [N(c.o), N(c.r)]), hidden.filter((c) => c.v !== m.id && act(c, m.n)).map((c) => [N(c.r), N(c.o)]));
    const msgs = d.msgs.map((m) => ({ n: m.n, id: m.id, parts: parts(m), rx: Object.values(m.rx), ...(m.re ? { re: m.re } : {}) }));
    const plain = (s, author) => (s && hidden.length ? s.map((x) => ({ ...x, t: translate(x.t, [], hidden.filter((c) => c.v !== author).map((c) => [N(c.r), N(c.o)])) })) : s);
    const news = open.filter((c) => !c.known).sort((a, b) => (a.sample ? 1 : 0) - (b.sample ? 1 : 0) || a.total - b.total);
    const show = (c) => {
      const pv = PREVIEWS[c.id % PREVIEWS.length], [pre, o, post] = pv(N(c.o));
      return { kind: 'curse', v: c.v, by: c.by, o: word(N(c.o)), r: word(N(c.r)), ol: lemma(N(c.o)), rl: lemma(N(c.r)), hits: c.total, found: c.found, whoOk: !!c.whoOk, round: c.round,
        parts: c.sample ? plain(c.sample.parts, c.v) : [{ t: pre }, { t: o, s: pv(N(c.r))[1] }, { t: post }], made: !c.sample,
        reply: c.sample?.reply ? { id: c.sample.reply.id, parts: plain(c.sample.reply.parts, c.sample.reply.id) } : null };
    };
    // Auf die Bühne kommt, was gefallen ist oder erkannt wurde. Der Rest steht danach in der Liste.
    const live = news.filter((c) => c.sample || c.found), stage = live.length ? live.slice(-MAX_STAGE) : news.slice(-3);
    const steps = stage.map(show);
    if (this.mode === 'einer') steps.unshift({ kind: 'victim', v: d.turn, decoy: d.targets[d.turn], bait: d.curses.filter((c) => c.only).slice(0, 2).map((c) => ({ o: word(N(c.o)), r: word(N(c.r)) })), caught: news.some((c) => c.found) });
    if (this.mode === 'maulwurf') steps.push({ kind: 'mole', v: d.turn, votes: this.players.filter((p) => d.guesses[p.id]?.mole).map((p) => ({ id: p.id, to: d.guesses[p.id].mole })) });
    d.reveal = { steps, more: news.filter((c) => !stage.includes(c)).map(show), hidden: hidden.length, sticky: STICKY.includes(this.mode) && !this.last ? news.filter((c) => !c.found).length : 0, msgs };
    this.buildMoments(msgs, open);
  }
  // Ein Moment: der verfluchte Satz und was die anderen daraus machten. Keine Nachricht steht in zwei Momenten.
  buildMoments(msgs, open) {
    const d = this.d, taken = new Set(), list = [];
    msgs.forEach((m, i) => {
      const words = open.filter((c) => c.v === m.id && act(c, m.n) && m.parts.some((p) => p.s) && countHits(d.msgs[i].t, N(c.o), N(c.r)));
      const replies = msgs.slice(i + 1, i + 9).map((x, k) => {
        const raw = d.msgs[i + 1 + k].t, picks = x.id !== m.id && words.some((c) => countHits(raw, N(c.r), N(c.o)));
        return { i: i + 1 + k, v: x.id === m.id ? 0 : (picks ? 4 : 0) + (x.re === m.n ? 3 : 0) + (k ? 0 : 1) + Math.min(2, x.rx.length) };
      }).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
      const hit = words.length > 0, s = (hit ? 3 : 0) + m.rx.length * 2 + (replies[0]?.v >= 3 ? 5 : 0);
      if (hit || m.rx.length) list.push({ i, id: m.id, s, hit, good: hit && s > 3, replies, word: hit ? words[0].id : `m${i}`, text: fold(d.msgs[i].t) });
    });
    const out = [], some = list.sort((a, b) => b.hit - a.hit || b.s - a.s || a.i - b.i);
    const add = (x) => {
      const free = (r) => !taken.has(r.i) && !some.some((y) => y !== x && y.good && y.i === r.i && !out.includes(y) && r.v < 3); // gute Momente nicht als Beiwerk verbrauchen
      const re = msgs[x.i].re ? msgs.findIndex((m) => m.n === msgs[x.i].re) : -1, strong = x.replies.filter((r) => r.v >= 3 && free(r)).slice(0, 2);
      const rows = [x.i, ...(strong.length ? strong : x.replies.filter(free).slice(0, 1)).map((r) => r.i), ...(re >= 0 && !taken.has(re) ? [re] : [])].sort((a, b) => a - b);
      rows.forEach((i) => taken.add(i)); out.push({ ...x, rows });
    };
    // Erst jeder Fluch einmal. Wiederholungen und Stellen ohne Fluch nur, bis zwei zur Wahl stehen
    for (const again of [false, true]) for (const x of some) {
      if (!x.hit && !again) break;
      if (out.length >= (again ? 2 : x.good ? 4 : 3) || taken.has(x.i) || out.some((y) => y.text === x.text || (!again && y.word === x.word)) || out.filter((y) => y.id === x.id).length >= 2) continue;
      add(x);
    }
    d.moments = out.sort((a, b) => a.i - b.i).map((x, k) => ({ k, id: x.id, lines: x.rows.map((i) => ({ id: msgs[i].id, parts: msgs[i].parts, ...(i === x.i ? { main: true } : {}) })) }));
  }

  vote(id, k) {
    const d = this.d, m = d.moments[k];
    if (!m || m.id === id || (!this.player(id) && !this.audience.has(id))) return false;
    d.votes[id] = k;
    if (this.allDone((x) => this.voted(x))) this.score();
    return true;
  }
  voted(id) { return id in this.d.votes || !this.d.moments.some((m) => m.id !== id); }
  startVote() { if (this.d.moments.length < 2) this.score(); else this.setPhase('vote', T.vote); }
  score() {
    const d = this.d;
    if (d.moments.length) {
      const n = d.moments.map(() => 0), aud = d.moments.map(() => 0);
      for (const [id, k] of Object.entries(d.votes)) (this.player(id) ? n : aud)[k]++;
      if (Math.max(...aud) > 0) n[aud.indexOf(Math.max(...aud))] += 1; // das Publikum zählt zusammen als eine Stimme
      const k = n.indexOf(Math.max(...n)), m = d.moments[k];
      d.winner = { k, votes: n[k] };
      this.stat(m.id).moments++;
      this.gain(m.id, 'Bester Moment', 100);
      d.best.push({ round: this.round, scen: scenario(d.scen).title, votes: n[k], id: m.id, lines: m.lines });
    }
    for (const p of this.players) p.score += (d.gains[p.id] || []).reduce((s, x) => s + x.p, 0);
    this.setPhase('score', T.score);
  }

  // ---------- Ablauf ----------
  onTimeout() { this.advance(); }
  onNext() { this.advance(); }
  advance() {
    const d = this.d;
    switch (this.phase) {
      case 'curse': return this.castCurses();
      case 'brief': return this.startChat();
      case 'chat': return this.startGuess();
      case 'guess': return this.resolve();
      case 'reveal':
        if (d.step >= d.reveal.steps.length) return this.startVote();
        d.step++;
        return this.setPhase('reveal', d.step >= d.reveal.steps.length ? T.chats : T.step);
      case 'vote': return this.score();
      case 'score': return this.last ? this.finish() : this.startRound();
      default: return undefined;
    }
  }
  finish() { this.setPhase('end'); }
  message(id, msg) {
    if (msg.t === 'next' && this.phase === 'reveal' && msg.expect && msg.expect.step !== this.d.step) return false; // doppelt getippt
    return super.message(id, msg);
  }
  onMessage(id, msg) {
    if (!msg.expect || !this.isCurrent(msg.expect)) return false;
    const d = this.d, ph = this.phase, player = !!this.player(id);
    switch (msg.t) {
      case 'curse': return ph === 'curse' && player ? this.choose(id, msg) : false;
      case 'ready': {
        if (!['brief', 'chat'].includes(ph) || !player) return false;
        d.ready = msg.on === false ? d.ready.filter((x) => x !== id) : [...new Set([...d.ready, id])];
        if (this.allDone((x) => d.ready.includes(x))) this.advance();
        return true;
      }
      case 'msg': return ph === 'chat' ? this.say(id, msg) : false;
      case 'typing': {
        const key = `t${id}`, now = this.now();
        if (ph !== 'chat' || !player || now - (this.rate.get(key) || -1e9) < 1200) return false;
        this.rate.set(key, now);
        this.emit(null, { type: 'typing', id });
        return false;
      }
      case 'react': return ph === 'chat' ? this.react(id, msg) : false;
      case 'fly': return ph === 'reveal' ? this.fly(id, msg.e) : false;
      case 'claim': return ph === 'chat' ? this.claim(id, msg.w) : false;
      case 'guess': return ph === 'guess' && player ? this.guess(id, msg) : false;
      case 'vote': return ph === 'vote' ? this.vote(id, Number(msg.k)) : false;
      default: return false;
    }
  }
  onLeave() { // wartet die Runde nur noch auf jemanden, der weg ist?
    const d = this.d;
    if (this.phase === 'curse' && this.allDone((x) => d.chosen[x])) this.castCurses();
    else if (['brief', 'chat'].includes(this.phase) && this.allDone((x) => d.ready.includes(x))) this.advance();
    else if (this.phase === 'guess' && this.allDone((x) => d.guesses[x])) this.resolve();
    else if (this.phase === 'vote' && Object.keys(d.votes).length && this.allDone((x) => this.voted(x))) this.score();
  }
  onResume() { if (this.phase === 'chat') this.planNudges(); }

  doneFor(p) {
    const d = this.d;
    switch (this.phase) {
      case 'curse': return !!d.chosen[p.id];
      case 'brief': case 'chat': return d.ready.includes(p.id);
      case 'guess': return !!d.guesses[p.id];
      case 'vote': return p.id in d.votes;
      default: return false;
    }
  }

  // ---------- Ansichten ----------
  view(id, role) {
    const d = this.d, ph = this.phase, me = role === 'player' ? id : null;
    if (ph === 'lobby') return { modes: MODES, limits: LIMITS };
    const sc = scenario(d.scen);
    const v = { modeName: MODES[this.mode].name, modeText: MODES[this.mode].text, scen: { title: sc.title, text: sc.text, start: sc.start }, roles: Object.fromEntries(Object.entries(d.roles).map(([k, i]) => [k, sc.roles[i].t])) };
    if (me) v.myRole = { t: sc.roles[d.roles[me]].t, d: sc.roles[d.roles[me]].d };
    if (ph === 'curse' && me) v.curse = this.curseView(me);
    if (['brief', 'chat', 'guess'].includes(ph) && me) v.notes = this.notesView(me);
    if (ph === 'chat' || ph === 'guess') v.msgs = this.chatView(me, role);
    if (ph === 'chat') {
      v.emojis = EMOJIS; v.maxText = MAX_TEXT;
      // Tastaturvorschläge: alle Wörter des Themas, für jeden dieselbe Liste
      if (me) { v.words = [...new Set([...sc.all, ...GENERAL])].map((w) => word(NOUNS[w])); v.roleWords = sc.roles[d.roles[me]].w.map((w) => word(NOUNS[w])); v.lure = this.lure(me, v.msgs); }
      if (me && this.mode === 'blitz') v.claims = { list: d.claims[me] || [], lock: d.lock[me] || 0 };
    }
    if (ph === 'guess' && me) v.guess = { cand: d.cand[me], max: this.maxPicks(me), who: !['einer', 'maulwurf'].includes(this.mode), mole: this.mode === 'maulwurf', bet: this.mode === 'einer' ? d.targets[me] : null, sent: d.guesses[me] || null };
    if (ph === 'reveal') {
      const r = d.reveal, end = d.step >= r.steps.length;
      v.flies = FLIES;
      v.reveal = { step: d.step, total: r.steps.length, cur: r.steps[d.step] || null, ...(end ? { all: r.steps, more: r.more, hidden: r.hidden, sticky: r.sticky, msgs: r.msgs } : {}) };
    }
    if (ph === 'vote') v.vote = { moments: d.moments, mine: d.votes[id] ?? null, can: role !== 'tv' };
    if (ph === 'score') v.score = { gains: d.gains, winner: d.winner ? { ...d.winner, ...d.moments[d.winner.k] } : null, last: this.last };
    if (ph === 'end') Object.assign(v, this.endView());
    return v;
  }
  curseView(me) {
    const d = this.d, t = d.targets[me], blind = this.mode === 'maulwurf';
    const list = d.opts[me].map((x) => {
      const o = N(x.o), base = { o: word(o), ol: lemma(o), lv: x.lv || 0, bonus: BONUS[x.lv] || 0 };
      return this.mode === 'selbst' ? { ...base, g: o.g, plural: !!(o.sg && o.pl), ex: PREVIEWS[x.p](o) } : { ...base, r: word(N(x.r)), rl: lemma(N(x.r)), ex: PREVIEWS[x.p](N(x.r)) };
    });
    return { target: blind ? null : t, job: blind ? null : scenario(d.scen).roles[d.roles[t]].d, need: this.picksNeeded(), own: this.mode === 'selbst', opts: list, mole: blind && me === d.turn,
      done: d.chosen[me] ? d.chosen[me].map((x) => ({ ol: lemma(N(x.o)), rl: lemma(N(x.r)) })) : null };
  }
  // Was diese Person über Flüche weiß. Eigene unerkannte Flüche kommen hier nie vor.
  notesView(me) {
    const d = this.d, show = (c, x = {}) => ({ v: c.v, o: word(N(c.o)), r: word(N(c.r)), q: WORDS[c.o].q, ...x });
    let laid;
    if (this.mode === 'maulwurf') laid = (d.chosen[me] || []).map((c) => ({ v: null, o: word(N(c.o)), r: word(N(c.r)), q: WORDS[c.o].q }));
    else if (this.mode === 'einer') laid = d.curses.filter((c) => (me === d.turn ? c.only === me : !c.only)).map((c) => show(c)).sort((a, b) => a.o.localeCompare(b.o, 'de'));
    else laid = d.curses.filter((c) => c.by === me && c.v !== me).map((c) => show(c, { old: c.known }));
    return { laid, stuck: d.curses.filter((c) => c.v === me && c.known).map((c) => ({ o: word(N(c.o)), r: word(N(c.r)) })),
      secret: this.mode === 'kette' ? d.curses.filter((c) => c.v === me).length : 0, mole: this.mode === 'maulwurf' && me === d.turn, nudges: d.nudges[me] || [] };
  }
  chatView(me, role) {
    // Auf dem Fernseher schauen alle mit: dort steht nie, was jemand geschrieben hat
    if (role !== 'player' && role !== 'audience') return this.d.msgs.slice(-30).map((m) => ({ n: m.n, id: m.id, at: m.at, w: 25 + ((m.n * 37) % 60), rx: this.reactions(m) }));
    return this.d.msgs.map((m) => ({ n: m.n, id: m.id, t: this.textFor(m, me), at: m.at, ...(m.re ? { re: m.re } : {}), rx: this.reactions(m), ...(m.id === me ? { cid: m.cid } : {}) }));
  }
  reactions(m) { const out = {}; for (const [id, e] of Object.entries(m.rx)) (out[e] ||= []).push(id); return out; }

  endView() {
    const d = this.d, rank = [...this.players].sort((a, b) => b.score - a.score);
    const best = [...d.best].sort((a, b) => b.votes - a.votes || b.round - a.round);
    return { ranking: rank.map((p) => ({ id: p.id, score: p.score, place: rank.findIndex((x) => x.score === p.score) + 1, title: this.titles()[p.id] })), best,
      log: d.log.map((c) => ({ ...c, o: word(N(c.o)), r: word(N(c.r)) })) };
  }
  titles() {
    const S = this.d.stats, g = (f) => (id) => f(S[id] || this.stat(id));
    const list = [
      ['Sprachpolizei', 'erkennt jeden Fluch sofort', g((s) => s.found)],
      ['Fluchmeister', 'bleibt am häufigsten unentdeckt', g((s) => s.fooled)],
      ['Lieblingsopfer', 'hat das verfluchte Wort am öftesten geschrieben', g((s) => s.falls)],
      ['Doppelagent', 'kam als Maulwurf durch', g((s) => s.mole)],
      ['Gedankenleser', 'weiß genau, wer es war', g((s) => s.culprit)],
      ['Unfreiwillig komisch', 'hat die besten Momente geliefert', g((s) => s.moments)],
      ['Öl ins Feuer', 'griff jedes falsche Wort dankbar auf', g((s) => s.lure)],
      ['Lachnummer', 'bekam die meisten Reaktionen', g((s) => s.laughs)],
      ['Flinke Daumen', 'hat am meisten geschrieben', g((s) => s.msgs)],
      ['Romanautor', 'schreibt die längsten Nachrichten', g((s) => (s.msgs ? s.chars / s.msgs : 0))],
      ['Emoji-Verteiler', 'reagiert auf alles', g((s) => s.reacts)],
    ];
    const spare = [['Stiller Mitleser', 'hat alles gesehen und nichts gesagt'], ['Lesebestätigung', 'zwei blaue Haken, keine Antwort'], ['Schreibt …', 'und schreibt und schreibt'], ['Zuletzt online: gestern', 'war irgendwie trotzdem dabei'], ['Stumm geschaltet', 'hat die Gruppe für ein Jahr stumm'], ['Falscher Chat', 'wollte eigentlich etwas anderes schreiben'], ['Tippfehler', 'gehört einfach dazu'], ['Akku leer', 'hätte sicher noch etwas gesagt']];
    const out = {}, open = new Set(this.players.map((p) => p.id));
    for (const [t, why, f] of list) {
      if (!open.size) break;
      const ids = [...open], max = Math.max(...this.players.map((p) => f(p.id)));
      const id = max > 0 ? ids.find((x) => f(x) === max) : null; // nur, wer darin wirklich vorne liegt
      if (id) { out[id] = { t, why }; open.delete(id); }
    }
    let k = 0;
    for (const id of open) { const [t, why] = spare[k++ % spare.length]; out[id] = { t, why }; }
    return out;
  }
}
export { isTvId };
