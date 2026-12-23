// Prüft alle Programme von Opas PC: Ansichten, Zufallsklicks, Missionen mit nachgewiesenem Klickweg.
import { PROGRAMS, PC_START } from '../public/opas-pc/programs/index.js';
import { WEG } from './opas-pc-wege.mjs';

const kopie = (x) => JSON.parse(JSON.stringify(x));
const ARTEN = new Set(['box', 'text', 'button', 'icon', 'row', 'field', 'check', 'radio', 'tab', 'slider', 'progress', 'art']);
const fehler = [];
const pruefe = (ok, was) => { if (!ok && fehler.length < 60 && !fehler.includes(was)) fehler.push(was); return ok; };
function zufall(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- nachgebautes Betriebssystem ----------
class PC {
  constructor(seed, sys) {
    this.rand = zufall(seed); this.sys = sys || kopie(PC_START); this.flags = new Set(); this.log = []; this.offen = []; this.dialoge = []; this.spaeter = []; this.t = 0;
    this.st = Object.fromEntries(Object.values(PROGRAMS).map((p) => [p.id, kopie(p.init(this.rand))]));
  }
  os(id) {
    const pc = this;
    return {
      sys: pc.sys, arg: pc.offen.find((w) => w.id === id)?.arg ?? null, rand: pc.rand, has: (n) => pc.flags.has(n),
      log(t) { pruefe(typeof t === 'string' && t.length > 5 && /[.!?“)]$/.test(t) && !/undefined|NaN|\[object/.test(t), `${id}: Verlaufszeile kaputt: ${t}`); pruefe(String(t).length <= 160, `${id}: Verlaufszeile länger als 160: ${t}`); pc.log.push(t); },
      flag(n) { pruefe(typeof n === 'string' && !/undefined|NaN/.test(n), `${id}: Flag ${n}`); pc.flags.add(n); },
      open(ziel, arg) { pruefe(PROGRAMS[ziel], `${id} öffnet unbekanntes Programm ${ziel}`); pc.oeffne(ziel, arg); },
      close() { pc.offen = pc.offen.filter((w) => w.id !== id); },
      dialog(d) { pruefe(d.title && d.text && ['info', 'warn', 'error', 'ask'].includes(d.icon) && d.buttons.length && d.buttons.every((b) => b.label && typeof b.action === 'string') && !/undefined|NaN/.test(d.text), `${id}: Meldung unvollständig: ${JSON.stringify(d)}`); pc.dialoge.push({ id, ...d }); if (pc.dialoge.length > 7) pc.dialoge.shift(); },
      notify(a, b) { pruefe(a && b && !/undefined|NaN/.test(a + b), `${id}: Sprechblase ${a} ${b}`); },
      later(s, a) { pruefe(s > 0 && typeof a === 'string', `${id}: later`); if (pc.spaeter.length < 60) pc.spaeter.push({ at: pc.t + s, id, a }); },
      sound(n) { pruefe(['ding', 'error', 'tada', 'click', 'modem', 'mail', 'print', 'trash'].includes(n), `${id}: Ton ${n}`); },
    };
  }
  oeffne(id, arg) { let w = this.offen.find((q) => q.id === id); if (w) this.offen = this.offen.filter((q) => q !== w); else w = { id }; if (arg !== undefined) w.arg = arg; this.offen.push(w); }
  get vorn() { return this.offen.at(-1)?.id; }
  sicht(id = this.vorn) { return PROGRAMS[id].view(this.st[id], this.os(id)); }
  tu(id, a) { PROGRAMS[id].act(this.st[id], a, this.os(id)); }
  warte(s) { for (let i = 0; i < s; i++) { this.t++; const f = this.spaeter.filter((l) => l.at <= this.t); this.spaeter = this.spaeter.filter((l) => l.at > this.t); f.forEach((l) => this.tu(l.id, l.a)); for (const w of [...this.offen]) PROGRAMS[w.id].tick?.(this.st[w.id], this.os(w.id)); } }
}
// Trifft man den Knoten wirklich? (spätere anklickbare Knoten liegen darüber)
function treffbar(nodes, n) {
  const i = nodes.indexOf(n), drueber = nodes.slice(i + 1).filter((m) => m.action && m.x < n.x + n.w && m.x + m.w > n.x && m.y < n.y + n.h && m.y + m.h > n.y);
  let frei = 0;
  for (let x = n.x + 1; x < n.x + n.w; x += 4) for (let y = n.y + 1; y < n.y + n.h; y += 4) if (!drueber.some((m) => x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h)) frei++;
  return frei >= 25;
}
function pruefeSicht(p, pc) {
  const [W, H] = p.size, vorher = JSON.stringify([pc.st[p.id], pc.sys]);
  const nodes = pc.sicht(p.id);
  pruefe(JSON.stringify([pc.st[p.id], pc.sys]) === vorher, `${p.id}: view() verändert den Zustand`);
  pruefe(JSON.stringify(nodes) === JSON.stringify(pc.sicht(p.id)), `${p.id}: view() liefert nicht immer dasselbe`);
  for (const n of nodes) {
    const wo = `${p.id}: ${JSON.stringify({ ...n, html: undefined })}`;
    pruefe(ARTEN.has(n.k), `${wo} unbekannte Art`);
    pruefe([n.x, n.y, n.w, n.h].every(Number.isInteger) && n.w > 0 && n.h > 0, `${wo} keine ganzen Zahlen`);
    pruefe(n.x >= 0 && n.y >= 0 && n.x + n.w <= W && n.y + n.h <= H, `${wo} liegt außerhalb von ${W}x${H}`);
    if (n.action !== undefined) pruefe(typeof n.action === 'string' && n.w >= 28 && n.h >= 28, `${wo} Klickfläche zu klein`);
    pruefe(!/undefined|NaN|\[object/.test(`${n.text ?? ''}${n.html ?? ''}${n.action ?? ''}${n.cls ?? ''}`), `${wo} enthält undefined/NaN`);
    if (n.v !== undefined) pruefe(n.v >= 0 && n.v <= 1, `${wo} v außerhalb`);
    for (const c of (n.cls || '').split(/\s+/).filter(Boolean)) pruefe(c.startsWith('prg-'), `${wo} fremde Klasse ${c}`);
  }
  return nodes;
}

// ---------- 1. Stammdaten ----------
const ids = new Set(), progs = Object.entries(PROGRAMS);
pruefe(progs.length >= 16, `nur ${progs.length} Programme`);
for (const [key, p] of progs) {
  pruefe(p.id === key, `${key}: id passt nicht zum Schlüssel`);
  pruefe(p.title && p.icon?.startsWith('<svg viewBox="0 0 48 48"') && p.icon.endsWith('</svg>'), `${key}: Titel oder Icon fehlt`);
  pruefe(Array.isArray(p.size) && p.size[0] <= 960 && p.size[1] <= 660 && p.size.every(Number.isInteger), `${key}: Größe`);
  pruefe(p.missions?.length > 0, `${key}: keine Missionen`);
  for (const m of p.missions) { pruefe(!ids.has(m.id), `Mission doppelt: ${m.id}`); ids.add(m.id); pruefe(m.text && [1, 2, 3].includes(m.level) && m.done, `${m.id}: unvollständig`); }
}
pruefe(ids.size >= 70, `nur ${ids.size} Missionen`);

// ---------- 2. Zufallsklicks ----------
const KLICKS = 3000; let klicks = 0;
for (const [id, p] of progs) for (const seed of [11, 42]) {
  const pc = new PC(seed), r = zufall(seed * 7919); pc.oeffne(id); if (seed === 42) pc.sys.online = true;
  try {
    for (let i = 0; i < KLICKS; i++) {
      if (r() < 0.004) pc.sys.online = !pc.sys.online;
      if (r() < 0.002) pc.sys.virus = !pc.sys.virus;
      if (r() < 0.003) pc.oeffne(id, ['sofort', 'foto:fuss', 'an:krause', 'fuss', 'korb', 'polka', 'gewinn', 'quatsch'][Math.floor(r() * 8)]);
      if (!pc.offen.some((w) => w.id === id)) pc.oeffne(id);
      pc.offen = pc.offen.filter((w) => w.id === id);
      const d = pc.dialoge.pop();
      if (d && r() < 0.8) { pc.tu(d.id, d.buttons[Math.floor(r() * d.buttons.length)].action); }
      else {
        const nodes = i % 5 === 0 ? pruefeSicht(p, pc) : pc.sicht(id), k = nodes.filter((n) => n.action && !n.off);
        if (!pruefe(k.length, `${id}: Sackgasse, nichts anklickbar`)) break;
        pc.tu(id, k[Math.floor(r() * k.length)].action);
      }
      if (r() < 0.25) pc.warte(1);
      if (i % 50 === 0) { const s = pc.st[id]; pruefe(JSON.stringify(kopie(s)) === JSON.stringify(s) && !JSON.stringify(s).includes('null,null,null'), `${id}: Zustand nicht JSON-fähig`); pruefe(JSON.stringify(s).length < 20000, `${id}: Zustand wächst auf ${JSON.stringify(s).length} Zeichen`); pc.st[id] = kopie(s); }
      klicks++;
    }
    pruefe(Number.isFinite(pc.sys.money) && Array.isArray(pc.sys.files), `${id}: os.sys kaputt`);
  } catch (e) { pruefe(false, `${id}: Ausnahme ${e.stack.split('\n').slice(0, 4).join(' | ')}`); }
}
// Veraltete Aktionen (Klick kommt an, nachdem sich etwas geändert hat) dürfen nie krachen
for (const [id, p] of progs) { const pc = new PC(5); pc.sys.online = true; const alle = new Set(); try { for (let i = 0; i < 300; i++) { const k = pc.sicht(id).filter((n) => n.action); k.forEach((n) => alle.add(n.action)); p.act(pc.st[id], k[Math.floor(pc.rand() * k.length)].action, pc.os(id)); } for (const a of [...alle, '', ':', 'x:y', 'wegja:nix']) p.act(pc.st[id], a, pc.os(id)); pc.sicht(id); } catch (e) { pruefe(false, `${id}: veraltete Aktion: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); } }

// ---------- 3. Missionen ----------
function gehe(prog, weg, seed, online) {
  const pc = new PC(seed); pc.sys.online = online; pc.oeffne(prog);
  let n = 0, sek = 0; const spur = [];
  const schritt = (s) => {
    if (typeof s === 'function') { s(pc).forEach(schritt); return; }
    if (s[0] === '#') { pc.warte(+s.slice(1)); sek += +s.slice(1); return; }
    if (s[0] === '@') { if (pc.vorn !== s.slice(1)) { n++; pc.oeffne(s.slice(1)); } return; }
    spur.push(s); n++;
    if (s[0] === '!') { const d = pc.dialoge.pop(), b = d?.buttons.find((q) => q.label === s.slice(1)); if (!b) throw new Error(`Knopf ${s} fehlt nach ${spur.join(' > ')}`); pc.tu(d.id, b.action); return; }
    if (pc.dialoge.length) throw new Error(`Meldung „${pc.dialoge.at(-1).text}“ versperrt ${s} nach ${spur.join(' > ')}`);
    const da = (a) => { const nodes = pruefeSicht(PROGRAMS[pc.vorn], pc); return nodes.some((q) => q.action === a && !q.off && treffbar(nodes, q)); };
    const hier = pc.vorn, zurueck = () => { pc.warte(6); sek += 6; pruefe(pc.sys.online, `${hier}: Einwahl klappt nicht`); n++; pc.oeffne(hier); };
    if (!da(s) && da('netz:an')) { n++; pc.tu(hier, 'netz:an'); zurueck(); }
    if (!da(s)) throw new Error(`„${s}“ ist in ${pc.vorn} nicht anklickbar nach ${spur.join(' > ')}`);
    pc.tu(hier, s);
    // Offline: das Programm bietet die Einwahl an. Annehmen, zurückgehen, noch einmal klicken
    const d = pc.dialoge.at(-1);
    if (d?.buttons.some((b) => b.action === 'netz:an')) { pc.dialoge.pop(); n++; pc.tu(d.id, 'netz:an'); zurueck(); if (da(s)) { n++; pc.tu(hier, s); } }
  };
  weg.forEach(schritt);
  return { pc, n, sek };
}
const liste = []; const startFlags = new Set();
for (const [id, p] of progs) for (const m of p.missions) {
  if (!pruefe(WEG[m.id], `${m.id}: kein Klickweg hinterlegt`)) continue;
  let kurz = Infinity, lang = 0, sek = 0, off = 0;
  for (const online of [true, false]) for (const seed of [1, 2, 3, 4, 5, 6]) {
    try {
      const e = gehe(id, WEG[m.id], seed, online);
      pruefe(e.pc.flags.has(m.done), `${m.id}: Weg setzt ${m.done} nicht (Start ${seed}, ${online ? 'online' : 'offline'})`);
      if (online) { kurz = Math.min(kurz, e.n); lang = Math.max(lang, e.n); } else off = Math.max(off, e.n); sek = Math.max(sek, e.sek);
    } catch (e) { pruefe(false, `${m.id}: ${e.message}`); }
  }
  liste.push([id, m.id, m.level, kurz === lang ? `${kurz}` : `${kurz} bis ${lang}`, sek, off > lang ? off : 0]);
}
for (const id of Object.keys(WEG)) pruefe(ids.has(id), `Klickweg ohne Mission: ${id}`);

if (process.argv.includes('-v')) for (const [p, m, l, k, s, o] of liste) console.log(`${p.padEnd(9)} ${m.padEnd(28)} Stufe ${l}  ${k} Klicks${o ? ` (offline bis ${o})` : ''}${s ? `, bis ${s} s Wartezeit` : ''}`);
const je = [1, 2, 3].map((l) => liste.filter((q) => q[2] === l).length);
if (fehler.length) { console.error(`${fehler.length} Fehler:\n- ${fehler.join('\n- ')}`); process.exit(1); }
console.log(`Opas PC: ${progs.length} Programme, ${ids.size} Missionen (Stufe 1/2/3: ${je.join('/')}) alle erreichbar, ${klicks} Zufallsklicks ohne Fehler.`);
