// Maulwurfsfeld: richtiges Minenfeld-Spiel. Umschalter Schaufel/Fähnchen, weil es nur einen Klick gibt.
import { programm, box, text, knopf, bild, status, knoten } from './_teile.js';
import { wahl } from './_welt.js';

const W = 460, H = 520;
const STUFE = { klein: [6, 6, 4, 50, 'Vorgarten'], mittel: [9, 9, 10, 36, 'Schrebergarten'], gross: [12, 9, 22, 35, 'Golfplatz'] };
const GESICHT = (m) => `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#ffd94a" stroke="#4a3b00" stroke-width="2"/>${m}</svg>`;
const G = {
  spiel: GESICHT('<circle cx="17" cy="20" r="3"/><circle cx="31" cy="20" r="3"/><path d="M14 30q10 9 20 0" fill="none" stroke="#222" stroke-width="3"/>'),
  aus: GESICHT('<path d="M13 16l7 7M20 16l-7 7M28 16l7 7M35 16l-7 7M15 35q9-9 18 0" fill="none" stroke="#222" stroke-width="3"/>'),
  sieg: GESICHT('<path d="M9 17h30v4q-3 7-8 7t-7-6q-2 6-7 6t-8-7z" fill="#222"/><path d="M15 32q9 8 18 0" fill="none" stroke="#222" stroke-width="3"/>'),
};
const MAULWURF = '<svg viewBox="0 0 40 40"><path d="M3 37q17-26 34 0z" fill="#8a5a2c"/><ellipse cx="20" cy="20" rx="10" ry="12" fill="#3b3440"/><circle cx="20" cy="17" r="4" fill="#ff9db0"/><circle cx="14" cy="11" r="1.800" fill="#fff"/><circle cx="26" cy="11" r="1.800" fill="#fff"/><path d="M8 27l-3-5M10 26l-1-6M32 27l3-5M30 26l1-6" stroke="#ff9db0" stroke-width="3" stroke-linecap="round"/></svg>';
const FAHNE = '<svg viewBox="0 0 40 40"><path d="M16 6v26" stroke="#333" stroke-width="3"/><path d="M17 6l16 8-16 8z" fill="#e02a1f" stroke="#7a120c"/><path d="M8 34h18" stroke="#333" stroke-width="4"/></svg>';
const SCHAUFEL = '<svg viewBox="0 0 40 40"><path d="M27 5l8 8M31 9L18 22" stroke="#7a5430" stroke-width="4"/><path d="M12 17l11 11q-5 9-18 7-2-13 7-18z" fill="#a9b4be" stroke="#456" stroke-width="2"/></svg>';
const leer = (stufe) => ({ stufe, minen: [], offen: [], fahne: [], lage: 'spiel', zeit: 0 });
const umfeld = (i, b, h) => { const x = i % b, y = Math.floor(i / b), r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && nx < b && ny >= 0 && ny < h) r.push(ny * b + nx); } return r; };
const zahl = (st, i, b, h) => umfeld(i, b, h).filter((j) => st.minen.includes(j)).length;

export default programm({
  id: 'minen', title: 'Maulwurfsfeld', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M3 45q21-34 42 0z" fill="#8a5a2c" stroke="#4d3014" stroke-width="2"/><ellipse cx="24" cy="24" rx="12" ry="15" fill="#3b3440"/><circle cx="24" cy="20" r="5" fill="#ff9db0"/><circle cx="17" cy="13" r="2" fill="#fff"/><circle cx="31" cy="13" r="2" fill="#fff"/><path d="M8 32l-3-7M12 31l-1-8M40 32l3-7M36 31l1-8" stroke="#ff9db0" stroke-width="4" stroke-linecap="round"/></svg>',
  info: 'Maulwurfsfeld. Heinz’ Rekord: 11 Sekunden, dann kam der Maulwurf.',
  init: () => ({ ...leer('mittel'), modus: 'graben', siege: 0 }),
  menue: () => ({ Spiel: [['Neues Spiel', 'neu'], ['Vorgarten (leicht)', 'stufe:klein'], ['Schrebergarten (mittel)', 'stufe:mittel'], ['Golfplatz (schwer)', 'stufe:gross'], ['Beenden', 'ende']], Hilfe: [['Info über Maulwurfsfeld', 'info']] }),
  view(st, os) {
    const [b, h, m, z] = STUFE[st.stufe];
    const n = [box(12, 38, W - 24, 62, 'prg-minen-kopf'), text(24, 48, 96, 42, String(Math.max(0, m - st.fahne.length)).padStart(3, '0'), 'prg-minen-anzeige'), knoten('art', 202, 42, 56, 54, { html: G[st.lage], action: 'neu', cls: 'prg-teile-bild prg-minen-gesicht' }), text(W - 120, 48, 96, 42, String(Math.min(999, st.zeit)).padStart(3, '0'), 'prg-minen-anzeige')];
    n.push(knoten('art', 12, 106, 214, 44, { html: `${SCHAUFEL}<span>Graben</span>`, action: 'modus:graben', cls: `prg-minen-modus${st.modus === 'graben' ? ' prg-minen-modus-an' : ''}` }), knoten('art', 234, 106, 214, 44, { html: `${FAHNE}<span>Fähnchen</span>`, action: 'modus:fahne', cls: `prg-minen-modus${st.modus === 'fahne' ? ' prg-minen-modus-an' : ''}` }));
    const ox = Math.floor((W - b * z) / 2), oy = 156 + Math.floor((330 - h * z) / 2);
    n.push(box(ox - 4, oy - 4, b * z + 8, h * z + 8, 'prg-minen-rand'));
    for (let i = 0; i < b * h; i++) {
      const x = ox + (i % b) * z, y = oy + Math.floor(i / b) * z, offen = st.offen.includes(i), mine = st.minen.includes(i);
      if (st.lage !== 'spiel' && mine) n.push(bild(x, y, z, z, st.lage === 'sieg' ? FAHNE : MAULWURF, null, `prg-minen-auf${st.lage === 'aus' ? ' prg-minen-bumm' : ''}`));
      else if (offen) { const k = zahl(st, i, b, h); n.push(text(x, y, z, z, k || '', `prg-minen-auf prg-minen-z${k}`)); }
      else if (st.fahne.includes(i)) n.push(bild(x, y, z, z, FAHNE, st.lage === 'spiel' ? `feld:${i}` : null, 'prg-minen-zu'));
      else n.push(knoten('box', x, y, z, z, { cls: 'prg-minen-zu', ...(st.lage === 'spiel' ? { action: `feld:${i}` } : {}) }));
    }
    n.push(...status(W, H, [[STUFE[st.stufe][4], 130], [st.lage === 'sieg' ? 'Garten gerettet!' : st.lage === 'aus' ? 'Ein Maulwurf! Verloren.' : `${st.offen.length} Felder umgegraben`]]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':');
    if (was === 'neu') Object.assign(st, leer(st.stufe));
    else if (was === 'stufe' && STUFE[x]) { Object.assign(st, leer(x)); os.flag(`minen:${x}`); }
    else if (was === 'modus') st.modus = x === 'fahne' ? 'fahne' : 'graben';
    else if (was === 'feld' && st.lage === 'spiel') {
      const [b, h, m] = STUFE[st.stufe], i = +x;
      if (!(i >= 0 && i < b * h) || st.offen.includes(i)) return;
      if (st.modus === 'fahne') { const j = st.fahne.indexOf(i); if (j >= 0) st.fahne.splice(j, 1); else st.fahne.push(i); if (st.fahne.length === 5) { os.flag('minen:fahnen5'); os.log('Fünf Fähnchen in den Garten gesteckt, rein nach Gefühl.'); } return; }
      if (st.fahne.includes(i)) return;
      if (!st.minen.length) { const nah = [i, ...umfeld(i, b, h)], frei = []; for (let j = 0; j < b * h; j++) if (!nah.includes(j)) frei.push(j); for (let k = 0; k < m; k++) st.minen.push(frei.splice(Math.floor(os.rand() * frei.length), 1)[0]); }
      if (st.minen.includes(i)) { st.lage = 'aus'; os.sound('error'); os.flag('minen:bumm'); os.log(wahl(os, ['Beim Maulwurfsfeld auf einen Maulwurf getreten.', 'Den Maulwurf ausgegraben. Beide haben sich erschrocken.', `Beim Maulwurfsfeld nach ${st.offen.length} Feldern verloren und die Maus beschuldigt.`])); return; }
      const reihe = [i];
      while (reihe.length) { const j = reihe.pop(); if (st.offen.includes(j)) continue; st.offen.push(j); const f = st.fahne.indexOf(j); if (f >= 0) st.fahne.splice(f, 1); if (!zahl(st, j, b, h)) for (const k of umfeld(j, b, h)) if (!st.offen.includes(k)) reihe.push(k); }
      os.flag('minen:gegraben');
      if (st.offen.length >= 40) os.flag('minen:40');
      if (st.offen.length === b * h - m) { st.lage = 'sieg'; st.siege++; os.sound('tada'); os.flag('minen:sieg'); os.log(`Maulwurfsfeld (${STUFE[st.stufe][4]}) in ${st.zeit} Sekunden gewonnen. Gerda wurde sofort informiert.`); }
    }
  },
  tick(st) { if (st.lage === 'spiel' && st.offen.length) st.zeit++; },
  missions: [
    { id: 'minen-bumm', text: 'Tritt im Maulwurfsfeld auf einen Maulwurf.', level: 2, done: 'minen:bumm' },
    { id: 'minen-sieg', seite: 'gut', text: 'Gewinne eine Runde Maulwurfsfeld. Der Vorgarten reicht.', level: 3, done: 'minen:sieg' },
    { id: 'minen-fahnen', text: 'Steck fünf Fähnchen ins Maulwurfsfeld.', level: 3, done: 'minen:fahnen5' },
  ],
});
