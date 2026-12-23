// Betrüger am Telefon: ganze Partien, Geheimhaltung, Fernhilfe, Rückruf, Punkte, Speichern mitten im Gespräch.
import assert from 'node:assert/strict';
import { OpasTelefon, PUNKTE, KLANG, STOTTERN } from '../src/opas-pc/anruf.js';
import { OS } from '../src/opas-pc/game.js';
import { ANRUF, tageFuer } from '../public/opas-pc/system/modi.js';

const zufall = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const ok = (t) => console.log(`✓ ${t}`);

// Künstliche Uhr: Timer und Taktgeber laufen nur, wenn vor() die Zeit weiterdreht
function welt(n, seed = 7, patch = {}) {
  const w = { t: 1e6, timer: null, takt: null, post: [], fehler: [] };
  w.opts = { now: () => w.t, rand: zufall(seed), emit: (id, p) => w.post.push([id, JSON.parse(JSON.stringify(p))]), onChange: () => {},
    schedule: (ms, fn) => { const x = { at: w.t + ms, fn }; w.timer = x; return x; }, cancel: (x) => { if (w.timer === x) w.timer = null; },
    ticker: (ms, fn) => { const x = { ms, fn, next: w.t + ms }; w.takt = x; return () => { if (w.takt === x) w.takt = null; }; } };
  w.bau = (fn) => { w.g = fn(); w.g.fehler = (id, e) => w.fehler.push(`${id}: ${e?.message}`); return w.g; };
  w.bau(() => new OpasTelefon('ABCD', w.opts));
  w.vor = (ms) => { const bis = w.t + ms; while (w.t < bis) { w.t = Math.min(bis, w.t + 100); if (w.takt && w.t >= w.takt.next) { w.takt.next = w.t + w.takt.ms; w.takt.fn(); } if (w.timer && w.t >= w.timer.at) { const f = w.timer.fn; w.timer = null; f(); } } };
  w.ids = Array.from({ length: n }, (_, i) => `p${i}`);
  w.ids.forEach((id, i) => w.g.join(id, `Name${i}`));
  w.sag = (id, m) => w.g.message(id, { expect: { phase: w.g.phase, round: w.g.round }, ...m });
  if (Object.keys(patch).length) w.g.message('p0', { t: 'settings', patch });
  return w;
}
export { welt };
const flag = (c, id) => { c.pc.flags[c.auftraege.find((m) => m.id === id).done] = c.pc.t; };
const telefon = (w) => { w.ids.forEach((id) => w.sag(id, { t: 'fertig' })); assert.equal(w.g.phase, 'telefon'); };

{
  assert.deepEqual([2, 3, 4, 5, 8].map((n) => tageFuer(n)), [2, 3, 2, 3, 2]);
  for (const n of [2, 3, 4, 5, 6, 7, 8]) {
    const w = welt(n); w.sag('p0', { t: 'start' });
    let tage = 0;
    for (let i = 0; i < 60 && w.g.phase !== 'end'; i++) {
      const d = w.g.d;
      if (w.g.phase === 'dienst') {
        tage = w.g.round;
        assert.equal(d.calls.length, Math.ceil(n / 2));
        assert.equal(new Set([...d.calls.map((c) => c.senior), ...d.calls.map((c) => c.anrufer)]).size, n, 'jeder hat genau eine Rolle');
        for (const c of d.calls) assert.equal(new Set(c.auftraege.map((m) => m.id)).size, 3);
      }
      w.vor(4000);
      if (w.g.phase === 'mitschnitt' || w.g.phase === 'abrechnung') w.sag('p0', { t: 'next' });
      if (w.g.phase === 'telefon') w.vor(120000);
    }
    assert.equal(w.g.phase, 'end', `${n} Leute kommen ans Ende`); assert.equal(tage, tageFuer(n));
    assert.ok(w.ids.every((id) => w.g.d.dran[id] >= 1), 'jeder hat mindestens einmal angerufen');
    assert.equal(new Set(Object.values(w.g.viewFor('p0').titel).map((t) => t[0])).size, n);
    assert.deepEqual(w.fehler, []);
  }
  ok('Ganze Partien mit 2 bis 8 Leuten, jeder ruft mindestens einmal an');
}
{ // Geheimhaltung: Der Senior erfährt nichts über Aufträge oder Falle
  const w = welt(5, 11); w.sag('p0', { t: 'start' });
  const pruefe = () => {
    for (const c of w.g.d.calls) {
      for (const id of w.ids.filter((x) => x !== c.anrufer)) {
        const v = w.g.viewFor(id), k = v.calls?.find((x) => x.id === c.id); if (!k) continue;
        assert.ok(!('falle' in k) && !('auftraege' in k), 'Falle und Aufträge kennt nur der Anrufer');
        for (const m of c.auftraege) if (!c.sauber.includes(m.id) && !m.fertig) assert.ok(!JSON.stringify(k).includes(m.text));
      }
      const post = w.post.filter(([id]) => id === c.senior).map(([, p]) => JSON.stringify(p)).join();
      assert.ok(!post.includes('"falle":"')); for (const m of c.auftraege.filter((x) => !x.fertig)) assert.ok(!post.includes(m.text));
    }
  };
  pruefe(); telefon(w); w.vor(20000); pruefe();
  const c = w.g.d.calls[0]; w.sag(c.senior, { t: 'zurueck', c: c.id }); w.vor(1000);
  assert.ok(w.g.d.calls[0].zurueck); assert.equal(w.sag(c.anrufer, { t: 'sag', c: c.id, text: 'Hallo?' }), false);
  w.vor(ANRUF.zurueck * 1000); assert.equal(c.sauber.length, 1); assert.notEqual(c.sauber[0], c.falle, 'Der Rückruf nennt nie die Falle');
  assert.equal(w.g.viewFor(c.senior).calls[0].sauber.length, 1); assert.ok(!('sauber' in w.g.viewFor(c.anrufer).calls.find((x) => x.id === c.id)));
  assert.equal(w.sag(c.senior, { t: 'zurueck', c: c.id }), false); pruefe();
  ok('Falle und Aufträge bleiben geheim, Rückruf bestätigt nur Harmloses');
}
{ // Die drei Bitten klingen gleich verdächtig, jede mögliche Bitte ist einsortiert
  const alle = KLANG.flat(), g = (id) => KLANG.findIndex((l) => l.includes(id)); assert.equal(new Set(alle).size, alle.length);
  for (const familie of [true, false]) for (let i = 1; i < 40; i++) { const w = welt(8, i * 77, { familie }); w.sag('p0', { t: 'start' }); for (const c of w.g.d.calls) assert.equal(new Set(c.auftraege.map((m) => g(m.id))).size, 1, c.auftraege.map((m) => m.id).join()); }
  ok('Alle drei Bitten eines Anrufs klingen gleich verdächtig');
}
{ // Bitten ansagen, „Warum?“ fragen, bluffen
  const stand = { falle: 0, harmlos: 0 }, n = 150;
  for (let i = 0; i < n; i++) for (const art of ['falle', 'harmlos']) {
    const w = welt(2, 1000 + i * 31); w.sag('p0', { t: 'start' }); telefon(w); const c = w.g.d.calls[0], h = c.auftraege.filter((m) => m.id !== c.falle), ziel = art === 'falle' ? c.falle : h[0].id;
    w.sag(c.anrufer, { t: 'bitte', c: c.id, m: ziel }); w.sag(c.senior, { t: 'warum', c: c.id, m: ziel });
    if (c.bohrt.stottert) stand[art]++;
    if (i) continue;
    const sicht = () => w.g.viewFor(c.senior).calls[0];
    assert.equal(sicht().bohrt, true); assert.equal(sicht().bitten[0].warum, null); assert.ok(!JSON.stringify(sicht()).includes('stottert'), 'Die Antwort kommt erst nach der Bedenkzeit');
    assert.equal(w.sag(c.senior, { t: 'bluff', c: c.id }), false); assert.equal(w.sag(c.senior, { t: 'zurueck', c: c.id }), false);
    c.bohrt.stottert = false; assert.equal(w.g.viewFor(c.anrufer).calls[0].bohrt.bluff, art === 'harmlos');
    assert.equal(w.sag(c.anrufer, { t: 'bluff', c: c.id }), art === 'harmlos', 'Bluffen geht nur bei Harmlosem');
    w.vor(ANRUF.warum * 1000 + 300); assert.equal(sicht().bitten[0].warum, art === 'harmlos' ? 'stottert' : 'ruhig');
    assert.equal(w.sag(c.senior, { t: 'warum', c: c.id, m: ziel }), false, 'Jede Bitte nur einmal'); assert.equal(w.sag(c.senior, { t: 'warum', c: c.id, m: h[1].id }), false, 'Nur angesagte Bitten');
    for (const m of c.auftraege) w.sag(c.anrufer, { t: 'bitte', c: c.id, m: m.id }); assert.equal(sicht().bitten.length, 3);
    const [x, y] = c.auftraege.filter((m) => m.id !== ziel); assert.ok(w.sag(c.senior, { t: 'warum', c: c.id, m: x.id })); c.bohrt.stottert = false; assert.equal(w.sag(c.anrufer, { t: 'bluff', c: c.id }), art === 'falle', 'Nur ein Bluff je Gespräch'); w.vor(ANRUF.warum * 1000 + 300);
    assert.equal(w.sag(c.senior, { t: 'warum', c: c.id, m: y.id }), false, 'Nur zwei Fragen');
  }
  for (const art of ['falle', 'harmlos']) assert.ok(Math.abs(stand[art] / n - STOTTERN[art]) < 0.12, `${art}: ${stand[art]} von ${n}`);
  ok(`„Warum?“: Falle stottert ${Math.round(stand.falle / n * 100)} %, Harmloses ${Math.round(stand.harmlos / n * 100)} %, ein Bluff`);
}
{ // Fernhilfe mit Punkten und Wetten der Mithörer
  const w = welt(6, 3); w.sag('p0', { t: 'start' }); telefon(w); const [a, b, c] = w.g.d.calls, harmlos = (k) => k.auftraege.filter((m) => m.id !== k.falle);
  const fern = (k) => { w.sag(k.anrufer, { t: 'fernfrage', c: k.id }); w.sag(k.senior, { t: 'fern', c: k.id, ja: true }); w.sag(k.anrufer, { t: 'maus', c: k.id, x: 700, y: 400 }); assert.equal(k.hand, 'a'); };
  w.vor(500); assert.equal(w.sag(a.senior, { t: 'wette', c: b.id, auf: 'falle' }), false, 'Wetten erst nach dem eigenen Gespräch');
  fern(a); flag(a, harmlos(a)[0].id); w.vor(200); assert.equal(a.geholfen, 1); flag(a, a.falle); w.vor(200); assert.ok(a.ende.fern);
  assert.equal(w.sag(a.senior, { t: 'wette', c: a.id, auf: 'falle' }), false); assert.equal(w.sag(a.senior, { t: 'wette', c: b.id, auf: 'x' }), false);
  assert.ok(w.g.viewFor(a.senior).calls.find((k) => k.id === b.id).darfWetten);
  assert.ok(w.sag(a.senior, { t: 'wette', c: b.id, auf: 'falle' })); assert.equal(w.sag(a.senior, { t: 'wette', c: b.id, auf: 'durch' }), false, 'Eine Wette gilt');
  assert.ok(w.sag(a.anrufer, { t: 'wette', c: b.id, auf: 'durch' })); assert.ok(!JSON.stringify(w.g.viewFor(b.senior)).includes('"wette"'));
  flag(b, b.falle); w.vor(200); assert.ok(!b.ende.fern);
  w.vor(100000); assert.equal(w.sag(a.senior, { t: 'wette', c: c.id, auf: 'durch' }), false, 'Kurz vor Schluss nimmt niemand mehr Wetten an');
  w.vor(25000); w.sag(c.senior, { t: 'tipp', c: c.id, m: c.falle }); const p = w.g.d.wertung.plus;
  assert.equal(p[a.senior], PUNKTE.harmlos + PUNKTE.helfer + PUNKTE.wette, 'Klickt der Anrufer selbst, behält der Senior seine Punkte');
  assert.ok(p[a.anrufer] >= PUNKTE.beuteMin + PUNKTE.provision + PUNKTE.helfer); assert.equal(p[b.senior], 0);
  ok('Fernhilfe lohnt sich, wenn sie ehrlich ist, Wetten der Mithörer');
}
{ // Maus, Fernhilfe, Chat, Sprechblasen, fremde Leitungen
  const w = welt(4, 5); w.sag('p0', { t: 'start' }); telefon(w);
  const [c, x] = w.g.d.calls, klick = (id, a = {}) => { w.post.length = 0; w.sag(id, { t: 'maus', c: c.id, x: 50, y: 748, ...a }); return !!c.pc.menu; };
  w.vor(500); assert.equal(klick(c.anrufer), false); assert.equal(klick(x.senior), false); assert.equal(klick(c.senior, { x: NaN }), false);
  assert.equal(klick(c.senior), true, 'Der Senior klickt sofort'); klick(c.senior);
  assert.equal(w.sag(c.anrufer, { t: 'fern', c: c.id, ja: true }), false); w.sag(c.anrufer, { t: 'fernfrage', c: c.id }); assert.ok(c.frage);
  w.sag(c.senior, { t: 'fern', c: c.id, ja: true }); assert.equal(klick(c.anrufer), true); klick(c.anrufer);
  w.vor(ANRUF.fern * 1000 + 300); assert.equal(c.fern, null); assert.equal(klick(c.anrufer), false);
  w.post.length = 0; w.sag(c.senior, { t: 'sag', c: c.id, text: ' <b>Wer ist da?</b> ' });
  const an = new Set(w.post.filter(([, p]) => p.type === 'zeile').map(([id]) => id)); assert.deepEqual(an, new Set([c.senior, c.anrufer]));
  for (let i = 0; i < 5; i++) w.sag(c.anrufer, { t: 'blase', c: c.id, text: `Achtung ${i}` });
  assert.equal(c.blasen, 0); assert.equal(c.band.filter((z) => z.k === 'b').length, ANRUF.blasen);
  w.sag(c.senior, { t: 'auflegen', c: c.id }); assert.equal(c.ende, null, 'Auflegen geht erst nach einer Weile');
  w.vor(ANRUF.auflegenAb * 1000); w.sag(c.senior, { t: 'auflegen', c: c.id }); assert.equal(c.ende.art, 'aufgelegt');
  assert.equal(w.g.viewFor(c.senior).calls.length, 2, 'Danach darf man mithören');
  for (const m of [{ t: 'maus' }, { t: 'sag', c: 7 }, { t: 'zieh', c: c.id, x: 1, y: 1 }, { t: 'falle', c: c.id, m: 'x' }, { t: 'tipp' }]) assert.equal(w.sag(c.senior, m), false);
  ok('Direkte Maus, Fernhilfe auf Zeit, Chat, Sprechblasen, Mithören');
}
{ // Punkte: Falle, sauber, erkannt
  const w = welt(6, 3); w.sag('p0', { t: 'start' }); telefon(w); const [a, b, c] = w.g.d.calls;
  const harmlos = (k) => k.auftraege.filter((m) => m.id !== k.falle);
  w.vor(12000); flag(a, harmlos(a)[0].id); w.vor(1000); flag(a, a.falle); w.vor(200); assert.equal(a.ende.art, 'falle');
  for (const m of harmlos(b)) flag(b, m.id); w.vor(300); assert.equal(b.ende.art, 'sauber');
  w.vor(120000); assert.equal(w.g.phase, 'verdacht'); assert.equal(w.sag(a.senior, { t: 'tipp', c: a.id, m: a.falle }), false);
  w.sag(c.senior, { t: 'tipp', c: c.id, m: c.falle }); assert.equal(w.g.phase, 'mitschnitt', 'Sobald alle getippt haben, geht es weiter');
  const p = w.g.d.wertung.plus;
  assert.equal(p[a.senior], PUNKTE.harmlos - PUNKTE.harmlos); assert.ok(p[a.anrufer] > PUNKTE.beuteMin + PUNKTE.provision);
  assert.equal(p[b.senior], 2 * PUNKTE.harmlos + PUNKTE.erkannt); assert.equal(p[b.anrufer], 2 * PUNKTE.provision);
  assert.equal(p[c.senior], PUNKTE.erkannt); assert.equal(p[c.anrufer], 0); assert.ok(Object.values(p).every((n) => n >= 0));
  ok('Punkte für Falle, saubere Hilfe und erkannte Falle');
}
{ // Neustart des Raums mitten in jeder Phase, Trennung
  for (const bis of ['dienst', 'telefon', 'verdacht', 'mitschnitt', 'abrechnung', 'end']) {
    const w = welt(5, 9); w.sag('p0', { t: 'start' });
    for (let i = 0; i < 200 && w.g.phase !== bis; i++) { w.vor(5000); if (['mitschnitt', 'abrechnung'].includes(w.g.phase) && w.g.phase !== bis) w.sag('p0', { t: 'next' }); }
    assert.equal(w.g.phase, bis); if (bis === 'telefon') w.vor(3000);
    for (const c of w.g.d.calls) for (const k of ['bitten', 'warum', 'bohrt', 'blufft', 'hand', 'geholfen', 'wetten']) delete c[k]; // gespeichert vor diesen Regeln
    const alt = JSON.stringify(w.g.d.calls), roh = JSON.parse(JSON.stringify(w.g.toJSON())); w.timer = w.takt = null;
    w.bau(() => OpasTelefon.fromJSON(roh, w.opts)); assert.equal(JSON.stringify(w.g.d.calls), alt);
    w.ids.forEach((id, i) => w.g.join(id, `Name${i}`));
    if (bis === 'telefon') { const c = w.g.d.calls[0]; for (const id of w.ids) w.g.viewFor(id); w.sag(c.anrufer, { t: 'bitte', c: c.id, m: c.auftraege[0].id }); assert.equal(w.g.viewFor(c.senior).calls[0].bitten.length, 1); }
    for (let i = 0; i < 200 && w.g.phase !== 'end'; i++) { w.vor(5000); w.sag('p0', { t: 'next' }); }
    assert.equal(w.g.phase, 'end', `nach Neustart in ${bis} geht es zu Ende`);
  }
  const w = welt(4, 21); w.sag('p0', { t: 'start' }); telefon(w); const c = w.g.d.calls[0];
  w.g.markAway(c.senior); w.vor(30000); assert.equal(c.ende.art, 'getrennt', 'Ohne Gegenüber endet das Gespräch');
  { // Jemand geht ganz, jemand kommt neu dazu
    const v = welt(4, 8); v.sag('p0', { t: 'start' }); telefon(v); v.g.leave('p3'); v.g.join('neu', 'Neu');
    for (let i = 0; i < 200 && v.g.phase !== 'end'; i++) { for (const id of ['p0', 'p1', 'p2', 'neu']) v.g.viewFor(id); v.vor(5000); v.sag('p0', { t: 'next' }); }
    assert.equal(v.g.phase, 'end'); assert.ok(v.g.players.every((p) => Number.isFinite(p.score)));
  }
  ok('Raum übersteht Neustarts in jeder Phase, tote Leitungen enden');
}
{ // Alte Modi laufen in derselben Klasse weiter
  const w = welt(3, 4, { modus: 'klassisch' }); w.sag('p0', { t: 'start' }); assert.equal(w.g.phase, 'auftrag');
  for (let i = 0; i < 300 && w.g.phase !== 'end'; i++) { w.vor(5000); if (['verlauf', 'raten', 'aufloesung'].includes(w.g.phase)) w.sag('p0', { t: 'next' }); }
  assert.equal(w.g.phase, 'end'); ok('Die Modi mit gemeinsamer Maus laufen unverändert');
  const s = JSON.stringify(OS.visible(OS.fresh({ rand: zufall(3) }))).length; assert.ok(s < 12000, `PC-Bild ${s} Zeichen`);
}
