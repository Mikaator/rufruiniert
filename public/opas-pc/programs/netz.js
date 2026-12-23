// Netzgucker: Internetprogramm mit acht erfundenen Seiten. Ohne Einwahl gibt es nur die Fehlerseite.
import { programm, box, text, knopf, bild, feld, zeile, knoten, status, werkzeuge, meldung } from './_teile.js';
import { FOTOS } from './_bilder.js';
import { wahl, zahle, geld, drucke, netzDa } from './_welt.js';

const W = 860, H = 640;
const SEITEN = {
  start: ['http://www.heimatnetz.opa', 'Heimatnetz'], suche: ['http://www.findefix.opa', 'Findefix'], auktion: ['http://www.hammerhaus.opa', 'Hammerhaus'],
  news: ['http://www.kreisblatt.opa', 'Kreisblatt'], koch: ['http://www.topfgucker.opa/forum', 'Topfgucker'], gewinn: ['http://www.supermega-gewinn.opa/!!!', 'Gewinn!!!'],
  wetter: ['http://www.wetterkroete.opa', 'Wetter'], kegel: ['http://www.alle-neune-verein.opa', 'Kegelverein'],
};
const SUCHE = [
  ['fuß grün normal', ['Grüner Fuß: Ursachen und Rasenmähen', 'Forum: „Mein Fuß ist auch grün“ (3 Antworten)', 'Fußcreme 5 Liter Eimer günstig'], 'Nach „Fuß grün normal“ gesucht. 41.000 Treffer, keiner beruhigend.'],
  ['nachbar hecke verklagen', ['Hecke zu hoch? Ihr Recht!', 'Hecke zu niedrig? Auch Ihr Recht!', 'K. Krause: Mein Heckentagebuch'], 'Nach „Nachbar Hecke verklagen“ gesucht. Krauses Heckentagebuch gefunden.'],
  ['wie internet ausmachen', ['Das Internet hat keinen Ausschalter', 'Internet aus: Stecker ziehen (Video)', 'Hilfe, ich bin noch drin'], 'Das Internet gefragt, wie man das Internet ausmacht.'],
  ['eierlikör zum frühstück', ['Eierlikör: Ist es Ei oder Likör?', 'Frühstücken wie Heinz', 'Dr. Sauer warnt'], 'Nach „Eierlikör zum Frühstück“ gesucht. Es gibt einen Verein dafür.'],
  ['wo ist gerda', ['Gerda: Vorname, 3.200 Treffer', 'Gerda steht hinter dir', 'Gerdas Imbiss, Bottrop'], 'Nach „Wo ist Gerda“ gesucht. Gerda stand hinter ihm.'],
  ['heinz', ['Heinz: Name mit Zukunft', 'Heinz gewinnt Tombola 1987', 'Kegelverein: Wer ist Heinz?'], 'Sich selbst im Internet gesucht. Platz 2: Tombola 1987.'],
];
const WAREN = [
  ['Heimorgel „Klangwunder“', 85, 20, 'eine Heimorgel, 74 Kilo, nur Abholung in Flensburg', 'M2 14h44v10H2zM6 24v18M42 24v18M2 14l4-6h36l4 6', '#a4713a'],
  ['40 kg Schrauben, gemischt', 12, 5, '40 Kilo Schrauben, gemischt', 'M8 12h14l-3 5v18l-4 6-4-6V17zM28 8h14l-3 5v18l-4 6-4-6V13z', '#9aa3ab'],
  ['Ritterrüstung (ohne Helm)', 220, 40, 'eine Ritterrüstung ohne Helm', 'M12 8h24l6 12-6 4v18H12V24l-6-4z', '#b9c2c9'],
  ['1 Alpaka, stubenrein', 340, 30, 'ein Alpaka, angeblich stubenrein', 'M14 4h8v18h16l4 8v14h-5V32H20v12h-6zM22 6l8 2v5h-8z', '#e6d3b1'],
];
const VERKAUF = [
  ['Gerdas gute Vase', 'Gerdas gute Vase', 'vase'], ['Gartenzwerg Eugen', 'Gartenzwerg Eugen', 'zwerg'], ['Bowletopf (leicht defekt)', 'Den Bowletopf', 'bowle'], ['Krauses Rasenmäher', 'Krauses Rasenmäher', 'maeher'],
];
const ARTIKEL = [
  ['Hecke entzweit ganze Straße', ['Im Heckenweg eskaliert ein Streit um 1,79 Meter Kirschlorbeer.', 'Anwohner Heinz: „Kein Kommentar.“ Er kommentierte 40 Minuten.', 'Nachbar K. legte der Redaktion einen Ordner vor.'], 'Zeitungsartikel über sich selbst gelesen. Zweimal.'],
  ['Pfarrer sucht verzweifelt Bass', ['Der Kirchenchor Sankt Egon besteht derzeit aus elf Sopranen.', 'Pfarrer Huber: „Wir nehmen jeden, der brummt.“', 'Auch Traktoren wurden bereits angefragt.'], 'Gelesen, dass der Kirchenchor jeden nimmt, der brummt.'],
  ['Wildschwein leiht sich Boot', ['Am Stausee wurde ein Tretboot vermisst und wieder gebracht.', 'Der Verleih lobt: „Pünktlich, sauber, höflich.“', 'Die Kaution konnte nicht zurückgegeben werden.'], 'Artikel über ein Wildschwein im Tretboot gelesen und Gerda vorgelesen.'],
];
const KOMMENTAR = ['Früher war alles besser!', 'Skandal! Ich kündige mein Abo!', 'Wie komme ich hier wieder raus?'];
const KOCHSATZ = ['Da fehlt Senf!!!', 'Meine Gerda kann das besser.', 'Habe Marmelade genommen. Schmeckt nicht.'];
const GRUESSE = ['Gut Holz! Euer Heinz', 'Wer hat meine Kugel?', 'Krause schummelt!'];
const ORTE = [['Hier', 'Regen', 14], ['Mallorca', 'Sonne', 29], ['Krauses Garten', 'Laub, 3 Blätter', 14], ['Spitzbergen', 'Schnee', -8]];
const POPUPS = [
  ['WARNUNG!', 'Ihre Maus ist zu 80 % leer!', 'Maus aufladen', 'Die Computermaus für 4,99 Euro „aufgeladen“.', 4.99],
  ['TREPPENLIFTE!', 'Nur heute: 2 Lifte, 1 Treppe!', 'Will ich!', 'Zwei Treppenlifte vorbestellt. Das Haus hat keine Treppe.', 0],
  ['HEIZDECKEN-REISE', 'Fahrt ins Blaue, Heizdecke inklusive!', 'Mitfahren', 'Zur Heizdeckenfahrt nach Bad Unbekannt angemeldet.', 29],
  ['HOROSKOP 2000', 'Sternzeichen: Dackel. Mehr?', 'Mehr!', 'Horoskop bestellt. Sternzeichen laut Internet: Dackel.', 2.5],
];

export default programm({
  id: 'netz', title: 'Netzgucker', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#4aa3df" stroke="#1d4f7a" stroke-width="2"/><path d="M12 12q8-6 14-2l-4 8-8 2-6 6q-2-8 4-14zM28 22l10 2 2 8-8 8-6-6zM30 8q8 4 10 10l-8-2z" fill="#6fbf4a"/><path d="M6 32q18 14 38-6" fill="none" stroke="#f2b632" stroke-width="5"/><path d="M41 18l5 9-9 1z" fill="#f2b632"/></svg>',
  info: 'Netzgucker 5.5. Das ganze Internet auf einem Bildschirm. Bitte nicht löschen, sagt Monika.',
  init: (rand) => ({ seite: 'start', weg: [], such: null, art: null, zaehler: 417 + Math.floor(rand() * 40), gebote: WAREN.map((w) => ({ p: w[1], ich: false, zu: false })), verkauft: [], teil: 'kaufen', umfrage: null, kommentare: [], koch: ['Bratfee62: Bei mir sind sie zerfallen :('], sterne: 0, gaeste: ['Kegel-Klaus: Tolle Seite!', 'Moni: Papa, bist du das?'], gewinn: 0, ort: 0, popup: null, zeit: 6 + Math.floor(rand() * 8), hochgeladen: false }),
  oeffne(st, arg) { if (SEITEN[arg]) st.seite = arg; },
  menue: (st) => ({
    Datei: [['Seite drucken', 'drucken'], ['Netzgucker beenden', 'ende']],
    Ansicht: [['Startseite', 'geh:start'], ['Neu laden', 'neuladen'], ['Schrift größer', 'schrift']],
    Extras: [['Symbolleisten entfernen', 'leistenweg'], ['Verlauf löschen', 'verlaufweg', !st.weg.length]],
    Hilfe: [['Info über Netzgucker', 'info']],
  }),
  view(st, os) {
    const da = os.sys.online;
    const n = [...werkzeuge(W, 30, [['zurueck', 'Zurück', 'zurueck', !st.weg.length], ['stopp', 'Stopp', 'stopp'], ['drehen', 'Neu laden', 'neuladen'], ['start', 'Startseite', 'geh:start'], ['suchen', 'Suchen', 'geh:suche'], ['drucken', 'Drucken', 'drucken', !da]], 86)];
    n.push(box(0, 86, W, 34, 'prg-teile-leiste'), text(8, 92, 70, 24, 'Adresse'), feld(76, 89, 610, 28, da ? SEITEN[st.seite][0] : 'about:nix'), text(700, 92, 154, 24, da ? '● 56 kBit/s' : '○ nicht verbunden', da ? 'prg-teile-gruen' : 'prg-teile-rot'));
    n.push(box(0, 120, W, 34, 'prg-teile-leiste'));
    Object.entries(SEITEN).forEach(([k, s], i) => n.push(knoten('text', 4 + i * 106, 121, 104, 32, { text: s[1], action: `geh:${k}`, cls: `prg-teile-t prg-netz-lesez${k === st.seite ? ' prg-netz-lesez-an' : ''}` })));
    let y = 154;
    os.sys.leisten.slice(0, 2).forEach((l, i) => { n.push(box(0, y, W, 32, `prg-netz-balken${i}`), text(8, y + 5, 440, 22, `★ ${l} ★ GRATIS ★`, 'prg-netz-balkentext'), knopf(500, y + 1, 150, 30, 'Mehr Smileys!', 'smileys'), knopf(656, y + 1, 150, 30, 'Noch eine Leiste', 'nochleiste'), knopf(812, y + 1, 40, 30, 'X', `leiste:${i}`)); y += 32; });
    n.push(box(0, y, W, H - 28 - y, `prg-netz-seite prg-netz-s-${da ? st.seite : 'fehler'}`));
    if (!da) n.push(text(40, y + 30, 700, 34, 'Die Seite kann nicht angezeigt werden', 'prg-netz-h1'), text(40, y + 80, 740, 26, 'Sie sind nicht mit dem Internet verbunden. Bitte prüfen Sie:'), text(60, y + 112, 700, 26, '• Ist das Modem eingesteckt?'), text(60, y + 138, 700, 26, '• Telefoniert Gerda gerade?'), text(60, y + 164, 700, 26, '• Ist das Internet heute geöffnet?'), knopf(40, y + 210, 260, 44, 'Ins Internet einwählen', 'netz:an'));
    else {
      n.push(...BLICK[st.seite](st, os, y));
      if (st.popup !== null) { const p = POPUPS[st.popup]; n.push(box(230, y + 90, 400, 200, 'prg-netz-popup'), box(233, y + 93, 394, 30, 'prg-netz-popupkopf'), text(242, y + 96, 300, 24, p[0], 'prg-teile-weiss prg-teile-fett'), knopf(594, y + 94, 32, 28, 'X', 'popzu'), text(250, y + 146, 360, 28, p[1], 'prg-netz-poptext'), knopf(250, y + 206, 230, 56, p[2], 'popja', { cls: 'prg-netz-blink' }), knopf(492, y + 220, 118, 32, 'Nein danke', 'popzu')); }
    }
    n.push(...status(W, H, [[da ? 'Fertig' : 'Fehler auf der Seite', 200], [os.sys.leisten.length ? `${os.sys.leisten.length} Symbolleiste(n) aktiv` : 'Internetzone', 260], [`Besucherzähler: ${String(st.zaehler).padStart(6, '0')}`]]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':');
    if (was === 'geh') { if (!SEITEN[x] || x === st.seite) return; st.weg.push(st.seite); if (st.weg.length > 12) st.weg.shift(); st.seite = x; st.zaehler++; st.popup = null; if (os.sys.online) { os.flag(`netz:${x}`); if (x === 'gewinn') os.sound('ding'); } return; }
    if (was === 'zurueck') { if (st.weg.length) { st.seite = st.weg.pop(); st.popup = null; } return; }
    if (was === 'neuladen') { st.zaehler++; return; }
    if (was === 'stopp') { st.popup = null; return; }
    if (was === 'verlaufweg') { st.weg = []; os.flag('netz:verlaufweg'); os.log('Internet-Verlauf gelöscht. Gerda muss ja nicht alles wissen.'); return; }
    if (was === 'schrift') { meldung(os, 'Netzgucker', 'Die Schrift ist schon so groß wie der Bildschirm. Bitte Lesebrille aufsetzen.'); return; }
    if (was === 'leistenweg') { if (!os.sys.leisten.length) return meldung(os, 'Netzgucker', 'Keine Symbolleisten da. Alles sauber.'); const z = os.sys.leisten.length; os.sys.leisten = []; os.flag('leiste:weg'); os.log(`${z} ungewollte Symbolleiste(n) entfernt. Man sieht wieder Internet.`); return; }
    if (was === 'leiste') { const l = os.sys.leisten[+x]; if (!l) return; os.sys.leisten.splice(+x, 1); os.flag('leiste:weg'); os.log(`Symbolleiste „${l}“ weggeklickt.`); return; }
    if (was === 'nochleiste') return leiste(os, 'Gerne hat Heinz noch eine Symbolleiste genommen.');
    if (was === 'smileys') { os.flag('netz:smileys'); os.log(wahl(os, ['400 kostenlose Smileys heruntergeladen. Alle zwinkern.', 'Smiley-Paket „Heiter bis wolkig“ installiert.'])); return; }
    if (was === 'drucken') { if (!netzDa(os, 'Seiten drucken')) return; os.log(`Internetseite „${SEITEN[st.seite][1]}“ ausgedruckt und abgeheftet.`); os.flag('netz:gedruckt'); drucke(os, `Internet: ${SEITEN[st.seite][1]}`, 14); return; }
    if (was === 'ende-gebot') return ende(st, +x, os);
    if (was === 'ueberboten') return ueberboten(st, +x, os);
    if (was === 'gekauft') return kaeufer(st, +x, os);
    if (!os.sys.online) { netzDa(os, 'Das'); return; }
    if (was === 'popzu') { if (st.popup !== null) os.flag('netz:popupzu'); st.popup = null; return; }
    if (was === 'popja') { const p = POPUPS[st.popup]; if (!p) return; st.popup = null; if (p[4]) zahle(os, p[4]); os.flag('netz:popup'); os.log(p[3]); if (os.rand() < 0.4) leiste(os); return; }
    KLICK[st.seite]?.(st, was, x, os);
  },
  tick(st, os) {
    if (!os.sys.online || st.popup !== null) return;
    if (--st.zeit <= 0) { st.zeit = 18 + Math.floor(os.rand() * 14); if (['start', 'gewinn', 'news'].includes(st.seite) || os.sys.leisten.length) { st.popup = Math.floor(os.rand() * POPUPS.length); os.sound('ding'); } }
  },
  missions: [
    { id: 'netz-gewinn', seite: 'boese', text: 'Hol den Gewinn von der blinkenden Gewinnseite ab, bis zum bitteren Ende.', level: 3, done: 'netz:gewonnen' },
    { id: 'netz-alpaka', text: 'Biete im Hammerhaus auf das Alpaka.', level: 2, done: 'gebot:3' },
    { id: 'netz-orgel', text: 'Kauf im Hammerhaus etwas sofort.', level: 2, done: 'netz:sofortkauf' },
    { id: 'netz-vase', seite: 'boese', text: 'Versteigere Gerdas gute Vase im Internet.', level: 2, done: 'verkauf:vase' },
    { id: 'netz-maeher', seite: 'boese', text: 'Verkauf im Internet Krauses Rasenmäher. Er gehört Opa nicht.', level: 2, done: 'verkauf:maeher' },
    { id: 'netz-fuss', text: 'Such im Internet nach „fuß grün normal“.', level: 2, done: 'suche:0' },
    { id: 'netz-heinz', text: 'Lass Opa sich selbst im Internet suchen.', level: 2, done: 'suche:5' },
    { id: 'netz-kommentar', text: 'Schreib einen wütenden Kommentar beim Kreisblatt.', level: 2, done: 'netz:kommentar' },
    { id: 'netz-rouladen', seite: 'boese', text: 'Stell Gerdas geheimes Rouladenrezept ins Kochforum.', level: 2, done: 'netz:rouladen' },
    { id: 'netz-schummel', text: 'Schreib ins Gästebuch vom Kegelverein: „Krause schummelt!“', level: 2, done: 'gast:2' },
    { id: 'netz-leisteweg', seite: 'gut', text: 'Entferne eine ungewollte Symbolleiste aus dem Netzgucker.', level: 3, done: 'leiste:weg' },
  ],
});

function leiste(os, satz) {
  const namen = ['Glitzer-Leiste 3000', 'Schnäppchen-Sheriff', 'Dackel-Suche Plus', 'Omas Coupon-Leiste', 'Turbo-Smiley-Bar'];
  const neu = namen.find((l) => !os.sys.leisten.includes(l));
  if (!neu) return;
  os.sys.leisten.unshift(neu); os.flag('leiste:da');
  os.log(satz || `Symbolleiste „${neu}“ hat sich von selbst installiert.`);
}

const stern = '★';
const BLICK = {
  start(st, os, y) {
    const n = [text(24, y + 12, 420, 44, 'HEIMATNETZ', 'prg-netz-logo'), text(26, y + 56, 480, 24, 'Ihr freundliches Tor zur Welt! Seit 1998 im Aufbau.')];
    const k = [['suche', 'Findefix fragen', 'Findet fast alles'], ['auktion', 'Hammerhaus', '3, 2, 1 … weg damit'], ['news', 'Kreisblatt', 'Hecke entzweit Straße'], ['koch', 'Topfgucker', 'Forum für Pfannen'], ['wetter', 'Wetterkröte', 'Quakt bei Regen'], ['kegel', 'Alle Neune', 'Jetzt mit Gästebuch!']];
    k.forEach(([id, t, u], i) => { const x = 24 + (i % 3) * 186, yy = y + 96 + Math.floor(i / 3) * 104; n.push(knoten('box', x, yy, 176, 94, { action: `geh:${id}`, cls: 'prg-netz-kachel' }), text(x + 10, yy + 12, 158, 28, t, 'prg-netz-link prg-teile-fett'), text(x + 10, yy + 46, 160, 24, u)); });
    n.push(box(600, y + 12, 240, 150, 'prg-netz-werbung prg-netz-blink'), knoten('text', 600, y + 12, 240, 150, { text: '!!! SIE SIND DER 1.000.000. BESUCHER !!! HIER KLICKEN !!!', action: 'geh:gewinn', cls: 'prg-teile-t prg-netz-werbetext' }));
    n.push(box(600, y + 174, 240, 126, 'prg-netz-kasten'), text(612, y + 182, 216, 24, 'Horoskop: Dackel', 'prg-teile-fett'), text(612, y + 210, 220, 24, 'Heute lieber nichts'), text(612, y + 234, 220, 24, 'anklicken. Besonders'), text(612, y + 258, 220, 24, 'keine Kacheln.'));
    n.push(text(24, y + 320, 800, 24, 'Diese Seite ist optimiert für 640 Punkte Breite und gute Augen.', 'prg-teile-grau'));
    return n;
  },
  suche(st, os, y) {
    const n = [text(24, y + 14, 300, 46, 'Findefix', 'prg-netz-logo2'), feld(250, y + 22, 420, 32, st.such === null ? '' : SUCHE[st.such][0]), text(680, y + 26, 170, 24, st.such === null ? 'Zuletzt gesucht:' : 'Ergebnisse 1 bis 3', 'prg-teile-grau')];
    SUCHE.forEach((s, i) => n.push(zeile(24, y + 80 + i * 40, 280, 36, s[0], `such:${i}`, st.such === i, 'prg-netz-suchzeile')));
    if (st.such !== null) SUCHE[st.such][1].forEach((t, i) => n.push(knoten('text', 330, y + 80 + i * 84, 500, 30, { text: t, action: `treffer:${i}`, cls: 'prg-teile-t prg-netz-link prg-teile-fett' }), text(330, y + 110 + i * 84, 500, 24, `… ${s3(i)} …`), text(330, y + 132 + i * 84, 500, 22, `www.irgendwas-${i + 1}.opa  ·  ${9 - i} KB`, 'prg-teile-gruen')));
    else n.push(text(330, y + 90, 480, 26, 'Links eine Frage anklicken. Findefix weiß Bescheid.', 'prg-teile-grau'));
    return n;
  },
  auktion(st, os, y) {
    const n = [text(24, y + 8, 340, 40, 'Hammerhaus', 'prg-netz-logo3'), knopf(400, y + 10, 180, 36, 'Ersteigern', 'teil:kaufen', { cls: st.teil === 'kaufen' ? 'prg-teile-gedrueckt' : '' }), knopf(588, y + 10, 180, 36, 'Verkaufen', 'teil:verkaufen', { cls: st.teil !== 'kaufen' ? 'prg-teile-gedrueckt' : '' })];
    if (st.teil === 'kaufen') WAREN.forEach((w, i) => {
      const g = st.gebote[i], yy = y + 58 + i * 82;
      n.push(box(20, yy, 820, 76, 'prg-netz-kasten'), bild(28, yy + 6, 70, 64, WARENBILD[i]), text(112, yy + 10, 330, 26, w[0], 'prg-teile-fett'), text(112, yy + 40, 340, 24, g.zu ? 'Beendet' : `Aktuell: ${geld(g.p)}  ${g.ich ? '(Heinz führt!)' : ''}`, g.ich ? 'prg-teile-gruen' : ''),
        knopf(470, yy + 18, 170, 40, `Bieten (+${w[2]} €)`, `biet:${i}`, { off: g.zu || g.ich }), knopf(650, yy + 18, 180, 40, `Sofort: ${w[1] * 3} €`, `sofort:${i}`, { off: g.zu }));
    });
    else VERKAUF.forEach((v, i) => { const yy = y + 58 + i * 82, weg = st.verkauft.includes(i); n.push(box(20, yy, 820, 76, 'prg-netz-kasten'), text(36, yy + 12, 440, 26, v[0], 'prg-teile-fett'), text(36, yy + 40, 440, 24, weg ? 'Wird versteigert, 1 Interessent' : 'Startpreis 1,00 €. Gebraucht, mit Seele.'), knopf(590, yy + 18, 230, 40, weg ? 'Eingestellt' : 'Jetzt versteigern', `verk:${i}`, { off: weg })); });
    return n;
  },
  news(st, os, y) {
    const n = [text(24, y + 8, 500, 42, 'Kreisblatt Online', 'prg-netz-zeitung'), text(560, y + 22, 280, 24, 'Unabhängig, überparteilich, laut', 'prg-teile-grau')];
    if (st.art === null) ARTIKEL.forEach((t, i) => n.push(box(24, y + 62 + i * 84, 500, 76, 'prg-netz-kasten'), knoten('text', 34, y + 66 + i * 84, 480, 34, { text: t[0], action: `art:${i}`, cls: 'prg-teile-t prg-netz-link prg-teile-fett' }), text(34, y + 102 + i * 84, 480, 24, `${t[1][0].slice(0, t[1][0].lastIndexOf(' ', 52))} …`)));
    else { const t = ARTIKEL[st.art]; n.push(text(24, y + 62, 500, 30, t[0], 'prg-netz-h1')); t[1].forEach((z, i) => n.push(knoten('text', 24, y + 104 + i * 52, 500, 50, { text: z, cls: 'prg-teile-t prg-teile-umbruch' }))); n.push(knopf(24, y + 272, 200, 38, '◀ Alle Artikel', 'art:x')); }
    n.push(box(548, y + 56, 292, 140, 'prg-netz-kasten'), text(560, y + 62, 270, 24, 'Umfrage: Muss die Hecke weg?', 'prg-teile-fett'));
    if (st.umfrage === null) n.push(knopf(560, y + 94, 130, 42, 'Ja!', 'umfrage:ja'), knopf(698, y + 94, 130, 42, 'Nein!', 'umfrage:nein'), text(560, y + 150, 270, 24, '2 Stimmen bisher'));
    else n.push(text(560, y + 98, 270, 24, st.umfrage === 'ja' ? 'Ja: 2   Nein: 1' : 'Ja: 1   Nein: 2'), text(560, y + 128, 270, 24, 'Danke, Heinz!', 'prg-teile-gruen'), knopf(560, y + 152, 200, 36, 'Nochmal abstimmen', 'umfrage:nochmal'));
    n.push(text(548, y + 204, 290, 24, 'Kommentar schreiben:', 'prg-teile-fett'));
    KOMMENTAR.forEach((k, i) => n.push(knopf(548, y + 230 + i * 36, 292, 34, k, `komm:${i}`)));
    n.push(text(24, y + 340, 820, 24, st.kommentare.length ? `Letzter Kommentar von Opa_Heinz: „${KOMMENTAR[st.kommentare.at(-1)]}“` : 'Noch keine Kommentare. Alle sind höflich.', 'prg-teile-grau'));
    return n;
  },
  koch(st, os, y) {
    const n = [text(24, y + 8, 400, 42, 'Topfgucker', 'prg-netz-logo4'), text(300, y + 22, 500, 24, 'Das Forum für alle, die gern mitreden')];
    n.push(box(24, y + 60, 390, 270, 'prg-netz-kasten'), text(36, y + 68, 360, 28, 'Rouladen wie bei Mutti', 'prg-netz-h1'), text(36, y + 104, 360, 24, 'von Bratfee62, 4 Portionen'), text(36, y + 132, 360, 24, 'Fleisch rollen, braten, hoffen.'), text(36, y + 166, 200, 24, 'Bewerten:', 'prg-teile-fett'));
    for (let i = 1; i <= 5; i++) n.push(knoten('button', 36 + (i - 1) * 46, y + 190, 42, 40, { text: i <= st.sterne ? stern : '☆', action: `stern:${i}`, cls: 'prg-netz-stern' }));
    n.push(knopf(36, y + 252, 366, 60, st.hochgeladen ? 'Gerdas Rezept ist online' : 'Gerdas Geheimrezept hochladen', 'geheim', { off: st.hochgeladen }));
    n.push(box(430, y + 60, 410, 150, 'prg-netz-kasten'));
    st.koch.slice(-5).forEach((k, i) => n.push(text(442, y + 68 + i * 27, 390, 24, k)));
    n.push(text(430, y + 216, 400, 24, 'Antworten:', 'prg-teile-fett'));
    KOCHSATZ.forEach((k, i) => n.push(knopf(430, y + 242 + i * 38, 410, 36, k, `kochs:${i}`)));
    return n;
  },
  gewinn(st, os, y) {
    const S = [['HERZLICHEN GLÜCKWUNSCH, HEINZ!!!', 'Sie haben 1.000.000 Euro oder einen Toaster gewonnen!', 'JETZT ABHOLEN!!!', 'ab:0'], ['Schritt 1 von 3: Wer sind Sie?', 'Name: Heinz. Schuhgröße: 43. Lieblingswurst: Leber.', 'Ja, das bin ich!', 'ab:1'], ['Schritt 2 von 3: Ihre Kontonummer', 'Wir brauchen sie nur ganz kurz. Ehrlich.', 'Kontonummer eintippen', 'ab:2'], ['Schritt 3 von 3: Kleingedrucktes', 'Abo für 49,90 Euro, 24 Monate, mit Toasterfoto.', 'AKZEPTIEREN!!!', 'ab:3'], ['DANKE, HEINZ!!!', 'Ihr Toasterfoto kommt in 6 bis 8 Wochen.', 'Nochmal gewinnen', 'ab:4']][st.gewinn];
    return [text(20, y + 14, 820, 30, '$$$ ★ SUPER ★ MEGA ★ GEWINN ★ $$$ ★ SUPER ★ MEGA ★ GEWINN ★ $$$', 'prg-netz-lauf'), box(110, y + 60, 640, 270, 'prg-netz-gewinn'), text(130, y + 78, 600, 44, S[0], 'prg-netz-gewinnt prg-netz-blink'), text(130, y + 132, 600, 30, S[1], 'prg-teile-mitte prg-teile-fett'),
      knopf(230, y + 180, 400, 76, S[2], S[3], { cls: 'prg-netz-riesig' }), knopf(330, y + 282, 200, 32, 'nein danke', 'abbruch', { cls: 'prg-netz-winzig' }), text(20, y + 344, 820, 26, 'Garantiert seriös! 100 % echt! Kein Betrug! (Betrug möglich)', 'prg-netz-lauf')];
  },
  wetter(st, os, y) {
    const o = ORTE[st.ort];
    const n = [text(24, y + 10, 400, 42, 'Wetterkröte', 'prg-netz-logo'), text(330, y + 24, 480, 24, 'Quak heißt Regen. Quak quak heißt viel Regen.')];
    ORTE.forEach((q, i) => n.push(zeile(24, y + 70 + i * 48, 220, 44, q[0], `ort:${i}`, st.ort === i)));
    n.push(box(264, y + 70, 576, 192, 'prg-netz-kasten'), bild(284, y + 86, 150, 150, st.ort === 1 ? KROETE.sonne : KROETE.regen), text(460, y + 90, 360, 34, o[0], 'prg-netz-h1'), text(460, y + 134, 360, 44, `${o[2]} °C`.replace('-', '−'), 'prg-netz-gross'), text(460, y + 190, 360, 26, o[1]), text(460, y + 220, 360, 26, st.ort === 1 ? 'Kein Quak' : 'Quak quak quak'));
    n.push(knopf(264, y + 280, 280, 44, 'Beim Wetter beschweren', 'beschwer'), knopf(556, y + 280, 284, 44, 'Sonne bestellen (3 €)', 'sonne'));
    return n;
  },
  kegel(st, os, y) {
    const n = [text(24, y + 10, 560, 42, 'KV „Alle Neune“ von 1961', 'prg-netz-logo3'), text(24, y + 54, 500, 24, 'Webmaster: Heinz. Seite im Bau seit 1999.', 'prg-teile-grau'), bild(24, y + 88, 250, 188, FOTOS.kegeln), text(24, y + 282, 250, 24, 'Kegelabend. Heinz mit Eimer.', 'prg-teile-mitte')];
    n.push(box(296, y + 88, 544, 142, 'prg-netz-kasten'), text(308, y + 92, 400, 24, 'Gästebuch', 'prg-teile-fett'));
    st.gaeste.slice(-4).forEach((g, i) => n.push(text(308, y + 118 + i * 26, 520, 24, g)));
    n.push(text(296, y + 238, 400, 24, 'Eintrag schreiben:', 'prg-teile-fett'));
    GRUESSE.forEach((g, i) => n.push(knopf(296 + (i % 3) * 183, y + 266, 178, 42, g, `gast:${i}`)));
    n.push(knopf(296, y + 318, 360, 40, 'Gästebuch leeren (nur Webmaster)', 'gastleer'));
    return n;
  },
};
const s3 = (i) => ['Tausende Heinze sind schon begeistert', 'Letzter Eintrag vor vier Jahren', 'Seite leider auf Latein'][i];

const KLICK = {
  start() {},
  suche(st, was, x, os) {
    if (was === 'such' && SUCHE[+x]) { st.such = +x; os.log(SUCHE[+x][2]); os.flag(`suche:${x}`); os.flag('netz:gesucht'); }
    else if (was === 'treffer' && st.such !== null) { os.log(`„${SUCHE[st.such][1][+x] || 'Nix'}“ angeklickt und ${wahl(os, ['alles geglaubt', 'laut vorgelesen', 'nichts verstanden', 'die Brille gesucht'])}.`); os.flag('netz:treffer'); if (os.rand() < 0.3) st.popup = Math.floor(os.rand() * POPUPS.length); }
  },
  auktion(st, was, x, os) {
    const i = +x, w = WAREN[i], g = st.gebote[i];
    if (was === 'teil') st.teil = x === 'verkaufen' ? 'verkaufen' : 'kaufen';
    else if (was === 'biet' && g && !g.zu && !g.ich) { g.p += w[2]; g.ich = true; os.flag('netz:gebot'); os.flag(`gebot:${i}`); os.sound('ding'); os.log(`${geld(g.p)} geboten für ${w[3]}.`); os.later(6 + Math.floor(os.rand() * 6), os.rand() < 0.45 ? `ueberboten:${i}` : `ende-gebot:${i}`); }
    else if (was === 'sofort' && g && !g.zu) { g.zu = true; g.ich = false; zahle(os, w[1] * 3); os.flag('netz:sofortkauf'); os.flag('geld:weg'); os.sound('tada'); os.log(`${w[3][0].toUpperCase()}${w[3].slice(1)} für ${geld(w[1] * 3)} sofort gekauft. Kontostand: ${geld(os.sys.money)}.`); }
    else if (was === 'verk' && VERKAUF[i] && !st.verkauft.includes(i)) { st.verkauft.push(i); os.flag('netz:verkauf'); os.flag(`verkauf:${VERKAUF[i][2]}`); os.log(`${VERKAUF[i][1]} für 1 Euro ins Internet gestellt.`); os.later(7 + Math.floor(os.rand() * 6), `gekauft:${i}`); }
  },
  news(st, was, x, os) {
    if (was === 'art') { st.art = ARTIKEL[+x] ? +x : null; if (st.art !== null) { os.log(ARTIKEL[st.art][2]); os.flag('netz:artikel'); } }
    else if (was === 'umfrage') { if (x === 'nochmal') st.umfrage = null; else { st.umfrage = x === 'ja' ? 'ja' : 'nein'; os.flag(`umfrage:${st.umfrage}`); os.log(x === 'ja' ? 'Im Internet dafür gestimmt, dass Krauses Hecke wegkommt.' : 'Aus Versehen für den Erhalt von Krauses Hecke gestimmt.'); } }
    else if (was === 'komm' && KOMMENTAR[+x]) { st.kommentare.push(+x); if (st.kommentare.length > 9) st.kommentare.shift(); os.flag('netz:kommentar'); os.log(`Beim Kreisblatt kommentiert: „${KOMMENTAR[+x]}“ ${wahl(os, ['Unter dem Wetterbericht.', 'Mit vollem Namen und Adresse.', 'Elf Leute finden das hilfreich.', ''])}`.trim()); }
  },
  koch(st, was, x, os) {
    if (was === 'stern') { st.sterne = Math.max(1, Math.min(5, +x || 1)); os.flag(`koch:stern${st.sterne}`); os.log(st.sterne < 3 ? `Bratfees Rouladen mit ${st.sterne} Stern${st.sterne > 1 ? 'en' : ''} bewertet, ohne sie zu kochen.` : `Bratfees Rouladen ${st.sterne} Sterne gegeben. Gerda darf das nie erfahren.`); }
    else if (was === 'kochs' && KOCHSATZ[+x]) { st.koch.push(`Opa_Heinz: ${KOCHSATZ[+x]}`, wahl(os, ['Bratfee62: Wer hat DICH gefragt?', 'Pfannen-Uwe: Er hat recht!!', 'Moderator: Bitte sachlich bleiben.', 'Bratfee62: *heul*'])); st.koch = st.koch.slice(-8); os.flag('netz:kochstreit'); os.log(`Im Kochforum Streit angefangen: „${KOCHSATZ[+x]}“`); }
    else if (was === 'geheim' && !st.hochgeladen) {
      if (!os.sys.files.some((f) => f.id === 'rouladen')) return meldung(os, 'Topfgucker', 'Die Datei „rouladen_geheim.txt“ wurde nicht gefunden. Glück für Gerda.', 'error');
      st.hochgeladen = true; st.koch.push('Opa_Heinz: rouladen_geheim.txt', 'Bratfee62: GERDA?! Bist du das?'); os.flag('netz:rouladen'); os.sound('tada'); os.log('Gerdas geheimes Rouladenrezept im Internet veröffentlicht. Es war seit 1931 geheim.'); os.notify('Oma Gerda', wahl(os, ['Heinz. Warum ruft mich eine Bratfee an?', 'HEINZ. In die Küche. SOFORT.'])); }
  },
  gewinn(st, was, x, os) {
    if (was === 'abbruch') { st.gewinn = 0; os.flag('netz:gewinnnein'); os.log('Auf eine Million Euro verzichtet und „nein danke“ gedrückt.'); st.popup = Math.floor(os.rand() * POPUPS.length); }
    else if (was === 'ab') {
      if (+x !== st.gewinn) return;
      st.gewinn = (st.gewinn + 1) % 5;
      if (+x === 0) os.log('Im Internet eine Million Euro oder einen Toaster gewonnen.');
      if (+x === 2) os.log('Kontonummer auf supermega-gewinn eingetippt.');
      if (+x === 3) { zahle(os, 49.9); os.flag('netz:gewonnen'); os.flag('geld:weg'); os.sound('tada'); os.log('Toaster-Abo für 49,90 Euro im Monat abgeschlossen. Es kommt nur ein Foto vom Toaster.'); leiste(os); }
    }
  },
  wetter(st, was, x, os) {
    if (was === 'ort' && ORTE[+x]) { st.ort = +x; if (+x === 2) { os.log('Das Wetter in Krauses Garten nachgeschaut. Es ist das gleiche.'); os.flag('wetter:krause'); } }
    else if (was === 'beschwer') { os.flag('wetter:beschwerde'); os.log(wahl(os, ['Sich beim Wetter über das Wetter beschwert.', 'Der Wetterkröte geschrieben, sie solle leiser quaken.'])); }
    else if (was === 'sonne') { zahle(os, 3); os.flag('wetter:sonne'); os.log(`Für 3 Euro Sonne bestellt. Lieferung ${wahl(os, ['Juli', 'unbestimmt', 'nach Mallorca'])}.`); }
  },
  kegel(st, was, x, os) {
    if (was === 'gast' && GRUESSE[+x]) { st.gaeste.push(`Heinz: ${GRUESSE[+x]}`); st.gaeste = st.gaeste.slice(-8); os.flag(`gast:${x}`); os.log(`Ins Gästebuch vom Kegelverein geschrieben: „${GRUESSE[+x]}“`); if (+x === 2) os.notify('Nachbar Krause', 'Ich lese da mit, Heinz.'); }
    else if (was === 'gastleer') { st.gaeste = []; os.flag('gast:leer'); os.log('Das Gästebuch vom Kegelverein gelöscht. Vier Jahre Vereinsgeschichte.'); }
  },
};
function ueberboten(st, i, os) { const g = st.gebote[i]; if (!g || g.zu || !g.ich) return; g.ich = false; g.p += WAREN[i][2]; os.notify('Hammerhaus', `Überboten! ${WAREN[i][0]} steht bei ${geld(g.p)}.`); os.log(`Beim Bieten überboten worden. Verdacht: ${wahl(os, ['Krause', 'Pfarrer Huber', 'Heinz selbst, im anderen Fenster'])}.`); }
function ende(st, i, os) { const g = st.gebote[i]; if (!g || g.zu || !g.ich) return; g.zu = true; zahle(os, g.p); os.flag('netz:ersteigert'); os.flag('geld:weg'); os.sound('tada'); os.notify('Hammerhaus', `3, 2, 1: ${WAREN[i][0]} gehört Ihnen!`); os.log(`Zuschlag! Heinz besitzt jetzt ${WAREN[i][3]}. Kontostand: ${geld(os.sys.money)}.`); }
function kaeufer(st, i, os) {
  if (!st.verkauft.includes(i)) return;
  const v = VERKAUF[i], p = 1 + Math.floor(os.rand() * 9);
  zahle(os, -p); os.flag('netz:verkauft');
  const [wer, satz] = { vase: ['Oma Gerda', 'Oma Gerda hat ihre eigene Vase im Internet zurückgekauft'], zwerg: ['Nachbar Krause', 'Nachbar Krause hat Gartenzwerg Eugen ersteigert'], bowle: ['Tante Hilde', 'Tante Hilde hat den Bowletopf ersteigert'], maeher: ['Nachbar Krause', 'Nachbar Krause hat seinen eigenen Rasenmäher ersteigert'] }[v[2]];
  os.notify('Hammerhaus', `Verkauft an ${wer} für ${geld(p)}!`); os.log(`${satz}, für ${geld(p)}.`);
}
const WARENBILD = WAREN.map((w) => `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#eef3f7"/><path d="${w[4]}" fill="${w[5]}" stroke="#3a342c" stroke-width="2"/></svg>`);
const kroete = (m) => `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#cfe6ee"/>${m}<ellipse cx="50" cy="84" rx="40" ry="7" fill="#7a9a5a"/><path d="M20 80q0-34 30-34t30 34q-30 10-60 0z" fill="#6f9a3a" stroke="#3d5a1c" stroke-width="2"/><circle cx="36" cy="46" r="9" fill="#6f9a3a" stroke="#3d5a1c" stroke-width="2"/><circle cx="64" cy="46" r="9" fill="#6f9a3a" stroke="#3d5a1c" stroke-width="2"/><circle cx="36" cy="45" r="4"/><circle cx="64" cy="45" r="4"/><path d="M32 64q18 12 36 0" fill="none" stroke="#3d5a1c" stroke-width="3"/></svg>`;
const KROETE = { regen: kroete('<path d="M12 10l-5 12M32 8l-5 12M54 12l-5 12M76 8l-5 12M92 14l-5 12M20 28l-4 10M86 34l-4 10" stroke="#3a7fc0" stroke-width="3"/>'), sonne: kroete('<circle cx="78" cy="20" r="13" fill="#ffd23a"/><path d="M78 0v5M98 20h-5M92 6l-4 4M62 8l4 4" stroke="#ffb300" stroke-width="3"/>') };
