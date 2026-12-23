// Malkasten: Pinsel (verbindet Klick mit Klick), Stempel, Farbeimer, Vorlagen.
import { programm, box, text, knopf, bild, status, knoten, gruppe, meldung } from './_teile.js';
import { FOTOS, SYMBOL } from './_bilder.js';
import { wahl, drucke, zahle } from './_welt.js';

const W = 780, H = 590, Z = 40, SP = 16, ZE = 10, OX = 116, OY = 40;
const FARBEN = [['#111111', 'Schwarz'], ['#ffffff', 'Weiß'], ['#d8262c', 'Rot'], ['#f08a1d', 'Orange'], ['#f7d727', 'Gelb'], ['#3d9b3a', 'Grün'], ['#2f7fd0', 'Blau'], ['#7b3fa0', 'Lila'], ['#ff8fc0', 'Rosa'], ['#8a5a2c', 'Braun'], ['#9a9a9a', 'Grau'], ['#59d6d0', 'Türkis']];
const st40 = (m) => (c) => `<svg viewBox="0 0 40 40" style="color:${c}">${m}</svg>`;
const STEMPEL = {
  wurst: ['Wurst', st40('<path d="M8 12q6 18 24 18" fill="none" stroke="#6e2d14" stroke-width="13" stroke-linecap="round"/><path d="M8 12q6 18 24 18" fill="none" stroke="#c9673a" stroke-width="9" stroke-linecap="round"/>')],
  herz: ['Herz', st40('<path d="M20 36Q1 22 5 11q6-8 15 1 9-9 15-1 4 11-15 25z" fill="currentColor" stroke="#222"/>')],
  blume: ['Blume', st40('<path d="M20 20v18" stroke="#2c7a2c" stroke-width="4"/><g fill="currentColor" stroke="#222"><circle cx="20" cy="7" r="6"/><circle cx="9" cy="14" r="6"/><circle cx="31" cy="14" r="6"/><circle cx="13" cy="25" r="6"/><circle cx="27" cy="25" r="6"/></g><circle cx="20" cy="16" r="6" fill="#ffd93a" stroke="#222"/>')],
  bart: ['Bart', st40('<path d="M20 18q-5-6-11-2-5 4-8-1 2 12 11 11 6-1 8-5 2 4 8 5 9 1 11-11-3 5-8 1-6-4-11 2z" fill="currentColor"/>')],
  dackel: ['Dackel', st40('<path d="M4 16q5-6 10 0h18q4 1 4 7v8h-4v-6H15v6h-4v-8q-8 0-9-4z" fill="#8a4f24" stroke="#3d200b"/><path d="M36 17l3-6" stroke="#8a4f24" stroke-width="3"/><circle cx="8" cy="18" r="1.500"/>')],
  heinz: ['HEINZ', st40('<text x="20" y="26" font-size="14" font-weight="bold" text-anchor="middle" font-family="Georgia,serif" fill="currentColor">HEINZ</text>')],
};
const FERTIG = Object.fromEntries(Object.entries(STEMPEL).map(([k, v]) => [k, FARBEN.map((c) => v[1](c[0]))]));
const VORLAGE = [[null, 'Leeres Blatt'], ['gerda', 'Gerda'], ['krause', 'Krauses Hecke'], ['fuss', 'Der Fuß']];

export default programm({
  id: 'malen', title: 'Malkasten', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M24 6C10 6 3 16 4 26s10 16 18 14c5-1 1-6 4-9s11 2 16-2C50 20 40 6 24 6z" fill="#e8c48a" stroke="#7a5428" stroke-width="2"/><circle cx="14" cy="18" r="4" fill="#d8262c"/><circle cx="24" cy="13" r="4" fill="#f7d727"/><circle cx="34" cy="18" r="4" fill="#2f7fd0"/><circle cx="12" cy="28" r="4" fill="#3d9b3a"/><path d="M44 24L26 44" stroke="#8a5a2c" stroke-width="4"/><path d="M28 42l-6 5 2-8z" fill="#333"/></svg>',
  info: 'Malkasten 1.0. Mit Stempel-Paket „Wurst und Tier“.',
  init: (rand) => ({ werkzeug: 'stempel', farbe: 2 + Math.floor(rand() * 7), stempel: 'wurst', grund: 1, vorlage: 0, teile: [], punkt: null, titel: 0 }),
  menue: (st) => ({ Datei: [['Neues Blatt', 'neu'], ['Bild drucken', 'drucken'], ['An Museum verkaufen', 'museum'], ['Beenden', 'ende']], Bearbeiten: [['Rückgängig', 'zurueck', !st.teile.length], ['Alles wegwischen', 'wisch', !st.teile.length]], Extras: VORLAGE.map((v, i) => [`Vorlage: ${v[1]}`, `vorlage:${i}`]), Hilfe: [['Info über den Malkasten', 'info']] }),
  view(st, os) {
    const n = [box(0, 30, 108, H - 58, 'prg-teile-leiste')];
    [['pinsel', 'Pinsel', 'zauber'], ['stempel', 'Stempel', 'stern'], ['eimer', 'Eimer', 'korb'], ['radierer', 'Radierer', 'loeschen']].forEach(([k, t, s], i) => n.push(knoten('art', 6, 40 + i * 66, 96, 60, { html: `${SYMBOL[s]}<span>${t}</span>`, action: `werk:${k}`, cls: `prg-teile-wz prg-malen-wz${st.werkzeug === k ? ' prg-malen-wz-an' : ''}` })));
    n.push(knopf(6, 312, 96, 44, 'Zurück', 'zurueck', { off: !st.teile.length }), knopf(6, 362, 96, 44, 'Wischen', 'wisch', { off: !st.teile.length }), knopf(6, 412, 96, 44, 'Drucken', 'drucken'), text(6, 466, 96, 22, 'Farbe:', 'prg-teile-mitte'), box(24, 490, 60, 50, `prg-malen-f${st.farbe}`));
    n.push(box(OX - 4, OY - 4, SP * Z + 8, ZE * Z + 8, 'prg-malen-rahmen'), box(OX, OY, SP * Z, ZE * Z, `prg-malen-f${st.grund}`));
    const v = VORLAGE[st.vorlage][0]; if (v) n.push(bild(OX, OY, SP * Z, ZE * Z, FOTOS[v]));
    const linien = st.teile.filter((t) => t.l);
    if (linien.length || st.punkt) n.push(bild(OX, OY, SP * Z, ZE * Z, `<svg viewBox="0 0 ${SP * Z} ${ZE * Z}">${linien.map((t) => `<path d="M${t.l.map(Number).join(' ')}" stroke="${FARBEN[t.c][0]}" stroke-width="12" stroke-linecap="round"/>`).join('')}${st.punkt ? `<circle cx="${+st.punkt[0]}" cy="${+st.punkt[1]}" r="8" fill="${FARBEN[st.farbe][0]}" stroke="#fff" stroke-width="2"/>` : ''}</svg>`));
    st.teile.forEach((t) => { if (t.s) n.push(bild(Math.max(OX, OX + t.x * Z - 14), Math.max(OY, OY + t.y * Z - 14), 68, 68, FERTIG[t.s][t.c])); });
    for (let y = 0; y < ZE; y++) for (let x = 0; x < SP; x++) n.push(knoten('box', OX + x * Z, OY + y * Z, Z, Z, { action: `mal:${x}:${y}`, cls: 'prg-malen-zelle' }));
    FARBEN.forEach((f, i) => n.push(knoten('box', 114 + i * 40, 452, 38, 38, { action: `farbe:${i}`, cls: `prg-malen-topf prg-malen-f${i}${st.farbe === i ? ' prg-malen-topf-an' : ''}`, title: f[1] })));
    n.push(knopf(604, 452, 166, 38, 'An Museum verkaufen', 'museum'));
    Object.entries(STEMPEL).forEach(([k, s], i) => n.push(knoten('art', 114 + i * 109, 496, 105, 60, { html: `${FERTIG[k][st.farbe]}<span>${s[0]}</span>`, action: `stempel:${k}`, cls: `prg-teile-wz prg-malen-st${st.werkzeug === 'stempel' && st.stempel === k ? ' prg-malen-wz-an' : ''}` })));
    n.push(...status(W, H, [[`Werkzeug: ${{ pinsel: 'Pinsel, von Klick zu Klick', stempel: `Stempel „${STEMPEL[st.stempel][0]}“`, eimer: 'Farbeimer', radierer: 'Radierer' }[st.werkzeug]}`, 340], [`Farbe: ${FARBEN[st.farbe][1]}`, 160], [`${st.teile.length} Striche und Stempel`]]));
    return n;
  },
  act(st, a, os) {
    const [was, x, y] = a.split(':');
    if (was === 'werk') { st.werkzeug = ['pinsel', 'stempel', 'eimer', 'radierer'].includes(x) ? x : 'pinsel'; st.punkt = null; }
    else if (was === 'farbe') st.farbe = FARBEN[+x] ? +x : 0;
    else if (was === 'stempel' && STEMPEL[x]) { st.stempel = x; st.werkzeug = 'stempel'; st.punkt = null; }
    else if (was === 'vorlage' && VORLAGE[+x]) { st.vorlage = +x; st.teile = []; st.punkt = null; if (+x) os.log(`Das Bild „${VORLAGE[+x][1]}“ zum Übermalen hergerichtet.`); }
    else if (was === 'mal') {
      const cx = Math.max(0, Math.min(SP - 1, +x || 0)), cy = Math.max(0, Math.min(ZE - 1, +y || 0));
      if (st.werkzeug === 'eimer') { st.grund = st.farbe; st.vorlage = 0; os.flag(`malen:grund:${st.farbe}`); os.flag('malen:eimer'); os.log(`Das ganze Bild ${['schwarz', 'weiß', 'rot', 'orange', 'gelb', 'grün', 'blau', 'lila', 'rosa', 'braun', 'grau', 'türkis'][st.farbe]} ausgekippt. ${wahl(os, ['Kunst.', 'Der Eimer war sehr voll.', 'Es war mal ein Bild.'])}`); return; }
      if (st.werkzeug === 'radierer') { const i = st.teile.findLastIndex((t) => (t.s ? Math.abs(t.x - cx) <= 1 && Math.abs(t.y - cy) <= 1 : [0, 2].some((k) => Math.abs(t.l[k] / Z - cx) <= 1.5 && Math.abs(t.l[k + 1] / Z - cy) <= 1.5))); if (i >= 0) { st.teile.splice(i, 1); os.flag('malen:radiert'); } return; }
      if (st.teile.length >= 90) st.teile.shift();
      if (st.werkzeug === 'stempel') { st.teile.push({ s: st.stempel, c: st.farbe, x: cx, y: cy }); const z = st.teile.filter((t) => t.s === st.stempel).length; os.flag('malen:stempel'); if (z === 5) { os.flag(`malen:5${st.stempel}`); os.flag('malen:fuenf'); os.log({ wurst: 'Fünf Würste gemalt. Eine schöner als die andere.', herz: 'Fünf Herzen gemalt. Für wen, sagt er nicht.', blume: 'Fünf Blumen gemalt, um echte zu sparen.', bart: 'Fünf Schnurrbärte gestempelt.', dackel: 'Fünf Dackel gestempelt. Waldi ist eifersüchtig.', heinz: 'Fünfmal seinen eigenen Namen gestempelt.' }[st.stempel]); } if (st.stempel === 'bart' && VORLAGE[st.vorlage][0] === 'gerda') { os.flag('malen:gerdabart'); if (z === 1) os.log('Gerdas Porträt mit einem Schnurrbart überarbeitet.'); } }
      else { const p = [cx * Z + Z / 2, cy * Z + Z / 2]; if (st.punkt) { st.teile.push({ l: [...st.punkt, ...p], c: st.farbe }); os.flag('malen:strich'); if (st.teile.filter((t) => t.l).length === 5) { os.flag('malen:5striche'); os.log(wahl(os, ['Etwas gezeichnet. Heinz sagt, es sei ein Pferd.', 'Fünf Striche gemalt und „Selbstporträt“ genannt.'])); } } st.punkt = p; }
    } else if (was === 'zurueck') { st.teile.pop(); st.punkt = null; }
    else if (was === 'wisch') { if (!st.teile.length) return; st.teile = []; st.punkt = null; os.sound('trash'); os.flag('malen:wisch'); os.log('Ein halbfertiges Meisterwerk weggewischt.'); }
    else if (was === 'neu') { Object.assign(st, { teile: [], punkt: null, vorlage: 0, grund: 1 }); }
    else if (was === 'drucken') { os.flag('malen:gedruckt'); os.log(`${wahl(os, ['Eigenes Kunstwerk', 'Gemälde „Ohne Brille“', 'Gemälde „Dienstag“'])} gedruckt, für den Kühlschrank.`); drucke(os, 'Gemälde von Heinz', 2); }
    else if (was === 'museum') { if (!st.teile.length) return meldung(os, 'Museum', 'Das Museum sagt: Da ist ja gar nichts drauf. Moderne Kunst nehmen wir erst ab 1 Strich.'); const p = 3 + st.teile.length * 2; zahle(os, -p); os.flag('malen:museum'); os.sound('tada'); os.log(`Eigenes Gemälde für ${p} Euro ans Heimatmuseum verkauft. Es hängt jetzt neben den Toiletten.`); os.notify('Heimatmuseum', 'Wir hängen es auf. Verkehrt herum, das wirkt besser.'); }
  },
  missions: [
    { id: 'malen-wurst', text: 'Stemple fünf Würste im Malkasten.', level: 3, done: 'malen:5wurst' },
    { id: 'malen-schwarz', text: 'Kipp im Malkasten das ganze Bild schwarz aus.', level: 2, done: 'malen:grund:0' },
    { id: 'malen-museum', text: 'Verkauf ein selbst gemaltes Bild ans Museum.', level: 1, done: 'malen:museum' },
    { id: 'malen-gerda', text: 'Lade Gerda im Malkasten und stemple ihr einen Bart.', level: 3, done: 'malen:gerdabart' },
    { id: 'malen-wisch', text: 'Wisch ein angefangenes Bild im Malkasten weg.', level: 1, done: 'malen:wisch' },
  ],
});
