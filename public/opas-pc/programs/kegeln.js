// Vereinsverwaltung „Alle Neune“: Mitglieder, Kasse, Wahl und ein echter Kegelwurf.
import { programm, box, text, knopf, bild, status, reiter, rollliste, zeile, gruppe, meldung, knoten } from './_teile.js';
import { wahl, zahle, geld, drucke } from './_welt.js';

const W = 720, H = 540;
const LEUTE = [['Heinz', 'Kassenwart'], ['Kegel-Klaus', '1. Vorstand'], ['Krause', 'Beschwerdestelle'], ['Pfarrer Huber', 'Seelsorge'], ['Doppel-Dieter', 'Mitglied'], ['Rosi Rinne', 'Schriftführerin'], ['Herr Pfennig', 'Sponsor'], ['Wurst-Willi', 'Verpflegung']];
const AMT = ['Kaiser auf Lebenszeit', '1. Vorstand', 'Kassenwart', 'Eierlikörbeauftragter', 'Mitglied', 'Bahnputzer'];
const PLATZ = [[2, 0], [1, 1], [3, 1], [0, 2], [2, 2], [4, 2], [1, 3], [3, 3], [2, 4]];
const KEGEL = '<svg viewBox="0 0 30 60"><path d="M10 24Q6 6 15 4q9 2 5 20 7 18 1 34H9Q3 42 10 24z" fill="#fffaf0" stroke="#6d6350" stroke-width="2"/><path d="M10 19h10M9.500 23h11" stroke="#d63c30" stroke-width="3"/></svg>';
const LIEGT = '<svg viewBox="0 0 30 60"><path d="M2 50q0-7 8-7 12-3 18 2-4 11-18 9-8 1-8-4z" fill="#d8cfb8" stroke="#8f8672" stroke-width="2"/></svg>';

export default programm({
  id: 'kegeln', title: 'Vereinsmeister „Alle Neune“', kurz: 'Alle Neune', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M29 24q-5-15 4-20 9 5 4 20 6 10 1 20H28q-5-10 1-20z" fill="#fffaf0" stroke="#6d6350" stroke-width="2"/><path d="M28 18h10" stroke="#d63c30" stroke-width="3"/><circle cx="15" cy="32" r="12" fill="#26375f" stroke="#111a30" stroke-width="2"/><circle cx="12" cy="28" r="1.800" fill="#fff"/><circle cx="18" cy="27" r="1.800" fill="#fff"/><circle cx="16" cy="33" r="1.800" fill="#fff"/></svg>',
  info: 'Vereinsmeister. Verwaltet 34 Mitglieder, 1 Kugel und 0 Euro.',
  init: (rand) => ({ seite: 'mitglieder', leute: LEUTE.map((l, i) => ({ n: l[0], a: l[1], b: rand() < 0.5 && i > 0 })), wahl: 1, kasse: 412, kegel: PLATZ.map(() => true), wurf: 0, letzte: null, ziel: 1, neun: 0 }),
  menue: () => ({ Datei: [['Mitgliederliste drucken', 'drucken'], ['Schließen', 'ende']], Ansicht: [['Mitglieder', 'seite:mitglieder'], ['Kasse', 'seite:kasse'], ['Kegelbahn', 'seite:bahn']], Hilfe: [['Info über Vereinsmeister', 'info']] }),
  view(st, os) {
    const n = []; [['mitglieder', 'Mitglieder'], ['kasse', 'Vereinskasse'], ['bahn', 'Kegelbahn']].forEach(([k, t], i) => n.push(reiter(8 + i * 156, 36, 152, 36, t, st.seite === k, `seite:${k}`)));
    n.push(box(8, 71, W - 16, H - 107, 'prg-teile-karte'));
    if (st.seite === 'mitglieder') {
      n.push(box(18, 82, 430, 26, 'prg-teile-kopf'), text(28, 84, 160, 22, 'Name', 'prg-teile-fett'), text(178, 84, 160, 22, 'Amt', 'prg-teile-fett'), text(366, 84, 70, 22, 'Beitrag', 'prg-teile-fett'));
      n.push(...rollliste(st, 'l', 18, 108, 430, 384, 47, st.leute, (l, x, y, w, h, i) => { const c = i === st.wahl ? 'prg-teile-weiss' : ''; return [zeile(x, y, w, h, '', `wer:${i}`, i === st.wahl), text(x + 8, y + 11, 150, 24, l.n, `prg-teile-fett ${c}`), text(x + 158, y + 11, 192, 24, l.a, c), text(x + 350, y + 11, 66, 24, l.b ? 'bezahlt' : 'OFFEN', c || (l.b ? 'prg-teile-gruen' : 'prg-teile-rot'))]; }));
      const l = st.leute[st.wahl];
      n.push(...gruppe(460, 78, 242, 414, l ? l.n : 'Niemand'));
      if (l) [['Beitrag kassieren', 'beitrag', l.b], ['Befördern', 'hoch', AMT.indexOf(l.a) === 0], ['Degradieren', 'runter', AMT.indexOf(l.a) === AMT.length - 1], ['Mahnung schicken', 'mahnung', l.b], ['Rauswerfen', 'raus', false]].forEach(([t, a, off], i) => n.push(knopf(474, 108 + i * 58, 214, 50, t, a, { off })));
      n.push(knopf(474, 416, 214, 60, 'Waldi aufnehmen', 'waldi', { off: st.leute.some((q) => q.n === 'Waldi (Dackel)') }));
    } else if (st.seite === 'kasse') {
      n.push(text(30, 90, 640, 40, `Kassenstand: ${geld(st.kasse)}`, 'prg-teile-gross'), text(30, 132, 640, 24, st.kasse > 0 ? 'Laut Buch. In der Kassette liegt ein Knopf.' : 'Die Kasse ist leer. Der Knopf ist noch da.', 'prg-teile-grau'));
      [['Runde Freibier (−120 €)', 'freibier'], ['Neue Kugel (−80 €)', 'kugel'], ['Kasse „ausleihen“', 'klauen'], ['50 € spenden', 'spende'], ['Kasse prüfen lassen', 'pruefen'], ['Kegelfahrt buchen (−300 €)', 'fahrt']].forEach(([t, a], i) => n.push(knopf(30 + (i % 2) * 334, 176 + Math.floor(i / 2) * 76, 322, 62, t, a)));
      n.push(text(30, 420, 660, 24, 'Kassenwart: Heinz. Kassenprüfer: auch Heinz.'));
    } else {
      n.push(box(18, 80, 400, 412, 'prg-kegel-bahn'), box(98, 80, 240, 412, 'prg-kegel-holz'));
      PLATZ.forEach(([px, py], i) => n.push(bild(116 + px * 44, 92 + py * 34, 32, 64, st.kegel[i] ? KEGEL : LIEGT)));
      n.push(box(98 + 34 + st.ziel * 62, 424, 52, 52, `prg-kegel-kugel${st.wurf % 2 ? ' prg-kegel-roll' : ' prg-kegel-roll2'}`));
      n.push(text(434, 84, 260, 34, st.letzte === null ? 'Heinz ist dran!' : st.letzte === 9 ? 'ALLE NEUNE!' : st.letzte === 0 ? 'Pudel! Null!' : `${st.letzte} Kegel!`, 'prg-teile-gross'), text(434, 120, 260, 24, `Noch ${st.kegel.filter(Boolean).length} im Stehen, Wurf ${st.wurf}`));
      ['Links', 'Mitte', 'Rechts'].forEach((t, i) => n.push(knopf(434 + i * 88, 156, 84, 48, t, `ziel:${i}`, { cls: st.ziel === i ? 'prg-teile-gedrueckt' : '' })));
      n.push(knopf(434, 216, 260, 80, 'KUGEL WERFEN', 'wurf', { cls: 'prg-teile-haupt' }), knopf(434, 306, 260, 48, 'Kegel aufstellen', 'aufstellen'), knopf(434, 362, 260, 48, 'Mit dem Fuß nachhelfen', 'fuss'), text(434, 424, 260, 24, `Alle Neune bisher: ${st.neun}`));
    }
    n.push(...status(W, H, [[`${st.leute.length} Mitglieder`, 150], [`${st.leute.filter((l) => !l.b).length} haben nicht bezahlt`, 230], ['Gut Holz!']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':'), l = st.leute[st.wahl];
    if (was === 'seite') st.seite = ['mitglieder', 'kasse', 'bahn'].includes(x) ? x : 'mitglieder';
    else if (was === 'wer') { if (st.leute[+x]) st.wahl = +x; }
    else if (was === 'drucken') { os.flag('kegel:druck'); os.log('Die Mitgliederliste vom Kegelverein gedruckt, 34 Namen und ein Bierfleck.'); drucke(os, 'Mitgliederliste', 3); }
    else if (was === 'waldi') { if (st.leute.some((q) => q.n === 'Waldi (Dackel)')) return; st.leute.push({ n: 'Waldi (Dackel)', a: 'Mitglied', b: false }); st.wahl = st.leute.length - 1; os.flag('kegel:waldi'); os.sound('ding'); os.log('Dackel Waldi als ordentliches Mitglied in den Kegelverein aufgenommen.'); }
    else if (['beitrag', 'hoch', 'runter', 'mahnung', 'raus'].includes(was)) {
      if (!l) return;
      if (was === 'beitrag') { if (l.b) return; l.b = true; st.kasse += 12; os.flag('kegel:beitrag'); os.log(`Bei ${l.n} 12 Euro Vereinsbeitrag kassiert.`); }
      else if (was === 'hoch' || was === 'runter') { let i = AMT.indexOf(l.a); if (i < 0) i = 4; i = Math.max(0, Math.min(AMT.length - 1, i + (was === 'hoch' ? -1 : 1))); if (AMT[i] === l.a) return; l.a = AMT[i]; os.flag(`kegel:${was}`); if (i === 0) os.flag('kegel:kaiser'); os.log(i === 0 ? `${l.n} zum Kaiser auf Lebenszeit vom Kegelverein ernannt.` : `${l.n} ist im Kegelverein jetzt ${AMT[i]}.`); }
      else if (was === 'mahnung') { if (l.b) return; os.flag('kegel:mahnung'); os.log(l.n === 'Heinz' ? 'Sich selbst eine Mahnung geschickt und sich darüber beschwert.' : `${l.n} wegen 12 Euro gemahnt. Letzte Warnung, in Großbuchstaben.`); }
      else { st.leute.splice(st.wahl, 1); st.wahl = Math.max(0, Math.min(st.wahl, st.leute.length - 1)); os.sound('trash'); os.flag('kegel:raus'); os.flag(`kegel:raus:${l.n.split(' ')[0]}`); os.log({ Heinz: 'Sich selbst aus dem Kegelverein geworfen.', Krause: 'Krause aus dem Kegelverein geworfen. Es wurde applaudiert.', 'Pfarrer Huber': 'Pfarrer Huber aus dem Kegelverein geworfen. Gott hat zugesehen.' }[l.n] || `${l.n} aus dem Kegelverein geworfen.`); if (l.n === 'Krause') os.notify('Nachbar Krause', 'Ich gründe einen eigenen Verein. „Alle Zehne“.'); }
    } else if (['freibier', 'kugel', 'klauen', 'spende', 'pruefen', 'fahrt'].includes(was)) {
      const k = { freibier: 120, kugel: 80, fahrt: 300 }[was];
      if (k) { if (st.kasse < k) return meldung(os, 'Vereinskasse', 'Dafür reicht die Kasse nicht. Der Knopf zählt nicht.', 'error'); st.kasse -= k; os.flag(`kegel:${was}`); os.log({ freibier: 'Eine Runde Freibier aus der Vereinskasse bezahlt. 34 Leute lieben Heinz.', kugel: 'Eine neue Kegelkugel bestellt, diesmal rund.', fahrt: 'Eine Kegelfahrt gebucht. Ziel: die andere Kegelbahn.' }[was]); }
      else if (was === 'klauen') { if (!st.kasse) return meldung(os, 'Vereinskasse', 'Hier ist nichts mehr. Nur ein Knopf.'); const s = st.kasse; st.kasse = 0; zahle(os, -s); os.flag('kegel:klauen'); os.log(`Die Vereinskasse (${geld(s)}) „kurz ausgeliehen“. Auf das eigene Konto.`); }
      else if (was === 'spende') { zahle(os, 50); st.kasse += 50; os.flag('kegel:spende'); os.log('50 Euro an den Kegelverein gespendet, Quittung an sich selbst.'); }
      else { os.flag('kegel:pruefen'); os.log(st.kasse ? 'Kassenprüfer Heinz hat Kassenwart Heinz geprüft. Keine Beanstandung.' : 'Kassenprüfer Heinz hat Kassenwart Heinz geprüft. Es fehlt alles.'); }
    } else if (was === 'ziel') st.ziel = Math.max(0, Math.min(2, +x || 0));
    else if (was === 'aufstellen') { st.kegel = PLATZ.map(() => true); st.letzte = null; }
    else if (was === 'wurf' || was === 'fuss') {
      if (!st.kegel.some(Boolean)) st.kegel = PLATZ.map(() => true);
      const alt = st.kegel.filter(Boolean).length; st.wurf++;
      if (was === 'fuss') st.kegel = PLATZ.map(() => false);
      else if (os.rand() > 0.12) { const mitte = [0.8, 2, 3.2][st.ziel] + (os.rand() - 0.5) * 1.6; st.kegel = st.kegel.map((s, i) => s && os.rand() > Math.max(0.08, 0.98 - Math.abs(PLATZ[i][0] - mitte) * 0.32)); }
      const um = alt - st.kegel.filter(Boolean).length; st.letzte = um; os.sound(um ? 'click' : 'error'); os.flag('kegel:wurf'); if (st.wurf === 3) os.flag('kegel:drei');
      if (was === 'fuss') { os.flag('kegel:fuss'); os.log('Beim Kegeln mit dem Fuß nachgeholfen. Alle Neune!'); }
      if (um === 0) { os.flag('kegel:pudel'); os.log('Beim Kegeln einen Pudel geworfen und die Bahn beschuldigt.'); }
      else if (um === 9) { st.neun++; os.flag('kegel:neune'); os.sound('tada'); if (was === 'wurf') os.log('ALLE NEUNE geworfen! Heinz hat den Dackel hochgehoben.'); }
      else if (!st.kegel.some(Boolean)) { os.flag('kegel:abgeraeumt'); if (was === 'wurf') os.log(`Die Kegelbahn in ${st.wurf} Würfen leergeräumt.`); }
    }
  },
  missions: [
    { id: 'kegel-krause', text: 'Wirf Krause aus dem Kegelverein.', level: 2, done: 'kegel:raus:Krause' },
    { id: 'kegel-waldi', text: 'Nimm Dackel Waldi in den Kegelverein auf.', level: 1, done: 'kegel:waldi' },
    { id: 'kegel-kaiser', text: 'Ernenne jemanden zum Kaiser auf Lebenszeit im Kegelverein.', level: 2, done: 'kegel:kaiser' },
    { id: 'kegel-klauen', seite: 'boese', text: '„Leih“ dir die Vereinskasse aus.', level: 1, done: 'kegel:klauen' },
    { id: 'kegel-freibier', text: 'Gib eine Runde Freibier aus der Vereinskasse aus.', level: 1, done: 'kegel:freibier' },
    { id: 'kegel-wurf', text: 'Wirf dreimal auf der Kegelbahn.', level: 2, done: 'kegel:drei' },
  ],
});
