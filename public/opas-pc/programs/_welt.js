// Gemeinsame Welt aller Programme: Figuren, Dateien, Anfangszustand des PCs.
import { FOTO_INFO } from './_bilder.js';

// an = Dativ/Akkusativ nach "an", von = Satzanfang
export const LEUTE = {
  gerda: { name: 'Oma Gerda', an: 'Oma Gerda', adr: 'gerda@heimatnetz' },
  pfarrer: { name: 'Pfarrer Huber', an: 'Pfarrer Huber', adr: 'pfarrer.huber@kirche-sankt-egon' },
  jonas: { name: 'Enkel Jonas', an: 'Enkel Jonas', adr: 'jonas_drache@heimatnetz' },
  moni: { name: 'Tochter Monika', an: 'Tochter Monika', adr: 'monika@heimatnetz' },
  krause: { name: 'Nachbar Krause', an: 'Nachbar Krause', adr: 'krause@hecke-weg7' },
  arzt: { name: 'Dr. Sauer', an: 'Hausarzt Dr. Sauer', adr: 'praxis@dr-sauer' },
  bank: { name: 'Herr Pfennig', an: 'Herrn Pfennig von der Kreiskasse', adr: 'pfennig@kreiskasse' },
  kegel: { name: 'Kegelverein', an: 'den Kegelverein', adr: 'alle@alle-neune' },
};
export const WER = Object.keys(LEUTE);

const foto = (id) => ({ id, name: FOTO_INFO[id].datei, typ: 'foto', ordner: 'fotos', kb: 180 + FOTO_INFO[id].name.length * 17 });
const datei = (id, name, typ, ordner, kb) => ({ id, name, typ, ordner, kb });
const START_DATEIEN = [
  ...Object.keys(FOTO_INFO).map(foto),
  datei('testament', 'testament_NEU_neu2.txt', 'brief', 'briefe', 24),
  datei('beschwerde', 'beschwerde_krause_14.txt', 'brief', 'briefe', 31),
  datei('gedicht', 'gedicht_gerda.txt', 'brief', 'briefe', 6),
  datei('rouladen', 'rouladen_geheim.txt', 'brief', 'briefe', 9),
  datei('passwort', 'passwoerter.txt', 'brief', 'briefe', 1),
  datei('steuer', 'steuer_2002.tab', 'tabelle', 'haus', 88),
  datei('kegelkasse', 'kegelkasse.tab', 'tabelle', 'haus', 42),
  datei('liste', 'krause_beobachtung.tab', 'tabelle', 'haus', 640),
  datei('polka', 'dackelpolka.mus', 'musik', 'musik', 3100),
  datei('schnarchen', 'gerda_schnarcht.mus', 'musik', 'musik', 5400),
  datei('kernel', 'WICHTIG_system.sys', 'system', 'system', 9000),
  datei('maustreiber', 'maus_treiber.sys', 'system', 'system', 120),
  datei('drucktreiber', 'drucker_geht_nicht.sys', 'system', 'system', 310),
];

// Vorschlag für den Startzustand; fehlende Felder ergänzt jedes Programm selbst (siehe normal()).
export const PC_START = {
  wallpaper: 'wiese', volume: 40, online: false, virus: false, money: 1284.5,
  files: START_DATEIEN, trash: [], printed: [], mode: 'normal',
  druck: [],            // Druckerwarteschlange: { name, seiten, fertig, bild }
  leisten: [],          // ungewollte Symbolleisten im Internet
  programme: [],        // nachinstallierte Programme
  schutz: true,         // Virenschutz läuft
  sprache: 'deutsch', maus: 'normal', benutzer: 'Heinz', uhr: 'richtig',
};
const kopie = (x) => JSON.parse(JSON.stringify(x));

// Ergänzt fehlende oder andersförmige Felder. Liefert die Felder zurück, die gesetzt werden müssen.
function fehlend(sys) {
  const neu = {};
  for (const k in PC_START) if (sys[k] === undefined || sys[k] === null) neu[k] = kopie(PC_START[k]);
  if (!Array.isArray(sys.files) || sys.files.some((f) => !f || !f.ordner)) neu.files = kopie(START_DATEIEN);
  for (const k of ['trash', 'printed', 'druck', 'leisten', 'programme']) if (!Array.isArray(sys[k])) neu[k] = [];
  if (typeof sys.money !== 'number') neu.money = PC_START.money;
  if (typeof sys.volume !== 'number') neu.volume = PC_START.volume;
  return neu;
}
export const normal = (sys) => ({ ...sys, ...fehlend(sys || {}) });
export const richteEin = (sys) => Object.assign(sys, fehlend(sys));

// ---------- kleine Helfer ----------
export const wahl = (os, liste) => liste[Math.floor(os.rand() * liste.length) % liste.length];
export function geld(n) {
  const r = Math.round(Math.abs(n) * 100);
  const euro = String(Math.floor(r / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 && r ? '−' : ''}${euro},${String(r % 100).padStart(2, '0')} €`;
}
export const zahle = (os, betrag) => { os.sys.money = Math.round((os.sys.money - betrag) * 100) / 100; };
export const fotosVon = (sys) => sys.files.filter((f) => f.typ === 'foto' && FOTO_INFO[f.id]);

// Datei in den Papierkorb. Setzt weg:<id>, gibt die Datei zurück.
export function wirfWeg(os, id) {
  const i = os.sys.files.findIndex((f) => f.id === id);
  if (i < 0) return null;
  const [f] = os.sys.files.splice(i, 1);
  os.sys.trash.push(f);
  os.sound('trash');
  os.flag(`weg:${id}`);
  return f;
}
export function holZurueck(os, id) {
  const i = os.sys.trash.findIndex((f) => f.id === id);
  if (i < 0) return null;
  const [f] = os.sys.trash.splice(i, 1);
  os.sys.files.push(f);
  os.flag(`gerettet:${id}`);
  return f;
}
// Druckauftrag anlegen und Druckerfenster zeigen
export function drucke(os, name, seiten = 1, bild = '') {
  if (os.sys.druck.length >= 8) { os.dialog({ title: 'Drucker', text: 'Die Warteschlange ist voll. Der Drucker weint leise.', icon: 'error', buttons: [{ label: 'OK', action: 'nix' }] }); return; }
  os.sys.druck.push({ name, seiten, fertig: 0, bild });
  os.sound('print');
  os.flag('druck:auftrag');
  os.open('drucker');
}
// Prüft die Verbindung, sonst Meldung mit Einwahl-Knopf
export function netzDa(os, wofuer) {
  if (os.sys.online) return true;
  os.dialog({ title: 'Keine Verbindung', text: `${wofuer} geht nur mit Internet. Das Modem ist aus.`, icon: 'warn', buttons: [{ label: 'Einwählen', action: 'netz:an' }, { label: 'Abbrechen', action: 'nix' }] });
  return false;
}
