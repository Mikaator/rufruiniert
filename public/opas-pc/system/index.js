// Kleine Programme, die zu Fenster 2002 selbst gehören. Gleiche Schnittstelle wie die großen Programme.
const text = (x, y, w, h, t, cls = '') => ({ k: 'text', x, y, w, h, text: t, cls });
const knopf = (x, y, w, h, t, action, extra) => ({ k: 'button', x, y, w, h, text: t, action, ...extra });

// ---------- Opas Zettel auf dem Schreibtisch ----------
export const ZETTEL = {
  einkauf: ['Einkaufszettel', ['Milch', 'Kartoffeln, die guten', 'Druckerpatrone (NICHT die blaue)', 'Mausefalle für den Computer', 'Geschenk für Gerda (Hochzeitstag war gestern)']],
  passwoerter: ['PASSWÖRTER geheim', ['Bank: 1234', 'Post: heinz', 'Internet: heinz2', 'Wenn alles nicht geht: heinz3', 'Niemandem zeigen!']],
  kegeln: ['Kegelabend', ['Heinz: 7 Kegel, 4 Bier', 'Herbert: 3 Kegel, 9 Bier', 'Herbert schuldet mir 12 Euro.', 'Herbert hat bei mir auch schon gewonnen, zählt aber nicht.']],
  brief: ['Brief ans Amt (3)', ['Sehr geehrtes Amt,', 'Ihr Schreiben habe ich erhalten und abgeheftet.', 'Ich verstehe es nicht. Bitte schicken Sie es', 'noch einmal, aber mit anderen Wörtern.', 'Hochachtungsvoll, Heinz']],
  wetter: ['Wetter aufschreiben', ['Montag: Wetter', 'Dienstag: auch Wetter', 'Mittwoch: nicht geguckt', 'Donnerstag: Knie sagt Regen', 'Freitag: Knie hatte recht']],
  rezept: ['Rezept Kopie Kopie', ['Rouladen wie von Mutter:', '1. Gerda fragen', '2. Zwei Stunden warten', '3. Tisch decken', 'Nicht den Rotkohl vergessen!!!']],
};
const notiz = {
  title: 'Opas Zettel', size: [440, 330], menu: false,
  icon: '<svg viewBox="0 0 48 48"><path d="M9 4h22l9 9v31H9z" fill="#fff" stroke="#49596b" stroke-width="2"/><path d="M31 4v9h9" fill="#d5dee8" stroke="#49596b" stroke-width="2"/><path d="M15 18h19M15 24h19M15 30h19M15 36h11" stroke="#7a8fa6" stroke-width="2"/></svg>',
  init: () => ({ weg: {}, gross: false }),
  view(st, os) {
    const z = ZETTEL[os.arg] || ZETTEL.einkauf, weg = st.weg[os.arg];
    return [{ k: 'box', x: 0, y: 0, w: 440, h: 330, cls: 'sys-grund' }, knopf(8, 7, 96, 30, st.gross ? 'Kleiner' : 'Größer', 'gross'), knopf(110, 7, 110, 30, 'Laut lesen', 'lesen'), knopf(226, 7, 150, 30, 'Alles durchstreichen', 'weg', { off: !!weg }),
      { k: 'field', x: 8, y: 44, w: 424, h: 278, text: '' }, text(20, 52, 400, 28, z[0], 'sys-h'),
      ...z[1].map((l, i) => text(20, 88 + i * (st.gross ? 44 : 32), 404, st.gross ? 40 : 28, l, `${weg ? 'sys-weg' : ''} ${st.gross ? 'sys-gross' : ''}`))];
  },
  act(st, a, os) {
    const id = ZETTEL[os.arg] ? os.arg : 'einkauf', name = ZETTEL[id][0];
    if (a === 'gross') st.gross = !st.gross;
    if (a === 'lesen') { os.sound('ding'); os.log(`„${name}“ mit voller Lautstärke vorlesen lassen.`); os.flag('sys:vorlesen'); os.notify('Vorlesestimme', ZETTEL[id][1][1]); }
    if (a === 'weg') { st.weg[id] = true; os.log(`„${name}“ komplett durchgestrichen.`); os.flag('sys:zettelweg'); }
  },
  missions: [
    { id: 'sys-vorlesen', text: 'Lass einen von Opas Zetteln laut vorlesen.', level: 1, done: 'sys:vorlesen' },
    { id: 'sys-zettelweg', text: 'Streich einen von Opas Zetteln komplett durch.', level: 1, done: 'sys:zettelweg' },
  ],
};

// ---------- Bildschirmtastatur ----------
const REIHEN = ['QWERTZUIOP', 'ASDFGHJKLÖ', 'YXCVBNMÄÜ!'];
const tastatur = {
  title: 'Bildschirmtastatur', size: [580, 330],
  icon: '<svg viewBox="0 0 48 48"><rect x="3" y="13" width="42" height="24" rx="3" fill="#e9e6dc" stroke="#5a5a55" stroke-width="2"/><g fill="#fff" stroke="#8b8a83"><path d="M8 18h5v5H8zM15 18h5v5h-5zM22 18h5v5h-5zM29 18h5v5h-5zM36 18h5v5h-5zM8 25h5v5H8zM36 25h5v5h-5z"/><path d="M15 25h19v5H15z"/></g></svg>',
  init: () => ({ wort: '' }),
  view(st) {
    const out = [{ k: 'box', x: 0, y: 0, w: 580, h: 330, cls: 'sys-grund' }, text(12, 8, 340, 24, 'Nachricht an die ganze Familie:'), { k: 'field', x: 12, y: 34, w: 412, h: 42, text: `${st.wort}|`, cls: 'sys-eingabe' }, knopf(432, 34, 136, 42, 'Abschicken', 'los', { off: !st.wort })];
    REIHEN.forEach((r, j) => [...r].forEach((b, i) => out.push(knopf(12 + i * 56, 90 + j * 58, 52, 54, b, `t:${b}`))));
    out.push(knopf(12, 266, 136, 52, 'Löschen', 'zurueck', { off: !st.wort }), knopf(152, 266, 276, 52, 'Leerzeichen', 't: '), knopf(432, 266, 136, 52, 'HILFE', 'hilfe'));
    return out;
  },
  act(st, a, os) {
    if (a.startsWith('t:') && st.wort.length < 18) st.wort += a.slice(2, 3);
    if (a === 'zurueck') st.wort = st.wort.slice(0, -1);
    if (a === 'hilfe') { os.log('„HILFE“ an die ganze Familie geschickt.'); os.flag('sys:hilferuf'); os.later(4, 'antwort'); st.wort = ''; }
    if (a === 'antwort') os.notify('Tochter Monika', os.rand() < 0.5 ? 'Papa? Was ist los? Ich setze mich ins Auto!' : 'Hast du wieder die Tastatur gefunden?');
    if (a === 'los' && st.wort.trim()) {
      const w = st.wort.trim(); os.log(`„${w}“ an die ganze Familie geschickt.`); os.flag('sys:nachricht');
      if (w.length === 1) os.flag('sys:einbuchstabe');
      if (/OMA/.test(w)) os.flag('sys:oma');
      st.wort = ''; os.sound('mail'); os.later(4, 'antwort');
    }
  },
  missions: [
    { id: 'sys-hilferuf', text: 'Schick „HILFE“ an die ganze Familie. Die Bildschirmtastatur hat dafür einen Knopf.', level: 2, done: 'sys:hilferuf' },
    { id: 'sys-buchstabe', text: 'Schick der Familie über die Bildschirmtastatur einen einzigen Buchstaben.', level: 2, done: 'sys:einbuchstabe' },
    { id: 'sys-oma', text: 'Schreib der Familie über die Bildschirmtastatur eine Nachricht, in der OMA steht.', level: 3, done: 'sys:oma' },
  ],
};

// ---------- Datum und Uhrzeit ----------
const JAHRE = [1904, 1954, 1986, 2002, 2038, 3000];
const uhr = {
  title: 'Datum und Uhrzeit', size: [420, 270],
  icon: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#fff" stroke="#33566b" stroke-width="4"/><path d="M24 11v13l9 6" fill="none" stroke="#b23a2c" stroke-width="3.500"/><path d="M24 6v4M24 38v4M6 24h4M38 24h4" stroke="#33566b" stroke-width="2.500"/></svg>',
  init: () => ({ jahr: 3, sommer: false }),
  view: (st) => [{ k: 'box', x: 0, y: 0, w: 420, h: 270, cls: 'sys-grund' }, text(16, 14, 380, 24, 'Welches Jahr haben wir?'), knopf(16, 46, 52, 52, '◀', 'minus', { off: st.jahr === 0 }), { k: 'field', x: 76, y: 46, w: 268, h: 52, text: String(JAHRE[st.jahr]), cls: 'sys-jahr' }, knopf(352, 46, 52, 52, '▶', 'plus', { off: st.jahr === JAHRE.length - 1 }),
    { k: 'check', x: 16, y: 116, w: 388, h: 36, text: 'Immer Sommerzeit', on: st.sommer, action: 'sommer' }, text(16, 160, 388, 40, 'Opa stellt die Uhr sonst nach der Kirche. Die geht vier Minuten vor.'), knopf(196, 216, 100, 38, 'Übernehmen', 'ok'), knopf(304, 216, 100, 38, 'Abbrechen', 'zu')],
  act(st, a, os) {
    if (a === 'minus') st.jahr = Math.max(0, st.jahr - 1);
    if (a === 'plus') st.jahr = Math.min(JAHRE.length - 1, st.jahr + 1);
    if (a === 'sommer') { st.sommer = !st.sommer; os.log(st.sommer ? 'Für immer Sommerzeit eingestellt.' : 'Sommerzeit wieder abgeschafft.'); }
    if (a === 'zu') os.close();
    if (a === 'ok') { const j = JAHRE[st.jahr]; os.log(j === 2002 ? 'Uhr gestellt. Sie ging schon richtig.' : `Computeruhr auf das Jahr ${j} gestellt.`); if (j < 2002) os.flag('sys:frueher'); if (j > 2002) os.flag('sys:zukunft'); os.close(); }
  },
  missions: [
    { id: 'sys-frueher', text: 'Früher war alles besser: Stell die Computeruhr auf ein Jahr vor 2002.', level: 1, done: 'sys:frueher' },
    { id: 'sys-zukunft', text: 'Schick Opas Computer in die Zukunft: Stell die Uhr auf ein Jahr nach 2002.', level: 1, done: 'sys:zukunft' },
  ],
};

// ---------- Über diesen Computer ----------
const info = {
  title: 'Über diesen Computer', size: [460, 290],
  icon: '<svg viewBox="0 0 48 48"><path d="M5 6h38v27H5z" fill="#e4dfcf" stroke="#5e5a4c" stroke-width="2"/><path d="M9 10h30v19H9z" fill="#2c7f88"/><path d="M18 33h12l3 8H15z" fill="#cfc8b4" stroke="#5e5a4c" stroke-width="2"/><path d="M22 14h4v3h-4zM22 19h4v7h-4z" fill="#fff"/></svg>',
  init: () => ({ staub: 82 }),
  view: (st) => [{ k: 'box', x: 0, y: 0, w: 460, h: 290, cls: 'sys-grund' }, text(18, 14, 420, 30, 'Fenster 2002, Heimausgabe', 'sys-h'), text(18, 50, 420, 24, 'Registriert für: Heinz (und ein bisschen für Gerda)'), text(18, 78, 420, 24, 'Prozessor: vorhanden'), text(18, 106, 420, 24, 'Arbeitsspeicher: 128, so viel wie ein Elefant'), text(18, 142, 200, 24, `Staub im Gehäuse: ${st.staub} %`), { k: 'progress', x: 220, y: 142, w: 220, h: 22, v: st.staub / 100 }, knopf(18, 184, 206, 40, 'Staub wegpusten', 'puste', { off: st.staub === 0 }), knopf(234, 184, 206, 40, 'Garantie erlöschen lassen', 'garantie', { off: !!st.garantie }), knopf(340, 238, 100, 38, 'Schließen', 'zu')],
  act(st, a, os) {
    if (a === 'puste') { st.staub = Math.max(0, st.staub - 41); os.sound('trash'); os.log(st.staub ? 'In den Computer gepustet.' : 'Computer staubfrei gepustet. Opa muss niesen.'); if (!st.staub) os.flag('sys:staubfrei'); }
    if (a === 'garantie') { st.garantie = true; os.log('Garantie des Computers freiwillig aufgegeben.'); os.flag('sys:garantie'); }
    if (a === 'zu') os.close();
  },
  missions: [
    { id: 'sys-staub', text: 'Puste unter „Über diesen Computer“ den ganzen Staub weg.', level: 1, done: 'sys:staubfrei' },
    { id: 'sys-garantie', text: 'Lass die Garantie von Opas Computer erlöschen.', level: 1, done: 'sys:garantie' },
  ],
};

// Aufträge, die das Betriebssystem selbst erfüllt
const system = {
  title: 'Fenster 2002', menu: false, size: [200, 100], icon: '', view: () => [],
  missions: [
    { id: 'sys-aus', text: 'Schalte den Computer über das Startmenü aus.', level: 2, done: 'sys:aus' },
    { id: 'sys-neu', text: 'Starte den Computer über das Startmenü neu.', level: 2, done: 'sys:neu' },
    { id: 'sys-ordnung', text: 'Ordne die Symbole auf dem Schreibtisch. Bleib dafür auf einer leeren Stelle stehen.', level: 1, done: 'sys:ordnung' },
    { id: 'sys-ordner', text: 'Leg drei neue Ordner an. Bleib dafür auf einer leeren Stelle des Schreibtischs stehen.', level: 3, done: 'sys:ordner3' },
  ],
};

export const SYSTEM = { 'sys-notiz': notiz, 'sys-tastatur': tastatur, 'sys-uhr': uhr, 'sys-info': info, 'sys-system': system };
