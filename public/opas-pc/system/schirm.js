// Zeichnet Opas Bildschirm aus dem Layout von os.js. Mehrere Bilder (Monitor und Lupe) teilen sich einen Zustand.
import { W, H, DESK, TITLE, createOS, clock, minuteOf } from '../os.js';
import { PROGRAMS, PC_START, HINTERGRUENDE, hintergrundHtml } from '../programs/index.js';
import { SYSTEM } from './index.js';
import { esc, reduceMotion } from '../../shared/party.js';

export const OS = createOS({ ...PROGRAMS, ...SYSTEM }, { start: PC_START, papers: Object.keys(HINTERGRUENDE) });
export const icon = (id) => OS.programs[id]?.ref.icon || '';

export const LOGO = '<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 6h44v42H10z" fill="#fff" stroke="#6b3f1d" stroke-width="4"/><path d="M14 10h16v16H14z" fill="#7fd0de"/><path d="M34 10h16v16H34z" fill="#a8e0c0"/><path d="M14 30h16v15H14z" fill="#ffd45e"/><path d="M34 30h16v15H34z" fill="#f29a76"/><path d="M12 8q3 16 12 18l2-18zM52 8q-3 16-12 18L38 8z" fill="#d8452e" opacity=".92"/><path d="M6 48h52v8H6z" fill="#8a5630" stroke="#5a3417" stroke-width="2"/><g fill="#e2496b"><circle cx="16" cy="46" r="4"/><circle cx="32" cy="45" r="4.500"/><circle cx="48" cy="46" r="4"/></g><g fill="#ffe27a"><circle cx="16" cy="46" r="1.500"/><circle cx="32" cy="45" r="1.700"/><circle cx="48" cy="46" r="1.500"/></g></svg>';
const FOLDER = '<svg viewBox="0 0 48 48"><path d="M3 10h16l4 5h22v26H3z" fill="#eebf4d" stroke="#8b6414" stroke-width="2"/><path d="M3 19h42v22H3z" fill="#fbdc83" stroke="#8b6414" stroke-width="2"/></svg>';
const KORB = (voll) => `<svg viewBox="0 0 48 48">${voll ? '<path d="M14 15l4-9 9 3 7-4 3 10z" fill="#fff" stroke="#6b7b80" stroke-width="1.5"/><path d="M20 14l3-7 6 7z" fill="#f4d9a4" stroke="#6b7b80"/>' : ''}<path d="M9 14h30l-4 31H13z" fill="#cfe0e2" stroke="#3f6169" stroke-width="2"/><path d="M17 19l2 21M24 19v21M31 19l-2 21M11 27h26M12 35h24" stroke="#7f9ea3" stroke-width="2"/><path d="M7 12h34v5H7z" fill="#e9f3f4" stroke="#3f6169" stroke-width="2"/></svg>`;
const STARTWORT = { bayrisch: 'Gemma', latein: 'Incipe', rueckwaerts: 'tratS' };
const SPEAKER = (on) => `<svg viewBox="0 0 24 24"><path d="M3 9h5l6-5v16l-6-5H3z" fill="#fff"/>${on ? '<path d="M17 8q3 4 0 8M19.500 5.500q5 6.500 0 13" fill="none" stroke="#fff" stroke-width="2"/>' : '<path d="M16 8l6 8M22 8l-6 8" stroke="#ff8d75" stroke-width="2.500"/>'}</svg>`;
const NET = (on) => `<svg viewBox="0 0 24 24"><path d="M2 4h11v8H2zM11 12h11v8H11z" fill="${on ? '#9fe8f0' : '#53777d'}" stroke="#fff" stroke-width="1.600"/><path d="M5 15h4M15 9h4" stroke="#fff" stroke-width="1.600"/>${on ? '' : '<path d="M3 21L21 3" stroke="#ff8d75" stroke-width="2.500"/>'}</svg>`;
const DLG = {
  info: '<svg viewBox="0 0 40 40"><path d="M4 4h32v24H20l-8 8v-8H4z" fill="#fff" stroke="#23707c" stroke-width="2.500"/><path d="M18 8h4v4h-4zM18 14h4v10h-4z" fill="#23707c"/></svg>',
  warn: '<svg viewBox="0 0 40 40"><path d="M20 3l18 33H2z" fill="#ffcf40" stroke="#8a6200" stroke-width="2.500"/><path d="M18 14h4v11h-4zM18 28h4v4h-4z" fill="#3c2b00"/></svg>',
  error: '<svg viewBox="0 0 40 40"><path d="M12 3h16l9 9v16l-9 9H12l-9-9V12z" fill="#d23a28" stroke="#7a170c" stroke-width="2"/><path d="M12 12l16 16M28 12L12 28" stroke="#fff" stroke-width="4.500"/></svg>',
  ask: '<svg viewBox="0 0 40 40"><path d="M4 4h32v24H20l-8 8v-8H4z" fill="#fff" stroke="#23707c" stroke-width="2.500"/><path d="M14 13q0-6 6-6t6 6q0 3-4 5v3M22 22v4" fill="none" stroke="#23707c" stroke-width="3.500"/></svg>',
};
const ARROW = '<svg viewBox="0 0 24 34"><path d="M2 2v25l6-5 4 10 5-2-4-10h8z" fill="#fff" stroke="#111" stroke-width="1.800" stroke-linejoin="round"/></svg>';
const WURST = '<svg viewBox="0 0 48 48" class="wurst"><path d="M5 5q7 27 32 32" fill="none" stroke="#5e2411" stroke-width="16" stroke-linecap="round"/><path d="M5 5q7 27 32 32" fill="none" stroke="#b9572f" stroke-width="12" stroke-linecap="round"/><path d="M8 9q8 19 25 25" fill="none" stroke="#e59a6b" stroke-width="3" stroke-linecap="round"/></svg>';
const GLASS = '<svg viewBox="0 0 30 36" class="sand"><path d="M4 2h22v4q0 7-8 12 8 5 8 12v4H4v-4q0-7 8-12Q4 13 4 6z" fill="#fff" stroke="#111" stroke-width="2"/><path d="M8 9h14q-2 4-7 7-5-3-7-7z" fill="#d9a441"/><path d="M15 19q6 4 7 11H8q1-7 7-11z" fill="#d9a441"/><path d="M2 2h26M2 34h26" stroke="#7a4a1c" stroke-width="3.500"/></svg>';

// ---------- Knoten der Programme ----------
const px = (n) => `${Math.round(n)}px`;
function knoten(n) {
  const cls = `n k-${esc(n.k)}${n.on ? ' on' : ''}${n.off ? ' off' : ''}${n.action ? ' act' : ''}${n.cls ? ` ${esc(n.cls)}` : ''}`;
  const v = Math.max(0, Math.min(1, Number(n.v) || 0));
  let innen = n.html != null ? n.html : n.text != null ? `<span>${esc(n.text)}</span>` : '';
  if (n.k === 'check' || n.k === 'radio') innen = `<i>${n.on ? (n.k === 'check' ? '<svg viewBox="0 0 16 16"><path d="M3 8l4 4 6-9" fill="none" stroke="#14606b" stroke-width="3"/></svg>' : '<b></b>') : ''}</i>${innen}`;
  if (n.k === 'progress') innen = `<i style="width:${(v * 100).toFixed(1)}%"></i>${innen}`;
  if (n.k === 'slider') innen = `<em></em><i style="left:calc(${(v * 100).toFixed(1)}% - ${(v * 16).toFixed(1)}px)"></i>${innen}`;
  return `<div class="${cls}" style="left:${px(n.x)};top:${px(n.y)};width:${px(n.w)};height:${px(n.h)}"${n.title ? ` title="${esc(n.title)}"` : ''}>${innen}</div>`;
}
const zeile = (i, extra = '') => `<div class="mi" style="left:${i.x}px;top:${i.y}px;width:${i.w}px;height:${i.h}px">${extra}<span>${esc(i.label)}</span></div>`;

function ebene(l, pc, meine) {
  switch (l.type) {
    case 'desk': return pc.icons.map((ic) => `<div class="sym ${!ic.folder && !ic.korb && meine.has(ic.id) ? 'meins' : ''}" style="left:${ic.x}px;top:${ic.y}px">${ic.folder ? FOLDER : ic.korb ? KORB(pc.sys.trash?.length) : icon(ic.id)}<span>${esc(OS.nameOf(ic))}</span></div>`).join('');
    case 'win': {
      const w = l.win, p = OS.programs[w.id];
      return `<div class="tb"><i>${icon(w.id)}</i><b>${esc(p?.title)}${w.hang ? ' (Keine Rückmeldung)' : ''}</b><u class="bmin"></u><u class="bx"></u></div><div class="inhalt prog-${esc(w.id)}">${(l.nodes || []).map(knoten).join('')}</div>${w.hang ? '<div class="milch"></div>' : ''}`;
    }
    case 'dlg': {
      const w = l.win, g = w.dlg; let x = Math.round((w.w - w.bw.reduce((a, b) => a + b + 8, -8)) / 2);
      return `<div class="tb"><b>${esc(g.title)}</b><u class="bx"></u></div><div class="dico">${DLG[g.icon]}</div><p>${esc(g.text)}</p>${g.buttons.map((b, i) => { const s = `<div class="n k-button act" style="left:${x}px;top:${w.h - 48}px;width:${w.bw[i]}px;height:32px"><span>${esc(b.label)}</span></div>`; x += w.bw[i] + 8; return s; }).join('')}`;
    }
    case 'bar': return `<div class="startk ${pc.menu?.k === 'start' ? 'on' : ''}">${LOGO}<b>${STARTWORT[pc.sys.sprache] || 'Start'}</b></div>${l.tasks.map((t) => `<div class="task ${t.on ? 'on' : ''}" style="left:${t.x}px;width:${t.w}px"><i>${icon(t.id)}</i><span>${esc(OS.programs[t.id]?.ref.kurz || OS.programs[t.id]?.title)}</span></div>`).join('')}<div class="tray"><i>${SPEAKER(!!pc.sys.volume)}</i><i>${NET(!!pc.sys.online)}</i><b>${clock(minuteOf(pc))}</b></div>`;
    case 'start': return `<div class="kopf"><i>${icon('sys-info')}</i><b>${esc(pc.sys.benutzer || 'Heinz')}</b></div>${l.items.map((i) => zeile(i, i.id ? `<i>${icon(i.id)}</i>` : `<i class="alle">${LOGO}</i>`) .replace('class="mi"', `class="mi${i.x ? ' rechts' : ''}${i.t === 'all' ? ` pfeil${l.all ? ' on' : ''}` : ''}"`)).join('')}<div class="menufuss"><span style="left:150px;width:134px">Neu starten</span><span class="aus" style="left:288px;width:136px">Ausschalten</span></div>`;
    case 'all': return l.items.map((i) => zeile(i, `<i>${icon(i.id)}</i>`)).join('');
    case 'ctx': return l.items.map((i) => zeile(i)).join('');
    case 'balloon': return `<b>${esc(l.b.title)}</b><p>${esc(l.b.text)}</p>`;
    default: return '';
  }
}

// ---------- Ganze Bildschirme ----------
const BIOS = (n) => ['Heinzelmann BIOS 4.51, Jahrgang 2002', 'Prozessor ............ vorhanden', 'Arbeitsspeicher ...... 131072 Körnchen, alle da', 'Diskettenlaufwerk .... enthält eine Scheibe Käse', 'Tastatur ............. klebt', `Maus ................. 1 gefunden, ${n} ${n === 1 ? 'Hand' : 'Hände'} dran`, '', 'Starte Fenster 2002 ...'];
export function hochfahren(v, n) { // v von 0 bis 1
  if (v < 0.3) return `<div class="voll bios">${BIOS(n).slice(0, 1 + Math.floor(v / 0.3 * 8)).map((z) => `<div>${esc(z) || '&nbsp;'}</div>`).join('')}<u></u></div>`;
  if (v < 0.78) return `<div class="voll bootlogo">${LOGO}<h2>Fenster 2002</h2><p>Heimausgabe für Opas</p><div class="lauf"><i></i></div></div>`;
  return `<div class="voll willkommen">${LOGO}<div><h2>Willkommen, Heinz</h2><p>Ihre persönlichen Einstellungen werden gesucht …</p></div></div>`;
}
export function herunterfahren(v) {
  if (v < 0.55) return `<div class="voll willkommen">${LOGO}<div><h2>Auf Wiedersehen, Heinz</h2><p>Fenster 2002 wird geschlossen …</p></div></div>`;
  return `<div class="voll schlafen"><p>Der Computer darf jetzt schlafen.<br>Bitte leise den Stecker ziehen.</p></div>`;
}
const BLAU = `<div class="voll blau"><p>Fenster 2002 musste kurz an die frische Luft.</p><p>Zu viele Leute haben gleichzeitig an derselben Maus gezogen. Das Kabel ist jetzt zwei Meter länger als vorher.</p><p>Was Sie tun können:</p><p>&nbsp;* Einen Schritt zurücktreten<br>&nbsp;* Den Enkel rufen<br>&nbsp;* So tun, als wäre nichts gewesen</p><p>Technische Angaben: HEINZ_NICHT_BEREIT (0x0000CAFE, 0x0KUCHEN)</p><p>Der Computer erholt sich gleich von allein.</p></div>`;
const SCHONER = `<div class="voll schoner"><div class="flug">${LOGO}<b>Heinz ist kurz im Garten</b></div></div>`;
const UPDATE = '<div class="voll update"><h2>Updates werden installiert</h2><p>Update <b>1</b> von 47</p><div class="n k-progress" style="position:relative;width:420px;height:24px"><i></i></div><p>Bitte schalten Sie Opa nicht aus.</p></div>';

export class Schirm {
  constructor(el, { lupe = 0 } = {}) {
    this.el = el; this.lupe = lupe; this.map = new Map(); this.bg = ''; this.voll = null;
    el.innerHTML = `<div class="bild"><div class="papier"></div><div class="ebenen"></div><div class="ganz" hidden></div><div class="rahmen" hidden></div><div class="ziel" hidden></div><div class="maus"><svg class="faeden" viewBox="-160 -160 320 320"></svg><div class="koepfe"></div><svg class="ring" viewBox="0 0 60 60"><circle cx="30" cy="30" r="24"/><circle class="v" cx="30" cy="30" r="24" pathLength="100"/></svg><div class="pfeil2">${ARROW}</div></div></div>`;
    const q = (s) => el.querySelector(s);
    this.bild = q('.bild'); this.rahmen = q('.rahmen'); this.ziel = q('.ziel'); this.meine = new Set(); this.papier = q('.papier'); this.ebenen = q('.ebenen'); this.ganz = q('.ganz'); this.maus = q('.maus'); this.zeiger = q('.pfeil2'); this.ring = q('.ring .v'); this.faeden = q('.faeden'); this.koepfe = q('.koepfe');
    this.mass(); this.ro = new ResizeObserver(() => this.mass()); this.ro.observe(el);
  }
  ende() { this.ro.disconnect(); }
  mass() {
    this.bw = this.el.clientWidth; this.bh = this.el.clientHeight;
    this.s = this.lupe || this.bw / W || 0.3;
    if (!this.lupe) this.bild.style.transform = `scale(${this.s})`;
    // auf kleinen Bildern bleibt der Zeiger groß genug
    this.maus.style.setProperty('--z', Math.min(3.4, Math.max(1, 0.72 / this.s)).toFixed(2));
  }
  // Ganzer Bildschirm statt Schreibtisch (Hochfahren usw.), null = Schreibtisch
  decke(html) {
    if (html === this.voll) return;
    this.voll = html; this.ganz.hidden = !html; this.ganz.innerHTML = html || ''; this.maus.hidden = !!html;
    if (this.lupe && html) this.ganzZeigen();
  }
  // Hochfahren, Bluescreen usw. zeigt die Lupe als ganzes Bild, ein Ausschnitt wäre nur schwarz oder blau
  ganzZeigen() { const s = Math.min(this.bw / W, this.bh / H) || 0.3; this.bild.style.transform = `translate(${((this.bw - W * s) / 2).toFixed(1)}px,${((this.bh - H * s) / 2).toFixed(1)}px) scale(${s})`; }
  zeichne(pc) {
    this.pc = pc;
    if (this.bg !== pc.sys.wallpaper) { this.bg = pc.sys.wallpaper; this.papier.innerHTML = hintergrundHtml(this.bg); }
    const k = pc.screen?.k;
    if (k === 'blue') this.decke(BLAU); else if (k === 'saver') this.decke(SCHONER); else if (k === 'update') this.decke(UPDATE); else if (k !== 'neustart' && !this.fest) this.decke(null);
    if (k) return;
    const layers = OS.layout(pc); this.layers = layers;
    const da = new Set();
    layers.forEach((l, i) => {
      da.add(l.key);
      let e = this.map.get(l.key);
      if (!e) { e = { el: document.createElement('div'), html: null }; e.el.className = `eb ${l.type}`; this.ebenen.appendChild(e.el); this.map.set(l.key, e); }
      const html = ebene(l, pc, this.meine), st = `left:${l.x}px;top:${l.y}px;width:${l.w}px;height:${l.h}px;z-index:${i}`;
      if (e.html !== html) { e.el.innerHTML = html; e.html = html; }
      if (e.st !== st) { e.el.style.cssText = st; e.st = st; }
      e.el.classList.toggle('aktiv', !!l.active); e.el.classList.toggle('letzte', !!l.last);
      if (l.win?.dlg && e.flash !== l.win.dlg.flash) { e.flash = l.win.dlg.flash; e.el.classList.remove('blink'); void e.el.offsetWidth; e.el.classList.add('blink'); }
    });
    for (const [key, e] of this.map) if (!da.has(key)) { e.el.remove(); this.map.delete(key); }
    const form = pc.busy ? 'sanduhr' : pc.sys.maus;
    if (form !== this.form) { this.form = form; this.zeiger.innerHTML = form === 'sanduhr' ? GLASS : form === 'wurst' ? WURST : ARROW; this.zeiger.classList.toggle('riesig', form === 'riesig'); }
  }
  // Jeden Bildwechsel: Zeiger, Ring, Fäden, gepacktes Fenster, Schwebe-Effekt
  // Bildschirmpunkt -> Punkt auf Opas Schreibtisch
  punkt(cx, cy) { const r = this.bild.getBoundingClientRect(); return { x: Math.max(0, Math.min(W, (cx - r.left) / r.width * W)), y: Math.max(0, Math.min(H, (cy - r.top) / r.height * H)) }; }
  zeigeRahmen(f) { this.rahmen.hidden = !f; if (f) this.rahmen.style.cssText = `left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px`; }
  zeigeZiel(m) { this.ziel.hidden = !m; if (m) this.ziel.style.transform = `translate(${m.x}px,${m.y}px)`; }
  bewege(z, spieler, kamera = z) {
    this.maus.style.transform = `translate(${z.x.toFixed(1)}px,${z.y.toFixed(1)}px)`;
    if (this.p !== z.p) { this.p = z.p; this.ring.style.strokeDasharray = `${z.p} 100`; this.maus.classList.toggle('laedt', z.p > 3); }
    if (this.lupe && this.voll) { this.ganzZeigen(); this.feld = null; return; }
    if (this.lupe) {
      const x = Math.max(0, Math.min(W * this.s - this.bw, kamera.x * this.s - this.bw / 2)), y = Math.max(0, Math.min(H * this.s - this.bh, kamera.y * this.s - this.bh / 2));
      this.feld = { x: Math.round(x / this.s), y: Math.round(y / this.s), w: Math.round(Math.min(W, this.bw / this.s)), h: Math.round(Math.min(H, this.bh / this.s)) };
      this.bild.style.transform = `translate(${-x.toFixed(1)}px,${-y.toFixed(1)}px) scale(${this.s})`;
    }
    if (this.f !== z.f) {
      this.f = z.f;
      const lang = (v) => { const l = Math.hypot(v[0], v[1]) || 1, f = (38 + Math.min(100, l) * 0.75) / l; return [v[0] * f, v[1] * f, v[2], v[3]]; }, faeden = z.f.map(lang);
      const g = Math.min(2.2, Math.max(1, 0.62 / this.s));
      // Die Wege bleiben stehen und federn per CSS in die neue Lage, ein Ruck ist dick und gelb
      while (this.faeden.children.length < faeden.length) this.faeden.insertAdjacentHTML('beforeend', '<g><path class="fu"/><path class="fo"/><circle r="8"/></g>');
      [...this.faeden.children].forEach((e, k) => {
        const v = faeden[k]; e.style.display = v ? '' : 'none'; if (!v) return;
        const [x, y, i, r] = v, c = spieler[i]?.color || (r ? '#ffd84a' : '#fff'), d = `path("M0 0Q${(x * 0.4 - y * 0.2).toFixed(1)} ${(y * 0.4 + x * 0.2).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}")`;
        e.classList.toggle('ruckt', !!r);
        for (const w of [e.children[0], e.children[1]]) { w.setAttribute('d', d.slice(6, -2)); w.style.d = d; }
        e.children[1].style.stroke = c; e.children[2].style.fill = c; e.children[2].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.children[2].style.display = i === undefined || i === null ? '' : 'none';
      });
      this.koepfe.innerHTML = faeden.filter((v) => v[2] !== undefined && v[2] !== null && spieler[v[2]]).map(([x, y, i]) => `<span style="--c:${esc(spieler[i].color)};left:${x * g}px;top:${y * g}px">${esc(spieler[i].avatar)}</span>`).join('');
      this.faeden.style.transform = `scale(${g})`;
    }
    const pc = this.pc; if (!pc || pc.screen || !this.layers) return;
    if (pc.grab) { const to = OS.grabbed(pc, z.x, z.y), e = this.map.get(pc.grab.key); if (to && e) { e.st = ''; e.el.style.left = `${to.x}px`; e.el.style.top = `${to.y}px`; } this.maus.classList.add('greift'); return; }
    this.maus.classList.remove('greift');
    const h = OS.hit(this.layers, z.x, z.y), key = h && !['desk', 'focus', 'title', 'modal'].includes(h.t) ? h.key : null;
    if (key !== this.hkey) {
      this.hkey = key;
      this.schwebe?.remove(); this.schwebe = null;
      if (key) { const e = this.map.get(h.layer); if (e) { const s = this.schwebe = document.createElement('div'); s.className = 'schwebe'; const l = this.layers.find((q) => q.key === h.layer); s.style.cssText = `left:${h.x - l.x}px;top:${h.y - l.y}px;width:${h.w}px;height:${h.h}px`; e.el.appendChild(s); } }
    } else if (key && this.schwebe && !this.schwebe.isConnected) this.hkey = null; // Ebene wurde neu gezeichnet
  }
}
export { W, H, DESK, TITLE, reduceMotion };
