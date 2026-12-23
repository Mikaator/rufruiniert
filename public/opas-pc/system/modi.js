// Spielmodi: Texte für die Lobby und Regeln, die Server und Client gemeinsam kennen.
// raten: was am Ende geraten wird. faeden: sieht man, wer wohin zieht? (anonym | namen | blick)
export const MODI = {
  klassisch: { name: 'Jeder gegen jeden', satz: 'Jeder hat einen geheimen Auftrag. Am Ende ratet ihr, wer was wollte.', min: 3, raten: 'auftrag', faeden: 'anonym', ruck: true },
  lager: { name: 'Enkel gegen Halunken', satz: 'Die Enkel wollen den PC in Ordnung bringen, die Halunken ihn ruinieren. Keiner weiß, wer auf welcher Seite steht.', min: 4, raten: 'lager', faeden: 'anonym', ruck: true },
  maulwurf: { name: 'Der Maulwurf', satz: 'Alle arbeiten dieselbe Liste ab, nur einer sabotiert. Alle 20 Sekunden seht ihr kurz, wer wohin zieht.', min: 3, raten: 'maulwurf', faeden: 'blick', ruck: true },
  opa: { name: 'Opa kommt rein', satz: 'Wie jeder gegen jeden, aber Opa schaut immer wieder nach. Wer dann noch zieht, wird erwischt.', min: 3, raten: 'auftrag', faeden: 'anonym', ruck: true },
  koop: { name: 'Alle zusammen', satz: 'Eine gemeinsame Liste gegen die Uhr. Jeder kann nur in eine Richtung ziehen, und die Richtungen wechseln.', min: 2, raten: null, faeden: 'namen' },
  wackel: { name: 'Wackelkontakt', satz: 'Jeder gegen jeden, aber das Mauskabel ist kaputt: Mal ist links rechts, mal zieht einer für drei.', min: 3, raten: 'auftrag', faeden: 'anonym', ruck: true },
  frei: { name: 'Freies Spiel', satz: 'Einfach ausprobieren, auch allein. Eine Wunschliste gibt es dazu, geraten wird nicht.', min: 1, raten: null, faeden: 'namen' },
};
// Ab fünf Leuten bekommt jeder Tag je Person 15 Sekunden mehr, und wenn Opa stört, nochmal 15
export const mehrZeit = (leute, modus) => (modus === 'frei' ? 0 : Math.max(0, leute - 4) * 15 + (modus === 'opa' ? 15 : 0));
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

