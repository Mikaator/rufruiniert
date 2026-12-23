// „Betrüger am Telefon“, Client: Dienstplan, Telefonat (Senior mit eigener Maus, Anrufer mit Livebild), Verdacht, Mitschnitt, Abrechnung.
import { $, $$, esc, av, doneList, hostNext, toast, vibrate, reduceMotion } from '../shared/party.js';
import { Blick } from './system/blick.js';
import { ANRUF } from './system/modi.js';
import { ton } from './system/toene.js';

const PHASEN = ['dienst', 'telefon', 'verdacht', 'mitschnitt', 'abrechnung'];
export const TITEL = { dienst: 'Gleich klingelt es', telefon: 'Am Telefon', verdacht: 'Was war die Falle?', mitschnitt: 'Der Mitschnitt', abrechnung: 'Abrechnung' };
const FIRMA = 'Firma Krümel & Söhne';
// Fertige Sätze: Am Handy tippt es sich langsam, und alte Leute reden sowieso so
const SPRUECHE = {
  s: ['Wer ist da bitte?', 'Welches Fenster? Ich hab nur das zum Hof.', 'Wo genau muss ich da klicken?', 'Warum denn das?', 'Moment, ich hole meine Brille.', 'Das hat mein Enkel verboten.', 'Und was mache ich als Nächstes?', 'Sie klingen aber jung.'],
  a: ['Guten Tag, hier spricht die Technik!', 'Sehr gut machen Sie das.', 'Das ist reine Routine.', 'Bitte schnell, es eilt!', 'Machen Sie erst mal ein anderes Fenster zu.', 'Das macht heute jeder.', 'Nein, das kostet nichts. Fast nichts.', 'Sie sind mein Lieblingskunde.'],
};
const HOERER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 2.500l3.500 5-2 2.300q1.700 4 6.200 6.200l2.300-2 5 3.500q-.5 4-4 4.500Q3.500 20.500 2 6.500q.5-3.500 4.500-4z" fill="currentColor"/></svg>';

export function baueTelefon({ P, ort, imTelefon }) {
  let aktiv = null, blick = null, raf = 0, lokal = {}, gesehen = {}, warnt = '', gezeigt = -1;
  const spieler = (S, id) => S.players.find((p) => p.id === id);
  const wahl = (S) => { // welches Gespräch ist gerade vorn?
    const l = S.calls || [], a = l.find((c) => c.id === aktiv);
    if (a?.ende && S.you.role === 'player') { const um = ((lokal.ende ||= {})[a.id] ||= Date.now()); if (Date.now() - um < 5000) return a; } // eigenes Ergebnis erst sehen, dann mithören
    if (a && (!a.ende || l.every((c) => c.ende)) && (S.you.role !== 'tv' || !a.ende)) return a;
    const b = l.find((c) => !c.ende) || l[0]; aktiv = b?.id ?? null; return b;
  };
  const istAnrufer = (S, c) => c.anrufer === S.you.id, istSenior = (S, c) => c.senior === S.you.id;
  const weg = (m) => { const o = ort(m); return o ? `<span class="wo" aria-hidden="true">${o.bild}</span>` : ''; };
  const pfad = (m) => { const o = ort(m); return o ? `${o.name}${o.wie ? `, ${o.wie}` : ''}` : ''; };

  // ---------- Dienstplan: Rolle und Falle ----------
  const regel = (t, d) => `<li><b>${t}</b><span>${d}</span></li>`;
  function dienst(S) {
    if (!S.rolle) return `<div class="mitte"><h1>Du schaust zu</h1><p>Gleich hörst du bei allen Gesprächen mit.</p><div id="wer"></div></div>`;
    if (S.rolle === 'senior') {
      const c = S.calls[0];
      return `<div class="mitte tel-dienst"><div class="tel-ausweis senior"><p>Du bist</p><h1>${esc(c.sname)}</h1><p>Du sitzt an deinem eigenen Computer, und gleich ruft „${esc(c.als)}“ an.</p></div>
        <ol class="tel-regeln">${regel('Zwei Bitten sind harmlos', 'Jede bringt dir und dem Anrufer Punkte. Mit der zweiten bist du durch.')}${regel('Eine ist die Falle', 'Machst du sie, bist du deine Punkte los.')}${regel('Frag zweimal „Warum?“', 'Bei der Falle kommen Betrüger meistens ins Stottern. Einmal dürfen sie aber absichtlich stottern.')}${regel('Ruf einmal die echte Firma an', `Sie verrät dir eine harmlose Bitte. Auflegen geht nach ${ANRUF.auflegenAb} Sekunden.`)}</ol>
        <div class="p-actions"><button class="p-btn" id="fertig">Ich gehe ran</button><div id="wer"></div></div></div>`;
    }
    return `<div class="mitte tel-dienst breitere"><div class="tel-ausweis anrufer"><p>${FIRMA}, Telefondienst</p><h1>${esc(S.calls[0].als)}</h1><p>Du rufst ${S.calls.map((c) => esc(c.sname)).join(' und ')} an. Welche Bitte soll die Falle sein?</p></div>
      ${S.calls.map((c) => `<section class="tel-wahl"><h2>${esc(c.sname)}</h2><div data-call="${c.id}">${fallen(c)}</div></section>`).join('')}
      <p class="tipp">Am Telefon tippst du eine Bitte an, um sie anzusagen. Fragt der Senior „Warum?“, stotterst du bei der Falle meistens. Einmal darfst du bei Harmlosem absichtlich stottern. Nach zwei harmlosen Bitten ist Schluss.</p>
      <div class="p-actions"><button class="p-btn" id="fertig">Nummer wählen</button><div id="wer"></div></div></div>`;
  }
  const fallen = (c) => c.auftraege.map((m) => `<button class="tel-falle" data-falle="${esc(m.id)}" aria-pressed="${c.falle === m.id}">${weg(m)}<span><b>${esc(m.text)}</b><small>${esc(pfad(m))}</small></span><em>${c.falle === m.id ? 'Falle' : 'harmlos'}</em></button>`).join('');

  // ---------- Telefonat ----------
  const tabs = (S) => (S.calls.length < 2 ? '' : `<div class="tel-tabs" role="group" aria-label="Gespräch wählen">${S.calls.map((c) => { const neu = (c.band?.at(-1)?.n || 0) > (gesehen[c.id] || 0); return `<button data-tab="${c.id}" aria-pressed="${c.id === aktiv}">${esc(c.sname)}${c.ende ? ' <small>vorbei</small>' : neu && c.id !== aktiv ? '<i aria-label="neue Nachricht"></i>' : ''}</button>`; }).join('')}</div>`);
  function telefon(S) {
    const c = wahl(S); if (!c) return '<div class="mitte"><h1>Niemand telefoniert</h1></div>';
    const s = istSenior(S, c), a = istAnrufer(S, c), art = s ? 's' : 'a';
    return `<div class="tel ${s ? 'ist-senior' : a ? 'ist-anrufer' : 'hoert-mit'}">
      <div class="tel-bild"><div class="monitor"><div class="glas"><div class="schirm" id="telschirm" role="application" aria-label="Computer von ${esc(c.sname)}"></div><div class="glanz"></div></div><div class="kinn"><span>${esc(c.sname)}</span><i class="led"></i></div></div>
        <button class="tel-lupe" id="tel-ganz" type="button"></button><div class="tel-hinweis" id="tel-hinweis" role="status" hidden></div></div>
      <section class="tel-apparat" aria-label="Telefon">
        <div id="tel-tabs">${tabs(S)}</div>
        <header>${HOERER}<div><b>${s ? esc(c.als) : esc(c.sname)}</b><span id="tel-stand"></span></div></header>
        ${a ? '<ul class="tel-auftraege" id="tel-auftraege"></ul>' : s ? '<div id="tel-sauber"></div>' : ''}
        <ol class="tel-chat" id="tel-chat" aria-live="polite"></ol>
        ${s || a ? `<div id="tel-frage"></div><div class="tel-sprueche">${SPRUECHE[art].map((t) => `<button type="button" data-spruch="${esc(t)}">${esc(t)}</button>`).join('')}</div>
        <form class="tel-eingabe" autocomplete="off"><input class="p-input" maxlength="160" enterkeyhint="send" aria-label="Was sagst du?" placeholder="Was sagst du?"><button class="p-btn small">Sagen</button></form>
        <div class="tel-tasten">${s ? '<button class="p-btn small" id="tel-warum">Warum?</button><button class="p-btn small ghost" id="tel-zurueck">Echte Firma</button><button class="p-btn small alt" id="tel-auflegen">Auflegen</button>' : '<button class="p-btn small ghost" id="tel-fern"></button><button class="p-btn small alt" type="button" id="tel-blase"></button>'}</div>` : '<div id="tel-wette"></div>'}
      </section></div>`;
  }
  const kennung = (c, n) => `${c.id}:${n}`;
  const zeile = (S, c, l) => {
    const meins = (l.k === 's' && istSenior(S, c)) || (l.k !== 's' && istAnrufer(S, c)), wer = l.k === 's' ? c.sname : c.als;
    if (l.k === 'p' || l.k === 'h' || l.k === 'v') return `<li class="tel-notiz k-${l.k}">${l.k === 'h' ? 'Erledigt: ' : ''}${esc(l.text)}</li>`;
    return `<li class="tel-wort k-${l.k} ${meins ? 'meins' : ''}">${meins ? '' : `<b>${esc(wer)}</b>`}<span>${esc(l.text)}</span>${l.k === 'w' ? '<small>eine der drei Bitten</small>' : l.k === 'b' ? '<small>als Sprechblase auf dem Bildschirm</small>' : ''}</li>`;
  };
  function chat(S, c, zwang) {
    const ol = $('#tel-chat'); if (!ol) return;
    const letzte = c.band?.at(-1)?.n || 0, k = kennung(c, letzte); if (!zwang && ol.dataset.k === k) return;
    const vorher = ol.dataset.k?.startsWith(`${c.id}:`) ? +ol.dataset.k.split(':')[1] : 0, unten = !vorher || ol.scrollHeight - ol.scrollTop - ol.clientHeight < 90;
    const neu = c.band.filter((l) => l.n > vorher);
    if (vorher) ol.insertAdjacentHTML('beforeend', neu.map((l) => zeile(S, c, l)).join('')); else ol.innerHTML = c.band.map((l) => zeile(S, c, l)).join('') || `<li class="tel-notiz">${istSenior(S, c) ? 'Es klingelt. Sag etwas!' : istAnrufer(S, c) ? `${esc(c.sname)} hat abgenommen. Stell dich vor!` : 'Noch sagt niemand etwas.'}</li>`;
    ol.dataset.k = k; gesehen[c.id] = letzte; if (unten) ol.scrollTop = ol.scrollHeight;
  }
  const setze = (sel, html) => { const e = $(sel); if (e && e.dataset.h !== html) { e.innerHTML = html; e.dataset.h = html; } };

  // Zettel des Seniors: offene Bitten, wie der Anrufer auf „Warum?“ reagiert hat, und beim Nachbohren die Auswahl
  const fragbar = (c) => (c.warumUebrig > 0 ? (c.bitten || []).filter((m) => !m.warum && !c.sauber.some((x) => x.text === m.text)) : []);
  function zettel(c) {
    const waehlt = lokal.bohrt && fragbar(c).length > 1 && !c.bohrt && !c.ende && !c.zurueck;
    const echt = c.sauber.filter((m) => !m.fertig).map((m) => `<p class="tel-echt"><b>Harmlos, sagt die echte Firma:</b> ${esc(m.text)} <small>${esc(pfad(m))}</small></p>`).join('');
    const l = (c.bitten || []).filter((m) => !c.sauber.some((x) => x.text === m.text));
    if (waehlt) return `<div class="tel-zettel waehlt"><b>Bei welcher Bitte bohrst du nach?</b>${fragbar(c).map((m) => `<button type="button" data-warum="${esc(m.id)}">${esc(m.text)}</button>`).join('')}</div>`;
    return echt + (l.length ? `<ul class="tel-zettel">${l.map((m) => `<li class="${m.warum || ''}"><span>${esc(m.text)}</span>${m.warum ? `<em>${m.warum === 'stottert' ? 'stotterte' : 'blieb ruhig'}</em>` : ''}</li>`).join('')}</ul>` : '');
  }
  const wette = (c) => (c.wette ? `<p class="tel-leise">Deine Wette: ${esc(c.sname)} ${c.wette === 'falle' ? 'fällt rein' : 'kommt durch'}.</p>`
    : c.darfWetten ? `<div class="tel-bitte"><p>Fällt <b>${esc(c.sname)}</b> rein? Richtig gewettet bringt 40 Punkte.</p><div><button class="p-btn small" data-wette="falle">Fällt rein</button><button class="p-btn small ghost" data-wette="durch">Kommt durch</button></div></div>` : '<p class="tel-leise">Du hörst nur mit.</p>');
  // Erster Tipp sagt die Bitte an, jeder weitere sagt dazu, wo es langgeht
  const auftrag = (c, m, zu) => {
    const o = ort(m), art = m.id === c.falle ? 'Falle' : 'harmlos';
    return `<li class="${m.fertig ? 'ok' : ''} ${m.id === c.falle ? 'falle' : ''}"><button type="button" data-bitte="${esc(m.id)}" ${m.fertig || zu ? 'disabled' : ''}>${weg(m)}<span><b>${esc(m.text)}</b><small>${esc(o?.name || '')}<i>${esc(o?.wie ? `, ${o.wie}` : '')}</i></small></span><em>${m.fertig ? 'erledigt' : art}${m.fertig ? '' : `<u>${m.gesagt ? 'Weg sagen' : 'Ansagen'}</u>`}</em></button></li>`;
  };

  // ---------- Bildschirm ----------
  const call = () => P.S?.calls?.find((c) => c.id === aktiv);
  const darfKlicken = (S, c) => !!c && !c.ende && (istSenior(S, c) || (istAnrufer(S, c) && c.fern > 0));
  function mountBild(S, c) {
    const los = (t, m) => { P.send({ t, c: aktiv, ...m, expect: P.expect() }); vibrate(10); };
    blick = new Blick($('#telschirm'), { pc: c.pc, z: c.z, ganz: !istSenior(S, c), knopf: $('#tel-ganz'), darf: () => darfKlicken(P.S, call()),
      klick: (x, y) => los('maus', { x, y }), zieh: (x, y, x2, y2) => los('zieh', { x, y, x2, y2 }),
      zeig: (x, y) => { const q = call(); if (q && istSenior(P.S, q)) P.send({ t: 'zeig', c: q.id, x, y, expect: P.expect() }); },
      verboten: () => { const q = call(); if (q && !q.ende && istAnrufer(P.S, q)) toast('Du siehst nur zu. Bitte um die Maus, um selbst zu klicken.'); } });
  }

  function mount(S) {
    if (S.phase === 'telefon') {
      const c = wahl(S); if (!c) return;
      mountBild(S, c); chat(S, c, true); if (!lokal.klingel) { lokal.klingel = 1; ton('klingeln'); }
      const sag = (text) => { text = text.trim(); if (!text) return; P.send({ t: 'sag', c: aktiv, text, expect: P.expect() }); };
      const inp = $('.tel-eingabe input');
      $('.tel-eingabe')?.addEventListener('submit', (e) => { e.preventDefault(); sag(inp.value); inp.value = ''; });
      $('#tel-blase')?.addEventListener('click', () => { const t = inp.value.trim(); if (!t) { toast('Schreib zuerst den Text für die Sprechblase.'); inp.focus(); return; } P.send({ t: 'blase', c: aktiv, text: t, expect: P.expect() }); inp.value = ''; });
      $('.tel-sprueche')?.addEventListener('click', (e) => { const b = e.target.closest('[data-spruch]'); if (b) sag(b.dataset.spruch); });
      $('#tel-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b && S.you.role !== 'tv') { aktiv = b.dataset.tab; P.rerender(); } });
      $('#tel-zurueck')?.addEventListener('click', () => P.send({ t: 'zurueck', c: aktiv, expect: P.expect() }));
      const bohre = (m) => { lokal.bohrt = false; P.send({ t: 'warum', c: aktiv, m, expect: P.expect() }); };
      $('#tel-warum')?.addEventListener('click', () => { const q = call(), l = q ? fragbar(q) : []; if (l.length === 1) bohre(l[0].id); else if (l.length) { lokal.bohrt = !lokal.bohrt; live(P.S); } });
      $('#tel-sauber')?.addEventListener('click', (e) => { const b = e.target.closest('[data-warum]'); if (b) bohre(b.dataset.warum); });
      $('#tel-wette')?.addEventListener('click', (e) => { const b = e.target.closest('[data-wette]'); if (b) { P.send({ t: 'wette', c: aktiv, auf: b.dataset.wette, expect: P.expect() }); vibrate(12); } });
      $('#tel-auftraege')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-bitte]'), m = b && call()?.auftraege.find((x) => x.id === b.dataset.bitte); if (!m) return;
        if (!m.gesagt) P.send({ t: 'bitte', c: aktiv, m: m.id, expect: P.expect() }); else sag(pfad(m) ? `Das finden Sie hier: ${pfad(m)}` : 'Schauen Sie mal auf den Schreibtisch.');
        vibrate(12);
      });
      let sicher = 0; $('#tel-auflegen')?.addEventListener('click', (e) => { if (Date.now() - sicher < 3000) { P.send({ t: 'auflegen', c: aktiv, expect: P.expect() }); return; } sicher = Date.now(); e.target.textContent = 'Wirklich auflegen?'; setTimeout(() => { if (e.target.isConnected) live(P.S); }, 3050); });
      $('#tel-fern')?.addEventListener('click', () => P.send({ t: 'fernfrage', c: aktiv, expect: P.expect() }));
      $('#tel-frage')?.addEventListener('click', (e) => { const b = e.target.closest('[data-fern], [data-bluff]'); if (b?.matches('[data-bluff]')) P.send({ t: 'bluff', c: aktiv, expect: P.expect() }); else if (b) P.send(b.dataset.fern === 'weg' ? { t: 'fernweg', c: aktiv, expect: P.expect() } : { t: 'fern', c: aktiv, ja: b.dataset.fern === 'ja', expect: P.expect() }); });
    } else {
      lokal = {}; gesehen = {}; aktiv = null;
      $('#fertig')?.addEventListener('click', () => P.send({ t: 'fertig', an: !P.S.fertig, expect: P.expect() }));
      $$('[data-call]').forEach((d) => d.addEventListener('click', (e) => { const b = e.target.closest('[data-falle]'); if (b) { P.send({ t: 'falle', c: d.dataset.call, m: b.dataset.falle, expect: P.expect() }); vibrate(12); } }));
      $('#tel-tipp')?.addEventListener('click', (e) => { const b = e.target.closest('[data-tipp]'); if (b) { P.send({ t: 'tipp', c: P.S.calls[0].id, m: b.dataset.tipp, expect: P.expect() }); vibrate(12); } });
      if (S.phase === 'mitschnitt') { gezeigt = -1; band(); }
      if (S.phase === 'abrechnung') ton('tada');
    }
  }
  function teardown() { cancelAnimationFrame(raf); raf = 0; blick?.ende(); blick = null; }

  // ---------- Verdacht ----------
  function verdacht(S) {
    const c = S.calls?.find((x) => x.auswahl);
    if (!c) return `<div class="mitte"><h1>Die Senioren grübeln</h1><p>Sie raten gerade, welche Bitte die Falle war.</p><div id="wer"></div>${S.you.isHost ? hostNext(S) : ''}</div>`;
    return `<div class="mitte tel-dienst"><h1>Welche Bitte war die Falle?</h1><p>Das alles wollte ${esc(c.als)} von dir. Triffst du die Falle, gibt es 100 Punkte.</p><div id="tel-tipp">${auswahl(c)}</div><div id="wer"></div>${S.you.isHost ? hostNext(S) : ''}</div>`;
  }
  const auswahl = (c) => c.auswahl.map((m) => `<button class="tel-falle" data-tipp="${esc(m.id)}" aria-pressed="${c.tipp === m.id}" ${m.fertig ? 'disabled' : ''}>${weg(m)}<span><b>${esc(m.text)}</b><small>${m.fertig ? 'Hast du gemacht, war harmlos' : esc(pfad(m))}</small></span>${c.tipp === m.id ? '<em>Falle</em>' : ''}</button>`).join('');

  // ---------- Mitschnitt ----------
  const SCHLUSS = { falle: ['Reingefallen!', 'falle'], sauber: ['Alles Harmlose erledigt, Falle vermieden', 'gut'], aufgelegt: ['Aufgelegt', ''], zeit: ['Zeit abgelaufen', ''], getrennt: ['Verbindung verloren', ''] };
  function mitschnitt(S) {
    const m = S.mit, an = spieler(S, m.anrufer), se = spieler(S, m.senior), [text, art] = SCHLUSS[m.ende.art], erkannt = m.tipp && m.tipp === m.falle;
    const wie = m.ende.fern ? 'Reingefallen, per Fernhilfe!' : text;
    return `<div class="mitte tel-mit"><div class="tel-paar">${an ? av(an) : ''}<div><b>${esc(an?.name || 'Jemand')}</b><span>als ${esc(m.als)}</span></div>${HOERER}<div><b>${esc(se?.name || 'Jemand')}</b><span>als ${esc(m.sname)}</span></div>${se ? av(se) : ''}</div>
      <ol class="tel-chat band" id="tel-band">${m.zeilen.map((l) => zeile(S, m, l)).join('').replaceAll('<li class="', '<li class="zu ')}</ol>
      <section class="tel-aufdecken zu" id="tel-auf"><h2 class="${art}">${wie}${m.ende.art !== 'falle' && m.ende.art !== 'sauber' ? (erkannt ? '. Falle erkannt!' : m.tipp ? '. Falsche Falle verdächtigt' : '') : ''}</h2><ul>${m.auftraege.map((a) => `<li class="${a.id === m.falle ? 'falle' : ''}"><em>${a.id === m.falle ? 'Falle' : 'harmlos'}</em><span>${esc(a.text)}</span>${a.fertig ? '<small>gemacht</small>' : ''}</li>`).join('')}</ul></section>
      ${hostNext(S, S.seite < S.seiten - 1 ? 'Nächstes Gespräch' : 'Zur Abrechnung')}</div>`;
  }
  function band() {
    const S = P.S; if (S?.phase !== 'mitschnitt') return; raf = requestAnimationFrame(band);
    const li = $$('#tel-band > li'), i = Math.floor((P.now() - S.ab - 900) / ANRUF.zeile); if (i === gezeigt || i < 0) return;
    const erst = gezeigt < 0 && i > 1; gezeigt = i; li.forEach((l, j) => l.classList.toggle('zu', j > i));
    const jetzt = li[Math.min(i, li.length - 1)], box = $('#tel-band'); if (jetzt) box.scrollTo({ top: jetzt.offsetTop - box.clientHeight * 0.6, behavior: reduceMotion ? 'auto' : 'smooth' });
    if (i < li.length) { if (!erst) ton('zeile'); }
    else { const auf = $('#tel-auf'); if (auf.classList.contains('zu')) { auf.classList.remove('zu'); ton(S.mit.ende.art === 'falle' ? 'erwischt' : 'tada'); auf.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' }); } }
  }

  // ---------- Abrechnung und Ende ----------
  function abrechnung(S) {
    const w = S.wertung, l = [...S.players].sort((a, b) => b.score - a.score);
    return `<div class="breit"><h1>${esc(w.fazit)}</h1><ul class="akten">${l.map((p) => { const c = S.paare.filter((x) => x.anrufer === p.id), s = S.paare.find((x) => x.senior === p.id); return `<li class="akte" style="--c:${esc(p.color)}"><header>${av(p)}<b>${esc(p.name)}</b><em class="${c.length ? 'halunke' : 'enkel'}">${esc(c[0]?.als || s?.sname || 'schaute zu')}</em><strong>${w.plus[p.id] > 0 ? '+' : ''}${w.plus[p.id] || 0}</strong></header>${w.posten[p.id]?.length ? `<dl>${w.posten[p.id].map(([t, n]) => `<div><dt>${esc(t)}</dt><dd>${n > 0 ? '+' : ''}${n}</dd></div>`).join('')}</dl>` : '<p class="durch">Heute gab es nichts zu holen.</p>'}<footer>${p.score} Punkte insgesamt</footer></li>`; }).join('')}</ul>
      ${hostNext(S, S.round < S.runden ? 'Rollen tauschen' : 'Zum Ende')}${S.you.isHost || S.you.role === 'tv' ? '' : `<p class="wartet">${esc(S.hostName || 'Der Host')} macht gleich weiter.</p>`}</div>`;
  }
  function ende(S) {
    const l = [...S.players].sort((a, b) => b.score - a.score), vorn = l.filter((p) => p.score === l[0].score), platz = (p) => 1 + l.filter((q) => q.score > p.score).length;
    return `<div class="breit ende"><h1>${vorn.length > 1 ? `Gleichstand: ${vorn.map((p) => esc(p.name)).join(' und ')}` : `${esc(l[0].name)} wird Mitarbeiter des Monats`}</h1><ol class="urkunden">${l.map((p) => `<li style="--c:${esc(p.color)}"><b class="rang" aria-label="Platz ${platz(p)}">${platz(p)}.</b>${av(p, 'gr')}<div><b>${esc(p.name)}</b><strong>${esc(S.titel[p.id]?.[0])}</strong><p>${esc(S.titel[p.id]?.[1])}</p></div><span>${p.score}</span></li>`).join('')}</ol>
      <div class="p-actions">${S.you.isHost ? '<button class="p-btn" data-p="again">Nochmal spielen</button>' : S.you.role === 'tv' ? '' : `<p>${esc(S.hostName || 'Der Host')} kann eine neue Partie starten.</p>`}</div></div>`;
  }

  // ---------- Bei jedem Stand ----------
  function live(S) {
    setze('#wer', S.phase === 'telefon' ? '' : doneList(S));
    const f = $('#fertig'); if (f) { f.textContent = S.fertig ? 'Warte auf die anderen' : S.rolle === 'senior' ? 'Ich gehe ran' : 'Nummer wählen'; f.classList.toggle('ghost', S.fertig); }
    if (S.phase === 'dienst') $$('[data-call]').forEach((d) => { const c = S.calls.find((x) => x.id === d.dataset.call); if (c?.auftraege) setze(`[data-call="${c.id}"]`, fallen(c)); });
    if (S.phase === 'verdacht') { const c = S.calls?.find((x) => x.auswahl); if (c) setze('#tel-tipp', auswahl(c)); }
    if (S.phase !== 'telefon') return;
    const vorher = aktiv, c = wahl(S); if (!c) return;
    if (vorher && aktiv !== vorher) { P.rerender(); return; }
    const s = istSenior(S, c), a = istAnrufer(S, c);
    blick?.zeichne(c.pc); blick?.zeiger(c.z); chat(S, c); setze('#tel-tabs', tabs(S));
    const um = performance.now(); if (lokal.ref !== S) { lokal.ref = S; lokal.um = um; } const seit = (um - lokal.um) / 1000, rest = (n) => Math.max(0, Math.ceil(n - seit));
    const st = $('#tel-stand'); if (st) st.textContent = c.ende ? 'Aufgelegt' : c.zurueck ? (s ? `Rückfrage läuft, noch ${rest(c.zurueck)} s` : 'In der Warteschleife') : s ? FIRMA : a ? 'hört dir zu' : `spricht mit ${c.als}`;
    const zu = !!c.ende || !!c.zurueck;
    if (a) setze('#tel-auftraege', c.auftraege.map((m) => auftrag(c, m, zu)).join(''));
    if (s) setze('#tel-sauber', zettel(c));
    if (!s && !a) setze('#tel-wette', wette(c));
    if (s) setze('#tel-frage', c.frage ? `<div class="tel-bitte"><p><b>${esc(c.als)}</b> möchte an deine Maus. Ehrliche Hilfe bringt euch beiden 100 extra.</p><div><button class="p-btn small" data-fern="ja">Erlauben</button><button class="p-btn small ghost" data-fern="nein">Finger weg</button></div></div>` : c.fern ? `<div class="tel-bitte warn"><p><b>${esc(c.als)}</b> klickt gerade an deinem Computer.</p><div><button class="p-btn small" data-fern="weg">Maus zurückholen</button></div></div>` : '');
    if (a) setze('#tel-frage', c.bohrt ? `<div class="tel-bitte ${c.bohrt.stottert ? 'warn' : ''}"><p><b>${esc(c.sname)} fragt: Warum?</b> ${c.bohrt.stottert ? 'Du kommst gleich ins Stottern!' : 'Du bleibst ganz ruhig.'}</p>${c.bohrt.bluff ? '<div><button class="p-btn small" data-bluff>Absichtlich stottern</button></div>' : ''}</div>` : '');
    const hin = $('#tel-hinweis'), text = c.ende ? { falle: s ? 'Du bist reingefallen!' : a ? 'Falle zugeschnappt!' : 'Reingefallen!', sauber: s ? 'Geschafft, ohne Falle!' : a ? `${c.sname} hat dich durchschaut` : 'Falle vermieden!' }[c.ende.art] || 'Aufgelegt' : c.fern && !s ? (a ? 'Du hast die Maus!' : 'Fernzugriff läuft') : c.zurueck && a ? 'Warteschleife: Sie ruft die echte Firma an'.replace('Sie', c.sname) : '';
    if (hin) { hin.hidden = !text; if (hin.textContent !== text) { hin.textContent = text; if (text && warnt !== text) ton('ding'); } warnt = text; hin.className = `tel-hinweis ${c.ende?.art === 'falle' ? 'schlimm' : ''}`; }
    $$('.tel-eingabe :is(input, button), .tel-sprueche button').forEach((e) => { e.disabled = zu; });
    const bl = $('#tel-blase'); if (bl) { bl.textContent = `Als Sprechblase (${c.blasen})`; bl.disabled = zu || c.blasen <= 0; }
    const zr = $('#tel-zurueck'); if (zr) { zr.disabled = zu || c.zurueckWeg || c.bohrt; zr.textContent = c.zurueck ? 'Rückfrage läuft' : c.zurueckWeg ? 'Schon gefragt' : 'Echte Firma'; }
    const wa = $('#tel-warum'); if (wa) { wa.disabled = zu || c.bohrt || !fragbar(c).length; wa.textContent = c.bohrt ? 'Na?' : lokal.bohrt ? 'Doch nicht' : `Warum? (${c.warumUebrig ?? 0})`; }
    const au = $('#tel-auflegen'); if (au) { const n = rest(c.auflegenIn); au.disabled = !!c.ende || n > 0; au.textContent = n > 0 ? `Auflegen in ${n}\u00a0s` : 'Auflegen'; }
    const fe = $('#tel-fern'); if (fe) { fe.disabled = zu || c.frage || c.fern > 0 || c.fernNr >= ANRUF.fernMax; fe.textContent = c.fern > 0 ? `Du hast die Maus, noch ${rest(c.fern)} s` : c.frage ? 'Du hast um die Maus gebeten' : c.fernNr >= ANRUF.fernMax ? 'Keine Fernhilfe mehr' : 'Um die Maus bitten'; }
  }
  setInterval(() => { const S = P.S; if (S?.phase === 'telefon' && $('.tel') && !Number.isNaN(P.timeLeft())) { const au = $('#tel-auflegen'); if (au?.textContent.startsWith('Wirklich')) return; live(S); } }, 1000);

  function message(m) {
    const S = P.S; if (S?.phase !== 'telefon') return false;
    const c = S.calls?.find((x) => x.id === m.c);
    switch (m.type) {
      case 'pc': if (c) { c.pc = m.pc; if (c.id === aktiv) blick?.zeichne(m.pc); } return true;
      case 'zeile': if (c && m.z.n > (c.band.at(-1)?.n || 0)) { c.band.push(m.z); chat(S, call()); setze('#tel-tabs', tabs(S)); const fremd = (istSenior(S, c) ? 'abw' : 's').includes(m.z.k); if (fremd) { ton('zeile'); vibrate(15); } } return true;
      case 'zeig': if (c) { c.z = { x: m.x, y: m.y }; if (c.id === aktiv) blick?.zeiger(c.z); } return true;
      case 'klick': if (c) { c.z = { x: m.x, y: m.y }; if (c.id === aktiv) { blick?.zeiger(c.z); blick?.klickring(m.x, m.y); } } return true;
      case 'ton': ton(m.n); return true;
      case 'geschafft': ton('geschafft'); toast(`Harmlos erledigt: ${m.text}`); return true;
      default: return false;
    }
  }
  const meins = (S) => imTelefon(S) && (PHASEN.includes(S.phase) || S.phase === 'end');
  return { meins, mount, live, message, teardown,
    key: (S) => (S.phase === 'telefon' ? `${S.rolle}|${wahl(S)?.id}` : S.phase === 'mitschnitt' ? S.seite : ''),
    screen: (S) => ({ dienst, telefon, verdacht, mitschnitt, abrechnung, end: ende }[S.phase](S)) };
}
