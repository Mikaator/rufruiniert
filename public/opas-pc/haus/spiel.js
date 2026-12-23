// „Opas Geburtstag“, Client: Rollenkarte, 3D-Haus mit Bedienung, Handgriffe, Gästeliste, Opas PC, Aufklärung.
// Regeln und Nachrichten: docs/opas-geburtstag.md. Die 3D-Ansicht (szene.js) wird erst geladen, wenn sie gebraucht wird.
import { $, $$, esc, av, doneList, hostNext, toast, vibrate, reduceMotion } from '../../shared/party.js';
import { Blick } from '../system/blick.js';
import { ton } from '../system/toene.js';
import { STATIONEN, TEMPO, raumVon } from './karte.js';
import { HAUS, BEUTE, ZEICHEN } from './texte.js';

const PHASEN = ['rolle', 'feier', 'aufklaerung'];
export const TITEL = { rolle: 'Deine Rolle', feier: 'Opas Geburtstag', aufklaerung: 'Wer war es?', end: 'Die Party ist vorbei' };
const TOENE = { klingel: 'ding', telefon: 'klingeln', alarm: 'error', dunkel: 'aus', licht: 'ding', erledigt: 'tada', fertig: 'geschafft', daneben: 'funke', erwischt: 'erwischt', irrtum: 'error', hupe: 'tuer', abgehoben: 'click' };
const HANDGRIFF = { halten: 1, takt: 1, folge: 1 };
const beuteName = (id) => BEUTE.find((b) => b.id === id)?.name || '';
const gross = (t) => t.replace(/^./, (c) => c.toUpperCase());
const setze = (sel, html) => { const e = $(sel); if (e && e.dataset.h !== html) { e.innerHTML = html; e.dataset.h = html; return true; } return false; };

export function baueHaus({ P, ort }) {
  let haus = null, laden = 0, gewaehlt = null, offen = false, blick = null, spiel = null, raf = 0, uhr = 0, tasten = new Set(), schritt = 0, blattKey = '';
  const imHaus = (S) => S.settings.modus === 'haus' || S.settings.modus === 'hauskoop';
  const meins = (S) => imHaus(S) && (PHASEN.includes(S.phase) || S.phase === 'end') && (!!S.haus || S.phase === 'end');
  const los = (t, m = {}) => P.send({ t, ...m, expect: P.expect() });
  const fig = (id) => P.S?.haus?.figuren.find((f) => f.id === id);
  const ich = () => fig(P.S?.haus?.ich);
  const pos = (f, t = P.now()) => {
    if (!f.weg?.length) return f.von;
    let rest = Math.max(0, t - f.t) / 1000 * TEMPO, [x, z] = f.von;
    for (const [a, b] of f.weg) { const l = Math.hypot(a - x, b - z); if (rest <= l) return l ? [x + (a - x) * rest / l, z + (b - z) * rest / l] : [a, b]; rest -= l; x = a; z = b; }
    return [x, z];
  };
  const steht = (f) => { const p = pos(f), e = f.weg?.at(-1) || f.von; return Math.hypot(p[0] - e[0], p[1] - e[1]) < 0.03; };
  const meineStation = () => { const f = ich(); if (!f || !steht(f)) return null; const p = pos(f); return Object.keys(STATIONEN).map((s) => [s, Math.hypot(STATIONEN[s].x - p[0], STATIONEN[s].z - p[1])]).filter(([, d]) => d <= HAUS.station).sort((a, b) => a[1] - b[1])[0]?.[0] || null; };
  const naechster = (a) => (a.fertig || a.pc ? null : a.schritte.find((s) => !s.fertig));
  const zielVon = (a) => (a.fertig ? null : a.pc ? 'pc' : naechster(a)?.station);

  // ---------- Rolle ----------
  const zeile = (t, d) => `<li><b>${t}</b><span>${d}</span></li>`;
  function rolle(S) {
    const h = S.haus;
    if (!h.rolle) return `<div class="mitte"><h1>Du schaust zu</h1><p>Gleich siehst du das ganze Haus von oben. In der nächsten Runde spielst du mit.</p><div id="wer"></div></div>`;
    if (h.rolle === 'familie') return `<div class="mitte haus-rolle"><div class="haus-karte"><p>Du gehörst zur</p><h1>Familie</h1><p>Opa Heinz wird achtzig, und unter den Gästen ${h.betrueger === 1 ? 'ist ein Betrüger' : `sind ${h.betrueger} Betrüger`}.</p></div>
      <ol class="haus-regeln">${zeile('Rettet die Party', `Erledigt zusammen ${h.ziel} Aufgaben. Tippe auf eine Aufgabe, dann läufst du hin.`)}${zeile('Fragt die Gäste aus', 'Tippe einen Gast an. Sagt er etwas anderes als die Gästeliste, ist er ein Betrüger. Echte Gäste irren sich nie.')}${zeile('Werft die Betrüger raus', `Trefft ihr einen echten Gast, kommen ${HAUS.irrtum} Aufgaben dazu. Eine Beule in der Jacke ist nur ein Hinweis.`)}${zeile('Bleibt dran', 'Wer nur Wache steht, verliert. Die Partyliste muss rechtzeitig fertig werden.')}</ol>
      <div class="p-actions"><button class="p-btn" id="fertig">Alles klar</button><div id="wer"></div></div></div>`;
    const m = h.maske || {}, k = (h.komplizen || []).map((id) => h.figuren.find((f) => f.id === id)?.name).filter(Boolean);
    return `<div class="mitte haus-rolle"><div class="haus-karte boese"><p>Firma Krümel & Söhne, Außendienst</p><h1>Du bist Betrüger</h1><p>Deine Verkleidung: <b>${esc(m.name)}</b>. ${m.verwandt ? `Du bist angeblich ${esc(m.verwandt)}. Was du mitgebracht hast, weißt du nicht.` : `Du hast angeblich ${esc(m.geschenk)} mitgebracht. Wie du mit Opa verwandt bist, weißt du nicht.`}</p>${k.length ? `<p>Komplize: <b>${k.map(esc).join(' und ')}</b></p>` : ''}</div>
      <ol class="haus-regeln">${zeile('Räumt die Bude leer', `Bringt ${h.beuteZiel} Sachen zum Lieferwagen oder ins Gebüsch, jeder trägt immer nur eine. Angenommen wird nur alle ${S.settings.modus === 'hauskoop' ? HAUS.wagenAuto[1] : HAUS.wagen} Sekunden etwas.`)}${zeile('Benimm dich wie ein Gast', 'Bleib mal stehen, nasche etwas, schau dir Bilder an. Wer nur rennt, fällt auf.')}${zeile('Lies die Gästeliste', 'Sie hängt an der Pinnwand. Eine falsche Antwort verrät dich sofort.')}</ol>
      <div class="p-actions"><button class="p-btn" id="fertig">Alles klar</button><div id="wer"></div></div></div>`;
  }

  // ---------- Feier ----------
  function feier(S) {
    const h = S.haus;
    return `<div class="haus ${h.rolle === 'betrueger' ? 'boese' : ''} ${h.rolle ? '' : 'zuschauer'}" id="haus">
      <div class="haus-bild" id="haus3d" role="application" aria-label="Opas Haus. Tippe Möbel, Gäste oder den Boden an."><p class="haus-laedt">Opas Haus wird aufgebaut</p></div>
      <aside class="haus-liste" id="haus-seite"><button type="button" class="haus-klapp" id="haus-klapp" aria-expanded="false"></button><div id="haus-liste"></div></aside>
      <div class="haus-meldung" id="haus-meldung" role="status"></div>
      <section class="haus-blatt" id="haus-blatt" aria-live="polite" hidden></section>
      <div class="haus-tun" id="haus-tun"></div>
    </div>`;
  }
  const stationName = (s) => STATIONEN[s]?.name || '';
  function listeHtml(S) {
    const h = S.haus, weg = h.beute.filter((b) => b.weg), da = h.beute.filter((b) => b.geliefert).length;
    if (h.rolle === 'betrueger') return `<h2>Beute holen</h2><ul class="haus-aufgaben">${h.beute.map((b) => `<li class="${b.geliefert ? 'ok' : ''}"><button type="button" data-ziel="${b.station}" ${b.weg ? 'disabled' : ''}><i class="k"></i><span><b>${gross(esc(b.name))}</b><small>${b.geliefert ? 'im Lieferwagen' : h.beuteInTasche === b.id ? 'in deiner Tasche' : b.weg ? 'hat ein Komplize' : esc(stationName(b.station))}</small></span></button></li>`).join('')}</ul>
      <p class="haus-info">${h.maske ? `Du bist <b>${esc(h.maske.name)}</b>, ${h.maske.verwandt ? esc(h.maske.verwandt) : 'Verwandtschaft unbekannt'}, ${h.maske.geschenk ? `mit ${esc(h.maske.geschenk.replace(/^einen /, 'einem ').replace(/^eine /, 'einer ').replace(/^ein /, 'einem '))}` : 'Geschenk unbekannt'}.` : 'Du sitzt im Lieferwagen.'}</p><p class="haus-info">Die Familie hat ${h.geschafft} von ${h.ziel} Aufgaben.</p>`;
    const reihe = [...h.liste].sort((a, b) => a.fertig - b.fertig);
    return `<h2>Partyliste</h2><ul class="haus-aufgaben">${reihe.map((a) => { const n = naechster(a), k = a.schritte?.filter((s) => s.fertig).length || 0; return `<li class="${a.fertig ? 'ok' : ''}"><button type="button" data-ziel="${zielVon(a) || ''}" data-auf="${esc(a.id)}" ${a.fertig || !h.rolle ? 'disabled' : ''}><i class="k"></i><span><b>${esc(a.text)}</b><small>${a.fertig ? 'erledigt' : a.pc ? 'Opas PC' : `${esc(stationName(n.station))}${a.schritte.length > 1 ? `, Schritt ${k + 1} von ${a.schritte.length}` : ''}`}</small></span>${(a.wer || []).map((id) => S.players.find((p) => p.id === id)).filter(Boolean).map((p) => av(p)).join('')}</button></li>`; }).join('')}</ul>
      <p class="haus-info">${h.rauswuerfe ? `Irrtümer: <b>${h.rauswuerfe}</b> (je ${HAUS.irrtum} Aufgaben mehr). ` : ''}Beute im Lieferwagen: <b>${da} von ${h.beuteZiel}</b>${weg.length ? `. Es fehlt: ${weg.map((b) => esc(b.name)).join(', ')}` : ''}</p>
      ${h.verdacht?.length ? `<p class="haus-info">${h.verdacht.map((v) => `<b>${gross(esc(beuteName(v.beute)))}:</b> Opa sah ${v.gaeste.map((f) => esc(fig(f)?.name)).filter((x) => x).join(', ')}`).join('<br>')}</p>` : ''}`;
  }
  const kopf = (S) => { const h = S.haus; return h.rolle === 'betrueger' ? `Beute ${h.beute.filter((b) => b.geliefert).length} von ${h.beuteZiel}` : `Aufgaben ${h.geschafft} von ${h.ziel}`; };

  // Knöpfe unten: was hier und jetzt geht
  const knopf = (t, d, art = '') => `<button type="button" class="p-btn small ${art}" ${d}>${t}</button>`;
  function tunHtml(S) {
    const h = S.haus, klingeln = () => (h.tricks?.telefon > 0 && !(h.telefon > 0) ? knopf(`Telefon klingeln lassen (${h.tricks.telefon})`, 'data-trick="telefon"', 'ghost') : '');
    if (h.rolle === 'betrueger' && h.tat?.k === 'wartet') return klingeln(); // im Lieferwagen bleibt dieser eine Streich
    if (!h.rolle || h.tat) return '';
    const g = gewaehlt && fig(gewaehlt), s = meineStation(), o = [];
    if (h.rolle === 'familie') {
      if (g?.art === 'gast') {
        const a = h.befragt?.find((b) => b.f === g.id)?.antworten || [], luegt = a.some((q) => !q.stimmt);
        const wort = a.map((q) => (q.stimmt ? `<span class="gut">${gross(esc(q.gesagt))}: stimmt</span>` : `<span class="schlecht">Sagt: ${esc(q.gesagt)}. Auf der Gästeliste steht: ${esc(q.liste)}.</span>`)).join('');
        const rat = luegt ? '<span><b>Das ist ein Betrüger!</b></span>' : a.length > 1 ? '<span>Kennt beide Antworten. Trotzdem im Auge behalten.</span>' : '';
        return `<div class="haus-gast ${luegt ? 'luegt' : ''}"><p><b>${esc(g.name)}</b>${wort}${rat}</p>${luegt || a.length > 1 ? '' : knopf(a.length ? 'Noch etwas fragen' : 'Ausfragen', 'data-frag')}${knopf('Rauswerfen', 'data-raus', 'alt')}<button type="button" class="haus-zu" data-zu aria-label="Auswahl schließen">×</button></div>`;
      }
      const a = s && h.liste.find((q) => zielVon(q) === s && !q.pc);
      if (h.telefon > 0) o.push(s === 'telefon' ? knopf('Rangehen', 'data-tu') : knopf('Zum Telefon laufen', 'data-ziel="telefon"'));
      if (h.dunkel > 0) o.push(s === 'sicherung' ? knopf('Licht anmachen', 'data-tu') : knopf('Zum Sicherungskasten', 'data-ziel="sicherung"'));
      if (a) o.push(knopf(esc(naechster(a).text), 'data-tu'));
      if (s === 'pc') o.push(knopf('An den PC setzen', 'data-tu'));
      return o.join('');
    }
    if (!h.ich) return '';
    const W = { klau: () => knopf(`${gross(esc(BEUTE.find((b) => b.station === s)?.name || 'Beute'))} einstecken`, 'data-tu="klau"', 'alt'), abgeben: () => knopf('Beute abliefern', 'data-tu="abgeben"'), liste: () => knopf('Gästeliste lesen', 'data-tu="liste"', 'ghost'), licht: () => knopf('Licht ausknipsen', 'data-tu="licht"', 'alt'), tarn: () => knopf(h.beuteInTasche ? 'Tarnen' : 'Unauffällig herumstehen', 'data-tu="tarn"', 'ghost') };
    const warten = Math.max(0, Math.ceil((wagenBis - Date.now()) / 1000)), amZiel = s === 'lieferwagen' || s === 'gebuesch';
    if (s) for (const k of h.kann || []) if (W[k] && k !== 'abgeben') o.push(W[k]());
    if (h.beuteInTasche && warten) o.push(`<p class="haus-warten">Abliefern geht in ${warten} s</p>`);
    if (h.beuteInTasche && amZiel && !warten) o.push(W.abgeben());
    if (h.beuteInTasche && !amZiel) o.push(knopf('Zum Lieferwagen', 'data-ziel="lieferwagen"'), knopf('Zum Gebüsch', 'data-ziel="gebuesch"', 'ghost'));
    o.push(klingeln()); return o.join('');
  }

  // ---------- Blatt: Handgriff, Frage, Liste, PC ----------
  const pcAufgabe = (a) => { const o = ort(a); return `<p>${o ? `<span class="wo" aria-hidden="true">${o.bild}</span>` : ''}<span><b>${esc(a.text)}</b>${o ? `<small>${esc(o.name)}${o.wie ? `, ${o.wie}` : ''}</small>` : ''}</span></p>`; };
  const balken = (x) => (x.bis ? `<div class="haus-balken"><i style="animation-duration:${Math.max(100, x.bis - x.seit)}ms;animation-delay:${Math.min(0, x.seit - P.now())}ms"></i></div>` : '');
  const TUN = { klau: 'Du steckst es ein. Bleib stehen!', abgeben: 'Du reichst die Beute rüber', licht: 'Klick', liste: 'Du liest die Gästeliste', tarn: 'Du bist ganz unauffällig', telefon: 'Du gehst ans Telefon' };
  function blattHtml(S) {
    const h = S.haus, x = h.tat; if (!x) return '';
    const abbruch = '<button type="button" class="p-btn small ghost" data-weg>Aufhören</button>', name = (id) => esc(fig(id)?.name || 'jemand');
    if (HANDGRIFF[x.k]) return `<h2>${esc(x.text)}</h2><div id="haus-griff" class="griff g-${x.k}">${griffHtml(x)}</div>${abbruch}`;
    if (x.k === 'pc') return `<div class="haus-pckopf"><div>${h.liste.filter((a) => a.pc && !a.fertig).map(pcAufgabe).join('') || '<b>Hier ist alles erledigt.</b>'}</div><button type="button" class="p-btn small" data-weg>Aufstehen</button></div><div class="haus-pc"><div class="monitor"><div class="glas"><div class="schirm" id="hauspc" role="application" aria-label="Opas Computer"></div><div class="glanz"></div></div></div><button type="button" class="tel-lupe" id="haus-ganz"></button></div>`;
    if (x.k === 'frage') return `<h2>${name(x.von)} fragt: „${esc(x.frage)}“</h2>${balken(x)}<div class="haus-antworten">${x.antworten.map((a, i) => `<button type="button" class="p-btn" data-antwort="${i}">${gross(esc(a))}</button>`).join('')}</div><p class="haus-info">Nur eine Antwort stimmt. Eine falsche oder gar keine verrät dich.</p>`;
    if (x.k === 'liste' && x.zeilen) return `<div class="haus-pckopf"><h2>Gästeliste</h2><button type="button" class="p-btn small" data-weg>Weitergehen</button></div><p class="haus-info">Merk dir deine Zeile, dann kennst du beide Antworten.</p><div class="haus-gaeste">${x.zeilen.map((z) => { const f = (k) => { const g = z.gesagt[k]; return `<span>${gross(esc(z[k]))}${g ? `<em class="${g === z[k] ? 'gut' : 'schlecht'}">${g === z[k] ? 'hat gestimmt' : `sagte: ${esc(g)}`}</em>` : ''}</span>`; }; return `<div><b>${esc(z.name)}</b>${f('verwandt')}${f('geschenk')}</div>`; }).join('')}</div>`;
    const t = { reden: `Du fragst ${esc(x.name)}: „${esc(x.frage)}“`, rauswurf: `Du schiebst ${esc(x.name)} zur Tür`, gepackt: `${name(x.von)} wirft dich raus!`, wartet: 'Rausgeflogen! Du verkleidest dich neu' }[x.k] || TUN[x.k];
    return t ? `<h2>${t}</h2>${balken(x)}${['klau', 'abgeben', 'liste', 'tarn'].includes(x.k) ? abbruch : ''}` : '';
  }
  // Die drei Handgriffe. Der Server prüft, dass es nicht schneller geht als möglich.
  function griffHtml(x) {
    if (x.k === 'halten') return '<button type="button" class="haus-halten" id="g-halten"><i></i><span>Gedrückt halten</span></button>';
    if (x.k === 'takt') return '<div class="haus-takt"><i class="feld"></i><i class="nadel"></i></div><button type="button" class="p-btn" id="g-takt">Jetzt!</button><p class="punkte" id="g-punkte"></p>';
    let s = 7; for (const c of x.zeichen.join('')) s = (s * 31 + c.codePointAt(0)) >>> 0;
    const rest = ZEICHEN.filter((z) => !x.zeichen.includes(z)), auswahl = [...x.zeichen, ...rest.slice(0, 2)].map((z) => [z, (s = (s * 1103515245 + 12345) >>> 0)]).sort((a, b) => a[1] - b[1]).map(([z]) => z);
    return `<p class="haus-folge" id="g-folge">${x.zeichen.map((z) => `<span>${z}</span>`).join('')}</p><div class="haus-zeichen">${auswahl.map((z) => `<button type="button" data-zeichen="${z}">${z}</button>`).join('')}</div>`;
  }
  function starteGriff(x) {
    const g = (spiel = { k: x.k, ab: performance.now(), v: 0, an: false, n: 0, lage: 0.36 + Math.random() * 0.3, fertig: false }), ok = (wert) => { if (g.fertig) return; g.fertig = true; const warte = Math.max(0, x.min - (P.now() - x.seit)) + 40; setTimeout(() => los('mini', { ok: true, wert }), warte); vibrate(20); };
    if (x.k === 'halten') {
      const b = $('#g-halten'), an = (e) => { e.preventDefault?.(); if (!g.fertig) g.an = true; }, aus = () => { g.an = false; };
      b.addEventListener('pointerdown', (e) => { try { b.setPointerCapture(e.pointerId); } catch { /* egal */ } an(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(t, aus);
      b.addEventListener('contextmenu', (e) => e.preventDefault()); b.addEventListener('keydown', (e) => { if (['Space', 'Enter'].includes(e.code)) an(e); }); b.addEventListener('keyup', aus); b.focus({ preventScroll: true });
      g.bild = (dt) => { g.v = Math.max(0, Math.min(1, g.v + (g.an ? dt / (x.min / 1000) : g.fertig ? 0 : -dt * 0.6))); b.style.setProperty('--v', g.v); $('span', b).textContent = g.fertig ? 'Geschafft!' : g.an ? 'Weiter halten' : 'Gedrückt halten'; if (g.v >= 1) ok(); };
    } else if (x.k === 'takt') {
      const feld = $('.feld'), nadel = $('.nadel'), breit = 0.24, male = () => { feld.style.left = `${(g.lage - breit / 2) * 100}%`; feld.style.width = `${breit * 100}%`; $('#g-punkte').textContent = g.fertig ? 'Geschafft!' : `${g.n} von 3`; };
      const tipp = () => { if (g.fertig) return; if (Math.abs(g.v - g.lage) <= breit / 2 + 0.02) { g.n++; ton('click'); g.lage = 0.2 + Math.random() * 0.6; if (g.n >= 3) ok(); } else { g.n = Math.max(0, g.n - 1); ton('funke'); vibrate(40); } male(); };
      $('#g-takt').addEventListener('click', tipp); $('#g-takt').focus({ preventScroll: true }); male();
      g.bild = () => { if (g.fertig) return; const t = (performance.now() - g.ab) / 1500; g.v = 0.5 - Math.cos(t * Math.PI) / 2; nadel.style.left = `${g.v * 100}%`; };
    } else {
      const reihe = $$('#g-folge span');
      $('.haus-zeichen').addEventListener('click', (e) => { const z = e.target.closest('[data-zeichen]')?.dataset.zeichen; if (!z || g.fertig) return; if (z === x.zeichen[g.n]) { reihe[g.n++].classList.add('ok'); ton('click'); if (g.n >= x.zeichen.length) ok(x.zeichen); } else { g.n = 0; reihe.forEach((r) => r.classList.remove('ok')); ton('funke'); vibrate(40); } });
    }
  }
  function blatt(S) {
    const h = S.haus, x = h.tat, el = $('#haus-blatt'); if (!el) return;
    const key = x ? `${x.k}|${x.seit}|${x.zeichen?.join('') || ''}|${x.zeilen ? JSON.stringify(x.zeilen) : ''}` : '';
    if (x?.k === 'pc') { const l = h.liste.filter((a) => a.pc && !a.fertig).map((a) => a.id).join(); if (blattKey === key) { if (el.dataset.l !== l) { el.dataset.l = l; $('.haus-pckopf > div', el).innerHTML = h.liste.filter((a) => a.pc && !a.fertig).map(pcAufgabe).join('') || '<b>Hier ist alles erledigt.</b>'; } if (h.pc) blick?.zeichne(h.pc); return; } el.dataset.l = l; }
    if (key === blattKey) return; blattKey = key;
    blick?.ende(); blick = null; spiel = null;
    const html = x ? blattHtml(S) : ''; el.innerHTML = html; el.hidden = !html; el.className = `haus-blatt b-${x?.k || 'leer'}`; $('#haus')?.classList.toggle('am-pc', x?.k === 'pc');
    if (!x) return;
    if (HANDGRIFF[x.k]) starteGriff(x);
    if (x.k === 'frage' || x.k === 'gepackt') { ton('ding'); vibrate([60, 40, 60]); }
    if (x.k === 'pc' && h.pc) {
      blick = new Blick($('#hauspc'), { pc: h.pc, z: h.z, knopf: $('#haus-ganz'), darf: () => P.S?.haus?.tat?.k === 'pc', klick: (x1, y1) => los('maus', { x: x1, y: y1 }), zieh: (x1, y1, x2, y2) => los('zieh', { x: x1, y: y1, x2, y2 }) });
    }
  }

  // ---------- Aufklärung, Ende ----------
  const min = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function aufklaerung(S) {
    const h = S.haus, w = S.wertung, l = [...S.players].sort((a, b) => b.score - a.score);
    return `<div class="breit haus-ende"><h1 class="${h.ende.sieger}">${h.ende.grund === 'allein' ? 'Die Party fällt aus' : h.ende.sieger === 'familie' ? 'Die Party ist gerettet!' : 'Die Betrüger gewinnen!'}</h1><p class="tipp">${esc(h.ende.fazit)}</p>
      <div class="haus-spalten"><section><h2>Unter der Verkleidung</h2><ul class="haus-enttarnt">${h.enttarnt.map((e) => { const p = S.players.find((q) => q.id === e.pid); return `<li>${p ? av(p) : '<span class="p-av" style="--c:#8a8a7a" aria-hidden="true">🤖</span>'}<div><b>${p ? esc(p.name) : 'Der Computer'}</b><span>als ${e.namen.map(esc).join(', dann ')}</span></div></li>`; }).join('')}</ul>
        <h2>So lief die Party</h2><ol class="haus-strahl">${h.strahl.map((e) => `<li><b>${min(e.t)}</b><span>${esc(e.text)}</span></li>`).join('')}</ol></section>
      <section><h2>Punkte</h2><ul class="akten">${l.map((p) => `<li class="akte" style="--c:${esc(p.color)}"><header>${av(p)}<b>${esc(p.name)}</b>${h.enttarnt.some((e) => e.pid === p.id) ? '<em class="halunke">Betrüger</em>' : '<em class="enkel">Familie</em>'}<strong>${w.plus[p.id] > 0 ? '+' : ''}${w.plus[p.id] || 0}</strong></header>${w.posten[p.id]?.length ? `<dl>${w.posten[p.id].map(([t, n]) => `<div><dt>${esc(t)}</dt><dd>${n > 0 ? '+' : ''}${n}</dd></div>`).join('')}</dl>` : ''}<footer>${p.score} Punkte insgesamt</footer></li>`).join('')}</ul></section></div>
      ${hostNext(S, S.round < S.runden ? 'Nächste Runde' : 'Zum Ergebnis')}<div id="wer"></div></div>`;
  }
  function ende(S) {
    const l = [...S.players].sort((a, b) => b.score - a.score), vorn = l.filter((p) => p.score === l[0].score), platz = (p) => 1 + l.filter((q) => q.score > p.score).length, koop = S.settings.modus === 'hauskoop';
    return `<div class="breit ende"><h1>${koop ? `Zusammen ${l.reduce((a, p) => a + p.score, 0)} Punkte für Opa` : vorn.length > 1 ? `Gleichstand: ${vorn.map((p) => esc(p.name)).join(' und ')}` : `${esc(l[0].name)} bekommt das größte Stück Torte`}</h1><ol class="urkunden">${l.map((p) => `<li style="--c:${esc(p.color)}"><b class="rang" aria-label="Platz ${platz(p)}">${platz(p)}.</b>${av(p, 'gr')}<div><b>${esc(p.name)}</b><strong>${esc(S.titel?.[p.id]?.[0])}</strong><p>${esc(S.titel?.[p.id]?.[1])}</p></div><span>${p.score}</span></li>`).join('')}</ol>
      <div class="p-actions">${S.you.isHost ? '<button class="p-btn" data-p="again">Nochmal spielen</button>' : S.you.role === 'tv' ? '' : `<p>${esc(S.hostName || 'Der Host')} kann eine neue Partie starten.</p>`}</div></div>`;
  }

  // ---------- Bedienung ----------
  function hin(s, tun) {
    if (!STATIONEN[s] || !P.S.haus.ich) return;
    gewaehlt = null; const h = P.S.haus; los('geh', { s }); haus?.ziel(s); vibrate(8);
    if (h.rolle === 'familie' && (tun || s === 'pc' || (s === 'telefon' && h.telefon > 0) || (s === 'sicherung' && h.dunkel > 0) || h.liste.some((a) => zielVon(a) === s && !a.pc))) los('tu', tun ? { was: tun } : {});
    if (offen && matchMedia('(max-width: 899px)').matches) klappe(false);
    live(P.S);
  }
  function tipp({ s, f, x, z }) {
    const h = P.S?.haus; if (!h?.ich || P.S.phase !== 'feier') return;
    if (h.tat && !['tarn', 'liste', 'telefon'].includes(h.tat.k)) { if (HANDGRIFF[h.tat.k]) toast('Erst fertig machen oder „Aufhören“ tippen.'); return; }
    if (f && f !== h.ich) {
      const g = fig(f); if (!g) return;
      if (h.rolle === 'familie' && g.art === 'gast') { gewaehlt = f; haus?.ziel(f); live(P.S); return; }
      if (h.rolle === 'familie' && g.art === 'opa') { los('frag', { f, was: 'verwandt' }); haus?.ziel(f); return; }
      gewaehlt = null; los('geh', { f }); haus?.ziel(f); return;
    }
    if (s) return hin(s);
    if (raumVon(x, z)) { gewaehlt = null; los('geh', { x, z }); haus?.ziel([x, z]); live(P.S); }
  }
  const klappe = (an) => { offen = an; $('#haus')?.classList.toggle('offen', an); $('#haus-klapp')?.setAttribute('aria-expanded', String(an)); };
  function klick(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (b.id === 'haus-klapp') return klappe(!offen);
    if (d.weg !== undefined) return los('weg');
    if (d.zu !== undefined) { gewaehlt = null; haus?.ziel(null); return live(P.S); }
    if (d.frag !== undefined) return los('frag', { f: gewaehlt });
    if (d.raus !== undefined) { if (d.sicher) { los('raus', { f: gewaehlt }); return; } d.sicher = '1'; b.textContent = 'Wirklich raus?'; setTimeout(() => { if (b.isConnected) { delete d.sicher; b.textContent = 'Rauswerfen'; } }, 2500); return; }
    if (d.antwort) { $$('[data-antwort]').forEach((q) => { q.disabled = true; }); b.disabled = false; b.classList.add('gewaehlt'); return los('antwort', { n: +d.antwort }); }
    if (d.trick) return los('trick', { k: d.trick });
    if (d.tu !== undefined) return los('tu', d.tu ? { was: d.tu } : {});
    if (d.ziel) return hin(d.ziel, d.tun);
  }
  const TASTE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  const tastig = () => P.S?.phase === 'feier' && P.S.haus?.ich && (!P.S.haus.tat || P.S.haus.tat.k === 'tarn') && !!$('#haus');
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input, textarea')) return;
    if (P.S?.phase === 'feier' && e.code === 'Escape' && P.S.haus?.tat && $('#haus')) { los('weg'); return; }
    const t = P.S?.haus?.tat; if (t?.k === 'frage' && /^Digit[123]$/.test(e.code) && $('#haus')) { $$('[data-antwort]')[+e.code[5] - 1]?.click(); return; }
    if (!tastig()) return;
    if (TASTE[e.code]) { e.preventDefault(); tasten.add(e.code); } else if (e.code === 'KeyE' || (e.code === 'Space' && !e.target.closest?.('button'))) { e.preventDefault(); $('#haus-tun button:not(.ghost), #haus-tun button')?.click(); }
  });
  addEventListener('keyup', (e) => tasten.delete(e.code)); addEventListener('blur', () => tasten.clear());
  function lauf() { // Tasten: immer ein Stück voraus schicken
    if (!tasten.size || !tastig()) { if (schritt && !tasten.size && tastig()) { const p = pos(ich()); los('geh', { x: p[0], z: p[1] }); } schritt = 0; return; }
    const n = performance.now(); if (n - schritt < 170) return; schritt = n;
    let dx = 0, dz = 0; for (const k of tasten) { dx += TASTE[k][0]; dz += TASTE[k][1]; } const l = Math.hypot(dx, dz); if (!l) return; dx /= l; dz /= l;
    const [x, z] = pos(ich()); for (const [a, b] of [[dx, dz], [dx, 0], [0, dz]]) if ((a || b) && raumVon(x + a * 1.2, z + b * 1.2)) { gewaehlt = null; haus?.ziel(null); los('geh', { x: x + a * 1.2, z: z + b * 1.2 }); return; }
  }

  // ---------- Bild ----------
  let letzt = 0;
  function bild() {
    raf = requestAnimationFrame(bild); const n = performance.now(), dt = Math.min(0.1, (n - (letzt || n)) / 1000); letzt = n; lauf(); spiel?.bild?.(dt);
  }
  async function mountFeier(S) {
    const el = $('#haus3d'), nr = ++laden; blattKey = ''; gewaehlt = null; letzt = 0;
    $('#haus').addEventListener('click', klick); klappe(false); bild();
    uhr = setInterval(() => { if (P.S?.phase === 'feier') live(P.S); }, 400);
    try {
      const { Haus3D } = await import('./szene.js'); if (nr !== laden || !el.isConnected) return;
      $('.haus-laedt', el)?.remove(); haus = new Haus3D(el, { ruhig: reduceMotion }); haus.uhr = () => P.now(); haus.onTipp = tipp;
      haus.figuren(P.S.haus.figuren, P.now()); haus.folge(P.S.haus.ich); if (P.S.haus.telefon > 0) haus.klingelt(true); live(P.S);
    } catch (e) { console.error(e); if (nr !== laden) return; haus = null; if (el.isConnected) el.innerHTML = '<p class="haus-laedt">Dieses Gerät kann das 3D-Haus nicht zeigen. Über die Liste kannst du trotzdem mitspielen.</p>'; klappe(true); }
  }
  function teardown() { laden++; cancelAnimationFrame(raf); clearInterval(uhr); raf = 0; uhr = 0; blick?.ende(); blick = null; haus?.ende(); haus = null; spiel = null; tasten.clear(); schritt = 0; blattKey = ''; ref = null; gezeichnet = ''; }
  function mount(S) {
    $('#fertig')?.addEventListener('click', () => los('fertig', { an: !P.S.fertig }));
    if (S.phase === 'rolle') { ton('ding'); import('./szene.js').catch(() => {}); }
    if (S.phase === 'feier') mountFeier(S);
    if (S.phase === 'aufklaerung' || S.phase === 'end') ton('tada');
  }
  let ref = null, gezeichnet = '';
  function live(S) {
    setze('#wer', S.phase === 'feier' ? '' : doneList(S));
    const f = $('#fertig'); if (f) { f.textContent = S.fertig ? 'Warte auf die anderen' : 'Alles klar'; f.classList.toggle('ghost', !!S.fertig); }
    if (S.phase !== 'feier' || !$('#haus')) return;
    const h = S.haus;
    if (gewaehlt && (!fig(gewaehlt) || h.rolle !== 'familie')) gewaehlt = null;
    if (h.tat?.k === 'rauswurf') gewaehlt = null;
    if (ref !== S) { // neuer Stand vom Server
      ref = S; wagenBis = Date.now() + (h.wagenIn || 0) * 1000; haus?.figuren(h.figuren, P.now()); haus?.folge(h.ich); haus?.weg(h.beute.filter((b) => b.weg).map((b) => b.id));
    }
    haus?.dunkel(h.dunkel > 0); haus?.klingelt(h.telefon > 0);
    const z = []; if (h.rolle === 'betrueger') { for (const b of h.beute) if (!b.weg && !h.beuteInTasche) z.push({ s: b.station, art: 'beute' }); if (h.beuteInTasche) z.push({ s: 'lieferwagen', art: 'beute' }, { s: 'gebuesch', art: 'beute' }); }
    else for (const a of h.liste) { const s = zielVon(a); if (s && !z.some((q) => q.s === s)) z.push({ s, art: 'aufgabe' }); }
    if (h.telefon > 0) z.push({ s: 'telefon', art: 'alarm' }); if (h.dunkel > 0) z.push({ s: 'sicherung', art: 'alarm' });
    const k = JSON.stringify(z); if (haus && gezeichnet !== k) { gezeichnet = k; haus.markiere(z); }
    const kl = $('#haus-klapp'), kt = kopf(S); if (kl.textContent !== kt) kl.textContent = kt;
    setze('#haus-liste', listeHtml(S)); blatt(S);
    if (h.tat || !$('#haus-tun [data-sicher]')) setze('#haus-tun', tunHtml(S));
  }
  let meldUm = 0, wagenBis = 0; // ab wann der Lieferwagen wieder Beute annimmt
  function melde(text, art) {
    const el = $('#haus-meldung'); if (!el) { toast(text); return; }
    const d = document.createElement('p'); d.className = `m-${art}`; d.textContent = text; el.append(d); while (el.children.length > 3) el.firstElementChild.remove(); setTimeout(() => d.remove(), art === 'info' ? 4200 : 6500); meldUm = Date.now();
  }
  function message(m) {
    const S = P.S; if (!S || !meins(S)) return false; const h = S.haus;
    switch (m.type) {
      case 'geh': { const f = fig(m.f); if (f) Object.assign(f, { von: m.von, weg: m.weg, t: m.t, blick: m.blick }); haus?.geh(m); if (m.f === h?.ich) live(S); return true; }
      case 'fig': { const i = h.figuren.findIndex((q) => q.id === m.f.id); if (i < 0) h.figuren.push(m.f); else h.figuren[i] = m.f; haus?.figur(m.f); return true; }
      case 'sag': if (S.phase === 'feier') { haus?.sag(m.f, m.text); } return true;
      case 'meldung': melde(m.text, m.art); if (m.art === 'alarm') vibrate([80, 60, 80]); return true;
      case 'pc': if (h) { h.pc = m.pc; h.z = m.z; } blick?.zeichne(m.pc); return true;
      case 'klick': blick?.klickring(m.x, m.y); return true;
      case 'geschafft': ton('geschafft'); return true;
      case 'ton': ton(TOENE[m.n] || m.n); return true;
      default: return false;
    }
  }
  return { meins, mount, live, message, teardown,
    key: (S) => (S.phase === 'rolle' || S.phase === 'feier' ? `${S.haus?.rolle}` : ''),
    screen: (S) => ({ rolle, feier, aufklaerung, end: ende }[S.phase](S)) };
}
