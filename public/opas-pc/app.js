// Opas PC, Client: Lobby, Bildschirm, Zugfeld, Verlauf, Raten, Auflösung.
import { createParty, $, $$, esc, av, doneList, hostNext, toast, vibrate, isMuted, store, reduceMotion } from '../shared/party.js';
import { clock } from './os.js';
import { Schirm, OS, LOGO, icon, hochfahren, herunterfahren } from './system/schirm.js';
import { MODI, ALLE_MODI, GRUPPEN, gruppeVon, tageFuer, ERBE, mehrZeit, DAUERN, RUNDEN, STOERUNGEN, RICHTUNGEN } from './system/modi.js';
import { rundenFuer } from './haus/texte.js';
import { ton } from './system/toene.js';
import { teile } from './system/bild.js';
import { baueTelefon, TITEL as TEL_TITEL } from './anruf.js';
import { baueHaus, TITEL as HAUS_TITEL } from './haus/spiel.js';

// Spiele mit eigenen Regeln und Bildschirmen (Betrüger am Telefon, Opas Geburtstag)
let telefon = null, geburtstag = null;
const eigenes = (S) => [telefon, geburtstag].find((x) => x?.meins(S)) || null;
const PC_PHASEN = ['hochfahren', 'zerren', 'herunterfahren'];
const imPC = (S) => PC_PHASEN.includes(S.phase);
const spielt = (S) => S.you.role === 'player';
const spieler = (S, id) => S.players.find((p) => p.id === id);
const dauer = (s) => (s < 120 ? `${s} Sekunden` : s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} Minuten` : `${s / 60} Minuten`);

// ---------- Aufbau der Phasen ----------
const zettel = (inhalt, cls = '') => `<div class="klebe ${cls}">${inhalt}</div>`;
// Wo ein Auftrag beginnt: Programm mit Symbol. m.prog schickt der Server nur, wenn man den Auftrag kennen darf.
const ORT = { 'sys-notiz': ['Opas Zettel', 'sys-notiz'], 'sys-ordnung': ['Leere Stelle auf dem Schreibtisch', 'sys-info'], 'sys-ordner': ['Leere Stelle auf dem Schreibtisch', 'sys-info'], 'sys-aus': ['Knopf „Start“', 'start'], 'sys-neu': ['Knopf „Start“', 'start'] };
function ort(m) {
  const [n, i] = ORT[m.id] || ORT[m.prog] || [OS.programs[m.prog]?.title, m.prog];
  if (!n) return null;
  return { name: n.replace(/\u00AD/g, ''), bild: i === 'start' ? LOGO : icon(i), wie: ORT[m.id] ? '' : OS.programs[m.prog]?.desktop || m.prog === 'sys-notiz' ? 'Symbol auf dem Schreibtisch' : 'unter „Start“' };
}
const aufgabe = (m, gross) => {
  const o = ort(m); if (!o) return punkt(m);
  return `<li class="auf ${m.fertig ? 'ok' : ''}"><span class="wo" aria-hidden="true">${o.bild}<span class="kasten"></span></span><span class="was"><span>${esc(m.text)}</span><small>${gross && o.wie ? `Los geht es bei <b>${esc(o.name)}</b>, ${o.wie}.` : gross ? `Los geht es hier: <b>${esc(o.name)}</b>` : esc(o.name)}</small></span>${m.fertig ? '<span class="vh">geschafft</span>' : ''}</li>`;
};
const punkt = (m) => `<li class="${m.fertig ? 'ok' : ''}"><span class="kasten" aria-hidden="true"></span><span>${esc(m.text)}</span>${m.fertig ? '<span class="vh">geschafft</span>' : ''}</li>`;

function auftragsliste(S, gross = false) {
  const punkte = (l) => [...l].sort((a, b) => a.fertig - b.fertig).map((m) => aufgabe(m, gross)).join(''), punkt = (m) => aufgabe(m, gross);
  // Gemeinsame Liste: Das Erste ist bei allen dasselbe und hervorgehoben, damit alle dorthin ziehen
  const reihum = (l) => punkte(l).replace('<li class="auf "', '<li class="auf dran"');
  if (!spielt(S)) return S.gruppe ? `<h2>Gemeinsame Liste</h2><ul class="liste viele">${punkte(S.gruppe)}</ul>` : '<h2>Du schaust zu</h2><p>Die Aufträge der anderen siehst du am Ende.</p>';
  const a = S.auftrag, m = S.settings.modus;
  if (m === 'lager') return `<h2>${S.lager === 'enkel' ? 'Du bist ein Enkel' : 'Du bist ein Halunke'}</h2><p>${S.lager === 'enkel' ? 'Rettet Opas PC:' : 'Ruiniert Opas PC:'}</p><ul class="liste viele">${punkte(S.gruppe)}</ul>`;
  if (m === 'maulwurf') return `<h2>${S.maulwurf ? 'Du bist der Maulwurf' : 'Zusammen erledigen'}</h2>${S.maulwurf ? `<p>Verhindere ein paar Aufgaben, aber unauffällig: Schaffen die anderen gar nichts, bringt es keine Punkte. Nur für dich:</p><ul class="liste geheim">${a?.haupt ? punkt(a.haupt) : ''}</ul><p>Liste der anderen:</p>` : ''}<ul class="liste viele">${reihum(S.gruppe)}</ul>`;
  if (S.gruppe) return `<h2>${m === 'frei' ? 'Opas Wunschliste' : 'Zusammen erledigen'}</h2><ul class="liste viele">${m === 'frei' ? punkte(S.gruppe) : reihum(S.gruppe)}</ul>`;
  if (!a?.haupt) return '<h2>Zieh einfach mit</h2>';
  return `<h2>Dein geheimer Auftrag</h2><ul class="liste haupt">${punkt(a.haupt)}</ul>${a.neben ? `<h3>Und nebenbei</h3><ul class="liste">${punkt(a.neben)}</ul>` : ''}`;
}
const TIPPS = {
  klassisch: 'Lass dir nichts anmerken. Wer deinen Auftrag errät, bekommt Punkte.',
  lager: 'Du weißt nicht, wer noch auf deiner Seite ist. Achte darauf, wohin der Zeiger will.',
  maulwurf: 'Alle 20 Sekunden wird kurz sichtbar, wer wohin zieht.',
  opa: 'Hörst du Schritte, lass sofort los. Wer zieht, wenn Opa schaut, verliert bis zu 50 Punkte.',
  koop: 'Du kannst nur in eine Richtung ziehen. Redet miteinander! Jede geschaffte Aufgabe bringt Extrazeit.',
  wackel: 'Das Kabel spinnt. Achte auf die Anzeige über dem Bildschirm.',
  frei: 'Halte den Zeiger etwa eine Sekunde auf etwas, dann klickt er.',
};

const ruckKnopf = (S) => (MODI[S.settings.modus].ruck && S.players.length > 1 ? '<button type="button" class="ruck" disabled aria-label="Ruck: bis zu zwölf Sekunden allein lenken"><span></span></button>' : '');
const opaUndAnsage = () => `<div class="opa" hidden>${OPA}</div>`;
function pcSeite(S) {
  const zu = !spielt(S), tv = S.you.role === 'tv';
  return `<div class="zimmer ${zu ? 'zuschauen' : ''} ${ganzesBild ? 'ganzbild' : ''}">
    <div class="platz">
      <div class="monitor"><div class="glas"><div class="schirm" id="schirm" role="img" aria-label="Opas Bildschirm"></div><div class="glanz"></div>${opaUndAnsage()}</div>
        <div class="kinn"><span>Röhrich 17 Zoll</span><i class="led"></i></div></div>
      <div class="ansage" role="status" hidden></div>
      <div class="hals"></div>
    </div>
    ${tv ? '' : `<div class="lupenrahmen"><div class="lupe" id="lupe" aria-hidden="true"></div>${opaUndAnsage()}<div class="ansage" aria-hidden="true" hidden></div></div>`}
    ${zu ? '' : `<div class="pad" id="pad" tabindex="0" role="application" aria-label="Zugfeld. Ziehen oder Pfeiltasten benutzen."><svg class="gummi" aria-hidden="true"><path/></svg><span class="knauf" aria-hidden="true"></span><p id="padtext"></p>${ruckKnopf(S)}</div>`}
    ${tv ? '' : `<aside class="rand">${zettel(`<div id="auftraege">${auftragsliste(S)}</div>`)}${zu ? '' : `<div class="ruckfeld">${ruckKnopf(S)}</div>`}<ul class="hande" id="hande"></ul><p class="tastatur">Zieh mit gedrückter Maus auf dem Bildschirm oder mit den Pfeiltasten.${MODI[S.settings.modus].ruck && !zu ? ' Leertaste ist der Ruck.' : ''}</p>${S.settings.modus === 'frei' && S.you.isHost && S.phase === 'zerren' ? '<button class="p-btn small alt" data-p="next">Feierabend machen</button>' : ''}</aside>`}
    <div class="deckchen" aria-hidden="true"></div>${tv ? '' : '<div class="passwort" aria-hidden="true">Passwort:<br><b>passwort2</b><br>(nicht verraten!)</div>'}
  </div>`;
}
const OPA = '<svg viewBox="0 0 200 210" aria-hidden="true"><path d="M10 210q4-62 90-62t90 62z" fill="#5d7355"/><path d="M78 150l22 24 22-24v60H78z" fill="#e9e4d4"/><ellipse cx="100" cy="88" rx="56" ry="64" fill="#eebf9c"/><path d="M44 84q-14-4-12 14t16 14zM156 84q14-4 12 14t-16 14z" fill="#e3ab86"/><path d="M45 70q-8-20 6-34 2 18 10 22zM155 70q8-20-6-34-2 18-10 22z" fill="#e8e8e6"/><path d="M58 62q14-14 32-3M110 59q18-11 32 3" stroke="#dcdcd8" stroke-width="9" fill="none" stroke-linecap="round"/><g fill="#dff1f2" fill-opacity=".75" stroke="#40362c" stroke-width="5"><circle cx="76" cy="86" r="19"/><circle cx="124" cy="86" r="19"/></g><path d="M95 86h10" stroke="#40362c" stroke-width="5"/><g fill="#1d1a16"><circle class="auge" cx="78" cy="88" r="5"/><circle class="auge" cx="122" cy="88" r="5"/></g><path d="M100 94q-14 18 0 20 12 0 6-10" fill="#e3a27d"/><path d="M66 124q34-22 68 0-10 10-34 6-24 4-34-6z" fill="#ececea"/><path d="M88 138q12 5 24 0" stroke="#8d4a38" stroke-width="4" fill="none"/></svg>';

function auftragSeite(S) {
  const zug = '<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M8 34Q26 30 34 18" stroke="#ffd84a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="9" cy="34" r="7" fill="#f6f1e4"/><path d="M32 6v24l6-5 4 9 5-2-4-9h8z" fill="#fff" stroke="#111" stroke-width="2"/></svg>', ring = '<svg viewBox="0 0 60 44" aria-hidden="true"><circle cx="28" cy="20" r="16" fill="none" stroke="#22332e" stroke-width="6"/><path d="M28 4a16 16 0 1 1-16 16" fill="none" stroke="#ffd84a" stroke-width="6"/><path d="M26 10v24l6-5 4 9 5-2-4-9h8z" fill="#fff" stroke="#111" stroke-width="2"/></svg>', ruck = '<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M34 2L14 25h13l-5 17 23-25H31z" fill="#ffd84a" stroke="#22332e" stroke-width="2.5" stroke-linejoin="round"/></svg>', halten = '<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M4 22h18M56 22H38M14 12L4 22l10 10M46 12l10 10-10 10" fill="none" stroke="#ffd84a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30" cy="22" r="7" fill="#f6f1e4" stroke="#111" stroke-width="2"/></svg>';
  const regeln = `<ol class="regeln"><li>${zug}<span><b>Ziehen</b> Alle ziehen am selben Zeiger.</span></li><li>${ring}<span><b>Stehen bleiben</b> Nach etwa einer Sekunde klickt er.</span></li>${MODI[S.settings.modus].ruck && S.players.length > 1 ? `<li>${ruck}<span><b>Ruck</b> Bis zu zwölf Sekunden lenkst nur du.</span></li><li>${halten}<span><b>Gegenhalten</b> Kürzt fremde Rucke. Mitziehen lädt deinen schneller.</span></li>` : ''}</ol>`;
  return `<div class="mitte">${zettel(auftragsliste(S, true), 'gross')}<p class="tipp">${TIPPS[S.settings.modus]}</p>${regeln}${spielt(S) ? `<div class="p-actions"><button class="p-btn" id="fertig">Alles klar</button><div id="wer"></div></div>` : '<div id="wer"></div>'}</div>`;
}
const zeileHtml = (z) => `<b>${clock(z.m)}</b><span>${esc(z.text)}${z.n > 1 ? ` <small>(${z.n}-mal)</small>` : ''}</span>`;
const papier = (v, offen = true) => `<div class="papier-aussen"><div class="endlos" id="endlos"><h2>Opas Verlauf</h2><p class="datum">${esc(v.tag)}</p><ol>${v.zeilen.map((z) => `<li class="${offen ? '' : 'zu'}">${zeileHtml(z)}</li>`).join('') || '<li><b>14:02</b><span>Heute ist nichts passiert. Verdächtig.</span></li>'}</ol></div></div>`;
function verlaufSeite(S) {
  return `<div class="mitte">${papier(S.verlauf, false)}${hostNext(S, 'Weiter')}</div>`;
}
const chips = (S, was, wahl) => S.players.filter((p) => p.id !== S.you.id).map((p) => `<button class="person" data-was="${esc(was)}" data-wer="${esc(p.id)}" aria-pressed="${wahl === p.id}">${av(p)}<span>${esc(p.name)}</span></button>`).join('');
function ratenInhalt(S) {
  const t = S.tipps || {}, art = MODI[S.settings.modus].raten;
  if (art === 'auftrag') return S.karten.map((k) => `<section class="karte ${t[k.id] ? 'gesetzt' : ''}"><h3>${esc(k.text)}</h3><div class="personen">${chips(S, k.id, t[k.id])}</div></section>`).join('');
  if (art === 'lager') return S.players.filter((p) => p.id !== S.you.id).map((p) => `<section class="karte seite ${t[p.id] ? 'gesetzt' : ''}"><h3>${av(p)} ${esc(p.name)}</h3><div class="seiten">${[['enkel', 'Enkel'], ['halunke', 'Halunke']].map(([k, n]) => `<button class="person" data-was="${esc(p.id)}" data-wer="${k}" aria-pressed="${t[p.id] === k}">${n}</button>`).join('')}</div></section>`).join('');
  return `<section class="karte"><h3>${S.maulwurf ? 'Tipp auf irgendwen, damit es nicht auffällt.' : 'Wer hat euch sabotiert?'}</h3><div class="personen">${chips(S, 'maulwurf', t.maulwurf)}</div></section>`;
}
function ratenSeite(S) {
  const frage = { auftrag: 'Wer wollte was?', lager: 'Wer steht auf welcher Seite?', maulwurf: 'Wer ist der Maulwurf?' }[MODI[S.settings.modus].raten];
  if (!spielt(S)) return `<div class="mitte"><h1>${frage}</h1><p>Die Spieler raten gerade.</p><div id="wer"></div>${papier(S.verlauf)}</div>`;
  return `<div class="mitte raten"><h1>${frage}</h1><div class="ratespalten">${papier(S.verlauf)}<div id="raten">${ratenInhalt(S)}</div></div>
    <div class="p-actions"><button class="p-btn" id="fertig">Tipps abgeben</button><div id="wer"></div>${S.you.isHost ? '<button class="p-btn ghost small mittig" data-p="next">Nicht mehr warten</button>' : ''}</div></div>`;
}
function aufloesungSeite(S) {
  const w = S.wertung, modus = S.settings.modus, sortiert = [...S.players].sort((a, b) => b.score - a.score);
  const reihe = (p) => {
    const a = S.alle.find((x) => x.id === p.id) || {}, von = (w.entlarvt[p.id] || []).map((id) => spieler(S, id)).filter(Boolean);
    const rolle = a.lager ? (a.lager === 'enkel' ? 'Enkel' : 'Halunke') : a.maulwurf ? 'Maulwurf' : '';
    return `<li class="akte" style="--c:${esc(p.color)}"><header>${av(p)}<b>${esc(p.name)}</b>${rolle ? `<em class="${esc(a.lager || 'maulwurf')}">${rolle}</em>` : ''}<strong>${w.plus[p.id] > 0 ? '+' : ''}${w.plus[p.id] || 0}</strong></header>
      ${a.haupt ? `<ul class="liste">${punkt(a.haupt)}${a.neben ? punkt(a.neben) : ''}</ul>` : ''}
      ${w.entlarvt[p.id] ? `<p class="durch">${von.length ? `Durchschaut von ${von.map((q) => esc(q.name)).join(', ')}` : 'Niemand hat etwas gemerkt.'}</p>` : ''}
      ${w.posten[p.id]?.length ? `<dl>${w.posten[p.id].map(([t, n]) => `<div><dt>${esc(t)}</dt><dd>${n > 0 ? '+' : ''}${n}</dd></div>`).join('')}</dl>` : ''}<footer>${p.score} Punkte insgesamt</footer></li>`;
  };
  const listen = S.gruppe ? (modus === 'lager' ? ['enkel', 'halunke'].map((l) => `<section class="karte"><h3>${l === 'enkel' ? 'Das wollten die Enkel' : 'Das wollten die Halunken'}</h3><ul class="liste">${S.gruppe.filter((m) => m.lager === l).map(punkt).join('')}</ul></section>`).join('') : `<section class="karte"><h3>Die gemeinsame Liste</h3><ul class="liste">${S.gruppe.map(punkt).join('')}</ul></section>`) : '';
  return `<div class="breit"><h1>${esc(w.fazit)}</h1><div class="listen">${listen}</div>${modus === 'koop' ? `<p class="team">${sortiert.map((p) => av(p)).join('')}<strong>+${Object.values(w.plus)[0] || 0} Punkte für alle, zusammen jetzt ${sortiert[0]?.score || 0}</strong></p>` : `<ul class="akten">${sortiert.map(reihe).join('')}</ul>`}${hostNext(S, S.round < S.runden ? 'Nächster Tag bei Opa' : 'Zum Ende')}${S.you.isHost || S.you.role === 'tv' ? '' : `<p class="wartet">${esc(S.hostName || 'Der Host')} macht gleich weiter.</p>`}</div>`;
}
let tagIdx = -1;
function endeSeite(S) {
  const frei = S.settings.modus === 'frei', koop = S.settings.modus === 'koop', sortiert = [...S.players].sort((a, b) => b.score - a.score);
  if (tagIdx < 0 || tagIdx >= S.tage.length) tagIdx = S.tage.reduce((b, t, i) => (t.zeilen.length > S.tage[b].zeilen.length ? i : b), 0);
  const platz = (p) => 1 + sortiert.filter((q) => q.score > p.score).length;
  return `<div class="breit ende"><h1>${frei ? 'Feierabend bei Opa' : koop ? `Zusammen ${sortiert[0]?.score || 0} Punkte` : esc(ERBE(sortiert.filter((p) => p.score === sortiert[0].score), sortiert.length))}</h1>
    ${frei ? `<p class="wartet">${esc(S.wertung?.fazit || '')}</p>` : ''}
    <div class="endspalten"><ol class="urkunden">${sortiert.map((p) => `<li style="--c:${esc(p.color)}">${frei || koop ? '' : `<b class="rang" aria-label="Platz ${platz(p)}">${platz(p)}.</b>`}${av(p, 'gr')}<div><b>${esc(p.name)}</b><strong>${esc(S.titel[p.id]?.[0])}</strong><p>${esc(S.titel[p.id]?.[1])}</p></div>${frei || koop ? '' : `<span>${p.score}</span>`}</li>`).join('')}</ol>
    <div class="tagebuch">${S.tage.length > 1 ? `<div class="tage" role="group" aria-label="Tag wählen">${S.tage.map((t, i) => `<button data-tag="${i}" aria-pressed="${i === tagIdx}">Tag ${t.runde}</button>`).join('')}</div>` : ''}${papier(S.tage[tagIdx])}${S.you.role === 'tv' ? '' : '<button class="p-btn alt" id="teilen">Opas Verlauf als Bild teilen</button>'}</div></div>
    <div class="p-actions">${S.you.isHost ? '<button class="p-btn" data-p="again">Nochmal spielen</button>' : S.you.role === 'tv' ? '' : `<p>${esc(S.hostName || 'Der Host')} kann eine neue Partie starten.</p>`}</div></div>`;
}

// ---------- Laufender Zustand ----------
let schirm = null, lupe = null, raf = 0, snaps = [], fz = null, puls = 0;
const zug = { x: 0, y: 0, pad: null, maus: null, tasten: new Set(), zuletzt: '0,0', um: 0 };
let ganzesBild = false, zettelAuf = false, ruckAb = Infinity, ruckBis = 0, ruckText = '';
const halt = { neu: 0, um: 0, ist: 0 };
const kamera = { x: 512, y: 330, um: 0 };
let gezeigt = -1, bootSchritt = '';

function teardown() {
  telefon?.teardown(); geburtstag?.teardown();
  cancelAnimationFrame(raf); clearInterval(puls); raf = 0; puls = 0;
  schirm?.ende(); lupe?.ende(); schirm = lupe = null; snaps = []; fz = null;
  zug.pad = zug.maus = null; zug.tasten.clear(); zug.zuletzt = '0,0';
}

function mount(S) {
  if (S.phase === 'lobby') return lobbyMount();
  const eigen = eigenes(S); if (eigen) return eigen.mount(S);
  if (imPC(S)) { mountPC(S); return; }
  if (S.phase === 'verlauf') { gezeigt = -1; bild(); }
  $('#fertig')?.addEventListener('click', () => P.send({ t: 'fertig', an: !P.S.fertig, expect: P.expect() }));
  $('#raten')?.addEventListener('click', (e) => { const b = e.target.closest('[data-wer]'); if (b) { P.send({ t: 'tipp', was: b.dataset.was, wer: b.dataset.wer, expect: P.expect() }); vibrate(15); } });
  if (S.phase === 'end') {
    $$('[data-tag]').forEach((b) => b.addEventListener('click', () => { tagIdx = +b.dataset.tag; P.rerender(); }));
    $('#teilen')?.addEventListener('click', () => teile(P.S.tage[tagIdx], location.host, toast).catch(() => toast('Das Bild konnte nicht erstellt werden.')));
    ton('tada');
  } else tagIdx = -1;
  if (S.phase === 'aufloesung') ton('tada');
}

function mountPC(S) {
  schirm = new Schirm($('#schirm'));
  if ($('#lupe')) lupe = new Schirm($('#lupe'), { lupe: 0.86 });
  Object.assign(kamera, { x: S.z.x, y: S.z.y, um: 0 }); ruckText = '';
  zettelAuf = false; $('.rand .klebe')?.addEventListener('click', () => { zettelAuf = !zettelAuf; $('.zimmer').classList.toggle('zettelauf', zettelAuf); });
  bootSchritt = '';
  fz = { x: S.z.x, y: S.z.y, p: 0, f: [] };
  if (S.phase === 'herunterfahren') ton('runter');
  if (S.phase !== 'zerren') { bild(); return; }
  if (spielt(S)) {
    const pad = $('#pad'), glas = $('#schirm');
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.focus({ preventScroll: true }); try { pad.setPointerCapture(e.pointerId); } catch { /* egal */ } const r = pad.getBoundingClientRect(); zug.pad = { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top, x: e.clientX - r.left, y: e.clientY - r.top }; vibrate(8); });
    pad.addEventListener('pointermove', (e) => { if (zug.pad?.id !== e.pointerId) return; const r = pad.getBoundingClientRect(); zug.pad.x = e.clientX - r.left; zug.pad.y = e.clientY - r.top; });
    const los = (e) => { if (zug.pad?.id === e.pointerId) zug.pad = null; };
    pad.addEventListener('pointerup', los); pad.addEventListener('pointercancel', los); pad.addEventListener('lostpointercapture', los);
    // Direkt auf dem Bild oder in der Lupe ziehen: der Zeiger will zur Hand. Das Ziel bleibt stehen, auch wenn die Lupe weiterwandert.
    for (const [el, sch] of [[glas, schirm], [$('#lupe'), lupe]]) {
      const auf = (e) => { zug.maus = { id: e.pointerId, ...sch.punkt(e.clientX, e.clientY), cx: e.clientX, cy: e.clientY, seit: zug.maus?.seit || performance.now(), weit: zug.maus?.weit || 0 }; };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* egal */ } zug.maus = null; auf(e); });
      el.addEventListener('pointermove', (e) => { const m = zug.maus; if (m?.id !== e.pointerId) return; const w = Math.hypot(e.clientX - m.cx, e.clientY - m.cy); if (el === glas || w > 4) { m.weit += w; auf(e); } });
      const weg = (e) => { if (zug.maus?.id === e.pointerId) zug.maus = null; };
      el.addEventListener('pointerup', (e) => { const m = zug.maus; weg(e); if (el === glas && m && m.weit < 8 && performance.now() - m.seit < 260) wechsleBild(); });
      el.addEventListener('pointercancel', weg); el.addEventListener('lostpointercapture', weg);
    }
    $$('.ruck').forEach((b) => { b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); ruck(); }); b.addEventListener('click', (e) => { if (!e.detail) ruck(); }); });
    puls = setInterval(sende, 66);
  }
  bild();
}
// Handy: Antippen der Übersicht tauscht Lupe und ganzes Bild
function wechsleBild() { if ($('.pad')?.offsetParent && matchMedia('(max-width: 899px), (max-height: 560px)').matches) { ganzesBild = !ganzesBild; $('.zimmer').classList.toggle('ganzbild', ganzesBild); } }
function ruck() { if (P.S?.phase !== 'zerren' || !spielt(P.S) || performance.now() < ruckAb) return; P.send({ t: 'ruck' }); vibrate(30); }
// Wie viel Griff der laufende Ruck noch hat, in Prozent. Der Server schickt ihn mit dem Zeiger, weil Dagegenhalten ihn verkürzt.
const griff = () => snaps.at(-1)?.r ?? Math.max(0, Math.min(100, (ruckBis - performance.now()) / 120));
// Zieht diese Person beim Ruck eines anderen mit (1) oder dagegen (-1)? Dieselbe Regel wie auf dem Server (ruckhalt).
function meinHalt() {
  const f = snaps.at(-1)?.f.find((v) => v[3]), l = f ? Math.hypot(f[0], f[1]) : 0, m = Math.hypot(zug.x, zug.y);
  if (l < 20 || m < 0.2) return 0;
  const c = (f[0] * zug.x + f[1] * zug.y) / l / m; return Math.abs(c) >= 0.5 ? Math.sign(c) : 0;
}
const HALT = { 0: ['Jemand ruckt! Mitziehen oder dagegenhalten?', 'Mitziehen oder dagegenhalten?'], 1: ['Du ziehst mit, dein Ruck lädt schneller', 'Du ziehst mit'], '-1': ['Du hältst dagegen, der Ruck wird kürzer', 'Du hältst dagegen'] };
function maleHalt(S) {
  if (!S.ruck) return;
  $$('.ansage').forEach((an) => an.style.setProperty('--griff', `${griff()}%`));
  if (S.ruck.ich || !spielt(S)) return;
  const jetzt = performance.now(), h = meinHalt();
  if (h !== halt.neu) { halt.neu = h; halt.um = jetzt; }
  if (halt.ist !== halt.neu && jetzt - halt.um > 200) { halt.ist = halt.neu; ansagen(S); } // kurz warten, sonst flackert der Text
}
function maleRuck(S) {
  const bs = $$('.ruck'); if (!bs.length) return;
  const jetzt = performance.now(), rest = Math.max(0, (ruckAb - jetzt) / 1000), ich = S.ruck?.ich && jetzt < ruckBis, fremd = S.ruck && !S.ruck.ich && jetzt < ruckBis;
  const text = S.phase !== 'zerren' ? 'Ruck' : ich ? 'Zieh!' : rest > 0 ? (rest > 99 ? 'Ruck' : `${Math.ceil(rest)} s`) : 'Ruck!', v = Math.round(ich ? griff() : 100 - Math.min(100, rest * 6));
  if (`${text}${v}${fremd}` === ruckText) return; ruckText = `${text}${v}${fremd}`;
  bs.forEach((b) => { b.firstElementChild.textContent = text; b.style.setProperty('--v', `${v}%`); b.disabled = S.phase !== 'zerren' || rest > 0; b.classList.toggle('jetzt', !!ich); b.classList.toggle('bereit', S.phase === 'zerren' && !ich && rest <= 0); });
}
const TASTEN = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
addEventListener('keydown', (e) => { if (P.S?.phase !== 'zerren' || !spielt(P.S) || !TASTEN[e.code] || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); zug.tasten.add(e.code); });
addEventListener('keydown', (e) => { if (e.code !== 'Space' || e.repeat || P.S?.phase !== 'zerren' || !spielt(P.S) || e.target.closest?.('button:not(.ruck)')) return; e.preventDefault(); ruck(); });
addEventListener('keyup', (e) => zug.tasten.delete(e.code));
addEventListener('blur', () => { zug.tasten.clear(); zug.pad = zug.maus = null; });

function rechne() {
  let x = 0, y = 0;
  if (zug.pad) {
    const R = 62, p = zug.pad; let dx = p.x - p.ox, dy = p.y - p.oy; const l = Math.hypot(dx, dy);
    if (l > R * 1.5) { p.ox += dx * (1 - R * 1.5 / l); p.oy += dy * (1 - R * 1.5 / l); } // Mitte wandert mit, damit Richtungswechsel sofort greifen
    x += dx / R; y += dy / R;
  }
  const jetzt = snaps.at(-1) || fz; // neuester Stand vom Server, nicht das verzögerte Bild
  if (zug.maus && jetzt) { const dx = zug.maus.x - jetzt.x, dy = zug.maus.y - jetzt.y; if (Math.hypot(dx, dy) > 6) { x += dx / 130; y += dy / 130; } }
  for (const k of zug.tasten) { x += TASTEN[k][0]; y += TASTEN[k][1]; }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  zug.x = x; zug.y = y;
}
function sende() {
  rechne();
  const s = `${zug.x.toFixed(2)},${zug.y.toFixed(2)}`;
  if (s === '0.00,0.00' && zug.zuletzt === s) return;
  zug.zuletzt = s; P.send({ t: 'zug', x: +zug.x.toFixed(2), y: +zug.y.toFixed(2) });
}

// Ein Bild: Interpolation zwischen den letzten Server-Meldungen
function bild() {
  const S = P.S; if (!S) return;
  raf = requestAnimationFrame(bild);
  if (S.phase === 'verlauf') return zeigeVerlauf(S);
  if (!schirm) return;
  const beide = lupe ? [schirm, lupe] : [schirm];
  if (S.phase === 'hochfahren' || S.phase === 'herunterfahren') {
    const ganz = S.phase === 'hochfahren' ? 7000 : 5000, v = Math.max(0, Math.min(1, 1 - P.timeLeft() / ganz));
    const html = S.phase === 'hochfahren' ? hochfahren(v, S.players.length) : herunterfahren(v);
    const schritt = S.phase === 'hochfahren' ? (v < 0.3 ? 'a' : v < 0.78 ? 'b' : 'c') : v < 0.93 ? 'd' : 'e';
    if (schritt !== bootSchritt) { bootSchritt = schritt; ton({ a: 'piep', b: 'festplatte', c: 'hoch', d: 'zeile', e: 'aus' }[schritt]); }
    beide.forEach((b) => b.decke(html));
    $('.monitor').classList.toggle('aus', schritt === 'e');
    malePad();
    return;
  }
  // Wiedergabe leicht verzögert, dafür ruckelfrei
  const t = performance.now() - 80;
  while (snaps.length > 2 && snaps[1].t <= t) snaps.shift();
  const [a, b] = snaps;
  if (a && b) { const k = Math.max(0, Math.min(1, (t - a.t) / Math.max(1, b.t - a.t))), n = k < 0.5 ? a : b; fz = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, p: b.p >= a.p ? Math.round(a.p + (b.p - a.p) * k) : n.p, f: n.f }; }
  else if (a) fz = a;
  const neustart = S.pc?.screen?.k === 'neustart';
  const seit = neustart ? Math.min(0.99, (performance.now() - pcUm) / 5000) : 0;
  beide.forEach((q) => { if (neustart) q.decke(hochfahren(seit, S.players.length)); });
  schirm.bewege(fz, S.players);
  if (lupe) { // Lupe schaut weich in die eigene Zugrichtung voraus
    const jetzt = performance.now(), dt = Math.min(0.1, (jetzt - (kamera.um || jetzt)) / 1000), f = reduceMotion ? 1 : 1 - Math.exp(-dt * 7), v = reduceMotion ? 0 : 0.3;
    kamera.um = jetzt; kamera.x += (fz.x + zug.x * v * lupe.bw / lupe.s - kamera.x) * f; kamera.y += (fz.y + zug.y * v * lupe.bh / lupe.s - kamera.y) * f;
    lupe.bewege(fz, S.players, kamera); schirm.zeigeRahmen(lupe.bw > 10 ? lupe.feld : null); lupe.zeigeZiel(zug.maus);
  }
  malePad(); maleRuck(S); maleHalt(S);
}
function malePad() {
  const pad = $('#pad'); if (!pad) return;
  const p = zug.pad, r = pad.getBoundingClientRect(), k = $('.knauf', pad), g = $('.gummi path', pad);
  const im = (v, max) => Math.max(38, Math.min(max - 40, v)), seite = $('.ruck', pad) ? 88 : 0; // der Knauf bleibt ganz im Zugfeld und neben dem Ruck-Knopf
  const ox = p ? p.ox : (r.width - seite) / 2, oy = p ? p.oy : r.height / 2;
  if (!p) rechne();
  const l = p ? Math.min(1.5, Math.hypot(p.x - p.ox, p.y - p.oy) / 62) : 1, w = p ? Math.atan2(p.y - p.oy, p.x - p.ox) : 0;
  const a = P.S?.achsen?.[P.S.you.id] || 'alle', nur = (v, minus, plus) => (a === 'alle' || a.includes(v < 0 ? minus : plus) ? v : 0); // „Alle zusammen“: Der Knauf geht nur, wohin er zieht
  const x = im(ox + nur(p ? Math.cos(w) * l * 62 : zug.x * 50, 'l', 'r'), r.width - seite), y = im(oy + nur(p ? Math.sin(w) * l * 62 : zug.y * 50, 'o', 'u'), r.height);
  k.style.transform = `translate(${x}px,${y}px)`;
  g.setAttribute('d', `M${ox} ${oy}L${x} ${y}`);
  pad.classList.toggle('zieht', !!(p || zug.x || zug.y));
}
let pcUm = 0, pcScreen = null;
function setzePC(pc) {
  if (!schirm) return;
  if (pc.screen?.k !== pcScreen) { pcScreen = pc.screen?.k ?? null; pcUm = performance.now(); if (pcScreen === 'neustart') ton('aus'); }
  const S = P.S, meine = [S.auftrag?.haupt, S.auftrag?.neben, ...(S.gruppe || [])].filter((m) => m && !m.fertig).map((m) => m.prog);
  schirm.meine = new Set(spielt(S) ? meine : []); if (lupe) lupe.meine = schirm.meine;
  schirm.zeichne(pc); lupe?.zeichne(pc);
}

// ---------- Verlauf Zeile für Zeile ----------
function zeigeVerlauf(S) {
  const i = Math.floor((P.now() - S.ab - 1800) / S.pause), li = $$('#endlos li');
  if (i === gezeigt || i < 0) return;
  const erst = gezeigt < 0 && i > 0; gezeigt = i;
  li.forEach((l, j) => { l.classList.toggle('zu', j > i); l.classList.toggle('jetzt', j === i); });
  const jetzt = li[i]; if (!jetzt) return;
  const box = $('.papier-aussen'); box.scrollTo({ top: jetzt.offsetTop - box.clientHeight * 0.55, behavior: reduceMotion ? 'auto' : 'smooth' });
  if (!erst) ton('zeile');
}

// ---------- Bei jedem Stand ----------
function live(S) {
  if (S.phase === 'lobby') return;
  const eigen = eigenes(S); if (eigen) return eigen.live(S);
  const wer = $('#wer'); if (wer) { const h = doneList(S); if (wer.dataset.h !== h) { wer.innerHTML = h; wer.dataset.h = h; } }
  const f = $('#fertig'); if (f) { f.textContent = S.phase === 'raten' ? (S.fertig ? 'Tipps nochmal ändern' : 'Tipps abgeben') : S.fertig ? 'Warte auf die anderen' : 'Alles klar'; f.classList.toggle('ghost', S.fertig); }
  const rt = $('#raten');
  if (rt) {
    const h = ratenInhalt(S);
    if (rt.dataset.h !== h) { const an = document.activeElement?.dataset; const w = an?.wer && [an.was, an.wer]; rt.innerHTML = h; rt.dataset.h = h; if (w) $$('.person', rt).find((b) => b.dataset.was === w[0] && b.dataset.wer === w[1])?.focus({ preventScroll: true }); }
    rt.toggleAttribute('inert', S.fertig); rt.classList.toggle('abgegeben', S.fertig);
  }
  if (!imPC(S)) return;
  if (S.phase === 'zerren') { setzePC(S.pc); ruckAb = performance.now() + (S.ruckIn ?? 1e6) * 1000; ruckBis = performance.now() + (S.ruck?.noch || 0) * 1000; } else ruckAb = Infinity;
  const li = $('#auftraege'); if (li) { const h = auftragsliste(S); if (li.dataset.h !== h) { li.innerHTML = h; li.dataset.h = h; } }
  const ha = $('#hande');
  if (ha) { const h = S.players.map((p) => `<li class="${p.connected ? '' : 'off'}">${av(p)}<span>${esc(p.name)}</span>${S.achsen?.[p.id] && S.achsen[p.id] !== 'alle' ? `<small>${RICHTUNGEN[S.achsen[p.id]]}</small>` : S.erwischt?.[p.id] ? `<small>${S.erwischt[p.id]}-mal erwischt</small>` : ''}</li>`).join(''); if (ha.dataset.h !== h) { ha.innerHTML = h; ha.dataset.h = h; } }
  ansagen(S);
}
// Ansage über dem Bildschirm und Text im Zugfeld
function ansagen(S) {
  let ansage = '', art = '', pad = 'Hier ziehen';
  const wann = S.phase === 'zerren', o = S.opa, s = S.stoer;
  if (wann && S.settings.modus === 'koop' && S.achsen?.[S.you.id]) { const a = S.achsen[S.you.id]; pad = a === 'alle' ? 'Du ziehst in alle Richtungen' : `Du ziehst ${RICHTUNGEN[a]}`; art = `achse a-${a}`; }
  if (wann && s && s.k !== 'normal') { ansage = s.k === 'turbo' ? `${spieler(S, s.wer)?.name || 'Jemand'} ${STOERUNGEN.turbo}` : STOERUNGEN[s.k]; art = 'funke'; if (s.k === 'turbo' && s.wer === S.you.id) pad = 'Du ziehst gerade für drei!'; }
  if (wann && S.ruck) { const h = HALT[halt.ist]; ansage = S.ruck.ich ? 'Du ruckst! Zieh!' : spielt(S) ? h[0] : 'Jemand ruckt am Kabel!'; if (!S.ruck.ich) pad = h[1]; art = `${art} funke griff`; } else halt.ist = halt.neu = 0;
  if (wann && S.blick) { ansage = 'Schaut hin: So ziehen gerade alle'; art = 'blick'; }
  if (wann && o?.k === 'kommt') { ansage = 'Schritte im Flur! Gleich loslassen'; art = 'warn'; pad = 'Gleich loslassen!'; }
  if (wann && o?.k === 'da') { const w = o.wen.map((id) => spieler(S, id)?.name).filter(Boolean); ansage = w.length > 2 ? `Opa hat ${w.length} Leute erwischt!` : w.length ? `Opa hat ${w.join(' und ')} erwischt!` : 'Opa schaut zu. Finger weg!'; art = 'warn'; pad = o.wen.includes(S.you.id) ? 'Erwischt! Das kostet Punkte' : 'Finger weg!'; }
  $$('.ansage').forEach((an) => { an.hidden = !ansage; if (an.textContent !== ansage) an.textContent = ansage; an.className = `ansage ${art.replace(/achse a-\w+/, '')}`; });
  $$('.opa').forEach((el) => { el.hidden = !(wann && o?.k === 'da'); });
  const pt = $('#padtext'); if (pt) { pt.textContent = wann ? pad : S.phase === 'hochfahren' ? 'Gleich geht es los' : 'Loslassen, vorbei!'; $('#pad').className = `pad ${art} ${$('#pad').classList.contains('zieht') ? 'zieht' : ''}`; }
}

function message(m) {
  if (P.S && eigenes(P.S)?.message(m)) return;
  switch (m.type) {
    case 'z': snaps.push({ t: performance.now(), x: m.x, y: m.y, p: m.p, f: m.f, r: m.r }); if (snaps.length > 8) snaps.shift(); break;
    case 'pc': if (P.S && P.S.phase === 'zerren') { P.S.pc = m.pc; setzePC(m.pc); } break;
    case 'ton': ton(m.n); break;
    case 'klick': vibrate(22); klick(m); break;
    case 'geschafft': ton('geschafft'); toast(`Geschafft: ${m.text}`); break;
    default:
  }
}
function klick(m) {
  for (const s of [schirm, lupe]) { if (!s) continue; const d = document.createElement('div'); d.className = 'klick'; d.style.cssText = `left:${m.x}px;top:${m.y}px`; s.bild.appendChild(d); setTimeout(() => d.remove(), 450); }
}

// ---------- Lobby ----------
const seg = (name, werte, text) => `<div class="seg" role="group" aria-label="${name}">${werte.map((w) => `<button type="button" data-set="${name}" data-wert="${w}">${text(w)}</button>`).join('')}</div>`;
const lobby = () => `<fieldset class="modi gruppen"><legend>Was wollt ihr spielen?</legend>${Object.entries(GRUPPEN).map(([k, g]) => `<button type="button" class="modus gruppe g-${k}" data-gruppe="${k}"><b>${g.name}</b><small>${g.leute} Leute</small><span>${g.satz}</span></button>`).join('')}</fieldset>
  <fieldset class="modi" id="untermodi"><legend>Welche Spielart?</legend>${Object.entries(ALLE_MODI).map(([k, m]) => `<button type="button" class="modus" data-set="modus" data-wert="${k}"><b>${m.name}</b><small>${m.min === 1 ? 'auch allein' : `ab ${m.min}`}</small><span>${m.satz}</span></button>`).join('')}</fieldset>
  <div class="einst" id="einst-runden"><h3>Tage bei Opa</h3>${seg('runden', RUNDEN, (n) => n)}</div>
  <div class="einst" id="einst-durch"><h3>Wie oft ruft jeder an?</h3>${seg('durch', [1, 2], (n) => `${n}-mal`)}</div>
  <div class="einst" id="einst-zeit"><h3 id="zeit-titel"></h3>${seg('dauer', DAUERN, (n) => (n < 120 ? `${n} s` : `${n / 60} min`))}</div>
  <label class="p-check"><input type="checkbox" id="familie"> Familienfreundlich</label><p class="p-small" id="lobbysatz"></p>`;
function lobbyMount() {
  $('.p-game')?.addEventListener('click', (e) => { const g = e.target.closest('[data-gruppe]'); if (g && P.S.you.isHost && gruppeVon(P.S.settings.modus) !== g.dataset.gruppe) { const modus = GRUPPEN[g.dataset.gruppe].modi[0]; P.send({ t: 'settings', patch: { modus, dauer: modus === 'anruf' ? 120 : 90 } }); return; } const b = e.target.closest('[data-set]'); if (!b || !P.S.you.isHost) return; const k = b.dataset.set, w = b.dataset.wert; P.send({ t: 'settings', patch: { [k]: k === 'modus' ? w : +w } }); });
  $('#familie')?.addEventListener('change', (e) => P.send({ t: 'settings', patch: { familie: e.target.checked } }));
}
function lobbyLive(S) {
  const h = S.you.isHost, s = S.settings;
  $$('.p-game [data-set]').forEach((b) => { b.setAttribute('aria-pressed', String(s[b.dataset.set]) === b.dataset.wert); b.disabled = !h; });
  const f = $('#familie'); if (f) { f.checked = s.familie; f.disabled = !h; }
  const gruppe = gruppeVon(s.modus), tel = s.modus === 'anruf', geb = gruppe === 'haus';
  $$('[data-gruppe]').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.gruppe === gruppe); b.disabled = !h; });
  const u = $('#untermodi'); if (u) u.hidden = GRUPPEN[gruppe].modi.length < 2;
  $$('[data-set=modus]').forEach((b) => { b.hidden = !GRUPPEN[gruppe].modi.includes(b.dataset.wert); });
  const du = $('#einst-durch'); if (du) du.hidden = !tel; const zt = $('#zeit-titel'); if (zt) zt.textContent = tel ? 'Zeit am Telefon' : 'Zeit an der Maus';
  const r = $('#einst-runden'); if (r) r.hidden = s.modus === 'frei' || tel || geb; const ze = $('#einst-zeit'); if (ze) ze.hidden = geb;
  const l = $('#lobbysatz'), n = tel ? tageFuer(Math.max(2, S.players.length), s.durch) : 0; if (l && geb) { const r3 = rundenFuer(S.players.length, s.modus === 'hauskoop'); l.textContent = s.modus === 'hauskoop' ? 'Drei Fälle, zusammen etwa acht Minuten.' : `${r3} Runden mit je drei Minuten${S.players.length < 2 ? '. Allein bist du mal Familie, mal Betrüger' : ', und jedes Mal ist jemand anderes Betrüger'}.`; } else if (l) l.textContent = tel ? `${n} Runden mit je ${dauer(s.dauer)}, dazwischen tauscht ihr die Rollen.${h ? '' : ' Der Host stellt das ein.'}` : `${s.modus === 'frei' ? 'Ein Tag' : s.runden === 1 ? 'Ein Tag' : `${s.runden} Tage`} mit je ${dauer(s.dauer + mehrZeit(S.players.length, s.modus))}.${h ? '' : ' Der Host stellt das ein.'}`;
}

// ---------- Startseite ----------
const hero = () => `<div class="hero"><h1>Opas PC</h1><p>Betrüger am Telefon, ein Dieb auf Opas Geburtstag oder alle an derselben Maus.</p>
  <div class="mini" aria-hidden="true"><div class="minimon"><div class="miniglas"><div class="minitb"><b>Virenschutz wirklich löschen?</b></div><i class="ja">Ja</i><i class="nein">Nein</i><i class="weiss">Weiß nicht</i></div></div><svg viewBox="0 0 360 250"><g class="seile"></g><path class="mz" d="M0 0v25l6-5 4 10 5-2-4-10h8z" fill="#fff" stroke="#111" stroke-width="1.800"/></svg>${['🦊', '🐸', '🐙', '🦉'].map((a, i) => `<span class="zieher z${i}">${a}</span>`).join('')}</div></div>`;
function heroReady() {
  const g = $('.seile'), z = $('.mz'); if (!g) return;
  const H = [[18, 60, '#ff7a59'], [342, 48, '#3ecf8e'], [340, 206, '#b18cff'], [20, 212, '#ffd23f']];
  const male = (t) => {
    if (!g.isConnected) return;
    const x = 180 + Math.sin(t * 0.9) * 56 + Math.sin(t * 2.3) * 16, y = 128 + Math.cos(t * 1.3) * 30 + Math.sin(t * 3.1) * 6;
    g.innerHTML = H.map(([a, b, c], i) => { const zug = 14 * Math.sin(t * 2 + i * 2); return `<path d="M${a} ${b}Q${(a + x) / 2} ${(b + y) / 2 + 12 + zug} ${x + 6} ${y + 10}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`; }).join('');
    z.setAttribute('transform', `translate(${x} ${y})`);
    if (!reduceMotion) requestAnimationFrame((n) => male(n / 1000));
  };
  male(1);
}

const TITEL = { auftrag: 'Aufträge', hochfahren: 'Opas PC fährt hoch', zerren: 'Alle an die Maus', herunterfahren: 'Feierabend', verlauf: 'Was heute passiert ist', raten: 'Raten', aufloesung: 'Auflösung', end: 'Schluss für heute' };
const P = createParty({
  game: 'opas-pc', path: '/opas-pc/', title: 'Opas PC', hero, heroReady,
  howto: '<li><b>Betrüger am Telefon:</b> Der Anrufer will drei Dinge vom Senior, zwei sind harmlos, eins ist die Falle. Der Senior klickt selbst an seinem eigenen PC und darf zweimal „Warum?“ fragen: Bei der Falle stottern Betrüger meistens, manchmal bluffen sie aber. Danach tauscht ihr.</li><li><b>Opas Geburtstag in 3D:</b> Bei <b>Ab zum Kuchen!</b> spielt ihr zusammen. Opa sagt, was der Dieb anhatte, und ihr schickt alle weg, die nicht passen. Von den letzten drei lügt einer: Seht im Haus nach und zeigt auf ihn. Bei <b>Opa hat genuschelt</b> flüstert Opa allen einen Ort zu, nur der Betrüger hört „Mmpf“ und muss den anderen nachlaufen. Nach dem dritten Mal zeigt ihr auf den, der es war.</li><li><b>Eine Maus für alle:</b> Alle ziehen am selben Zeiger, und jeder hat einen geheimen Auftrag. Bleibt der Zeiger etwa eine Sekunde stehen, klickt er. Mit dem Ruck lenkst du bis zu zwölf Sekunden allein, die anderen können mitziehen oder dagegenhalten. Am Ende ratet ihr, wer was wollte.</li>',
  lobby, lobbyLive,
  key: (S) => (eigenes(S) ? eigenes(S).key(S) : S.phase === 'end' ? tagIdx : `${S.settings.modus}`),
  screen: (S) => (eigenes(S) ? eigenes(S).screen(S) : S.phase === 'auftrag' ? auftragSeite(S) : imPC(S) ? pcSeite(S) : S.phase === 'verlauf' ? verlaufSeite(S) : S.phase === 'raten' ? ratenSeite(S) : S.phase === 'aufloesung' ? aufloesungSeite(S) : endeSeite(S)),
  mount, live, message, teardown,
  status: (S) => [(eigenes(S) && (gruppeVon(S.settings.modus) === 'haus' ? HAUS_TITEL : TEL_TITEL)[S.phase]) || TITEL[S.phase], S.settings.modus === 'frei' ? MODI.frei.name : `${ALLE_MODI[S.settings.modus].name}, ${S.settings.modus === 'hauskoop' ? 'Fall' : S.settings.modus === 'haus' ? 'Runde' : 'Tag'} ${S.round} von ${S.runden}`],
});
geburtstag = baueHaus({ P, ort });
telefon = baueTelefon({ P, ort, imTelefon: (S) => S.settings.modus === 'anruf' });

