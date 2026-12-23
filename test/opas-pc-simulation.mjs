// Zielstrebige Bots spielen Opas PC ohne Netz: Sie kennen den kürzesten Klickweg ihrer Aufträge und ziehen ehrlich dorthin.
// Misst, wie viel gelingt.  node test/opas-pc-simulation.mjs [modus=klassisch,opa] [n=3,4,6,8] [partien=20] [dauer=90] [solo=1] [gegen=0.4] [mit=0.25] [einig=0]
import { fileURLToPath } from 'node:url';
import { OpasPC, OS } from '../src/opas-pc/game.js';
import { MODI } from '../public/opas-pc/system/modi.js';
import { WEG, WEG_SYSTEM } from './opas-pc-wege.mjs';

const WEGE = { ...WEG, ...WEG_SYSTEM };
export const zufall = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let gehoert = () => {}; // erfährt jeden Klick
const klickAlt = OS.click; OS.click = (pc, h, io, at) => { gehoert(h, pc); klickAlt(pc, h, io, at); };

// Ein Weg zu einem Auftrag: weiß, was als Nächstes angeklickt werden muss
class Plan {
  constructor(m, g) { this.m = m; this.g = g; this.neu(); }
  neu() { this.rest = [...(WEGE[this.m.id] || [])]; this.cur = this.m.prog; this.fehlt = 0; this.bis = 0; }
  schritt() {
    const pc = this.g.d.pc;
    while (typeof this.rest[0] === 'function') { try { this.rest.splice(0, 1, ...this.rest[0]({ st: pc.progs, sys: pc.sys, os: (id) => OS.api(pc, id, this.g.io()) })); } catch { this.neu(); return this.rest[0]; } }
    return this.rest[0];
  }
  klick(h, pc) {
    const s = this.rest[0]; if (typeof s !== 'string') return;
    const knopf = h.t === 'dbtn' && pc.wins.find((w) => w.key === h.layer)?.dlg.buttons[h.arg];
    if ((h.t === 'node' && h.id === this.cur && h.arg === s) || (knopf && s === `!${knopf.label}`) || s === `>${h.t}${h.t === 'ctx' ? `:${h.arg}` : ''}`) { this.rest.shift(); this.fehlt = 0; }
  }
  // Fläche, zu der dieser Auftrag jetzt will; null = abwarten
  ziel(layers) {
    const { pc } = this.g.d, s = this.schritt(), alle = layers.flatMap((l) => l.hits), z = this.g.d.z;
    const frei = (h) => { if (!h) return null; let best = null, d = 1e9; for (const a of [0.5, 0.3, 0.7, 0.12, 0.88]) for (const b of [0.5, 0.25, 0.75, 0.1, 0.9]) { const x = h.x + h.w * a, y = h.y + h.h * b; if (OS.hit(layers, x, y)?.key !== h.key) continue; const e = Math.hypot(x - h.x - h.w / 2, y - h.y - h.h / 2) + Math.hypot(x - z.x, y - z.y) * (h.w > 200 ? 1 : 0.05); if (e < d) { d = e; best = { x, y, key: h.key }; } } return best; };
    const erste = (f) => { for (const h of alle) if (f(h)) { const q = frei(h); if (q) return q; } return null; };
    if (s === undefined) { if (++this.fehlt > 20) this.neu(); return null; }
    if (s[0] === '#') { this.bis ||= pc.t + +s.slice(1); if (pc.t >= this.bis) { this.bis = 0; this.rest.shift(); } return null; }
    if (s[0] === '@') { this.cur = s.slice(1); this.rest.shift(); return this.ziel(layers); }
    const oben = pc.wins.filter((w) => !w.min).at(-1);
    if (oben?.dlg) {
      const i = oben.dlg.buttons.findIndex((b) => s === `!${b.label}`), netz = oben.dlg.buttons.findIndex((b) => b.action === 'netz:an');
      const mein = i >= 0 ? i : oben.id === this.cur && netz >= 0 ? netz : -1;
      if (mein >= 0) return erste((h) => h.t === 'dbtn' && h.layer === oben.key && h.arg === mein);
      if (oben.id === this.cur) return erste((h) => h.t === 'dbtn' && h.layer === oben.key && h.arg === oben.dlg.buttons.length - 1); // stört
    }
    if (s[0] === '!') { if (++this.fehlt > 8) this.neu(); return null; }
    if (s[0] === '>') {
      const [art, arg] = s.slice(1).split(':'), da = erste((h) => h.t === art && (arg === undefined || h.arg === arg));
      if (da || art === 'start') return da;
      if (++this.fehlt > 6) this.neu(); return null;
    }
    const w = pc.wins.find((q) => q.id === this.cur && !q.dlg);
    if (w && !w.min) {
      const da = erste((h) => h.t === 'node' && h.id === this.cur && h.arg === s); if (da) { this.fehlt = 0; return da; }
      if (w.load || w.hang) return null;
      if (oben !== w && !oben?.dlg) return erste((h) => h.t === 'focus' && h.arg === w.key) || erste((h) => h.t === 'task' && h.arg === w.key);
      if (oben?.dlg) return erste((h) => h.t === 'dbtn' && h.layer === oben.key && h.arg === oben.dlg.buttons.length - 1) || erste((h) => h.t === 'close' && h.layer === oben.key);
      const an = erste((h) => h.t === 'node' && h.id === this.cur && h.arg === 'netz:an'); if (an) return an;
      if (++this.fehlt > 12) this.neu(); return null;
    }
    if (w) return erste((h) => h.t === 'task' && h.arg === w.key);
    const nah = [erste((h) => h.t === 'open' && h.arg === this.cur), erste((h) => h.t === 'icon' && pc.icons[h.arg]?.id === this.cur && (this.cur !== 'dateien' || !pc.icons[h.arg].korb))].filter(Boolean);
    if (nah.length) return nah[0];
    if (this.cur === 'sys-notiz') return erste((h) => h.t === 'min');
    if (pc.menu?.k === 'start') return erste((h) => h.t === 'all');
    return erste((h) => h.t === 'start');
  }
}

export function partie({ modus, n, seed, dauer = 90, solo = false, ruck = true, gegen = 0.4, mit = 0.25, einig = true }) {
  let t = 0; const queue = [], r = zufall(seed), erfolg = { klicks: 0, rucke: 0, griff: 0, je: {} };
  const g = new OpasPC('SIMU', { rand: zufall(seed * 31 + 7), now: () => t, ticker: () => () => {}, schedule: (ms, fn) => { const j = { at: t + ms, fn }; queue.push(j); return j; }, cancel: (j) => { const i = queue.indexOf(j); if (i >= 0) queue.splice(i, 1); }, emit: () => {} });
  const vor = (ms) => { const end = t + ms; for (;;) { queue.sort((a, b) => a.at - b.at); if (!queue[0] || queue[0].at > end) break; const j = queue.shift(); t = j.at; j.fn(); } t = end; };
  const ids = Array.from({ length: n }, (_, i) => `p${i}`); ids.forEach((id) => g.join(id, id));
  g.message('p0', { t: 'settings', patch: { modus, dauer, runden: 1, familie: seed % 2 === 0 } }); g.message('p0', { t: 'start' }); g.weiter(); g.weiter();
  const d = g.d, ziele = new Map(); // Auftrag -> Plan, je Person
  const bots = ids.map((id, i) => ({ id, i, ab: 0, z: null, pause: 0, plan: null, plaene: [] }));
  const offen = (b) => { const a = d.auftrag[b.id]; return (a ? [a.haupt, a.neben] : d.gruppe.filter((m) => !d.lager || m.lager === d.lager[b.id])).filter((m) => m && !m.fertig); };
  gehoert = (h, pc) => { if (pc !== d.pc) return; erfolg.klicks++; if (process.env.SPUR) console.log(d.t.toFixed(1), h.t, h.id || '', h.t === 'icon' ? pc.icons[h.arg].id : h.arg, d.ruck ? `Ruck ${d.ruck.wer}` : '', '| Pläne', bots.map((b) => b.plan && `${b.plan.m.id}>${b.plan.rest[0]}`).join(' ')); for (const b of bots) b.plaene.forEach((p) => p.klick(h, pc)); };
  let layers = null, um = -1;
  while (g.phase === 'zerren') {
    vor(50); if (g.phase !== 'zerren') break;
    if (d.t > um) { layers = d.pc.screen ? null : OS.layout(d.pc); um = d.t + 0.15; }
    const z = d.z, opa = d.opa && d.opa.k !== 'weg' && !(d.opa.k === 'kommt' && d.opa.bis - d.t > 2);
    for (const b of bots) {
      if (solo && b.i) continue;
      if (d.t >= b.ab) { // alle paar Zehntel neu hinschauen
        b.ab = d.t + 0.25 + r() * 0.25; const auf = offen(b);
        b.plaene = auf.map((m) => b.plaene.find((p) => p.m === m) || new Plan(m, g));
        if (!b.plaene.includes(b.plan)) b.plan = null;
        // wer ein offenes Programm hat, macht dort weiter, sonst meist erst das Kleine
        const vorn = d.pc.wins.filter((w) => !w.min).at(-1)?.id, hier = b.plaene.find((p) => p.cur === vorn);
        if (hier) b.plan = hier; else b.plan ||= b.plaene[!einig && d.gruppe.length ? Math.floor(r() * b.plaene.length) : d.achsen || d.lager || d.maulwurf ? 0 : r() < 0.7 ? b.plaene.length - 1 : 0] || null;
        b.z = layers && b.plan ? b.plan.ziel(layers) : null; b.w = (r() - 0.5) * 0.5;
        if (r() < 0.04) b.pause = d.t + 1; // mal kurz abgelenkt
      }
      let x = 0, y = 0;
      if (b.z && d.t > b.pause && !opa) {
        const dx = b.z.x - z.x - z.vx * 0.12, dy = b.z.y - z.y - z.vy * 0.12, l = Math.hypot(dx, dy), f = l < 5 ? 0 : Math.min(1, l / 80);
        const w = Math.atan2(dy, dx) + b.w; x = Math.cos(w) * f; y = Math.sin(w) * f;
        const s = d.stoer?.k; // wer aufpasst, zieht passend zur Störung
        if (s === 'spiegel') x = -x; if (s === 'kopf') y = -y; if (s === 'dreh') [x, y] = [y, -x];
        if (s === 'kreisel') { const q = (d.t - d.stoer.seit) * 0.55, c = Math.cos(q), v = Math.sin(q); [x, y] = [x * c + y * v, -x * v + y * c]; }
        if (ruck && l > 60 && g.message(b.id, { t: 'ruck' })) { erfolg.rucke++; erfolg.je[b.id] = (erfolg.je[b.id] || 0) + 1; }
      }
      // Ruckt jemand anderes, entscheidet sich jeder einmal je Ruck: dagegenhalten, mitziehen oder weiter am eigenen Ziel ziehen.
      // Der Maulwurf bremst öfter. Gezogen wird nach dem Faden, den alle sehen, mit etwas Ungenauigkeit.
      if (d.ruck && d.ruck.wer !== b.id) {
        if (b.bei !== d.rucke) { b.bei = d.rucke; const q = r(), bremst = b.id === d.maulwurf ? Math.min(1, gegen * 2) : gegen; b.art = q < bremst ? -1 : q < bremst + mit ? 1 : 0; }
        const v = g.zug[d.ruck.wer];
        if (b.art && v && (v.x || v.y) && d.t > b.pause && !opa) { const w = Math.atan2(v.y, v.x) + (b.w || 0) * 2; x = Math.cos(w) * b.art; y = Math.sin(w) * b.art; }
      }
      g.message(b.id, { t: 'zug', x, y });
    }
    if (d.ruck) erfolg.griff += 0.05; g.takt(0.05);
  }
  gehoert = () => {};
  const haupt = Object.values(d.auftrag).map((a) => a.haupt).filter(Boolean), neben = Object.values(d.auftrag).map((a) => a.neben).filter(Boolean);
  g.werte(); const punkte = g.players.map((p) => p.score); g.dispose();
  return { ...erfolg, haupt: haupt.map((m) => [m.id, !!m.fertig]), neben: neben.map((m) => [m.id, !!m.fertig]), gruppe: d.gruppe.map((m) => [m.id, !!m.fertig]), zeilen: d.pc.log, punkte, erwischt: Object.values(d.erwischt).reduce((a, b) => a + b, 0) };
}
export function messe({ partien = 20, ...o }) {
  const q = Array.from({ length: partien }, (_, i) => partie({ ...o, seed: i * 101 + 13 })), teil = (k) => { const a = q.flatMap((x) => x[k]); return a.length ? a.filter((x) => x[1]).length / a.length : null; };
  return { haupt: teil('haupt'), neben: teil('neben'), gruppe: teil('gruppe'), klicks: q.reduce((a, x) => a + x.klicks, 0) / partien, rucke: q.reduce((a, x) => a + x.rucke, 0) / partien, griff: q.reduce((a, x) => a + x.griff, 0) / Math.max(1, q.reduce((a, x) => a + x.rucke, 0)), ohne: q.reduce((a, x) => a + (o.n - Object.keys(x.je).length), 0) / partien / o.n, q };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = Object.fromEntries(process.argv.slice(2).map((x) => x.split('='))), pz = (v) => (v === null ? '   –' : `${Math.round(v * 100)} %`.padStart(5));
  const nie = {};
  for (const modus of (a.modus || Object.keys(MODI).join()).split(',')) for (const n of (a.n || '3,4,6,8').split(',').map(Number)) {
    if (n < MODI[modus].min) continue;
    const m = messe({ modus, n, partien: +(a.partien || 20), dauer: +(a.dauer || 90), solo: a.solo === '1', ruck: a.ruck !== '0', einig: a.einig !== '0', ...(a.gegen ? { gegen: +a.gegen } : {}), ...(a.mit ? { mit: +a.mit } : {}) });
    console.log(`${modus.padEnd(10)} ${n} Leute  Haupt ${pz(m.haupt)}  Neben ${pz(m.neben)}  Liste ${pz(m.gruppe)}  ${m.klicks.toFixed(0)} Klicks, ${m.rucke.toFixed(1)} Rucke zu ${m.griff.toFixed(1)} s (${pz(m.ohne)} ohne), Punkte ${Math.min(...m.q.flatMap((x) => x.punkte))} bis ${Math.max(...m.q.flatMap((x) => x.punkte))}, erwischt ${(m.q.reduce((s, x) => s + x.erwischt, 0) / m.q.length).toFixed(1)}`);
    if (a.zeilen) for (const x of m.q.slice(0, +a.zeilen)) console.log(x.zeilen.map((z) => `      ${z.m} ${z.text}${z.n > 1 ? ` (${z.n})` : ''}`).join('\n'), '\n');
    if (a.solo === '1') m.q.forEach((x) => [x.haupt[0], x.neben[0]].filter(Boolean).forEach(([id, ok]) => { (nie[id] ||= [0, 0])[ok ? 0 : 1]++; }));
  }
  if (a.solo === '1') console.log('allein nicht geschafft:', Object.entries(nie).filter(([, v]) => v[1]).map(([id, v]) => `${id} ${v[0]}/${v[0] + v[1]}`).join(', '));
  process.exit(0);
}
