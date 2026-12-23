// Betriebssystem „Fenster 2002“: Layout, Treffertest, Fensterverwaltung und das os-Objekt für Programme.
// Rein und ohne DOM: Server und Client benutzen dieselbe Datei. Der gesamte Zustand steckt in `pc` (JSON).
export const W = 1024, H = 768, BAR = 40, DESK = H - BAR;
export const TITLE = 30, EDGE = 4;
export const START_MINUTE = 14 * 60 + 2; // Opas Nachmittag beginnt um 14:02
const SECONDS_PER_MINUTE = 3;            // drei echte Sekunden sind eine Minute bei Opa
const MAX_DIALOGS = 7, MAX_LOG = 60;
const r2 = (n) => Math.round(n * 100) / 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
export const minuteOf = (pc) => START_MINUTE + Math.floor(pc.t / SECONDS_PER_MINUTE);
export const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Zustand, den sich alle Programme teilen (falls die Programme keinen eigenen Startzustand mitbringen)
const PLAIN = { wallpaper: 'wiese', volume: 40, online: false, virus: false, money: 1284.5, files: [], trash: [], printed: [], mode: 'normal' };

const DAYS = ['Montag, 4. März 2002', 'Dienstag, 14. Mai 2002', 'Mittwoch, 19. Juni 2002', 'Donnerstag, 5. September 2002', 'Freitag, 13. Dezember 2002'];
const FILES = ['einkauf', 'passwoerter', 'kegeln', 'brief', 'wetter', 'rezept'];
const FILE_NAMES = { einkauf: 'Einkaufszettel', passwoerter: 'PASSWÖRTER geheim', kegeln: 'Kegelabend', brief: 'Brief ans Amt (3)', wetter: 'Wetter aufschreiben', rezept: 'Rezept Kopie Kopie' };

const POPUPS = [
  ['Herzlichen Glückwunsch!', 'Sie sind der 1.000.000. Besucher! Ihr Gewinn: ein Kugelschreiber.', 'Gewinn abholen', 'Kugelschreiber gewonnen. Opa hat dafür seine Adresse angegeben.'],
  ['Ihr Computer ist zu langsam', 'Klicken Sie hier, um ihn 300 % schneller zu machen!', 'Schneller machen', 'Computer angeblich 300 % schneller gemacht.'],
  ['Einsame Gartenzwerge in Ihrer Nähe', 'Gudrun (38 cm) möchte Sie kennenlernen.', 'Gudrun schreiben', 'Einem Gartenzwerg namens Gudrun geschrieben.'],
];

// start: Anfangszustand von os.sys, papers: Kennungen der Hintergrundbilder
export function createOS(programs, { start = PLAIN, papers = ['wiese'] } = {}) {
  const PAPERS = papers;
  const list = Object.entries(programs).filter(([, p]) => p && typeof p.view === 'function').map(([id, p]) => ({ ...p, id, ref: p }));
  const P = Object.fromEntries(list.map((p) => [p.id, p]));
  const size = (id) => { const s = P[id]?.size || [480, 320]; return [clamp(Math.round(s[0]) || 480, 160, 960), clamp(Math.round(s[1]) || 320, 80, 660)]; };
  const init = (id, rand) => { try { return copy(P[id].ref.init?.(rand)) ?? {}; } catch { return {}; } };

  // ---------- Neuer Tag bei Opa ----------
  function fresh({ rand, round = 1, family = true, pannen = true, endless = false }) {
    const pick = (a) => a[Math.floor(rand() * a.length)];
    const mix = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const pc = { t: 0, day: DAYS[(round - 1) % DAYS.length], sys: copy(start), flags: {}, log: [], progs: {}, wins: [], balloons: [], later: [], icons: [],
      menu: null, grab: null, screen: null, n: 0, busy: 0, idle: 0, pannen: [], endless };
    pc.sys.wallpaper = PAPERS[(round - 1 + Math.floor(rand() * 2)) % PAPERS.length];
    pc.sys.mode = family ? 'familie' : 'normal';
    for (const p of list) pc.progs[p.id] = init(p.id, rand);
    // Symbole: jeder Tag sieht anders aus
    const items = [...mix(list.filter((p) => p.desktop).map((p) => ({ id: p.id }))), ...mix(FILES).slice(0, 3).map((f) => ({ id: 'sys-notiz', arg: f, label: FILE_NAMES[f], file: true }))].filter((i) => P[i.id]);
    if (P.dateien) items.splice(2, 0, { id: 'dateien', arg: 'papierkorb', label: 'Papierkorb', korb: true });
    const style = pick(['links', 'rechts', 'verstreut']);
    const cells = [];
    for (let c = 0; c < 9; c++) for (let r = 0; r < 7; r++) cells.push([c, r]);
    const spots = style === 'verstreut' ? mix(cells.filter(([c, r]) => c < 7 || r < 5)) : cells;
    pc.icons = items.map((it, i) => { const [c, r] = spots[i % spots.length]; return { ...it, x: style === 'rechts' ? W - 110 - c * 106 : 14 + c * 106, y: 14 + r * 98 }; });
    if (pannen) {
      const kinds = mix(['update', 'hang', 'blue', 'tipp', 'drucker', 'hang', 'tipp']);
      let at = 16 + rand() * 10;
      for (const k of kinds.slice(0, 4)) { pc.pannen.push({ at: r2(at), k }); at += 17 + rand() * 12; }
    }
    return pc;
  }

  // ---------- os-Objekt ----------
  // In view: alles nur lesend, Schreibversuche verpuffen
  const readOnly = (pc, id) => ({ sys: pc.sys, arg: pc.wins.find((w) => w.id === id && !w.dlg)?.arg ?? null, has: (f) => Object.hasOwn(pc.flags, f), rand: () => 0.5,
    log() {}, flag() {}, open() {}, close() {}, dialog() {}, notify() {}, later() {}, sound() {} });
  function api(pc, id, io) {
    return { ...readOnly(pc, id), rand: io.rand,
      log: (text) => log(pc, text, id),
      flag: (name) => { if (name && !Object.hasOwn(pc.flags, name)) pc.flags[String(name)] = r2(pc.t); },
      open: (other, arg) => open(pc, other, arg, io),
      close: () => { pc.wins = pc.wins.filter((w) => w.id !== id || w.dlg); if (pc.grab && !pc.wins.some((w) => w.key === pc.grab.key)) pc.grab = null; },
      dialog: (d) => dialog(pc, id, d, io),
      notify: (title, text) => notify(pc, title, text, io),
      later: (seconds, action) => { if (pc.later.length < 60) pc.later.push({ at: r2(pc.t + clamp(Number(seconds) || 0, 0, 600)), id, action: String(action) }); },
      sound: (name) => io.sound?.(String(name)),
    };
  }
  function log(pc, text, id = null) {
    text = String(text ?? '').slice(0, 160); if (!text) return;
    const last = pc.log.at(-1), win = id && pc.wins.find((w) => w.id === id && !w.dlg);
    if (win) win.los = true; // in diesem Fenster ist schon etwas passiert
    if (last?.text === text) { last.n = (last.n || 1) + 1; return; }
    pc.log.push({ m: minuteOf(pc), text, id });
    if (pc.log.length > MAX_LOG) pc.log.shift();
  }
  function notify(pc, title, text, io) {
    pc.balloons.push({ n: ++pc.n, title: String(title ?? '').slice(0, 60), text: String(text ?? '').slice(0, 160), until: r2(pc.t + 7) });
    if (pc.balloons.length > 2) pc.balloons.shift();
    io.sound?.('ding');
  }
  function dialog(pc, id, d, io) {
    const buttons = (Array.isArray(d?.buttons) && d.buttons.length ? d.buttons : [{ label: 'OK' }]).slice(0, 5).map((b) => ({ label: String(b?.label ?? 'OK').slice(0, 40), action: b?.action == null ? null : String(b.action) }));
    const dlg = { title: String(d?.title ?? P[id]?.title ?? 'Fenster 2002').slice(0, 60), text: String(d?.text ?? '').slice(0, 400), icon: ['info', 'warn', 'error', 'ask'].includes(d?.icon) ? d.icon : 'info', buttons };
    const widths = buttons.map((b) => Math.max(84, b.label.length * 8 + 26));
    const w = clamp(widths.reduce((a, b) => a + b + 8, 0) + 32, 380, 940);
    const lines = dlg.text.split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / ((w - 110) / 7))), 0);
    const h = TITLE + 18 + Math.max(44, lines * 18) + 16 + 32 + 16;
    const k = pc.n % 5;
    pc.wins.push({ key: `d${++pc.n}`, id, dlg, w, h, bw: widths, x: Math.round(clamp((W - w) / 2 + k * 22 - 44, 0, W - w)), y: Math.round(clamp((DESK - h) / 2 + k * 20 - 60, 0, DESK - h)) });
    const all = pc.wins.filter((x) => x.dlg);
    if (all.length > MAX_DIALOGS) pc.wins.splice(pc.wins.indexOf(all[0]), 1);
    pc.menu = null;
    io.sound?.(dlg.icon === 'error' ? 'error' : 'ding');
  }
  function open(pc, id, arg, io) {
    if (!P[id]) { dialog(pc, '$', { title: 'Fenster 2002', text: `Das Programm „${String(id).slice(0, 30)}“ wurde nicht gefunden. Vielleicht hat Opa es weggeräumt.`, icon: 'error' }, io); return; }
    pc.menu = null;
    let win = pc.wins.find((x) => x.id === id && !x.dlg);
    if (win) { win.min = false; if (arg !== undefined) win.arg = copy(arg); front(pc, win.key); return; }
    const [cw, ch] = size(id), w = cw + EDGE * 2, h = ch + TITLE + EDGE, k = pc.n % 6;
    win = { key: `w${++pc.n}`, id, w, h, x: Math.max(0, Math.min(96 + k * 34, W - w)), y: Math.max(0, Math.min(18 + k * 30, DESK - h)), min: false, load: r2(pc.t + 0.7), auf: r2(pc.t) };
    if (arg !== undefined) win.arg = copy(arg);
    pc.wins.push(win); pc.busy = win.load;
  }
  // nach vorn holen, die Meldungsfenster des Programms bleiben davor
  function front(pc, key) {
    const w = pc.wins.find((x) => x.key === key); if (!w) return;
    const mine = w.dlg ? [] : pc.wins.filter((x) => x.dlg && x.id === w.id);
    pc.wins = [...pc.wins.filter((x) => x !== w && !mine.includes(x)), w, ...mine];
  }

  // ---------- Programme sicher ausführen ----------
  function guarded(pc, id, io, fn) {
    const p = P[id]; if (!p) return;
    const before = JSON.stringify([pc.progs[id], pc.sys]);
    try { fn(p.ref, pc.progs[id], api(pc, id, io)); if (JSON.stringify([pc.progs[id], pc.sys]) === undefined) throw new Error('Zustand'); }
    catch (err) { const [, sys] = JSON.parse(before); pc.sys = sys; crash(pc, id, io, err); }
  }
  function crash(pc, id, io, err) {
    io.error?.(id, err);
    pc.progs[id] = init(id, io.rand);
    pc.wins = pc.wins.filter((w) => w.id !== id);
    pc.later = pc.later.filter((l) => l.id !== id);
    if (!pc.wins.some((w) => w.key === pc.grab?.key)) pc.grab = null;
    dialog(pc, '$', { title: P[id].title, text: 'Dieses Programm wurde wegen eines Fehlers geschlossen.', icon: 'error' }, io);
    log(pc, `${P[id].title} ist abgestürzt.`);
  }
  // Knoten eines Programms, geprüft. null = die Ansicht hat einen Fehler
  function nodesOf(pc, id) {
    try {
      const out = P[id].ref.view(pc.progs[id], readOnly(pc, id));
      if (!Array.isArray(out)) return null;
      return out.filter(Boolean).map((n) => {
        const o = { ...n, x: Math.round(n.x), y: Math.round(n.y), w: Math.round(n.w), h: Math.round(n.h) };
        if (![o.x, o.y, o.w, o.h].every(Number.isFinite)) throw new Error('Rechteck ungültig');
        return o;
      });
    } catch { return null; }
  }

  // ---------- Layout: Ebenen von hinten nach vorn ----------
  const pinned = list.filter((p) => p.desktop && !p.id.startsWith('sys-')).slice(0, 7);
  const START_ROW = 42;
  const START_SIDE = [['open', 'system', 'Systemsteuerung'], ['open', 'drucker', 'Drucker'], ['open', 'sys-uhr', 'Datum und Uhrzeit'], ['open', 'sys-tastatur', 'Bildschirmtastatur'], ['open', 'sys-info', 'Über diesen Computer']].filter((x) => P[x[1]]);
  const DESK_MENU = [['arrange', 'Symbole anordnen'], ['refresh', 'Aktualisieren'], ['folder', 'Neuer Ordner'], ['paper', 'Nächstes Hintergrundbild'], ['open:system', 'Eigenschaften']];

  function layout(pc) {
    if (pc.screen) return [{ key: 'screen', type: 'screen', x: 0, y: 0, w: W, h: H, hits: [] }];
    const layers = [];
    const L = (l) => { l.hits = []; l.hit = (t, arg, x, y, w, h, extra) => l.hits.push({ key: `${l.key}|${t}|${arg}|${x - l.x},${y - l.y}`, t, arg, x, y, w, h, layer: l.key, ...extra }); layers.push(l); return l; };
    const desk = L({ key: 'desk', type: 'desk', x: 0, y: 0, w: W, h: DESK });
    desk.hit('desk', '', 0, 0, W, DESK, { slow: 2.4, einmal: true });
    pc.icons.forEach((ic, i) => desk.hit('icon', i, ic.x, ic.y, 96, 90));

    const visible = pc.wins.filter((w) => !w.min), top = visible.at(-1);
    for (const w of visible) {
      const l = L({ key: w.key, type: w.dlg ? 'dlg' : 'win', win: w, active: w === top, x: w.x, y: w.y, w: w.w, h: w.h });
      const modal = !w.dlg && pc.wins.some((x) => x.dlg && x.id === w.id);
      if (modal || w.hang) { l.modal = modal; if (!w.dlg) l.nodes = w.load ? [] : nodesOf(pc, w.id); l.hit(modal ? 'modal' : 'hung', w.id, w.x, w.y, w.w, w.h); if (w.hang) l.hit('kill', w.id, w.x + w.w - 34, w.y, 34, TITLE); continue; }
      if (w !== top) l.hit('focus', w.key, w.x, w.y, w.w, w.h);
      l.hit('title', w.key, w.x, w.y, w.w - (w.dlg ? 34 : 68), TITLE, { slow: 1.7 });
      if (!w.dlg) l.hit('min', w.key, w.x + w.w - 66, w.y, 32, TITLE);
      l.hit('close', w.key, w.x + w.w - 34, w.y, 34, TITLE);
      if (w.dlg) {
        let x = Math.round(w.x + (w.w - w.bw.reduce((a, b) => a + b + 8, -8)) / 2);
        w.dlg.buttons.forEach((b, i) => { l.hit('dbtn', i, x, w.y + w.h - 48, w.bw[i], 32); x += w.bw[i] + 8; });
        continue;
      }
      if (w.load) { l.nodes = []; continue; }
      l.nodes = nodesOf(pc, w.id);
      const cx = w.x + EDGE, cy = w.y + TITLE, cw = w.w - EDGE * 2, ch = w.h - TITLE - EDGE;
      for (const n of l.nodes || []) {
        if (!n.action) continue;
        const x = Math.max(0, n.x), y = Math.max(0, n.y), x2 = Math.min(cw, n.x + n.w), y2 = Math.min(ch, n.y + n.h);
        if (x2 > x && y2 > y) l.hit(n.off ? 'off' : 'node', String(n.action), cx + x, cy + y, x2 - x, y2 - y, { win: w.key, id: w.id });
      }
    }

    const bar = L({ key: 'bar', type: 'bar', x: 0, y: DESK, w: W, h: BAR });
    bar.hit('start', '', 0, DESK, 112, BAR, { einmal: true });
    const tasks = pc.wins.filter((w) => !w.dlg).sort((a, b) => +a.key.slice(1) - +b.key.slice(1));
    const tw = tasks.length ? Math.min(160, Math.floor((W - 112 - 158 - 12) / tasks.length)) : 0;
    bar.tasks = tasks.map((w, i) => ({ key: w.key, id: w.id, x: 118 + i * tw, w: tw - 4, on: w === top || (top?.dlg && top.id === w.id) }));
    for (const t of bar.tasks) bar.hit('task', t.key, t.x, DESK, t.w, BAR, { einmal: true });
    bar.hit('volume', '', W - 158, DESK, 34, BAR, { einmal: true }); bar.hit('net', '', W - 124, DESK, 34, BAR, { einmal: true });
    bar.hit('clock', '', W - 88, DESK, 88, BAR);

    if (pc.menu?.k === 'start') {
      const rows = Math.max(pinned.length + 1, START_SIDE.length), h = 58 + rows * START_ROW + 8 + 46, y = DESK - h;
      const m = L({ key: 'start', type: 'start', x: 0, y, w: 430, h, all: !!pc.menu.all });
      m.items = [];
      const row = (t, arg, label, x, i, w, id) => { const r = { t, arg, label, id, x, y: 58 + 4 + i * START_ROW, w, h: START_ROW }; m.items.push(r); m.hit(t, arg, x, y + r.y, w, START_ROW, { einmal: t === 'all' }); };
      pinned.forEach((p, i) => row('open', p.id, p.title, 0, i, 232, p.id));
      row('all', '', 'Alle Programme', 0, rows - 1, 232);
      START_SIDE.forEach(([t, a, label], i) => row(t, a, label, 232, i, 198, a));
      m.hit('restart', '', 150, y + h - 42, 134, 38); m.hit('off', 'aus', 288, y + h - 42, 136, 38);
      m.hits.at(-1).t = 'shutdown';
      if (pc.menu.all) {
        const all = [...list].filter((p) => p.menu !== false).sort((a, b) => a.title.localeCompare(b.title, 'de'));
        const per = all.length > 16 ? Math.ceil(all.length / 2) : all.length, cols = Math.ceil(all.length / per), ah = per * 38 + 8;
        const ax = 228, ay = clamp(DESK - 50 - ah, 4, DESK);
        const a = L({ key: 'all', type: 'all', x: ax, y: ay, w: cols * 236 + 4, h: ah });
        a.items = all.map((p, i) => { const x = Math.floor(i / per) * 236, yy = 4 + (i % per) * 38; a.hit('open', p.id, ax + 2 + x, ay + yy, 236, 38); return { id: p.id, label: p.title, x: 2 + x, y: yy, w: 236, h: 38 }; });
      }
    }
    if (pc.menu?.k === 'desk') {
      const mh = DESK_MENU.length * 34 + 6, mx = clamp(pc.menu.x, 0, W - 236), my = clamp(pc.menu.y, 0, DESK - mh);
      const m = L({ key: 'ctx', type: 'ctx', x: mx, y: my, w: 236, h: mh });
      m.items = DESK_MENU.map(([a, label], i) => { m.hit('ctx', a, mx + 2, my + 3 + i * 34, 232, 34); return { label, x: 2, y: 3 + i * 34, w: 232, h: 34 }; });
    }
    pc.balloons.forEach((b, i) => {
      const h = 92, l = L({ key: `b${b.n}`, type: 'balloon', b, x: W - 336, y: DESK - 12 - (pc.balloons.length - i) * (h + 8), w: 324, h, last: i === pc.balloons.length - 1 });
      l.hit('balloon', b.n, l.x, l.y, l.w, l.h);
    });
    return layers;
  }

  // Oberste getroffene Fläche. Fenster verdecken alles, was unter ihnen liegt.
  function hit(layers, x, y) {
    const inside = (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
    for (let i = layers.length - 1; i >= 0; i--) {
      if (!inside(layers[i])) continue;
      const hs = layers[i].hits;
      for (let j = hs.length - 1; j >= 0; j--) if (inside(hs[j])) return ['off', 'hung'].includes(hs[j].t) ? null : hs[j];
      return null;
    }
    return null;
  }

  // ---------- Klick ----------
  function click(pc, h, io, at = { x: 0, y: 0 }) {
    if (!h) return;
    const win = pc.wins.find((w) => w.key === (h.win || h.layer));
    const menuOpen = pc.menu;
    if (!['start', 'all', 'ctx'].includes(h.layer) && h.t !== 'start') pc.menu = null;
    if (!['modal'].includes(h.t)) io.sound?.('click');
    switch (h.t) {
      case 'desk': if (!menuOpen) pc.menu = { k: 'desk', x: Math.round(at.x), y: Math.round(at.y) }; break;
      case 'icon': {
        const ic = pc.icons[h.arg]; if (!ic) break;
        if (ic.folder) { dialog(pc, '$', { title: ic.label, text: 'Dieser Ordner ist leer. Opa wollte ihn später sortieren.', icon: 'info' }, io); break; }
        open(pc, ic.id, ic.arg, io); break;
      }
      case 'open': open(pc, h.arg, undefined, io); break;
      case 'start': pc.menu = menuOpen?.k === 'start' ? null : { k: 'start', all: true }; break;
      case 'all': pc.menu = { k: 'start', all: !menuOpen?.all }; break;
      case 'focus': front(pc, h.arg); break;
      case 'title': front(pc, h.arg); pc.grab = { key: h.arg, dx: Math.round(at.x - win.x), dy: Math.round(at.y - win.y), since: r2(pc.t) }; break;
      case 'min': if (win) { win.min = true; pc.wins = [win, ...pc.wins.filter((w) => w !== win)]; } break;
      case 'close':
        if (!win) break;
        if (win.dlg) pc.wins = pc.wins.filter((w) => w !== win);
        else { pc.wins = pc.wins.filter((w) => w.id !== win.id); if (!win.los) log(pc, nurGeguckt(win, pc)); }
        break;
      case 'kill': {
        const p = P[h.arg]; pc.wins = pc.wins.filter((w) => w.id !== h.arg);
        log(pc, `${p?.title || 'Programm'} gewaltsam beendet.`); pc.flags['sys:gewalt'] ??= r2(pc.t); break;
      }
      case 'modal': { const d = pc.wins.filter((w) => w.dlg && w.id === h.arg).at(-1); if (d) { front(pc, d.key); d.flash = (d.flash || 0) + 1; } io.sound?.('error'); break; }
      case 'task': {
        const w = pc.wins.find((x) => x.key === h.arg); if (!w) break;
        const top = pc.wins.filter((x) => !x.min).at(-1);
        if (w === top) { w.min = true; pc.wins = [w, ...pc.wins.filter((x) => x !== w)]; } else { w.min = false; front(pc, w.key); }
        break;
      }
      case 'dbtn': {
        const b = win?.dlg?.buttons[h.arg]; if (!b) break;
        pc.wins = pc.wins.filter((w) => w !== win);
        if (b.action !== null) { if (win.id === '$') shell(pc, b.action, io); else guarded(pc, win.id, io, (p, st, os) => p.act?.(st, b.action, os)); }
        break;
      }
      case 'node': front(pc, h.win); guarded(pc, h.id, io, (p, st, os) => p.act?.(st, h.arg, os)); break;
      case 'ctx': shell(pc, h.arg, io); break;
      case 'shutdown': case 'restart': pc.menu = null; ask(pc, h.t, io); break;
      case 'volume': {
        const on = pc.sys.volume !== 0 && pc.sys.volume !== false;
        pc.vol = on ? pc.sys.volume : pc.vol; pc.sys.volume = on ? 0 : pc.vol || 40;
        log(pc, on ? 'Lautsprecher ausgeschaltet.' : 'Lautsprecher wieder eingeschaltet.'); if (on) pc.flags['ton:stumm'] ??= r2(pc.t); break;
      }
      case 'net': notify(pc, pc.sys.online ? 'Verbunden mit 56 kBit/s' : 'Keine Verbindung', pc.sys.online ? 'Solange Opa im Internet ist, kann niemand anrufen.' : 'Vielleicht telefoniert Oma gerade.', io); break;
      case 'clock': open(pc, 'sys-uhr', undefined, io); break;
      case 'balloon': pc.balloons = pc.balloons.filter((b) => b.n !== h.arg); break;
      default:
    }
    if (pc.grab && !pc.wins.some((w) => w.key === pc.grab.key)) pc.grab = null;
  }
  const ask = (pc, what, io) => dialog(pc, '$', { title: 'Computer ausschalten', text: what === 'restart' ? 'Den Computer wirklich neu starten? Alle offenen Fenster werden geschlossen.' : 'Den Computer wirklich ausschalten? Opa sucht dann wieder eine halbe Stunde den Knopf.', icon: 'ask',
    buttons: [{ label: what === 'restart' ? 'Neu starten' : 'Ausschalten', action: what === 'restart' ? 'neu' : 'aus' }, { label: 'Abbrechen' }] }, io);

  // Auch wer nichts anstellt, kommt in den Verlauf
  const GUCK = ['geöffnet, geguckt, wieder zugemacht.', 'aufgemacht und gleich bereut.', 'geöffnet und vergessen, warum.', 'kurz angeschaut. Heinz war nicht beeindruckt.'];
  const inZitat = (t) => String(t || '').replace(/„/g, '‚').replace(/“/g, '‘').replace(/\u00AD/g, '');
  const nurGeguckt = (w, pc) => `„${inZitat(P[w.id]?.title)}“ ${GUCK[(+w.key.slice(1) + pc.log.length) % GUCK.length]}`;
  // Am Ende der Runde: offen gelassene Fenster erwähnen
  function feierabend(pc) { for (const w of pc.wins.filter((x) => !x.dlg && !x.los).slice(-3)) log(pc, `„${inZitat(P[w.id]?.title)}“ ${['offen gelassen und ins Bett gegangen.', 'läuft vermutlich immer noch.', 'nicht zugemacht. Der Strom kostet ja nichts.'][+w.key.slice(1) % 3]}`); }

  // Befehle des Systems selbst (Kontextmenü, Systemmeldungen)
  function shell(pc, a, io) {
    pc.menu = null;
    if (a.startsWith('open:')) return open(pc, a.slice(5), a === 'open:system' ? 'anzeige' : undefined, io);
    if (a.startsWith('popup:')) { const p = POPUPS[+a.slice(6)]; if (p) { log(pc, p[3]); pc.flags['sys:popup'] ??= r2(pc.t); notify(pc, 'Vielen Dank!', 'Ihre Angaben wurden an 214 Partner weitergegeben.', io); } return; }
    switch (a) {
      case 'arrange': { pc.icons.sort((x, y) => nameOf(x).localeCompare(nameOf(y), 'de')).forEach((ic, i) => { ic.x = 14 + Math.floor(i / 7) * 106; ic.y = 14 + (i % 7) * 98; }); log(pc, 'Symbole ordentlich in Reihen aufgestellt.'); pc.flags['sys:ordnung'] ??= r2(pc.t); break; }
      case 'refresh': pc.busy = r2(pc.t + 1); break;
      case 'folder': {
        const n = pc.icons.filter((i) => i.folder).length; if (n >= 6) { dialog(pc, '$', { title: 'Neuer Ordner', text: 'Auf dem Schreibtisch ist kein Platz für noch einen Ordner.', icon: 'warn' }, io); break; }
        const label = `Neuer Ordner${n ? ` (${n + 1})` : ''}`;
        for (let c = 0; c < 63; c++) { const x = 14 + Math.floor(c / 7) * 106, y = 14 + (c % 7) * 98; if (!pc.icons.some((i) => Math.abs(i.x - x) < 96 && Math.abs(i.y - y) < 90)) { pc.icons.push({ folder: true, label, x, y }); break; } }
        log(pc, `„${label}“ angelegt.`); if (n >= 2) pc.flags['sys:ordner3'] ??= r2(pc.t); break;
      }
      case 'paper': { const i = PAPERS.indexOf(pc.sys.wallpaper); pc.sys.wallpaper = PAPERS[(i + 1) % PAPERS.length]; log(pc, 'Hintergrundbild gewechselt.'); break; }
      case 'aus': case 'neu':
        log(pc, a === 'aus' ? 'Computer ausgeschaltet. Opa hat ihn wieder angemacht.' : 'Computer neu gestartet.'); pc.flags[`sys:${a}`] ??= r2(pc.t);
        cover(pc, 'neustart', 5); break;
      case 'update': log(pc, '47 Updates installiert. Es sieht alles aus wie vorher.'); pc.flags['sys:update'] ??= r2(pc.t); cover(pc, 'update', 5, true); break;
      case 'spaeter': pc.later.push({ at: r2(pc.t + 25), id: '$', action: 'wieder' }); break;
      case 'wieder': update(pc, io); break;
      default:
    }
  }
  const nameOf = (ic) => ic.label || P[ic.id]?.ref.kurz || P[ic.id]?.title || '';
  function cover(pc, k, seconds, keep = false) {
    pc.screen = { k, until: r2(pc.t + seconds), from: r2(pc.t) }; pc.menu = null; pc.grab = null; pc.balloons = [];
    if (!keep) pc.wins = [];
  }
  const update = (pc, io) => dialog(pc, '$', { title: 'Automatische Updates', text: 'Für Fenster 2002 sind 47 wichtige Updates bereit. Das dauert nur einen kleinen Moment.', icon: 'info', buttons: [{ label: 'Jetzt installieren', action: 'update' }, { label: 'Später erinnern', action: 'spaeter' }] }, io);

  // ---------- Pannen ----------
  function panne(pc, k, io) {
    switch (k) {
      case 'update': update(pc, io); break;
      case 'tipp': notify(pc, 'Auf dem Schreibtisch liegen unbenutzte Symbole', `${pc.icons.length} Stück. Der Aufräumassistent macht sich Sorgen.`, io); break;
      case 'drucker': dialog(pc, '$', { title: 'Drucker', text: 'Papierstau in Fach 2. Der Drucker hat nur ein Fach.', icon: 'warn', buttons: [{ label: 'Wiederholen' }, { label: 'Ignorieren' }] }, io); break;
      case 'hang': { const w = pc.wins.filter((x) => !x.min && !x.dlg && !x.load).at(-1); if (w) { w.hang = r2(pc.t + 5); pc.busy = w.hang; } break; }
      case 'blue': cover(pc, 'blue', 5); log(pc, 'Computer abgestürzt. Zu viele Leute an der Maus.'); io.sound?.('error'); break;
      case 'virus': { const i = Math.floor(io.rand() * POPUPS.length), p = POPUPS[i]; dialog(pc, '$', { title: p[0], text: p[1], icon: 'info', buttons: [{ label: p[2], action: `popup:${i}` }, { label: 'Nein danke' }] }, io); break; }
      default:
    }
  }

  // ---------- Zeit ----------
  // Rückgabe: true, wenn sich die Oberfläche geändert hat. io.moving: bewegt sich der Zeiger?
  function step(pc, dt, io) {
    const before = Math.floor(pc.t), minute = minuteOf(pc);
    pc.t = r2(pc.t + dt);
    let dirty = minuteOf(pc) !== minute;
    if (pc.screen) {
      if (pc.screen.k === 'saver' ? io.moving : pc.t >= pc.screen.until) {
        const k = pc.screen.k; pc.screen = null; pc.idle = 0; dirty = true;
        if (k === 'neustart' || k === 'blue') io.sound?.('tada');
      } else return dirty;
    }
    if (pc.busy && pc.t >= pc.busy) { pc.busy = 0; dirty = true; }
    for (const w of pc.wins) {
      if (w.load && pc.t >= w.load) { delete w.load; dirty = true; }
      if (w.hang && pc.t >= w.hang) { delete w.hang; dirty = true; }
    }
    const nb = pc.balloons.length; pc.balloons = pc.balloons.filter((b) => b.until > pc.t); if (pc.balloons.length !== nb) dirty = true;
    const due = pc.later.filter((l) => l.at <= pc.t);
    if (due.length) {
      pc.later = pc.later.filter((l) => l.at > pc.t);
      for (const l of due) if (l.id === '$') shell(pc, l.action, io); else guarded(pc, l.id, io, (p, st, os) => p.act?.(st, l.action, os));
      dirty = true;
    }
    if (Math.floor(pc.t) === before) return dirty;
    // ab hier einmal pro Sekunde
    pc.idle = io.moving ? 0 : pc.idle + 1;
    if (pc.idle >= 12) { pc.idle = 0; pc.screen = { k: 'saver', until: r2(pc.t + 999), from: pc.t }; pc.menu = null; return true; }
    const snap = JSON.stringify([pc.progs, pc.sys, pc.wins, pc.balloons, pc.flags]);
    for (const w of [...pc.wins]) {
      if (w.dlg || w.hang || w.load || !pc.wins.includes(w)) continue;
      if (P[w.id]?.ref.tick) guarded(pc, w.id, io, (p, st, os) => p.tick(st, os));
      if (pc.wins.includes(w) && nodesOf(pc, w.id) === null) crash(pc, w.id, io, new Error('view'));
    }
    if (pc.pannen[0]?.at <= pc.t) { panne(pc, pc.pannen.shift().k, io); dirty = true; }
    if (pc.endless && !pc.pannen.length) pc.pannen.push({ at: r2(pc.t + 25 + io.rand() * 20), k: ['update', 'hang', 'blue', 'tipp', 'drucker'][Math.floor(io.rand() * 5)] });
    if (pc.sys.virus && Math.floor(pc.t) % 14 === 0 && !pc.wins.some((w) => w.dlg && w.id === '$')) { panne(pc, 'virus', io); dirty = true; }
    return dirty || JSON.stringify([pc.progs, pc.sys, pc.wins, pc.balloons, pc.flags]) !== snap;
  }

  // Gepacktes Fenster folgt dem Zeiger; release() lässt es dort liegen
  const grabbed = (pc, x, y) => { const w = pc.wins.find((q) => q.key === pc.grab?.key); return w ? { x: Math.round(clamp(x - pc.grab.dx, 80 - w.w, W - 80)), y: Math.round(clamp(y - pc.grab.dy, 0, DESK - TITLE)) } : null; };
  function release(pc, x, y) { const to = grabbed(pc, x, y), w = pc.wins.find((q) => q.key === pc.grab?.key); if (to) Object.assign(w, to); pc.grab = null; }

  // Was Clients sehen dürfen: ohne Verlauf (Überraschung) und ohne Zustand geschlossener Programme
  function visible(pc) {
    const { log: l, later, progs, pannen, flags, vol, ...rest } = pc;
    const ids = new Set(pc.wins.map((w) => w.id));
    return { ...rest, flags, logCount: l.length, progs: Object.fromEntries(Object.entries(progs).filter(([id]) => ids.has(id))) };
  }
  const missions = () => list.flatMap((p) => (Array.isArray(p.missions) ? p.missions : []).filter((m) => m?.id && m.text && m.done).map((m) => ({ ...m, prog: p.id })));

  return { programs: P, list, fresh, layout, hit, click, step, grabbed, release, visible, missions, feierabend, open, dialog, notify, log, nodesOf, nameOf, api };
}
