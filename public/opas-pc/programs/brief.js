// Schreibstube: Brief aus Bausteinen, Schriftart und Größe, dazu Radi, der tanzende Radiergummi.
import { programm, box, text, knopf, bild, status, werkzeuge, knoten, zeile, gruppe, meldung } from './_teile.js';
import { wahl, drucke } from './_welt.js';

const W = 820, H = 600;
const TEIL = {
  anrede: [['Lieber Nachbar Krause,', 'krause', 'Nachbar Krause'], ['Meine geliebte Gerda,', 'gerda', 'Gerda'], ['Hochwürden Huber,', 'pfarrer', 'Pfarrer Huber'], ['Sehr geehrtes Finanzamt,', 'amt', 'das Finanzamt'], ['Liebe Kegelbrüder,', 'kegel', 'die Kegelbrüder'], ['An den, der meine Leiter hat!', 'leiter', 'den Leiterdieb']],
  satz1: ['deine Hecke ist eine Zumutung.', 'du bist die Sonne meiner Terrasse.', 'ich weiß, was du letzten Dienstag getan hast.', 'hiermit trete ich feierlich aus.', 'es tut mir alles sehr leid.', 'ich habe die Wurst gezählt. Es fehlt eine.'],
  satz2: ['Bitte sende umgehend 40 Euro.', 'Lass uns gemeinsam Eierlikör trinken.', 'Mein Dackel ist Zeuge.', 'Ich erwarte dich um 5 Uhr früh.', 'Davon darf Gerda nie erfahren.', 'Alles Weitere regelt mein Anwalt (Jonas, 9).'],
  gruss: ['Mit freundlichen Grüßen, Heinz', 'Hochachtungsvoll und beleidigt, Heinz', 'Bussi, dein Heinzelmann', 'Gut Holz!', 'Gezeichnet: ein besorgter Bürger'],
};
const NAME = { anrede: 'Anrede', satz1: 'Erster Satz', satz2: 'Zweiter Satz', gruss: 'Gruß' };
const SCHRIFT = [['Amtlich', 'amt'], ['Schnörkel', 'schnoerkel'], ['Comic', 'comic'], ['Tippse', 'maschine']];
const VORLAGE = { liebe: [1, 1, 1, 2], hecke: [0, 0, 5, 1], amt: [3, 4, 2, 0], drohung: [5, 2, 3, 4] };
const RADI = '<svg viewBox="0 0 90 110"><g class="r"><path d="M22 72l-6 22-8 3M64 72l8 22 8 3" fill="none" stroke="#333" stroke-width="4" stroke-linecap="round"/><path d="M18 48L4 34M70 46l14-16" stroke="#333" stroke-width="4" stroke-linecap="round"/><circle cx="4" cy="33" r="4" fill="#fff" stroke="#333"/><circle cx="85" cy="29" r="4" fill="#fff" stroke="#333"/><path d="M18 16l48-6 8 58-50 8z" fill="#ff8fa8" stroke="#7a2a3e" stroke-width="3"/><path d="M22 46l50-7 4 29-50 8z" fill="#3f72c4" stroke="#1d3a70" stroke-width="3"/><circle cx="36" cy="30" r="8" fill="#fff" stroke="#333" stroke-width="2"/><circle cx="56" cy="27" r="8" fill="#fff" stroke="#333" stroke-width="2"/><circle cx="38" cy="31" r="3"/><circle cx="55" cy="29" r="3"/><path d="M38 46q12 8 20-4" fill="none" stroke="#fff" stroke-width="3"/><path d="M27 18q8-5 14 0M50 14q8-4 13 1" fill="none" stroke="#7a2a3e" stroke-width="3"/></g></svg>';
const SPRUCH = ['Sie schreiben einen Brief!|Soll ich ihn ausradieren?', 'Tipp: Briefe werden besser,|wenn man sie nicht schickt.', 'Ich tanze, bis Sie|„Speichern“ gedrückt haben.', 'Wussten Sie? Ein Dackel|kann nicht unterschreiben.', 'Sie wirken unsicher.|Ich bin es auch.', 'Möchten Sie mehr „Bussi“|im Text?'];

export default programm({
  id: 'brief', title: 'Schreibstube', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M8 4h26l8 8v32H8z" fill="#fff" stroke="#3a5a8a" stroke-width="2"/><path d="M34 4v8h8" fill="#cfe0f5" stroke="#3a5a8a" stroke-width="2"/><path d="M13 18h22M13 24h22M13 30h14" stroke="#8aa4c8" stroke-width="2"/><path d="M42 22L26 40l-6 3 2-6 16-18z" fill="#f2b632" stroke="#7a5a10" stroke-width="2"/></svg>',
  info: 'Schreibstube 97. Mit Radi, Ihrem fröhlichen Schreibhelfer. Abschalten auf eigene Gefahr.',
  init: (rand) => { const z = (k) => Math.floor(rand() * TEIL[k].length); return { t: { anrede: z('anrede'), satz1: z('satz1'), satz2: z('satz2'), gruss: z('gruss') }, offen: 'satz1', schrift: 0, gross: false, radi: 'da', tanz: 0, spruch: Math.floor(rand() * SPRUCH.length), gespeichert: false }; },
  menue: (st) => ({ Datei: [['Speichern', 'speichern'], ['Drucken', 'drucken'], ['In den Briefkasten werfen', 'post'], ['Zerreißen', 'zerreissen'], ['Beenden', 'ende']], Einfügen: [['Vorlage: Liebesbrief', 'vorlage:liebe'], ['Vorlage: Heckenkrieg', 'vorlage:hecke'], ['Vorlage: Finanzamt', 'vorlage:amt'], ['Vorlage: Leiterdieb', 'vorlage:drohung']], Extras: [['Radi rufen', 'radi', st.radi === 'da'], ['Radi abschalten', 'radiweg', st.radi !== 'da']], Hilfe: [['Info über Schreibstube', 'info']] }),
  view(st, os) {
    const n = [...werkzeuge(W, 30, [['speichern', 'Speichern', 'speichern'], ['drucken', 'Drucken', 'drucken'], ['senden', 'Einwerfen', 'post'], ['loeschen', 'Zerreißen', 'zerreissen'], ['herz', 'Liebe', 'vorlage:liebe'], ['stopp', 'Streit', 'vorlage:hecke']], 92)];
    n.push(text(562, 46, 76, 24, 'Größe:'), knopf(630, 38, 180, 40, st.gross ? 'RIESIG' : 'Normal', 'gross', { cls: st.gross ? 'prg-teile-gedrueckt' : '' }));
    SCHRIFT.forEach((s, i) => n.push(knopf(8 + i * 132, 92, 128, 34, s[0], `schrift:${i}`, { cls: `prg-brief-${s[1]}${st.schrift === i ? ' prg-teile-gedrueckt' : ''}` })));
    n.push(box(0, 130, 530, H - 158, 'prg-brief-tisch'), box(18, 140, 494, H - 178, 'prg-brief-blatt'), text(300, 150, 200, 24, 'Heckenweg 5, Dienstag', 'prg-teile-rechts prg-teile-grau'));
    const sc = `prg-brief-${SCHRIFT[st.schrift][1]}${st.gross ? ' prg-brief-gross' : ''}`;
    const T = os.sys.virus ? { anrede: 'MIAU,', satz1: 'miau miau miau MIAU miau.', satz2: 'Miau. Miau miau 40 Mäuse.', gruss: 'Miau, die Katze' } : { anrede: TEIL.anrede[st.t.anrede][0], satz1: TEIL.satz1[st.t.satz1], satz2: TEIL.satz2[st.t.satz2], gruss: TEIL.gruss[st.t.gruss] };
    Object.keys(NAME).forEach((k, i) => n.push(knoten('text', 28, 190 + i * 84, 474, 76, { text: T[k], action: `teil:${k}`, cls: `prg-teile-t prg-brief-absatz ${sc}${st.offen === k ? ' prg-brief-offen' : ''}` })));
    n.push(...gruppe(540, 92, 272, 288, `${NAME[st.offen]} aussuchen`));
    const l = TEIL[st.offen].map((e) => (Array.isArray(e) ? e[0] : e));
    l.forEach((e, i) => n.push(zeile(548, 116 + i * 43, 256, 41, e, `nimm:${i}`, st.t[st.offen] === i, 'prg-brief-wahl')));
    if (st.radi === 'da') { const [a, b] = SPRUCH[st.spruch].split('|'); n.push(box(542, 390, 268, 70, 'prg-brief-blase'), text(552, 397, 250, 24, a), text(552, 422, 250, 24, b), knoten('art', 550, 462, 90, 104, { html: RADI, action: 'tanz', cls: `prg-teile-bild ${st.tanz > 0 ? 'prg-brief-tanz' : 'prg-brief-wipp'}` }), knopf(650, 470, 160, 40, st.tanz > 0 ? 'Schneller, Radi!' : 'Tanz, Radi!', 'tanz'), knopf(650, 516, 160, 40, 'Geh weg!', 'radiweg')); }
    else n.push(knopf(650, 516, 160, 40, 'Radi rufen', 'radi'), text(548, 470, 260, 24, 'Es ist sehr still hier.', 'prg-teile-grau'));
    n.push(...status(W, H, [['Seite 1 von 1', 120], [st.gespeichert ? 'Gespeichert' : 'Nicht gespeichert!', 160], [`Schrift: ${SCHRIFT[st.schrift][0]}${st.gross ? ', riesig' : ''}. Absatz anklicken zum Ändern.`]]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':'), an = TEIL.anrede[st.t.anrede], s1 = TEIL.satz1[st.t.satz1], s2 = TEIL.satz2[st.t.satz2];
    if (was === 'schrift' || was === 'gross') { if (was === 'gross') st.gross = !st.gross; else st.schrift = SCHRIFT[+x] ? +x : 0; if (st.gross) os.flag('brief:gross'); if (st.schrift === 2) { os.flag('brief:comic'); if (was === 'schrift') os.log('Einen ernsten Brief in lustiger Comic-Schrift gesetzt.'); if (st.gross) { os.flag('brief:comicriesig'); os.log('Den Brief in riesiger Comic-Schrift gesetzt. Man kann ihn vom Garten aus lesen.'); } } }
    else if (was === 'teil' && NAME[x]) st.offen = x;
    else if (was === 'nimm') { if (TEIL[st.offen][+x]) { st.t[st.offen] = +x; st.gespeichert = false; } }
    else if (was === 'vorlage' && VORLAGE[x]) { [st.t.anrede, st.t.satz1, st.t.satz2, st.t.gruss] = VORLAGE[x]; st.gespeichert = false; os.flag(`brief:vorlage:${x}`); }
    else if (was === 'speichern') { st.gespeichert = true; os.flag('brief:gespeichert'); os.sound('ding'); if (os.sys.files.length < 48) os.sys.files.push({ id: `brief${os.sys.files.length}_${Math.floor(os.rand() * 1e6)}`, name: `brief_an_${an[1]}.txt`, typ: 'brief', ordner: 'briefe', kb: 4 }); os.log(`Brief an ${an[2]} gespeichert. Wo, weiß keiner.`); }
    else if (was === 'drucken') { os.flag('brief:gedruckt'); os.flag(`brief:druck:${an[1]}`); os.log(`Brief gedruckt: „${an[0]} ${s1}“`); drucke(os, `Brief an ${an[2]}`.slice(0, 32), 1); }
    else if (was === 'post') {
      os.flag('brief:post'); os.flag(`brief:an:${an[1]}`); os.flag(`brief:${an[1]}:${st.t.satz1}`); st.gespeichert = false; os.sound('mail');
      if (st.t.satz1 === 1) os.flag('brief:liebe'); if (st.t.satz1 === 1 && an[1] === 'krause') os.flag('brief:liebekrause');
      os.log(os.sys.virus ? `Brief an ${an[2]} eingeworfen. Er besteht nur aus dem Wort „Miau“.` : `Brief an ${an[2]} eingeworfen: „${s1[0].toUpperCase()}${s1.slice(1)} ${s2}“`);
      const R = { krause: ['Ich habe den Brief gerahmt. Als Beweis.', 'Heinz. Meinst du das ernst?'], gerda: ['Heinz, der Briefkasten ist zwei Meter von mir weg.', 'Ach Heinz. Komm essen.'], pfarrer: ['Ich nehme das in die Predigt auf.', 'Heinz, wir müssen reden. Bring Kuchen mit.'], amt: ['Ihr Schreiben wurde in dreifacher Ausfertigung nicht verstanden.', 'Bitte füllen Sie Formular 7b aus.'], kegel: ['Heinz, wer hat dir das diktiert?', 'Wir lesen es am Stammtisch vor.'], leiter: ['Es war deine eigene Garage, Heinz.', 'Die Leiter lehnt an deinem Haus. Gruß, K. Krause'] }[an[1]];
      os.notify(`Antwort: ${an[2]}`, wahl(os, R));
    } else if (was === 'zerreissen') { Object.assign(st.t, { anrede: 0, satz1: Math.floor(os.rand() * 6), satz2: Math.floor(os.rand() * 6), gruss: 0 }); os.sound('trash'); os.flag('brief:zerrissen'); os.log(`Den Brief an ${an[2]} zerrissen, ${wahl(os, ['am Bildschirm, mit viel Mühe', 'und einen neuen angefangen', 'bevor Schlimmeres passiert'])}.`); }
    else if (was === 'tanz') { st.tanz = 12; st.spruch = (st.spruch + 1) % SPRUCH.length; os.flag('radi:tanz'); os.log(wahl(os, ['Mit dem Radiergummi getanzt.', 'Radi, den Schreibhelfer, zum Tanzen gezwungen.', 'Einen Radiergummi angefeuert.'])); }
    else if (was === 'radiweg') { if (st.radi !== 'da') return; st.radi = 'weg'; st.tanz = 0; os.flag('radi:weg'); os.log(wahl(os, ['Radi, den Schreibhelfer, weggeschickt. Er hat noch einmal gewunken.', 'Den tanzenden Radiergummi endlich abgeschaltet.'])); os.later(14, 'comeback'); }
    else if (was === 'comeback') { if (st.radi === 'da') return; st.radi = 'da'; os.log('Radi, der Radiergummi, ist von selbst zurückgekommen.'); }
    else if (was === 'radi') { st.radi = 'da'; os.flag('radi:da'); os.log('Radi zurückgeholt. Es war zu still.'); }
  },
  tick(st) { if (st.tanz > 0) st.tanz--; },
  missions: [
    { id: 'brief-liebekrause', text: 'Wirf einen Liebesbrief („Sonne meiner Terrasse“) an Nachbar Krause ein.', level: 3, done: 'brief:liebekrause' },
    { id: 'brief-amt', text: 'Schick dem Finanzamt einen Brief.', level: 2, done: 'brief:an:amt' },
    { id: 'brief-gerda', seite: 'gut', text: 'Wirf einen Brief an Gerda ein.', level: 2, done: 'brief:an:gerda' },
    { id: 'brief-tanz', text: 'Lass Radi, den Radiergummi, tanzen.', level: 1, done: 'radi:tanz' },
    { id: 'brief-radiweg', text: 'Schick den nervigen Radiergummi weg.', level: 1, done: 'radi:weg' },
    { id: 'brief-comic', text: 'Stell den Brief auf Comic-Schrift und auf RIESIG.', level: 2, done: 'brief:comicriesig' },
    { id: 'brief-zerreissen', text: 'Zerreiß Opas Brief, bevor er rausgeht.', level: 1, done: 'brief:zerrissen' },
  ],
});
