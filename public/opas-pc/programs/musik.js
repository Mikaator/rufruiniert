// Musiktruhe: Wiedergabeliste, Lautstärke (gemeinsam mit der Systemsteuerung), Regler, Bänder.
import { programm, box, text, knopf, bild, status, knoten, rollliste, zeile, meldung } from './_teile.js';
import { SYMBOL } from './_bilder.js';
import { wahl } from './_welt.js';

const W = 600, H = 560;
const LIED = [['polka', 'Dackelpolka', 'Die Wadlbeißer', 154], ['schnarchen', 'Gerda schnarcht (live)', 'Aufnahme Heinz', 412], ['kegel', 'Alle Neune, alle Mann', 'Kegelchor', 187], ['regen', 'Regen auf dem Garagendach', 'Natur pur', 300], ['kaffee', 'Zwei Kännchen Kaffee', 'Die Tortenheber', 201], ['rasen', 'Krauses Rasenmäher', 'Beweisaufnahme 7', 95], ['orgel', 'Orgelstück mit Hänger', 'Pfarrer Huber', 266], ['jonas', 'BUMM BUMM TEKKNO', 'Enkel Jonas', 177]];
const SPIELT = { polka: 'Die Dackelpolka gehört. Waldi hat mitgeheult.', schnarchen: 'Die Aufnahme „Gerda schnarcht (live)“ abgespielt. Gerda war im Raum.', kegel: 'Das Kegellied gehört und auf den Tisch gehauen.', regen: 'Regen vom Band gehört. Draußen regnete es auch.', kaffee: 'Ein Lied über Kaffee gehört und danach Kaffee gekocht.', rasen: 'Krauses Rasenmäher als Beweismittel abgespielt.', orgel: 'Pfarrer Hubers Orgelstück gehört. Bei Minute zwei hängt es.', jonas: 'BUMM BUMM TEKKNO gehört. Der Rücken macht nicht mehr mit.' };

export default programm({
  id: 'musik', title: 'Musiktruhe', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><rect x="4" y="12" width="40" height="28" rx="4" fill="#7a4a25" stroke="#3d200b" stroke-width="2"/><circle cx="15" cy="27" r="8" fill="#2b2b2b" stroke="#c9a15e" stroke-width="2"/><circle cx="33" cy="27" r="8" fill="#2b2b2b" stroke="#c9a15e" stroke-width="2"/><circle cx="15" cy="27" r="2.500" fill="#c9a15e"/><circle cx="33" cy="27" r="2.500" fill="#c9a15e"/><path d="M12 12Q24 0 36 12" fill="none" stroke="#3d200b" stroke-width="3"/></svg>',
  info: 'Musiktruhe. Klingt wie früher, nur aus zwei kleinen Kästchen.',
  init: (rand) => ({ lied: Math.floor(rand() * LIED.length), an: false, pos: 0, misch: false, immer: false, bass: false, gespielt: 0 }),
  oeffne(st, arg) { const i = LIED.findIndex((l) => l[0] === arg); if (i >= 0) { st.lied = i; st.an = true; st.pos = 0; } },
  menue: (st) => ({ Datei: [['Abspielen', 'play'], ['Schließen', 'ende']], Extras: [[st.immer ? 'Endlosschleife aus' : 'Endlosschleife', 'immer'], ['Zufall', 'misch']], Hilfe: [['Info über die Musiktruhe', 'info']] }),
  view(st, os) {
    const v = os.sys.volume, l = os.sys.virus ? ['x', 'MIAU MIAU MIAU', 'Die Katze', 66] : LIED[st.lied];
    const z = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const n = [box(0, 30, W, 240, 'prg-musik-gehaeuse'), box(16, 42, W - 32, 98, 'prg-musik-anzeige'), text(30, 48, 470, 30, `${st.an ? '▶' : '■'} ${l[1]}`, 'prg-musik-titel'), text(30, 80, 340, 24, l[2], 'prg-musik-klein'), text(30, 108, 200, 24, `${z(Math.min(st.pos, l[3]))} / ${z(l[3])}`, 'prg-musik-klein'), text(200, 108, 200, 24, `${st.misch ? 'ZUFALL ' : ''}${st.immer ? 'ENDLOS' : ''}`, 'prg-musik-klein')];
    for (let i = 0; i < 12; i++) { const h = st.an && v > 0 ? 8 + ((st.pos * 7 + i * i * 5) % 9) * Math.max(2, Math.round(v / 14)) : 4; n.push(box(400 + i * 14, 134 - Math.min(84, h), 10, Math.min(84, h), `prg-musik-balken${st.an && v > 0 ? ' prg-musik-hupf' : ''}`)); }
    [['zurueck', 'Vorher', 'vor:-1'], [st.an ? 'halt' : 'play', st.an ? 'Stopp' : 'Los!', st.an ? 'stopp' : 'play'], ['play', 'Nächstes', 'vor:1'], ['drehen', 'Endlos', 'immer'], ['stern', 'Zufall', 'misch'], ['zahnrad', 'Bass', 'bass']].forEach(([s, t, a], i) => n.push(knoten('art', 16 + i * 95, 148, 91, 58, { html: `${SYMBOL[s]}<span>${t}</span>`, action: a, cls: `prg-teile-wz prg-musik-taste${(a === 'immer' && st.immer) || (a === 'misch' && st.misch) || (a === 'bass' && st.bass) ? ' prg-musik-taste-an' : ''}` })));
    n.push(text(18, 220, 90, 26, 'Lautstärke', 'prg-teile-weiss'), knopf(116, 214, 60, 40, '−', 'laut:-20'), knoten('slider', 184, 218, 190, 32, { v: Math.max(0, Math.min(1, v / 100)) }), knopf(382, 214, 60, 40, '+', 'laut:20'), knopf(450, 214, 64, 40, 'Aus', 'laut:0'), knopf(518, 214, 68, 40, 'VOLL', 'laut:100'));
    n.push(box(0, 270, W, 28, 'prg-teile-kopf'), text(12, 273, 280, 22, 'Titel', 'prg-teile-fett'), text(300, 273, 180, 22, 'Interpret', 'prg-teile-fett'));
    n.push(...rollliste(st, 'l', 0, 298, W, 234, 38, LIED, (e, x, y, w, h, i) => { const an = i === st.lied, c = an ? 'prg-teile-weiss' : ''; return [zeile(x, y, w, h, '', `lied:${i}`, an), text(x + 10, y + 8, 286, 24, `${i + 1}. ${e[1]}`, c), text(x + 298, y + 8, 180, 24, e[2], c), text(x + 490, y + 8, 60, 24, z(e[3]), c)]; }));
    n.push(...status(W, H, [[st.an ? (v > 0 ? 'Spielt' : 'Spielt (stumm)') : 'Angehalten', 160], [v >= 100 ? 'Krause klopft an die Wand' : v === 0 ? 'Man hört nichts. Heinz merkt es nicht.' : `Lautstärke ${Math.round(v)} %`]]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':');
    const spiele = () => { st.an = true; st.pos = 0; st.gespielt++; os.flag('musik:an'); os.flag(`musik:${LIED[st.lied][0]}`); if (st.gespielt === 4) os.flag('musik:vier'); os.log(os.sys.virus ? 'Musik angemacht. Es kam nur „MIAU MIAU MIAU“.' : SPIELT[LIED[st.lied][0]]); laut(); };
    const laut = () => { if (st.an && os.sys.volume >= 100) { if (!os.has('musik:krause')) os.notify('Nachbar Krause', 'LEISER, HEINZ! Das ist Ruhestörung! Ich schreibe mit!'); os.flag('musik:krause'); if (LIED[st.lied][0] === 'schnarchen') os.flag('musik:schnarchvoll'); } };
    if (was === 'lied' && LIED[+x]) { st.lied = +x; spiele(); }
    else if (was === 'play') spiele();
    else if (was === 'stopp') { st.an = false; os.flag('musik:aus'); os.log(wahl(os, ['Musik ausgemacht. Gerda sagte: „Endlich.“', 'Musik gestoppt, mitten im schönsten Teil.'])); }
    else if (was === 'vor') { st.lied = st.misch ? Math.floor(os.rand() * LIED.length) : (st.lied + (Number(x) || 0) + LIED.length) % LIED.length; spiele(); }
    else if (was === 'immer') { st.immer = !st.immer; if (st.immer) { os.flag('musik:endlos'); os.flag(`musik:endlos:${LIED[st.lied][0]}`); os.log(`„${LIED[st.lied][1]}“ auf Endlosschleife gestellt.`); } }
    else if (was === 'misch') { st.misch = !st.misch; os.flag('musik:zufall'); }
    else if (was === 'bass') { st.bass = !st.bass; if (st.bass) { os.flag('musik:bass'); os.log('Den Bass aufgedreht. Die guten Gläser sind aus dem Schrank gewandert.'); } }
    else if (was === 'laut') {
      const v = Number(x) || 0, alt = os.sys.volume; os.sys.volume = v === 0 || v === 100 ? v : Math.max(0, Math.min(100, alt + v));
      if (os.sys.volume === 0) { os.flag('ton:stumm'); if (alt) os.log('Die Musiktruhe auf stumm gedreht.'); }
      if (os.sys.volume === 100) { os.flag('ton:voll'); if (alt < 100) os.log(wahl(os, ['Die Musiktruhe voll aufgedreht. Drei Häuser weiter wippt jemand mit.', 'Volle Lautstärke. Heinz hat endlich mal was gehört.'])); }
      laut();
    }
  },
  tick(st, os) { if (!st.an) return; st.pos += 4; if (st.pos >= LIED[st.lied][3]) { st.pos = 0; if (!st.immer) st.lied = st.misch ? Math.floor(os.rand() * LIED.length) : (st.lied + 1) % LIED.length; } },
  missions: [
    { id: 'musik-schnarchen', text: 'Spiel „Gerda schnarcht (live)“ ab.', level: 1, done: 'musik:schnarchen' },
    { id: 'musik-krause', text: 'Spiel Musik mit voller Lautstärke, bis Krause sich beschwert.', level: 2, done: 'musik:krause' },
    { id: 'musik-aus', seite: 'gut', text: 'Mach laufende Musik wieder aus.', level: 1, done: 'musik:aus' },
    { id: 'musik-endlos', text: 'Stell die Dackelpolka auf Endlosschleife.', level: 2, done: 'musik:endlos:polka' },
  ],
});
