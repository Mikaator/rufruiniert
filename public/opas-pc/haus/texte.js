// Opas Geburtstag: Zahlen, Aufgaben, Gäste und Sätze. Server und Client benutzen dieselbe Datei. Rein, ohne DOM.

// Stellschrauben des Spiels, Zeiten in Sekunden, Strecken in Metern
export const HAUS = {
  rolle: 20, feier: 240, aufklaerung: 25,
  gaeste: [0, 10, 11, 13], // Figuren, die wie Gäste aussehen, Betrüger eingerechnet, je Zahl der Betrüger
  nah: 1.8,            // Ansprechen und Rauswerfen
  station: 1.25,       // so nah muss man an einer Station stehen
  reden: 7,            // Zeit für eine Antwort. Echte Gäste sagen immer das Richtige, wer falsch antwortet oder schweigt, ist ein Betrüger
  genervt: 14,         // so lange mag ein Gast danach nicht mehr ausgefragt werden
  beule: 0.35,         // so oft steckt ein echter Gast nach dem Naschen Kekse ein und hat dann auch eine Beule in der Jacke
  wurf: 1.5, irrtum: 2, // so lange dauert ein Rauswurf, und so viele Aufgaben kommen dazu, wenn es ein echter Gast war
  klau: 5, auffallen: 5, zeugen: [0, 4, 5, 6], // so viele Gäste nennt Opa nach einem Diebstahl, je Zahl der Betrüger
  abgeben: 3,          // so lange dauert das Abliefern, am Lieferwagen und am Gebüsch
  wagen: 52, wagenAuto: [0, 32, 30, 28], // der Lieferwagen nimmt alle so viele Sekunden ein Stück an, das erste auch erst dann (Auto: je Runde gegen den Computer)
  draussen: 10,        // so lange sitzt ein rausgeworfener Betrüger im Lieferwagen
  klingeln: 15, klingelTrick: 2, dunkel: 10, lesen: 3,
  ziel: [0, 8, 8, 20, 15, 25, 35, 31, 43], zielAuto: [0, 8, 20, 25, 34, 40, 47, 55, 63], // Aufgaben je Zahl der Leute
  pcAufgaben: 2, mehrMax: 3, // verpasste Anrufe bringen höchstens drei Aufgaben extra
  beute: [0, 3, 3, 3], // so viele Stücke brauchen 1, 2 oder 3 Betrüger
  koop: [0, 1, 1, 2, 2, 3, 3, 3, 3], // Computer-Betrüger je Zahl der Leute
  pcStill: 20,         // wer so lange nichts am PC anklickt, steht wieder auf
};
export const betruegerFuer = (leute) => (leute >= 7 ? 3 : leute >= 4 ? 2 : 1);
export const rundenFuer = (leute, koop) => (koop ? 3 : Math.ceil(Math.max(2, leute) / betruegerFuer(leute)));
export const PUNKTE = { schritt: 10, pc: 50, telefon: 15, erwischt: 60, irrtum: -40, sieg: 100, beute: 100, komplize: 40, antwort: 30 };

// Was es zu holen gibt
export const BEUTE = [
  { id: 'rezept', name: 'das Keksrezept', station: 'pinnwand', weg: 'Das Keksrezept ist weg!', opa: 'Mein Keksrezept! Jetzt backt es am Ende noch jemand richtig.' },
  { id: 'schwein', name: 'das Sparschwein', station: 'sparschwein', weg: 'Das Sparschwein ist weg!', opa: 'Mein Sparschwein! Da waren fast vier Mark drin!' },
  { id: 'keksdose', name: 'die Keksdose', station: 'keksdose', weg: 'Die Keksdose ist weg!', opa: 'Die Keksdose! Mit den guten Keksen von 1998!' },
  { id: 'fernbedienung', name: 'die Fernbedienung', station: 'sofa', weg: 'Die Fernbedienung ist weg!', opa: 'Wer hat die Fernbedienung? Gleich kommt mein Quiz!' },
  { id: 'passwort', name: 'Opas Passwortzettel', station: 'pc', weg: 'Opas Passwortzettel ist weg!', opa: 'Mein Passwortzettel! Jetzt weiß jeder, dass es Passwort heißt.' },
];

// Was eine Figur an einer Station sichtbar tut. Gilt für Computergäste und Betrüger gleich.
export const TUT = { keksdose: 'naschen', kuehlschrank: 'naschen', herd: 'naschen', kuechentisch: 'naschen', lieferwagen: 'naschen', gebuesch: 'naschen', telefon: 'telefon' };
export const tutAn = (s) => TUT[s] || 'lesen';

// Spiele: halten (Knopf halten), takt (dreimal im grünen Bereich tippen), folge (vier Zeichen nachtippen)
const S = (station, text, spiel, traegt = null) => ({ station, text, spiel, traegt });
export const AUFGABEN = [
  { id: 'kuchen', text: 'Den Geburtstagskuchen backen', schritte: [S('kuehlschrank', 'Eier und Butter holen', 'folge', 'mehl'), S('kuechentisch', 'Teig rühren, bis der Arm schmerzt', 'halten', 'kuchen'), S('herd', 'Kuchen in den Ofen schieben', 'takt')] },
  { id: 'palme', text: 'Die Zimmerpalme retten', schritte: [S('herd', 'Gießkanne vom Herd nehmen, warum auch immer', 'takt', 'giesskanne'), S('pflanze', 'Gießen, aber mit Gefühl', 'halten')] },
  { id: 'girlande', text: 'Die Girlande aufhängen', schritte: [S('schrank', 'Girlande aus dem Schrank ziehen', 'halten', 'girlande'), S('tuer', 'Über der Haustür festkleben', 'takt')] },
  { id: 'girlande2', text: 'Die Pinnwand festlich machen', schritte: [S('sofa', 'Luftschlangen unter dem Sofa suchen', 'folge', 'girlande'), S('pinnwand', 'Rund um die Pinnwand wickeln', 'halten')] },
  { id: 'schnittchen', text: 'Schnittchen für alle machen', schritte: [S('kuehlschrank', 'Käse und Gurken holen', 'folge', 'teller'), S('kuechentisch', 'Schnittchen stapeln', 'takt', 'teller'), S('sofa', 'Schnittchen anbieten', 'halten')] },
  { id: 'muell', text: 'Den Müll rausbringen', schritte: [S('kuechentisch', 'Müllbeutel zuknoten', 'halten', 'muell'), S('gebuesch', 'Unauffällig neben die Tonne stellen', 'takt')] },
  { id: 'bier', text: 'Die Brause kalt stellen', schritte: [S('klingel', 'Kiste vor der Tür hochheben', 'halten', 'flasche'), S('kuehlschrank', 'Flaschen einsortieren', 'folge')] },
  { id: 'gebiss', text: 'Opas Zähne finden', schritte: [S('sofa', 'In der Sofaritze tasten', 'halten'), S('gebuesch', 'Im Gebüsch nachsehen, da lagen sie letztes Mal', 'folge'), S('schrank', 'Sie waren in der Sonntagshose', 'takt')] },
  { id: 'geschenktisch', text: 'Geschenke auf einen Haufen legen', schritte: [S('tuer', 'Geschenke an der Tür einsammeln', 'folge', 'geschenk'), S('kuechentisch', 'Geschenke auftürmen', 'takt')] },
  { id: 'hemd', text: 'Opas Hemd bügeln', schritte: [S('schrank', 'Das gute Hemd finden', 'folge'), S('steckdose', 'Bügeleisen einstecken und bügeln', 'halten')] },
  { id: 'lichterkette', text: 'Die Lichterkette entwirren', schritte: [S('schrank', 'Knoten aus dem Schrank holen', 'halten', 'girlande'), S('steckdose', 'Lämpchen einzeln testen', 'folge'), S('pflanze', 'Um die Palme wickeln', 'takt')] },
  { id: 'suppe', text: 'Die Hochzeitssuppe umrühren', schritte: [S('herd', 'Rühren, sonst setzt sie an', 'halten')] },
  { id: 'kissen', text: 'Die Sofakissen aufschütteln', schritte: [S('sofa', 'Jedes Kissen mit Handkantenschlag', 'takt')] },
  { id: 'klingelschild', text: 'Das Klingelschild putzen', schritte: [S('kuechentisch', 'Lappen nass machen', 'takt'), S('klingel', 'Polieren, bis man Heinz lesen kann', 'halten')] },
  { id: 'schwein', text: 'Das Sparschwein abstauben', schritte: [S('sparschwein', 'Hinter den Ohren nicht vergessen', 'halten')] },
  { id: 'kekse', text: 'Die Keksdose nachfüllen', schritte: [S('schrank', 'Notkekse hinter den Socken holen', 'folge', 'teller'), S('keksdose', 'Kekse einfüllen, nur drei naschen', 'takt')] },
  { id: 'gaestebuch', text: 'Das Gästebuch vorbereiten', schritte: [S('pinnwand', 'Stift suchen, der noch schreibt', 'folge'), S('kuechentisch', 'Linien ziehen, halbwegs gerade', 'halten')] },
  { id: 'fernseher', text: 'Den Fernseher einstöpseln', schritte: [S('steckdose', 'Den richtigen von neun Steckern finden', 'folge'), S('sofa', 'Bild gerade klopfen', 'takt')] },
  { id: 'tee', text: 'Tante Trudes Tee kochen', schritte: [S('herd', 'Wasser aufsetzen', 'halten', 'teller'), S('sofa', 'Tee servieren, ohne zu kleckern', 'takt')] },
  { id: 'dackel', text: 'Den Dackel Waldi bestechen', schritte: [S('kuehlschrank', 'Wurstzipfel stibitzen', 'takt', 'teller'), S('gebuesch', 'Waldi aus dem Gebüsch locken', 'halten')] },
  { id: 'gluehbirne', text: 'Die Lampe vor der Tür reparieren', schritte: [S('sicherung', 'Birne aus dem Kasten nehmen', 'folge'), S('klingel', 'Birne eindrehen', 'halten')] },
  { id: 'hausschuhe', text: 'Opas Hausschuhe anwärmen', schritte: [S('sparschwein', 'Hausschuhe unter dem Bett angeln', 'takt'), S('herd', 'Kurz auf den Herd, nicht in den Ofen', 'halten')] },
  { id: 'torte', text: 'Kerzen auf die Torte stecken', schritte: [S('schrank', 'Kerzen suchen, achtzig Stück', 'folge', 'geschenk'), S('kuechentisch', 'Alle Kerzen feststecken', 'takt')] },
  { id: 'altglas', text: 'Das Altglas verstecken', schritte: [S('sofa', 'Flaschen hinter dem Sofa einsammeln', 'folge', 'flasche'), S('gebuesch', 'Leise abstellen, ganz leise', 'halten')] },
  { id: 'orden', text: 'Die Kegelpokale ausstellen', schritte: [S('sparschwein', 'Pokal unter dem Bett vorziehen', 'halten'), S('pinnwand', 'Pokal vor die Pinnwand stellen', 'takt')] },
  { id: 'einladung', text: 'Die Nachbarn besänftigen', schritte: [S('kuehlschrank', 'Ein Stück Torte abschneiden', 'takt', 'kuchen'), S('klingel', 'Der Nachbarin das Stück reichen', 'halten')] },
];
export const ZEICHEN = ['🥚', '🧈', '🥒', '🧀', '🔌', '🎈', '🕯️', '🧦', '🍪', '🌵'];

// Namen, Verwandtschaft und Geschenk werden jede Runde neu gemischt, Auswendiglernen hilft also nicht
export const NAMEN = {
  w: ['Tante Trude', 'Hannelore', 'Frau Pömpel', 'Roswitha', 'Tante Käthe', 'Gundula', 'Frau Schnabel', 'Irmgard', 'Annegret', 'Tante Lotti', 'Frau Knopf', 'Edeltraud', 'Waltraud', 'Frau Zwiebel', 'Lieselotte', 'Tante Hedwig', 'Frau Sülze', 'Marlies', 'Rosemarie', 'Frau Dübel', 'Elfriede', 'Tante Berta', 'Frau Quast', 'Adelheid'],
  m: ['Onkel Rolf', 'Herr Pfannkuch', 'Günther', 'Onkel Dieter', 'Herr Bommel', 'Manfred', 'Horst', 'Herr Kringel', 'Eberhard', 'Onkel Fritz', 'Herr Senf', 'Detlef', 'Siegfried', 'Herr Stulle', 'Karl-Heinz', 'Onkel Bodo', 'Herr Zapf', 'Reinhold', 'Wolfgang', 'Herr Muffel', 'Ottokar', 'Onkel Erwin', 'Herr Bims', 'Gottfried'],
};
export const VERWANDT = {
  w: ['die Schwester vom Schwager', 'die Nachbarin von gegenüber', 'die Cousine mit dem Wohnwagen', 'die Kassiererin vom Kegelclub', 'die Brieffreundin aus Bad Salzig', 'die Tochter vom Hausarzt', 'die Frau vom Bäcker', 'die alte Klassenkameradin', 'die Skatschwester', 'die Nichte zweiten Grades', 'die Tanzpartnerin von 1961', 'die Vermieterin vom Schrebergarten', 'die Fußpflegerin', 'die Patentante vom Dackel', 'die Schwippschwägerin', 'die Kollegin aus der Knopffabrik'],
  m: ['der Schwager vom Bruder', 'der Nachbar von oben', 'der Vetter mit dem Traktor', 'der Kassenwart vom Kegelclub', 'der Brieffreund aus Bad Salzig', 'der Sohn vom Hausarzt', 'der Mann von der Bäckerin', 'der alte Klassenkamerad', 'der Skatbruder', 'der Neffe zweiten Grades', 'der Tanzlehrer von 1961', 'der Pächter vom Schrebergarten', 'der Klempner', 'der Patenonkel vom Dackel', 'der Schwippschwager', 'der Kollege aus der Knopffabrik'],
};
export const GESCHENKE = ['einen Nudelsalat', 'einen Eierlikör', 'eine Häkeldecke', 'eine Heizdecke', 'ein Paar Wollsocken', 'einen Gartenzwerg', 'einen Kaktus', 'ein Puzzle mit 5000 Teilen', 'eine Kuckucksuhr', 'einen Toaster', 'eine Schallplatte mit Blasmusik', 'einen Käseigel', 'einen Schuhlöffel', 'ein Kreuzworträtselheft', 'eine Salami', 'einen Rückenkratzer', 'ein Fernglas', 'einen Regenschirm', 'eine Lupe', 'ein Glas Gewürzgurken'];

export const FRAGEN = { verwandt: 'Wie hängst du mit Opa zusammen?', geschenk: 'Was hast du mitgebracht?' };
// @ wird durch die Antwort ersetzt. Betrüger und echte Gäste reden mit denselben Sätzen.
export const ANTWORTEN = {
  verwandt: ['Ich bin @, das weiß doch jeder.', 'Na, ich bin @!', 'Heinz und ich? Ich bin @.', 'Ich bin @. Und wer bist du?', '@, seit Ewigkeiten schon.'],
  geschenk: ['Ich habe @ dabei.', 'Na, @ natürlich.', '@. Selbst ausgesucht!', 'Von mir gibt es @. Wie jedes Jahr.', '@, war im Angebot.'],
};
export const STOTTERN = ['Äh. Also. Ich. Schöne Lampe!', 'Moment, das fällt mir gleich ein.', 'Wie? Ich höre so schlecht auf dem Ohr.', 'Das. Das ist eine sehr gute Frage.', 'Oh, ich glaube, die Suppe brennt an.'];
export const GEPLAUDER = ['Schöne Tapete. Mutig.', 'Gibt es hier auch was ohne Rosinen?', 'Früher war mehr Buffet.', 'Ich bleibe nur kurz. Höchstens fünf Stunden.', 'Zieht es hier, oder bin ich das?', 'Wer hat denn die Musik ausgesucht?', 'Der Kuchen ist trocken. Ich nehme noch ein Stück.', 'Ist der Stuhl noch frei?', 'Mein Knie sagt, es gibt Regen.', 'Hübsch habt ihr es hier. Hübsch eng.', 'Wo war noch mal die Toilette?', 'Heinz sieht keinen Tag älter aus als gestern.', 'Den Nudelsalat würde ich nicht nehmen.', 'Ich kenne hier niemanden, aber alle grüßen.', 'Wann gibt es denn die Torte?', 'So eine Palme hatte ich auch mal. Kurz.', 'Hat jemand meine Brille gesehen?', 'Ach, das ist gar nicht echtes Holz?'];
export const OPA = ['Achtzig wird man auch nicht alle Tage. Nur heute.', 'Wer sind diese ganzen Leute?', 'Nicht an den Computer, da ist gerade das Internet drin!', 'Früher haben wir zum Geburtstag eine Kartoffel bekommen.', 'Ich habe nichts gehört, aber ich bin dagegen.', 'Setzt euch hin, ihr macht den Teppich müde.', 'Ist das Geschenk schwer? Dann ist es gut.', 'Der Eierlikör ist nur für medizinische Zwecke.', 'Wo ist denn meine Brille? Ach, auf der Nase.', 'Das Lied kenne ich! Nein, doch nicht.', 'Um acht wollen alle weg sein, ja?', 'Ich habe die Kerzen nicht gezählt. Die Feuerwehr schon.'];
export const EMPOERT = ['Unverschämtheit! Den Nudelsalat nehme ich wieder mit!', 'So was ist mir seit der Silberhochzeit nicht passiert!', 'Ich kenne Heinz seit fünfzig Jahren!', 'Das erzähle ich dem ganzen Kegelclub!', 'Na schön. Dann esse ich eben zu Hause.'];
export const ERTAPPT = ['Verflixt! Woran habt ihr es gemerkt?', 'Firma Krümel & Söhne wird davon hören!', 'Das ist gar nicht mein Schnurrbart!', 'Ich wollte es nur abstauben!', 'Ihr seid besser als die letzte Familie!'];
export const RANGEHEN = ['Oma Gerda wollte nur wissen, ob jemand rangeht.', 'Falsch verbunden. Es hat trotzdem zehn Minuten gedauert.', 'Es war das Preisausschreiben. Opa hat wieder nichts gewonnen.', 'Jemand hat geatmet und aufgelegt.', 'Der Kegelclub singt ein Ständchen. Alle Strophen.'];

export const TITEL = [
  ['geliefert', 'Goldene Jackentasche', (n) => `${n}-mal Beute am Lieferwagen abgegeben.`],
  ['erwischt', 'Türsteher der Herzen', (n) => `${n}-mal den richtigen Gast rausgeworfen.`],
  ['irrtum', 'Schreck der Verwandtschaft', (n) => `${n}-mal echte Gäste vor die Tür gesetzt.`],
  ['ertappt', 'Drehtür', (n) => `${n}-mal rausgeflogen und immer wieder reingekommen.`],
  ['pc', 'Enkel vom Dienst', (n) => `${n}-mal Opas PC bezwungen.`],
  ['telefon', 'Telefonzentrale', (n) => `${n}-mal rangegangen, als sonst niemand wollte.`],
  ['gefragt', 'Das Kreuzverhör', (n) => `${n}-mal Gäste beim Essen gestört.`],
  ['antwort', 'Lügt wie gedruckt', (n) => `${n}-mal die richtige Antwort parat gehabt.`],
  ['schritte', 'Guter Geist der Party', (n) => `${n} Handgriffe erledigt, ohne zu meckern.`],
];
export const RESTTITEL = [['Sofakissen', 'War die ganze Zeit da.'], ['Buffetwache', 'Hat den Käseigel nie aus den Augen gelassen.'], ['Stehlampe', 'Stand gut und hat geleuchtet.'], ['Ehrengast', 'Wurde bedient.'], ['Garderobe', 'Hat vor allem Jacken gehalten.'], ['Tischdeko', 'Sah hübsch aus.'], ['Gemütlicher Rest', 'Bleibt, bis das Licht ausgeht.'], ['Nudelsalat', 'Hat kaum jemand angerührt.']];
