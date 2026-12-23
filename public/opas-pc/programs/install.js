// Heft-CD: Software installieren, mit Assistent, vorangekreuzten Extras und Kleingedrucktem.
import { programm, box, text, knopf, bild, status, balken, haken, zeile, meldung, knoten, gruppe } from './_teile.js';
import { wahl, zahle } from './_welt.js';

const W = 700, H = 510;
const i48 = (m) => `<svg viewBox="0 0 48 48">${m}</svg>`;
const WARE = [
  { id: 'aquarium', name: 'Aquarium-Bildschirmschoner', satz: 'Fische, die man nicht füttern muss.', log: 'Ein Aquarium auf dem Computer installiert. Heinz hat Futter auf den Bildschirm gestreut.', b: i48('<rect x="4" y="8" width="40" height="32" rx="3" fill="#5ab4dc" stroke="#345" stroke-width="2"/><path d="M12 24q8-9 17 0l7-6v13l-7-6q-9 8-17-1z" fill="#f08a1d" stroke="#7a3a08"/><circle cx="17" cy="23" r="1.500"/>') },
  { id: 'wahrsager', name: 'Madame Zirkonias Glaskugel', satz: 'Sagt die Zukunft voraus. Meist Regen.', log: 'Eine Wahrsagerin installiert. Prognose für morgen: Kartoffelsuppe.', b: i48('<circle cx="24" cy="20" r="16" fill="#b38be0" stroke="#4a2a70" stroke-width="2"/><path d="M12 36h24l4 8H8z" fill="#8a5a2c" stroke="#3d200b" stroke-width="2"/><path d="M16 14q4-6 10-5" fill="none" stroke="#fff" stroke-width="3"/>') },
  { id: 'traktor', name: 'Traktor-Simulator Gold', satz: '40 Stunden pflügen. In Echtzeit.', log: 'Den Traktor-Simulator installiert und sofort einen Zaun umgefahren.', b: i48('<path d="M10 16h14v-8h10v14h8v12H10z" fill="#d23c2c" stroke="#5f130c" stroke-width="2"/><circle cx="16" cy="34" r="9" fill="#333" stroke="#111"/><circle cx="16" cy="34" r="4" fill="#f2c53a"/><circle cx="37" cy="37" r="6" fill="#333"/>') },
  { id: 'turbo', name: 'Arbeitsspeicher-Verdoppler', satz: 'Macht aus 64 MB einfach 128 MB!', log: 'Den Arbeitsspeicher „verdoppelt“. Der Computer ist jetzt halb so schnell.', b: i48('<path d="M4 16h40v18H4z" fill="#3a8a4a" stroke="#143a1c" stroke-width="2"/><path d="M9 20h7v9H9zM20 20h7v9h-7zM31 20h7v9h-7z" fill="#222"/><path d="M8 34v5M14 34v5M20 34v5M26 34v5M32 34v5M38 34v5" stroke="#d9a520" stroke-width="3"/>') },
];
const EXTRA = [['leiste', 'Glitzer-Leiste 3000 installieren (empfohlen!)'], ['start', 'Gewinnseite als Startseite festlegen'], ['einwahl', 'Goldleitung: nur 1,99 € pro Sekunde'], ['zeitung', 'Zeitschrift „Dackel heute“ abonnieren']];
const KLEIN = ['§1 Der Nutzer (Heinz) stimmt allem zu.', '§2 Auch dem, was erst später dazukommt.', '§3 Der Dackel geht in Teilen an den Hersteller über.', '§4 Wer das liest, ist der Erste.'];

export default programm({
  id: 'install', title: 'Heft-CD „Computer & Garten“', kurz: 'Heft-CD', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#dfe6ee" stroke="#667" stroke-width="2"/><path d="M24 24L40 12A20 20 0 0 1 44 26z" fill="#b8e0c8"/><path d="M24 24L8 36A20 20 0 0 1 4 22z" fill="#e6c4e4"/><circle cx="24" cy="24" r="7" fill="#fff" stroke="#667" stroke-width="2"/><circle cx="24" cy="24" r="2.500" fill="#667"/></svg>',
  info: 'Heft-CD 7/2002. 1.000 Vollversionen, davon 4 brauchbar.',
  init: () => ({ schritt: 'wahl', ware: 0, extra: EXTRA.map(() => true), ok: false, v: 0 }),
  menue: () => ({ Datei: [['Zurück zur Übersicht', 'menue'], ['CD auswerfen', 'auswurf'], ['Schließen', 'ende']], Hilfe: [['Info über die Heft-CD', 'info']] }),
  view(st, os) {
    const w = WARE[st.ware], n = [box(0, 30, 172, H - 58, 'prg-install-rand'), bild(36, 60, 100, 100, w.b), text(8, 176, 156, 26, 'Assistent', 'prg-install-gross'), text(8, 210, 156, 24, { wahl: 'Auswahl', recht: 'Schritt 1 von 3', extra: 'Schritt 2 von 3', lauf: 'Schritt 3 von 3', fertig: 'Fertig!' }[st.schritt], 'prg-teile-weiss prg-teile-mitte'), text(8, 420, 156, 24, 'Computer & Garten', 'prg-teile-weiss prg-teile-mitte')];
    const x = 188, b = W - x - 16;
    if (st.schritt === 'wahl') {
      n.push(text(x, 40, b, 32, 'Willkommen auf der Heft-CD!', 'prg-teile-gross'));
      WARE.forEach((q, i) => { const y = 82 + i * 90, da = os.sys.programme.includes(q.name); n.push(box(x, y, b, 82, 'prg-install-karte'), bild(x + 8, y + 9, 64, 64, q.b), text(x + 82, y + 14, 270, 24, q.name, 'prg-teile-fett'), text(x + 82, y + 42, 290, 24, q.satz), knopf(x + b - 126, y + 20, 118, 42, da ? 'Ist drauf' : 'Installieren', `ware:${i}`, { off: da })); });
    } else if (st.schritt === 'recht') {
      n.push(text(x, 40, b, 32, 'Kleingedrucktes', 'prg-teile-gross'), text(x, 76, b, 24, 'Bitte lesen Sie die 84 Seiten sorgfältig durch:'), box(x, 106, b, 170, 'prg-teile-liste'));
      KLEIN.forEach((k, i) => n.push(text(x + 12, 118 + i * 36, b - 24, 26, k)));
      n.push(haken(x, 290, b, 38, 'Ich habe alles gelesen (gelogen)', st.ok, 'ok'));
    } else if (st.schritt === 'extra') {
      n.push(text(x, 40, b, 32, 'Nützliche Extras', 'prg-teile-gross'), text(x, 76, b, 24, 'Diese Extras hat noch niemand gewollt:'));
      EXTRA.forEach((e, i) => n.push(haken(x, 112 + i * 52, b, 44, e[1], st.extra[i], `extra:${i}`)));
      n.push(knopf(x, 330, 230, 40, 'Alle Haken entfernen', 'keine'));
    } else if (st.schritt === 'lauf') n.push(text(x, 40, b, 32, `Installiere ${w.name}`, 'prg-teile-gross'), balken(x, 130, b, 34, st.v / 5), text(x, 176, b, 26, ['Kopiere Dateien …', 'Kopiere noch mehr Dateien …', 'Verstelle Einstellungen …', 'Lege 14 Symbole an …', 'Fast fertig …', 'Fertig'][st.v]), text(x, 214, b, 26, 'Verbleibende Zeit: 3 Sekunden, seit einer Weile.', 'prg-teile-grau'));
    else n.push(text(x, 40, b, 32, 'Installation gelungen!', 'prg-teile-gross'), text(x, 90, b, 26, `${w.name} ist jetzt für immer da.`), text(x, 122, b, 26, 'Bitte starten Sie Heinz neu.'), knopf(x, 180, 260, 50, 'Noch etwas installieren', 'menue'));
    if (['recht', 'extra'].includes(st.schritt)) n.push(box(x, 400, b, 2, 'prg-teile-strich'), knopf(x + b - 360, 412, 112, 46, 'Zurück', 'zurueck'), knopf(x + b - 242, 412, 112, 46, 'Weiter', 'weiter', { off: st.schritt === 'recht' && !st.ok, cls: 'prg-teile-haupt' }), knopf(x + b - 114, 412, 114, 46, 'Abbrechen', 'abbruch'));
    n.push(...status(W, H, [[`${os.sys.programme.length} Programme von CD`, 210], [os.sys.leisten.length ? `${os.sys.leisten.length} Symbolleiste(n) im Netzgucker` : 'Laufwerk D dreht sich']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':'), w = WARE[st.ware];
    if (was === 'ware' && WARE[+x]) { if (os.sys.programme.includes(WARE[+x].name)) return; Object.assign(st, { ware: +x, schritt: 'recht', ok: false, extra: EXTRA.map(() => true), v: 0 }); }
    else if (was === 'ok') { st.ok = !st.ok; if (st.ok) os.flag('install:gelogen'); }
    else if (was === 'extra' && EXTRA[+x]) st.extra[+x] = !st.extra[+x];
    else if (was === 'keine') { st.extra = EXTRA.map(() => false); }
    else if (was === 'zurueck') st.schritt = st.schritt === 'extra' ? 'recht' : 'wahl';
    else if (was === 'weiter') { if (st.schritt === 'recht' && st.ok) st.schritt = 'extra'; else if (st.schritt === 'extra') { st.schritt = 'lauf'; st.v = 0; } }
    else if (was === 'abbruch') { st.schritt = 'wahl'; os.flag('install:abbruch'); os.log(`Die Installation von „${w.name}“ abgebrochen. ${wahl(os, ['Zum ersten Mal Kleingedrucktes gelesen.', 'Der Assistent war beleidigt.'])}`); }
    else if (was === 'menue') { if (st.schritt !== 'lauf') st.schritt = 'wahl'; }
    else if (was === 'auswurf') { st.schritt = 'wahl'; os.flag('install:auswurf'); os.log(wahl(os, ['CD-Schublade geöffnet und die Kaffeetasse abgestellt.', 'CD ausgeworfen. Sie liegt jetzt unter dem Blumentopf.'])); }
  },
  tick(st, os) {
    if (st.schritt !== 'lauf') return;
    if (++st.v < 5) return;
    st.v = 5; st.schritt = 'fertig'; const w = WARE[st.ware];
    if (!os.sys.programme.includes(w.name)) os.sys.programme.push(w.name);
    os.sound('tada'); os.flag('install:fertig'); os.flag(`install:${w.id}`); os.log(w.log);
    if (!st.extra.some(Boolean)) { os.flag('install:sauber'); os.log('Bei der Installation alle ungewollten Extras abgewählt. Jonas ist stolz.'); }
    if (st.extra[0] && !os.sys.leisten.includes('Glitzer-Leiste 3000')) { os.sys.leisten.push('Glitzer-Leiste 3000'); os.flag('leiste:da'); os.log('Dabei versehentlich die Glitzer-Leiste 3000 mitinstalliert.'); }
    if (st.extra[2]) { zahle(os, 119.4); os.flag('install:goldleitung'); os.flag('geld:weg'); os.log('Die „Goldleitung“ für 1,99 Euro pro Sekunde aktiviert. Eine Minute lang.'); }
    if (st.extra[3]) os.log('Die Zeitschrift „Dackel heute“ für zwei Jahre abonniert.');
  },
  missions: [
    { id: 'install-fertig', text: 'Installiere irgendein Programm von der Heft-CD.', level: 3, done: 'install:fertig' },
    { id: 'install-sauber', seite: 'gut', text: 'Installiere etwas von der Heft-CD ohne die ungewollten Extras.', level: 3, done: 'install:sauber' },
    { id: 'install-abbruch', seite: 'gut', text: 'Fang eine Installation an und brich sie wieder ab.', level: 1, done: 'install:abbruch' },
    { id: 'install-auswurf', text: 'Wirf die Heft-CD aus.', level: 1, done: 'install:auswurf' },
  ],
});
