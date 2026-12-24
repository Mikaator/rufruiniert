// Spielmodi: Texte für die Lobby und Regeln, die Server und Client gemeinsam kennen.
// raten: was am Ende geraten wird. faeden: sieht man, wer wohin zieht? (anonym | namen | blick)
export const MODI = {
  klassisch: { name: 'Jeder gegen jeden', satz: 'Jeder hat einen geheimen Auftrag. Am Ende ratet ihr, wer was wollte.', min: 3, raten: 'auftrag', faeden: 'anonym', ruck: true },
  lager: { name: 'Enkel gegen Halunken', satz: 'Die Enkel wollen den PC in Ordnung bringen, die Halunken ihn ruinieren. Keiner weiß, wer auf welcher Seite steht.', min: 4, raten: 'lager', faeden: 'anonym', ruck: true },
  maulwurf: { name: 'Der Maulwurf', satz: 'Alle arbeiten dieselbe Liste ab, nur einer sabotiert. Alle 20 Sekunden seht ihr kurz, wer wohin zieht.', min: 3, raten: 'maulwurf', faeden: 'blick', ruck: true },
  opa: { name: 'Opa kommt rein', satz: 'Wie jeder gegen jeden, aber Opa schaut immer wieder nach. Wer dann noch zieht, wird erwischt.', min: 3, raten: 'auftrag', faeden: 'anonym', ruck: true },
  koop: { name: 'Alle zusammen', satz: 'Eine gemeinsame Liste gegen die Uhr. Jeder kann nur in eine Richtung ziehen, und die Richtungen wechseln.', min: 2, raten: null, faeden: 'namen' },
  wackel: { name: 'Wackelkontakt', satz: 'Jeder gegen jeden, aber das Mauskabel ist kaputt: Mal ist links rechts, mal zieht einer für drei.', min: 3, raten: 'auftrag', faeden: 'anonym', ruck: true },
  frei: { name: 'Freies Spiel', satz: 'Einfach ausprobieren, auch allein. Eine Wunschliste gibt es dazu, geraten wird nicht.', min: 1, raten: null, faeden: 'namen', ruck: true },
};
// Ab fünf Leuten dauert ein Tag länger: bei eigenen Aufträgen 25 Sekunden je weiterer Person, bei Listen weniger, und wenn Opa stört, etwas mehr.
// Nicht bei gemeinsamer Liste: Dort wollen (fast) alle dasselbe, mehr Leute brauchen nicht mehr Zeit.
export const mehrZeit = (leute, modus) => Math.max(0, leute - 4) * ({ frei: 0, koop: 0, lager: 12, maulwurf: 0, opa: 30 }[modus] ?? 25) + (modus === 'opa' ? 20 : 0);
export const ERBE = (vorn, alle) => (alle > 1 && vorn.length === alle ? (vorn[0].score > 0 ? 'Gleichstand! Jeder erbt ein Stück Mauskabel' : 'Niemand erbt etwas. Opa behält den Computer')
  : vorn.length === 1 ? `${vorn[0].name} erbt den Computer` : vorn.length === 2 ? `${vorn[0].name} und ${vorn[1].name} müssen sich den Computer teilen` : `${vorn.length} Leute streiten sich ums Erbe`);
export const DAUERN = [60, 90, 120, 180];
export const RUNDEN = [1, 2, 3, 4, 5];
export const STOERUNGEN = {
  normal: 'Kabel sitzt',
  spiegel: 'Links ist rechts',
  kopf: 'Oben ist unten',
  dreh: 'Eine Vierteldrehung daneben',
  kreisel: 'Die Richtungen drehen sich',
  turbo: 'zieht für drei',
  eis: 'Mauspad ist glatt wie Eis',
  blei: 'Kugel klemmt, alles schwer',
};
export const RICHTUNGEN = { l: 'nur nach links', r: 'nur nach rechts', o: 'nur nach oben', u: 'nur nach unten', lr: 'nur seitlich', ou: 'nur hoch und runter' };

// ---------- Betrüger am Telefon ----------
export const ANRUF = {
  blasen: 3,         // selbst geschriebene Sprechblasen je Anruf
  fern: 15,          // Sekunden Fernhilfe
  fernMax: 1,        // so oft darf der Anrufer an die Maus
  zurueck: 8,        // so lange dauert der Anruf bei der echten Firma
  warumMax: 2,       // so oft darf der Senior nach dem Warum fragen
  warum: 4,          // Sekunden bis zur Antwort, so lange kann der Anrufer bluffen
  auflegenAb: 30,    // vorher kann der Senior nicht auflegen
  wettSchluss: 30,   // so viele Sekunden vor Schluss nimmt niemand mehr Wetten an
  auszug: 18,        // Zeilen im Mitschnitt
  zeile: 1100,       // Millisekunden je Zeile im Mitschnitt
};
// Tage, bis jeder mindestens einmal angerufen hat, mal Durchgänge
export const tageFuer = (leute, durch = 1) => Math.max(1, Math.ceil(leute / Math.max(1, Math.floor(leute / 2)))) * durch;

// ---------- Alle Spiele rund um Opas PC ----------
// MODI oben sind die Spiele mit der gemeinsamen Maus, SPIELE haben eigene Regeln (anruf.js, kuchen.js, genuschelt.js).
export const SPIELE = {
  anruf: { name: 'Betrüger am Telefon', satz: 'Jeder kommt mal an den Hörer.', min: 2, raten: null },
  haus: { name: 'Opa hat genuschelt', satz: 'Einer von euch ist der Betrüger. Er versteht Opa nie und muss abgucken, wohin die anderen gehen. Am besten ab vier Leuten.', min: 1, raten: null },
  hauskoop: { name: 'Ab zum Kuchen!', satz: 'Alle zusammen gegen den Computer. Schickt die Unschuldigen zum Kuchen, bis nur noch der Dieb übrig ist. Geht auch allein.', min: 1, raten: null },
};
export const ALLE_MODI = { ...SPIELE, ...MODI };
export const GRUPPEN = {
  telefon: { name: 'Betrüger am Telefon', satz: 'Die einen rufen an und lügen, die anderen sitzen als Senioren am eigenen PC. Zwei Bitten sind harmlos, eine ist die Falle.', leute: '2 bis 8', modi: ['anruf'] },
  haus: { name: 'Opas Geburtstag in 3D', satz: 'Opas Haus ist voller Gäste, und einer davon ist ein Betrüger. Findet ihn.', leute: '1 bis 8', modi: ['hauskoop', 'haus'] },
  maus: { name: 'Eine Maus für alle', satz: 'Alle ziehen am selben Mauszeiger, und jeder will etwas anderes. Chaos garantiert.', leute: '1 bis 8', modi: Object.keys(MODI) },
};
export const gruppeVon = (modus) => Object.keys(GRUPPEN).find((k) => GRUPPEN[k].modi.includes(modus));
