// Drucker: gemeinsame Warteschlange in os.sys.druck, Papier, Tinte, Papierstau.
import { programm, box, text, knopf, bild, status, gruppe, balken, rollliste, knoten, meldung } from './_teile.js';
import { FOTOS } from './_bilder.js';
import { wahl } from './_welt.js';

const W = 620, H = 480;
const GERAET = (blatt, stau) => `<svg viewBox="0 0 200 150"><path d="M50 6h96l8 50H42z" fill="#fff" stroke="#667"/><path d="M58 18h80M57 28h84M56 38h86" stroke="#c9d3dc" stroke-width="2"/><path d="M14 54h172l8 16v48H6V70z" fill="#cdd0ca" stroke="#555" stroke-width="2"/><path d="M6 70h188" stroke="#888" stroke-width="2"/><path d="M34 88h132v10H34z" fill="#333"/><circle cx="176" cy="80" r="5" fill="${stau ? '#ff4030' : '#3fdc55'}" stroke="#333"/><path d="M150 77h14v7h-14z" fill="#8a9088"/>${blatt ? '<path d="M44 94h112l12 46H32z" fill="#fff" stroke="#667"/><path d="M56 104h88M54 113h92M52 122h70" stroke="#4a78b0" stroke-width="3"/>' : ''}${stau ? '<path d="M50 90l14 26 12-18 14 30 14-32 12 24 14-28 12 10v-12z" fill="#fff" stroke="#667" stroke-width="2"/>' : ''}</svg>`;
const LEER = GERAET(false, false), VOLL = GERAET(true, false), STAU = GERAET(false, true);

export default programm({
  id: 'drucker', title: 'Druckerfreund 640', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M12 4h24v14H12z" fill="#fff" stroke="#555" stroke-width="2"/><path d="M4 18h40v18H4z" fill="#cdd0ca" stroke="#555" stroke-width="2"/><path d="M12 28h24v16H12z" fill="#fff" stroke="#555" stroke-width="2"/><path d="M16 33h16M16 38h11" stroke="#4a78b0" stroke-width="2"/><circle cx="39" cy="23" r="2" fill="#3d5"/></svg>',
  info: 'Druckerfreund 640. Der Treiber ist von 1996. Der Drucker auch.',
  init: (rand) => ({ papier: 6 + Math.floor(rand() * 8), tinte: 60 + Math.floor(rand() * 40), stau: false, pause: false, gedruckt: 0, geruettelt: 0 }),
  menue: () => ({ Datei: [['Testseite drucken', 'test'], ['Schließen', 'ende']], Extras: [['Druckkopf reinigen', 'reinigen'], ['Drucker anschreien', 'schreien']], Hilfe: [['Info über den Drucker', 'info']] }),
  view(st, os) {
    const q = os.sys.druck, j = q[0];
    const lage = st.stau ? 'PAPIERSTAU!' : !st.papier ? 'Kein Papier mehr' : st.tinte <= 0 ? 'Tinte leer' : st.pause ? 'Angehalten' : j ? 'Druckt … rattert … zieht ein …' : 'Bereit, aber beleidigt';
    const n = [bild(14, 40, 240, 176, st.stau ? STAU : j && !st.pause && st.papier ? VOLL : LEER)];
    if (j?.bild && FOTOS[j.bild] && !st.stau) n.push(bild(84, 158, 100, 54, FOTOS[j.bild], null, 'prg-drucker-blatt'));
    n.push(...gruppe(268, 36, 340, 180, 'Zustand'), text(282, 60, 316, 28, lage, `prg-teile-fett ${st.stau || !st.papier || st.tinte <= 0 ? 'prg-teile-rot' : 'prg-teile-gruen'}`), text(282, 92, 70, 24, 'Tinte'), balken(350, 92, 240, 22, st.tinte / 100), text(282, 122, 300, 24, `Papier: ${st.papier} Blatt, gedruckt: ${st.gedruckt}`), knopf(282, 156, 150, 46, 'Papier nachlegen', 'papier'), knopf(440, 156, 156, 46, 'Neue Tinte', 'tinte'));
    n.push(box(14, 224, W - 28, 28, 'prg-teile-kopf'), text(24, 227, 260, 22, 'Dokument', 'prg-teile-fett'), text(330, 227, 90, 22, 'Seiten', 'prg-teile-fett'));
    n.push(...rollliste(st, 'q', 14, 252, W - 28, 128, 40, q, (e, x, y, w, h, i) => [box(x, y, w, h, 'prg-bank-zeile'), text(x + 10, y + 9, 300, 24, e.name), text(330, y + 9, 90, 24, `${e.fertig}/${e.seiten}`), knopf(424, y + 3, 72, 34, '×99', `kopien:${i}`), knopf(500, y + 3, 72, 34, 'Weg', `weg:${i}`)]));
    if (!q.length) n.push(text(30, 266, 500, 24, 'Keine Aufträge. Der Drucker ruht.', 'prg-teile-grau'));
    n.push(knopf(14, 390, 140, 50, st.pause ? 'Fortsetzen' : 'Anhalten', 'pause'), knopf(160, 390, 146, 50, 'Alles abbrechen', 'leeren', { off: !q.length }), knopf(312, 390, 146, 50, st.stau ? 'Papier rausziehen' : 'Am Papier ziehen', 'ziehen', { cls: st.stau ? 'prg-teile-haupt' : '' }), knopf(464, 390, 142, 50, 'Testseite', 'test'));
    n.push(...status(W, H, [[q.length === 1 ? '1 Auftrag' : `${q.length} Aufträge`, 170], ['Anschluss: LPT1, dahinter Klebeband']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':'); const q = os.sys.druck;
    if (was === 'papier') { st.papier = Math.min(200, st.papier + 25); os.flag('druck:papier'); os.log(wahl(os, ['25 Blatt Papier nachgelegt. Es war Gerdas Briefpapier.', 'Papier nachgelegt, teilweise schon bedruckt.'])); }
    else if (was === 'tinte') { st.tinte = 100; os.flag('druck:tinte'); os.sys.money = Math.round((os.sys.money - 39.99) * 100) / 100; os.log('Neue Tintenpatrone für 39,99 Euro eingesetzt. Die Tinte ist teurer als der Drucker.'); }
    else if (was === 'pause') { st.pause = !st.pause; if (st.pause) os.flag('druck:pause'); os.log(st.pause ? 'Den Drucker angehalten. Er hat trotzdem noch kurz geknurrt.' : 'Den Drucker weitermachen lassen.'); }
    else if (was === 'leeren') { if (!q.length) return; os.log(`${q.length > 1 ? `Alle ${q.length} Druckaufträge` : `Druckauftrag „${q[0].name}“`} abgebrochen.`); os.sys.druck = []; os.flag('druck:abbruch'); }
    else if (was === 'weg') { const j = q[+x]; if (!j) return; q.splice(+x, 1); os.flag('druck:abbruch'); os.log(`Druckauftrag „${j.name}“ aus der Schlange genommen.`); }
    else if (was === 'kopien') { const j = q[+x]; if (!j) return; j.seiten = 99; os.flag('druck:99'); os.log(`„${j.name}“ 99 Mal in Auftrag gegeben. Es sollte einmal sein.`); }
    else if (was === 'test') { if (q.length >= 8) return meldung(os, 'Drucker', 'Die Warteschlange ist voll.', 'error'); q.push({ name: 'Testseite', seiten: 1, fertig: 0, bild: '' }); os.sound('print'); os.flag('druck:test'); os.log('Testseite gedruckt, um zu testen, ob die Testseite geht.'); }
    else if (was === 'ziehen') {
      if (st.stau) { st.stau = false; os.flag('druck:stauweg'); os.sound('ding'); os.log(wahl(os, ['Papierstau beseitigt. Es kam auch ein Rezept von 1999 mit raus.', 'Papierstau gelöst, mit Gerdas Stricknadel.'])); }
      else if (q.length) { st.stau = true; os.sound('error'); os.flag('druck:stau'); os.log('Während des Druckens am Papier gezogen. Jetzt ist Papierstau.'); }
      else { os.flag('druck:gezogen'); os.log('Ein leeres Blatt aus dem Drucker gezogen und abgeheftet.'); st.papier = Math.max(0, st.papier - 1); }
    } else if (was === 'reinigen') { st.tinte = Math.max(0, st.tinte - 40); os.flag('druck:reinigen'); os.log('Druckkopf gereinigt. Dabei die halbe Tinte verbraucht.'); }
    else if (was === 'schreien') { st.stau = !st.stau; os.flag('druck:schreien'); if (st.stau) os.flag('druck:stau'); os.log(`Den Drucker angeschrien. Er ${st.stau ? 'hat jetzt aus Trotz Papierstau' : 'druckt jetzt wieder, aus Angst'}.`); }
  },
  tick(st, os) {
    const j = os.sys.druck[0];
    if (!j || st.pause || st.stau || !st.papier || st.tinte <= 0) return;
    const n = Math.min(j.seiten > 20 ? 6 : 1, st.papier, j.seiten - j.fertig);
    j.fertig += n; st.papier -= n; st.gedruckt += n; st.tinte = Math.max(0, st.tinte - n * 2);
    if (os.rand() < 0.05) { st.stau = true; os.sound('error'); os.flag('druck:stau'); os.log(`Papierstau bei „${j.name}“. ${wahl(os, ['Fach 2 klemmt.', 'Es riecht nach Toast.', 'Der Drucker behauptet, er sei es nicht gewesen.'])}`); return; }
    if (j.fertig >= j.seiten) {
      os.sys.druck.shift(); os.sys.printed.push(j.name); os.sys.printed = os.sys.printed.slice(-20); os.sound('print');
      os.flag('druck:fertig'); if (j.bild) os.flag(`druck:foto:${j.bild}`);
      os.log(j.bild ? `„${j.name}“ gedruckt, ${wahl(os, ['ganzseitig und in Farbe', 'an den Kühlschrank gehängt', 'mit einem grünen Streifen quer durch'])}.` : `„${j.name}“ fertig gedruckt, ${j.seiten} Seite${j.seiten > 1 ? 'n' : ''}.`);
    } else if (!st.papier) { os.flag('druck:papierleer'); os.log('Beim Drucken ging das Papier aus.'); os.sound('error'); }
  },
  missions: [
    { id: 'druck-99', seite: 'boese', text: 'Lass etwas 99 Mal drucken.', level: 2, done: 'druck:99' },
    { id: 'druck-abbruch', seite: 'gut', text: 'Brich einen Druckauftrag ab. Papier sparen!', level: 2, done: 'druck:abbruch' },
    { id: 'druck-stau', seite: 'boese', text: 'Verursache einen Papierstau.', level: 2, done: 'druck:stau' },
    { id: 'druck-schreien', text: 'Schrei den Drucker an.', level: 1, done: 'druck:schreien' },
  ],
});
