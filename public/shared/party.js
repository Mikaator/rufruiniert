// Gemeinsamer Client für Autokorrektur und Opas PC: Beitreten, Verbindung, Lobby, Timer, Ton.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const VERSION = document.documentElement.dataset.version;
export const store = {
  get(k, s = localStorage) { try { return s.getItem(k); } catch { return null; } },
  set(k, v, s = localStorage) { try { s.setItem(k, v); } catch { /* privat */ } },
  del(k, s = localStorage) { try { s.removeItem(k); } catch { /* privat */ } },
};
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
export const myId = store.get('rr-id') || (() => { const id = newId(); store.set('rr-id', id); return id; })();
export const vibrate = (p) => { try { navigator.vibrate?.(p); } catch { /* egal */ } };

export function toast(text) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'alert'); document.body.appendChild(t); }
  t.textContent = text; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}
export const av = (p, cls = '') => `<span class="p-av ${cls}" style="--c:${esc(p.color)}" aria-hidden="true">${esc(p.avatar)}</span>`;

// ---------- Ton (synthetisiert) ----------
let actx = null;
let muted = store.get('rr-mute') === '1';
export const isMuted = () => muted;
export function audio() {
  if (muted) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  actx ||= new AC();
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
export function tone(freq, dur, { type = 'sine', vol = 0.12, slide = 0, delay = 0 } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
export function noise(dur, vol = 0.2, delay = 0) {
  const a = audio(); if (!a) return;
  const b = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.value = vol;
  s.connect(g).connect(a.destination); s.start(a.currentTime + delay);
}
document.addEventListener('pointerdown', () => audio(), { once: true });

/*
 * createParty({
 *   game: 'autokorrektur', path: '/autokorrektur/', title: 'Autokorrektur',
 *   hero()        HTML über dem Beitrittsformular der Startseite des Spiels
 *   heroReady()   optional, nach dem Einsetzen
 *   lobby(S)      HTML der spieleigenen Einstellungen in der Lobby (für alle sichtbar, nur Host darf ändern)
 *   lobbyLive(S)  optional, bei jedem Stand in der Lobby (Einstellungen ohne Neuaufbau nachziehen)
 *   howto         HTML mit <li>…</li>
 *   screen(S)     HTML für alle Phasen außer der Lobby (ohne Kopfzeile)
 *   key(S)        String; nur wenn er sich ändert, wird der Bildschirm neu aufgebaut
 *   mount(S)      nach einem Neuaufbau (Listener setzen)
 *   live(S)       bei jedem Stand, ohne Neuaufbau
 *   message(msg)  flüchtige Server-Nachrichten (emit)
 *   status(S)     Text für die Kopfzeile: [fett, klein]
 *   teardown()    optional, vor jedem Neuaufbau und beim Verlassen
 * })
 * Rückgabe: { S, send, expect, now, timeLeft, rerender }
 */
export function createParty(o) {
  const app = $('#app');
  const P = { S: null, send, expect: () => ({ phase: P.S.phase, round: P.S.round }), now: () => Date.now() + offset, timeLeft: () => (P.S?.deadline ? P.S.deadline - P.now() : Infinity), rerender() { key = ''; render(); }, leave };
  let ws = null, session = null, offset = 0, key = '', retry = 0, ping = null, fatal = false, lock = null, total = 0, lastDeadline = 0;
  const sessKey = `rr-session-${o.game}`;
  document.body.insertAdjacentHTML('beforeend', '<div id="netbar" role="status" hidden>Verbindung wird wiederhergestellt …</div>');

  function send(msg) { if (ws?.readyState === 1) { ws.send(JSON.stringify(msg)); return true; } return false; }

  function connect() {
    if (!session) return;
    fatal = false;
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${session.code}`);
    ws.onopen = () => {
      retry = 0; $('#netbar').hidden = true;
      if (session.tv) send({ t: 'hello', id: tvId(), tv: true });
      else { send({ t: 'hello', id: myId, name: session.name, audience: session.audience }); store.set(sessKey, JSON.stringify({ ...session, at: Date.now() })); }
      awake();
      clearInterval(ping); ping = setInterval(() => send({ t: 'ping' }), 20000);
    };
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.type === 'state') {
        if (m.state.game !== o.game) { location.replace(`/?r=${session.code}`); return; } // Code gehört zu einem anderen Spiel
        P.S = m.state; offset = m.state.serverNow - Date.now();
        if (parseFloat(P.S.version) > parseFloat(VERSION) && ['lobby', 'end'].includes(P.S.phase) && store.get('rr-upd', sessionStorage) !== P.S.version) {
          store.set('rr-upd', P.S.version, sessionStorage); location.reload(); return;
        }
        render();
      } else if (m.type === 'error') {
        if (m.fatal) { fatal = true; leave(); }
        toast(m.msg);
      } else if (m.type === 'info') toast(m.msg);
      else if (m.type !== 'pong') o.message?.(m);
    };
    ws.onclose = () => {
      clearInterval(ping);
      if (!session || fatal) return;
      $('#netbar').hidden = false;
      setTimeout(() => { if (session && (!ws || ws.readyState === 3)) connect(); }, Math.min(8000, 400 * 2 ** retry++));
    };
  }
  const tvId = () => store.get('rr-tv', sessionStorage) || (() => { const id = `tv-${newId()}`; store.set('rr-tv', id, sessionStorage); return id; })();
  async function awake() {
    try { if (session && !lock && 'wakeLock' in navigator && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch { /* nicht unterstützt */ }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (session && (!ws || ws.readyState === 3)) connect();
    awake();
  });

  function start(code, name, audience, tv = false) {
    session = { code: code.toUpperCase(), name, audience, tv };
    if (tv) document.body.classList.add('tv');
    else { store.set('rr-name', name); history.replaceState(null, '', `${o.path}?r=${session.code}`); }
    app.innerHTML = `<div class="p-wait"><h1>Verbinde mit ${esc(session.code)} …</h1></div>`;
    connect();
  }
  function leave() {
    session = null; P.S = null; key = '';
    store.del(sessKey);
    if (ws) { ws.onclose = null; try { ws.close(); } catch { /* egal */ } ws = null; }
    $('#netbar').hidden = true;
    lock?.release().catch(() => {}); lock = null;
    o.teardown?.();
    delete document.body.dataset.phase;
    history.replaceState(null, '', o.path);
    home('');
  }

  // ---------- Startseite des Spiels ----------
  function home(code = '') {
    code = code.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    const joining = code.length === 4;
    app.innerHTML = `<div class="p-home">
      <nav><a href="/">Alle Spiele</a></nav>
      ${o.hero()}
      <form class="p-form" autocomplete="off">
        <label for="p-name">Dein Name</label>
        <input class="p-input" id="p-name" maxlength="16" value="${esc(store.get('rr-name') || '')}" placeholder="z. B. Amelie" required>
        ${joining ? `<button class="p-btn" type="submit" data-mode="join">Raum ${esc(code)} beitreten</button>
          <button class="p-btn ghost" type="button" id="p-other">Anderen Code eingeben</button>`
        : `<button class="p-btn" type="submit" data-mode="create">Neuen Raum erstellen</button>
          <label for="p-code">Oder Raumcode eingeben</label>
          <div class="p-row"><input class="p-input code" id="p-code" maxlength="4" autocapitalize="characters" placeholder="ABCD"><button class="p-btn alt" type="button" id="p-join">Beitreten</button></div>`}
        <label class="p-check"><input type="checkbox" id="p-aud"> Nur zuschauen</label>
      </form>
      <details class="p-howto"><summary>So wird gespielt</summary><ol>${o.howto}</ol></details>
      <p class="p-version">Version ${VERSION}</p></div>`;
    o.heroReady?.();
    const name = () => { const n = $('#p-name').value.trim(); if (!n) { toast('Gib dir zuerst einen Namen.'); $('#p-name').focus(); } return n; };
    const join = (c) => {
      const n = name(); if (!n) return;
      if (!/^[A-Z]{4}$/.test(c)) { toast('Der Raumcode hat vier Buchstaben.'); $('#p-code')?.focus(); return; }
      start(c, n, $('#p-aud').checked);
    };
    $('.p-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (joining) return join(code);
      const n = name(); if (!n) return;
      const b = $('[data-mode=create]'); b.disabled = true;
      try {
        const r = await fetch(`/api/create?game=${o.game}`, { method: 'POST' }).then((x) => x.json());
        if (!r.code) throw new Error(r.error);
        start(r.code, n, false);
      } catch (err) { toast(err.message || 'Der Raum konnte nicht erstellt werden. Prüf deine Verbindung.'); b.disabled = false; }
    });
    const c = $('#p-code');
    c?.addEventListener('input', () => { c.value = c.value.toUpperCase().replace(/[^A-Z]/g, ''); });
    c?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); join(c.value); } });
    $('#p-join')?.addEventListener('click', () => join(c.value));
    $('#p-other')?.addEventListener('click', () => { history.replaceState(null, '', o.path); home(''); });
  }

  // ---------- Lobby ----------
  function lobby(S) {
    const host = S.you.isHost, tv = S.you.role === 'tv';
    return `<div class="p-lobby">
      <section class="p-join"><div class="p-qr" id="p-qr" role="img" aria-label="QR-Code zum Beitreten"></div>
        <div><span>Raumcode</span><strong class="p-code">${esc(S.code)}</strong>${tv ? '' : '<button class="p-btn small" data-p="share">Einladung teilen</button>'}${host ? '<button class="p-btn small ghost" data-p="tv">Auf TV zeigen</button>' : ''}</div>
        <p>QR-Code scannen oder auf <b>${esc(location.host)}</b> den Code eingeben.</p></section>
      <section class="p-people"><h2 id="p-count"></h2><ul class="p-roster" id="p-roster"></ul>
        ${S.you.role === 'player' ? `<p class="p-small">Tipp auf dich, um Tier und Farbe zu ändern.${host ? ' Tipp zweimal auf jemand anderen, um ihn zu entfernen.' : ''}</p>` : ''}</section>
      ${tv ? '' : `<section class="p-game">${o.lobby(S)}</section>
      <details class="p-howto"><summary>So wird gespielt</summary><ol>${o.howto}</ol></details>
      <button class="p-btn ghost" data-p="${host ? 'close' : 'leave'}">${host ? 'Raum schließen' : 'Raum verlassen'}</button>`}
      <div class="p-actions">${host ? '<button class="p-btn" data-p="start" id="p-start"></button>' : `<p>${esc(S.hostName || 'Der Host')} startet das Spiel.</p>`}</div></div>`;
  }
  function lobbyLive(S) {
    const n = S.players.length, miss = Math.max(0, S.minPlayers - n);
    $('#p-count').textContent = `Spieler ${n}/${S.maxPlayers}${S.audienceCount ? `, dazu ${S.audienceCount} im Publikum` : ''}`;
    const html = S.players.map((p) => `<li><button class="p-chip ${p.connected ? '' : 'off'}" data-pid="${esc(p.id)}" ${p.id === S.you.id || S.you.isHost ? '' : 'disabled'}>${av(p)}<span>${esc(p.name)}</span><small>${!p.connected ? 'kurz weg' : p.id === S.hostId ? 'Host' : p.id === S.you.id ? 'Du' : ''}</small></button></li>`).join('');
    const list = $('#p-roster');
    if (list.dataset.html !== html) { list.innerHTML = html; list.dataset.html = html; }
    const b = $('#p-start');
    if (b) { b.disabled = !!miss; b.textContent = miss ? `Noch ${miss} Spieler ${miss === 1 ? 'fehlt' : 'fehlen'}` : 'Spiel starten'; }
    o.lobbyLive?.(S);
  }
  function qr() {
    const box = $('#p-qr'); if (!box) return;
    let tries = 0;
    const draw = () => {
      if (!box.isConnected) return;
      if (window.qrcode) { const q = window.qrcode(0, 'M'); q.addData(`${location.origin}/?r=${P.S.code}`); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
      else if (++tries < 20) setTimeout(draw, 300); else box.textContent = 'Nutzt den Code.';
    };
    draw();
  }
  function profile() {
    const S = P.S, mine = S.players.find((p) => p.id === S.you.id);
    if (!mine || !S.profileOptions) return;
    const d = document.createElement('dialog'); d.className = 'p-dialog';
    d.innerHTML = `<h2>Dein Profil</h2><div class="p-emos">${S.profileOptions.avatars.map((a) => `<button data-a="${a}" aria-pressed="${a === mine.avatar}">${a}</button>`).join('')}</div>
      <div class="p-cols">${S.profileOptions.colors.map((c) => `<button data-c="${c}" style="--c:${c}" aria-label="Farbe ${c}" aria-pressed="${c === mine.color}"></button>`).join('')}</div><button class="p-btn" data-x>Fertig</button>`;
    d.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (e.target === d || b?.hasAttribute('data-x')) return d.close();
      if (!b) return;
      send({ t: 'profile', avatar: b.dataset.a, color: b.dataset.c });
      $$('button', b.parentElement).forEach((x) => x.setAttribute('aria-pressed', x === b));
    });
    d.addEventListener('close', () => d.remove());
    document.body.appendChild(d); d.showModal();
  }

  // ---------- Rendern ----------
  function top(S) {
    const [a, b] = S.phase === 'lobby' ? [o.title, S.you.isHost ? 'Du bist Host' : 'Lobby'] : (o.status?.(S) || [o.title, '']);
    return `<header class="p-top"><button class="p-chipcode" data-p="share" aria-label="Raum ${esc(S.code)} teilen">${esc(S.code)}</button>
      <div class="p-where"><b>${esc(a)}</b><span>${esc(b)}</span></div>
      <button class="p-mute" data-p="mute" aria-label="${muted ? 'Ton einschalten' : 'Ton ausschalten'}">${muted ? '🔇' : '🔊'}</button>
      <div class="p-timer" id="p-timer" role="timer" hidden><span></span></div></header>`;
  }
  function render() {
    const S = P.S;
    if (!S || !S.you.role) return;
    document.body.dataset.phase = S.phase;
    const k = `${S.phase}|${S.round}|${S.you.role}|${S.you.isHost}|${S.phase === 'lobby' ? '' : o.key?.(S) ?? ''}`;
    if (k !== key) {
      const same = key.split('|', 2).join() === k.split('|', 2).join(), y = scrollY;
      key = k;
      o.teardown?.();
      app.innerHTML = `${top(S)}<div class="p-body">${S.phase === 'lobby' ? lobby(S) : o.screen(S)}</div>`;
      scrollTo(0, same ? y : 0);
      if (S.phase === 'lobby') qr();
      o.mount?.(S);
    }
    if (S.deadline !== lastDeadline) { lastDeadline = S.deadline; total = S.deadline ? Math.max(1000, S.deadline - P.now()) : 0; }
    if (S.phase === 'lobby') lobbyLive(S);
    o.live?.(S);
    tick();
  }
  function tick() {
    const el = $('#p-timer'); if (!el) return;
    el.hidden = !P.S?.deadline;
    if (el.hidden) return;
    const left = Math.max(0, P.timeLeft()), secs = Math.ceil(left / 1000);
    el.style.setProperty('--p', Math.min(1, left / total).toFixed(3));
    el.firstElementChild.textContent = secs >= 100 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : secs;
    el.classList.toggle('urgent', left < 10000);
  }
  setInterval(tick, 250);

  let armed = null;
  const arm = (el, fn, text) => {
    if (armed === el) { armed = null; return fn(); }
    armed = el; el.classList.add('armed'); const old = el.innerHTML; if (text) el.textContent = text;
    setTimeout(() => { if (armed === el) armed = null; if (el.isConnected) { el.classList.remove('armed'); if (text) el.innerHTML = old; } }, 2800);
  };
  app.addEventListener('click', async (e) => {
    const chip = e.target.closest('[data-pid]');
    if (chip && P.S?.phase === 'lobby') {
      if (chip.dataset.pid === P.S.you.id) profile();
      else if (P.S.you.isHost) arm(chip, () => send({ t: 'kick', playerId: chip.dataset.pid }), 'Entfernen?');
      return;
    }
    const b = e.target.closest('[data-p]'); if (!b) return;
    switch (b.dataset.p) {
      case 'start': send({ t: 'start' }); break;
      case 'next': send({ t: 'next', expect: P.expect() }); break;
      case 'again': send({ t: 'again' }); break;
      case 'leave': arm(b, leave, 'Wirklich verlassen? Nochmal tippen'); break;
      case 'close': arm(b, () => send({ t: 'close' }), 'Wirklich schließen? Nochmal tippen'); break;
      case 'mute': muted = !muted; store.set('rr-mute', muted ? '1' : '0'); b.textContent = muted ? '🔇' : '🔊'; b.setAttribute('aria-label', muted ? 'Ton einschalten' : 'Ton ausschalten'); break;
      case 'share': case 'tv': {
        const tv = b.dataset.p === 'tv', url = `${location.origin}/?${tv ? 'tv' : 'r'}=${P.S.code}`;
        try { if (navigator.share) await navigator.share({ title: o.title, text: tv ? 'Am TV oder Laptop öffnen' : `Spiel mit! Raumcode ${P.S.code}`, url }); else { await navigator.clipboard.writeText(url); toast(tv ? 'TV-Link kopiert' : 'Link kopiert'); } } catch { /* abgebrochen */ }
      }
    }
  });

  // ---------- Start ----------
  const q = new URLSearchParams(location.search), tv = q.get('tv'), code = (q.get('r') || '').toUpperCase();
  let saved = null;
  try { saved = JSON.parse(store.get(sessKey)); } catch { /* kaputt */ }
  // nach createParty() starten, damit das Spiel sein P schon hat
  queueMicrotask(() => {
    if (tv && /^[A-Za-z]{4}$/.test(tv)) start(tv, '', false, true);
    else if (saved && Date.now() - saved.at < 6 * 36e5 && (!code || code === saved.code)) start(saved.code, saved.name, saved.audience);
    else home(code);
  });
  return P;
}
// Fertig-Liste zum Warten
export const doneList = (S) => `<ul class="p-done">${S.players.map((p) => `<li class="${p.done ? 'done' : ''} ${p.connected ? '' : 'off'}">${av(p)}${esc(p.name)}</li>`).join('')}</ul>`;
export const hostNext = (S, label = 'Nicht mehr warten', cls = '') => (S.you.isHost ? `<div class="p-actions"><button class="p-btn ${cls}" data-p="next">${label}</button></div>` : '');
