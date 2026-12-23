// Patience: vollständiges Solitär. Ein Klick legt die Karte auf den besten passenden Platz.
import { programm, box, text, knopf, bild, status, knoten, meldung } from './_teile.js';
import { wahl } from './_welt.js';

const W = 664, H = 620, KW = 82, KH = 112;
const FARBE = ['♠', '♥', '♦', '♣'], WERT = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'];
const rot = (c) => Math.floor(c / 13) === 1 || Math.floor(c / 13) === 2;
const w = (c) => c % 13, f = (c) => Math.floor(c / 13);
const KOPF = { 10: '<circle cx="41" cy="58" r="15" fill="#f1c7a6" stroke="#333"/><path d="M24 50q17-24 34 0z" fill="#3b6fc0" stroke="#333"/><path d="M58 46l8-14" stroke="#c33" stroke-width="4"/><circle cx="36" cy="58" r="2"/><circle cx="46" cy="58" r="2"/><path d="M35 66h12M26 96q0-20 15-20t15 20z" fill="#3b6fc0" stroke="#333"/>', 11: '<path d="M26 74q-6-36 15-36t15 36z" fill="#d9d9de" stroke="#333"/><circle cx="41" cy="58" r="13" fill="#f1c7a6" stroke="#333"/><path d="M28 42l4-10 5 7 4-9 4 9 5-7 4 10z" fill="#f0c33c" stroke="#333"/><circle cx="36" cy="58" r="2"/><circle cx="46" cy="58" r="2"/><path d="M36 64q5 4 10 0" fill="none" stroke="#a33" stroke-width="2"/><path d="M24 98q0-22 17-22t17 22z" fill="#b23a6e" stroke="#333"/>', 12: '<circle cx="41" cy="56" r="15" fill="#f1c7a6" stroke="#333"/><path d="M26 58q15 34 30 0-15 10-30 0z" fill="#ccc" stroke="#333"/><path d="M26 42v-14l8 7 7-9 7 9 8-7v14z" fill="#f0c33c" stroke="#333"/><circle cx="36" cy="52" r="2"/><circle cx="46" cy="52" r="2"/><path d="M22 100q0-22 19-22t19 22z" fill="#8e3030" stroke="#333"/>' };
const KARTE = Array.from({ length: 52 }, (_, c) => { const col = rot(c) ? '#c8141e' : '#16161c', z = FARBE[f(c)] + '\uFE0E'; const v = w(c); return `<svg viewBox="0 0 82 112"><rect x="1" y="1" width="80" height="110" rx="6" fill="#fffef8" stroke="#555"/><g fill="${col}" font-family="Georgia,serif" font-weight="bold"><text x="6" y="22" font-size="21">${WERT[v]}</text><text x="${v === 9 ? 32 : 24}" y="22" font-size="20">${z}</text>${v < 10 ? `<text x="41" y="82" font-size="${v ? 48 : 62}" text-anchor="middle">${z}</text>` : ''}</g>${KOPF[v] || ''}</svg>`; });
const RUECK = '<svg viewBox="0 0 82 112"><rect x="1" y="1" width="80" height="110" rx="6" fill="#fff" stroke="#555"/><rect x="6" y="6" width="70" height="100" rx="3" fill="#8e2437"/><path d="M6 22L22 6M6 42L42 6M6 62L62 6M6 82l70-70M6 102l70-70M22 106l54-54M42 106l34-34M62 106l14-14" stroke="#c0596c" stroke-width="3"/><ellipse cx="41" cy="56" rx="21" ry="15" fill="#f6e4c0" stroke="#5f1522" stroke-width="2"/><path d="M24 58q2-10 12-8l4-4 3 5q12-2 16 6l-4 1v5h-4l-1-4h-12l-2 4h-4v-5z" fill="#7d4a20"/></svg>';

const LEER = '<svg viewBox="0 0 82 112"><rect x="2" y="2" width="78" height="108" rx="6" fill="none" stroke="#8fc79a" stroke-width="3"/><circle cx="41" cy="56" r="20" fill="none" stroke="#8fc79a" stroke-width="6"/></svg>';

function geben(rand) {
  const d = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  const spalten = []; for (let i = 0; i < 7; i++) { spalten.push({ zu: d.splice(0, i), auf: d.splice(0, 1) }); }
  return { stapel: d, offen: [], ablage: [0, 0, 0, 0], spalten, zuege: 0, abgehoben: 0, hinweis: '', gewonnen: false };
}
const passt = (sp, c) => (sp.auf.length ? rot(sp.auf.at(-1)) !== rot(c) && w(sp.auf.at(-1)) === w(c) + 1 : !sp.zu.length && w(c) === 12);

export default programm({
  id: 'karten', title: 'Dackel-Patience', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><g transform="rotate(-12 20 24)"><rect x="6" y="8" width="24" height="33" rx="3" fill="#8e2437" stroke="#fff" stroke-width="2"/></g><g transform="rotate(8 30 26)"><rect x="17" y="9" width="24" height="33" rx="3" fill="#fff" stroke="#444" stroke-width="1.500"/><path d="M29 36q-11-9-8-15 4-4 8 1 4-5 8-1 3 6-8 15z" fill="#d0202a"/></g></svg>',
  info: 'Dackel-Patience. Regeln wie immer. Schummeln steht im Menü.',
  init: (rand) => geben(rand),
  menue: () => ({ Spiel: [['Neu geben', 'neu'], ['Beenden', 'ende']], Extras: [['Schummeln: alles aufdecken', 'schummel'], ['Tisch umwerfen', 'umwerfen']], Hilfe: [['Info über Patience', 'info']] }),
  view(st) {
    const n = [box(0, 30, W, H - 58, 'prg-karten-tisch')], X = (i) => 12 + i * 93;
    n.push(bild(X(0), 38, KW, KH, st.stapel.length ? RUECK : LEER, 'abheben'));
    if (st.offen.length > 1) n.push(bild(X(1), 38, KW, KH, KARTE[st.offen.at(-2)]));
    n.push(st.offen.length ? bild(X(1), 38, KW, KH, KARTE[st.offen.at(-1)], 'offen') : box(X(1), 38, KW, KH, 'prg-karten-platz'));
    n.push(text(X(2) + 4, 58, 84, 24, `${st.stapel.length} im Stapel`, 'prg-karten-info'), text(X(2) + 4, 84, 84, 24, `${st.zuege} Züge`, 'prg-karten-info'));
    st.ablage.forEach((z, i) => n.push(z ? bild(X(3 + i), 38, KW, KH, KARTE[i * 13 + z - 1]) : text(X(3 + i), 38, KW, KH, FARBE[i] + '\uFE0E', 'prg-karten-platz')));
    const platz = H - 28 - 160 - 8;
    st.spalten.forEach((s, i) => {
      let y = 160; if (!s.zu.length && !s.auf.length) n.push(box(X(i), y, KW, KH, 'prg-karten-platz'));
      s.zu.forEach(() => { n.push(bild(X(i), y, KW, KH, RUECK)); y += 9; });
      const schritt = s.auf.length > 1 ? Math.min(32, Math.floor((platz - KH - s.zu.length * 9) / (s.auf.length - 1))) : 0;
      s.auf.forEach((c, j) => { n.push(bild(X(i), y, KW, KH, KARTE[c], `karte:${i}:${j}`)); y += schritt; });
    });
    if (st.gewonnen) n.push(box(132, 250, 400, 130, 'prg-karten-sieg'), text(142, 272, 380, 40, 'GEWONNEN!', 'prg-karten-siegt'), knopf(232, 326, 200, 42, 'Nochmal', 'neu'));
    n.push(...status(W, H, [[st.hinweis || 'Karte anklicken, sie legt sich selbst an.', 440], [`Abgelegt: ${st.ablage.reduce((a, b) => a + b, 0)} / 52`]]));
    return n;
  },
  act(st, a, os) {
    const [was, x, y] = a.split(':');
    st.hinweis = '';
    if (was === 'neu') { const alt = st.zuege; Object.assign(st, geben(os.rand)); os.flag('karten:neu'); if (alt > 3) os.log('Beim Kartenspiel neu gegeben, weil „die Karten schlecht gemischt“ waren.'); return; }
    if (was === 'abheben') { if (st.stapel.length) { st.offen.push(st.stapel.pop()); st.abgehoben++; if (st.abgehoben === 5) { os.flag('karten:abheben5'); os.log('Fünf Karten abgehoben und jede einzeln kommentiert.'); } } else if (st.offen.length) { st.stapel = st.offen.reverse(); st.offen = []; } st.zuege++; return; }
    if (was === 'schummel') { st.spalten.forEach((s) => { s.auf = [...s.zu, ...s.auf]; s.zu = []; }); os.flag('karten:schummel'); os.log(wahl(os, ['Beim Kartenspiel gegen sich selbst geschummelt.', 'Alle Karten aufgedeckt. „Nur mal gucken.“', 'Bei der Patience geschummelt und sich dabei umgesehen.'])); return; }
    if (was === 'umwerfen') { Object.assign(st, geben(os.rand)); os.sound('error'); os.flag('karten:umwerfen'); os.log('Beim Kartenspiel den Tisch umgeworfen. Am Computer.'); return; }
    if (st.gewonnen) return;
    let karten, quelle, si = -1;
    if (was === 'offen' && st.offen.length) { karten = [st.offen.at(-1)]; quelle = () => st.offen.pop(); }
    else if (was === 'karte' && st.spalten[+x]?.auf[+y] !== undefined) { si = +x; const s = st.spalten[si]; karten = s.auf.slice(+y); if (karten.some((c, i) => i && (rot(c) === rot(karten[i - 1]) || w(c) !== w(karten[i - 1]) - 1))) { st.hinweis = 'Diese Reihe passt nicht zusammen.'; return; } quelle = () => { s.auf.splice(+y); if (!s.auf.length && s.zu.length) s.auf.push(s.zu.pop()); }; }
    else return;
    const c = karten[0];
    if (karten.length === 1 && st.ablage[f(c)] === w(c)) {
      quelle(); st.ablage[f(c)]++; st.zuege++; os.sound('click'); os.flag('karten:ablage'); if (w(c) === 0) { os.flag('karten:ass'); os.log(`Ein Ass abgelegt und „Ha!“ gerufen.`); }
      const z = st.ablage.reduce((p, q) => p + q, 0); if (z >= 5) os.flag('karten:ablage5');
      if (z === 52) { st.gewonnen = true; os.flag('karten:sieg'); os.sound('tada'); os.log('Die Patience gewonnen! Heinz hat dreimal geklatscht, für sich.'); }
      return;
    }
    const ziel = st.spalten.findIndex((s, i) => i !== si && s.auf.length && passt(s, c));
    const leer = w(c) === 12 && !(si >= 0 && !st.spalten[si].zu.length && +y === 0) ? st.spalten.findIndex((s, i) => i !== si && passt(s, c)) : -1;
    const z = ziel >= 0 ? ziel : leer;
    if (z < 0) { st.hinweis = `${FARBE[f(c)]}${WERT[w(c)]} passt gerade nirgends hin.`; return; }
    quelle(); st.spalten[z].auf.push(...karten); st.zuege++; os.sound('click'); os.flag('karten:gelegt');
  },
  missions: [
    { id: 'karten-ass', seite: 'gut', text: 'Leg bei der Patience ein Ass oben ab.', level: 3, done: 'karten:ass' },
    { id: 'karten-schummel', text: 'Lass Opa bei der Patience schummeln.', level: 1, done: 'karten:schummel' },
    { id: 'karten-tisch', text: 'Wirf beim Kartenspiel den Tisch um.', level: 1, done: 'karten:umwerfen' },
    { id: 'karten-abheben', text: 'Heb bei der Patience fünf Karten ab.', level: 2, done: 'karten:abheben5' },
  ],
});
