// Gemeinsame Bausteine der Programme: Knoten, Menüleiste, Werkzeugleiste, Listen, Statuszeile.
import { SYMBOL } from './_bilder.js';
import { normal, richteEin } from './_welt.js';

const r = Math.round;
export const knoten = (k, x, y, w, h, o) => ({ k, x: r(x), y: r(y), w: r(w), h: r(h), ...o });
export const box = (x, y, w, h, cls) => knoten('box', x, y, w, h, { cls });
export const text = (x, y, w, h, t, cls = '') => knoten('text', x, y, w, h, { text: String(t), cls: `prg-teile-t ${cls}` });
export const knopf = (x, y, w, h, t, action, o = {}) => knoten('button', x, y, w, h, { text: String(t), action, ...o, cls: `prg-teile-k ${o.cls || ''}` });
export const bild = (x, y, w, h, html, action, cls = '') => knoten('art', x, y, w, h, { html, cls: `prg-teile-bild ${cls}`, ...(action ? { action } : {}) });
export const feld = (x, y, w, h, t, action, cls = '') => knoten('field', x, y, w, h, { text: String(t), cls: `prg-teile-k ${cls}`, ...(action ? { action } : {}) });
export const zeile = (x, y, w, h, t, action, an = false, cls = '') => knoten('row', x, y, w, h, { text: String(t), on: !!an, cls: `prg-teile-zeile${an ? ' prg-teile-an' : ''} ${cls}`, ...(action ? { action } : {}) });
export const haken = (x, y, w, h, t, on, action) => knoten('check', x, y, w, h, { text: t, on: !!on, action, cls: 'prg-teile-k' });
export const punkt = (x, y, w, h, t, on, action) => knoten('radio', x, y, w, h, { text: t, on: !!on, action, cls: 'prg-teile-k' });
export const reiter = (x, y, w, h, t, on, action) => knoten('tab', x, y, w, h, { text: t, on: !!on, action, cls: 'prg-teile-k' });
export const balken = (x, y, w, h, v, cls = '') => knoten('progress', x, y, w, h, { v: Math.max(0, Math.min(1, v)), cls });

// Rahmen mit Beschriftung oben links
export const gruppe = (x, y, w, h, titel) => [box(x, y + 9, w, h - 9, 'prg-teile-gruppe'), text(x + 10, y, Math.min(w - 20, titel.length * 9 + 12), 19, titel, 'prg-teile-gruppentitel')];
// Statuszeile am unteren Rand: [[Text, Breite], …], letztes Feld füllt auf
export function status(W, H, teile) {
  const n = [box(0, H - 28, W, 28, 'prg-teile-status')];
  let x = 3;
  teile.forEach(([t, w], i) => { const b = i === teile.length - 1 ? W - x - 3 : w; n.push(text(x, H - 25, b, 22, t, 'prg-teile-statusfeld')); x += b + 3; });
  return n;
}
// Werkzeugleiste: [[symbol, Beschriftung, action, off?], …]
export function werkzeuge(W, y, liste, bw = 78, h = 56) {
  const n = [box(0, y, W, h, 'prg-teile-leiste')];
  liste.forEach((e, i) => {
    if (!e) return;
    const [sym, label, action, off] = e;
    n.push(knoten('art', 4 + i * bw, y + 3, bw - 4, h - 6, { html: `${SYMBOL[sym]}<span>${label}</span>`, action, off: !!off, cls: `prg-teile-wz${off ? ' prg-teile-aus' : ''}`, title: label }));
  });
  return n;
}
// Rollbare Liste. zeichne(eintrag, x, y, w, h, index) liefert Knoten
export function rollliste(st, key, x, y, w, h, zh, eintraege, zeichne) {
  const platz = Math.max(1, Math.floor((h - 4) / zh));
  const max = Math.max(0, eintraege.length - platz);
  const pos = Math.min(max, st.roll?.[key] || 0);
  const n = [box(x, y, w, h, 'prg-teile-liste')];
  eintraege.slice(pos, pos + platz).forEach((e, i) => n.push(...[zeichne(e, x + 2, y + 2 + i * zh, w - (max ? 34 : 4), zh, pos + i)].flat()));
  if (max) {
    n.push(box(x + w - 32, y + 2, 30, h - 4, 'prg-teile-rollbahn'));
    const bahn = h - 4 - 68;
    if (bahn > 24) n.push(box(x + w - 31, y + 36 + r((bahn - 20) * pos / max), 28, 20, 'prg-teile-rollknauf'));
    n.push(knopf(x + w - 32, y + 2, 30, 32, '▲', `roll:${key}:${Math.max(0, pos - Math.max(1, platz - 1))}`, { off: pos === 0 }));
    n.push(knopf(x + w - 32, y + h - 34, 30, 32, '▼', `roll:${key}:${Math.min(max, pos + Math.max(1, platz - 1))}`, { off: pos === max }));
  }
  return n;
}

// Menütitel je nach eingestellter Systemsprache
const SPRACHEN = {
  bayrisch: { Datei: 'Zeig', Bearbeiten: 'Umanand', Ansicht: 'Schau', Extras: 'Gschmarri', Hilfe: 'Hä?', Spiel: 'Gaudi', Einfügen: 'Neistecka' },
  latein: { Datei: 'Tabula', Bearbeiten: 'Mutare', Ansicht: 'Aspectus', Extras: 'Cetera', Hilfe: 'Auxilium', Spiel: 'Ludus', Einfügen: 'Inserere' },
  rueckwaerts: { Datei: 'ietaD', Bearbeiten: 'netiebraeB', Ansicht: 'thcisnA', Extras: 'sartxE', Hilfe: 'efliH', Spiel: 'leipS', Einfügen: 'negüfniE' },
};
function menueleiste(st, W, H, menue, sprache) {
  const n = [box(0, 0, W, 30, 'prg-teile-menue')];
  let x = 4, offen = null;
  for (const [titel, punkte] of Object.entries(menue)) {
    const wort = SPRACHEN[sprache]?.[titel] || titel;
    const w = Math.max(44, wort.length * 9 + 18);
    const an = st.menue === titel;
    n.push(knoten('text', x, 0, w, 30, { text: wort, action: `m:${titel}`, cls: `prg-teile-t prg-teile-mt${an ? ' prg-teile-mt-an' : ''}` }));
    if (an) offen = { x, punkte };
    x += w;
  }
  if (offen) {
    const w = Math.min(W - 8, Math.max(...offen.punkte.map((p) => p[0].length)) * 9 + 44);
    const zh = Math.min(34, Math.floor((H - 40) / offen.punkte.length));
    const mx = Math.min(offen.x, W - w - 4);
    n.push(box(mx, 30, w, offen.punkte.length * zh + 6, 'prg-teile-menuekasten'));
    offen.punkte.forEach(([t, action, off], i) => n.push(knoten('row', mx + 3, 33 + i * zh, w - 6, zh, { text: t, action, off: !!off, cls: `prg-teile-t prg-teile-mp${off ? ' prg-teile-aus' : ''}` })));
  }
  return n;
}

/* Hülle um jedes Programm: Grundfläche, Menü, Rollen, Startargument, Standardmeldungen.
   Zusätzliche Felder: menue(st, os) → { Titel: [[Text, action, off]] }, info (Text), oeffne(st, arg, os) */
export function programm(p) {
  const [W, H] = p.size;
  // Startargument übernehmen (in view auf einer Kopie, in act/tick wirklich)
  const mitArg = (st, os, wirklich) => {
    const arg = os.arg ?? null;
    if (!p.oeffne || arg === null || st.arg === arg) return st;
    const z = wirklich ? st : JSON.parse(JSON.stringify(st));
    z.arg = arg;
    p.oeffne(z, arg, os);
    return z;
  };
  return {
    ...p,
    init(rand) { return { menue: null, roll: {}, arg: null, ...(p.init ? p.init(rand) : {}) }; },
    view(st, os) {
      const nur = { sys: normal(os.sys), arg: os.arg, has: (n) => os.has(n) };
      const z = mitArg(st, nur, false);
      const n = [box(0, 0, W, H, 'prg-teile-grund'), ...p.view(z, nur).flat(9).filter(Boolean)];
      if (p.menue) n.push(...menueleiste(z, W, H, p.menue(z, nur), nur.sys.sprache));
      return n.map((k) => { const o = {}; for (const f in k) if (k[f] !== undefined) o[f] = k[f]; return o; });
    },
    act(st, action, os) {
      richteEin(os.sys);
      mitArg(st, os, true);
      if (action.startsWith('m:')) { const t = action.slice(2); st.menue = st.menue === t ? null : t; return; }
      st.menue = null;
      if (action === 'nix') return;
      if (action === 'netz:an') { os.open('modem', 'sofort'); return; }
      if (action === 'ende') { os.close(); return; }
      if (action === 'info') { os.dialog({ title: `Info über ${p.title}`, text: p.info || 'Version 1.0', icon: 'info', buttons: [{ label: 'OK', action: 'nix' }] }); os.flag('info:gelesen'); return; }
      if (action.startsWith('roll:')) { const [, k, v] = action.split(':'); st.roll[k] = Math.max(0, Number(v) || 0); return; }
      p.act(st, action, os);
    },
    ...(p.tick ? { tick(st, os) { richteEin(os.sys); mitArg(st, os, true); p.tick(st, os); } } : {}),
  };
}
export const meldung = (os, title, t, icon = 'info', buttons = [{ label: 'OK', action: 'nix' }]) => os.dialog({ title, text: t, icon, buttons });
