import { createParty, $, $$, esc, av, wait, reduceMotion, store, toast, tone, noise, vibrate, doneList } from '../shared/party.js';

// ---------- Kleine Helfer ----------
const by = (id) => P.S?.players.find((p) => p.id === id) || { id, name: 'Jemand', color: '#8791A3', avatar: '👤' };
const nm = (id) => esc(by(id).name);
const isMe = (id) => id === P.S.you.id;
const you = (id) => (isMe(id) ? 'dich' : nm(id));
const act = (t, x = {}) => P.send({ t, ...x, expect: P.expect() });
const later = (ms, fn) => { const token = life; setTimeout(() => { if (token === life) fn(); }, ms); };
let life = 0; // zählt bei jedem Neuaufbau hoch, damit alte Zeitgeber verfallen
const btnNext = (label) => (P.S.you.isHost ? `<button class="p-btn ghost" data-p="next">${label}</button>` : '');
const err = (o, s) => `<span class="swap"><s>${esc(o)}</s><em class="err">${esc(s)}</em></span>`;
// Nachricht so, wie sie gelesen wurde; das falsche Wort ist unterkringelt
const read = (parts) => parts.map((p) => (p.s ? `<em class="err" title="geschrieben: ${esc(p.t)}">${esc(p.s)}</em>` : esc(p.t))).join('');
const wrote = (parts) => parts.map((p) => (p.s ? `<b class="orig">${esc(p.t)}</b>` : esc(p.t))).join('');

// ---------- Startseite ----------
const DEMO = [
  { a: 'Tim', av: '🦊', c: '#FF9447', b: 'Lea', bv: '🐸', bc: '#3DF5C8', o: 'Grill', r: 'Opa', l: [['a', 'Ich bring den ', ' mit'], ['b', 'Passt der ', ' in den Kofferraum?'], ['a', 'Klar, wenn man die Beine abschraubt', null]] },
  { a: 'Mia', av: '🐼', c: '#4DD2FF', b: 'Jan', bv: '🐷', bc: '#FFE14D', o: 'Sofa', r: 'Walross', l: [['a', 'Wer trägt morgen mein ', '?'], ['b', 'Wie schwer ist dein ', ' denn?'], ['a', 'Geht. Letztes Jahr haben drei Leute draufgeschlafen', null]] },
  { a: 'Ole', av: '🐙', c: '#B98CFF', b: 'Ida', bv: '🐝', bc: '#A6FF4D', o: 'Torte', r: 'Hexe', l: [['a', 'Ich hol die ', ' um drei ab'], ['b', 'Und wo stellst du die ', ' hin?'], ['a', 'In den Kühlschrank, sonst läuft sie weg', null]] },
];
const demoSide = (d, side) => `<div class="demo-side ${side}"><p>${side === 'w' ? `${d.a} schreibt und liest` : 'Alle anderen lesen'}</p><ol>${d.l.map(([who, x, y], i) => `<li class="${(who === 'a') === (side === 'w') ? 'own' : ''}" data-i="${i}"><span>${who === 'a' ? d.av : d.bv}</span><q>${esc(x)}${y === null ? '' : `<b class="${side === 'r' ? 'err' : 'ok'}">${side === 'r' ? d.r : d.o}</b>${esc(y)}`}</q></li>`).join('')}</ol></div>`;
const hero = () => `<header class="hero"><h1>Autokorrektur</h1><p>Jemand hat eins deiner Wörter verflucht. Alle lesen es falsch. Nur du nicht.</p>
  <div class="demo" id="demo" role="img" aria-label="Tim schreibt: Ich bring den Grill mit. Alle anderen lesen: Ich bring den Opa mit.">${demoSide(DEMO[0], 'w')}${demoSide(DEMO[0], 'r')}</div></header>`;
async function heroReady() {
  const box = $('#demo');
  if (reduceMotion) return $$('li', box).forEach((l) => l.classList.add('on'));
  for (let i = 0; box.isConnected; i = (i + 1) % DEMO.length) {
    box.innerHTML = demoSide(DEMO[i], 'w') + demoSide(DEMO[i], 'r');
    for (let k = 0; k < 3; k++) { await wait(k ? 1500 : 500); $$(`[data-i="${k}"]`, box).forEach((l) => l.classList.add('on')); }
    await wait(3600);
  }
}

// ---------- Lobby ----------
const seg = (name, list, unit) => `<div class="seg" role="group" aria-label="${name}">${list.map((x) => `<button type="button" data-set="${unit}" data-v="${x}">${x}</button>`).join('')}</div>`;
function lobby(S) {
  return `<p class="gist">Du schreibst „Grill“, alle anderen lesen <em class="err">Opa</em>. Merkst du es?</p><h2>Modus</h2>
    <div class="modes" role="group" aria-label="Modus">${Object.entries(S.modes).map(([k, m]) => `<button type="button" class="mode" data-set="mode" data-v="${k}"><b>${esc(m.name)}</b><span>${esc(m.text)}</span></button>`).join('')}</div>
    <div class="opts"><div><h3>Runden</h3>${seg('Runden', S.limits.rounds, 'rounds')}</div>
      <div><h3 id="min-label">Minuten im Chat</h3>${seg('Minuten im Chat', S.limits.minutes, 'minutes')}</div>
      <div><h3>Wörter</h3><div class="seg" role="group" aria-label="Wörter"><button type="button" data-set="cheeky" data-v="false">Familienfreundlich</button><button type="button" data-set="cheeky" data-v="true">Frech</button></div></div></div>
    ${S.you.isHost ? '' : '<p class="p-small">Der Host stellt das Spiel ein.</p>'}`;
}
function lobbyLive(S) {
  $$('[data-set]').forEach((b) => { b.setAttribute('aria-pressed', String(S.settings[b.dataset.set]) === b.dataset.v); b.disabled = !S.you.isHost; });
  const min = $('#min-label'); if (min) min.textContent = S.settings.mode === 'blitz' ? 'Minuten im Chat (im Blitz halbiert)' : 'Minuten im Chat';
}
const HOWTO = `<li>Such heimlich ein Wort aus, das jemand anderes oft schreiben wird. Aus „Grill“ wird „Opa“.</li>
  <li>Plant im Gruppenchat etwas zusammen. Schreibt dein Opfer „Grill“, lesen alle „Opa“. Nur das Opfer sieht davon nichts.</li>
  <li>Bleibt ernst und geht darauf ein. Auch eins deiner Wörter ist verflucht.</li>
  <li>Rate am Ende dein Wort und wer es war. Danach wird aufgelöst.</li>
  <li>Dreht die Handys weg und lest nichts laut vor.</li>`;

// ---------- Bausteine ----------
const scen = (S) => `<div class="scen"><h2>${esc(S.scen.title)}</h2><p>${esc(S.scen.text)}</p></div>`;
const people = (S) => `<ul class="crew">${S.players.map((p) => `<li data-crew="${esc(p.id)}" class="${p.connected ? '' : 'off'}">${av(p)}<span><b>${esc(p.name)}${isMe(p.id) ? ' (du)' : ''}</b><small>${esc(S.roles[p.id] || '')}</small></span></li>`).join('')}</ul>`;
const waiting = (S, text, more = '') => `<div class="p-wait"><h1>${text}</h1>${more}<div data-done></div></div>`;
const actions = (html) => (html ? `<div class="p-actions">${html}</div>` : '');

// ---------- Fluch wählen ----------
let sel = [];
function curseScreen(S) {
  const c = S.curse;
  if (!c) return `${scen(S)}${waiting(S, S.settings.mode === 'einer' ? 'Alle suchen einen Fluch aus' : 'Gerade wird geflucht')}`;
  if (c.done) return `${waiting(S, 'Fluch ausgesprochen', `<ul class="laid spoken">${c.done.map((x) => `<li>${err(x.ol, x.rl)}</li>`).join('')}</ul>`)}${actions(btnNext('Nicht mehr warten'))}`;
  const who = c.target ? nm(c.target) : 'jemand', one = S.settings.mode === 'einer';
  const note = c.mole ? '<p class="note strong">Du bist der Maulwurf: Dich verflucht niemand, aber das darf keiner merken. Such trotzdem etwas aus.</p>'
    : c.target ? `<div class="role"><span>${esc(S.scen.title)}, ${who} ist <b>${esc(S.roles[c.target])}</b>:</span><p>„${esc(c.job)}“</p></div>` : '<p class="note">Wen es trifft, siehst du erst im Chat.</p>';
  const too = c.mole ? '' : one ? `Angeblich treffen heute alle Flüche ${who}. Sicher ist das nie.` : c.target ? 'Auch dich verflucht gerade jemand.' : 'Dich verflucht vielleicht auch gerade jemand. Nur eine Person bleibt verschont.';
  const ease = (x) => `<span class="ease e${x.lv}">${['Fällt leicht', 'Fällt manchmal', 'Fällt selten'][x.lv]}${x.bonus ? ` <b>+${x.bonus}</b>` : ''}</span>`;
  const list = c.opts.map((x, i) => `<button type="button" class="opt" data-opt="${i}" aria-pressed="false">
      ${c.own ? `<span class="opt-word">${esc(x.ol)}</span>${ease(x)}` : `<span class="opt-top"><span class="opt-word">${err(x.o, x.r)}</span>${ease(x)}</span><span class="opt-ex">${esc(x.ex[0])}<em class="err">${esc(x.ex[1])}</em>${esc(x.ex[2])}</span>`}</button>`).join('');
  return `<div class="cols curse"><div><p class="secret">Handy wegdrehen, keiner darf mitlesen</p>
    <h1>${c.target ? `Verfluche ${who}` : 'Verfluche irgendwen'}</h1><p>${c.own ? 'Such ein Wort aus und erfinde, was alle anderen stattdessen lesen.' : `${c.need > 1 ? 'Welche zwei Wörter' : 'Welches Wort'} schreibt ${c.target ? who : 'jemand'} bestimmt? Alle anderen lesen dann das falsche.`}</p>${note}
    <p class="topic ${c.target ? '' : 'keep'}"><b>${esc(S.scen.title)}:</b> ${esc(S.scen.text)}</p>${too ? `<p class="note too">${too}</p>` : ''}</div><div>
    <div class="optlist ${c.own ? 'own' : ''}">${list}</div>
    ${c.own ? `<form class="invent" id="invent" hidden autocomplete="off"><label for="inv-w">Alle lesen stattdessen</label>
      <div class="inv-row"><b id="inv-art"></b><input class="p-input" id="inv-w" maxlength="24" autocapitalize="words" spellcheck="false" placeholder="Dein Wort"></div>
      <div id="inv-more"><label for="inv-p">Mehrzahl, falls sie ungewöhnlich ist</label><input class="p-input" id="inv-p" maxlength="24" autocapitalize="words" spellcheck="false" placeholder="wird sonst geraten"></div>
      <p class="opt-ex" id="inv-ex"></p></form>` : ''}</div></div>
    ${actions('<button class="p-btn" id="cast" disabled>Fluch aussprechen</button>')}`;
}
function curseMount(S) {
  const c = S.curse; if (!c || c.done) return;
  sel = [];
  const cast = $('#cast'), w = $('#inv-w'), pl = $('#inv-p');
  const upd = () => {
    $$('[data-opt]').forEach((b) => b.setAttribute('aria-pressed', sel.includes(Number(b.dataset.opt))));
    if (c.own && sel.length) {
      const o = c.opts[sel[0]];
      $('#invent').hidden = false; $('#inv-more').hidden = !o.plural;
      $('#inv-art').textContent = o.g === 'p' ? 'die (Mehrzahl)' : o.ol.split(' ')[0];
      $('#inv-ex').innerHTML = w.value.trim() ? `${esc(o.ex[0])}<em class="err">${esc(w.value.trim()[0].toUpperCase() + w.value.trim().slice(1))}</em>${esc(o.ex[2])}` : '';
    }
    cast.disabled = c.own ? !sel.length || w.value.trim().length < 2 : sel.length < c.need;
  };
  $('.optlist').addEventListener('click', (e) => {
    const b = e.target.closest('[data-opt]'); if (!b) return;
    const i = Number(b.dataset.opt);
    sel = sel.includes(i) && !c.own ? sel.filter((x) => x !== i) : [...sel, i].slice(-c.need);
    tone(520, 0.05, { type: 'triangle', vol: 0.06 }); upd();
    if (c.own) { w.focus({ preventScroll: true }); $('#invent').scrollIntoView({ block: 'nearest' }); }
  });
  const go = () => { if (cast.disabled) return; act('curse', c.own ? { pick: sel[0], word: w.value, plural: pl.value } : { picks: sel }); noise(0.15, 0.08); tone(300, 0.25, { type: 'sawtooth', vol: 0.05, slide: 0.4 }); };
  cast.addEventListener('click', go);
  w?.addEventListener('input', upd);
  $('#invent')?.addEventListener('submit', (e) => { e.preventDefault(); go(); });
  $('#invent')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
}

// ---------- Gleich geht es los ----------
function briefScreen(S) {
  const n = S.notes, ready = S.players.find((p) => isMe(p.id))?.done;
  return `<div class="brief">${scen(S).replace('<h2>', '<h1>').replace('</h2>', '</h1>')}
    ${S.myRole ? `<div class="role"><span>Deine Rolle: <b>${esc(S.myRole.t)}</b></span><p>${esc(S.myRole.d)}</p></div>` : ''}
    ${n?.mole ? '<p class="note strong">Du bist der Maulwurf. Niemand liest bei dir etwas Falsches. Streu selbst ein absurdes Wort ein, damit es so aussieht.</p>' : ''}
    ${stuck(n)}${S.settings.mode === 'blitz' && n ? '<p class="note">An dir kleben zwei Flüche. Melde sie direkt im Chat, dann kommt sofort der nächste.</p>' : ''}
    ${n && !n.mole && !n.stuck.length && S.settings.mode !== 'blitz' ? `<p class="note">${{ einer: 'Alle Flüche kleben an einer Person. Vielleicht an dir.', maulwurf: 'An dir klebt ein Fluch, von dem du nichts siehst. Nur eine Person ist frei davon.' }[S.settings.mode] || 'Eins deiner Wörter ist jetzt verflucht. Du siehst nichts davon, alle anderen schon.'}</p>` : ''}
    <h2>Wer macht was?</h2>${people(S)}</div>${actions(S.you.role === 'player' && !ready ? '<button class="p-btn" id="ready">Ich bin bereit</button>' : btnNext('Nicht mehr warten') || '<p>Der Chat öffnet gleich.</p>')}`;
}
const stuck = (n) => (n?.stuck.length ? `<p class="note strong">An dir klebt noch: ${n.stuck.map((x) => err(x.o, x.r)).join(', ')}. Jedes Mal, wenn du das schreibst, freut sich jemand.</p>` : '')
  + (n?.secret > 1 ? `<p class="note">An dir kleben inzwischen ${n.secret} Flüche. Welche, erfährst du erst am Ende.</p>` : '');

// ---------- Chat ----------
let box = null; // alles, was zum gerade offenen Chat gehört
let out = [];   // noch nicht bestätigte Nachrichten: überleben Verbindungsabbruch und Neuladen
const keyFor = (k) => `ak-${k}-${P.S.code}-${P.S.round}`;
const typing = new Map();

function chatScreen(S) {
  const role = S.you.role, player = role === 'player', blitz = S.settings.mode === 'blitz';
  if (role === 'tv') return `<div class="tvchat"><div>${scen(S)}${people(S)}</div><div class="tvfeed"><h1>Schaut auf eure Handys</h1><p>Hier steht nur, wer schreibt. Was die anderen lesen, wäre für jemanden im Raum ein Hinweis.</p><ol id="tv-log"></ol><p class="c-typing" id="typing"></p></div></div>`;
  return `<div class="chat ${player ? '' : 'readonly'}">
    <aside class="side left" id="side-left" aria-label="Auftrag und Teilnehmer"><button class="x" data-c="close" aria-label="Schließen">✕</button>
      ${scen(S)}${S.myRole ? `<div class="role"><span>Deine Rolle: <b>${esc(S.myRole.t)}</b></span><p>${esc(S.myRole.d)}</p></div>` : ''}${people(S)}
      ${player ? '<button class="p-btn small ghost wide" id="ready"></button>' : ''}${S.you.isHost ? '<button class="p-btn small ghost wide" data-c="end">Chat für alle beenden</button>' : ''}</aside>
    <section class="main"><div class="strip"><button data-c="left">${esc(S.scen.title)}: Auftrag</button>${blitz && player ? '<button class="hot" data-c="claim">Fluch melden</button>' : ''}${player ? '<button data-c="right" id="notes-btn">Notizen</button>' : ''}</div>
      <div class="log" id="log" tabindex="0" role="log" aria-label="Nachrichten"><ol id="msgs"></ol><div class="empty" id="empty"><p>${esc(S.scen.text)}</p>${player ? S.scen.start.map((q) => `<button data-ins="${esc(q)}">${esc(q)}</button>`).join('') : ''}</div></div>
      <button class="newmsg" id="newmsg" hidden></button>
      <p class="c-typing" id="typing" aria-hidden="true"></p>
      ${player ? `<div class="hint" id="hint" hidden></div>
      <div class="kbd"><div class="replying" id="replying" hidden></div>
        <form class="composer" id="composer"><textarea id="draft" rows="1" maxlength="${S.maxText}" enterkeyhint="send" autocomplete="off" aria-label="Nachricht" placeholder="Nachricht"></textarea><button class="send" type="submit" aria-label="Senden"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5m-6 6 6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>
        <div class="sugg" id="sugg" role="group" aria-label="Wortvorschläge"></div></div>` : '<p class="ro">Du schaust zu und liest, was alle lesen.</p>'}</section>
    ${player ? `<aside class="side right" id="side-right" aria-label="Notizen"><button class="x" data-c="close" aria-label="Schließen">✕</button><div id="notes"></div>
      <label for="pad">Verdacht notieren</label><textarea id="pad" class="p-input" rows="4" maxlength="600" placeholder="Bei welchem Wort haben alle komisch reagiert?"></textarea></aside>` : ''}</div>`;
}

function chatMount(S) {
  box = { els: new Map(), atEnd: true, unread: 0, re: null, seen: -1, hints: new Set(JSON.parse(store.get(keyFor('hint'), sessionStorage) || '[]')), first: true };
  if (S.you.role === 'tv') return;
  const log = $('#log'), draft = $('#draft');
  try { out = JSON.parse(store.get(keyFor('out'), sessionStorage)) || []; } catch { out = []; }
  log.addEventListener('scroll', () => { box.atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 60; if (box.atEnd) seenAll(); }, { passive: true });
  $('#newmsg').addEventListener('click', () => { toEnd(true); draft?.focus(); });
  $('#msgs').addEventListener('click', (e) => {
    const em = e.target.closest('[data-e]'), li = e.target.closest('li[data-n]'); if (!li) return;
    const n = Number(li.dataset.n);
    if (em) { act('react', { n, e: em.dataset.e }); return openTools(null); }
    if (e.target.closest('[data-reply]')) { openTools(null); return setReply(n); }
    const q = e.target.closest('[data-q]');
    if (q) { const t = box.els.get(Number(q.dataset.q))?.li; t?.scrollIntoView({ block: 'center' }); t?.classList.add('flash'); setTimeout(() => t?.classList.remove('flash'), 1200); return; }
    if (e.target.closest('.bubble, .more')) openTools(li.classList.contains('open') ? null : li);
  });
  $('.chat').addEventListener('click', (e) => {
    const ins = e.target.closest('[data-ins]'); if (ins) return insert(ins.dataset.ins, true);
    const b = e.target.closest('[data-c]'); if (!b) return;
    if (b.dataset.c === 'left' || b.dataset.c === 'right') openSide(b.dataset.c);
    if (b.dataset.c === 'close') openSide(null);
    if (b.dataset.c === 'claim') claimDialog();
    if (b.dataset.c === 'end') { if (b.classList.contains('armed')) P.send({ t: 'next', expect: P.expect() }); else { b.classList.add('armed'); b.textContent = 'Wirklich? Nochmal tippen'; setTimeout(() => { b.classList.remove('armed'); b.textContent = 'Chat für alle beenden'; }, 2800); } }
  });
  if (!draft) return;
  draft.value = store.get(keyFor('draft'), sessionStorage) || '';
  if (box0.focus) { draft.focus({ preventScroll: true }); try { draft.setSelectionRange(...box0.focus); } catch { /* egal */ } box0.focus = null; } else if (matchMedia('(pointer: fine)').matches) draft.focus({ preventScroll: true });
  if (box0.re) setReply(box0.re);
  const grow = () => { draft.style.height = 'auto'; draft.style.height = `${Math.min(120, draft.scrollHeight)}px`; };
  let lastType = 0;
  draft.addEventListener('input', () => {
    grow(); suggest(); store.set(keyFor('draft'), draft.value, sessionStorage);
    if (draft.value.trim() && Date.now() - lastType > 1500) { lastType = Date.now(); act('typing'); }
  });
  draft.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(); } else if (e.key === 'Tab' && !e.shiftKey && box.prefix) { e.preventDefault(); insert($('#sugg [data-w]').dataset.w); } else if (e.key === 'Escape') setReply(null);
    else if (e.key === 'ArrowUp' && !draft.value) { const last = P.S.msgs.filter((m) => !isMe(m.id)).at(-1); if (last) { e.preventDefault(); setReply(last.n); } }
  });
  $('#composer').addEventListener('submit', (e) => { e.preventDefault(); submit(); draft.focus({ preventScroll: true }); });
  // Knöpfe in der Tastaturleiste dürfen dem Feld nicht den Fokus nehmen, sonst klappt am Handy die Tastatur zu
  $('.kbd').addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  $('.kbd').addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  $('#sugg').addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (b) insert(b.dataset.w); const t = e.target.closest('[data-say]'); if (t) { setReply(Number(t.dataset.re)); insert(t.dataset.say, true); } });
  const pad = $('#pad'); pad.value = store.get(keyFor('pad'), sessionStorage) || '';
  pad.addEventListener('input', () => store.set(keyFor('pad'), pad.value, sessionStorage));
  $('#ready').addEventListener('click', () => { const on = !P.S.players.find((p) => isMe(p.id)).done; act('ready', { on }); });
  grow(); suggest();
}
const box0 = {}; // überlebt einen Neuaufbau (z. B. wenn die Host-Rolle wechselt)
function keepDraft() { const d = $('#draft'); if (d && document.activeElement === d) box0.focus = [d.selectionStart, d.selectionEnd]; box0.re = box?.re || null; }

function toEnd(smooth) { const l = $('#log'); if (!l) return; l.scrollTo({ top: l.scrollHeight, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' }); box.atEnd = true; seenAll(); }
function seenAll() { box.unread = 0; const b = $('#newmsg'); if (b) b.hidden = true; }
function openTools(li) { $$('li.open', $('#msgs')).forEach((x) => x.classList.remove('open')); if (li) { li.classList.add('open'); if (li === $('#msgs').lastElementChild) toEnd(); } }
function openSide(which) {
  const was = $('.side.open'); $$('.side').forEach((s) => s.classList.toggle('open', s.classList.contains(which)));
  if (which) $(`.side.${which} .x`).focus(); else if (was) $(`[data-c="${was.classList.contains('left') ? 'left' : 'right'}"]`)?.focus();
  if (which === 'right') { box.seenNotes = P.S.notes.nudges.length; $('#notes-btn')?.classList.remove('dot'); }
}
function setReply(n) {
  const m = n && P.S.msgs?.find((x) => x.n === n), r = $('#replying'); if (!r) return;
  box.re = m ? n : null; r.hidden = !m;
  if (m) { r.innerHTML = `<span><b>${nm(m.id)}</b> ${esc(m.t)}</span><button type="button" aria-label="Antwort abbrechen">✕</button>`; $('button', r).onclick = () => setReply(null); $('#draft').focus({ preventScroll: true }); }
  suggest();
}
function insert(text, whole) {
  const d = $('#draft'); if (!d) return;
  if (whole) d.value = text;
  else {
    const pos = d.selectionStart ?? d.value.length, left = d.value.slice(0, pos).replace(box.prefix ? /\p{L}+$/u : /$^/u, ''), pad = left && !/\s$/.test(left) ? ' ' : '';
    const right = d.value.slice(pos); d.value = `${left}${pad}${text} ${right.trimStart()}`; const p = (left + pad + text).length + 1; d.setSelectionRange(p, p);
  }
  tone(900, 0.03, { type: 'square', vol: 0.03 });
  d.focus({ preventScroll: true }); d.dispatchEvent(new Event('input'));
}
// Die Vorschlagsleiste: passende Wörter zum angefangenen Wort, sonst Stichworte zur Rolle
function suggest() {
  const S = P.S, d = $('#draft'), bar = $('#sugg'); if (!bar || !S.words) return;
  const pre = d.value.slice(0, d.selectionStart ?? 0).match(/\p{L}{2,}$/u)?.[0] || '';
  const lure = !d.value.trim() && !out.length && !box.re ? S.lure : null; // nur ins leere Feld, sonst stören sie beim Tippen
  bar.classList.toggle('lure', !!lure);
  if (lure) {
    box.prefix = '';
    const html = lure.say.map((t) => `<button type="button" data-say="${esc(t)}" data-re="${lure.n}"><span>${esc(t)}</span></button>`).join('');
    if (bar.dataset.html !== html) { bar.innerHTML = html; bar.dataset.html = html; }
    return;
  }
  let list = pre ? S.words.filter((w) => w.toLowerCase().startsWith(pre.toLowerCase()) && w.toLowerCase() !== pre.toLowerCase()).slice(0, 3) : [];
  box.prefix = list.length ? pre : '';
  if (!list.length) { const k = S.msgs.filter((m) => isMe(m.id)).length, pool = [...S.roleWords, ...S.words.filter((w) => !S.roleWords.includes(w))].slice(0, 12); list = [0, 1, 2].map((i) => pool[(k * 2 + i) % pool.length]); }
  const html = list.map((w, i) => `<button type="button" data-w="${esc(w)}">${esc(w)}${box.prefix && !i ? '<kbd>Tab</kbd>' : ''}</button>`).join('');
  if (bar.dataset.html !== html) { bar.innerHTML = html; bar.dataset.html = html; }
}
function submit() {
  const d = $('#draft'), text = d.value.replace(/\s+/g, ' ').trim(); if (!text) return;
  if (out.length > 8) return toast('Warte kurz, deine letzten Nachrichten sind noch unterwegs.');
  out.push({ cid: Math.random().toString(36).slice(2, 12), text, re: box.re, at: 0 });
  d.value = ''; d.style.height = 'auto'; store.del(keyFor('draft'), sessionStorage); setReply(null); suggest();
  tone(660, 0.06, { type: 'triangle', vol: 0.07, slide: 1.4 });
  flush(); drawMsgs(P.S); toEnd(true);
}
// Schickt alles Unbestätigte der Reihe nach; der Server erkennt Doppelte an der cid
function flush() {
  if (P.S?.phase !== 'chat') return;
  store.set(keyFor('out'), JSON.stringify(out), sessionStorage);
  const now = Date.now();
  for (const m of out) if (now - m.at > 2600) { if (!act('msg', { cid: m.cid, text: m.text, re: m.re || undefined })) return; m.at = now; }
}
setInterval(() => { if (P.S?.phase === 'chat') { if (out.length) flush(); drawTyping(); } }, 700);

// Den eigenen Fluch beim Opfer unterkringeln: Den kennt man ja, und so sieht man sofort, dass er sitzt
const marked = (S, m) => {
  const mine = (S.notes?.laid || []).filter((c) => c.v === m.id).map((c) => c.r.toLowerCase());
  return mine.length ? m.t.split(/(\p{L}+)/u).map((w) => (mine.some((r) => w.toLowerCase().startsWith(r) && w.length <= r.length + 3) ? `<em class="err">${esc(w)}</em>` : esc(w))).join('') : esc(m.t);
};
const msgHtml = (S, m, prev) => {
  const own = isMe(m.id), q = m.re && S.msgs.find((x) => x.n === m.re), can = !own && !m.pending;
  return `${!own && prev?.id !== m.id ? `<span class="from">${av(by(m.id))}<b>${nm(m.id)}</b></span>` : ''}
    <div class="row"><div class="bubble">${q ? `<button class="quote" data-q="${q.n}"><b>${nm(q.id)}</b> ${esc(q.t)}</button>` : ''}<span class="txt">${own ? esc(m.t) : marked(S, m)}</span></div>${m.pending ? '<small class="pend">wird gesendet</small>' : `<button class="more" aria-label="Reagieren oder antworten">⋯</button>`}</div>
    ${m.pending ? '' : `<div class="tools">${can ? S.emojis.map((e) => `<button data-e="${e}" aria-label="Mit ${e} reagieren">${e}</button>`).join('') : ''}${S.you.role === 'player' ? '<button data-reply>Antworten</button>' : ''}</div>`}
    ${Object.keys(m.rx || {}).length ? `<div class="rx">${Object.entries(m.rx).map(([e, ids]) => `<button data-e="${e}" ${own ? 'disabled' : ''} class="${ids.includes(S.you.id) ? 'mine' : ''}" aria-label="${e} von ${ids.length}">${e}${ids.length > 1 ? ` ${ids.length}` : ''}</button>`).join('')}</div>` : ''}`;
};
// Gleicht die Liste ab, ohne sie neu aufzubauen: nur neue oder geänderte Nachrichten werden angefasst
function drawMsgs(S) {
  const ol = $('#msgs'); if (!ol) return;
  const have = new Set(S.msgs.filter((m) => m.cid).map((m) => m.cid)), before = out.length;
  out = out.filter((m) => !have.has(m.cid));
  if (before !== out.length) store.set(keyFor('out'), JSON.stringify(out), sessionStorage);
  const list = [...S.msgs, ...out.map((m) => ({ n: `p${m.cid}`, id: S.you.id, t: m.text, re: m.re, pending: true }))];
  let prev = null, fresh = [];
  const ids = new Set(list.map((m) => m.n));
  for (const [n, x] of box.els) if (!ids.has(n)) { x.li.remove(); box.els.delete(n); }
  list.forEach((m, i) => {
    const html = msgHtml(S, m, prev);
    let x = box.els.get(m.n);
    if (!x) {
      const li = document.createElement('li'); li.dataset.n = m.n; li.className = `${isMe(m.id) ? 'own' : ''} ${prev?.id === m.id ? 'cont' : ''} ${m.pending ? 'pending' : ''}`;
      x = { li, html: '' }; box.els.set(m.n, x); if (!box.first && !isMe(m.id)) fresh.push(m);
    }
    if (x.html !== html) { x.li.innerHTML = html; x.html = html; }
    if (ol.children[i] !== x.li) ol.insertBefore(x.li, ol.children[i] || null);
    prev = m;
  });
  $('#empty').hidden = !!list.length;
  if (fresh.length) {
    fresh.forEach((m) => typing.delete(m.id));
    tone(440, 0.07, { vol: 0.05, slide: 1.2 });
    if (!box.atEnd) { box.unread += fresh.length; const b = $('#newmsg'); b.hidden = false; b.textContent = box.unread === 1 ? '1 neue Nachricht' : `${box.unread} neue Nachrichten`; }
  }
  if (box.atEnd) toEnd();
  box.first = false;
}
function drawTyping() {
  const t = $('#typing'); if (!t) return;
  const now = Date.now(); for (const [id, x] of typing) if (x < now) typing.delete(id);
  const ids = [...typing.keys()].filter((id) => !isMe(id)), text = !ids.length ? '' : ids.length > 2 ? 'Mehrere schreiben' : `${ids.map((id) => by(id).name).join(' und ')} ${ids.length > 1 ? 'schreiben' : 'schreibt'}`;
  if (t.dataset.t !== text) { t.dataset.t = text; t.innerHTML = text ? `${esc(text)}<i></i><i></i><i></i>` : ''; }
}
function chatLive(S) {
  if (S.you.role === 'tv') {
    const ol = $('#tv-log'); ol.innerHTML = S.msgs.slice(-9).map((m) => `<li>${av(by(m.id))}<b>${nm(m.id)}</b><span style="width:${m.w}%"></span><i>${Object.entries(m.rx).map(([e, x]) => e + (x.length > 1 ? x.length : '')).join(' ')}</i></li>`).join('');
    return drawTyping();
  }
  drawMsgs(S); drawTyping(); drawCrew(S);
  if (S.you.role !== 'player') return;
  suggest();
  const done = S.players.find((p) => isMe(p.id)).done, n = S.players.filter((p) => p.done && p.connected).length, all = S.players.filter((p) => p.connected).length;
  $('#ready').textContent = done ? `Warten auf die anderen (${n} von ${all})` : `Von mir aus fertig${n ? ` (${n} von ${all})` : ''}`; $('#ready').setAttribute('aria-pressed', done);
  drawNotes(S); drawHint(S);
}
function drawCrew(S) { for (const p of S.players) $(`[data-crew="${CSS.escape(p.id)}"]`)?.classList.toggle('off', !p.connected); }
function drawReady(S) { for (const p of S.players) $(`[data-crew="${CSS.escape(p.id)}"]`)?.classList.toggle('ready', p.done); }
function drawNotes(S) {
  const n = S.notes, el = $('#notes'), one = S.settings.mode === 'einer';
  const line = (c) => `<li>${err(c.o, c.r)}${c.v && !one ? `<small>klebt an ${nm(c.v)}${c.old ? ', ist aber schon bekannt' : ''}</small>` : ''}${c.old ? '' : `<button data-ins="${esc(c.v ? `${by(c.v).name}, ${low(c.q)}` : c.q)}">Frag${c.v ? ` ${nm(c.v)}` : ' in die Runde'}: ${esc(c.q)}</button>`}</li>`;
  const html = `${n.mole ? '<p class="note strong">Du bist der Maulwurf. Streu ein absurdes Wort ein, als wärst du verflucht.</p>' : ''}${stuck(n)}
    ${n.laid.length ? `<h3>${one ? `Flüche auf ${nm(n.laid[0].v)}` : n.laid.length > 1 ? 'Deine Flüche' : 'Dein Fluch'}</h3><ul class="laid">${n.laid.map(line).join('')}</ul>${S.settings.mode === 'maulwurf' ? '<p class="p-small">Wen dein Fluch getroffen hat, siehst du nur im Chat. Vielleicht auch niemanden.</p>' : ''}` : ''}
    ${S.claims ? `<h3>Gemeldet</h3>${S.claims.list.length ? `<ul class="laid">${S.claims.list.map((c) => `<li>${c.ok ? err(c.w, c.r) : `${esc(c.w)}<small>war nicht verflucht</small>`}</li>`).join('')}</ul>` : '<p class="p-small">Reagieren alle komisch? Tipp auf „Fluch melden“ und zeig auf das Wort.</p>'}` : ''}`;
  if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
}
const low = (q) => (/^(Auf|Wen|Wer|Was|Wie|Wo|Womit|Worauf|Worin|Wohin|Woher|Wann|Welch|Woraus|Worum|Worüber|Wovon|Woran|Warum|Vor|Als|Um)/.test(q) ? q[0].toLowerCase() + q.slice(1) : q);
// Stichworte erscheinen über der Tastatur, bis man sie nutzt oder wegtippt
function drawHint(S) {
  const h = $('#hint'), n = S.notes.nudges.filter((x) => !box.hints.has(x.id)).at(-1);
  if (box.hintId === (n?.id || null)) return;
  box.hintId = n?.id || null; h.hidden = !n; if (!n) return;
  const q = n.who ? `${by(n.who).name}, ${low(n.q)}` : n.q;
  h.innerHTML = `<button class="h-ins" data-ins="${esc(q)}"><b>${n.self ? 'Schreib mal was' : n.who ? `Frag ${nm(n.who)}` : 'Frag in die Runde'}</b> ${esc(n.q)}</button><button class="h-x" aria-label="Tipp schließen">✕</button>`;
  h.onclick = () => { box.hints.add(n.id); store.set(keyFor('hint'), JSON.stringify([...box.hints]), sessionStorage); drawHint(P.S); };
  tone(740, 0.09, { type: 'triangle', vol: 0.06 }); tone(990, 0.12, { type: 'triangle', vol: 0.06, delay: 0.09 });
}
function claimDialog() {
  const S = P.S, left = Math.ceil((S.claims.lock - P.now()) / 1000);
  if (left > 0) return toast(`Noch ${left} Sekunden warten`);
  const known = new Set(S.words.map((w) => w.toLowerCase())), tried = new Set(S.claims.list.map((c) => c.w.toLowerCase())), words = new Map();
  for (const m of S.msgs) if (isMe(m.id)) for (const w of m.t.match(/\p{L}{2,}/gu) || []) if ((/^\p{Lu}\p{L}{2,}/u.test(w) || known.has(w.toLowerCase())) && !tried.has(w.toLowerCase()) && !['Ich', 'Wir', 'Das', 'Die', 'Der', 'Wer', 'Was', 'Wie', 'Dann', 'Und', 'Aber', 'Nein'].includes(w)) words.set(w.toLowerCase(), w);
  const d = document.createElement('dialog'); d.className = 'p-dialog';
  d.innerHTML = `<h2>Welches Wort ist verflucht?</h2>${words.size ? `<div class="keys">${[...words.values()].map((w) => `<button class="key" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div><p class="p-small">Daneben? Dann musst du 12 Sekunden warten.</p>` : '<p>Schreib erst etwas. Melden kannst du nur Wörter, die du benutzt hast.</p>'}<button class="p-btn ghost" data-x>Abbrechen</button>`;
  d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b?.dataset.w) { box.claimed = true; act('claim', { w: b.dataset.w }); } if (e.target === d || b) d.close(); });
  d.addEventListener('close', () => { d.remove(); $('#draft')?.focus({ preventScroll: true }); });
  document.body.appendChild(d); d.showModal();
}

// ---------- Raten ----------
let pick = null;
function guessScreen(S) {
  const g = S.guess;
  if (!g) return waiting(S, 'Alle suchen ihr verfluchtes Wort');
  if (g.sent) return `${waiting(S, g.sent.picks.length ? `Dein Tipp: ${g.sent.picks.map((x) => esc(x.w)).join(', ')}` : 'Abgeschickt')}${actions(btnNext('Nicht mehr warten'))}`;
  const others = S.players.filter((p) => !isMe(p.id)), mode = S.settings.mode;
  const faces = (name, label) => `<fieldset class="faces"><legend>${label}</legend>${others.map((p) => `<button type="button" data-face="${name}" data-id="${esc(p.id)}" aria-pressed="false">${av(p)}<span>${esc(p.name)}</span></button>`).join('')}</fieldset>`;
  return `<div class="cols guess"><div>
    ${g.bet ? `<h1>Ahnt ${nm(g.bet)} etwas?</h1><fieldset class="faces two"><legend>Erkennt ${nm(g.bet)} mindestens einen Fluch?</legend><button type="button" data-bet="true" aria-pressed="false">Ja</button><button type="button" data-bet="false" aria-pressed="false">Nein</button></fieldset>
      <h2>Oder warst du es selbst?</h2><p class="note">Vielleicht haben dich alle auf die falsche Fährte geschickt. Dann such deine verfluchten Wörter, bis zu ${g.max}. Falsche kosten nichts.</p>`
    : g.mole ? `<h1>${S.notes.mole ? 'Lenk den Verdacht um' : 'Wer ist der Maulwurf?'}</h1>${faces('mole', S.notes.mole ? 'Wen beschuldigst du?' : 'Bei wem stand nie ein falsches Wort?')}<h2>${S.notes.mole ? 'Tipp irgendein Wort an, damit es echt aussieht' : 'Und welches Wort war bei dir verflucht?'}</h2>`
      : `<h1>${g.max > 1 ? 'Welche deiner Wörter sind verflucht?' : 'Welches deiner Wörter ist verflucht?'}</h1><p class="note">${g.max > 1 ? `Du darfst ${g.max} Wörter antippen.` : 'Denk an die Stellen, an denen alle komisch geantwortet haben.'}</p>`}
    <div class="keys" id="cand">${g.cand.map((w) => `<button type="button" class="key" data-w="${esc(w)}" aria-pressed="false">${esc(w)}</button>`).join('')}</div>
    ${g.who ? `<div id="who" hidden>${faces('who', 'Und wer war es?')}</div>` : ''}</div>
    <details class="again" ${innerWidth >= 900 ? 'open' : ''}><summary>Chat nochmal lesen</summary><ol class="mini">${S.msgs.map((m) => `<li class="${isMe(m.id) ? 'own' : ''}"><b>${nm(m.id)}</b> ${esc(m.t)}</li>`).join('') || '<li>Hier hat niemand etwas geschrieben.</li>'}</ol></details></div>
    ${actions('<button class="p-btn" id="send">Ohne Tipp weiter</button>')}`;
}
function guessMount(S) {
  const g = S.guess; if (!g || g.sent) return;
  pick = pick?.round === S.round ? pick : { round: S.round, w: [], who: null, mole: null, bet: null };
  const upd = () => {
    $$('#cand .key').forEach((b) => b.setAttribute('aria-pressed', pick.w.includes(b.dataset.w)));
    $$('[data-face]').forEach((b) => b.setAttribute('aria-pressed', pick[b.dataset.face] === b.dataset.id));
    $$('[data-bet]').forEach((b) => b.setAttribute('aria-pressed', String(pick.bet) === b.dataset.bet));
    if ($('#who')) $('#who').hidden = !pick.w.length;
    $('#send').textContent = pick.w.length || pick.mole || pick.bet !== null ? 'Tipp abgeben' : 'Ohne Tipp weiter';
  };
  $('.guess').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.w) pick.w = pick.w.includes(b.dataset.w) ? pick.w.filter((x) => x !== b.dataset.w) : [...pick.w, b.dataset.w].slice(-g.max);
    if (b.dataset.face) pick[b.dataset.face] = pick[b.dataset.face] === b.dataset.id ? null : b.dataset.id;
    if (b.dataset.bet) pick.bet = b.dataset.bet === 'true';
    tone(520, 0.05, { type: 'triangle', vol: 0.06 }); upd();
  });
  $('#send').addEventListener('click', () => act('guess', { picks: pick.w.map((w) => ({ w, who: pick.who })), mole: pick.mole, bet: pick.bet }));
  upd();
}

// ---------- Auflösung ----------
function revealScreen(S) {
  const r = S.reveal, x = r.cur;
  if (!x) return bothChats(S);
  const next = actions(flyBar(S) + btnNext(r.step + 1 < r.total ? 'Nächster Fluch' : 'Beide Chats zeigen'));
  if (x.kind === 'victim') return `<div class="stage big" id="stage"><h1>Alle Flüche gingen auf</h1><div class="unmask">${av(by(x.v), 'xl')}<strong>${nm(x.v)}</strong></div>
    <p class="after">${nm(x.v)} dachte, es trifft ${nm(x.decoy)}.${x.bait.length ? ` Extra dafür erfunden: ${x.bait.map((b) => err(b.o, b.r)).join(', ')}.` : ''} ${x.caught ? 'Und hat trotzdem etwas gemerkt.' : `Gemerkt hat ${nm(x.v)} nichts.`}</p></div>${next}`;
  if (x.kind === 'mole') {
    const right = x.votes.filter((v) => v.to === x.v).map((v) => nm(v.id));
    return `<div class="stage big" id="stage"><h1>Nie verflucht war</h1><div class="unmask">${av(by(x.v), 'xl')}<strong>${nm(x.v)}</strong></div><p class="after">${right.length ? `Durchschaut von ${list(right)}.` : 'Niemand hat es durchschaut.'}</p></div>${next}`;
  }
  const w = by(x.v);
  const len = (t) => Math.max(...t.split(/\s+/).map((z) => z.length)), full = x.parts.map((p) => p.s || p.t).join('');
  return `<div class="stage" id="stage" style="--len:${Math.max(...x.parts.flatMap((p) => [len(p.t), len(p.s || '')]))};--rl:${Math.max(6, x.r.length)}"><p class="cap"><span class="c1">${x.made ? `${nm(x.v)} hat dieses Wort nie geschrieben. So hätte es ausgesehen:` : `Das hat ${nm(x.v)} geschrieben`}</span><span class="c2">Das haben alle anderen gelesen</span></p>
    <div class="shout ${full.length > 90 ? 'long' : ''}">${av(w)}<div class="bubble">${x.parts.map((p) => (p.s ? `<span class="morph"><span class="mo">${esc(p.t)}</span><span class="mr">${esc(p.s)}</span></span>` : esc(p.t))).join('')}</div></div>
    <div class="flip" aria-hidden="true"><div class="bar"><span>„${esc(x.o)}“</span><span class="hit">${esc(x.r)}</span><span>${esc(x.r)}!</span></div><p class="boom"><s>${esc(x.o)}</s><strong>${esc(x.r)}</strong></p></div>
    ${x.reply ? `<div class="answer"><div class="shout r">${av(by(x.reply.id))}<div class="bubble">${wrote(x.reply.parts)}</div></div><p>${nm(x.v)} las dabei: ${x.reply.parts.map((p) => (p.s ? `<b>${esc(p.s)}</b>` : esc(p.t))).join('')}</p></div>` : ''}
    <p class="verdict">${x.by ? `${nm(x.by)} hat ${nm(x.v)} verflucht. ` : ''}${x.found ? `<b class="good">${nm(x.v)} hat es gemerkt${x.whoOk ? ' und wusste, wer es war' : ''}.</b>` : `<b>${nm(x.v)} hat nichts gemerkt.</b>`}${x.hits > 1 ? ` Das Wort fiel ${x.hits}-mal.` : ''}</p></div>${next}`;
}
// Reaktionen, die bei allen über den Bildschirm fliegen. Die Ebene liegt fest über der Seite und schneidet ab, was hinausragt.
const flyBar = (S) => (S.you.role === 'tv' ? '' : `<div class="flybar" role="group" aria-label="Reagieren, alle sehen es">${S.flies.map((e) => `<button type="button" data-fly="${e}" aria-label="${e} an alle">${e}</button>`).join('')}</div>`);
let popAt = 0;
function fly(m) {
  if (P.S?.phase !== 'reveal') return;
  let sky = $('#sky'); if (!sky) { sky = document.createElement('div'); sky.id = 'sky'; sky.setAttribute('aria-hidden', 'true'); document.body.appendChild(sky); }
  if (sky.childElementCount > 36) sky.firstElementChild.remove();
  const el = document.createElement('span'), who = m.id && P.S.players.find((p) => p.id === m.id), rnd = (a, b) => a + Math.random() * (b - a);
  el.innerHTML = `${esc(m.e)}${who ? `<small>${esc(who.name)}</small>` : ''}`;
  const at = Math.random() < 0.5 ? rnd(1, 20) : rnd(72, 88); // an den Rändern, damit das Wort lesbar bleibt
  el.style.cssText = `left:${at.toFixed(1)}%;--x:${rnd(-26, 26).toFixed(0)}px;--turn:${rnd(-28, 28).toFixed(0)}deg;--size:${rnd(30, 46).toFixed(0)}px;--t:${rnd(2, 2.9).toFixed(2)}s`;
  if (reduceMotion) { el.style.bottom = `${rnd(26, 60).toFixed(0)}%`; setTimeout(() => el.remove(), 1400); } else el.addEventListener('animationend', () => el.remove());
  sky.appendChild(el);
  if (Date.now() - popAt > 90) { popAt = Date.now(); tone(rnd(520, 900), 0.07, { type: 'triangle', vol: 0.05, slide: 1.5 }); }
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-fly]'); if (b) act('fly', { e: b.dataset.fly }); });
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} und ${a.at(-1)}` : a[0] || '');
function revealMount(S) {
  const st = $('#stage'); if (!st) return bothMount(S);
  if (reduceMotion) { st.classList.add('s1', 's2', 's3', 's4', 's5'); document.body.classList.add('cursed'); return; }
  const go = (ms, c, fn) => later(ms, () => { st.classList.add(c); fn?.(); });
  if (st.classList.contains('big')) { for (let i = 0; i < 6; i++) tone(180 + i * 30, 0.08, { type: 'square', vol: 0.04, delay: i * 0.18 }); go(1300, 's3', () => { hit(); }); go(2300, 's5'); return; }
  go(900, 's1', () => tone(220, 0.25, { type: 'sawtooth', vol: 0.05, slide: 1.5 }));
  go(1600, 's2', () => { tone(620, 0.06, { type: 'triangle', vol: 0.08 }); tone(140, 0.95, { type: 'sawtooth', vol: 0.05, slide: 5 }); noise(0.9, 0.03); }); // Anlauf
  go(2550, 's3', hit);
  go(3900, 's4', () => $('.answer') && tone(440, 0.08, { vol: 0.08, slide: 1.3 }));
  go(4900, 's5', () => (S.reveal.cur.found ? [660, 880].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.1, delay: i * 0.1 })) : [330, 262].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.1, delay: i * 0.15 }))));
}
const hit = () => { document.body.classList.add('cursed'); noise(0.22, 0.32); tone(170, 0.5, { type: 'sawtooth', vol: 0.18, slide: 0.35 }); tone(75, 0.8, { vol: 0.3, slide: 0.5 }); [392, 466, 554].forEach((f) => tone(f, 0.5, { type: 'square', vol: 0.03, slide: 0.94, delay: 0.05 })); vibrate([50, 30, 110]); };

let onlyHits = true;
function bothChats(S) {
  const r = S.reveal, tv = S.you.role === 'tv', hits = r.msgs.filter((m) => m.parts.some((p) => p.s)).length, all = [...r.all, ...r.more].filter((x) => x.kind === 'curse');
  // Kompakt: je Fluch nur die ersten Stellen, zusammen etwa acht. Der Rest erscheint mit dem ganzen Chat.
  const per = Math.max(1, Math.floor(8 / Math.max(1, new Set(r.msgs.flatMap((m) => m.parts.filter((p) => p.s).map((p) => m.id + p.s))).size))), count = {};
  const keep = r.msgs.map((m) => m.parts.filter((p) => p.s).map((p) => (count[m.id + p.s] = (count[m.id + p.s] || 0) + 1)).some((k) => k <= per));
  const rows = r.msgs.map((m, i) => `<li class="${m.parts.some((p) => p.s) ? 'hit' : ''} ${keep[i] ? '' : 'far'}"><p><span class="who">${av(by(m.id))}${nm(m.id)}</span>${wrote(m.parts)}</p><p>${read(m.parts)}</p></li>`);
  const shown = tv ? rows.filter((_, i) => keep[i]).slice(0, all.length > 6 ? 4 : all.length > 3 ? 5 : 7) : rows;
  return `<div class="both"><h1>Zwei Chats, eine Unterhaltung</h1>
    ${r.hidden ? `<p class="note strong">${r.hidden === 1 ? 'Ein Fluch ist' : `${r.hidden} Flüche sind`} noch unentdeckt und ${r.hidden === 1 ? 'wirkt' : 'wirken'} weiter.</p>` : ''}${r.sticky ? '<p class="note strong">Wer seinen Fluch nicht erkannt hat, behält ihn auch in der nächsten Runde.</p>' : ''}
    ${rows.length && !tv && hits ? '<label class="p-check"><input type="checkbox" id="only"> Nur die verfluchten Stellen</label>' : ''}
    ${rows.length ? `<div class="duo"><div class="duo-h"><b>Geschrieben</b><b>Gelesen</b></div><ol id="duo" class="${hits ? 'only' : ''}">${shown.join('')}</ol>${hits ? '' : '<p class="note">Kein verfluchtes Wort ist gefallen.</p>'}</div>` : '<p class="note">Niemand hat etwas geschrieben.</p>'}
    ${all.length ? `<h2>Alle Flüche</h2><ul class="laid">${all.map((x) => `<li>${err(x.o, x.r)}<small>${x.by ? `${nm(x.by)} auf ` : ''}${nm(x.v)}, ${x.hits ? `${x.hits}-mal gefallen` : 'nie gefallen'}, ${x.found ? 'erkannt' : 'nicht erkannt'}</small></li>`).join('')}</ul>` : ''}</div>${actions(flyBar(S) + (btnNext('Weiter') || `<p>${esc(S.hostName || 'Der Host')} macht weiter, sobald alle gelesen haben.</p>`))}`;
}
function bothMount() {
  const c = $('#only'), d = $('#duo'); if (!c) return;
  const upd = () => d.classList.toggle('only', c.checked);
  c.checked = onlyHits; upd(); c.addEventListener('change', () => { onlyHits = c.checked; upd(); });
}

// ---------- Abstimmung ----------
// Der gewertete Satz steht groß in seiner Sprechblase, alles andere klein darum herum
const scene = (lines) => `<ol class="scene">${lines.map((l) => { const p = by(l.id); return `<li class="${l.main ? 'top' : ''}">${l.main ? av(p) : ''}<p><b>${nm(l.id)}</b> ${read(l.parts)}</p></li>`; }).join('')}</ol>`;
function voteScreen(S) {
  const v = S.vote;
  return `<div class="votes n${v.moments.length}"><h1>Was war der beste Moment?</h1><div class="moments">${v.moments.map((m) => `<button type="button" class="moment" data-k="${m.k}" ${!v.can || isMe(m.id) ? 'disabled' : ''} aria-pressed="${v.mine === m.k}">${scene(m.lines)}<small class="prize">${isMe(m.id) ? 'Dein Satz. Hier dürfen nur die anderen stimmen.' : `100 Punkte für <b>${nm(m.id)}</b>`}</small></button>`).join('')}</div>
    <div data-done></div></div>${actions(btnNext('Nicht mehr warten'))}`;
}

// ---------- Punkte ----------
function scoreScreen(S) {
  const { gains, winner, last } = S.score, sum = (id) => (gains[id] || []).reduce((n, x) => n + x.p, 0);
  return `<div class="cols score"><div>${winner ? `<h1>Bester Moment: ${nm(winner.id)}</h1><div class="moment win">${scene(winner.lines)}</div>` : '<h1>Punktestand</h1>'}</div>
    <ol class="table">${[...S.players].sort((a, b) => b.score - a.score).map((p) => `<li class="${isMe(p.id) ? 'me' : ''}">${av(p)}<div><b>${esc(p.name)}</b>${(gains[p.id] || []).map((x) => `<small>${esc(x.l)} +${x.p}</small>`).join('') || '<small>Diese Runde keine Punkte</small>'}</div><span><b>${p.score}</b>${sum(p.id) ? `<small>+${sum(p.id)}</small>` : ''}</span></li>`).join('')}</ol></div>
    ${actions(S.you.isHost ? `<button class="p-btn" data-p="next">${last ? 'Zum Ende' : 'Nächste Runde'}</button>` : `<p>${last ? 'Gleich kommt die Siegerehrung.' : 'Gleich beginnt die nächste Runde.'}</p>`)}`;
}

// ---------- Ende ----------
function endScreen(S) {
  const best = S.best[0], top = S.ranking.filter((r) => r.place === 1).map((r) => nm(r.id));
  return `<div class="cols end"><div><h1>${top.length > 1 ? `${list(top)} gewinnen` : `${top[0]} gewinnt`}</h1>
    <ol class="table">${S.ranking.map((r) => `<li class="${isMe(r.id) ? 'me' : ''}"><i>${r.place}</i>${av(by(r.id))}<div><b>${nm(r.id)}</b><small><strong>${esc(r.title.t)}</strong> ${esc(r.title.why)}</small></div><span><b>${r.score}</b></span></li>`).join('')}</ol></div>
    <div>${best ? `<h2>Der beste Chat des Abends</h2><canvas id="card" role="img" aria-label="Bild des besten Chats"></canvas><div class="p-row"><button class="p-btn alt" id="share">Bild teilen</button><button class="p-btn ghost" id="save">Speichern</button></div>` : ''}
    <details class="p-howto"><summary>Alle Flüche des Spiels</summary><ul class="laid">${S.log.map((c) => `<li>${err(c.o, c.r)}<small>Runde ${c.round}, ${c.by ? `${nm(c.by)} auf ` : ''}${nm(c.v)}, ${c.found ? 'erkannt' : 'nicht erkannt'}</small></li>`).join('')}</ul></details></div></div>
    ${actions(S.you.isHost ? '<button class="p-btn" data-p="again">Nochmal spielen</button>' : `<p>${esc(S.hostName || 'Der Host')} kann eine neue Partie starten.</p>`)}`;
}
async function endMount(S) {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.1, delay: i * 0.12 }));
  const c = $('#card'); if (!c) return;
  try { await Promise.race([Promise.all(['700 40px "Atkinson Hyperlegible Next"', '400 40px "Atkinson Hyperlegible Next"'].map((f) => document.fonts.load(f))), wait(2000)]); } catch { /* Ersatzschrift */ }
  if (!c.isConnected) return;
  drawCard(c, S);
  const blob = () => new Promise((r) => c.toBlob(r, 'image/png'));
  const save = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await blob()); a.download = 'autokorrektur.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('#save').onclick = async () => { await save(); toast('Bild gespeichert'); };
  $('#share').onclick = async () => {
    const f = new File([await blob()], 'autokorrektur.png', { type: 'image/png' });
    if (!navigator.canShare?.({ files: [f] })) { await save(); return toast('Teilen geht hier nicht. Das Bild ist gespeichert.'); }
    try { await navigator.share({ files: [f], title: 'Autokorrektur' }); } catch { /* abgebrochen */ }
  };
}
function drawCard(c, S) {
  const W = 1080, FONT = '"Atkinson Hyperlegible Next", system-ui, sans-serif', x = c.getContext('2d'), best = S.best[0], M = 64;
  // Zeilen aus Stücken umbrechen, damit das falsche Wort seine Kringel behält
  const layout = (parts, key, max, size) => {
    x.font = `500 ${size}px ${FONT}`;
    const words = parts.flatMap((p) => { const t = p.s ? (key === 's' ? p.s : p.t) : p.t; return p.s ? [{ t, e: true }] : (t.match(/\s+|\S{1,26}/g) || []).map((y) => ({ t: y })); });
    const lines = [[]]; let w = 0;
    for (const z of words) { const m = x.measureText(z.t).width; if (w + m > max && w && z.t.trim()) { lines.push([]); w = 0; } if (!w && !z.t.trim()) continue; lines.at(-1).push({ ...z, m }); w += m; }
    return lines.filter((l) => l.length);
  };
  const main = best.lines.findIndex((l) => l.main), rows = best.lines.slice(Math.max(0, Math.min(main, best.lines.length - 4)), Math.max(0, Math.min(main, best.lines.length - 4)) + 4).map((l) => {
    const p = by(l.id), hitP = l.parts.some((q) => q.s), a = layout(l.parts, 's', 700, 44), b = hitP ? layout([{ t: `${p.name} schrieb: „` }, ...l.parts, { t: '“' }], 't', 800, 32) : [];
    return { l, p, hitP, a, b, h: 52 + a.length * 56 + 44 + (b.length ? 20 + b.length * 42 : 0) + 34 };
  });
  const H = Math.max(1080, 330 + rows.reduce((n, r) => n + r.h, 0) + 110);
  c.width = W; c.height = H;
  x.fillStyle = '#C6CCD8'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'alphabetic'; x.fillStyle = '#1B2333'; x.font = `800 92px ${FONT}`; x.fillText('Autokorrektur', M, 142);
  const squig = (x0, x1, y, h = 5) => { x.strokeStyle = '#D3152E'; x.lineWidth = h; x.lineJoin = 'round'; x.beginPath(); for (let i = 0, px = x0; px <= x1; px += 8, i++) x[i ? 'lineTo' : 'moveTo'](px, y + (i % 2 ? 6 : 0)); x.stroke(); };
  squig(M, M + x.measureText('Autokorrektur').width, 160, 7);
  x.font = `500 38px ${FONT}`; x.fillText(`${best.scen}. Das haben alle gelesen:`, M, 246);
  let y = 330;
  const text = (lines, lx, ly, lh, size, col) => lines.forEach((ln, i) => { let px = lx; for (const z of ln) { x.font = `${z.e ? 700 : 500} ${size}px ${FONT}`; x.fillStyle = col; x.fillText(z.t, px, ly + i * lh); const mw = x.measureText(z.t).width; if (z.e && size > 40) squig(px, px + mw, ly + i * lh + 9); px += mw; } });
  for (const r of rows) {
    x.fillStyle = r.p.color; x.beginPath(); x.roundRect(M, y - 38, 84, 84, 24); x.fill();
    x.font = '50px sans-serif'; x.textAlign = 'center'; x.fillStyle = '#000'; x.fillText(r.p.avatar, M + 42, y + 22); x.textAlign = 'left';
    x.font = `700 32px ${FONT}`; x.fillStyle = '#1B2333'; x.fillText(r.p.name, M + 108, y - 8);
    const w = Math.max(...r.a.map((ln) => ln.reduce((n, z) => n + z.m * (z.e ? 1.08 : 1), 0))) + 64, bh = r.a.length * 56 + 40;
    x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(M + 108, y + 14, w, bh, [8, 36, 36, 36]); x.fill();
    text(r.a, M + 140, y + 76, 56, 44, '#1B2333');
    if (r.b.length) { x.font = `500 32px ${FONT}`; text(r.b, M + 116, y + 14 + bh + 46, 42, 32, '#3C465A'); }
    y += r.h;
  }
  x.font = `700 34px ${FONT}`; x.fillStyle = '#1B2333'; x.fillText(location.host, M, H - 56);
}

// ---------- Zusammenbau ----------
const TITLE = { curse: 'Fluch wählen', brief: 'Eure Rollen', chat: 'Gruppenchat', guess: 'Raten', reveal: 'Auflösung', vote: 'Abstimmung', score: 'Punktestand', end: 'Ende' };
const SCREENS = { curse: curseScreen, brief: briefScreen, chat: chatScreen, guess: guessScreen, reveal: revealScreen, vote: voteScreen, score: scoreScreen, end: endScreen };
const P = createParty({
  game: 'autokorrektur', path: '/autokorrektur/', title: 'Autokorrektur', hero, heroReady, lobby, lobbyLive, howto: HOWTO,
  screen: (S) => SCREENS[S.phase](S),
  key: (S) => { const me = S.players.find((p) => p.id === S.you.id); switch (S.phase) { case 'curse': return !!S.curse?.done; case 'brief': return !!me?.done; case 'guess': return !!S.guess?.sent; case 'reveal': return S.reveal.step; case 'vote': return S.vote.mine; default: return ''; } },
  mount(S) {
    if (S.phase !== 'reveal') $('#sky')?.remove();
    if (S.phase === 'curse') curseMount(S);
    if (S.phase === 'brief') $('#ready')?.addEventListener('click', () => act('ready'));
    if (S.phase === 'chat') chatMount(S);
    if (S.phase === 'guess') { if (out.length) { out = []; toast('Der Chat ist zu. Deine letzte Nachricht kam nicht mehr an.'); } guessMount(S); }
    if (S.phase === 'reveal') revealMount(S);
    if (S.phase === 'vote') $('.moments').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) act('vote', { k: Number(b.dataset.k) }); });
    if (S.phase === 'end') endMount(S);
    if (S.phase === 'lobby') $('.p-game')?.addEventListener('click', (e) => { const b = e.target.closest('[data-set]'); if (!b) return; const v = b.dataset.v; P.send({ t: 'settings', patch: { [b.dataset.set]: b.dataset.set === 'mode' ? v : JSON.parse(v) } }); });
  },
  live(S) {
    if (S.phase === 'chat') chatLive(S);
    if (S.phase === 'brief') { drawCrew(S); drawReady(S); }
    const d = $('[data-done]'); if (d) { const html = doneList(S); if (d.dataset.html !== html) { d.innerHTML = html; d.dataset.html = html; } }
    if (S.claims && box) { const last = S.claims.list.at(-1), n = S.claims.list.length; if (box.claimed && n !== box.claimN) { box.claimed = false; if (last?.ok) { toast(`Treffer: Aus „${last.w}“ wurde „${last.r}“`); tone(880, 0.2, { type: 'triangle', vol: 0.12 }); } else if (last) { toast(`„${last.w}“ war es nicht`); tone(180, 0.25, { type: 'sawtooth', vol: 0.08 }); } } box.claimN = n; }
  },
  message(m) {
    if (m.type === 'fly') fly(m);
    if (m.type === 'typing') { typing.set(m.id, Date.now() + 3200); if (P.S?.phase === 'chat') drawTyping(); }
    if (m.type === 'slow') { const x = out.find((y) => y.cid === m.cid); if (m.full) { out = out.filter((y) => y.cid !== m.cid); drawMsgs(P.S); toast('Der Chat ist voll.'); } else if (x) { x.at = Date.now() - 1000; toast('Langsam, deine Nachricht kommt gleich an.'); } }
  },
  status: (S) => [TITLE[S.phase], S.phase === 'end' ? S.modeName : `Runde ${S.round} von ${S.settings.rounds}, ${S.modeName}`],
  teardown() { life++; keepDraft(); document.body.classList.remove('cursed'); $$('dialog[open]').forEach((d) => d.close()); },
});
P.expect = () => ({ phase: P.S.phase, round: P.S.round, step: P.S.reveal?.step });

// iPhone: die Tastatur verkleinert dvh nicht, darum die sichtbare Höhe selbst setzen
const vv = window.visualViewport;
const fit = () => { document.documentElement.style.setProperty('--vh', `${Math.round(vv.height)}px`); if (document.body.dataset.phase === 'chat') { scrollTo(0, 0); if (box?.atEnd) toEnd(); } };
if (vv) { vv.addEventListener('resize', fit); fit(); }
document.addEventListener('keydown', (e) => {
  if (P.S?.phase !== 'chat') return;
  if (e.key === 'Escape') { if ($('.side.open')) openSide(null); openTools(null); }
  const d = $('#draft'); // am PC einfach lostippen
  if (d && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && !document.activeElement.closest('input, textarea, dialog')) d.focus();
});
