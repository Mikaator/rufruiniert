// Wohin gehört ein Auftrag? gut = hilft Opas PC, boese = richtet Schaden an, alles andere ist nur frech.
const GUT = `mail-kettebruch mail-retten netz-leisteweg foto-retten bank-sparen bank-dispoweg datei-retten viren-reinigen viren-pruefung
  modem-an kal-wecker install-sauber defrag-fertig druck-abbruch sys-staub sys-ordnung brief-gerda datei-gedicht`;
const BOESE = `mail-virus mail-prinz mail-alleweg mail-kuendigung mail-kette netz-gewinn netz-rouladen netz-vase netz-maeher foto-alleweg foto-gerdaweg
  bank-krause bank-999 bank-pluendern bank-dispo bank-boot datei-testament datei-wichtig datei-leeren datei-passwort viren-loeschen viren-frei
  kal-hochzeit kal-alles haus-null haus-streichen kegel-klauen klatsch-sperren klatsch-tot druck-99 druck-stau defrag-format defrag-chaos ahnen-heinz sys-garantie sys-werk sys-zettelweg`;
const liste = (s) => s.split(/\s+/).filter(Boolean);
export const SEITE = Object.fromEntries([...liste(GUT).map((id) => [id, 'gut']), ...liste(BOESE).map((id) => [id, 'boese'])]);

// Lange Klickwege (Klicks im Programm, siehe test/opas-pc-programme.mjs -v). Alles andere geht mit höchstens drei.
export const KLICKS = { 'mail-fuss-pfarrer': 4, 'mail-gerda-krause': 4, 'mail-kuendigung': 9, 'mail-virus': 4, 'netz-gewinn': 5, 'netz-leisteweg': 7, 'foto-retten': 4, 'foto-daumen': 6, 'bank-krause': 4, 'bank-999': 5,
  'datei-wichtig': 4, 'datei-leeren': 5, 'datei-retten': 5, 'brief-liebekrause': 5, 'malen-wurst': 5, 'malen-gerda': 4, 'karten-ass': 10, 'karten-abheben': 5, 'minen-sieg': 11, 'minen-fahnen': 6, 'viren-reinigen': 4,
  'kegel-wurf': 4, 'install-fertig': 4, 'install-sauber': 5, 'rechner-null': 4, 'rechner-gross': 5, 'sys-oma': 4, 'sys-ordner': 6 };
// Wie lang ein Klickweg sein darf, damit er in die Runde passt
export const hoechstens = (dauer, leute) => (dauer >= 180 ? 99 : dauer >= 120 ? 5 : dauer >= 90 && leute <= 3 ? 4 : 3);

// Gemeinsame Liste: Ab fünf Leuten sind es mehr Aufgaben, sonst haben die meisten nichts zu tun
export const listenlaenge = (leute) => (leute >= 5 ? 8 : 6);

// Im familienfreundlichen Modus nicht dabei
export const NICHT_FAMILIE = new Set(['klatsch-tot', 'haus-likoer', 'kegel-freibier', 'kegel-klauen']);

// Nie in derselben Runde: Wer das eine schafft, macht das andere unmöglich. Ein * steht für beliebige Enden.
const STREIT = [
  ['defrag-format', 'foto-* datei-* mail-fuss-pfarrer mail-gerda-krause malen-gerda klatsch-fuss defrag-*'],
  ['foto-alleweg', 'foto-* mail-fuss-pfarrer mail-gerda-krause malen-gerda klatsch-fuss'],
  ['foto-gerdaweg', 'foto-bart mail-gerda-krause malen-gerda'],
  ['mail-alleweg', 'mail-virus mail-prinz mail-kette mail-kettebruch mail-schwiegermutter mail-schwiegermutter-nein mail-frikadellen'],
  ['mail-kette', 'mail-kettebruch'],
  ['viren-loeschen', 'viren-pruefung viren-reinigen viren-frei'],
  ['kal-alles', 'kal-*'], ['kal-hochzeit', 'kal-wecker'],
  ['haus-null', 'haus-*'], ['ahnen-heinz', 'ahnen-rudi'], ['install-fertig', 'install-sauber'], ['install-auswurf', 'install-*'],
];
// Zwei Leute dürfen sich darum zanken, aber niemand bekommt beides
const GEGEN = [
  ['mail-schwiegermutter', 'mail-schwiegermutter-nein'], ['bank-pluendern', 'bank-sparen'], ['bank-dispo', 'bank-dispoweg'], ['modem-an', 'modem-aus'],
  ['sys-voll', 'sys-stumm musik-krause'], ['druck-99', 'druck-abbruch'], ['sys-frueher', 'sys-zukunft sys-1974'], ['defrag-fertig', 'defrag-chaos'], ['sys-aus', 'sys-neu'],
];
const passtAuf = (id, muster) => liste(muster).some((m) => (m.endsWith('*') ? id.startsWith(m.slice(0, -1)) : m === id));
const trifft = (paare, a, b) => paare.some(([x, y]) => (x === a && a !== b && passtAuf(b, y)) || (x === b && a !== b && passtAuf(a, y)));
export const streit = (a, b) => trifft(STREIT, a, b);
export const gegen = (a, b) => trifft(GEGEN, a, b);
