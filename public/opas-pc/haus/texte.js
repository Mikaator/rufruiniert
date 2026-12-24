// Zahlen und Texte der beiden 3D-Spiele, von Server und Ansicht gemeinsam benutzt.
// Alle Zeiten sind für Menschen gedacht: lesen, entscheiden, hinlaufen, mit Reserve.

// ---------- Ab zum Kuchen! (alle gegen den Computer) ----------
export const KUCHEN = {
  faelle: 3, kekse: 3, irrtum: 10,            // ein Irrtum kostet so viele Sekunden
  klau: [10, 6, 6], merkmal: 4,               // Diebstahl zeigen, neues Merkmal lesen
  sortieren: [120, 100, 90], verdacht: [90, 85, 80], ende: 16, hilfe: 25,
  gaeste: [0, 7, 9, 11, 13, 14, 15, 16, 17],  // nach Zahl der Leute, drei davon bleiben übrig
};
export const MERKMALE = {
  hut: { zeichen: '🎩', mit: 'einen Hut', ohne: 'keinen Hut', kurz: 'Hut', knopfOhne: 'Kein Hut?', knopfMit: 'Hat einen Hut?', nochOhne: 'ohne Hut', nochMit: 'mit Hut' },
  brille: { zeichen: '👓', mit: 'eine Brille', ohne: 'keine Brille', kurz: 'Brille', knopfOhne: 'Keine Brille?', knopfMit: 'Hat eine Brille?', nochOhne: 'ohne Brille', nochMit: 'mit Brille' },
  bart: { zeichen: '🧔', mit: 'einen Bart', ohne: 'keinen Bart', kurz: 'Bart', knopfOhne: 'Kein Bart?', knopfMit: 'Hat einen Bart?', nochOhne: 'ohne Bart', nochMit: 'mit Bart' },
  hand: { zeichen: '🎁', mit: 'ein Geschenk dabei', ohne: 'kein Geschenk dabei', kurz: 'Geschenk', knopfOhne: 'Kein Geschenk?', knopfMit: 'Hat ein Geschenk?', nochOhne: 'ohne Geschenk', nochMit: 'mit Geschenk' },
};
export const opaSagt = (m, erstes) => (m.ja ? `${erstes ? 'Der Dieb hatte' : 'Und er hatte'} ${MERKMALE[m.k].mit}!` : `Aber er hatte ${MERKMALE[m.k].ohne}!`);
export const BEUTE = [['keksdose', 'Meine Kekse sind weg!', 'die Keksdose'], ['schwein', 'Mein Sparschwein ist weg!', 'das Sparschwein'], ['fernbedienung', 'Meine Fernbedienung ist weg!', 'die Fernbedienung'], ['rezept', 'Mein Keksrezept ist weg!', 'das Keksrezept']];
export const BEUTE_ORT = { keksdose: 'keksdose', schwein: 'sparschwein', fernbedienung: 'sofa', rezept: 'pinnwand' };
// Aussagen: Ort, Satz, was man dort sieht, Dinge [einzeln, mehrere, Bild]
export const AUSSAGEN = {
  herd: ['Ich habe @ auf den Herd gestellt.', 'Auf dem Herd', [['einen Topf Suppe', 'Töpfe Suppe', '🍲'], ['einen Teller Nudeln', 'Teller Nudeln', '🍝'], ['eine Pfanne mit Ei', 'Pfannen mit Ei', '🍳'], ['eine Tüte Popcorn', 'Tüten Popcorn', '🍿']]],
  kuehlschrank: ['Ich habe @ in den Kühlschrank gelegt.', 'Im Kühlschrank', [['einen Fisch', 'Fische', '🐟'], ['eine Melone', 'Melonen', '🍉'], ['einen Käse', 'Stücke Käse', '🧀'], ['eine Ananas', 'Ananas', '🍍']]],
  kuechentisch: ['Ich habe @ auf den Küchentisch gelegt.', 'Auf dem Küchentisch', [['eine Banane', 'Bananen', '🍌'], ['einen Schlüssel', 'Schlüssel', '🔑'], ['ein Buch', 'Bücher', '📕'], ['eine Schere', 'Scheren', '✂️']]],
  sofa: ['Ich habe @ auf dem Sofa liegen lassen.', 'Auf dem Sofa', [['einen Regenschirm', 'Regenschirme', '☂️'], ['ein Paar Socken', 'Paar Socken', '🧦'], ['einen Teddy', 'Teddys', '🧸'], ['einen Ball', 'Bälle', '⚽']]],
  pflanze: ['Ich habe @ an die Palme gehängt.', 'An der Palme', [['einen Luftballon', 'Luftballons', '🎈'], ['eine Schleife', 'Schleifen', '🎀'], ['einen Stern', 'Sterne', '⭐'], ['eine Glocke', 'Glocken', '🔔']]],
  pinnwand: ['Ich habe @ an die Pinnwand gemalt.', 'An der Pinnwand', [['eine Katze', 'Katzen', '🐈'], ['ein Segelboot', 'Segelboote', '⛵'], ['einen Elefanten', 'Elefanten', '🐘'], ['eine Rakete', 'Raketen', '🚀']]],
  schrank: ['Ich habe @ in den Kleiderschrank gehängt.', 'Im Kleiderschrank', [['eine Hose', 'Hosen', '👖'], ['ein Kleid', 'Kleider', '👗'], ['einen Mantel', 'Mäntel', '🧥'], ['ein Hemd mit Krawatte', 'Hemden mit Krawatte', '👔']]],
  sparschwein: ['Ich habe @ auf die Kommode gestellt.', 'Auf der Kommode', [['einen Wecker', 'Wecker', '⏰'], ['eine Blume', 'Blumen', '🌷'], ['einen Pokal', 'Pokale', '🏆'], ['eine Kerze', 'Kerzen', '🕯️']]],
};
export const ZAHLWORT = ['', '', 'zwei', 'drei', 'vier', 'fünf'];
export const FREUT = ['Kuchen? Bin schon weg!', 'Na endlich!', 'Mit Sahne, hoffe ich.', 'Ich dachte schon, keiner fragt.', 'Das wurde aber auch Zeit.', 'Aber nur ein kleines Stück. Oder drei.', 'Gibt es auch welchen ohne Rosinen?', 'Ich nehme das Eckstück!'];

// ---------- Opa hat genuschelt (mit echten Betrügern) ----------
export const NUSCHEL = {
  tempo: 1.6, rolle: 90, horch: 6, lauf: [13, 18], ersterLauf: [17, 21], steh: 8, zeig: [18, 14, 16], finale: 10, mal: 3,
  zimmer: [
    { name: 'Wohnzimmer', orte: ['pc', 'sofa', 'pflanze'], box: [-7.9, 1.1, -6, 0], mitte: [-3.4, -1.4], opa: [-6.6, -1.7] },
    { name: 'Küche', orte: ['herd', 'kuechentisch', 'kuehlschrank'], box: [0.9, 8.1, -6, 0], mitte: [5.4, -1.45], opa: [1.5, -1] },
    { name: 'Flur', orte: ['telefon', 'pinnwand', 'tuer'], box: [-1.6, 9.3, -0.3, 3.8], mitte: [3.4, 2.3], opa: [-1.4, 2.2] },
  ],
};
export const ORT = { // Zeichen, Knopf, „Zum …!“, was dort verschwindet
  pc: ['🖥️', 'PC', 'Zum Computer', 'Die Maus vom PC'], sofa: ['🛋️', 'Sofa', 'Zum Sofa', 'Das Sofakissen'], pflanze: ['🌴', 'Palme', 'Zur Palme', 'Die Gießkanne'],
  herd: ['🍳', 'Herd', 'Zum Herd', 'Der Kochlöffel'], kuechentisch: ['🍽️', 'Tisch', 'Zum Küchentisch', 'Die Zuckerdose'], kuehlschrank: ['🧊', 'Kühlschrank', 'Zum Kühlschrank', 'Der Käseigel'],
  telefon: ['☎️', 'Telefon', 'Zum Telefon', 'Der Notizblock'], pinnwand: ['📌', 'Pinnwand', 'Zur Pinnwand', 'Das Keksrezept'], tuer: ['🚪', 'Haustür', 'Zur Haustür', 'Der Regenschirm'],
};
export const AUSREDEN = ['Ich habe nur „Mmpf“ verstanden!', 'Ich dachte, das war eine Falle.', 'Mein Schuh war offen.', 'Ich bin nur den anderen nach.', 'Opa hat doch hierhin gezeigt!', 'Ich wollte nur kurz gucken.', 'Links, rechts, wer weiß das schon.', 'Ich war fast da!', 'Die Musik war viel zu kurz.'];
export const betruegerFuer = (leute) => (leute >= 7 ? 2 : 1);
export const rundenFuer = (leute, koop) => (koop ? KUCHEN.faelle : leute < 2 ? 3 : Math.min(4, Math.ceil(leute / betruegerFuer(leute))));
export const PUNKTE = { familie: 100, treffer: 50, betrueger: 150, richtig: 25 };

export const NAMEN = {
  w: ['Tante Trude', 'Hannelore', 'Frau Pömpel', 'Roswitha', 'Tante Käthe', 'Gundula', 'Frau Schnabel', 'Irmgard', 'Annegret', 'Tante Lotti', 'Frau Knopf', 'Edeltraud', 'Waltraud', 'Frau Zwiebel', 'Lieselotte', 'Tante Hedwig', 'Frau Sülze', 'Marlies', 'Rosemarie', 'Frau Dübel', 'Elfriede', 'Tante Berta', 'Frau Quast', 'Adelheid'],
  m: ['Onkel Rolf', 'Herr Pfannkuch', 'Günther', 'Onkel Dieter', 'Herr Bommel', 'Manfred', 'Horst', 'Herr Kringel', 'Eberhard', 'Onkel Fritz', 'Herr Senf', 'Detlef', 'Siegfried', 'Herr Stulle', 'Karl-Heinz', 'Onkel Bodo', 'Herr Zapf', 'Reinhold', 'Wolfgang', 'Herr Muffel', 'Ottokar', 'Onkel Erwin', 'Herr Bims', 'Gottfried'],
};
export const EMPOERT = ['Unverschämtheit! Ich kenne Heinz seit fünfzig Jahren!', 'So was ist mir seit der Silberhochzeit nicht passiert!', 'Das erzähle ich dem ganzen Kegelclub!', 'Der Schnurrbart ist echt! Aua!', 'Na schön. Dann esse ich eben zu Hause.'];
export const ERTAPPT = ['Verflixt! Woran habt ihr es gemerkt?', 'Firma Krümel & Söhne wird davon hören!', 'Das ist gar nicht mein Schnurrbart!', 'Ich wollte es nur abstauben!', 'Ihr seid besser als die letzte Familie!'];
export const RANGEHEN = ['Oma Gerda wollte nur wissen, ob jemand rangeht.', 'Falsch verbunden. Es hat trotzdem zehn Minuten gedauert.', 'Es war das Preisausschreiben. Opa hat wieder nichts gewonnen.', 'Jemand hat geatmet und aufgelegt.', 'Der Kegelclub singt ein Ständchen. Alle Strophen.'];
