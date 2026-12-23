// Autokorrektur: Grammatik, Inhalte, komplette Partien mit Fake-Timern, Neustarts und vor allem: keine Lecks.
import assert from 'node:assert/strict';
import { Autokorrektur, LIMITS, MAX_TEXT, FLIES, BONUS } from '../src/autokorrektur/game.js';
import { NOUNS, WORDS, SCENARIOS, MODES, RAW_PAIRS, GENERAL, CHEEKY_KEYS } from '../src/autokorrektur/content.js';
import { translate, sideBySide, forms, fold, matches, countHits, customNoun, word, guessPlural } from '../src/autokorrektur/sprache.js';

const N = (x) => (typeof x === 'string' ? NOUNS[x] : x);

// ---------- Inhalte ----------
{
  assert.ok(SCENARIOS.length >= 20, 'mindestens 20 Szenarien');
  assert.ok(RAW_PAIRS.filter((p) => !p[2]).length >= 180, 'mindestens 180 familienfreundliche Paare');
  const seen = new Set();
  for (const [o, r, cheeky] of RAW_PAIRS) {
    const a = NOUNS[o], b = NOUNS[r], k = `${o}→${r}`;
    assert.ok(a && b, `${k}: Wort fehlt`);
    assert.ok(!seen.has(k), `${k} doppelt`); seen.add(k);
    assert.equal(CHEEKY_KEYS.has(r) && !WORDS[r] ? true : cheeky, cheeky, `${k}: frech nicht gekennzeichnet`);
    if (a.g !== 'p') assert.equal(a.g, b.g, `${k}: anderes Genus`);
    const fa = forms(a), fb = forms(b);
    fa.forEach((f, i) => { if (f) { assert.ok(fb[i], `${k}: Form ${i} fehlt`); assert.notEqual(fold(f), fold(fb[i]), k); assert.match(f, /^\p{Lu}\p{L}+$/u); } });
    // jede Form muss ersetzt und wieder zurückübersetzt werden können
    for (const f of new Set(fa.filter(Boolean))) {
      const there = translate(f, [[a, b]]);
      assert.ok(fb.includes(there), `${k}: ${f} wurde ${there}`);
      assert.ok(fa.includes(translate(there, [], [[b, a]])), `${k}: zurück aus ${there}`);
    }
  }
  const keys = Object.keys(WORDS);
  assert.equal(keys.length, new Set(keys.map(fold)).size);
  for (const [k, w] of Object.entries(WORDS)) {
    assert.ok(w.r.length >= 3 && w.x.length >= 1, `${k}: zu wenig Ersatz`);
    assert.ok(w.q.endsWith('?') || w.q.endsWith('“?'), `${k}: Lockfrage`);
    assert.equal(countHits(w.q, NOUNS[k], NOUNS[w.r[0]]), 0, `${k}: Lockfrage verrät das Wort`);
  }
  const all = [...GENERAL, ...SCENARIOS.flatMap((s) => s.w)];
  assert.equal(all.length, new Set(all).size, 'Wort steht in zwei Themen');
  assert.equal(new Set(SCENARIOS.map((s) => s.id)).size, SCENARIOS.length);
  for (const s of SCENARIOS) {
    assert.ok(s.w.length >= 8 && s.roles.length === 6 && s.start.length >= 2 && s.text.length < 160, s.id);
    for (const r of s.roles) assert.ok(r.w.length && r.t && r.d, `${s.id}: Rolle ${r.t} nennt kein Wort`);
  }
  console.log(`✓ Inhalte: ${SCENARIOS.length} Szenarien, ${keys.length} Wörter, ${RAW_PAIRS.length} Paare (davon ${RAW_PAIRS.filter((p) => p[2]).length} frech)`);
}

// ---------- Grammatik ----------
{
  const t = (o, r, from, to) => {
    assert.equal(translate(from, [[N(o), N(r)]]), to);
  };
  t('Grill', 'Opa', 'Ich bring den Grill mit, der muss noch sauber gemacht werden', 'Ich bring den Opa mit, der muss noch sauber gemacht werden');
  t('Grill', 'Opa', 'GRILL! Grill? "Grill" (grill) den grill', 'OPA! Opa? "Opa" (grill) den opa'); // klein ohne Artikel könnte „ich grill“ sein
  t('Grill', 'Opa', 'ich grill heute', 'ich grill heute');
  t('Grill', 'Opa', 'Grillabend, Grillzange, gegrillt, Tischgrill', 'Grillabend, Grillzange, gegrillt, Tischgrill');
  t('Grill', 'Opa', 'Grill-Party und Elektro-Grill', 'Opa-Party und Elektro-Opa');
  t('Grill', 'Opa', 'des Grills, zwei Grills, 3 Grills, mit den Grills', 'des Opas, zwei Opas, 3 Opas, mit den Opas');
  t('Grill', 'Dackel', 'zwei Grills und mit den Grills', 'zwei Dackel und mit den Dackeln');
  t('Grill', 'Dackel', 'das Rost des Grills', 'das Rost des Dackels');
  t('Stuhl', 'Nachbar', 'Der Stuhl wackelt', 'Der Nachbar wackelt');
  t('Tisch', 'Elefant', 'Der Tisch ist da. Ich hole den Tisch. Auf dem Tisch. Ein Tisch, einen alten Tisch. Mein Tisch!', 'Der Elefant ist da. Ich hole den Elefanten. Auf dem Elefanten. Ein Elefant, einen alten Elefanten. Mein Elefant!');
  t('Tisch', 'Elefant', 'am Tisch, vom Tisch, ohne Tisch, die Tische', 'am Elefanten, vom Elefanten, ohne Elefant, die Elefanten');
  t('Kunde', 'Gorilla', 'der Kunde, den Kunden, dem Kunden, die Kunden, mit den Kunden, zwei Kunden', 'der Gorilla, den Gorilla, dem Gorilla, die Gorillas, mit den Gorillas, zwei Gorillas');
  t('Name', 'Frosch', 'Der Name. Wegen des Namens. Den Namen.', 'Der Frosch. Wegen des Frosches. Den Frosch.');
  t('Kuchen', 'Regenwurm', 'Ich backe einen Kuchen, der Kuchen, drei Kuchen, viele Kuchen, die Kuchen, mit dem Kuchen', 'Ich backe einen Regenwurm, der Regenwurm, drei Regenwürmer, viele Regenwürmer, die Regenwürmer, mit dem Regenwurm');
  t('Brötchen', 'Holzbein', 'Wir brauchen Brötchen. Das Brötchen. Ein Brötchen. Mit den Brötchen.', 'Wir brauchen Holzbeine. Das Holzbein. Ein Holzbein. Mit den Holzbeinen.');
  t('Uhr', 'Unterhose', 'Um 8 Uhr, 20:15 Uhr, die Uhr, zwei Uhren', 'Um 8 Unterhose, 20:15 Unterhose, die Unterhose, zwei Unterhosen');
  t('Uhr', 'Unterhose', 'um 8 uhr', 'um 8 unterhose');
  t('Kiste', 'Kuh', 'die Kisten, in den Kisten, mit Kisten, alle Kisten, die Kiste', 'die Kühe, in den Kühen, mit Kühen, alle Kühe, die Kuh');
  t('Soße', 'Qualle', 'SOSSE und Sosse und SOßE', 'QUALLE und Qualle und QUALLE');
  t('Küche', 'Hexe', 'Kueche KÜCHE Ku\u0308che', 'Hexe HEXE Hexe'.replace(/Hexe$/, 'Hexe'));
  t('Handy', 'Gebiss', "Handy's, mein Handy", "Gebiss's, mein Gebiss");
  t('Essen', 'Skelett', 'Wir essen das Essen, das essen ist gut, zum Essen', 'Wir essen das Skelett, das skelett ist gut, zum Skelett');
  t('Chips', 'Socke', 'Die Chips, mit den Chips, ein paar chips', 'Die Socken, mit den Socken, ein paar socken');
  t('Affe', 'Lehrer', 'der Affe, den Affen, die Affen, mit den Affen', 'der Lehrer, den Lehrer, die Lehrer, mit den Lehrern');
  t('Bus', 'Pinguin', 'Bus Busse Bussen des Busses', 'Pinguin Pinguine Pinguinen des Pinguins');
  t('Kürbis', 'Lehrer', 'zwei Kürbisse, des Kürbisses', 'zwei Lehrer, des Lehrers');
  t('Geschenk', 'Skelett', 'Geschenk😂, das "Geschenk"…', 'Skelett😂, das "Skelett"…');
  t('Eis', 'Baby', 'Eisbein, Eis, heiß, Preis, des Eises', 'Eisbein, Baby, heiß, Preis, des Babys');
  // Verwechslung mit anderen Wörtern
  t('Spiel', 'Kamel', 'Ich spiel mit, das Spiel beginnt', 'Ich spiel mit, das Kamel beginnt');
  t('Stand', 'Dackel', 'er stand da am Stand', 'er stand da am Dackel');
  // Rückweg
  const back = (o, r, from, to) => assert.equal(translate(from, [], [[N(r), N(o)]]), to);
  back('Grill', 'Opa', 'Passt der Opa in den Kofferraum? OPA! opas', 'Passt der Grill in den Kofferraum? GRILL! grills');
  back('Kohle', 'Socke', 'Wie viele Socken?', 'Wie viele Kohle?'); // Original ohne Mehrzahl
  back('Tisch', 'Elefant', 'Ich mag den Elefanten und die Elefanten', 'Ich mag den Tisch und die Tische');
  // Eigene Wörter
  assert.deepEqual(customNoun('m', 'panzer', ''), { g: 'm', sg: 'Panzer', pl: 'Panzer' });
  assert.equal(guessPlural('f', 'Lehrerin'), 'Lehrerinnen');
  assert.equal(guessPlural('f', 'Rakete'), 'Raketen');
  for (const bad of ['', 'x', 'zwei Wörter', 'a'.repeat(30), '<b>x</b>', '123']) assert.throws(() => customNoun('m', bad, ''), bad);
  // Beide Fassungen nebeneinander
  assert.deepEqual(sideBySide('Den Grill!', [[N('Grill'), N('Opa')]]), [{ t: 'Den ' }, { t: 'Grill', s: 'Opa' }, { t: '!' }]);
  console.log('✓ Grammatik: Fälle, Mehrzahl, Schreibweisen, Zusammensetzungen, Rückweg');
}
// Überschneidungen: mehrere Flüche, gleiche Wörter
{
  const G = N('Grill'), O = N('Opa'), D = N('Dackel'), S = N('Salat');
  const fwd = [[G, O], [O, D]]; // Grill→Opa und Opa→Dackel auf derselben Person: keine Kette
  assert.equal(translate('Der Grill und der Opa', fwd), 'Der Opa und der Dackel');
  // Tim (Grill→Opa) liest Lea (Salat→Opa): erst Leas Fluch, dann Tims Rückweg. „Opa“ bekommt er nie zu sehen.
  assert.equal(translate('Der Salat', [[S, O]], [[O, G]]), 'Der Grill');
  assert.equal(translate('Der Opa', [], [[O, G], [G, D]]), 'Der Grill');
}

// ---------- Spielgerüst ----------
function make(seed = 1) {
  let s = seed, t = 1000;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647), queue = [], out = [];
  const opts = { rand, now: () => t, emit: (id, m) => out.push([id, m]),
    schedule: (ms, fn) => { const job = { at: t + ms, fn }; queue.push(job); return job; },
    cancel: (job) => { const i = queue.indexOf(job); if (i >= 0) queue.splice(i, 1); } };
  const h = { g: new Autokorrektur('TEST', opts), out, rand,
    advance(ms) {
      const end = t + ms;
      for (;;) { queue.sort((a, b) => a.at - b.at); if (!queue[0] || queue[0].at > end) break; const j = queue.shift(); t = j.at; j.fn(); }
      t = end;
    },
    // Neustart: alles weg, nur der gespeicherte Stand bleibt; danach verbinden sich alle neu
    restart(ids) { h.load(JSON.parse(JSON.stringify(h.g.toJSON())), ids); },
    load(json, ids) { queue.length = 0; h.g = Autokorrektur.fromJSON(json, opts); for (const id of ids) h.g.join(id, id); },
    do(id, msg) { return h.g.message(id, { ...msg, expect: { phase: h.g.phase, round: h.g.round, step: h.g.d.step } }); },
    until(ph, max = 3000) { for (let i = 0; i < max && h.g.phase !== ph; i++) h.advance(500); assert.equal(h.g.phase, ph); },
  };
  return h;
}
let cid = 0;
const say = (h, id, text, re) => h.do(id, { t: 'msg', text, cid: `c${++cid}`, re });
const NAMES = ['Tim', 'Lea', 'Mia', 'Ben', 'Ida', 'Jan', 'Pia', 'Ole'];
const lobby = (n, seed, settings) => {
  const h = make(seed), ids = NAMES.slice(0, n);
  ids.forEach((id) => h.g.join(id, id));
  h.g.join('zu', 'Zuschauer', true);
  h.g.message('Tim', { t: 'settings', patch: settings });
  h.g.message('Tim', { t: 'start' });
  return { h, ids };
};
const chooseAll = (h, ids) => {
  for (const id of ids) {
    if (h.g.phase !== 'curse') break;
    const c = h.g.viewFor(id).curse;
    assert.ok(c.opts.length >= (c.own ? 4 : 3), 'genug Vorschläge');
    assert.notEqual(c.target, id);
    if (c.own) h.do(id, { t: 'curse', pick: 1, word: { m: 'Panzer', f: 'Rakete', n: 'Ufo', p: 'Zähne' }[c.opts[1].g], plural: '' });
    else h.do(id, { t: 'curse', picks: c.opts.map((_, i) => i).slice(0, c.need) });
  }
};

// ---------- Lecks ----------
// Steht in der Ansicht irgendwo etwas, das den eigenen Fluch verrät?
function assertNoLeak(h, ids, where) {
  const g = h.g;
  for (const id of ids) {
    const mine = g.d.curses.filter((c) => c.v === id && !c.only && !c.known && !c.found);
    if (!mine.length) continue;
    const v = g.viewFor(id), seen = JSON.stringify(v, (k, x) => (
      // eigene Texte, die feste Wörterliste des Themas (für alle gleich) und Flüche, die man selbst verteilt hat
      k === 'words' || k === 'roleWords' || k === 'scen' || k === 'myRole' || k === 'curse' || k === 'cand' || k === 'laid' || k === 'version' || k === 'modeText' || k === 'maxText' ? undefined : x));
    const others = (v.msgs || []).filter((m) => m.id !== id).map((m) => m.t);
    for (const c of mine) {
      for (const f of new Set(forms(N(c.r)).filter(Boolean))) for (const x of others) assert.ok(!new RegExp(`(?<!\\p{L})${f}(?!\\p{L})`, 'iu').test(x), `${where}: ${id} liest „${f}“ in „${x}“`);
      for (const l of v.notes?.laid || []) assert.ok(l.v !== id, `${where}: eigener Fluch in den Notizen`);
      for (const nu of v.notes?.nudges || []) assert.ok(nu.who !== id, `${where}: Stichwort über sich selbst`);
    }
    if (!['reveal', 'vote', 'score', 'end'].includes(g.phase)) assert.ok(!/"(curses|targets|chosen|turn|hits|sample|decoy|only|by|opts)":/.test(seen), `${where}: interne Felder für ${id}: ${seen.match(/"(curses|targets|chosen|turn|hits|sample|decoy|only|by|opts)":/)?.[0]}`);
  }
  if (!['lobby', 'reveal', 'vote', 'score', 'end'].includes(g.phase)) {
    const tv = JSON.stringify(g.viewFor('tv-1')), aud = g.viewFor('zu');
    for (const m of g.d.msgs) assert.ok(!tv.includes(JSON.stringify(m.t).slice(1, -1)), 'Fernseher zeigt Nachrichten');
    assert.ok(!tv.includes('"t":"') || !JSON.parse(tv).msgs?.some((m) => 't' in m));
    assert.ok(!aud.notes && !aud.curse && !aud.guess);
  }
}
// Nicht-Einmischung: Zwei Partien, die sich nur in der Wahl des Täters unterscheiden. Alles, was das Opfer bekommt,
// muss Zeichen für Zeichen gleich sein, obwohl die anderen auf unterschiedliche Ersatzwörter antworten.
{
  let compared = 0;
  for (const mode of ['klassisch', 'kette', 'einer', 'maulwurf', 'selbst']) for (let seed = 1; seed <= 12; seed++) {
    const run = (variant) => {
      cid = 0;
      const { h, ids } = lobby(4, seed * 31, { mode, rounds: 2, minutes: 2 }), g = h.g, d = g.d, log = [];
      const culprit = ids.find((x) => d.targets[x] && x !== d.turn), victim = d.targets[culprit];
      const snap = () => log.push(JSON.stringify(g.viewFor(victim)));
      const two = d.opts[culprit].slice(0, 4).map((x) => x.o);
      for (const id of ids) {
        const c = g.viewFor(id).curse;
        const k = id === culprit ? variant : 0, wd = { m: ['Panzer', 'Drache'], f: ['Rakete', 'Trompete'], n: ['Ufo', 'Sieb'], p: ['Zähne', 'Haare'] };
        if (c.own) h.do(id, { t: 'curse', pick: k, word: wd[c.opts[k].g][k] + 'abcd'[ids.indexOf(id)], plural: '' });
        else h.do(id, { t: 'curse', picks: c.need === 2 ? (k ? [2, 3] : [0, 1]) : [k] });
        snap();
      }
      h.until('chat'); snap();
      if (g.d.curses.some((c) => c.v !== victim && !c.only && two.includes(c.o))) return null; // dann tippen die anderen wirklich Verschiedenes
      const last = () => g.viewFor(helper).msgs.at(-1).t, helper = ids.find((x) => x !== victim);
      for (const w of two) {
        say(h, victim, `Ich bringe ${w} mit`); snap(); // enthält in beiden Welten das verfluchte Wort
        const read = last(); say(h, helper, `Wie jetzt? ${read}`); snap(); // zitiert, was die anderen lesen
        h.advance(7000); snap();
      }
      h.advance(60000); snap();
      return { log, cursed: g.d.curses.filter((c) => c.v === victim && !c.only).map((c) => fold(word(N(c.o)))).join() };
    };
    const a = run(0), b = run(1);
    if (!a || !b) continue;
    assert.notEqual(a.cursed, b.cursed);
    const diff = (x, y) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return `${x.slice(Math.max(0, i - 80), i + 60)} <> ${y.slice(i, i + 60)}`; };
    a.log.forEach((x, i) => assert.ok(x === b.log[i], `${mode}/${seed}: Ansicht ${i} des Opfers hängt von seinem Fluch ab: ${diff(x, b.log[i])}`));
    compared += a.log.length;
  }
  assert.ok(compared > 400);
  console.log(`✓ Keine Lecks: ${compared} komplette Ansichten des Opfers sind unabhängig vom Fluch`);
}
// Beim Raten: genug plausible Kandidaten, keine Markierung, Fehlertexte neutral
{
  for (let seed = 1; seed <= 20; seed++) for (const mode of ['klassisch', 'kette', 'einer', 'maulwurf']) {
    const { h, ids } = lobby(3 + (seed % 6), seed * 7, { mode, rounds: 3 });
    h.until('chat'); say(h, ids[0], 'Ich nehme das Auto und den Hund, dazu die Musik und viel Geld'); h.until('guess');
    for (const id of ids) {
      const v = h.g.viewFor(id);
      assert.ok(v.guess.cand.length >= 12, 'zu wenige Kandidaten');
      assert.ok(v.guess.cand.every((x) => typeof x === 'string'));
      assert.deepEqual(v.guess.cand, [...v.guess.cand].sort((a, b) => a.localeCompare(b, 'de')));
      const real = h.g.d.curses.filter((c) => c.v === id && !c.only).length;
      if (mode === 'einer') assert.equal(v.guess.max, h.g.viewFor(ids.find((x) => x !== id)).guess.max, 'Anzahl verrät das Opfer');
      else if (mode !== 'maulwurf') assert.equal(v.guess.max, real);
    }
    assertNoLeak(h, ids, `guess/${mode}`);
  }
  // Alle gegen einen: Das Opfer sieht denselben Aufbau wie alle anderen
  const { h, ids } = lobby(5, 99, { mode: 'einer' }), shape = (x) => JSON.stringify(x, (k, y) => (typeof y === 'string' ? 's' : typeof y === 'number' ? 0 : y));
  h.until('chat');
  const t = h.g.d.turn, other = ids.find((x) => x !== t);
  assert.equal(shape(h.g.viewFor(t).notes.laid), shape(h.g.viewFor(other).notes.laid));
  assert.ok(h.g.viewFor(t).notes.laid.every((c) => c.v !== t));
  const decoy = h.g.d.curses.find((c) => c.only === t);
  say(h, decoy.v, `Hallo ${word(N(decoy.o))}`);
  assert.equal(h.g.viewFor(t).msgs[0].t, `Hallo ${word(N(decoy.r))}`, 'Köder wirkt beim Opfer');
  assert.equal(h.g.viewFor(ids.find((x) => x !== t && x !== decoy.v)).msgs[0].t, `Hallo ${word(N(decoy.o))}`, 'und nur dort');
  // Maulwurf erfährt es, sonst niemand
  const m = lobby(5, 5, { mode: 'maulwurf' }); m.h.until('chat');
  assert.deepEqual(m.ids.filter((x) => m.h.g.viewFor(x).notes.mole), [m.h.g.d.turn]);
  assert.ok(!m.h.g.d.curses.some((c) => c.v === m.h.g.d.turn));
  assert.equal(m.h.g.d.curses.length, 4);
  console.log('✓ Raten ohne Hinweise, Köder und Maulwurf');
}

// ---------- Komplette Partien ----------
function play(mode, n, { restart = false, idle = false, cheeky = false, seed = 1 } = {}) {
  const { h, ids } = lobby(n, seed, { mode, rounds: 3, minutes: 2, cheeky }), phases = new Set();
  const step = () => { phases.add(h.g.phase); assertNoLeak(h, ids, `${mode}/${h.g.phase}`); for (const id of [...ids, 'zu', 'tv-1', 'fremd']) JSON.stringify(h.g.viewFor(id)); if (restart) { const before = strip(h.g.viewFor(ids[1])); h.restart(ids); assert.deepEqual(strip(h.g.viewFor(ids[1])), before, `Neustart in ${h.g.phase}`); } };
  const strip = (v) => JSON.parse(JSON.stringify({ ...v, serverNow: 0, deadline: !!v.deadline, audienceCount: 0 }));
  for (let r = 1; r <= 3; r++) {
    assert.equal(h.g.round, r);
    step();
    if (h.g.phase === 'curse') { if (!idle) chooseAll(h, ids); else h.until('brief'); step(); }
    assert.equal(h.g.phase, 'brief');
    if (!idle) for (const id of ids) h.do(id, { t: 'ready' }); else h.until('chat');
    assert.equal(h.g.phase, 'chat'); step();
    if (!idle) {
      for (let k = 0; k < 3; k++) for (const id of ids) {
        const c = h.g.d.curses.find((x) => x.v === id && !x.only && x.until === null), w = c ? word(N(c.o)) : 'Quatsch';
        say(h, id, k === 1 ? `Was ist mit ${h.g.viewFor(id).msgs.at(-1)?.t.split(' ').pop()}` : `Ich bringe ${N(w)?.g === 'f' ? 'eine' : 'einen'} ${w}`, h.g.d.n);
        h.do(ids[(k + 1) % n], { t: 'react', n: h.g.d.n, e: '😂' });
        h.advance(1500);
        if (mode === 'blitz' && k === 1 && c) { h.do(id, { t: 'claim', w }); assert.ok(h.g.viewFor(id).claims.list.at(-1).ok); }
      }
      step();
    }
    h.advance(45000);
    if (h.g.phase === 'chat') step(); // nach den Stichworten
    if (mode !== 'blitz') {
      h.until('guess'); step();
      if (!idle) for (const id of ids) {
        const v = h.g.viewFor(id), c = h.g.d.curses.find((x) => x.v === id && !x.only && !x.known);
        h.do(id, { t: 'guess', picks: c && id !== ids[1] ? [{ w: word(N(c.o)), who: c.by }] : [], mole: ids.find((x) => x !== id), bet: true });
      }
    }
    h.until('reveal');
    const rv = h.g.viewFor(ids[0]).reveal;
    if (mode !== 'kette' || r === 3) assert.ok(rv.total >= 1);
    if (rv.step < rv.total) assert.ok(!rv.all && !rv.msgs, 'Auflösung nicht vorab verraten');
    step();
    while (h.g.phase === 'reveal') h.do('Tim', { t: 'next' });
    if (h.g.phase === 'vote') { step(); if (!idle) { for (const id of ids) { const m = h.g.viewFor(id).vote?.moments.find((x) => x.id !== id); if (m && h.g.phase === 'vote') h.do(id, { t: 'vote', k: m.k }); } } }
    h.until('score'); step();
    h.do('Tim', { t: 'next' });
  }
  assert.equal(h.g.phase, 'end'); step();
  const v = h.g.viewFor(ids[0]);
  assert.equal(v.ranking.length, n);
  assert.ok(v.ranking.every((x) => x.title?.t && x.title.why));
  assert.equal(new Set(v.ranking.map((x) => x.title.t)).size, n, 'jeder Titel nur einmal');
  assert.ok(v.log.length >= 1);
  if (!idle) { assert.ok(v.best.length === 3 && v.ranking[0].score > 0); assert.ok(h.g.players.every((p) => p.score > 0), 'niemand geht leer aus'); }
  if (!cheeky) assert.ok(!v.log.some((c) => CHEEKY_KEYS.has(c.r) && !WORDS[c.r]), 'freches Wort im Familienmodus');
  h.g.message('Tim', { t: 'again' });
  assert.equal(h.g.phase, 'lobby');
  assert.ok(h.g.players.every((p) => p.score === 0));
  return phases;
}
for (const mode of Object.keys(MODES)) {
  for (const n of [3, 8]) {
    for (let seed = 1; seed <= 6; seed++) play(mode, n, { seed: seed * 13 + n, cheeky: seed % 2 === 0 });
    play(mode, n, { idle: true, seed: 4 });
    const ph = play(mode, n, { restart: true, seed: 5 });
    for (const p of mode === 'blitz' ? ['brief', 'chat', 'reveal', 'vote', 'score', 'end'] : ['curse', 'brief', 'chat', 'guess', 'reveal', 'vote', 'score', 'end']) assert.ok(ph.has(p), `${mode}: ${p} nicht neu gestartet`);
    play(mode, n, { restart: true, idle: true, seed: 6 });
  }
  console.log(`✓ ${MODES[mode].name}: 3 und 8 Personen, ohne Eingaben, Neustart in jeder Phase`);
}

// ---------- Fluch bleibt, Kette, Punkte ----------
{
  const { h, ids } = lobby(3, 3, { mode: 'klassisch', rounds: 2 });
  chooseAll(h, ids); h.until('chat');
  const [c] = h.g.d.curses; say(h, c.v, `Hier: ${word(N(c.o))}`);
  h.until('score');
  assert.ok(h.g.d.gains[c.by].some((x) => x.l === 'Fluch blieb unbemerkt' && x.p === 125));
  h.do('Tim', { t: 'next' });
  const kept = h.g.d.curses.find((x) => x.id === c.id);
  assert.ok(kept.known, 'Fluch klebt weiter');
  h.until('chat');
  assert.deepEqual(h.g.viewFor(c.v).notes.stuck[0], { o: word(N(c.o)), r: word(N(c.r)) });
  say(h, c.v, `Nochmal ${word(N(c.o))}`);
  assert.equal(h.g.viewFor(c.by).msgs[0].t, `Nochmal ${word(N(c.r))}`);

  const k = lobby(4, 8, { mode: 'kette', rounds: 2 });
  chooseAll(k.h, k.ids); k.h.until('chat');
  for (const x of k.h.g.d.curses) { say(k.h, x.v, `Los: ${word(N(x.o))}`); say(k.h, x.by, `Aha, ${word(N(x.r))}`); k.h.advance(3000); }
  k.h.until('reveal');
  const v = k.h.g.viewFor(k.ids[0]);
  assert.equal(v.reveal.total, 0); assert.equal(v.reveal.hidden, 4);
  for (const x of k.h.g.d.curses) for (const who of [x.v, 'tv-1', 'zu']) { // keine Ansicht zeigt dem Opfer sein Ersatzwort
    const j = JSON.stringify(k.h.g.viewFor(who).reveal.msgs);
    assert.ok(!forms(N(x.r)).filter(Boolean).some((f) => new RegExp(`(?<!\\p{L})${f}(?!\\p{L})`, 'u').test(j)), 'Kettenfluch vorab verraten');
  }
  k.h.until('chat'); assert.equal(k.h.g.d.curses.length, 8);
  k.h.until('reveal'); assert.equal(k.h.g.d.reveal.steps.length + k.h.g.d.reveal.more.length, 8, 'am Ende kommt alles raus');
  assert.equal(k.h.g.d.reveal.steps.length, 4, 'auf der Bühne nur, was gefallen ist');
  console.log('✓ Unerkannte Flüche bleiben, Kettenfluch hält bis zum Schluss dicht');
}
// ---------- Chat: Grenzen, Abbrüche, Unsinn ----------
{
  const { h, ids } = lobby(3, 11, { mode: 'klassisch', rounds: 1, minutes: 999, unsinn: 1 });
  assert.equal(h.g.settings.minutes, 3); assert.ok(LIMITS.minutes.includes(3));
  assert.throws(() => h.g.message('Lea', { t: 'settings', patch: {} }));
  h.until('chat');
  assert.equal(h.g.message('Tim', { t: 'msg', text: 'alt', cid: 'x', expect: { phase: 'chat', round: 9 } }), false);
  assert.equal(h.do('zu', { t: 'msg', text: 'hi', cid: 'x' }), false);
  h.do('Tim', { t: 'msg', text: `<img src=x onerror=1> ${'x'.repeat(999)}`, cid: 'a' });
  h.do('Tim', { t: 'msg', text: 'nochmal', cid: 'a' });
  assert.equal(h.g.d.msgs.length, 1, 'gleiche Nachricht zählt einmal'); assert.equal(h.g.d.msgs[0].t.length, MAX_TEXT);
  for (const bad of [null, {}, [], '', '   ', '\u200b']) h.do('Tim', { t: 'msg', text: bad ?? undefined, cid: `b${Math.random()}` });
  assert.ok(h.g.d.msgs.length <= 3); const before = h.g.d.msgs.length;
  for (let i = 0; i < 9; i++) say(h, 'Lea', `Spam ${i}`);
  assert.equal(h.g.d.msgs.length, before + 5); assert.ok(h.out.some(([id, m]) => id === 'Lea' && m.type === 'slow'));
  h.do('Lea', { t: 'react', n: 1, e: '😂' }); h.do('zu', { t: 'react', n: 1, e: '👍' }); h.do('Lea', { t: 'react', n: 1, e: 'böse' }); h.do('Tim', { t: 'react', n: 1, e: '😂' });
  assert.deepEqual(h.g.viewFor('Tim').msgs[0].rx, { '😂': ['Lea'], '👍': ['zu'] });
  for (const t of ['curse', 'guess', 'vote', 'claim', 'quatsch', undefined]) assert.equal(h.do('Tim', { t, picks: 5, w: '', k: 'x' }), false);
  // Zwei gehen, das Spiel läuft bis zum Ende weiter
  h.g.leave('Lea'); h.g.leave('Mia');
  assert.equal(h.g.phase, 'chat');
  h.do('Tim', { t: 'ready' }); assert.equal(h.g.phase, 'guess');
  h.do('Tim', { t: 'guess', picks: 'x', bet: 3 }); assert.equal(h.g.phase, 'reveal');
  h.g.join('Lea', 'Lea'); assert.equal(h.g.viewFor('Lea').you.role, 'player');
  h.until('end');
  console.log('✓ Chat: Längenlimit, Ratenbegrenzung, doppelte Nachrichten, Verlassen und Zurückkommen');
}
// ---------- Auswahl der Flüche ----------
{
  for (const s of SCENARIOS) for (const r of s.roles) assert.ok(r.w.length >= 5, `${s.id}/${r.t}: zu wenige naheliegende Wörter`);
  const hard = {};
  for (const mode of ['klassisch', 'kette', 'selbst', 'maulwurf', 'einer']) for (const n of [3, 6, 8]) for (let seed = 1; seed <= 60; seed++) {
    const { h, ids } = lobby(n, seed * 17 + n, { mode, rounds: 1 }), g = h.g, sc = SCENARIOS.find((s) => s.id === g.d.scen);
    for (const id of ids) {
      const v = g.d.targets[id], c = g.viewFor(id).curse; if (!v && mode !== 'maulwurf') continue;
      const near = g.d.opts[id].filter((x) => sc.all.includes(x.o));
      if (mode !== 'einer') assert.ok(near.length / g.d.opts[id].length >= 0.75, `${mode}/${n}/${sc.id}: nur ${near.length} naheliegende Wörter`);
      g.d.opts[id].forEach((x, i) => { assert.equal(c.opts[i].bonus, BONUS[x.lv]); assert.equal(x.lv === 2, !sc.all.includes(x.o)); assert.ok(!sc.all.includes(x.r), 'Ersatzwort gehört zum Thema'); });
      if (mode === 'maulwurf') assert.ok(c.target === null && c.job === null, 'Ziel im Maulwurf-Modus verraten');
      hard[mode] = (hard[mode] || 0) + g.d.opts[id].filter((x) => x.lv === 2).length;
    }
    // Dasselbe Opfer bekommt kein Wort doppelt angeboten
    const all = ids.filter((x) => g.d.targets[x]).flatMap((x) => g.d.opts[x].map((o) => `${g.d.targets[x]} ${o.o}`));
    assert.equal(all.length, new Set(all).size, `${mode}/${n}: Wort doppelt`);
  }
  assert.ok(Object.values(hard).every((x) => x > 0));
  // Punkte für schwere Flüche vergibt der Server
  const { h, ids } = lobby(3, 21, { mode: 'klassisch', rounds: 1 }), me = ids[0], i = h.g.d.opts[me].findIndex((x) => x.lv === 2);
  for (const id of ids) h.do(id, { t: 'curse', picks: [id === me ? i : 0], lv: 2, bonus: 999 });
  h.until('chat'); for (const c of h.g.d.curses) say(h, c.v, `Hier: ${c.o}`); h.until('score');
  assert.equal(h.g.d.gains[me].find((x) => x.l === 'Schwerer Fluch gefallen').p, 50);
  assert.ok(ids.slice(1).every((id) => !h.g.d.gains[id].some((x) => x.l.includes('Fluch gefallen'))));
  // „Frech“ nie bei Themen mit Kindern
  for (let seed = 1; seed <= 150; seed++) { const x = lobby(3, seed * 5, { mode: 'klassisch', cheeky: true }); assert.ok(!SCENARIOS.find((s) => s.id === x.h.g.d.scen).kids); }
  assert.deepEqual(SCENARIOS.filter((s) => s.kids).map((s) => s.id), ['klassenfahrt', 'schulfest']);
  console.log('✓ Flüche: mindestens drei von vier naheliegend, Zuschlag vom Server, kein „Frech“ mit Kindern');
}
// ---------- Antwortideen ----------
{
  let seen = 0;
  for (const mode of Object.keys(MODES)) for (let seed = 1; seed <= 12; seed++) {
    const { h, ids } = lobby(4, seed * 23, { mode, rounds: 1 }); chooseAll(h, ids); h.until('chat');
    for (const c of [...h.g.d.curses]) {
      say(h, c.v, `Ich kümmere mich um ${word(N(c.o))}`); h.advance(2000);
      for (const id of [...ids, 'zu', 'tv-1']) {
        const v = h.g.viewFor(id);
        if (!ids.includes(id)) { assert.ok(!('lure' in v)); continue; }
        // Nur aus dem gelesenen Text gerechnet: Mit leeren Fluchlisten kommt dasselbe heraus
        const keep = h.g.d.curses; h.g.d.curses = []; assert.deepEqual(h.g.lure(id, v.msgs), v.lure); h.g.d.curses = keep;
        if (id === c.v) assert.equal(v.lure, null, 'eigene Nachricht löst nichts aus');
        else if (!c.only && typeof c.r === 'string') { assert.equal(v.lure.n, v.msgs.at(-1).n); assert.equal(new Set(v.lure.say).size, 3); assert.ok(v.lure.say.every((t) => countHits(t, N(c.r), N(c.o)) === 1), v.lure.say.join(' / ')); seen++; }
      }
    }
  }
  assert.ok(seen > 200);
  // Wer auf den Vorschlag hin gefragt wird, liest sein eigenes Wort und bekommt selbst keinen Vorschlag
  const { h, ids } = lobby(3, 4, { mode: 'klassisch', rounds: 1 }); chooseAll(h, ids); h.until('chat');
  const c = h.g.d.curses[0], other = ids.find((x) => x !== c.v);
  say(h, c.v, `Hier: ${c.o}`); say(h, other, h.g.viewFor(other).lure.say[0], 1);
  assert.equal(h.g.viewFor(c.v).lure, null); assert.equal(countHits(h.g.viewFor(c.v).msgs.at(-1).t, N(c.r), N(c.o)), 0);
  console.log('✓ Antwortideen: hängen nur am gelesenen Text, nie an den Flüchen');
}
// ---------- Momente ----------
{
  let n = 0, react = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { h, ids } = lobby(3 + (seed % 5), seed * 29, { mode: ['klassisch', 'einer', 'maulwurf'][seed % 3], rounds: 1 }); chooseAll(h, ids); h.until('chat');
    for (let k = 0; k < 3; k++) for (const c of h.g.d.curses.filter((x) => !x.only)) { say(h, c.v, `Runde ${k} mit ${c.o}`); h.advance(1500); const o = ids.find((x) => x !== c.v); if (k !== 1) say(h, o, `Wieso ${word(N(c.r))}, Teil ${k}?`, h.g.d.n); h.advance(1500); }
    h.until('reveal'); const ms = h.g.d.moments; n += ms.length;
    const rows = ms.flatMap((m) => m.lines.map((l) => l.id + l.parts.map((p) => p.t).join('')));
    assert.equal(rows.length, new Set(rows).size, 'Nachricht steht in zwei Momenten');
    assert.ok(ms.length >= 2 && ms.length <= 4);
    for (const m of ms) { const top = m.lines.filter((l) => l.main); assert.equal(top.length, 1); assert.equal(top[0].id, m.id); assert.ok(m.lines.length <= 4); react += m.lines.some((l) => l.id !== m.id && l.parts.some((p) => p.t.includes('Wieso'))); }
  }
  assert.ok(react / n > 0.8, `nur ${react} von ${n} Momenten mit Reaktion`);
  console.log(`✓ Momente: ${n} geprüft, keine Überschneidung, ${react} mit Reaktion`);
}
// ---------- Fliegende Reaktionen ----------
{
  const { h, ids } = lobby(3, 9, { mode: 'klassisch', rounds: 1 }), sent = () => h.out.filter(([, m]) => m.type === 'fly');
  assert.equal(h.do('Tim', { t: 'fly', e: FLIES[0] }), false); assert.equal(sent().length, 0, 'nur in der Auflösung');
  chooseAll(h, ids); h.until('reveal');
  for (const [id, e] of [['Tim', '<b>'], ['Tim', undefined], ['fremd', FLIES[0]], ['tv-1', FLIES[0]]]) h.do(id, { t: 'fly', e });
  assert.equal(sent().length, 0);
  for (let i = 0; i < 20; i++) h.do('Tim', { t: 'fly', e: FLIES[1] });
  assert.equal(sent().length, 4, 'pro Person höchstens vier je Sekunde'); assert.deepEqual(sent()[0], [null, { type: 'fly', id: 'Tim', e: FLIES[1] }]);
  h.advance(1100); h.do('zu', { t: 'fly', e: FLIES[2] }); assert.equal(sent().at(-1)[1].id, null, 'Publikum bleibt namenlos'); assert.equal(sent().length, 5);
  for (let k = 0; k < 40; k++) h.g.join(`p${k}`, `P${k}`, true);
  for (let k = 0; k < 40; k++) h.do(`p${k}`, { t: 'fly', e: FLIES[0] });
  assert.equal(sent().length, 5 + 24, 'insgesamt höchstens 25 je Sekunde');
  console.log('✓ Fliegende Reaktionen: geprüft und gedrosselt');
}
// ---------- Alte Spielstände ----------
// Stand aus Version 3.0 nachgebaut: ohne neuere Felder, dazu Wörter und ein Thema, die es nicht mehr gibt
{
  let count = 0;
  for (const mode of Object.keys(MODES)) for (const broken of [false, true]) for (const ph of ['lobby', 'curse', 'brief', 'chat', 'guess', 'reveal', 'vote', 'score', 'end']) {
    const { h, ids } = lobby(4, 77, { mode, rounds: 2 });
    if (ph === 'lobby') h.g.reset();
    else for (let i = 0; i < 4000 && h.g.phase !== ph; i++) {
      if (h.g.phase === 'curse') chooseAll(h, ids);
      else if (h.g.phase === 'chat' && !h.g.d.msgs.length) for (const c of [...h.g.d.curses]) { say(h, c.v, `Ich nehme ${word(N(c.o))}`); h.do(ids.find((x) => x !== c.v), { t: 'react', n: h.g.d.n, e: '😂' }); h.advance(1500); }
      else h.advance(500);
    }
    if (h.g.phase !== ph) { assert.ok(mode === 'blitz', `${mode}: ${ph} nicht erreicht`); continue; } // Blitz kennt weder Fluchwahl noch Raten
    const old = JSON.parse(JSON.stringify(h.g.toJSON()), function (k, v) { return k === 'lv' ? undefined : v; });
    if (broken) {
      old.d.recent = [...(old.d.recent || []), 'gibtsnicht']; old.d.unbekannt = { x: 1 };
      if (ph !== 'lobby') { old.d.scen = 'gibtsnicht'; old.d.played = ['gibtsnicht']; }
      if (old.d.curses?.[0]) { old.d.curses[0].o = 'Gibtsnicht'; if (old.d.curses[1]) old.d.curses[1].r = 'Gibtsnicht'; }
      for (const l of Object.values(old.d.opts || {})) if (l[0]) l[0].o = 'Gibtsnicht';
      if (old.d.log?.[0]) old.d.log[0].o = 'Gibtsnicht';
      delete old.d.stats; delete old.d.nudges;
    }
    h.load(old, ids); assert.equal(h.g.phase, ph);
    const look = () => { for (const id of [...ids, 'zu', 'tv-1']) JSON.stringify(h.g.viewFor(id)); assertNoLeak(h, ids, `alt/${mode}/${ph}`); };
    look();
    if (ph === 'lobby') { h.g.message('Tim', { t: 'start' }); look(); }
    if (h.g.phase === 'curse') chooseAll(h, ids);
    if (h.g.phase === 'chat') { say(h, ids[0], 'Weiter geht es mit dem Auto'); look(); }
    for (let i = 0; i < 6000 && h.g.phase !== 'end'; i++) { h.advance(500); if (i % 20 === 0) look(); }
    assert.equal(h.g.phase, 'end', `${mode}/${ph}: alter Stand läuft nicht bis zum Ende`); look(); count++;
  }
  console.log(`✓ Alte Spielstände: ${count} geladen und zu Ende gespielt`);
}
console.log('Alles grün.');
process.exit(0);
