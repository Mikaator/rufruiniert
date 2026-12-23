// Kreiskasse Online: Konto, Überweisung mit TAN-Zettel, Daueraufträge, Dispo, Sparbuch. Geld liegt in os.sys.money.
import { programm, box, text, knopf, feld, zeile, status, reiter, gruppe, meldung, rollliste } from './_teile.js';
import { wahl, zahle, geld, netzDa } from './_welt.js';

const W = 720, H = 520;
const AN = [['jonas', 'Enkel Jonas', 'Enkel Jonas'], ['krause', 'Nachbar Krause', 'Nachbar Krause'], ['pfarrer', 'Kirche Sankt Egon', 'die Kirche Sankt Egon'], ['kegel', 'Kegelverein Alle Neune', 'den Kegelverein'], ['prinz', 'Prinz Eberhard', 'Prinz Eberhard von Übersee'], ['moni', 'Tochter Monika', 'Tochter Monika']];
const BETRAG = [5, 50, 200, 999];
const ZWECK = ['Schulden von 1974', 'Schweigegeld Hecke', 'Eierlikör', 'Bitte nicht Gerda sagen', 'Einfach so'];
const DANK = {
  jonas: ['opa du bist der beste!!!', 'opa das ist mehr als mein taschengeld seit immer'], krause: ['Zahlungseingang geprüft. Die Hecke bleibt trotzdem.', 'Ich nehme das als Schuldeingeständnis.'], pfarrer: ['Vergelt’s Gott, Heinz. Das Dach dankt.', 'Damit läutet die kleine Glocke wieder.'],
  kegel: ['Das Freibier ist gesichert. Danke, Heinz!', 'Der Kassenwart dankt dem Kassenwart.'], prinz: ['Die Million ist praktisch schon da, Freund.', 'Es fehlt nur noch eine winzige Gebühr.'], moni: ['Papa, warum überweist du mir Geld? Ist alles gut?', 'Papa, das war MEINE Überweisung an dich.'],
};
const DAUER = [['Kegelverein, Beitrag', 12, 'den Kegelbeitrag'], ['Kreisblatt-Abo', 21.9, 'das Kreisblatt-Abo'], ['Taschengeld Jonas', 20, 'das Taschengeld von Jonas'], ['Krause, „Heckenfrieden“', 15, 'den „Heckenfrieden“ mit Krause'], ['Telefonseelsorge Dackel', 9.9, 'die Dackel-Seelsorge']];

export default programm({
  id: 'bank', title: 'Kreiskasse Online', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M3 18L24 5l21 13v4H3z" fill="#e8d9b0" stroke="#6b5424" stroke-width="2"/><path d="M7 22h6v16H7zM17 22h5v16h-5zM27 22h5v16h-5zM36 22h6v16h-6z" fill="#f6edd2" stroke="#6b5424" stroke-width="2"/><path d="M3 38h42v6H3z" fill="#c8b075" stroke="#6b5424" stroke-width="2"/><circle cx="24" cy="15" r="4" fill="#d9a520" stroke="#6b5424"/></svg>',
  info: 'Kreiskasse Online. Ihr Berater: Herr Pfennig. Sprechzeiten: dienstags, 10 bis 10:15 Uhr.',
  init: (rand) => ({ seite: 'konto', an: null, betrag: 1, zweck: Math.floor(rand() * ZWECK.length), umsatz: [['Rente', 1120], ['Metzgerei Wurst & Söhne', -84.2], ['Eierlikör-Großhandel', -61.5], ['Kegelbahn', -12]], dauer: DAUER.map(() => true), dispo: 500, spar: 4200, tan: 17 }),
  menue: () => ({
    Datei: [['Kontoauszug drucken', 'auszug'], ['Abmelden', 'ende']],
    Ansicht: [['Konto', 'seite:konto'], ['Überweisung', 'seite:ueber'], ['Daueraufträge', 'seite:dauer'], ['Dispo und Sparbuch', 'seite:dispo']],
    Hilfe: [['Berater anrufen', 'pfennig'], ['Info über Kreiskasse', 'info']],
  }),
  view(st, os) {
    const m = os.sys.money;
    const n = [box(0, 30, W, 62, 'prg-bank-kopf'), text(18, 36, 330, 32, 'Kreiskasse Online', 'prg-bank-name'), text(18, 66, 400, 22, 'Wir verwahren das. Meistens.', 'prg-teile-weiss'), text(420, 38, 280, 22, 'Guten Tag, Heinz! Kontostand:', 'prg-teile-weiss prg-teile-rechts'), text(420, 60, 280, 28, geld(m), `prg-bank-stand${m < 0 ? ' prg-bank-minus' : ''}`)];
    [['konto', 'Umsätze'], ['ueber', 'Überweisung'], ['dauer', 'Daueraufträge'], ['dispo', 'Dispo & Sparen']].forEach(([k, t], i) => n.push(reiter(8 + i * 150, 98, 146, 36, t, st.seite === k, `seite:${k}`)));
    n.push(box(8, 133, W - 16, H - 169, 'prg-teile-karte'));
    if (st.seite === 'konto') {
      n.push(box(20, 146, W - 40, 28, 'prg-teile-kopf'), text(32, 149, 340, 22, 'Verwendungszweck', 'prg-teile-fett'), text(480, 149, 180, 22, 'Betrag', 'prg-teile-fett prg-teile-rechts'));
      n.push(...rollliste(st, 'ums', 20, 174, W - 40, 220, 31, st.umsatz, (u, x, y, w, h) => [box(x, y, w, h, 'prg-bank-zeile'), text(x + 10, y + 5, 400, 22, u[0]), text(460, y + 5, 180, 22, geld(u[1]), `prg-teile-rechts ${u[1] < 0 ? 'prg-teile-rot' : 'prg-teile-gruen'}`)]));
      n.push(knopf(20, 410, 220, 44, 'Neue Überweisung', 'seite:ueber'), knopf(250, 410, 220, 44, 'Kontoauszug drucken', 'auszug'), knopf(480, 410, 220, 44, 'Berater anrufen', 'pfennig'));
    } else if (st.seite === 'ueber') {
      n.push(...gruppe(20, 142, 270, 262, 'Empfänger'));
      AN.forEach((e, i) => n.push(zeile(30, 166 + i * 38, 250, 36, e[1], `an:${e[0]}`, st.an === e[0])));
      n.push(...gruppe(304, 142, 396, 84, 'Betrag'));
      BETRAG.forEach((b, i) => n.push(knopf(314 + i * 95, 168, 90, 44, `${b} €`, `betrag:${i}`, { cls: st.betrag === i ? 'prg-teile-gedrueckt' : '' })));
      n.push(...gruppe(304, 234, 396, 84, 'Verwendungszweck'), feld(314, 262, 290, 38, ZWECK[st.zweck]), knopf(610, 262, 80, 38, 'Anderer', 'zweck'));
      const e = AN.find((q) => q[0] === st.an);
      n.push(box(304, 328, 396, 76, 'prg-bank-schein'), text(316, 336, 370, 24, `Zahlung an: ${e ? e[1] : '...........................'}`), text(316, 366, 370, 26, `Betrag: ${geld(BETRAG[st.betrag])}`, 'prg-teile-fett'));
      n.push(knopf(304, 412, 250, 46, 'Überweisen', 'los', { cls: 'prg-teile-haupt' }), knopf(562, 412, 138, 46, 'Verwerfen', 'verwerfen'));
    } else if (st.seite === 'dauer') {
      n.push(text(24, 144, 640, 24, 'Diese Zahlungen laufen jeden Monat automatisch:', 'prg-teile-fett'));
      DAUER.forEach((d, i) => n.push(box(20, 174 + i * 54, W - 40, 50, 'prg-bank-zeile'), text(32, 188 + i * 54, 280, 24, d[0], st.dauer[i] ? '' : 'prg-teile-grau'), text(330, 188 + i * 54, 110, 24, geld(-d[1]), 'prg-teile-rechts prg-teile-rot'), text(462, 188 + i * 54, 90, 24, st.dauer[i] ? 'läuft' : 'gestoppt', st.dauer[i] ? 'prg-teile-gruen' : 'prg-teile-grau'), knopf(560, 180 + i * 54, 130, 38, st.dauer[i] ? 'Stoppen' : 'Starten', `dauer:${i}`)));
    } else {
      n.push(...gruppe(20, 146, 334, 300, 'Dispokredit'), text(36, 178, 300, 26, `Rahmen: ${geld(st.dispo)}`, 'prg-teile-fett'), text(36, 206, 306, 24, 'Zinsen: 13,9 %. Mal sehen.'), knopf(36, 244, 300, 48, 'Rahmen um 500 € erhöhen', 'dispo'), knopf(36, 300, 300, 48, 'Dispo abschaffen', 'dispoweg'), knopf(36, 356, 300, 48, 'Kredit für ein Boot', 'boot'));
      n.push(...gruppe(366, 146, 334, 300, 'Sparbuch „Dach“'), text(382, 178, 300, 26, `Guthaben: ${geld(st.spar)}`, 'prg-teile-fett'), text(382, 206, 306, 24, 'Für das neue Dach. Nicht anfassen!'), knopf(382, 244, 300, 48, 'Sparbuch plündern', 'pluendern', { off: st.spar <= 0 }), knopf(382, 300, 300, 48, '100 € fürs Dach sparen', 'sparen'), text(382, 368, 300, 24, st.spar > 0 ? 'Status: Es regnet noch rein.' : 'Status: Dach gestrichen.', 'prg-teile-grau'));
    }
    n.push(...status(W, H, [[os.sys.online ? 'Sichere Verbindung' : 'Offline', 190], [`Nächste TAN: Nr. ${st.tan}`, 190], [os.sys.virus ? 'WARNUNG: Jemand schaut zu' : 'Zettel mit TANs liegt unter der Tastatur']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':');
    const buche = (t, b) => { zahle(os, -b); st.umsatz.unshift([t, b]); st.umsatz = st.umsatz.slice(0, 14); if (b < 0) os.flag('geld:weg'); if (os.sys.money < 0) os.flag('bank:minus'); };
    if (was === 'seite') { st.seite = ['konto', 'ueber', 'dauer', 'dispo'].includes(x) ? x : 'konto'; return; }
    if (was === 'an' && AN.some((e) => e[0] === x)) { st.an = x; return; }
    if (was === 'betrag') { st.betrag = BETRAG[+x] ? +x : 1; return; }
    if (was === 'zweck') { st.zweck = (st.zweck + 1) % ZWECK.length; return; }
    if (was === 'verwerfen') { st.an = null; os.flag('bank:verworfen'); os.log(wahl(os, ['Überweisung zerrissen. Digital.', 'Überweisung abgebrochen und erleichtert aufgeatmet.'])); return; }
    if (was === 'auszug') { os.log(`Kontoauszug gedruckt. Stand: ${geld(os.sys.money)}. ${os.sys.money < 0 ? 'In Rot, um Tinte zu sparen.' : ''}`.trim()); os.flag('bank:auszug'); if (os.sys.druck.length < 8) os.sys.druck.push({ name: 'Kontoauszug', seiten: 3, fertig: 0, bild: '' }); os.sound('print'); os.open('drucker'); return; }
    if (was === 'pfennig') { const s = wahl(os, ['Herr Pfennig hat einen Bausparer angeboten', 'Herr Pfennig war in der Mittagspause, seit Montag', 'Herr Pfennig fragte, ob Heinz schon mal an Fonds gedacht hat']); os.log(`Bei der Kreiskasse angerufen. ${s}.`); os.flag('bank:berater'); os.notify('Herr Pfennig', wahl(os, ['Darf es ein Bausparer sein?', 'Ihr Dispo macht uns große Freude, Herr Heinz.', 'Bitte legen Sie nicht auf.'])); return; }
    if (!os.sys.online) { netzDa(os, 'Bankgeschäfte erledigen'); return; }
    if (was === 'los') {
      const e = AN.find((q) => q[0] === st.an);
      if (!e) return meldung(os, 'Kreiskasse', 'Bitte zuerst einen Empfänger auswählen.', 'warn');
      if (os.sys.money - BETRAG[st.betrag] < -st.dispo) { os.flag('bank:abgelehnt'); return meldung(os, 'Kreiskasse', 'Abgelehnt. So viel Geld hat Heinz nicht. Herr Pfennig wurde informiert.', 'error'); }
      meldung(os, 'TAN erforderlich', `Bitte TAN Nr. ${st.tan} eingeben. Der geheime Zettel liegt unter der Tastatur.\n${BETRAG[st.betrag]} € an ${e[1]}, wirklich?`, 'ask', [{ label: 'TAN vom Zettel nehmen', action: 'tan' }, { label: 'Abbrechen', action: 'verwerfen' }]);
    } else if (was === 'tan') {
      const e = AN.find((q) => q[0] === st.an); if (!e) return;
      const b = BETRAG[st.betrag];
      st.tan++; st.an = null; st.seite = 'konto'; buche(`${e[1]}: ${ZWECK[st.zweck]}`, -b);
      os.flag('bank:ueberwiesen'); os.flag(`bank:an:${e[0]}`); if (b === 999) os.flag('bank:999');
      os.sound('ding'); os.log(`${b} Euro an ${e[2]} überwiesen, Zweck: „${ZWECK[st.zweck]}“.`); os.notify(e[1], wahl(os, DANK[e[0]]));
    } else if (was === 'dauer' && DAUER[+x]) {
      const i = +x; st.dauer[i] = !st.dauer[i];
      if (st.dauer[i]) { os.flag('dauer:start'); os.log(`Dauerauftrag für ${DAUER[i][2]} wieder gestartet.`); }
      else { os.flag('dauer:stopp'); os.flag(`dauer:stopp:${i}`); os.log(`Dauerauftrag für ${DAUER[i][2]} gestoppt.`); if (i === 3) os.notify('Nachbar Krause', 'Der Heckenfrieden ist hiermit beendet.'); if (i === 2) os.notify('Enkel Jonas', 'opa?? ist alles ok bei dir??'); if (!st.dauer.some(Boolean)) os.flag('dauer:alle'); }
    } else if (was === 'dispo') { st.dispo += 500; os.flag('bank:dispo'); os.log(`Dispo auf ${geld(st.dispo)} erhöht. ${wahl(os, ['Herr Pfennig hat geklatscht.', 'Gerda weiß von nichts.', 'Man lebt nur einmal.'])}`); }
    else if (was === 'dispoweg') { st.dispo = 0; os.flag('bank:dispoweg'); os.log('Den Dispo komplett abgeschafft. Herr Pfennig hat leise geweint.'); }
    else if (was === 'boot') { st.dispo += 1000; buche('Kredit „Boot“', 3000); os.flag('bank:boot'); os.log('Kredit über 3.000 Euro für ein Boot aufgenommen. Der nächste See ist 90 Kilometer weg.'); }
    else if (was === 'pluendern' && st.spar > 0) { const s = st.spar; st.spar = 0; buche('Sparbuch „Dach“ aufgelöst', s); os.flag('bank:spar'); os.log(`Sparbuch fürs Dach geplündert, ${geld(s)}. ${wahl(os, ['Es regnet ja nicht immer.', 'Ein Eimer tut es auch.'])}`); }
    else if (was === 'sparen') { if (os.sys.money < 100) return meldung(os, 'Kreiskasse', 'Zum Sparen fehlt leider das Geld.', 'warn'); st.spar += 100; buche('Sparbuch „Dach“', -100); os.flag('bank:sparen'); os.log('Vernünftig gewesen und 100 Euro fürs Dach gespart.'); }
  },
  missions: [
    { id: 'bank-krause', text: 'Überweise Nachbar Krause Geld. Egal wie viel.', level: 3, done: 'bank:an:krause' },
    { id: 'bank-999', seite: 'boese', text: 'Mach eine Überweisung über 999 Euro.', level: 3, done: 'bank:999' },
    { id: 'bank-pluendern', seite: 'boese', text: 'Plündere das Sparbuch fürs neue Dach.', level: 2, done: 'bank:spar' },
    { id: 'bank-sparen', seite: 'gut', text: 'Leg 100 Euro fürs Dach auf das Sparbuch.', level: 2, done: 'bank:sparen' },
    { id: 'bank-dispo', seite: 'boese', text: 'Erhöhe Opas Dispo.', level: 2, done: 'bank:dispo' },
    { id: 'bank-dispoweg', seite: 'gut', text: 'Schaff Opas Dispo ab.', level: 2, done: 'bank:dispoweg' },
    { id: 'bank-frieden', text: 'Stoppe den Dauerauftrag für den „Heckenfrieden“ mit Krause.', level: 2, done: 'dauer:stopp:3' },
    { id: 'bank-boot', seite: 'boese', text: 'Nimm einen Kredit für ein Boot auf.', level: 2, done: 'bank:boot' },
  ],
});
