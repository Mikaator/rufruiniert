// Opas PC: Betriebssystem, Zeiger, Aufträge und komplette Partien in jedem Modus, mit Fake-Timern.
import assert from 'node:assert/strict';
import { OpasPC, OS } from '../src/opas-pc/game.js';
import { createOS, W, H } from '../public/opas-pc/os.js';
import { MODI } from '../public/opas-pc/system/modi.js';
import { neuerZeiger, vektor, kraft, bewege, verweile, tempo } from '../src/opas-pc/zeiger.js';
import { topf, seite } from '../src/opas-pc/missionen.js';

const zufall = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const ok = (t) => console.log(`✓ ${t}`);
const JSONkopie = (x) => JSON.parse(JSON.stringify(x));

// ---------- Zeigerphysik ----------
{
  assert.equal(vektor(NaN, 1), null); assert.equal(vektor(Infinity, 0), null); assert.equal(vektor('1', 0), null);
  const v = vektor(300, 400); assert.ok(Math.abs(Math.hypot(v.x, v.y) - 1) < 1e-9);
  const z = neuerZeiger(), x = z.x;
  for (let i = 0; i < 60; i++) bewege(z, kraft([{ x: 1, y: 0 }, { x: -1, y: 0 }], 2), 0.05);
  assert.equal(z.x, x, 'Gegensätzliches Ziehen hebt sich auf');
  for (let i = 0; i < 10; i++) bewege(z, kraft([{ x: 1, y: 0 }], 1), 0.05);
  assert.ok(z.x > x + 60);
  const v1 = tempo(z); for (let i = 0; i < 20; i++) bewege(z, { x: 0, y: 0 }, 0.05);
  assert.ok(tempo(z) < v1 / 20, 'Reibung bremst');
  for (const [a, b] of [[1, 1], [-1, -1], [1, -1]]) for (let i = 0; i < 300; i++) { bewege(z, { x: a * 3, y: b * 3 }, 0.15); assert.ok(z.x >= 0 && z.x < W && z.y >= 0 && z.y < H && Number.isFinite(z.x)); }
  ok('Zeigerphysik: hebt sich auf, bremst, bleibt im Bild');
}
// ---------- Verweil-Klick ----------
{
  const z = neuerZeiger(), A = { key: 'a' }, B = { key: 'b' };
  const bis = (h, max = 200) => { for (let i = 1; i <= max; i++) if (verweile(z, h, 0.05)) return i; return 0; };
  const n = bis(A); assert.ok(n >= 19 && n <= 22, `Klick nach etwa einer Sekunde, war ${n}`);
  assert.ok(bis(A) >= 60, 'kein Dauerfeuer auf derselben Stelle');
  verweile(z, null, 0.05); assert.ok(bis(A) <= 28, 'nach Verlassen wieder klickbar');
  assert.ok(bis(B) <= 28, 'andere Fläche ist frei');
  for (let i = 0; i < 12; i++) verweile(z, B, 0.05); verweile(z, null, 0.05); assert.equal(z.prog, 0);
  z.vx = 900; assert.equal(bis(A, 60), 0, 'Vorbeirasen klickt nicht');
  ok('Verweil-Klick: eine Sekunde, kein Dauerfeuer');
}
// ---------- Fenster, Treffertest, Fehler in Programmen ----------
{
  const T = createOS({
    a: { title: 'A', size: [300, 200], desktop: true, init: () => ({ n: 0 }), view: () => [{ k: 'button', x: 10, y: 10, w: 100, h: 60, action: 'plus' }, { k: 'button', x: 50, y: 20, w: 100, h: 60, action: 'oben' }, { k: 'button', x: 200, y: 100, w: 60, h: 40, action: 'aus', off: true }], act(st, a, os) { st.n++; st.a = a; if (a === 'oben') os.log('Oben geklickt.'); os.flag(`a:${a}`); } },
    b: { title: 'B', size: [300, 200], desktop: true, init: () => ({}), view: () => [{ k: 'button', x: 0, y: 0, w: 300, h: 200, action: 'x' }], act(st, a, os) { if (a === 'x') os.dialog({ title: 'Frage', text: 'Wirklich?', icon: 'ask', buttons: [{ label: 'Ja', action: 'ja' }, { label: 'Nein' }] }); if (a === 'ja') { os.flag('b:ja'); os.later(2, 'spaet'); os.close(); } if (a === 'spaet') os.notify('Pfarrer', 'Danke, Heinz.'); } },
    kaputt: { title: 'Kaputt', size: [300, 200], init: () => ({ n: 0 }), view: (st) => { if (st.n > 1) throw new Error('view'); return [{ k: 'button', x: 0, y: 0, w: 300, h: 200, action: 'x' }]; }, act(st, a, os) { st.n++; os.sys.money = -5; if (st.n === 1) throw new Error('act'); }, tick(st) { if (st.t) throw new Error('tick'); } },
    kaputt2: { title: 'Init', size: [300, 200], init() { throw new Error('init'); }, view: () => 'quatsch' },
  });
  const io = { rand: zufall(5), moving: true }, pc = T.fresh({ rand: zufall(3), pannen: false });
  const vor = (s) => { for (let i = 0; i < s * 20; i++) T.step(pc, 0.05, io); };
  const treffer = (x, y) => T.hit(T.layout(pc), x, y);
  const mitte = (f) => { const h = T.layout(pc).flatMap((l) => l.hits).findLast(f); assert.ok(h, 'Fläche nicht gefunden'); return h; };
  const klick = (f) => { const h = mitte(f), x = h.x + h.w / 2, y = h.y + h.h / 2; T.click(pc, h, io, { x, y }); };
  klick((h) => h.t === 'icon' && pc.icons[h.arg].id === 'a'); vor(1);
  const wa = pc.wins[0]; assert.equal(wa.id, 'a');
  Object.assign(wa, { x: 100, y: 100 });
  const ax = 104, ay = 130;
  assert.equal(treffer(ax + 20, ay + 20).arg, 'plus'); assert.equal(treffer(ax + 70, ay + 30).arg, 'oben', 'später gezeichnet liegt oben');
  assert.equal(treffer(ax + 220, ay + 110), null, 'deaktiviert ist nicht klickbar');
  T.open(pc, 'b', undefined, io); vor(1); const wb = pc.wins.at(-1); Object.assign(wb, { x: 140, y: 120 });
  assert.equal(treffer(ax + 70, ay + 30).id, 'b', 'vorderes Fenster verdeckt das hintere');
  assert.equal(treffer(ax + 20, ay + 20).id, 'a');
  T.click(pc, treffer(ax + 20, ay + 20), io); assert.equal(pc.wins.at(-1).id, 'a'); assert.equal(pc.progs.a.n, 1);
  assert.equal(treffer(ax + 70, ay + 30).arg, 'oben');
  // Meldungsfenster sperrt sein Programm
  T.click(pc, mitte((h) => h.t === 'node' && h.id === 'b'), io); assert.ok(pc.wins.at(-1).dlg);
  assert.ok(T.layout(pc).some((l) => l.key === wb.key && l.modal));
  klick((h) => h.t === 'dbtn' && h.arg === 0); assert.ok('b:ja' in pc.flags); assert.ok(!pc.wins.some((w) => w.id === 'b'));
  vor(3); assert.equal(pc.balloons.length, 1, 'os.later wirkt auch bei geschlossenem Programm');
  // Verschieben, Minimieren, Taskleiste
  T.click(pc, mitte((h) => h.t === 'title'), io, { x: 150, y: 110 }); assert.ok(pc.grab); T.release(pc, 9999, 9999); assert.ok(wa.x < W && wa.y < 728 && !pc.grab);
  klick((h) => h.t === 'min'); assert.ok(wa.min); klick((h) => h.t === 'task'); assert.ok(!wa.min); klick((h) => h.t === 'close'); assert.equal(pc.wins.length, 0);
  // Fehler: act, view, init, tick
  const geld = pc.sys.money; T.open(pc, 'kaputt', undefined, io); vor(1); T.click(pc, mitte((h) => h.t === 'node'), io);
  assert.equal(pc.sys.money, geld, 'halbe Änderungen werden zurückgenommen'); assert.match(pc.wins.at(-1).dlg.text, /wegen eines Fehlers geschlossen/); assert.ok(!pc.wins.some((w) => w.id === 'kaputt'));
  pc.wins = []; T.open(pc, 'kaputt', undefined, io); pc.progs.kaputt.n = 5; vor(2); assert.ok(!pc.wins.some((w) => w.id === 'kaputt') && pc.wins.at(-1).dlg);
  pc.wins = []; T.open(pc, 'kaputt', undefined, io); pc.progs.kaputt = { n: 0, t: 1 }; vor(2); assert.ok(!pc.wins.some((w) => w.id === 'kaputt'));
  pc.wins = []; T.open(pc, 'kaputt2', undefined, io); vor(2); assert.ok(!pc.wins.some((w) => w.id === 'kaputt2'));
  T.open(pc, 'gibtsnicht', undefined, io); assert.match(pc.wins.at(-1).dlg.text, /nicht gefunden/);
  ok('Fenster 2002: Verdeckung, Meldungen, Verschieben, Programmfehler abgefangen');
}
// ---------- Aufträge: vorhanden, eindeutig, am Anfang nicht schon erfüllt ----------
{
  const alle = OS.missions();
  assert.equal(new Set(alle.map((m) => m.id)).size, alle.length, 'doppelte Auftrags-Kennung');
  for (const fam of [true, false]) {
    const t = topf(alle, fam);
    assert.ok(t.filter((m) => m.level >= 2).length >= 12, 'zu wenig Hauptaufträge'); assert.ok(t.filter((m) => m.level === 1).length >= 8, 'zu wenig Nebenaufträge');
    assert.ok(t.filter((m) => seite(m) === 'gut').length >= 6, 'zu wenig gute Aufträge'); assert.ok(t.filter((m) => seite(m) === 'boese').length >= 6, 'zu wenig böse Aufträge');
  }
  for (let s = 1; s < 30; s++) assert.deepEqual(OS.fresh({ rand: zufall(s), round: s }).flags, {});
  ok(`${alle.length} Aufträge aus ${OS.list.length} Programmen`);
}

// ---------- Partien ----------
function spiel(seed, modus, n, einst = {}) {
  let t = 0; const queue = [], post = [];
  const opts = { rand: zufall(seed), now: () => t, ticker: () => () => {},
    schedule: (ms, fn) => { const j = { at: t + ms, fn }; queue.push(j); return j; }, cancel: (j) => { const i = queue.indexOf(j); if (i >= 0) queue.splice(i, 1); }, emit: (id, m) => { if (m.type !== 'z') post.push([id, JSON.stringify(m)]); } };
  const x = { g: new OpasPC('TEST', opts), opts, post, ids: Array.from({ length: n }, (_, i) => `p${i}`),
    vor(ms) { const end = t + ms; for (;;) { queue.sort((a, b) => a.at - b.at); if (!queue[0] || queue[0].at > end) break; const j = queue.shift(); t = j.at; j.fn(); } t = end; },
    neu() { const s = JSONkopie(x.g.toJSON()); x.g.dispose(); queue.length = 0; x.g = OpasPC.fromJSON(s, opts); for (const id of x.ids) x.g.join(id); } };
  x.ids.forEach((id, i) => x.g.join(id, `Spieler ${i}`)); x.g.join('zu', 'Zuschauer', true);
  x.g.message('p0', { t: 'settings', patch: { modus, runden: 2, dauer: 60, familie: true, ...einst } });
  return x;
}
// Keine Ansicht darf fremde Aufträge verraten, bevor aufgelöst wird
function keinLeck(x) {
  const { g } = x, d = g.d; if (['lobby', 'aufloesung', 'end'].includes(g.phase)) return;
  for (const id of [...x.ids, 'zu', 'tv-1']) {
    const v = g.viewFor(id), s = JSON.stringify(v), art = MODI[g.settings.modus].raten;
    for (const [pid, a] of Object.entries(d.auftrag)) for (const m of [a.haupt, a.neben]) {
      if (!m || pid === id) continue;
      if (g.phase === 'raten' && art === 'auftrag' && m === a.haupt && x.ids.includes(id)) continue; // steht dann ohne Namen auf der Karte
      assert.ok(!s.includes(JSON.stringify(m.text).slice(1, -1)), `${g.settings.modus}/${g.phase}: ${id} sieht Auftrag von ${pid}`);
    }
    for (const f of ['stats', 'karten', 'alle', 'wertung', 'kartenAlle', 'tippsAlle']) if (f !== 'karten') assert.equal(v[f], undefined, `${f} verraten`);
    if (v.karten) for (const k of v.karten) assert.deepEqual(Object.keys(k), ['id', 'text']);
    if (d.lager) { assert.ok(!s.includes(id === 'zu' || id === 'tv-1' ? '"lager":"' : `"lager":"${d.lager[id] === 'enkel' ? 'halunke' : 'enkel'}"`)); if (x.ids.includes(id)) assert.equal(v.gruppe.length, 5); else assert.equal(v.gruppe, undefined); }
    if (d.maulwurf) assert.equal(v.maulwurf, x.ids.includes(id) ? id === d.maulwurf : undefined);
    if (g.phase === 'zerren') { assert.equal(v.pc.log, undefined); assert.equal(v.pc.later, undefined); }
  }
}
function partie(modus, n, seed) {
  const x = spiel(seed, modus, n), r = zufall(seed + 99); let { g } = x;
  const sag = (id, m) => x.g.message(id, { ...m, expect: { phase: x.g.phase, round: x.g.round } });
  g.message('p0', { t: 'start' });
  const phasen = new Set(['lobby']);
  for (let runde = 1; runde <= (modus === 'frei' ? 1 : 2); runde++) {
    assert.equal(x.g.phase, 'auftrag'); assert.equal(x.g.round, runde);
    const a = [...x.g.d.gruppe, ...Object.values(x.g.d.auftrag).flatMap((q) => [q.haupt, q.neben])].filter(Boolean);
    assert.equal(new Set(a.map((m) => m.done)).size, a.length, 'zwei Leute mit demselben Ziel');
    if (MODI[modus].raten === 'auftrag') assert.ok(x.ids.every((id) => x.g.d.auftrag[id].haupt && x.g.d.auftrag[id].neben));
    if (modus === 'lager') { const l = Object.values(x.g.d.lager); assert.ok(Math.abs(l.filter((q) => q === 'enkel').length * 2 - n) <= 1); assert.equal(x.g.d.gruppe.length, 10); }
    if (modus === 'maulwurf') assert.ok(x.g.d.gruppe.length === 6 && x.g.d.auftrag[x.g.d.maulwurf].haupt);
    if (modus === 'koop') assert.equal(x.g.d.gruppe.length, 6);
    phasen.add(x.g.phase); keinLeck(x); x.neu(); keinLeck(x);
    if (runde === 1) x.ids.forEach((id) => sag(id, { t: 'fertig' })); else x.vor(18000);
    assert.equal(x.g.phase, 'hochfahren'); keinLeck(x); x.neu(); x.vor(7001);
    assert.equal(x.g.phase, 'zerren');
    const takt = (k = 1) => { for (let i = 0; i < k && x.g.phase === 'zerren'; i++) { x.vor(50); if (x.g.phase === 'zerren') x.g.takt(0.05); } };
    const x0 = x.g.d.z.x; for (let i = 0; i < 12; i++) { x.ids.forEach((id) => sag(id, { t: 'zug', x: r() * 2 - 1, y: r() * 2 - 1 })); sag('p0', { t: 'zug', x: 1, y: 0.4 }); takt(3); }
    assert.ok(x0 !== x.g.d.z.x, 'Zeiger bewegt sich');
    assert.equal(sag('zu', { t: 'zug', x: 1, y: 0 }), false); assert.equal(sag('p0', { t: 'zug', x: 1e999, y: 0 }), false);
    keinLeck(x); x.neu(); x.g.takt(0.05); keinLeck(x);
    // ein Auftrag gelingt
    const m = x.g.d.gruppe[0] || Object.values(x.g.d.auftrag)[0].haupt; OS.api(x.g.d.pc, 'sys-info', x.g.io()).flag(m.done); OS.log(x.g.d.pc, 'Testzeile.');
    takt(2); assert.ok((x.g.d.gruppe[0] || Object.values(x.g.d.auftrag)[0].haupt).fertig);
    takt(500); keinLeck(x);
    for (let i = 0; i < 200 && x.g.phase === 'zerren'; i++) x.vor(1000);
    assert.equal(x.g.phase, 'herunterfahren'); x.neu(); x.vor(5001);
    assert.equal(x.g.phase, 'verlauf'); assert.ok(x.g.viewFor('p1' in x.ids ? 'p1' : 'p0').verlauf.zeilen.length >= 1); keinLeck(x); x.neu();
    assert.throws(() => sag('zu', { t: 'next' })); sag('p0', { t: 'next' });
    if (modus === 'frei') break;
    if (MODI[modus].raten) {
      assert.equal(x.g.phase, 'raten'); keinLeck(x); x.neu();
      const d = x.g.d, art = MODI[modus].raten;
      for (const id of x.ids) {
        if (art === 'auftrag') { assert.equal(x.g.viewFor(id).karten.length, n - 1); for (const k of d.karten) sag(id, { t: 'tipp', was: k.id, wer: k.wer }); assert.ok(!Object.values(d.tipps[id]).includes(id)); }
        if (art === 'lager') for (const q of x.ids) sag(id, { t: 'tipp', was: q, wer: d.lager[q] });
        if (art === 'maulwurf') sag(id, { t: 'tipp', wer: d.maulwurf });
        sag(id, { t: 'tipp', was: '__proto__', wer: '__proto__' });
      }
      keinLeck(x); if (runde === 1) x.ids.forEach((id) => sag(id, { t: 'fertig' })); else x.vor(120000);
    }
    assert.equal(x.g.phase, 'aufloesung');
    if (MODI[modus].raten === 'auftrag') { const p = x.g.player('p0'), w = x.g.d.wertung; assert.equal(w.entlarvt.p0.length, n - 1); assert.ok(w.posten.p0.some(([, k]) => k === (n - 1) * 100)); assert.ok(p.score !== 0); }
    x.neu(); for (const id of [...x.ids, 'zu', 'tv-1']) JSON.stringify(x.g.viewFor(id));
    sag('p0', { t: 'next' });
  }
  assert.equal(x.g.phase, 'end'); x.neu();
  const v = x.g.viewFor('p0'); assert.equal(Object.keys(v.titel).length, n); assert.equal(new Set(Object.values(v.titel).map((q) => q[0])).size, n, 'Titel doppelt');
  assert.ok(v.tage.length === (modus === 'frei' ? 1 : 2) && v.tage.every((q) => q.zeilen.length));
  x.g.message('p0', { t: 'again' }); assert.equal(x.g.phase, 'lobby'); x.g.dispose();
}
for (const [modus, m] of Object.entries(MODI)) {
  for (const n of new Set([m.min, 5, 8])) partie(modus, n, n * 13 + modus.length);
  if (m.min > 1) { const x = spiel(1, modus, m.min - 1); assert.throws(() => x.g.message('p0', { t: 'start' }), /erst ab/); assert.equal(x.g.phase, 'lobby'); }
  ok(`Modus „${m.name}“ komplett, mit Neustart in jeder Phase, ohne Leck`);
}
// ---------- Eigenheiten der Modi ----------
{
  const los = (modus, n) => { const x = spiel(7, modus, n, { dauer: 120 }); x.g.message('p0', { t: 'start' }); x.vor(18001); x.vor(7001); assert.equal(x.g.phase, 'zerren'); x.g.d.pc.pannen = []; x.t = (k, zug) => { for (let i = 0; i < k; i++) { x.vor(50); if (zug) for (const [id, a, b] of zug) x.g.message(id, { t: 'zug', x: a, y: b }); x.g.takt(0.05); } }; return x; };
  let x = los('klassisch', 4); const y0 = x.g.d.z.x; x.t(20, [['p0', 1, 0], ['p1', -1, 0]]); assert.ok(Math.abs(x.g.d.z.x - y0) < 0.01);
  x.t(30); x.t(8, [['p0', 1, 0]]); const v = tempo(x.g.d.z); x.t(40); assert.ok(tempo(x.g.d.z) < v / 10, 'Stille lässt den Zug auslaufen');
  assert.ok(x.g.faeden([{ id: 'p0', x: 1, y: 0 }]).every((f) => f.length === 2), 'Fäden bleiben anonym'); x.g.dispose();
  x = los('koop', 4); const a = Object.entries(x.g.d.achsen).find(([, r]) => r === 'l')[0]; assert.deepEqual(x.g.wirkung(a, { x: 1, y: 1 }), { x: 0, y: 0 }); assert.equal(x.g.wirkung(a, { x: -1, y: 0 }).x, -1);
  const zeit = x.g.deadline; x.g.d.pc.flags[x.g.d.gruppe[0].done] = 1; x.t(1); assert.ok(x.g.deadline > zeit + 5000, 'Zeitbonus');
  x.g.leave(a); x.t(1); assert.ok(!(a in x.g.d.achsen) && new Set(Object.values(x.g.d.achsen).join('')).size === 4, 'alle vier Richtungen bleiben besetzt');
  for (const m of x.g.d.gruppe) x.g.d.pc.flags[m.done] = 1; x.t(1); assert.equal(x.g.phase, 'herunterfahren', 'alles geschafft endet früher'); x.g.dispose();
  x = los('opa', 3); for (let i = 0; i < 900 && x.g.d.opa.k !== 'da'; i++) x.t(1); x.t(25, [['p1', 1, 0]]); assert.equal(x.g.d.erwischt.p1, 1, 'nur einmal je Besuch'); assert.ok(!x.g.d.erwischt.p0); x.g.dispose();
  x = los('maulwurf', 3); assert.equal(x.g.faeden([{ id: 'p0', x: 1, y: 0 }])[0].length, 2); x.t(290); assert.equal(x.g.faeden([{ id: 'p0', x: 1, y: 0 }])[0].length, 3); x.t(100); assert.equal(x.g.faeden([{ id: 'p0', x: 1, y: 0 }])[0].length, 2); x.g.dispose();
  x = los('wackel', 3); const s = x.g.d.stoer; s.k = 'spiegel'; assert.equal(x.g.verdreht({ x: 1, y: 0 }).x, -1); s.k = 'dreh'; assert.equal(x.g.verdreht({ x: 1, y: 0 }).y, 1); s.k = 'turbo'; s.wer = 'p1'; assert.equal(x.g.wirkung('p1', { x: 1, y: 0 }).x, 3); s.k = 'normal'; x.t(200); assert.notEqual(x.g.d.stoer.seit, 0); x.g.dispose();
  ok('Besonderheiten: Richtungen, Zeitbonus, Opa, Maulwurf-Blick, Wackelkontakt');
}
// ---------- Zufallsläufer über alle Programme ----------
{
  let klicks = 0; const offen = new Set(), fehler = {}, erreicht = new Set();
  for (let s = 1; s <= 27; s++) {
    const rand = zufall(s * 7919), io = { rand, moving: true, error: (id, e) => { fehler[`${id}: ${e.message}`] = e.stack; } }, pc = OS.fresh({ rand, round: s, family: s % 2 === 0 });
    const lang = OS.list.filter((p) => p.menu !== false)[s % OS.list.filter((p) => p.menu !== false).length]; OS.open(pc, lang.id, undefined, io);
    for (let i = 0; i < 500; i++) {
      for (let k = 0; k < 20; k++) OS.step(pc, 0.05, io);
      if (pc.grab) OS.release(pc, rand() * W, rand() * H);
      const vorher = JSON.stringify(pc), layers = OS.layout(pc); assert.equal(JSON.stringify(pc), vorher, 'Zeichnen darf nichts verändern');
      const hs = layers.flatMap((l) => l.hits).filter((h) => !['desk', 'title', 'focus'].includes(h.t)), nodes = hs.filter((h) => h.t === 'node' || h.t === 'dbtn');
      const h = rand() < 0.8 && nodes.length ? nodes[Math.floor(rand() * nodes.length)] : hs[Math.floor(rand() * hs.length)];
      if (!h) continue;
      const x = h.x + h.w / 2, y = h.y + h.h / 2, echt = OS.hit(layers, x, y); if (!echt) continue;
      OS.click(pc, echt, io, { x, y }); klicks++;
      for (const w of pc.wins) { if (!w.dlg) offen.add(w.id); assert.ok(w.x + w.w > 40 && w.x < W && w.y >= 0 && w.y < 728, 'Fenster verschwunden'); }
      assert.ok(pc.wins.length < 60);
    }
    JSONkopie(pc); Object.keys(pc.flags).forEach((f) => erreicht.add(f));
  }
  for (const [k, st] of Object.entries(fehler)) console.log(`✗ Programmfehler ${k}\n${st}`);
  assert.equal(Object.keys(fehler).length, 0, 'Programme werfen Fehler');
  const nie = OS.missions().filter((m) => !erreicht.has(m.done)).map((m) => m.id);
  ok(`Zufallsläufer: ${klicks} Klicks, ${offen.size} Programme geöffnet, ${OS.missions().length - nie.length} von ${OS.missions().length} Aufträgen zufällig erfüllt`);
  // Was der Zufall nicht getroffen hat, muss sich trotzdem öffnen lassen
  for (const p of OS.list) {
    if (p.id === 'sys-system' || offen.has(p.id)) continue;
    const io = { rand: zufall(5), moving: true, error: (id, e) => assert.fail(`${id}: ${e.message}`) }, pc = OS.fresh({ rand: io.rand, round: 1 });
    OS.open(pc, p.id, undefined, io); for (let k = 0; k < 200; k++) OS.step(pc, 0.05, io);
    assert.ok(pc.wins.some((w) => w.id === p.id), `${p.id} lässt sich nicht öffnen`);
  }
}
// ---------- Jeder Auftrag ist lösbar ----------
// Ein Sucher klickt sich je Auftrag durch das passende Programm und bevorzugt, was er noch nicht probiert hat.
// Die Aufträge der großen Programme weist test/opas-pc-programme.mjs nach; hier laufen ohne KLICKS=1 nur die des Systems.
// Mit KLICKS=1 kürzt er die gefundene Folge zusätzlich und zeigt, wie viele Klicks wirklich nötig sind (dauert).
{
  const flaechen = (pc, m) => { const hs = OS.layout(pc).flatMap((l) => l.hits);
    if (m.prog === 'sys-system') return hs.filter((h) => ['desk', 'start', 'shutdown', 'restart', 'ctx', 'dbtn'].includes(h.t));
    const dlg = hs.filter((h) => h.t === 'dbtn'); return dlg.length ? dlg : hs.filter((h) => h.t === 'node'); };
  const name = (h) => `${h.t}|${h.arg}|${h.id || ''}`;
  // folge = null: selbst suchen; sonst diese Klicks nachspielen. Liefert die gemachten Klicks oder null.
  const lauf = (m, seed, folge) => {
    const pc = OS.fresh({ rand: zufall(11), pannen: false }), io = { rand: zufall(seed * 7 + 5), moving: true }, r = zufall(seed * 104729), mal = {}, weg = [];
    const warte = (n) => { for (let k = 0; k < n && !(m.done in pc.flags); k++) OS.step(pc, 0.5, io); };
    if (m.prog !== 'sys-system') OS.open(pc, m.prog, m.prog === 'sys-notiz' ? 'einkauf' : undefined, io);
    warte(2);
    for (let i = 0; i < (folge ? folge.length : 90); i++) {
      const hs = flaechen(pc, m); let h;
      if (folge) h = hs.find((x) => name(x) === folge[i]);
      else if (hs.length) { const g = hs.map((x) => 1 / (1 + 3 * (mal[name(x)] || 0)) ** [2, 1, 0.4][seed % 3]); let q = r() * g.reduce((a, b) => a + b, 0); h = hs.find((_, k) => (q -= g[k]) <= 0) || hs[0]; }
      if (h) { mal[name(h)] = (mal[name(h)] || 0) + 1; weg.push(name(h)); OS.click(pc, h, io, { x: h.x + 5, y: h.y + 5 }); }
      if (!folge && !(m.done in pc.flags) && m.prog !== 'sys-system' && !pc.wins.some((w) => w.id === m.prog)) return null;
      warte(3); if (m.done in pc.flags) return weg;
    }
    warte(folge ? 160 : 40); return m.done in pc.flags ? weg : null;
  };
  const nie = [], schwer = [];
  const dran = OS.missions().filter((m) => process.env.KLICKS || m.prog.startsWith('sys-'));
  for (const m of dran) {
    let folge = null, v = 0;
    while (!folge && v < 250) folge = lauf(m, ++v, m.id === 'sys-oma' ? ['O', 'M', 'A'].map((b) => `node|t:${b}|sys-tastatur`).concat('node|los|sys-tastatur') : null);
    if (!folge) { nie.push(m.id); continue; }
    if (!process.env.KLICKS) continue;
    for (let block = Math.ceil(folge.length / 2); block >= 1; block = block === 1 ? 0 : Math.ceil(block / 2)) for (let i = 0; i < folge.length;) { const k = lauf(m, v, [...folge.slice(0, i), ...folge.slice(i + block)]); if (k) folge = k; else i += block; }
    console.log(`  ${String(folge.length).padStart(2)} Klicks, Stufe ${m.level}: ${m.id}`); if (folge.length > 8) schwer.push(`${m.id}: ${folge.join(' > ')}`);
  }
  if (schwer.length) console.log(`  viele Klicks:\n    ${schwer.join('\n    ')}`);
  if (nie.length) console.log(`✗ nicht gelöst: ${nie.join(', ')}`);
  assert.ok(!nie.some((id) => id.startsWith('sys-')), 'Aufträge ohne gefundene Lösung');
  ok(`${dran.length - nie.length} von ${dran.length} geprüften Aufträgen im echten Fenster 2002 gelöst`);
}
console.log('Alles gut.');
process.exit(0);
