// Festplattenputzer: Blöcke sortieren, putzen, formatieren (beinahe).
import { programm, box, text, knopf, status, balken, gruppe, meldung, knoten } from './_teile.js';
import { wahl } from './_welt.js';

const W = 680, H = 500, SP = 32, ZE = 9;
const N = SP * ZE;

export default programm({
  id: 'defrag', title: 'Festplattenputzer', kurz: 'Festplatten\u00ADputzer', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><rect x="5" y="8" width="38" height="32" rx="3" fill="#c3c8cc" stroke="#444" stroke-width="2"/><circle cx="22" cy="24" r="12" fill="#eef1f3" stroke="#666" stroke-width="2"/><circle cx="22" cy="24" r="3" fill="#666"/><path d="M38 12L26 25" stroke="#666" stroke-width="3"/><path d="M8 44l10-12 8 6-9 8z" fill="#f2c53a" stroke="#7a5a10"/></svg>',
  info: 'Festplattenputzer. Sortiert Ihre Daten nach Farbe. Hilft nicht, beruhigt aber.',
  init(rand) { const b = []; for (let i = 0; i < N; i++) { const z = rand(); b.push(z < 0.34 ? 1 : z < 0.55 ? 2 : z < 0.62 ? 3 : 0); } return { bloecke: b.join(''), an: false, pos: 0, turbo: false, fertig: false, laufwerk: 'C' }; },
  menue: (st) => ({ Datei: [['Starten', 'start', st.an], ['Schließen', 'ende']], Extras: [['Laufwerk C formatieren', 'format'], ['Krümel absaugen', 'kruemel']], Hilfe: [['Info über den Putzer', 'info']] }),
  view(st, os) {
    const n = [text(14, 38, 400, 24, `Laufwerk ${st.laufwerk}: „Opa“  (4 GB, davon 3 GB Daumenfotos)`)];
    n.push(knopf(430, 34, 116, 34, 'Laufwerk C', 'lw:C', { cls: st.laufwerk === 'C' ? 'prg-teile-gedrueckt' : '' }), knopf(552, 34, 116, 34, 'Diskette A', 'lw:A', { cls: st.laufwerk === 'A' ? 'prg-teile-gedrueckt' : '' }));
    n.push(box(12, 74, W - 24, 220, 'prg-defrag-feld'));
    // gleiche Nachbarn zu Streifen zusammenfassen, damit wenige Knoten entstehen
    for (let z = 0; z < ZE; z++) { let i = 0; while (i < SP) { const f = st.bloecke[z * SP + i]; let j = i; while (j < SP && st.bloecke[z * SP + j] === f) j++; n.push(box(20 + i * 20, 80 + z * 23, (j - i) * 20, 21, `prg-defrag-b prg-defrag-b${f}`)); i = j; } }
    if (st.an) n.push(box(20 + (st.pos % SP) * 20, 80 + Math.floor(st.pos / SP) * 23, 20, 21, 'prg-defrag-kopf'));
    [['Ordentlich', 2], ['Unordentlich', 1], ['Unverrückbar', 3], ['Frei', 0]].forEach(([t, f], i) => n.push(box(24 + i * 160, 304, 20, 20, `prg-defrag-b prg-defrag-b${f}`), text(50 + i * 160, 302, 130, 24, t)));
    n.push(balken(14, 334, W - 28, 28, st.fertig ? 1 : st.pos / N), text(14, 368, 640, 24, st.an ? `${Math.round(st.pos / N * 100)} % sortiert. Bitte nicht atmen.` : st.fertig ? 'Fertig. Alles liegt jetzt ordentlich woanders.' : 'Empfehlung: Diese Festplatte sieht aus wie Opas Garage.', st.fertig ? 'prg-teile-gruen' : ''));
    n.push(knopf(14, 402, 158, 54, st.an ? 'Anhalten' : 'Aufräumen', st.an ? 'stopp' : 'start', { cls: 'prg-teile-haupt' }), knopf(180, 402, 158, 54, st.turbo ? 'Turbo ist an' : 'Turbo', 'turbo', { cls: st.turbo ? 'prg-teile-gedrueckt' : '' }), knopf(346, 402, 158, 54, 'Durchschütteln', 'chaos'), knopf(512, 402, 154, 54, 'Formatieren', 'format'));
    n.push(...status(W, H, [[st.an ? 'Räumt auf …' : 'Bereit', 150], [st.turbo ? 'Turbo: Lüfter klingt wie ein Hubschrauber' : 'Leiser Putzbetrieb']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':');
    if (was === 'start') { if (st.an) return; st.an = true; if (st.fertig) { st.fertig = false; st.pos = 0; } os.flag('defrag:start'); }
    else if (was === 'stopp') { st.an = false; os.flag('defrag:stopp'); os.log(`Das Aufräumen der Festplatte bei ${Math.round(st.pos / N * 100)} Prozent abgebrochen. Wie in der Garage.`); }
    else if (was === 'turbo') { st.turbo = !st.turbo; if (st.turbo) { os.flag('defrag:turbo'); os.log('Beim Festplattenputzer den Turbo eingeschaltet. Das Licht hat geflackert.'); } }
    else if (was === 'lw') { st.laufwerk = x === 'A' ? 'A' : 'C'; if (x === 'A') { os.flag('defrag:diskette'); meldung(os, 'Laufwerk A', 'Bitte Diskette einlegen. (Nicht den Käse.)', 'warn'); os.log('Diskettenlaufwerk geöffnet und eine Scheibe Käse gefunden.'); } }
    else if (was === 'chaos') { const b = [...st.bloecke]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(os.rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } st.bloecke = b.join(''); st.pos = 0; st.fertig = false; st.an = false; os.sound('error'); os.flag('defrag:chaos'); os.log(wahl(os, ['Die Festplatte kräftig durchgeschüttelt.', 'Alle Daten durcheinandergewirbelt. Der Januar liegt jetzt im Mai.'])); }
    else if (was === 'kruemel') { os.flag('defrag:kruemel'); os.log('Kuchenkrümel aus der Festplatte gesaugt. Sorte: Bienenstich.'); }
    else if (was === 'format') meldung(os, 'Formatieren', 'Laufwerk C formatieren? Dabei geht ALLES verloren. Auch der Daumen.', 'error', [{ label: 'Ja, weg damit', action: 'format2' }, { label: 'NEIN!', action: 'nix' }]);
    else if (was === 'format2') meldung(os, 'Wirklich?', 'Wirklich wirklich? Monika hat extra angerufen, dass das keiner drückt.', 'error', [{ label: 'Nein, nein!', action: 'nix' }, { label: 'JETZT ERST RECHT', action: 'formatja' }]);
    else if (was === 'formatja') {
      st.bloecke = '0'.repeat(N); st.an = false; st.pos = 0; st.fertig = true; const z = os.sys.files.filter((f) => f.typ !== 'foto').length;
      os.sys.trash.push(...os.sys.files.filter((f) => f.typ !== 'foto')); os.sys.files = os.sys.files.filter((f) => f.typ === 'foto');
      os.sound('error'); os.flag('defrag:format'); os.log(`Laufwerk C formatiert. ${z} Dateien weg. Nur die Fotos vom Daumen haben überlebt.`); os.notify('Tochter Monika', 'Papa. Was hast du gemacht. Ich komme.');
    }
  },
  tick(st, os) {
    if (!st.an) return;
    const bis = Math.min(N, st.pos + (st.turbo ? 48 : 18));
    st.bloecke = st.bloecke.slice(0, st.pos) + '2'.repeat(bis - st.pos) + st.bloecke.slice(bis); st.pos = bis;
    if (bis >= N) { st.an = false; st.fertig = true; st.bloecke = '2'.repeat(Math.round(N * 0.62)) + '0'.repeat(N - Math.round(N * 0.62)); os.sound('tada'); os.flag('defrag:fertig'); os.log('Festplatte komplett aufgeräumt. Die Garage kommt nächstes Jahr dran.'); }
  },
  missions: [
    { id: 'defrag-format', seite: 'boese', text: 'Formatiere Laufwerk C. Ja, wirklich.', level: 2, done: 'defrag:format' },
    { id: 'defrag-fertig', seite: 'gut', text: 'Lass den Festplattenputzer bis zum Ende durchlaufen.', level: 2, done: 'defrag:fertig' },
    { id: 'defrag-chaos', seite: 'boese', text: 'Schüttle die Festplatte durch.', level: 1, done: 'defrag:chaos' },
  ],
});
