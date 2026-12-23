// Haushaltsbuch: rechnende Tabelle mit Zellenauswahl, Diagramm und geheimer Zeile.
import { programm, box, text, knopf, status, werkzeuge, knoten, meldung, balken } from './_teile.js';
import { wahl, drucke } from './_welt.js';

const W = 780, H = 560;
const POSTEN = [['Miete und Heizung', [610, 610, 610]], ['Essen (Gerda)', [280, 295, 310]], ['Eierlikör', [12, 35, 61]], ['Dackelfutter', [45, 45, 90]], ['Kegeln', [30, 30, 48]], ['Geschenke für Gerda', [0, 0, 4]], ['Zubehör Zwerg Eugen', [15, 80, 145]], ['„Sonstiges“ (geheim)', [90, 120, 300]]];
const MONAT = ['Januar', 'Februar', 'März'];
const SX = 44, B0 = 236, B = 118, ZY = 180, ZH = 34;

export default programm({
  id: 'haushalt', title: 'Haushaltsbuch', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M5 5h38v38H5z" fill="#fff" stroke="#2f6b34" stroke-width="2"/><path d="M5 5h38v9H5z" fill="#4d9a52"/><path d="M5 22h38M5 30h38M5 37h38M18 5v38M31 5v38" stroke="#9cc49f" stroke-width="2"/><path d="M20 24h9v5h-9z" fill="#ffd23a"/></svg>',
  info: 'Haushaltsbuch. Rechnet schneller als Heinz und ehrlicher.',
  init: (rand) => ({ werte: POSTEN.map((p) => p[1].map((v) => Math.max(0, v + Math.floor(rand() * 5) * (v ? 1 : 0)))), fort: [], z: 2, s: 2, bild: false, versteckt: false }),
  menue: (st) => ({ Datei: [['Drucken', 'drucken'], ['Schließen', 'ende']], Bearbeiten: [['Zeile löschen', 'zeileweg'], ['Zeilen zurückholen', 'zeileher', !st.fort.length], ['Alles auf null', 'null']], Ansicht: [['Tabelle', 'tab'], ['Diagramm', 'dia'], [st.versteckt ? 'Geheime Zeile zeigen' : 'Geheime Zeile verstecken', 'geheim']], Hilfe: [['Info über das Haushaltsbuch', 'info']] }),
  view(st, os) {
    const da = POSTEN.map((_, i) => i).filter((i) => !st.fort.includes(i) && !(st.versteckt && i === 7));
    const summe = (s) => da.reduce((q, i) => q + st.werte[i][s], 0), ganz = [0, 1, 2].reduce((q, s) => q + summe(s), 0);
    const n = [...werkzeuge(W, 30, [['drucken', 'Drucken', 'drucken'], ['tabelle', 'Tabelle', 'tab'], ['torte', 'Diagramm', 'dia'], ['loeschen', 'Zeile weg', 'zeileweg'], ['suchen', 'Geheimes', 'geheim']], 96)];
    if (st.bild) {
      n.push(box(12, 96, W - 24, H - 136, 'prg-haus-blatt'), text(30, 104, 600, 30, 'Wohin das ganze Geld geht', 'prg-teile-gross'));
      const max = Math.max(1, ...da.map((i) => st.werte[i].reduce((a, b) => a + b, 0)));
      da.forEach((i, k) => { const v = st.werte[i].reduce((a, b) => a + b, 0); n.push(text(30, 146 + k * 44, 210, 26, POSTEN[i][0]), box(244, 144 + k * 44, Math.max(3, Math.round(v / max * 400)), 30, `prg-haus-f${i}`), text(652, 146 + k * 44, 100, 26, `${v} €`, 'prg-teile-fett')); });
    } else {
      const aktiv = da.includes(st.z);
      n.push(box(0, 86, W, 44, 'prg-teile-leiste'), text(8, 97, 44, 24, aktiv ? `${'BCD'[st.s]}${st.z + 2}` : '', 'prg-teile-fett'));
      n.push(knoten('field', 56, 92, 196, 32, { cls: 'prg-teile-k', text: aktiv ? `= ${st.werte[st.z][st.s]}` : '' }));
      [['−10', 'plus:-10'], ['+10', 'plus:10'], ['+100', 'plus:100'], ['× 2', 'mal'], ['Null', 'zellenull']].forEach(([t, a], i) => n.push(knopf(262 + i * 102, 90, 98, 36, t, a, { off: !aktiv })));
      n.push(box(0, 134, W, H - 162, 'prg-haus-blatt'));
      ['', 'A', 'B', 'C', 'D', 'E'].forEach((t, i) => n.push(text([0, SX, SX + B0, SX + B0 + B, SX + B0 + 2 * B, SX + B0 + 3 * B][i], 134, [SX, B0, B, B, B, W - SX - B0 - 3 * B][i], 22, t, 'prg-haus-kopf')));
      const reihe = (y, nr, name, werte, cls, i) => { n.push(text(0, y, SX, ZH, nr, 'prg-haus-kopf'), text(SX, y, B0, ZH, name, `prg-haus-zelle prg-haus-name ${cls}`)); werte.forEach((v, s) => n.push(knoten('text', SX + B0 + s * B, y, B, ZH, { text: v, cls: `prg-teile-t prg-haus-zelle prg-haus-zahl ${cls}${i !== null && st.z === i && st.s === s ? ' prg-haus-an' : ''}`, ...(i !== null && s < 3 ? { action: `zelle:${i}:${s}` } : {}) }))); };
      n.push(text(0, 156, SX, 24, '1', 'prg-haus-kopf'), text(SX, 156, B0, 24, 'Ausgaben', 'prg-haus-zelle prg-haus-titel')); MONAT.forEach((m, s) => n.push(text(SX + B0 + s * B, 156, B, 24, m, 'prg-haus-zelle prg-haus-titel'))); n.push(text(SX + B0 + 3 * B, 156, W - SX - B0 - 3 * B, 24, 'Summe', 'prg-haus-zelle prg-haus-titel'));
      da.forEach((i, k) => { const y = ZY + k * ZH; reihe(y, String(i + 2), POSTEN[i][0], st.werte[i], i === 7 ? 'prg-haus-geheim' : '', i); n.push(text(SX + B0 + 3 * B, y, W - SX - B0 - 3 * B, ZH, `${st.werte[i].reduce((a, b) => a + b, 0)} €`, 'prg-haus-zelle prg-haus-zahl')); });
      const y = ZY + da.length * ZH; reihe(y, '10', 'Gesamt', [0, 1, 2].map(summe), 'prg-haus-titel', null); n.push(text(SX + B0 + 3 * B, y, W - SX - B0 - 3 * B, ZH, `${ganz} €`, 'prg-haus-zelle prg-haus-zahl prg-haus-titel'));
    }
    n.push(...status(W, H, [[`Rente: 3360 €`, 150], [ganz > 3360 ? `Es fehlen ${ganz - 3360} €. Woran das wohl liegt.` : `Übrig: ${3360 - ganz} €`, 330], [st.versteckt ? 'Alles sauber, Gerda.' : 'Achtung: geheime Zeile sichtbar']]));
    return n;
  },
  act(st, a, os) {
    const [was, x, y] = a.split(':'); const name = POSTEN[st.z][0].replace(' (geheim)', ''), weg = st.fort.includes(st.z) || (st.versteckt && st.z === 7);
    const pruefe = () => { if (st.z === 2 && st.werte[2][st.s] >= 100) os.flag('haus:likoer'); };
    if (was === 'zelle' && POSTEN[+x]) { st.z = +x; st.s = Math.max(0, Math.min(2, +y || 0)); }
    else if (was === 'plus' && !weg) { const alt = st.werte[st.z][st.s]; st.werte[st.z][st.s] = Math.max(0, Math.min(99999, alt + (Number(x) || 0))); os.flag('haus:geaendert'); if (+x === 100) os.log(`Im Haushaltsbuch 100 Euro mehr für ${name} eingetragen.`); pruefe(); }
    else if (was === 'mal' && !weg) { st.werte[st.z][st.s] = Math.min(99999, st.werte[st.z][st.s] * 2); os.flag('haus:doppelt'); os.log(`Das Budget für ${name} verdoppelt: ${st.werte[st.z][st.s]} Euro im ${MONAT[st.s]}.`); pruefe(); }
    else if (was === 'zellenull' && !weg) { st.werte[st.z][st.s] = 0; os.flag('haus:null'); os.flag(`haus:null:${st.z}`); os.log(`${name} im ${MONAT[st.s]} auf null gesetzt. ${wahl(os, ['Buchhaltung kann so einfach sein.', 'Ist nie passiert.'])}`); }
    else if (was === 'zeileweg') { if (weg) return; st.fort.push(st.z); os.sound('trash'); os.flag('haus:zeileweg'); os.flag(`haus:weg:${st.z}`); os.log(`„${name}“ komplett aus dem Haushaltsbuch gestrichen.`); }
    else if (was === 'zeileher') { st.fort = []; os.log('Gestrichene Zeilen im Haushaltsbuch reumütig zurückgeholt.'); os.flag('haus:zurueck'); }
    else if (was === 'geheim') { st.versteckt = !st.versteckt; os.flag(st.versteckt ? 'haus:versteckt' : 'haus:gezeigt'); os.log(st.versteckt ? 'Im Haushaltsbuch die Zeile „Sonstiges (geheim)“ versteckt. Gerda kam gerade rein.' : 'Die geheime Zeile im Haushaltsbuch wieder sichtbar gemacht. Gerda steht hinter ihm.'); }
    else if (was === 'null') meldung(os, 'Haushaltsbuch', 'Wirklich alle Zahlen auf null setzen?', 'warn', [{ label: 'Ja, alles null', action: 'nullja' }, { label: 'Nein', action: 'nix' }]);
    else if (was === 'nullja') { st.werte = st.werte.map((r) => r.map(() => 0)); os.flag('haus:allesnull'); os.flag('haus:null'); os.log('Alle Ausgaben auf null gesetzt. Heinz ist rechnerisch reich.'); }
    else if (was === 'dia') { st.bild = true; os.flag('haus:diagramm'); os.log(`Ein Balkendiagramm über ${wahl(os, ['Eierlikör', 'Dackelfutter und Zwerge'])} angeschaut und genickt.`); }
    else if (was === 'tab') st.bild = false;
    else if (was === 'drucken') { os.flag('haus:gedruckt'); os.log(`Das Haushaltsbuch ausgedruckt${st.versteckt ? '' : ', samt geheimer Zeile'}.`); drucke(os, 'Haushaltsbuch 2002', 12); }
  },
  missions: [
    { id: 'haus-likoer', text: 'Erhöhe das Eierlikör-Budget auf mindestens 100 Euro im Monat.', level: 2, done: 'haus:likoer' },
    { id: 'haus-null', seite: 'boese', text: 'Setz im Haushaltsbuch alle Ausgaben auf null.', level: 2, done: 'haus:allesnull' },
    { id: 'haus-geheim', text: 'Versteck die geheime Zeile im Haushaltsbuch vor Gerda.', level: 1, done: 'haus:versteckt' },
    { id: 'haus-streichen', seite: 'boese', text: 'Streich „Geschenke für Gerda“ aus dem Haushaltsbuch.', level: 2, done: 'haus:weg:5' },
  ],
});
