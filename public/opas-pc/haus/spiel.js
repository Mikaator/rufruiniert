// Die beiden 3D-Spiele im Browser: Rahmen, 3D-Ansicht, Porträts und Meldungen.
// Was gerade zu sehen und zu tun ist, steht in kuchen.js und genuschelt.js. Regeln: docs/opas-geburtstag.md
import { $, $$, esc, av, toast, vibrate, reduceMotion } from '../../shared/party.js';
import { ton } from '../system/toene.js';
import { baueKuchen } from './kuchen.js';
import { baueGenuschelt } from './genuschelt.js';

export const TITEL = { haus: 'Opas Geburtstag', end: 'Die Party ist vorbei' };
const TEILE = ['oben', 'unten', 'karte'];

export function baueHaus({ P }) {
  let haus = null, laden = 0, uhr = 0, ref = null, teil = '', rand = '', schlange = [], bildUhr = 0;
  const bilder = new Map();
  const los = (t, m = {}) => P.send({ t, ...m, expect: P.expect() });
  const k = {
    P, los, get haus() { return haus; }, fig: (id) => P.S?.haus?.figuren.find((f) => f.id === id), name: (id) => esc(k.fig(id)?.name || ''),
    leute: (id) => P.S?.players.find((p) => p.id === id), rest: () => Math.max(0, (P.S.haus.bis || 0) - P.now()),
    bild: (id, cls = '') => `<img class="hb-bild ${cls}" data-bild="${esc(id)}" alt="" draggable="false">`,
    neu: () => { if (P.S && meins(P.S)) live(P.S); },
    bereit: (S) => { const da = S.players.filter((p) => p.connected), n = da.filter((p) => p.done).length; return da.length > 1 ? `<small>${n} von ${da.length} sind so weit</small>` : ''; },
    weiter: (S, text) => (S.you.role === 'player' ? `<button class="p-btn" data-tu="fertig" ${S.fertig ? 'disabled' : ''}>${S.fertig ? 'Warte auf die anderen' : text}</button>${k.bereit(S)}${S.fertig && S.you.isHost ? '<button class="p-btn ghost" data-p="next">Nicht mehr warten</button>' : ''}` : ''),
  };
  const spiele = { kuchen: baueKuchen(k), nuschel: baueGenuschelt(k) };
  const spiel = (S) => spiele[S.haus?.spiel];
  const meins = (S) => ['haus', 'hauskoop'].includes(S.settings.modus) && ['haus', 'end'].includes(S.phase) && !!S.haus;

  // ---------- Porträts: eins nach dem anderen, damit nichts ruckelt ----------
  const saat = (f) => [f.art, f.aussehen, f.farbe, f.traegt].join('|');
  function male() {
    for (const e of $$('[data-bild]')) {
      const f = k.fig(e.dataset.bild); if (!f) continue; const s = saat(f), b = bilder.get(s);
      if (b) { if (e.getAttribute('src') !== b) e.src = b; } else if (haus && !schlange.some((q) => saat(q) === s)) schlange.push({ ...f });
    }
    if (schlange.length && !bildUhr) bildUhr = setTimeout(naechstes, 30);
  }
  function naechstes() { bildUhr = 0; const f = schlange.shift(); if (!f || !haus) return; const u = haus.portraet(f); if (u) bilder.set(saat(f), u); if (u) male(); else schlange = []; if (schlange.length && !bildUhr) bildUhr = setTimeout(naechstes, 30); }

  // ---------- Bildschirm ----------
  const screen = (S) => (S.phase === 'end' ? spiel(S).ende(S) : `<div class="hb" id="hb" data-spiel="${S.haus.spiel}"><div class="haus-bild" id="haus3d"><p class="haus-laedt">Opas Haus wird aufgeschlossen …</p></div><div class="hb-oben" id="hb-oben"></div><div class="haus-meldung" id="haus-meldung" role="status"></div><div class="hb-karte" id="hb-karte"></div><div class="hb-unten" id="hb-unten"></div></div>`);
  async function mount(S) {
    if (S.phase === 'end') { ton('tada'); return; }
    const el = $('#haus3d'), nr = ++laden; teil = ''; rand = '';
    $('#hb').addEventListener('click', klick); uhr = setInterval(() => { if (P.S?.phase === 'haus') { spiel(P.S)?.takt?.(P.S); leiste(); } }, 200);
    try {
      const { Haus3D } = await import('./szene.js'); if (nr !== laden || !el.isConnected) return;
      $('.haus-laedt', el)?.remove(); haus = new Haus3D(el, { ruhig: reduceMotion }); haus.uhr = () => P.now(); haus.onTipp = (o) => { if (P.S?.phase === 'haus') spiel(P.S)?.tipp?.(o, P.S); };
      ref = null; teil = ''; live(P.S);
    } catch (e) { console.error(e); if (nr !== laden) return; haus = null; if (el.isConnected) el.innerHTML = '<p class="haus-laedt">Dieses Gerät kann das 3D-Haus nicht zeigen. Nimm am besten ein anderes Handy oder einen PC.</p>'; }
  }
  function teardown() { laden++; clearInterval(uhr); clearTimeout(bildUhr); uhr = 0; bildUhr = 0; schlange = []; haus?.ende(); haus = null; ref = null; for (const s of Object.values(spiele)) s.schluss?.(); }
  function live(S) {
    if (S.phase !== 'haus' || !$('#hb')) return; const h = S.haus, s = spiel(S); if (!s) return;
    if (h.teil !== teil) { const alt = teil; teil = h.teil; s.neuerTeil?.(S, alt); }
    if (haus && ref !== S) { ref = S; haus.figuren(h.figuren, P.now()); s.szene(S, haus); }
    const t = s.teile(S); for (const n of TEILE) { const e = $(`#hb-${n}`), html = t[n] || ''; if (e.dataset.h !== html) { const x = $('.hb-reihe', e)?.scrollLeft || 0; e.innerHTML = html; e.dataset.h = html; const r = $('.hb-reihe', e); if (r) r.scrollLeft = x; } }
    $('#hb').dataset.teil = h.teil; leiste(); male(); platz();
  }
  // Die Kamera soll den freien Teil des Bildes nutzen
  function platz() {
    if (!haus) return; const H = $('#hb').clientHeight, o = $('#hb-oben'), u = $('#hb-unten'), quer = H < 520, a = Math.min(H * 0.4, (o.offsetTop || 0) + o.offsetHeight + (quer ? 0 : 4)), b = Math.min(H * 0.5, u.offsetHeight ? H - u.offsetTop + 4 : 10), n = `${Math.round(a / 8)}|${Math.round(b / 8)}|${H}`;
    if (n === rand) return; rand = n; haus.rand = { oben: a, unten: b, links: 0, rechts: 0 }; haus.groesse();
  }
  function leiste() { const e = $('.hb-zeit i'); if (!e || !P.S?.haus?.bis) return; const h = P.S.haus, g = Math.max(1, h.bis - h.seit), r = k.rest(); e.style.transform = `scaleX(${Math.min(1, r / g).toFixed(3)})`; e.parentElement.classList.toggle('knapp', r < 15000); const z = $('.hb-sek'); if (z) z.textContent = Math.ceil(r / 1000); }
  function klick(e) {
    const b = e.target.closest('[data-tu]'); if (!b || b.disabled) return; vibrate(10);
    if (b.dataset.tu === 'fertig') { los('fertig', { an: true }); return; }
    spiel(P.S)?.tu(b.dataset, P.S); live(P.S);
  }
  function melde(text, art) {
    const el = $('#haus-meldung'); if (!el) { toast(text); return; }
    const d = document.createElement('p'); d.className = `m-${art}`; d.textContent = text; el.append(d); while (el.children.length > 2) el.firstElementChild.remove(); setTimeout(() => d.remove(), 4800);
  }
  function message(m) {
    const S = P.S; if (!S || !meins(S)) return false; const h = S.haus;
    switch (m.type) {
      case 'geh': { const f = k.fig(m.f); if (f) Object.assign(f, { von: m.von, weg: m.weg, t: m.t, blick: m.blick, tut: null }); haus?.figur({ id: m.f, tut: null }); haus?.geh(m); return true; }
      case 'fig': { const i = h.figuren.findIndex((q) => q.id === m.f.id); if (i < 0) h.figuren.push(m.f); else h.figuren[i] = m.f; haus?.figur(m.f); return true; }
      case 'sag': haus?.sag(m.f, m.text); return true;
      case 'meldung': melde(m.text, m.art); return true;
      case 'ton': ton(m.n); return true;
      default: return false;
    }
  }
  return { meins, mount, live, message, teardown, key: () => '', screen };
}
// Rangliste am Ende, für beide Spiele gleich
export function urkunden(S, punkte) {
  const l = [...S.players].sort((a, b) => b.score - a.score), platz = (p) => 1 + l.filter((q) => q.score > p.score).length;
  return `<ol class="urkunden">${l.map((p) => `<li style="--c:${esc(p.color)}">${punkte ? `<b class="rang" aria-label="Platz ${platz(p)}">${platz(p)}.</b>` : ''}${av(p, 'gr')}<div><b>${esc(p.name)}</b><strong>${esc(S.titel?.[p.id]?.[0])}</strong><p>${esc(S.titel?.[p.id]?.[1])}</p></div>${punkte ? `<b class="summe">${p.score}</b>` : ''}</li>`).join('')}</ol>
    <div class="p-actions">${S.you.isHost ? '<button class="p-btn" data-p="again">Nochmal spielen</button>' : S.you.role === 'tv' ? '' : `<p>${esc(S.hostName || 'Der Host')} kann eine neue Partie starten.</p>`}</div>`;
}
