// Opas Bildschirm mit direkter Maus: tippen oder klicken, am Handy eine Lupe, die sich aufs vorderste Fenster einstellt.
// Benutzt von „Betrüger am Telefon“ und „Opas Geburtstag“.
import { Schirm, OS, W, H } from './schirm.js';
import { reduceMotion } from '../../shared/party.js';

const grenz = (v, a, b) => Math.max(a, Math.min(b, v));
export class Blick {
  // o: { pc, z, ganz, knopf, darf(), klick(x, y), zieh(x, y, x2, y2), zeig(x, y), verboten() }
  constructor(el, o) {
    this.o = o; this.el = el; this.ganz = !!o.ganz; this.kam = null; this.griff = null; this.stand = {}; this.um = 0;
    this.z = { x: o.z?.x ?? 512, y: o.z?.y ?? 330, p: 0, f: [] }; this.ziel = { ...this.z };
    this.schirm = new Schirm(el, { lupe: 0.4 }); this.zeichne(o.pc);
    el.addEventListener('pointerdown', (e) => this.auf(e)); el.addEventListener('pointermove', (e) => this.bewegt(e));
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => this.los(e));
    this.knopf = o.knopf; this.knopf?.addEventListener('click', () => { this.ganz = !this.ganz; this.kam = null; });
    this.bild();
  }
  zeichne(pc) { this.schirm.zeichne(pc); }
  // Zeiger der anderen Person
  zeiger(z) { if (z) this.ziel = { x: z.x, y: z.y }; }
  klickring(x, y) { const d = document.createElement('div'); d.className = 'klick'; d.style.cssText = `left:${x}px;top:${y}px`; this.schirm.bild.appendChild(d); setTimeout(() => d.remove(), 450); }
  ende() { cancelAnimationFrame(this.raf); this.schirm.ende(); this.tot = true; }
  punkt(e) { return this.schirm.punkt(e.clientX, e.clientY); }
  auf(e) {
    if (e.button) return; e.preventDefault(); try { this.el.setPointerCapture(e.pointerId); } catch { /* egal */ }
    const p = this.punkt(e), s = this.schirm, h = s.layers && !s.pc.screen ? OS.hit(s.layers, p.x, p.y) : null;
    this.griff = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x: p.x, y: p.y, weit: 0, zieh: e.pointerType === 'mouse' && h?.t === 'title', kx: this.kam?.x, ky: this.kam?.y };
    if (this.o.darf()) Object.assign(this.z, p);
  }
  bewegt(e) {
    const p = this.punkt(e), g = this.griff;
    if (e.pointerType === 'mouse' && this.o.darf()) { Object.assign(this.z, p); const t = performance.now(); if (this.o.zeig && t - this.um > 120) { this.um = t; this.o.zeig(Math.round(p.x), Math.round(p.y)); } }
    if (g?.id !== e.pointerId) return;
    g.weit = Math.max(g.weit, Math.hypot(e.clientX - g.cx, e.clientY - g.cy));
    if (!g.zieh && g.weit > 9 && this.kam && !this.ganz) { this.kam.x = g.kx - (e.clientX - g.cx) / this.schirm.s; this.kam.y = g.ky - (e.clientY - g.cy) / this.schirm.s; }
  }
  los(e) {
    const g = this.griff; if (g?.id !== e.pointerId) return; this.griff = null; if (e.type !== 'pointerup') return;
    if (!this.o.darf()) { if (g.weit < 9) this.o.verboten?.(); return; }
    const p = this.punkt(e);
    if (g.zieh && g.weit > 9) this.o.zieh(g.x, g.y, p.x, p.y); else if (g.weit <= 9) this.o.klick(p.x, p.y);
  }
  bild() {
    if (this.tot) return; this.raf = requestAnimationFrame(() => this.bild());
    const sch = this.schirm, pc = sch.pc, voll = Math.min(sch.bw / W, sch.bh / H) || 0.3, klein = sch.bw < 620;
    if (this.knopf) { if (this.knopf.hidden === klein) this.knopf.hidden = !klein; const t = this.ganz ? 'Vergrößern' : 'Alles zeigen'; if (this.knopf.textContent !== t) this.knopf.textContent = t; }
    let s = voll, x = W / 2, y = H / 2;
    if (klein && !this.ganz) {
      const m = pc.menu, b = m ? null : pc.wins.filter((w) => !w.min).at(-1);
      s = b ? grenz(sch.bw / (b.w + 14), 0.5, 0.86) : Math.max(0.56, voll);
      const bx = sch.bw / s / 2, by = sch.bh / s / 2, key = `${b?.key || (m ? `m${m.k}` : 'desk')}|${b?.x}|${b?.y}|${Math.round(sch.bh)}`, k = this.kam;
      if (k?.key !== key) this.kam = b ? { key, x: b.w > bx * 2 ? b.x + bx - 4 : b.x + b.w / 2, y: b.h > by * 2 ? b.y + by - 4 : b.y + b.h / 2 } : m ? { key, x: m.k === 'start' ? bx : m.x + 100, y: m.k === 'start' ? H - by : m.y + 90 } : { key, x: k?.x ?? pc.icons[0]?.x ?? 0, y: k?.y ?? 0 };
      this.kam.x = grenz(this.kam.x, bx, Math.max(bx, W - bx)); this.kam.y = grenz(this.kam.y, by, Math.max(by, H - by)); ({ x, y } = this.kam);
    }
    const st = this.stand, f = reduceMotion || !st.s ? 1 : 0.24, q = this.griff ? 1 : f; this.stand = { s: (st.s ?? s) + (s - (st.s ?? s)) * f, x: (st.x ?? x) + (x - (st.x ?? x)) * q, y: (st.y ?? y) + (y - (st.y ?? y)) * q };
    if (Math.abs(sch.lupe - this.stand.s) > 0.0004) { sch.lupe = this.stand.s; sch.mass(); }
    if (!this.o.darf()) { this.z.x += (this.ziel.x - this.z.x) * 0.3; this.z.y += (this.ziel.y - this.z.y) * 0.3; }
    sch.bewege(this.z, [], this.stand);
  }
}
