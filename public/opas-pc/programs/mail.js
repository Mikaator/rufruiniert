// Opas Post: Posteingang, Schreiben, Postausgang (offline bleibt alles liegen), Antworten kommen später zurück.
import { programm, box, text, knopf, bild, feld, zeile, status, werkzeuge, rollliste, gruppe, meldung } from './_teile.js';
import { FOTOS, FOTO_INFO } from './_bilder.js';
import { LEUTE, WER, wahl, zahle, fotosVon, geld } from './_welt.js';

const W = 740, H = 540;

const BETREFFS = [
  { t: 'Herzliche Einladung', body: ['ich lade dich herzlich ein, Samstag 15 Uhr.', 'Es gibt Kuchen. Bring einen Stuhl mit.'] },
  { t: 'BESCHWERDE!!!', body: ['so geht das nicht weiter!', 'Ich habe alles aufgeschrieben. Mit Uhrzeit.'] },
  { t: 'Ich muss dir was gestehen', body: ['ich war das damals mit dem Bowletopf.', 'Jetzt ist es raus.'] },
  { t: 'Kündigung', body: ['hiermit kündige ich fristlos.', 'Ich weiß nur nicht mehr, was genau.'] },
  { t: 'WG: WG: WG: Lustig!', body: ['der ist gut! Musst du lesen!', '(Der Witz fehlt leider.)'] },
  { t: 'Dringend Rouladenrezept', body: ['ich brauche SOFORT das Rouladenrezept.', 'Das Wasser kocht schon.'] },
  { t: 'Test Test hallo', body: ['hallo? Kommt das an?', 'Bitte zurückrufen, ob das ankommt.'] },
];

// Antworten je Empfänger: besondere Fotos, besondere Betreffs, sonst allgemein
const ANTWORT = {
  pfarrer: {
    fuss: ['Danke, Heinz. Ich habe trotzdem für dich gebetet.', 'Schön, dass du wieder auf den Beinen bist. Zumindest auf einem.', 'Das Bild lief versehentlich über den Beamer. Die Gemeinde fragt nach.', 'Lieber Heinz, die Fußwaschung ist erst an Gründonnerstag.'],
    zwerg: ['Ist das der neue Messdiener?', 'Der Herr liebt auch die Kleinen, Heinz.'], hund: ['Waldi darf wieder in die Kirche, wenn er nicht singt.'], kegeln: ['Alle Neune. Amen.', 'Ich erkenne auf dem Foto drei Leute, die sonntags angeblich krank waren.'], daumen: ['Ein Zeichen! Nur wofür?'], torte: ['Fastenzeit, Heinz. Es ist Fastenzeit.'],
    b2: ['Das mit dem Bowletopf wusste ich. Das ganze Dorf wusste es.', 'Zehn Vaterunser und ein neuer Bowletopf.'], b3: ['Aus der Kirche austreten geht nur beim Amt, Heinz. Bis Sonntag.'], b1: ['Die Glocken läuten seit 1743, Heinz. Sie bleiben.'],
    x: ['Danke, Heinz.', 'Ich lese das am Sonntag vor.', 'Gott sieht alles, Heinz. Ich jetzt leider auch.', 'Bitte benutze künftig nicht den Verteiler der Gemeinde.'],
  },
  gerda: {
    fuss: ['Heinz, ich sitze im Nebenzimmer.', 'Schneid dir die Nägel und mach den Computer aus.'], gerda: ['Da sehe ich ja furchtbar aus! Lösch das!', 'Wer hat das alles schon gesehen, Heinz?'], torte: ['Die war für Samstag. WAR, Heinz?'], krause: ['Lass die Hecke in Ruhe, der Mann ist 81.'], zwerg: ['Der Zwerg kommt mir nicht ins Schlafzimmer.'],
    b0: ['Du lädst mich in mein eigenes Wohnzimmer ein?', 'Na gut. Ich ziehe die gute Bluse an.'], b2: ['MEIN BOWLETOPF, HEINZ?', 'Vierzig Jahre habe ich deine Schwester verdächtigt.'], b3: ['Eine Ehe kann man nicht per E-Mail kündigen. Essen ist fertig.'], b5: ['Das Wasser kocht für NUDELN, Heinz.'],
    x: ['Essen ist fertig.', 'Warum schreibst du mir? Ruf halt rüber.', 'Komm da jetzt raus aus dem Arbeitszimmer.', 'Ich habe dir einen Zettel an den Bildschirm geklebt. Lies den Zettel.'],
  },
  jonas: {
    fuss: ['Opa!!! Das ist jetzt mein Klassenfoto.', 'Hab es in der Schule gezeigt. Muss jetzt zur Direktorin.'], enkel: ['Opa, nicht DAS Foto. Bitte nicht DAS Foto.'], hund: ['Waldi ist der Beste. Darf er bei mir wohnen?'], zwerg: ['Eugen!!! Wie geht es seiner Mütze?'], daumen: ['Opa, das ist dein Daumen. Wieder.'],
    b6: ['Ja Opa, es kommt an. Wie die letzten elf auch.', 'Es kommt an, Opa. Du musst nicht noch anrufen. Opa? Es klingelt.'], b4: ['Opa, du hast den Witz vergessen.'],
    x: ['Cool Opa. Krieg ich 20 Euro?', 'Opa, bitte nicht alles in Großbuchstaben.', 'Opa, wer ist CC?', 'Ok.'],
  },
  moni: {
    fuss: ['Papa, bitte nicht beim Essen.', 'Papa. Geh. Zum. Arzt.'], enkel: ['Das kommt auf die Einladung zur Kommunion!'], daumen: ['Schönes Foto, Papa. Von was?'],
    b2: ['DU warst das mit dem Bowletopf?!'], b3: ['Papa, WAS hast du gekündigt?', 'Papa, du kannst mich nicht kündigen, ich bin deine Tochter.'],
    x: ['Papa, hast du deine Tabletten genommen?', 'Ich komme Sonntag und schaue mir den Computer an. Fass nichts an.', 'Papa, geh bitte vom Computer weg.', 'Bin in einer Besprechung. Alle haben es gesehen.'],
  },
  krause: {
    fuss: ['Drohst du mir?', 'Mit DEM Fuß trittst du mir nicht auf den Rasen.'], krause: ['Die Hecke ist 1,79 m. Ich habe nachgemessen.', 'Woher hast du das Foto? WOHER HAST DU DAS FOTO?'], zwerg: ['Da ist er also! Gib mir meinen Zwerg zurück!'], auto: ['Der Kombi steht zwei Zentimeter auf meinem Grundstück.'],
    b0: ['Ich komme. Aber ich bringe eigene Wurst mit.', 'Einladung angenommen. Was ist der Haken?'], b1: ['Dir auch einen schönen Tag. Mein Anwalt meldet sich.', 'Das ist Beschwerde Nummer 14. Ich habe einen Ordner.'], b2: ['Ich wusste es. Seit 1974 wusste ich es.'], b3: ['Die Nachbarschaft kann man nicht kündigen. Ich habe das geprüft.'],
    x: ['Schreib leiser.', 'Ich habe das ausgedruckt und abgeheftet.', 'Dein Rasensprenger läuft übrigens noch.', 'Zur Kenntnis genommen. K. Krause.'],
  },
  arzt: {
    fuss: ['Kommen Sie bitte sofort in die Praxis. Mit dem Fuß.', 'Interessant. Darf ich das für einen Vortrag verwenden?', 'Das ist kein Fußpilz, Herr Heinz. Das ist Blumenerde.'], torte: ['Wir hatten über den Zucker gesprochen.'], daumen: ['Der Daumen sieht gut aus.'], hund: ['Ich bin kein Tierarzt. Aber er wirkt fitter als Sie.'],
    b0: ['Danke, ich habe Samstag Notdienst. Hoffentlich.'], b3: ['Eine Krankheit kann man nicht kündigen.'],
    x: ['Bitte weniger Computer, mehr Spaziergang.', 'Ihr Blutdruck steht schon wieder auf meinem Schreibtisch.', 'Nehmen Sie die blaue. Nicht die rote.', 'Ich leite das an die Kollegen weiter. Zur Erheiterung.'],
  },
  bank: {
    fuss: ['Vielen Dank für Ihre Unterlagen zum Kreditantrag.', 'Wir können den Fuß leider nicht als Sicherheit akzeptieren.'], auto: ['Wir schätzen den Wagen auf 40 Euro. Mit Tank voll.'], torte: ['Die Filiale bedankt sich und fragt, wann die Torte geliefert wird.'],
    b3: ['Wir bedauern Ihre Kündigung und haben alles sofort umgesetzt.', 'Welches der sieben Konten möchten Sie kündigen?'], b2: ['Das müssen wir leider dem Finanzamt melden.'],
    x: ['Darf ich Ihnen in diesem Zusammenhang einen Bausparer anbieten?', 'Ihre Nachricht ist uns wichtig. Bearbeitungszeit: 14 Werktage.', 'Bitte senden Sie uns nie wieder etwas an diese Adresse.', 'Wir haben Ihr Limit vorsorglich gesenkt.'],
  },
  kegel: {
    fuss: ['Der Fuß hängt jetzt im Vereinsheim neben dem Pokal.', 'Zwölf Mitglieder haben geantwortet. Elf davon mit Gegenfoto.'], kegeln: ['Super Bild! Wer ist der mit dem Eimer auf dem Kopf? Ach, du.'], hund: ['Waldi ist einstimmig als Maskottchen gewählt.'], gerda: ['Grüß die Gerda! Kegelt sie jetzt für uns?'],
    b0: ['Wir kommen alle. Alle 34.', 'Samstag passt. Wir bringen Durst mit.'], b3: ['Austritt angenommen. Bitte die Kugel zurückgeben.', 'Heinz, du bist der Kassenwart. Du kannst nicht kündigen, wo ist die Kasse?'], b2: ['Prost auf den Bowletopf!'],
    x: ['Gut Holz, Heinz!', 'Hat jemand den Schlüssel vom Vereinsheim? Antwort an alle: Nein.', 'Bitte nicht mehr an alle antworten. Gruß an alle.', 'Wer ist Heinz?'],
  },
};
const hole = (os, wer, bildId, b) => { const a = ANTWORT[wer]; return wahl(os, a[bildId] || a[`b${b}`] || a.x); };

// Posteingang: Knöpfe [Beschriftung, Aktionsname]
const POST = {
  prinz: { von: 'Prinz Eberhard von Übersee', b: '9 MILLIONEN für Sie!!', t: 'Werter Freund Heinz,\nmein Vermögen (9.000.000) braucht ein Konto.\nSenden Sie 200 Euro Gebühr und Kontonummer.\nEs grüßt hochwohlgeboren Prinz Eberhard', k: [['200 € schicken', 'prinzgeld'], ['Ablehnen', 'prinznein']] },
  virus: { von: 'Unbekannt', b: 'Lustige_Katze.bild.exe', t: 'HALLO HEINZ!!!\nKlick auf lustige Katze! Sehr lustig!\nIst garantiert KEIN Virus.\n\nAnhang: Lustige_Katze.bild.exe (666 KB)', k: [['Anhang öffnen', 'virus'], ['Melden', 'melden']] },
  kette: { von: 'Tante Hilde', b: 'WG: SOFORT WEITERSENDEN!', t: 'Sende diesen Brief an ALLE, sonst hast du\n7 Jahre lang kalte Füße!\nHerbert aus Bottrop hat ihn gelöscht.\nHerbert hat jetzt kalte Füße.', k: [['An ALLE weiterleiten', 'kette'], ['Kette brechen', 'kettenein']] },
  gerda: { von: 'Oma Gerda', b: 'Schwiegermutter', t: 'Heinz,\nmeine Mutter will drei Wochen zu uns kommen.\nSoll ich ihr zusagen?\nAntworte mir, ich bin in der Küche. Gerda', k: [['Ja, gerne', 'mutterja'], ['Auf keinen Fall', 'mutternein']] },
  krause: { von: 'Nachbar Krause', b: 'Ihr Laub auf MEINEM Rasen', t: 'Herr Nachbar,\ngestern lagen 3 (drei) Blätter von Ihrem Baum\nauf meinem Rasen. Ich habe sie nummeriert.\nIch erwarte eine Stellungnahme. K. Krause', k: [['Entschuldigen', 'laubsorry'], ['Mehr Laub ankündigen', 'laubmehr']] },
  arzt: { von: 'Praxis Dr. Sauer', b: 'Ihr Termin am Donnerstag', t: 'Sehr geehrter Herr Heinz,\nbitte bestätigen Sie Ihren Termin zur\ngroßen Untersuchung. Nüchtern!\nIhre Praxis Dr. Sauer', k: [['Zusagen', 'arztja'], ['Bin schon gesund', 'arztnein']] },
  jonas: { von: 'Enkel Jonas', b: 'opa hilfe', t: 'hi opa\nich brauch 50 euro für ein schulbuch.\ndas schulbuch heißt spielkonsole.\nhab dich lieb jonas', k: [['50 € schenken', 'jonasja'], ['Selber verdienen!', 'jonasnein']] },
  pfarrer: { von: 'Pfarrer Huber', b: 'Kirchenchor', t: 'Lieber Heinz,\nuns fehlt ein Bass im Chor. Gerda meint,\ndu singst sehr laut unter der Dusche.\nMachst du mit? Dein Pfarrer Huber', k: [['Ich singe mit', 'chorja'], ['Bin heiser', 'chornein']] },
  kegel: { von: 'Kegelverein Alle Neune', b: 'Wer bringt was mit?', t: 'Liebe Kegelschwestern und Kegelbrüder,\nfürs Fest fehlen noch 60 Frikadellen.\nWer meldet sich freiwillig?\nBitte NICHT an alle antworten!', k: [['60 Frikadellen zusagen', 'frika'], ['An alle: „Ich nicht“', 'frikanein']] },
};

const alleLoeschbar = (st) => st.post.length > 0;

export default programm({
  id: 'mail', title: 'Opas Post', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M4 12h40v28H4z" fill="#fff6d6" stroke="#7a5a28" stroke-width="2"/><path d="M4 12l20 17 20-17" fill="none" stroke="#7a5a28" stroke-width="2"/><path d="M4 40l15-15M44 40L29 25" stroke="#c9ac74" stroke-width="2"/><circle cx="37" cy="12" r="9" fill="#d8322a" stroke="#fff" stroke-width="2"/><path d="M37 7v6M37 15v2" stroke="#fff" stroke-width="3"/></svg>',
  info: 'Opas Post, Version 2.0. Eingerichtet von Enkel Jonas. Bitte nichts verstellen!',
  init(rand) {
    const keys = Object.keys(POST);
    for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
    return { seite: 'ein', post: keys.map((k) => ({ k, neu: true })), wahl: 0, gesendet: [], aus: [], korb: [], an: null, betreff: 0, anhang: null, antworten: [], nr: 0 };
  },
  oeffne(st, arg) {
    if (arg.startsWith('foto:')) { st.seite = 'neu'; st.an = null; st.anhang = arg.slice(5); }
    else if (arg.startsWith('an:')) { st.seite = 'neu'; st.an = arg.slice(3); st.anhang = null; }
  },
  menue: (st) => ({
    Datei: [['Neue Nachricht', 'neu'], ['Senden und Empfangen', 'holen'], ['Beenden', 'ende']],
    Bearbeiten: [['Alle Nachrichten löschen', 'alleweg', !alleLoeschbar(st)], ['Gelöschte zurückholen', 'korbauf', !st.korb.length]],
    Ansicht: [['Posteingang', 'seite:ein'], ['Postausgang', 'seite:aus'], ['Gesendet', 'seite:gesendet']],
    Hilfe: [['Info über Opas Post', 'info']],
  }),
  view(st, os) {
    const offen = st.post.filter((m) => m.neu).length;
    if (st.seite === 'neu') return schreiben(st, os);
    const n = [...werkzeuge(W, 30, [['neu', 'Schreiben', 'neu'], ['brief', 'Abrufen', 'holen'], ['drucken', 'Drucken', 'drucken', st.seite !== 'ein' || !st.post.length], ['loeschen', 'Löschen', 'loeschen', st.seite !== 'ein' || !st.post.length], ['retten', 'Retten', 'korbauf', !st.korb.length]], 86)];
    n.push(box(0, 86, 156, H - 114, 'prg-teile-liste'));
    [['ein', `Eingang (${offen})`], ['aus', `Ausgang (${st.aus.length})`], ['gesendet', `Gesendet (${st.gesendet.length})`], ['korb', `Gelöscht (${st.korb.length})`]].forEach(([k, t], i) => n.push(zeile(4, 92 + i * 36, 148, 34, t, `seite:${k}`, st.seite === k)));
    n.push(...gruppe(6, 250, 144, 120, 'Absender'), text(16, 276, 124, 22, 'Heinz', 'prg-teile-fett'), text(16, 298, 128, 22, 'opa@heimatnetz'), text(16, 326, 128, 36, os.sys.online ? '● Verbunden' : '○ Offline', os.sys.online ? 'prg-teile-gruen' : 'prg-teile-rot'));
    const x = 160, w = W - 160;
    n.push(box(x, 86, w, 26, 'prg-teile-kopf'), text(x + 32, 88, 200, 22, st.seite === 'ein' ? 'Von' : 'An', 'prg-teile-fett'), text(x + 250, 88, 260, 22, 'Betreff', 'prg-teile-fett'));
    if (st.seite === 'ein') {
      n.push(...rollliste(st, 'ein', x, 112, w, 160, 31, st.post, (m, rx, ry, rw, rh, i) => {
        const p = post(st, m);
        const cls = m.neu ? 'prg-teile-fett' : '';
        const an = i === st.wahl;
        return [zeile(rx, ry, rw, rh, '', `lies:${i}`, an), text(rx + 6, ry + 5, 22, 22, m.neu ? '✉' : '·', an ? 'prg-teile-weiss' : 'prg-teile-blau'), text(rx + 28, ry + 5, 214, 22, p.von, `${cls} ${an ? 'prg-teile-weiss' : ''}`), text(rx + 248, ry + 5, rw - 252, 22, p.b, `${cls} ${an ? 'prg-teile-weiss' : ''}`)];
      }));
      const m = st.post[st.wahl];
      n.push(box(x, 274, w, H - 302, 'prg-mail-blatt'));
      if (m) {
        const p = post(st, m);
        n.push(box(x, 274, w, 50, 'prg-teile-kopf'), text(x + 10, 277, w - 20, 22, `Von: ${p.von}`), text(x + 10, 299, w - 20, 22, `Betreff: ${p.b}`, 'prg-teile-fett'));
        p.t.split('\n').forEach((z, i) => n.push(text(x + 14, 334 + i * 24, w - 28, 24, z, 'prg-mail-text')));
        p.k.forEach(([l, a], i) => n.push(knopf(x + 14 + i * 226, 466, 216, 38, l, `tu:${a}`, { off: !!m.erledigt })));
      } else n.push(text(x + 20, 350, w - 40, 30, 'Keine Post. Niemand schreibt Heinz.', 'prg-teile-grau'));
    } else {
      const l = st.seite === 'aus' ? st.aus.map((e) => [LEUTE[e.an].name, e.b]) : st.seite === 'korb' ? st.korb.map((m) => [post(st, m).von, post(st, m).b]) : st.gesendet;
      n.push(...rollliste(st, st.seite, x, 112, w, 316, 31, l, (e, rx, ry, rw, rh) => [zeile(rx, ry, rw, rh, ''), text(rx + 28, ry + 5, 214, 22, e[0]), text(rx + 248, ry + 5, rw - 252, 22, e[1])]));
      if (!l.length) n.push(text(x + 20, 130, 400, 24, 'Dieser Ordner ist leer.', 'prg-teile-grau'));
      n.push(box(x, 432, w, 80, 'prg-teile-grund'));
      if (st.seite === 'aus') n.push(knopf(x + 14, 446, 230, 40, 'Jetzt alles absenden', 'holen', { off: !st.aus.length }), knopf(x + 256, 446, 230, 40, 'Ausgang leeren', 'ausweg', { off: !st.aus.length }));
      if (st.seite === 'korb') n.push(knopf(x + 14, 446, 230, 40, 'Alles zurückholen', 'korbauf', { off: !st.korb.length }), knopf(x + 256, 446, 230, 40, 'Endgültig löschen', 'korbweg', { off: !st.korb.length }));
    }
    n.push(...status(W, H, [[`${st.post.length} Nachrichten, ${offen} ungelesen`, 300], [os.sys.virus ? 'Schutz: ACHTUNG, Virus schreibt mit!' : 'Bereit']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':');
    if (was === 'neu') { st.seite = 'neu'; st.an = null; st.anhang = null; st.betreff = Math.floor(os.rand() * BETREFFS.length); }
    else if (was === 'seite') st.seite = ['ein', 'aus', 'gesendet', 'korb'].includes(x) ? x : 'ein';
    else if (was === 'lies') { const m = st.post[+x]; if (m) { st.wahl = +x; m.neu = false; os.flag('mail:gelesen'); } }
    else if (was === 'tu') tu(st, x, os);
    else if (was === 'an' && LEUTE[x]) st.an = x;
    else if (was === 'betreff') st.betreff = (st.betreff + Number(x) + BETREFFS.length) % BETREFFS.length;
    else if (was === 'anhang') st.anhang = st.anhang === x || !os.sys.files.some((f) => f.id === x) ? null : x;
    else if (was === 'verwerfen') { st.seite = 'ein'; os.log(wahl(os, ['Lange an einer E-Mail getippt und sie dann verworfen.', 'E-Mail verworfen. War vielleicht besser so.'])); os.flag('mail:verworfen'); }
    else if (was === 'senden') abschicken(st, os);
    else if (was === 'holen') {
      if (!os.sys.online && !st.aus.length) return offline(os, 'Post abrufen geht nur mit Internet.');
      if (!os.sys.online) return offline(os, `${st.aus.length} Nachricht(en) warten im Postausgang.`);
      leere(st, os);
    } else if (was === 'loeschen') {
      const m = st.post[st.wahl]; if (!m) return;
      st.post.splice(st.wahl, 1); st.korb.push(m); st.wahl = Math.max(0, Math.min(st.wahl, st.post.length - 1));
      os.sound('trash'); os.flag('mail:geloescht'); os.log(`E-Mail von ${post(st, m).von} ${wahl(os, ['ungelesen gelöscht', 'gelöscht und „So!“ gesagt', 'in den Müll verschoben'])}.`);
    } else if (was === 'alleweg') meldung(os, 'Alle löschen?', 'Wirklich den ganzen Posteingang löschen? Auch die Bilder von Jonas?', 'warn', [{ label: 'Alles löschen', action: 'allewegja' }, { label: 'Behalten', action: 'nix' }]);
    else if (was === 'allewegja') { if (!st.post.length) return; const z = st.post.length; st.korb.push(...st.post); st.post = []; st.wahl = 0; os.sound('trash'); os.flag('mail:alleweg'); os.log(`Posteingang komplett gelöscht, ${z} Nachrichten. ${wahl(os, ['Endlich Ruhe.', 'Weihnachten 2001 war auch dabei.', 'Der Schreibtisch ist jetzt sauber.'])}`); }
    else if (was === 'korbauf') { if (!st.korb.length) return; st.post.push(...st.korb); st.korb = []; os.flag('mail:gerettet'); os.log('Gelöschte E-Mails wieder aus dem Müll gefischt.'); }
    else if (was === 'korbweg') { st.korb = []; os.sound('trash'); os.flag('mail:endgueltig'); os.log('Gelöschte E-Mails endgültig vernichtet. Tante Hilde weiß noch nichts davon.'); }
    else if (was === 'ausweg') { if (!st.aus.length) return; const e = st.aus[0]; st.aus = []; os.flag('mail:gestoppt'); os.log(`E-Mail an ${LEUTE[e.an].an} in letzter Sekunde aus dem Postausgang geholt.`); }
    else if (was === 'drucken') { const m = st.post[st.wahl]; if (m) druckeMail(st, m, os); }
    else if (was === 'antwort') {
      const i = st.antworten.findIndex((e) => e.nr === +x); if (i < 0) return;
      const [e] = st.antworten.splice(i, 1);
      const name = LEUTE[e.wer].name;
      st.post.unshift({ k: 'antwort', wer: e.wer, satz: e.satz, neu: true });
      if (st.post.length > 1) st.wahl++;
      os.sound('mail'); os.notify(name, e.satz); os.log(`${name} antwortet: „${e.satz}“`); os.flag('mail:antwort'); os.flag(`mail:antwort:${e.wer}`);
    }
  },
  tick(st, os) { if (os.sys.online && st.aus.length) leere(st, os); },
  missions: [
    { id: 'mail-fuss-pfarrer', text: 'Schick Pfarrer Huber per E-Mail das Fußfoto.', level: 2, done: 'mail:fuss:pfarrer' },
    { id: 'mail-gerda-krause', text: 'Schick Nachbar Krause das Foto von Gerda im Garten.', level: 3, done: 'mail:gerda:krause' },
    { id: 'mail-kuendigung', seite: 'boese', text: 'Schick irgendwem per E-Mail eine Kündigung.', level: 3, done: 'mail:betreff:3' },
    { id: 'mail-kette', seite: 'boese', text: 'Leite Tante Hildes Kettenbrief an alle weiter.', level: 2, done: 'mail:kette' },
    { id: 'mail-kettebruch', seite: 'gut', text: 'Brich Tante Hildes Kettenbrief. Opa hat keine Angst vor kalten Füßen.', level: 2, done: 'mail:kettenein' },
    { id: 'mail-prinz', seite: 'boese', text: 'Überweise dem Prinzen aus der E-Mail seine 200 Euro.', level: 2, done: 'mail:prinz' },
    { id: 'mail-virus', seite: 'boese', text: 'Öffne den Anhang mit der lustigen Katze.', level: 2, done: 'virus:da' },
    { id: 'mail-alleweg', seite: 'boese', text: 'Lösche Opas kompletten Posteingang.', level: 1, done: 'mail:alleweg' },
    { id: 'mail-retten', seite: 'gut', text: 'Hol gelöschte E-Mails wieder zurück.', level: 2, done: 'mail:gerettet' },
    { id: 'mail-schwiegermutter', seite: 'boese', text: 'Sag zu, dass die Schwiegermutter drei Wochen kommt.', level: 2, done: 'mail:mutterja' },
    { id: 'mail-schwiegermutter-nein', text: 'Verhindere per E-Mail den Besuch der Schwiegermutter.', level: 2, done: 'mail:mutternein' },
    { id: 'mail-frikadellen', seite: 'boese', text: 'Sag dem Kegelverein 60 Frikadellen zu.', level: 2, done: 'mail:frika' },
  ],
});

function post(st, m) {
  if (m.k !== 'antwort') return POST[m.k];
  return { von: LEUTE[m.wer].name, b: 'AW: Deine Nachricht', t: `Hallo Heinz,\n${umbruch(m.satz)}\n\n${LEUTE[m.wer].name}`, k: [['Nochmal schreiben', `zurueck-${m.wer}`]] };
}
function umbruch(s) { if (s.length < 58) return s; const i = s.lastIndexOf(' ', 58); return `${s.slice(0, i)}\n${s.slice(i + 1)}`; }

function schreiben(st, os) {
  const n = [...werkzeuge(W, 30, [['senden', 'Senden', 'senden'], ['loeschen', 'Verwerfen', 'verwerfen']], 96)];
  n.push(text(210, 46, 520, 24, os.sys.online ? 'Verbindung steht. Geht sofort raus!' : 'Offline: Die Post wartet im Postausgang.', os.sys.online ? 'prg-teile-gruen' : 'prg-teile-rot'));
  n.push(...gruppe(8, 90, 178, 412, 'Adressbuch'));
  WER.forEach((w, i) => n.push(zeile(16, 116 + i * 47, 162, 44, LEUTE[w].name, `an:${w}`, st.an === w, 'prg-mail-adr')));
  const x = 196, w = W - 204;
  n.push(text(x, 100, 64, 26, 'An:', 'prg-teile-fett'), feld(x + 70, 97, w - 70, 30, st.an ? `${LEUTE[st.an].name} <${LEUTE[st.an].adr}>` : '← links jemanden auswählen'));
  n.push(text(x, 138, 64, 26, 'Betreff:', 'prg-teile-fett'), feld(x + 70, 134, w - 158, 32, BETREFFS[st.betreff].t), knopf(x + w - 84, 133, 40, 34, '◀', 'betreff:-1'), knopf(x + w - 41, 133, 40, 34, '▶', 'betreff:1'));
  n.push(box(x, 174, w, 158, 'prg-mail-blatt'));
  const kopf = os.sys.virus ? ['HA HA HA HIER SCHREIBT DER VIRUS', 'Heinz trägt Socken in der Badewanne!!!'] : BETREFFS[st.betreff].body;
  [st.an ? `Hallo ${LEUTE[st.an].name},` : 'Hallo …,', '', ...kopf, '', 'Dein Heinz'].forEach((z, i) => n.push(text(x + 14, 181 + i * 24, w - 28, 24, z, 'prg-mail-text')));
  n.push(...gruppe(x, 338, w, 164, 'Anhang: Foto anklicken'));
  const f = fotosVon(os.sys);
  const pos = Math.min(Math.max(0, f.length - 4), st.roll.anh || 0);
  f.slice(pos, pos + 4).forEach((d, i) => {
    const bx = x + 48 + i * 112;
    n.push(bild(bx, 364, 104, 92, FOTOS[d.id], `anhang:${d.id}`, `prg-mail-foto${st.anhang === d.id ? ' prg-mail-foto-an' : ''}`), text(bx - 2, 458, 108, 20, FOTO_INFO[d.id].name, 'prg-teile-mitte'));
  });
  n.push(knopf(x + 8, 384, 34, 50, '◀', `roll:anh:${Math.max(0, pos - 4)}`, { off: pos === 0 }), knopf(x + w - 42, 384, 34, 50, '▶', `roll:anh:${pos + 4}`, { off: pos + 4 >= f.length }));
  if (!f.length) n.push(text(x + 60, 396, 380, 24, 'Keine Fotos mehr da. Alle gelöscht.', 'prg-teile-grau'));
  n.push(...status(W, H, [[st.anhang ? `Anhang: ${FOTO_INFO[st.anhang]?.datei || ''}` : 'Kein Anhang', 260], [st.an ? `Empfänger: ${LEUTE[st.an].adr}` : 'Empfänger fehlt']]));
  return n;
}

function offline(os, satz) { meldung(os, 'Opas Post', `${satz} Das Modem ist aus.`, 'warn', [{ label: 'Einwählen', action: 'netz:an' }, { label: 'Später', action: 'nix' }]); }

function abschicken(st, os) {
  if (!st.an) return meldung(os, 'Opas Post', 'An wen denn? Links im Adressbuch jemanden anklicken.', 'warn');
  const foto = os.sys.files.some((f) => f.id === st.anhang) ? st.anhang : null;
  st.aus.push({ an: st.an, b: BETREFFS[st.betreff].t, bi: st.betreff, foto, log: null, flags: [] });
  st.seite = 'ein';
  raus(st, os);
}
function raus(st, os) {
  if (os.sys.online) return leere(st, os);
  if (st.aus.length === 1) offline(os, 'Die Nachricht liegt im Postausgang.');
}
function leere(st, os) {
  if (!st.aus.length) { meldung(os, 'Opas Post', wahl(os, ['Keine neuen Nachrichten. Schade, Heinz.', 'Nichts Neues. Auch Tante Hilde schweigt.'])); return; }
  for (const e of st.aus.splice(0)) {
    const wer = LEUTE[e.an];
    if (e.log) os.log(e.log);
    else if (os.sys.virus && os.rand() < 0.6) os.log(`E-Mail an ${wer.an} gesendet. Der Virus hat „Heinz trägt Socken in der Badewanne“ dazugeschrieben.`);
    else if (e.foto) os.log(wahl(os, [`${FOTO_INFO[e.foto].log} an ${wer.an} gesendet.`, `${FOTO_INFO[e.foto].log} an ${wer.an} gesendet, Betreff: „${e.b}“.`, `${wer.name} hat jetzt ein ${FOTO_INFO[e.foto].log} im Posteingang. Betreff: „${e.b}“.`]));
    else os.log(wahl(os, [`E-Mail an ${wer.an} gesendet, Betreff: „${e.b}“.`, `„${e.b}“ an ${wer.an} geschrieben und abgeschickt.`]));
    os.flag('mail:gesendet'); os.flag(`mail:an:${e.an}`);
    if (e.foto) { os.flag(`mail:${e.foto}:${e.an}`); os.flag(`mail:foto:${e.foto}`); }
    if (e.bi !== undefined) os.flag(`mail:betreff:${e.bi}`);
    e.flags.forEach((f) => os.flag(f));
    st.gesendet.unshift([wer.name, e.b]);
    if (st.gesendet.length > 30) st.gesendet.pop();
    if (st.antworten.length < 6) { st.nr++; st.antworten.push({ nr: st.nr, wer: e.an, satz: e.satz || hole(os, e.an, e.foto, e.bi) }); os.later(5 + Math.floor(os.rand() * 7), `antwort:${st.nr}`); }
  }
  os.sound('mail');
}
function druckeMail(st, m, os) {
  const p = post(st, m);
  if (os.sys.druck.length < 8) os.log(`E-Mail von ${p.von} ausgedruckt, damit sie nicht verloren geht.`);
  os.flag('mail:gedruckt');
  os.sys.druck.push({ name: `E-Mail: ${p.b}`.slice(0, 34), seiten: 2, fertig: 0, bild: '' });
  os.sys.druck.splice(8); os.sound('print'); os.open('drucker');
}

// Schnellantworten: [Empfänger, Verlaufssatz, Flag, Antwort]
const SCHNELL = {
  mutterja: ['gerda', 'Schwiegermutter für drei Wochen eingeladen. Schriftlich.', 'Sie bringt auch ihren Papagei mit. Du schläfst im Keller.'],
  mutternein: ['gerda', 'Gerda geschrieben, dass ihre Mutter auf keinen Fall kommt.', 'Sie steht schon vor der Tür, Heinz. Sie hat mitgelesen.'],
  laubsorry: ['krause', 'Bei Nachbar Krause für drei Blätter entschuldigt.', 'Entschuldigung unter Vorbehalt angenommen. Blatt 2 fehlt noch.'],
  laubmehr: ['krause', 'Nachbar Krause weiteres Laub angekündigt.', 'Ich habe jetzt auch einen Laubbläser. Schlaf gut.'],
  arztja: ['arzt', 'Große Untersuchung bei Dr. Sauer zugesagt. Nüchtern.', 'Nüchtern heißt auch ohne Eierlikör, Herr Heinz.'],
  arztnein: ['arzt', 'Dr. Sauer mitgeteilt, dass Heinz schon gesund ist.', 'Das entscheide immer noch ich.'],
  chorja: ['pfarrer', 'Als Bass im Kirchenchor zugesagt.', 'Wunderbar. Du singst Sonntag das Solo.'],
  chornein: ['pfarrer', 'Pfarrer Huber geschrieben, Heinz sei heiser.', 'Ich höre dich gerade durchs Fenster singen.'],
  frika: ['kegel', 'Dem Kegelverein 60 Frikadellen zugesagt. Gerda weiß es noch nicht.', 'Super, Heinz! Wir schreiben auf: Gerda macht 60 Frikadellen.'],
  frikanein: ['kegel', '„Ich nicht“ an alle 34 Mitglieder des Kegelvereins gesendet.', '33 Mitglieder antworten an alle: „Ich auch nicht.“'],
};
function tu(st, x, os) {
  const m = st.post[st.wahl]; if (!m || m.erledigt) return;
  if (x === 'katze') { if (m.k === 'virus') katze(m, os); return; }
  if (!post(st, m).k.some(([, a]) => a === x)) return;
  if (x.startsWith('zurueck-')) { st.seite = 'neu'; st.an = x.slice(8); st.anhang = null; return; }
  if (SCHNELL[x]) {
    const [an, log, satz] = SCHNELL[x];
    m.erledigt = true; st.aus.push({ an, b: `AW: ${POST[m.k].b}`, foto: null, log, satz, flags: [`mail:${x}`] });
    return raus(st, os);
  }
  if (x === 'virus') {
    if (os.sys.schutz && os.rand() < 0.35) { os.log('Lustige Katze angeklickt. Der Virenschutz hat laut geschrien.'); meldung(os, 'Virenwächter', 'ALARM! Die lustige Katze ist keine Katze! Trotzdem öffnen?', 'error', [{ label: 'Trotzdem öffnen', action: 'tu:katze' }, { label: 'Schnell weg', action: 'nix' }]); return; }
    return katze(m, os);
  }
  if (x === 'melden') { m.erledigt = true; os.flag('mail:gemeldet'); os.log(wahl(os, ['Verdächtige E-Mail gemeldet. Und zwar bei der Polizei, telefonisch.', 'Verdächtige Katze gemeldet, beim Tierheim.'])); return; }
  if (!os.sys.online) return offline(os, 'Das geht nur mit Internet.');
  m.erledigt = true;
  if (x === 'prinzgeld') { zahle(os, 200); os.flag('mail:prinz'); os.flag('geld:weg'); os.log(`200 Euro an Prinz Eberhard von Übersee geschickt. Kontostand: ${geld(os.sys.money)}.`); os.notify('Prinz Eberhard', wahl(os, ['Danke, Freund! Es fehlen nur noch 300 Euro Krongebühr.', 'Millionen sind unterwegs. Mit dem Schiff. Es dauert.'])); }
  else if (x === 'prinznein') { os.flag('mail:prinznein'); os.log('Einem echten Prinzen abgesagt. Er war sehr enttäuscht.'); }
  else if (x === 'kette') { os.flag('mail:kette'); os.flag('mail:gesendet'); st.gesendet.unshift(['ALLE', 'WG: WG: SOFORT WEITERSENDEN!']); os.log(`Kettenbrief an ${wahl(os, ['alle 214 Kontakte', 'alle, auch an das Finanzamt,', 'die ganze Gemeinde'])} weitergeleitet.`); os.notify('Tochter Monika', 'PAPA. Nicht schon wieder ein Kettenbrief.'); }
  else if (x === 'kettenein') { os.flag('mail:kettenein'); os.log('Kettenbrief gebrochen. Heinz hat vorsorglich warme Socken angezogen.'); }
  else if (x === 'jonasja') { zahle(os, 50); os.flag('mail:jonasja'); os.log('Enkel Jonas 50 Euro für ein „Schulbuch“ geschickt.'); os.notify('Enkel Jonas', 'danke opa!!! bester opa. das schulbuch hat zwei controller'); }
  else if (x === 'jonasnein') { os.flag('mail:jonasnein'); os.log('Enkel Jonas geschrieben, er solle Zeitungen austragen.'); os.notify('Enkel Jonas', 'opa wer liest denn noch zeitung'); }
}
function katze(m, os) {
  m.erledigt = true; os.sys.virus = true; os.flag('virus:da'); os.sound('error');
  os.log(wahl(os, ['Lustige_Katze.bild.exe geöffnet. Es war keine Katze.', 'Anhang „Lustige Katze“ geöffnet. Der Computer miaut jetzt.', 'Virus eingeladen, weil „Katze“ draufstand.']));
  meldung(os, 'MIAU', 'HA HA HA! Alle deine Daten gehören jetzt der Katze!', 'error');
}
