// Terminplaner: Woche mit Terminen; anlegen, verschieben, absagen, erinnern.
import { programm, box, text, knopf, status, werkzeuge, zeile, gruppe, meldung, knoten, rollliste } from './_teile.js';
import { wahl, drucke } from './_welt.js';

const W = 800, H = 560;
const TAG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'], KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const START = [[0, '08:00', 'Hecke messen'], [1, '19:00', 'Kegeln'], [2, '10:00', 'Friseur (3 Haare)'], [3, '07:30', 'Dr. Sauer, nüchtern'], [4, '18:00', 'Hochzeitstag!'], [5, '15:00', 'Jonas hat Fußball'], [6, '10:00', 'Kirche']];
const NEU = [['14:00', 'Mittagsschlaf'], ['15:00', 'Zweiter Mittagsschlaf'], ['20:00', 'Geheimtreffen Kegelklub'], ['11:00', 'Krause anstarren'], ['16:00', 'Eierlikör-Probe'], ['09:00', 'Gerdas Mutter abholen']];

export default programm({
  id: 'kalender', title: 'Opas Termine', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M5 9h38v34H5z" fill="#fff" stroke="#555" stroke-width="2"/><path d="M5 9h38v9H5z" fill="#cc3a2e" stroke="#555" stroke-width="2"/><path d="M14 4v9M34 4v9" stroke="#555" stroke-width="4"/><text x="24" y="38" font-size="18" font-weight="bold" text-anchor="middle" font-family="Georgia,serif" fill="#333">14</text></svg>',
  info: 'Opas Termine. Erinnert zuverlässig, meistens danach.',
  init: (rand) => ({ termine: START.map(([d, z, t], i) => ({ id: i, d, z, t })), nr: 20, tag: Math.floor(rand() * 7), wahl: null, neu: false }),
  menue: (st) => ({ Datei: [['Woche drucken', 'drucken'], ['Schließen', 'ende']], Bearbeiten: [['Termin anlegen', 'neu'], ['Termin löschen', 'weg', st.wahl === null], ['Ganze Woche absagen', 'allesweg']], Hilfe: [['Info über Opas Termine', 'info']] }),
  view(st, os) {
    const t = st.termine.find((q) => q.id === st.wahl);
    const n = [...werkzeuge(W, 30, [['plus', 'Neu', 'neu'], ['loeschen', 'Löschen', 'weg', !t], ['zurueck', 'Früher', 'schieb:-1', !t], ['play', 'Später', 'schieb:1', !t], ['uhr', 'Erinnern', 'erinnern', !t], ['drucken', 'Drucken', 'drucken'], ['stopp', 'Alles weg', 'allesweg']], 96)];
    TAG.forEach((d, i) => {
      const x = 8 + i * 112;
      n.push(knoten('text', x, 92, 110, 34, { text: d, action: `tag:${i}`, cls: `prg-teile-t prg-kal-tag${st.tag === i ? ' prg-kal-tag-an' : ''}${i === 6 ? ' prg-kal-so' : ''}` }), box(x, 126, 110, 246, `prg-kal-spalte${st.tag === i ? ' prg-kal-spalte-an' : ''}`));
      st.termine.filter((q) => q.d === i).sort((a, b) => (a.z < b.z ? -1 : 1)).slice(0, 4).forEach((q, k) => n.push(knoten('text', x + 2, 130 + k * 60, 106, 57, { text: `${q.z} ${q.t}`, action: `wahl:${q.id}`, cls: `prg-teile-t prg-teile-umbruch prg-kal-termin${q.id === st.wahl ? ' prg-kal-termin-an' : ''}${q.w ? ' prg-kal-wecker' : ''}` })));
    });
    if (st.neu) { n.push(...gruppe(8, 378, W - 16, 148, `Neuer Termin am ${TAG[st.tag]}`)); NEU.forEach((e, i) => n.push(knopf(20 + (i % 3) * 254, 404 + Math.floor(i / 3) * 56, 248, 48, `${e[0]} ${e[1]}`, `anlegen:${i}`))); }
    else {
      n.push(...gruppe(8, 378, W - 16, 148, t ? 'Ausgewählter Termin' : 'Termin'));
      if (t) n.push(text(24, 402, 740, 28, `${TAG[t.d]}, ${t.z} Uhr: ${t.t}${t.w ? '  (mit Wecker)' : ''}`, 'prg-teile-gross'), knopf(20, 446, 180, 48, 'Absagen', 'weg'), knopf(208, 446, 180, 48, 'Auf morgen', 'schieb:1'), knopf(396, 446, 180, 48, 'Auf gestern', 'schieb:-1'), knopf(584, 446, 190, 48, 'Erinnere mich!', 'erinnern'));
      else n.push(text(24, 408, 740, 26, 'Oben einen Termin anklicken oder einen neuen anlegen.'), knopf(20, 446, 250, 48, 'Neuer Termin', 'neu'), knopf(280, 446, 250, 48, 'Ganze Woche absagen', 'allesweg'));
    }
    n.push(...status(W, H, [[`${st.termine.length} Termine`, 140], [`Gewählter Tag: ${TAG[st.tag]}`, 220], [st.termine.some((q) => q.t.startsWith('Hochzeitstag')) ? 'Nicht vergessen: Hochzeitstag!' : 'Da war doch irgendwas am Freitag …']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':'), i = st.termine.findIndex((q) => q.id === st.wahl), t = st.termine[i];
    if (was === 'tag') { st.tag = Math.max(0, Math.min(6, +x || 0)); }
    else if (was === 'wahl') { const q = st.termine.find((e) => e.id === +x); if (q) { st.wahl = q.id; st.tag = q.d; st.neu = false; } }
    else if (was === 'neu') { st.neu = true; st.wahl = null; }
    else if (was === 'anlegen' && NEU[+x]) { const e = NEU[+x]; if (st.termine.filter((q) => q.d === st.tag).length >= 4) return meldung(os, 'Opas Termine', `Am ${TAG[st.tag]} ist nichts mehr frei. Heinz ist ein gefragter Mann.`, 'warn'); st.termine.push({ id: ++st.nr, d: st.tag, z: e[0], t: e[1] }); st.neu = false; st.wahl = st.nr; os.flag('kal:neu'); os.flag(`kal:neu:${x}`); os.sound('ding'); os.log(`Für ${TAG[st.tag]} eingetragen: ${e[1]}, ${e[0]} Uhr.`); if (+x === 5) os.notify('Oma Gerda', 'Mutter freut sich schon! Sie packt gerade.'); }
    else if (was === 'schieb' && t) { const v = Number(x) || 1; t.d = (t.d + v + 7) % 7; st.tag = t.d; os.flag('kal:schieb'); if (t.id === 4) os.flag('kal:hochzeitschieb'); if (t.id === 3) os.flag('kal:arztschieb'); os.log(`„${t.t}“ auf ${TAG[t.d]} verschoben.${t.id === 4 ? ' Gerda wurde nicht gefragt.' : ''}`); }
    else if (was === 'weg' && t) { st.termine.splice(i, 1); st.wahl = null; os.sound('trash'); os.flag('kal:weg'); os.flag(`kal:weg:${t.id}`); os.log({ 3: 'Den Termin bei Dr. Sauer gestrichen. Fühlt sich gleich besser.', 4: 'Den Hochzeitstag aus dem Kalender gelöscht.', 1: 'Das Kegeln abgesagt. Der Verein vermutet eine Entführung.', 6: 'Die Kirche abgesagt. Pfarrer Huber hat es irgendwie gespürt.' }[t.id] || `Termin „${t.t}“ gelöscht.`); if (t.id === 4) os.notify('Oma Gerda', 'Heinz? Freitag. Denk. Scharf. Nach.'); }
    else if (was === 'erinnern' && t) { t.w = !t.w; if (!t.w) return; os.flag('kal:wecker'); if (t.id === 4) os.flag('kal:hochzeitwecker'); os.log(`Wecker für „${t.t}“ gestellt.`); os.later(8, `klingel:${t.id}`); }
    else if (was === 'klingel') { const q = st.termine.find((e) => e.id === +x); if (q?.w) { q.w = false; os.sound('tada'); os.notify('Erinnerung', `${TAG[q.d]}, ${q.z}: ${q.t}`); os.log(`An „${q.t}“ erinnert worden und es sofort wieder vergessen.`); } }
    else if (was === 'allesweg') { if (st.termine.length) meldung(os, 'Ganze Woche absagen', `Wirklich alle ${st.termine.length} Termine absagen? Auch die Kirche?`, 'warn', [{ label: 'Alles absagen', action: 'allesja' }, { label: 'Nein', action: 'nix' }]); }
    else if (was === 'allesja') { if (!st.termine.length) return; const z = st.termine.length; st.termine = []; st.wahl = null; os.flag('kal:alles'); os.flag('kal:weg:4'); os.log(`Die ganze Woche abgesagt, ${z} Termine. Heinz hat jetzt frei bis Weihnachten.`); }
    else if (was === 'drucken') { os.flag('kal:druck'); os.log('Den Wochenplan gedruckt und neben den alten Wochenplan gehängt.'); drucke(os, 'Wochenplan', 1); }
  },
  missions: [
    { id: 'kal-hochzeit', seite: 'boese', text: 'Lösche den Hochzeitstag aus Opas Kalender.', level: 2, done: 'kal:weg:4' },
    { id: 'kal-wecker', seite: 'gut', text: 'Stell einen Wecker für den Hochzeitstag. Gerda zählt auf dich.', level: 2, done: 'kal:hochzeitwecker' },
    { id: 'kal-schlaf', text: 'Trag einen zweiten Mittagsschlaf ein.', level: 2, done: 'kal:neu:1' },
    { id: 'kal-arzt', text: 'Verschieb Opas Termin bei Dr. Sauer.', level: 2, done: 'kal:arztschieb' },
    { id: 'kal-alles', seite: 'boese', text: 'Sag Opas ganze Woche ab.', level: 2, done: 'kal:alles' },
  ],
});
