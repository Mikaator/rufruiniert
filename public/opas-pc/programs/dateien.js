// Opas Dateien: Ordner, Dateien öffnen, umbenennen, kopieren, wegwerfen; Papierkorb leeren oder wiederherstellen.
import { programm, box, text, knopf, bild, status, werkzeuge, meldung, zeile, rollliste, knoten } from './_teile.js';
import { SYMBOL, FOTOS, FOTO_INFO } from './_bilder.js';
import { wahl, wirfWeg, holZurueck, drucke } from './_welt.js';

const W = 740, H = 540;
const ORDNER = [['fotos', 'Meine Fotos'], ['briefe', 'Meine Briefe'], ['haus', 'Haus und Hof'], ['musik', 'Musik'], ['system', 'System (NICHT!)'], ['korb', 'Papierkorb']];
const ART = { foto: 'Bild', brief: 'Text', tabelle: 'Tabelle', musik: 'Musik', system: 'System' };
const BILDCHEN = { brief: SYMBOL.neu, tabelle: SYMBOL.tabelle, musik: SYMBOL.note, system: SYMBOL.zahnrad };
const TEXT = {
  testament: ['Mein letzter Wille (Version 9)', 'Der Kombi geht an Jonas, sobald er lenken kann.\nEugen, der Zwerg, geht an Krause. Zur Strafe.\nDie Schrauben bekommt, wer sie sortiert.', 'Im eigenen Testament geblättert. Krause erbt den Gartenzwerg.'],
  beschwerde: ['Beschwerde Nr. 14', 'Sehr geehrter Herr Krause,\nIhre Hecke wirft Schatten auf meinen Schatten.\nIch bitte um Rückschnitt bis gestern.', 'Beschwerde Nr. 14 gegen Krause noch mal durchgelesen und genickt.'],
  gedicht: ['Für Gerda', 'Rosen sind rot, Hortensien sind blau,\ndu bist seit 41 Jahren meine Frau.\nIch hab dich lieb, das weißt du ja.\nWo ist die Fernbedienung? Ach, da.', 'Das Liebesgedicht für Gerda geöffnet und heimlich geschnieft.'],
  rouladen: ['STRENG GEHEIM', 'Gerdas Rouladen, seit 1931 in der Familie.\nDas Geheimnis ist eine saure Gurke.\nMehr darf hier nicht stehen.', 'Das geheime Rouladenrezept geöffnet. Es ist eine Gurke.'],
  passwort: ['Meine Passwörter', 'Computer: 1234\nBank: 1234\nNeues sicheres Passwort: 12345', 'Die Datei mit allen Passwörtern geöffnet. Es ist nur eines.'],
  steuer: ['Steuer 2002', 'Einnahmen: Rente. Ausgaben: ja.\nAbsetzbar: Dackel (Wachdienst), Kegeln (Sport).', 'In die Steuererklärung geschaut. Der Dackel ist abgesetzt.'],
  kegelkasse: ['Kegelkasse', 'Soll: 412,00 Euro. Haben: 1 Knopf, 1 Kronkorken.', 'Die Kegelkasse geöffnet. Bestand: ein Knopf.'],
  liste: ['Krause-Beobachtung', '07:01 Rollo hoch. 07:02 schaut. 07:03 schaut zurück.\n07:04 Beide winken nicht.', 'Das Krause-Protokoll geöffnet, 640 Kilobyte.'],
  kernel: ['WICHTIG_system.sys', '01101000 01100101 01101001 01101110 01111010\nBITTE NICHT ANFASSEN', 'Eine Systemdatei geöffnet und die Nullen bewundert.'],
  maustreiber: ['maus_treiber.sys', 'Diese Datei hält die Maus zusammen.', 'Den Maustreiber gelesen. Kein gutes Buch.'],
  drucktreiber: ['drucker_geht_nicht.sys', 'Grund: keiner. Lösung: keine.', 'Den Druckertreiber geöffnet. Er weiß es auch nicht.'],
};
const NAMEN = ['WICHTIG', 'nicht_wichtig', 'für_Gerda_NICHT_öffnen', 'keine_Ahnung', 'neu_neu_final2', 'Wurst'];

export default programm({
  id: 'dateien', title: 'Opas Dateien', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M4 10h14l4 5h22v26H4z" fill="#e9bd46" stroke="#7d5f14" stroke-width="2"/><path d="M14 8h20v18H14z" fill="#fff" stroke="#888"/><path d="M18 13h12M18 17h12" stroke="#89a"/><path d="M4 20h40l-3 21H7z" fill="#fbdd86" stroke="#7d5f14" stroke-width="2"/></svg>',
  info: 'Opas Dateien. Ordnung ist das halbe Leben, die andere Hälfte ist Suchen.',
  init: () => ({ ordner: 'briefe', wahl: null, lies: null, nr: 0 }),
  oeffne(st, arg) { if (ORDNER.some((o) => o[0] === arg)) { st.ordner = arg; st.wahl = null; st.lies = null; } else if (arg === 'papierkorb') { st.ordner = 'korb'; st.wahl = null; st.lies = null; } },
  menue: (st, os) => ({ Datei: [['Öffnen', 'auf', !st.wahl], ['Drucken', 'drucken', !st.wahl || st.ordner === 'korb'], ['Schließen', 'ende']], Bearbeiten: [['Kopieren', 'kopie', !st.wahl || st.ordner === 'korb'], ['Umbenennen', 'name', !st.wahl], ['Löschen', 'weg', !st.wahl]], Extras: [['Papierkorb leeren', 'leeren', !os.sys.trash.length], ['Alles wiederherstellen', 'alleher', !os.sys.trash.length], ['Defragmentieren', 'defrag']], Hilfe: [['Info über Opas Dateien', 'info']] }),
  view(st, os) {
    const korb = st.ordner === 'korb', l = korb ? os.sys.trash : os.sys.files.filter((f) => f.ordner === st.ordner);
    const d = l.find((f) => f.id === st.wahl);
    const n = [...werkzeuge(W, 30, korb ? [['retten', 'Zurückholen', 'her', !d], ['stern', 'Alles zurück', 'alleher', !l.length], ['korb', 'Leeren', 'leeren', !l.length]] : [['ordner', 'Öffnen', 'auf', !d], ['neu', 'Kopieren', 'kopie', !d], ['text', 'Umbenennen', 'name', !d], ['drucken', 'Drucken', 'drucken', !d], ['loeschen', 'Löschen', 'weg', !d]], 108)];
    n.push(box(0, 86, 196, H - 114, 'prg-teile-liste'));
    ORDNER.forEach(([k, t], i) => { const an = st.ordner === k; n.push(zeile(4, 92 + i * 50, 188, 46, '', `ordner:${k}`, an), bild(10, 98 + i * 50, 34, 34, k === 'korb' ? SYMBOL.korb : SYMBOL.ordner), text(50, 104 + i * 50, 140, 24, t, an ? 'prg-teile-weiss' : '')); });
    n.push(box(200, 86, W - 200, 28, 'prg-teile-kopf'), text(250, 89, 240, 22, 'Name', 'prg-teile-fett'), text(546, 89, 70, 22, 'Art', 'prg-teile-fett'), text(630, 89, 90, 22, 'Größe', 'prg-teile-fett'));
    n.push(...rollliste(st, st.ordner, 200, 114, W - 200, 286, 40, l, (f, x, y, w, h) => { const an = f.id === st.wahl, c = an ? 'prg-teile-weiss' : ''; return [zeile(x, y, w, h, '', `wahl:${f.id}`, an), bild(x + 8, y + 5, 32, 30, f.typ === 'foto' ? FOTOS[f.id] || SYMBOL.bild : BILDCHEN[f.typ] || SYMBOL.neu), text(x + 48, y + 9, 290, 24, f.name, c), text(x + 344, y + 9, 80, 24, ART[f.typ] || 'Datei', c), text(x + 428, y + 9, 76, 24, `${f.kb} KB`, c)]; }));
    if (!l.length) n.push(text(230, 140, 440, 24, korb ? 'Der Papierkorb ist leer.' : 'Dieser Ordner ist leer.', 'prg-teile-grau'));
    n.push(box(200, 404, W - 200, H - 432, 'prg-dateien-unten'));
    if (d) n.push(text(216, 412, 510, 24, d.name, 'prg-teile-fett'), text(216, 436, 510, 22, korb ? 'Liegt im Müll. Noch ist es nicht zu spät.' : d.typ === 'system' ? 'ACHTUNG: Ohne diese Datei geht vielleicht nichts mehr.' : `${ART[d.typ] || 'Datei'}, zuletzt geändert: aus Versehen`), knopf(216, 462, 150, 42, korb ? 'Zurückholen' : 'Öffnen', korb ? 'her' : 'auf'), knopf(374, 462, 150, 42, korb ? 'Papierkorb leeren' : 'Löschen', korb ? 'leeren' : 'weg'));
    else n.push(text(216, 440, 510, 24, l.length ? 'Oben eine Datei anklicken.' : 'Hier gibt es nichts zu sehen.', 'prg-teile-grau'));
    if (st.lies && TEXT[st.lies]) { const t = TEXT[st.lies]; n.push(box(110, 120, 530, 290, 'prg-dateien-zettel'), box(112, 122, 526, 34, 'prg-dateien-zettelkopf'), text(124, 127, 400, 24, t[0], 'prg-teile-fett prg-teile-weiss'), knopf(596, 124, 38, 30, 'X', 'zu')); t[1].split('\n').forEach((z, i) => n.push(text(130, 176 + i * 30, 496, 28, z, 'prg-dateien-text'))); n.push(knopf(130, 356, 150, 40, 'Drucken', 'drucken'), knopf(480, 356, 150, 40, 'Schließen', 'zu')); }
    n.push(...status(W, H, [[`${l.length} Objekt(e)`, 140], [`Papierkorb: ${os.sys.trash.length}`, 160], [os.sys.virus ? 'Eine Katze sitzt auf der Festplatte' : 'Freier Speicher: 14 MB']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':'), korb = st.ordner === 'korb';
    const d = (korb ? os.sys.trash : os.sys.files).find((f) => f.id === st.wahl);
    if (was === 'zu') { st.lies = null; return; }
    if (was === 'ordner') { st.ordner = ORDNER.some((o) => o[0] === x) ? x : 'briefe'; st.wahl = null; st.lies = null; return; }
    if (was === 'wahl') { st.wahl = x; st.lies = null; return; }
    if (was === 'defrag') return os.open('defrag');
    if (was === 'leeren') { if (os.sys.trash.length) meldung(os, 'Papierkorb leeren', `${os.sys.trash.length} Datei(en) für immer vernichten?`, 'warn', [{ label: 'Für immer weg', action: 'leerenja' }, { label: 'Lieber nicht', action: 'nix' }]); return; }
    if (was === 'leerenja') { const z = os.sys.trash.length; if (!z) return; const g = os.sys.trash; os.sys.trash = []; st.wahl = null; os.sound('trash'); os.flag('korb:leer'); os.log(`Papierkorb geleert. ${z > 1 ? `${z} Dateien sind` : `„${g[0].name}“ ist`} für immer weg.${g.some((f) => f.typ === 'foto') ? ' Fotos waren auch dabei.' : ''}`); return; }
    if (was === 'alleher') { const g = [...os.sys.trash]; if (!g.length) return; g.forEach((f) => holZurueck(os, f.id)); if (g.some((f) => f.typ === 'foto')) os.flag('foto:gerettet'); os.flag('korb:gerettet'); os.log(`Den ganzen Papierkorb wieder ausgepackt, ${g.length} Datei(en).`); return; }
    if (!d) return;
    if (was === 'her') { holZurueck(os, d.id); st.wahl = null; if (d.typ === 'foto') os.flag('foto:gerettet'); os.flag('korb:gerettet'); os.log(`„${d.name}“ aus dem Papierkorb geholt und abgewischt.`); }
    else if (was === 'auf') { if (korb) return; if (d.typ === 'foto') return os.open('fotos', d.id); if (d.typ === 'musik') return os.open('musik', d.id); const k = d.von || d.id; if (TEXT[k]) { st.lies = k; os.flag(`datei:auf:${k}`); os.log(TEXT[k][2]); } else meldung(os, d.name, 'Diese Datei ist leer. Sie hieß nur so wichtig.'); }
    else if (was === 'drucken') { os.log(`„${d.name}“ ausgedruckt.${d.id === 'passwort' ? ' Der Zettel mit den Passwörtern liegt jetzt offen herum.' : ''}`); os.flag(`datei:druck:${d.von || d.id}`); drucke(os, d.name.slice(0, 32), d.typ === 'tabelle' ? 12 : 1, d.typ === 'foto' ? d.id : ''); }
    else if (was === 'kopie') { if (korb) return; if (os.sys.files.length >= 48) return meldung(os, 'Opas Dateien', 'Die Festplatte ist voll mit Kopien.', 'error'); st.nr++; os.sys.files.push({ ...d, id: `kopie${st.nr}`, von: d.von || d.id, typ: d.typ === 'foto' ? 'brief' : d.typ, name: `Kopie_von_${d.name}`.slice(0, 34) }); os.flag('datei:kopie'); os.log(`„${d.name}“ kopiert, zur Sicherheit, in denselben Ordner.`); }
    else if (was === 'name') { const alt = d.name, endung = alt.slice(alt.lastIndexOf('.')); d.name = wahl(os, NAMEN.filter((q) => !alt.startsWith(q))) + (endung.length < 6 ? endung : ''); os.flag('datei:name'); os.log(`„${alt}“ in „${d.name}“ umbenannt. Findet nie wieder jemand.`); }
    else if (was === 'weg') {
      if (korb) return; if (d.id === 'kernel') return meldung(os, 'ACHTUNG', 'WICHTIG_system.sys wirklich löschen? Es steht WICHTIG drauf!', 'warn', [{ label: 'Trotzdem löschen', action: 'kernel' }, { label: 'Oh. Nein.', action: 'nix' }]);
      wirfWeg(os, d.id); st.wahl = null; st.lies = null; os.flag('datei:weg');
      const S = { testament: 'Testament weggeworfen. Krause erbt jetzt doch keinen Gartenzwerg.', beschwerde: 'Beschwerde Nr. 14 weggeworfen. Der Frieden im Heckenweg ist nah.', gedicht: 'Gerdas Liebesgedicht in den Papierkorb geworfen.', rouladen: 'Das geheime Rouladenrezept weggeworfen. 71 Jahre Tradition.', passwort: 'Passwort-Datei gelöscht. Es war ja nur 1234.', liste: 'Alle Beobachtungen über Krause gelöscht. Heinz muss von vorne anfangen.', kegelkasse: 'Die Kegelkasse gelöscht. Der Knopf ist auch weg.', steuer: 'Steuererklärung gelöscht. Der Dackel ist nicht mehr absetzbar.' };
      os.log(S[d.id] || `„${d.name}“ in den Papierkorb geworfen.`);
    } else if (was === 'kernel') { if (d.id !== 'kernel' || korb) return; wirfWeg(os, 'kernel'); st.wahl = null; os.flag('datei:weg'); os.sound('error'); os.log('Datei „WICHTIG_system.sys“ gelöscht. Es stand extra WICHTIG drauf.'); meldung(os, 'Ups', 'Der Computer fühlt sich jetzt leichter. Und dümmer.', 'error'); }
  },
  missions: [
    { id: 'datei-testament', seite: 'boese', text: 'Wirf Opas Testament in den Papierkorb.', level: 2, done: 'weg:testament' },
    { id: 'datei-wichtig', seite: 'boese', text: 'Lösche die Datei, auf der WICHTIG steht.', level: 3, done: 'weg:kernel' },
    { id: 'datei-leeren', seite: 'boese', text: 'Leere den Papierkorb. Es muss etwas drin sein!', level: 3, done: 'korb:leer' },
    { id: 'datei-retten', seite: 'gut', text: 'Hol eine Datei aus dem Papierkorb zurück.', level: 3, done: 'korb:gerettet' },
    { id: 'datei-passwort', seite: 'boese', text: 'Druck Opas Passwörter aus.', level: 2, done: 'datei:druck:passwort' },
    { id: 'datei-gedicht', text: 'Lies Opas Liebesgedicht für Gerda.', level: 2, done: 'datei:auf:gedicht' },
    { id: 'datei-name', seite: 'boese', text: 'Benenne irgendeine Datei um, damit Opa sie nie wiederfindet.', level: 1, done: 'datei:name' },
  ],
});
