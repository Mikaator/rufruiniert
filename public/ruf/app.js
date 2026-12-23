// Ruf Ruiniert – Handy-Client
const APP_VERSION = '3.1'; // muss mit src/version.js übereinstimmen
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {
  get(k, s = localStorage) { try { return s.getItem(k); } catch { return null; } },
  set(k, v, s = localStorage) { try { s.setItem(k, v); } catch { /* privat */ } },
  del(k, s = localStorage) { try { s.removeItem(k); } catch { /* privat */ } },
};
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
const myId = store.get('rr-id') || (() => { const id = newId(); store.set('rr-id', id); return id; })();

const app = $('#app');
const WS = window.__FakeWebSocket || WebSocket;

let S = null;              // letzter Spielstand vom Server
let session = null;        // { code, name, audience }
let ws = null;
let offset = 0;            // Serverzeit - lokale Zeit
let screenKey = '';
let retry = 0;
let pingTimer = null;
let fatal = false;
let lastRevealKey = '';

// ---------- Verbindung ----------
function newer(a, b) {
  const x = String(a || '').split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
function connect() {
  if (!session) return;
  fatal = false;
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WS(`${proto}://${location.host}/ws/${session.code}`);
  ws.onopen = () => {
    retry = 0;
    $('#netbar').hidden = true;
    if (session.tv) {
      send({ t: 'hello', id: tvId(), tv: true });
    } else {
      send({ t: 'hello', id: myId, name: session.name, audience: session.audience });
      store.set('rr-session', JSON.stringify({ ...session, at: Date.now() }));
    }
    keepAwake();
    clearInterval(pingTimer);
    pingTimer = setInterval(() => send({ t: 'ping' }), 20000);
  };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'state') {
      S = msg.state;
      offset = S.serverNow - Date.now();
      // Neue Version erst übernehmen, wenn gerade nicht gespielt wird (Lobby oder Spielende)
      // Nur wenn der Server wirklich neuer ist: Ein Raum von vor dem Update meldet noch die alte Version
      const nb = $('#newver');
      if (!newer(S.version, APP_VERSION)) {
        nb.hidden = true;
      } else if (['lobby', 'end'].includes(S.phase) && !window.__updating) {
        window.__updating = true;
        nb.hidden = false;
        // Nur einmal automatisch neu laden, damit es keine Endlosschleife gibt
        if (store.get('rr-upd', sessionStorage) !== S.version) {
          store.set('rr-upd', S.version, sessionStorage);
          nb.textContent = `Update auf Version ${S.version} …`;
          setTimeout(() => location.reload(), 1200);
        } else {
          nb.textContent = `Version ${S.version} ist da – tippen zum Neuladen`;
        }
      }
      render();
    } else if (msg.type === 'react') {
      floatReaction(msg.emoji, msg.color);
    } else if (msg.type === 'poke') {
      poked(msg.name);
    } else if (msg.type === 'info') {
      toast(msg.msg);
    } else if (msg.type === 'error') {
      toast(msg.msg);
      if (msg.fatal) { fatal = true; leave(msg.code === 'kicked' || msg.code === 'closed'); toast(msg.msg); }
    }
  };
  ws.onclose = () => {
    clearInterval(pingTimer);
    if (!session || fatal) return;
    $('#netbar').hidden = false;
    const wait = Math.min(8000, 400 * 2 ** retry++);
    setTimeout(() => { if (session && (!ws || ws.readyState === 3)) connect(); }, wait);
  };
}

const TIME_ROWS = [['answer', 'Antworten'], ['twist', 'Verdrehen'], ['vote', 'Abstimmen'], ['photo', 'Foto im Finale'], ['reveal', 'Aufdecken pro Beitrag']];
const fmtTime = (k, v) => {
  if (!v) return k === 'reveal' ? 'Host tippt' : 'Kein Limit';
  return v >= 60 && v % 60 === 0 ? `${v / 60} Min.` : v >= 60 ? `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')} Min.` : `${v} Sek.`;
};

const seenText = () => (S.seenCount ? `${S.seenCount} Fragen hattet ihr schon – die kommen nicht nochmal.` : 'Noch keine. Gespielte Fragen kommen danach nicht nochmal.');

// Fragen merken: das Host-Handy hebt gespielte Fragen auf und gibt sie neuen Räumen mit
let seenSentFor = '';
function syncSeenQuestions() {
  if (!S || !S.you.isHost) return;
  if (S.phase === 'lobby' && seenSentFor !== S.code) {
    seenSentFor = S.code;
    try {
      const list = JSON.parse(store.get('rr-seen') || '[]');
      if (list.length) send({ t: 'settings', patch: { seen: list } });
    } catch { /* kaputt */ }
  }
  if (S.played && S.played.length) {
    try {
      const list = new Set(JSON.parse(store.get('rr-seen') || '[]'));
      S.played.forEach((q) => list.add(q));
      store.set('rr-seen', JSON.stringify([...list].slice(-1000)));
    } catch { /* voll */ }
  }
}

// Phase + Runde mitschicken, damit der Server Verspätetes verwirft
const expect = () => ({ phase: S.phase, round: S.round });
const timeLeft = () => (S && S.deadline ? S.deadline - (Date.now() + offset) : Infinity);

function send(obj) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
}

// Großer Bildschirm (TV/Laptop): schaut nur zu, zeigt alles groß
const tvId = () => store.get('rr-tv', sessionStorage) || (() => { const id = `tv-${newId()}`; store.set('rr-tv', id, sessionStorage); return id; })();
function startTv(code) {
  session = { code: code.toUpperCase(), tv: true };
  document.body.classList.add('tv');
  app.innerHTML = `<div class="home"><div class="wait"><div class="big">📺</div><h1>Verbinde Bildschirm mit ${esc(session.code)} …</h1></div></div>`;
  // Browser spielen Ton erst nach einem Klick ab
  const unlock = document.createElement('button');
  unlock.className = 'tv-sound';
  unlock.textContent = '🔊 Klicken für Ton';
  unlock.onclick = () => { audio(); unlock.remove(); };
  document.body.appendChild(unlock);
  connect();
}

function startSession(code, name, audience) {
  session = { code: code.toUpperCase(), name, audience };
  store.set('rr-session', JSON.stringify({ ...session, at: Date.now() }));
  store.set('rr-name', name);
  history.replaceState(null, '', `/ruf/?r=${session.code}`);
  app.innerHTML = `<div class="home"><div class="wait"><div class="big">📡</div><h1>Verbinde mit ${esc(session.code)} …</h1></div></div>`;
  connect();
}

function leave(clearUrl = true) {
  session = null;
  S = null;
  screenKey = '';
  document.body.classList.remove('stage-dark');
  store.del('rr-session');
  if (ws) { ws.onclose = null; try { ws.close(); } catch { /* egal */ } }
  ws = null;
  $('#netbar').hidden = true;
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  if (clearUrl) history.replaceState(null, '', '/ruf/');
  renderHome();
}

// ---------- Hilfsbausteine ----------
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}

const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const fmt = (n) => n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',') + ' Tsd.' : String(n);
const avInner = (p) => (p.avatarUrl ? `<img src="${esc(p.avatarUrl)}" alt="" decoding="async">` : esc(p.avatar));
const av = (p, cls = 'av') => `<span class="${cls}" style="--c:${esc(p.color)}">${avInner(p)}</span>`;
const handle = (name) => '@' + String(name).toLowerCase().replace(/[^a-z0-9äöüß]+/g, '') + (hash(name) % 90 + 10);
const me = () => S.players.find((p) => p.id === S.you.id);
const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* egal */ } };

// ---------- Sound (alles live synthetisiert, keine Dateien) ----------
let actx = null;
let muted = store.get('rr-mute') === '1';
function audio() {
  if (muted) return null;
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();
  }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(freq, dur, { type = 'sine', vol = 0.15, slide = 0, delay = 0 } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.2, delay = 0) {
  const a = audio(); if (!a) return;
  const b = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(); src.buffer = b;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1600;
  const g = a.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(a.currentTime + delay);
}
const sfx = {
  send() { tone(520, 0.09, { type: 'triangle' }); tone(780, 0.12, { type: 'triangle', delay: 0.07 }); },
  join() { tone(880, 0.1, { vol: 0.1 }); tone(1320, 0.12, { vol: 0.08, delay: 0.06 }); },
  key() { tone(1700 + Math.random() * 500, 0.02, { type: 'square', vol: 0.025 }); },
  load() { tone(200, 0.95, { type: 'sawtooth', vol: 0.04, slide: 4 }); },
  slam() { noise(0.35, 0.35); tone(120, 0.45, { type: 'square', vol: 0.18, slide: 0.45 }); },
  tick() { tone(1000, 0.05, { type: 'square', vol: 0.05 }); },
  stamp() { noise(0.12, 0.3); tone(180, 0.15, { type: 'triangle', vol: 0.22, slide: 0.6 }); },
  phase() { tone(392, 0.12, { type: 'triangle', vol: 0.1 }); tone(587, 0.16, { type: 'triangle', vol: 0.1, delay: 0.1 }); },
  notif() { tone(1320, 0.1, { vol: 0.09 }); tone(1760, 0.16, { vol: 0.08, delay: 0.09 }); },
  drum(sec) { for (let i = 0; i < sec * 18; i++) noise(0.05, 0.04 + 0.08 * (i / (sec * 18)), i / 18); },
  drop(i) { tone(420 + i * 70, 0.09, { type: 'triangle', vol: 0.12, slide: 1.3 }); },
  poke() { tone(240, 0.09, { type: 'square', vol: 0.08 }); tone(240, 0.09, { type: 'square', vol: 0.08, delay: 0.14 }); },
  whoosh() { noise(0.4, 0.12); tone(300, 0.35, { type: 'sine', vol: 0.06, slide: 3 }); },
  pop() { tone(500 + Math.random() * 500, 0.06, { type: 'sine', vol: 0.05, slide: 1.8 }); },
  intro() { tone(196, 0.18, { type: 'square', vol: 0.06 }); tone(392, 0.3, { type: 'triangle', vol: 0.12, delay: 0.12 }); tone(784, 0.4, { type: 'triangle', vol: 0.08, delay: 0.24 }); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.38, { type: 'triangle', vol: 0.14, delay: 2.3 + i * 0.14 })); },
};
document.addEventListener('pointerdown', () => audio(), { once: true });

// Bildschirm wach halten, solange ein Spiel läuft
let wakeLock = null;
async function keepAwake() {
  try {
    if (session && 'wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch { /* nicht unterstützt */ }
}

function photoHTML(photo, cls = '') {
  if (!photo) return '';
  return `<div class="photo ${cls}"><img src="${esc(photo.url)}" alt="" decoding="async"></div>`;
}

// Foto aus der Galerie verkleinern, damit der Upload schnell geht
async function shrinkPhoto(file, max = 1280) {
  let src = null;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* Fallback unten */ }
  if (!src) {
    src = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Dieses Foto kann dein Browser nicht öffnen.'));
      img.src = URL.createObjectURL(file);
    });
  }
  const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
  const scale = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.82));
}

let photoChoice = null; // Index der Auswahl oder { blob, url } für ein eigenes Foto

// Ein Beitrag im Stil der jeweiligen Plattform
function postHTML(p, { mini = false, placeholder = '' } = {}) {
  const v = p.victim;
  const twist = p.twist ? esc(p.twist) : `<span class="ph">${esc(placeholder)}</span>`;
  const tw = `<span class="tw">${twist}</span>`;
  const h = hash(p.id || v.name);
  const cls = `post pf-${p.platform}${mini ? ' mini' : ''}${!p.twist && placeholder ? ' placeholder' : ''}`;
  const brand = (icon, name) => `<div class="brand"><span>${icon}</span>${name}</div>`;
  const author = (sub) => `<div class="author">${av(v)}<div><b>${esc(v.name)}</b><span>${esc(sub)}</span></div></div>`;
  const answer = `<p class="txt ans">${esc(p.answer)}</p>`;
  const likes = (n, icon = '♥') => `<span class="likes" data-n="${n}" data-icon="${icon}">${icon} ${fmt(n)}</span>`;

  if (p.censored) {
    return `<article class="post pf-${p.platform}${mini ? ' mini' : ''}"><div class="censored">Vom Host zensiert</div></article>`;
  }

  switch (p.platform) {
    case 'social':
      return `<article class="${cls}">${brand('🐤', 'Piepser')}<div class="pad">
        ${author(handle(v.name))}
        <p class="txt"><span class="ans">${esc(p.answer)}</span> ${tw}</p>
        <div class="meta">${likes(200 + h % 9000)}<span>↻ ${fmt(20 + h % 900)}</span><span>vor ${1 + h % 50} Min.</span></div>
      </div></article>`;
    case 'news':
      return `<article class="${cls}">${brand('📰', 'Eilmeldung24')}<div class="pad">
        <h3 class="headline"><span class="live">EIL</span>${tw}</h3>
        <div class="comments"><h4>Kommentare (${1 + h % 300})</h4>${author('Leserkommentar')}${answer}</div>
      </div></article>`;
    case 'crowd': {
      const pct = 3 + h % 22;
      return `<article class="${cls}">${brand('💸', 'Spendierhosen')}<div class="pad">
        <h3 class="project">${tw}</h3>
        <div class="bar" style="--w:${pct}%"><i></i></div>
        <span class="funds">${pct} % von ${fmt(5000 + (h % 20) * 5000)} € erreicht</span>
        <div class="backer">${author('hat gespendet')}${answer}</div>
      </div></article>`;
    }
    case 'checkin':
      return `<article class="${cls}">${brand('📍', 'Hingegangen')}<div class="pad">
        <h3 class="place">${tw}</h3>
        ${author('war vor Ort')}
        <div class="stars" aria-label="${p.stars} von 5 Sternen">${'★'.repeat(p.stars)}${'☆'.repeat(5 - p.stars)}</div>
        ${answer}
      </div></article>`;
    case 'job':
      return `<article class="${cls}">${brand('💼', 'KarriereKontakt')}<div class="cover"></div><div class="pad">
        <div class="profile"><div class="pic">👤</div><h3 class="who">${tw}</h3></div>
        <div class="skill"><h4>Besondere Fähigkeit</h4>${answer}</div>
        <span class="endorse">Bestätigt von ${esc(v.name)}</span>
      </div></article>`;
    case 'video':
      return `<article class="${cls}">${brand('▶️', 'GuckTube')}<div class="player"><span class="len">${1 + h % 12}:${String(h % 60).padStart(2, '0')}</span></div><div class="pad">
        <h3 class="vtitle">${tw}</h3>
        <div class="meta">${likes(1000 + h % 90000, '👁')}</div>
        <div class="cm">${av(v)}<div><b>${esc(v.name)}</b>${answer}</div></div>
      </div></article>`;
    case 'photo':
      return `<article class="${cls}">${brand('📸', 'Knipsgram')}<div class="pad">
        ${author(handle(v.name))}
        ${photoHTML(p.photo, 'ans')}
        <p class="txt caption"><b>${esc(v.name)}</b>${tw}</p>
        <div class="meta">${likes(300 + h % 9000)}<span>💬 ${10 + h % 400}</span></div>
      </div></article>`;
    case 'classifieds': {
      const where = ['Hinterhof', 'Bahnhofsnähe', 'Kellerabteil', 'Garage 4', 'Dachboden'][h % 5];
      return `<article class="${cls}">${brand('🏷️', 'Ramschmarkt')}
        <div class="ad-img"><span class="ad-emo">📦</span><i class="ad-price">VB ${5 + (h % 95)} €</i><i class="ad-stamp">Reserviert</i></div>
        <div class="pad">
          <h3 class="ad-title">${tw}</h3>
          <span class="ad-meta">📍 ${where} · vor ${1 + (h % 9)} Std.</span>
          <div class="ad-desc"><h4>Beschreibung</h4>${answer}</div>
          ${author(`Privatverkauf · ${(3 + (h % 20) / 10).toFixed(1).replace('.', ',')} ★`)}
        </div></article>`;
    }
    case 'dating':
      return `<article class="${cls}">${brand('💘', 'Herzklopfen')}
        <div class="dt-photo" style="--c:${esc(v.color)}">
          <span class="dt-av">${avInner(v)}</span>
          <div class="dt-name">${esc(v.name)}, ${18 + (h % 17)}<span>📍 ${1 + (h % 9)} km entfernt</span></div>
        </div>
        <div class="pad">
          <h3 class="dt-head">${tw}</h3>
          <div class="dt-about"><h4>Über mich</h4>${answer}</div>
          <div class="dt-actions"><span class="dt-no">✕</span><span class="dt-yes">♥</span></div>
        </div></article>`;
    case 'recipe':
      return `<article class="${cls}">${brand('🍳', 'Kochlöffel')}
        <div class="rc-img"><span class="rc-emo">🍲</span><i class="steam s1"></i><i class="steam s2"></i><i class="steam s3"></i></div>
        <div class="pad">
          <h3 class="rc-title">${tw}</h3>
          <div class="rc-meta"><span>⏱ ${10 + (h % 80)} Min.</span><span>👩‍🍳 ${['simpel', 'normal', 'pfiffig'][h % 3]}</span><span class="rc-stars">${'★'.repeat(p.stars)}${'☆'.repeat(5 - p.stars)}</span></div>
          <div class="rc-review">${author('hat es nachgekocht')}${answer}</div>
        </div></article>`;
    case 'chat': {
      const neighbor = ['Frau Krause (2. OG)', 'Herr Yilmaz (EG links)', 'Hausverwaltung', 'Detlef (Dachgeschoss)', 'Familie Becker (1. OG)'][h % 5];
      const hh = 19 + (h % 4), mm = String(h % 50).padStart(2, '0');
      return `<article class="${cls}">${brand('💬', 'Hausflur-Chat')}
        <div class="ch-head">Nachbarn Lindenweg ${3 + (h % 40)} · ${12 + (h % 30)} Mitglieder</div>
        <div class="ch-body">
          <div class="msg in"><b>${neighbor}</b><span class="tw-wrap">${tw}</span><time>${hh}:${mm}</time></div>
          <div class="msg out"><b>${esc(v.name)}</b><span class="txt ans">${esc(p.answer)}</span><time>${hh}:${String((h % 50) + 2).padStart(2, '0')} ✓✓</time></div>
        </div></article>`;
    }
    case 'forum':
      return `<article class="${cls}">${brand('🤔', 'Weißwer?')}<div class="pad">
        <div class="fq"><span class="fq-label">Frage von anonym${100 + (h % 900)}</span>
          <h3 class="fq-q">${tw}</h3>
          <span class="fq-meta">${3 + (h % 40)} Antworten · ${fmt(200 + (h % 9000))} Aufrufe</span></div>
        <div class="fa"><span class="fa-badge">✓ Hilfreichste Antwort</span>
          ${author(`Expertin · Level ${2 + (h % 9)}`)}${answer}
          <div class="meta">${likes(20 + (h % 900), '👍')}</div></div>
      </div></article>`;
    case 'quote': {
      const months = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
      return `<article class="${cls}">${brand('🌅', 'Weisheit des Tages')}
        <div class="qt-poster"><i class="qt-sun"></i><i class="qt-hills"></i>
          <blockquote class="qt-text">„<span class="ans">${esc(p.answer)}</span>“</blockquote>
          <div class="qt-by">— ${tw}</div>
          <span class="qt-date">${1 + (h % 28)}. ${months[h % 12]}</span>
        </div>
        <div class="pad">${author('hat das als Status geteilt')}<div class="meta">${likes(500 + (h % 9000))}<span>🔁 ${fmt(40 + (h % 2000))}</span></div></div>
      </article>`;
    }
    case 'police':
      return `<article class="${cls}">${brand('🚨', 'Polizeibericht')}
        <div class="pl-bar"><i class="pl-red"></i><i class="pl-blue"></i></div>
        <div class="pad pl-form">
          <div class="pl-row"><span>Aktenzeichen</span><b>${10000 + (h % 89999)}/26</b></div>
          <div class="pl-row"><span>Ort</span><b>${['Stadtpark', 'Baumarkt-Parkplatz', 'Freibad', 'Kleingartenanlage', 'Fußgängerzone'][h % 5]}</b></div>
          <div class="pl-field"><h4>Vorfall</h4><h3 class="pl-case">${tw}</h3></div>
          <div class="pl-field"><h4>Zeugenaussage von ${esc(v.name)}</h4><p class="txt ans pl-stmt">${esc(p.answer)}</p></div>
          <span class="pl-stamp">Ermittlungen laufen</span>
        </div></article>`;
    default:
      return '';
  }
}

function topbar({ timer = true } = {}) {
  const pf = S.platform;
  const where = S.phase === 'lobby'
    ? `<b>Lobby</b><span>${S.you.isHost ? 'Du bist Host' : S.you.role === 'audience' ? 'Du bist im Publikum' : 'Warte auf den Start'}</span>`
    : S.phase === 'end'
      ? `<b>Endstand</b><span>Spiel vorbei</span>`
      : `<b>${pf ? `${pf.icon} ${esc(pf.name)}` : ''}</b><span>${S.round === S.totalRounds ? 'Finale zählt doppelt' : `Runde ${S.round} von ${S.totalRounds}`}</span>`;
  return `<header class="top">
    <button class="code-chip" data-act="share" aria-label="Raumcode ${esc(S.code)} teilen">${esc(S.code)}</button>
    <div class="where">${where}</div>
    <button class="mute" data-act="mute" aria-label="${muted ? 'Ton einschalten' : 'Ton ausschalten'}">${muted ? '🔇' : '🔊'}</button>
    <div class="timer" ${timer && S.deadline ? '' : 'hidden'}><span></span></div>
  </header>`;
}

function doneList() {
  return `<ul class="donelist" id="donelist">${S.players.map((p) =>
    `<li class="${p.done ? 'done' : ''}" style="--c:${esc(p.color)}"><button data-poke="${esc(p.id)}" ${canPoke(p) ? '' : 'disabled'}>${av(p)}${esc(p.name)}</button></li>`).join('')}</ul>`;
}
// Wer selbst fertig ist, darf Trödler anstupsen
const canPoke = (p) => S.you.role === 'player' && !!me()?.done && !p.done && p.id !== S.you.id;
function poked(name) {
  toast(`${name} stupst dich an. Beeil dich!`);
  sfx.poke(); vibrate([60, 60, 60]);
  if (!reduceMotion) $('.screen')?.animate([{ transform: 'none' }, { transform: 'translateX(-9px) rotate(-.6deg)' }, { transform: 'translateX(8px) rotate(.5deg)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], { duration: 380 });
}

// Täter raten: nur das Opfer sieht das, solange der eigene Beitrag dran ist oder abgestimmt wird
function suspectHTML() {
  const s = S.suspect;
  if (!s) return '';
  return `<section class="suspect" id="suspect"><p><b>Wer hat dir das angetan?</b> Richtig getippt gibt ${s.points} Punkte.</p>
    <div class="sus-list">${s.options.map((p) => `<button data-sus="${esc(p.id)}" aria-pressed="${s.picked === p.id}">${av(p)}${esc(p.name)}</button>`).join('')}</div></section>`;
}

function waitHTML(emoji, title, text) {
  return `<div class="wait"><div class="big">${emoji}</div><h1>${title}</h1>${text ? `<p class="lead">${text}</p>` : ''}${doneList()}${S.you.role === 'player' && S.players.length > 1 ? '<p class="small">Tipp auf jemanden ohne Haken, um ihn anzustupsen.</p>' : ''}</div>${hostSkip()}`;
}
// Host kann weitermachen, ohne auf Nachzügler zu warten
function hostSkip() {
  if (!S.you.isHost) return '';
  return `<div class="actions"><button class="btn ghost" data-act="next">Nicht mehr warten</button>
    <p class="small" style="text-align:center">Wer noch tippt, dessen Zwischenstand wird genommen.</p></div>`;
}

// ---------- Startseite ----------
function renderHome(prefill = new URLSearchParams(location.search).get('r')) {
  screenKey = '';
  const code = (prefill || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  const name = store.get('rr-name') || '';
  app.innerHTML = `<div class="home screen enter">
    <div class="logo" aria-label="Ruf Ruiniert">
      <span class="word">Ruf</span><span class="word two">Ruiniert</span>
      <span class="tag">3–8 Leute</span>
    </div>
    <section class="demo" aria-label="Beispiel">
      <div class="demo-top" id="demo"></div>
      <p class="demo-answer">„Hat nur einmal nicht funktioniert.“</p>
    </section>
    <p class="lead">Du antwortest ehrlich. Jemand anderes erfindet, worum es ging. Dann stimmt ihr ab, wer am peinlichsten dasteht.</p>
    <form class="body" id="homeform" autocomplete="off">
      <div class="field"><label for="name">Dein Name</label>
        <input class="input" id="name" maxlength="16" value="${esc(name)}" placeholder="z. B. Amelie" enterkeyhint="go" required></div>
      ${code.length === 4 ? `
        <p class="lead">Du trittst Raum <b>${esc(code)}</b> bei.</p>
        <label class="check"><input type="checkbox" id="aud"> Nur zuschauen und mit abstimmen</label>
        <div class="actions"><button class="btn" type="submit" data-mode="join">Raum ${esc(code)} beitreten</button>
        <button class="btn ghost" type="button" data-act="other">Anderen Code eingeben</button></div>
      ` : `
        <div class="actions" style="position:static;margin:0;padding:0;background:none">
          <button class="btn" type="submit" data-mode="create">Neuen Raum erstellen</button>
        </div>
        <div class="divider">oder mit Code beitreten</div>
        <div class="field"><label for="code">Raumcode</label>
          <input class="input code" id="code" maxlength="4" autocapitalize="characters" placeholder="ABCD" inputmode="text"></div>
        <label class="check"><input type="checkbox" id="aud"> Nur zuschauen und mit abstimmen</label>
        <div class="actions"><button class="btn pink" type="button" data-act="join">Beitreten</button></div>
      `}
    </form>
    <p class="version"><a href="/">Alle Spiele</a><br>Version ${APP_VERSION}</p>
  </div>`;

  playDemo();
  const form = $('#homeform');
  const getName = () => {
    const n = $('#name').value.trim();
    if (!n) { toast('Gib dir zuerst einen Namen.'); $('#name').focus(); return null; }
    return n;
  };
  const joinWith = (c) => {
    const n = getName(); if (!n) return;
    c = (c || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (c.length !== 4) { toast('Der Raumcode hat vier Buchstaben.'); $('#code')?.focus(); return; }
    startSession(c, n, $('#aud').checked);
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const mode = e.submitter?.dataset.mode || (code.length === 4 ? 'join' : 'create');
    if (mode === 'join') return joinWith(code);
    const n = getName(); if (!n) return;
    const btn = $('[data-mode="create"]'); btn.disabled = true; btn.textContent = 'Raum wird erstellt …';
    try {
      const res = await (window.__fakeCreate ? window.__fakeCreate() : fetch('/api/create', { method: 'POST' }).then((r) => r.json()));
      if (!res.code) throw new Error(res.error);
      startSession(res.code, n, false);
    } catch (err) {
      toast(err.message || 'Raum konnte nicht erstellt werden. Prüf deine Verbindung.');
      btn.disabled = false; btn.textContent = 'Neuen Raum erstellen';
    }
  });
  $('[data-act="join"]')?.addEventListener('click', () => joinWith($('#code').value));
  $('#code')?.addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); });
  $('#code')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); joinWith(e.target.value); } });
  $('[data-act="other"]')?.addEventListener('click', () => { history.replaceState(null, '', '/ruf/'); renderHome(''); });
}

// Beispiel auf der Startseite: dieselbe Antwort, immer neuer Zusammenhang
const DEMO = [['classifieds', '🏷️', 'Ramschmarkt', 'Fallschirm, kaum benutzt'], ['job', '💼', 'KarriereKontakt', 'Bademeister'], ['checkin', '📍', 'Hingegangen', 'Achterbahn Marke Eigenbau'], ['news', '📰', 'Eilmeldung24', 'Zoo testet neue Löwentür']];
let demoTimer = null;
function playDemo(i = 0) {
  clearTimeout(demoTimer);
  const box = $('#demo');
  if (!box) return;
  const [pf, icon, name, twist] = DEMO[i % DEMO.length];
  box.style.setProperty('--pc', PF_COLOR[pf]);
  box.innerHTML = `<span class="demo-pf">${icon} ${name}</span><b>${twist}</b>`;
  if (!reduceMotion) demoTimer = setTimeout(() => playDemo(i + 1), 3000);
}

// Lange Antworten beim Aufdecken kleiner setzen, damit sie ganz auf den Bildschirm passen
const rawSize = (s) => { const n = (s || '').length; return n > 260 ? 'xl' : n > 140 ? 'l' : n > 70 ? 'm' : ''; };

// ---------- Screens ----------
const screens = {
  // Nach „Noch ein Spiel“: selbst entscheiden, ob man wieder mitmacht
  invited() {
    const inLobby = S.phase === 'lobby';
    return `${topbar({ timer: false })}<div class="body">
      <div class="wait">
        <div class="big">🎉</div>
        <h1>${inLobby ? `${esc(S.hostName || 'Der Host')} startet ein neues Spiel` : 'Das neue Spiel läuft schon'}</h1>
        <p class="lead">${inLobby ? 'Willst du wieder mitspielen? Dein Profil bleibt, die Punkte fangen bei null an.' : 'Du kannst noch zuschauen und beim Abstimmen mitmachen.'}</p>
        ${inLobby ? '<ul class="plist" id="plist"></ul>' : ''}
      </div>
      <div class="actions">
        <button class="btn" data-act="joinnext">${inLobby ? 'Mitspielen' : 'Zuschauen'}</button>
        <button class="btn ghost" data-act="declinenext">Raum verlassen</button>
      </div>
    </div>`;
  },

  lobby() {
    const humans = S.players;
    const link = `${location.origin}/?r=${S.code}`;
    const host = S.you.isHost;
    if (S.you.role === 'tv') {
      return `${topbar({ timer: false })}<div class="body tv-lobby">
        <section class="join-card">
          <div class="qr" id="qr" role="img" aria-label="QR-Code zum Beitreten"></div>
          <div class="jc-code"><span class="jc-label">Raumcode</span><div class="bigcode">${esc(S.code)}</div></div>
          <p class="jc-help">QR-Code mit der Handykamera scannen oder auf <b>${esc(location.host)}</b> den Raumcode eingeben.</p>
        </section>
        <h2 id="pcount">Spieler ${humans.length}/${S.maxPlayers}</h2>
        <ul class="plist" id="plist"></ul>
        <p class="lead">${esc(S.hostName || 'Der Host')} startet das Spiel auf dem Handy.</p>
      </div>`;
    }
    const missing = Math.max(0, S.minPlayers - humans.length);
    return `${topbar({ timer: false })}<div class="body lobby"><div class="col-a">
      <section class="join-card">
        <div class="qr" id="qr" role="img" aria-label="QR-Code zum Beitreten"></div>
        <div class="jc-code">
          <span class="jc-label">Raumcode</span>
          <div class="bigcode">${esc(S.code)}</div>
          <button class="mini-btn" data-act="share">Einladung teilen</button>
          ${host ? '<button class="mini-btn ghosty" data-act="tvlink">📺 Auf TV zeigen</button>' : ''}
        </div>
        <p class="jc-help">QR-Code mit der Handykamera scannen oder auf <b>${esc(location.host)}</b> den Raumcode eingeben.</p>
      </section>
      <section>
        <h2 id="pcount">Spieler ${humans.length}/${S.maxPlayers}</h2>
        <p class="small" id="audcount">${S.audienceCount ? `${S.audienceCount} im Publikum` : 'Ab dem neunten Gast geht es ins Publikum.'}</p>
      </section>
      <ul class="plist" id="plist"></ul>
      ${S.you.role === 'player' ? `<p class="small">Tipp auf dich, um dein Profil anzupassen.${host ? ' Tipp zweimal auf jemand anderen, um ihn zu entfernen.' : ''}</p>` : ''}
      ${host ? `<div class="actions last">
        <button class="btn" data-act="start" id="startbtn" ${missing ? 'disabled' : ''}>${missing ? `Noch ${missing} Spieler fehlen` : 'Spiel starten'}</button>
      </div>` : `<div class="actions last"><button class="btn ghost" data-act="leave">Raum verlassen</button></div>`}
      <details class="howto late"><summary>So wird gespielt</summary><ol>
        <li><b>Ehrlich antworten.</b> Jeder bekommt eine Frage und antwortet.</li>
        <li><b>Verdrehen.</b> Du bekommst die Antwort von jemand anderem – ohne die Frage – und gibst ihr einen fiesen Zusammenhang.</li>
        <li><b>Abstimmen.</b> Alle Beiträge werden enthüllt. Wer steht am schlimmsten da?</li>
        <li><b>Punkte.</b> 100 pro Stimme fürs Verdrehen, 20 Mitleidspunkte fürs Opfer, 150 für den Best Burn. Im Finale zählt alles doppelt.</li>
        <li><b>Täter raten.</b> Ab vier Leuten tippst du, wer deine Antwort verdreht hat. Richtig gibt 50 Punkte.</li>
        <li><b>Joker.</b> Einmal pro Spiel setzt du ihn auf deine Verdrehung: doppelte Punkte, aber ohne eine Stimme verlierst du 100.</li>
      </ol></details>
      ${host ? '<button class="btn ghost danger late" data-act="close">Raum schließen</button>' : ''}
      <p class="version late">Version ${APP_VERSION}</p>
      </div><div class="col-b">
      <section class="cats pfs">
        <h2>Plattformen</h2>
        <p class="small">${host ? 'Wähl aus, auf welchen Seiten gespielt wird.' : 'Auf diesen Seiten wird gespielt.'}</p>
        <div class="catgrid">${S.platformOptions.map((pf) => {
          const on = S.settings.platforms.includes(pf.id);
          return `<button class="cat ${on ? 'on' : ''}" data-pf="${pf.id}" aria-pressed="${on}" ${host ? '' : 'disabled'}><span class="ce">${pf.icon}</span><span class="cn">${esc(pf.name)}</span></button>`;
        }).join('')}
          <button class="cat final ${S.settings.photoFinal ? 'on' : ''}" data-pffinal aria-pressed="${S.settings.photoFinal}" ${host ? '' : 'disabled'}><span class="ce">📸</span><span class="cn">Foto-Finale</span></button>
        </div>
      </section>
      <section class="cats">
        <h2>Fragen</h2>
        <p class="small">${host ? 'Wähl aus, worum es gehen soll.' : 'Diese Kategorien sind dabei.'}</p>
        <div class="catgrid">${S.categories.map((c) => {
          const on = S.settings.categories.includes(c.id);
          const locked = catLocked(c);
          return `<button class="cat ${on && !locked ? 'on' : ''} ${locked ? 'locked' : ''} ${c.adult ? 'adult' : ''}" data-cat="${c.id}" aria-pressed="${on && !locked}" ${host && !locked ? '' : 'disabled'}>
            <span class="ce">${c.emoji}</span><span class="cn">${esc(c.name)}</span>${c.adult ? '<span class="cs adult">18+</span>' : c.spicy ? '<span class="cs">spicy</span>' : ''}</button>`;
        }).join('')}</div>
      </section>
      <section class="cq" id="cq" ${S.settings.customQuestions ? '' : 'hidden'}>
        <h2>Eigene Fragen</h2>
        <p class="small" id="cqinfo"></p>
        ${S.you.role === 'player' ? `<div class="cq-add">
          <input class="input" id="cqtxt" maxlength="140" placeholder="Deine Frage an die Runde" enterkeyhint="send" autocomplete="off">
          <button class="mini-btn" data-act="addq">Hinzufügen</button>
        </div>
        <ul class="cq-list" id="cqlist"></ul>` : ''}
      </section>
      <section class="times">
        <h2>Zeiten</h2>
        ${TIME_ROWS.map(([k, label]) => {
          const v = S.settings.times[k];
          const opts = S.timeOptions[k];
          const i = opts.indexOf(v);
          return `<div class="trow" data-k="${k}"><span class="tl">${label}</span>
            ${host ? `<button class="tstep" data-time="${k}" data-dir="-1" ${i <= 0 ? 'disabled' : ''} aria-label="${label} kürzer">−</button>` : ''}
            <b class="tv">${fmtTime(k, v)}</b>
            ${host ? `<button class="tstep" data-time="${k}" data-dir="1" ${i >= opts.length - 1 ? 'disabled' : ''} aria-label="${label} länger">+</button>` : ''}
          </div>`;
        }).join('')}
      </section>
      <section class="lens">
        <h2>Spieldauer</h2>
        <div class="seg" role="group" aria-label="Spieldauer">${S.gameLengths.map((l) => `<button class="${S.settings.gameLength === l.id ? 'on' : ''}" data-glen="${l.id}" ${host ? '' : 'disabled'} aria-pressed="${S.settings.gameLength === l.id}"><b>${l.name}</b><span>${l.rounds} Runden</span></button>`).join('')}</div>
      </section>
      <section class="lens">
        <h2>Schon gespielte Fragen</h2>
        <div class="seen-row"><p class="small" id="seen">${seenText()}</p>${host ? '<button class="mini-btn ghosty" data-act="resetseen">Zurücksetzen</button>' : ''}</div>
      </section>
      <section class="lens">
        <h2>Textlänge</h2>
        <div class="seg" role="group" aria-label="Textlänge">${S.textLengths.map((l) => `<button class="${S.settings.textLength === l.id ? 'on' : ''}" data-len="${l.id}" ${host ? '' : 'disabled'} aria-pressed="${S.settings.textLength === l.id}"><b>${l.name}</b><span>${l.answer} Zeichen</span></button>`).join('')}</div>
      </section>
      ${host ? `<section class="settings">
        <label class="toggle"><span class="txt"><b>Familienfreundlich</b><span>Nur harmlose Fragen</span></span>
          <input type="checkbox" class="switch" data-set="family" ${S.settings.family ? 'checked' : ''}></label>
        <label class="toggle"><span class="txt"><b>Längere Timer</b><span>Verdoppelt alle Zeiten, gut für Streams</span></span>
          <input type="checkbox" class="switch" data-set="longTimers" ${S.settings.longTimers ? 'checked' : ''}></label>
        <label class="toggle"><span class="txt"><b>Eigene Fragen</b><span>Alle können Fragen für die Runde einreichen</span></span>
          <input type="checkbox" class="switch" data-set="customQuestions" ${S.settings.customQuestions ? 'checked' : ''}></label>
        <label class="toggle adult-toggle"><span class="txt"><b>18+ freischalten</b><span>Schlafzimmer, Nach Mitternacht und Versaut. Es geht direkt um Sex. Nur wenn alle in der Runde volljährig sind.</span></span>
          <input type="checkbox" class="switch" data-set="adult" ${S.settings.adult ? 'checked' : ''}></label>
      </section>` : `<p class="lead hostwait" id="hostwait">${S.you.role === 'audience' ? 'Du schaust zu und stimmst später mit ab.' : `Du bist drin. ${esc(S.hostName || 'Der Host')} startet gleich.`}</p>`}
      </div>
    </div>`;
  },

  answer() {
    const t = S.task;
    if (!t || t.done) {
      const isAud = S.you.role !== 'player';
      return `${topbar()}<div class="body">${waitHTML(t?.type === 'photo' ? '📸' : '✍️',
        isAud ? 'Die Spieler schreiben gerade' : 'Gespeichert',
        isAud ? 'Gleich wird es peinlich.' : 'Warte, bis alle fertig sind.')}</div>`;
    }
    if (t.type === 'photo') {
      photoChoice = null;
      return `${topbar()}<div class="body duo photos">
        <div class="prompt-card"><span class="kicker">📸 Finale</span><h1>Welches Foto kommt in dein Profil?</h1>
        <p class="secret">Jemand anderes schreibt gleich die Bildunterschrift – in deinem Namen.</p></div>
        <div class="photo-grid" id="pgrid">
          ${t.options.map((o, i) => `<button class="pg-item" data-photo="${i}" aria-label="Zufallsfoto ${i + 1}"><img src="${esc(o.url)}" alt="" decoding="async" onerror="this.remove()"></button>`).join('')}
          <label class="pg-item pg-upload ${t.uploaded ? 'has' : ''}" id="pgup">
            <input type="file" accept="image/*" id="pfile" hidden>
            ${t.uploaded ? `<img src="${esc(t.uploaded)}" alt="Dein Foto"><span class="pg-tag">Dein Foto ✓</span>` : '<span class="pg-up-inner"><span class="ico">🖼️</span>Eigenes Foto<small class="for-pc">Klicken, reinziehen oder mit Strg+V einfügen</small><small class="for-touch">Antippen und auswählen</small></span>'}
          </label>
        </div>
        <div class="actions"><button class="btn" data-act="photo-ok" id="photook" disabled>Foto auswählen</button></div>
      </div>`;
    }
    return `${topbar()}<div class="body duo">
      <div class="prompt-card"><span class="kicker">${t.category ? `${t.category.emoji} ${esc(t.category.name)}` : `${S.platform.icon} ${esc(S.platform.name)}`}</span>
        <h1>${esc(t.prompt)}</h1>
        <p class="secret">${esc(S.platform.victimTask)} Die anderen sehen später nur deine Antwort. Verrat nicht, worum es geht, dann lässt sie sich besser verdrehen.</p>
        ${t.swapsLeft > 0 ? `<button class="swap" data-act="swap">🔄 Andere Frage <span>(noch ${t.swapsLeft})</span></button>` : ''}</div>
      <div class="field"><textarea class="input" id="txt" maxlength="${t.max}" placeholder="Deine ehrliche Antwort" enterkeyhint="send"></textarea>
        <span class="count" id="cnt">0/${t.max}</span></div>
      <div class="actions"><button class="btn" data-act="submit">Antwort abschicken</button><p class="keys">Enter schickt ab, Umschalt + Enter macht eine neue Zeile</p></div>
    </div>`;
  },

  twist() {
    const t = S.task;
    if (!t || t.done) {
      const isAud = S.you.role !== 'player';
      return `${topbar()}<div class="body">${waitHTML('😈', isAud ? 'Jetzt wird verdreht' : 'Verdreht', isAud ? 'Die Spieler basteln gerade an den Zusammenhängen.' : 'Mal sehen, ob es jemand merkt.')}</div>`;
    }
    const pf = S.platform;
    const preview = { id: 'preview', platform: pf.id, victim: t.victim, answer: t.answer, photo: t.photo, stars: t.stars, twist: '' };
    return `${topbar()}<div class="body twisting"><div class="col-a">
      <div class="prompt-card"><span class="kicker">😈 ${esc(pf.twistTask.replace('{victim}', t.victim.name))}</span>
        <h1>${t.photo ? `${esc(t.victim.name)} hat dieses Foto gewählt.` : `Verdreh die Antwort von ${esc(t.victim.name)}.`}</h1></div>
      ${t.photo ? '' : `<blockquote class="src-answer"><span class="sa-who">${av(t.victim)}${esc(t.victim.name)} hat geantwortet – die Frage kennst du nicht:</span><span class="sa-text" id="satext">„${esc(t.answer)}“</span></blockquote>`}
      <div class="field"><label for="txt">${esc(pf.twistLabel)}</label>
        <input class="input" id="txt" maxlength="${t.max}" placeholder="${esc(pf.twistPlaceholder)}" enterkeyhint="send" autocomplete="off">
        <span class="count" id="cnt">0/${t.max}</span></div>
      ${t.joker ? `<button class="joker" id="joker" data-act="joker" aria-pressed="${t.joker.on}"><span class="jk">🃏</span><span><b>Joker setzen</b><small>Doppelte Punkte. Ohne Stimme verlierst du ${t.joker.loss}. Einmal pro Spiel.</small></span></button>` : ''}
      <div class="actions last"><button class="btn pink" data-act="submit">Verdrehen</button><p class="keys">Enter schickt ab</p></div>
      </div><div class="col-b">
      <p class="small">So sieht es nachher aus:</p>
      <div id="preview" class="compact">${postHTML(preview, { placeholder: pf.twistPlaceholder })}</div>
      </div>
    </div>`;
  },

  reveal() {
    const p = S.posts[S.revealIndex];
    const host = S.you.isHost;
    const suspect = S.suspect?.itemId === p.id;
    const rx = S.you.role !== 'tv' && !suspect;
    return `${topbar()}<div class="body reveal-wrap">
      <div class="dots">${Array.from({ length: S.total }, (_, i) => `<i class="${i <= S.revealIndex ? 'on' : ''}"></i>`).join('')}</div>
      <div class="reveal" id="reveal">
        <div class="notif" style="--pc:${PF_COLOR[p.platform]}">
          <span class="ni">${S.platform.icon}</span>
          <div><b>${esc(S.platform.name)}</b><span>Neuer Beitrag von ${esc(p.victim.name)}</span></div>
          <small>jetzt</small>
        </div>
        <div class="stage-a">
          <div class="who">${av(p.victim)}${esc(p.victim.name)} ${p.platform === 'photo' ? 'hat dieses Foto gewählt' : 'hat ehrlich geantwortet'}</div>
          ${p.platform === 'photo' ? photoHTML(p.photo, 'raw-photo') : `<p class="raw ${rawSize(p.answer)}" id="raw"></p>`}
        </div>
        <div class="stage-b">${postHTML(p)}</div>
        <div class="reactions" aria-hidden="true"></div>
      </div>
      ${suspect ? suspectHTML() : ''}
      ${rx || host ? `<div class="actions">${rx ? `<div class="rx-bar" role="group" aria-label="Reagieren">${S.reactions.map((e) => `<button data-rx="${e}" aria-label="Reaktion ${e}">${e}</button>`).join('')}</div>` : ''}
      ${host ? `<div class="host-bar">
        ${p.censored ? '' : `<button class="btn ghost" data-act="censor" data-id="${esc(p.id)}">Zensieren</button>`}
        <button class="btn" data-act="next">${S.revealIndex + 1 >= S.total ? 'Zur Abstimmung' : 'Nächster Beitrag'}</button>
      </div>` : ''}</div>` : ''}
    </div>`;
  },

  vote() {
    const voted = !!S.myVote;
    const canAny = S.posts.some((p) => p.canVote);
    const isAud = S.you.role === 'audience';
    const isTv = S.you.role === 'tv';
    const tag = (p) => p.censored ? 'Zensiert' : p.mine === 'victim' ? 'Deine Antwort' : p.mine === 'twister' ? 'Von dir verdreht' : '';
    return `${topbar()}<div class="body">
      <div class="prompt-card"><h1>${voted ? 'Stimme abgegeben' : 'Wer steht am schlimmsten da?'}</h1>
        <p class="lead">${voted ? 'Warte auf die anderen.' : canAny ? `Tipp auf den Beitrag, der am meisten wehtut.${isAud ? ' Das Publikum zählt gemeinsam als eine Stimme.' : ''}` : isTv ? 'Stimmt jetzt auf euren Handys ab.' : 'Diesmal darfst du nicht abstimmen.'}</p></div>
      ${doneList()}
      ${suspectHTML()}
      <div class="vote-list ${voted ? 'voted' : ''}">
        ${(isTv ? S.posts : [...S.posts].sort((a, b) => b.canVote - a.canVote)).map((p) => {
          const chosen = S.myVote === p.id;
          const blocked = !p.canVote;
          return `<button class="vote-item ${chosen ? 'chosen' : ''} ${blocked ? 'blocked' : ''}" data-vote="${esc(p.id)}" ${blocked || voted ? 'disabled' : ''}>
            ${tag(p) ? `<span class="tag">${tag(p)}</span>` : ''}
            ${postHTML(p, { mini: true })}
            ${chosen ? '<span class="stamp">Deine Stimme</span>' : ''}
          </button>`;
        }).join('')}
      </div>
      ${!voted && canAny ? '<p class="keys">Oder die Zahl auf der Tastatur drücken</p>' : ''}
      ${voted || !canAny ? hostSkip() : ''}
    </div>`;
  },

  results() {
    const host = S.you.isHost;
    const tv = S.you.role === 'tv';
    const players = [...S.players].sort((x, y) => y.score - x.score);
    const max = Math.max(1, ...players.map((p) => p.score));
    const old = (p) => S.scoreBefore?.[p.id] ?? p.score;
    const oldRank = [...S.players].sort((x, y) => old(y) - old(x)).map((p) => p.id);
    const burns = S.posts.filter((p) => p.burn);
    const rest = S.posts.filter((p) => !p.burn);
    const pts = (n) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
    const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    const voters = (p) => `<div class="voters">${p.voters.length || p.audienceVotes
      ? `${p.voters.map((v, j) => `<span class="vt" style="--j:${j}">${av(v)}</span>`).join('')}<span>${count(p.voters.length, 'Stimme', 'Stimmen')}${p.audienceVotes ? ` und ${p.audienceVotes} aus dem Publikum` : ''}</span>` : '<span>Keine Stimmen</span>'}${p.reactions ? `<span class="rxcount">${count(p.reactions, 'Reaktion', 'Reaktionen')}</span>` : ''}</div>`;
    const lines = (p) => `<div class="pts">
        <div class="line culprit">${av(p.twister)}<span class="nm">${esc(p.twister.name)} <small>hat verdreht${p.joker === 'won' ? ' · 🃏 Joker verdoppelt' : p.joker === 'lost' ? ' · 🃏 Joker verspielt' : ''}</small></span><b class="${p.twisterPts < 0 ? 'neg' : ''}">${pts(p.twisterPts)}</b></div>
        <div class="line">${av(p.victim)}<span class="nm">${esc(p.victim.name)} <small>Mitleidspunkte</small></span><b>+${p.victimPts}</b></div>
        ${p.suspectName ? `<div class="line">${p.caught ? '🕵️' : '🙈'}<span class="nm"><small>${p.caught ? `${esc(p.victim.name)} hat den Täter erkannt` : `${esc(p.victim.name)} hatte ${esc(p.suspectName)} in Verdacht`}</small></span><b>+${p.spyPts}</b></div>` : ''}
      </div>`;
    const question = (p) => (p.prompt ? `<p class="q">Die Frage war: <b>${esc(p.prompt)}</b></p>` : '');
    const fav = (p) => (p.audienceFavorite ? '<div class="badges"><span class="badge aud">Liebling des Publikums</span></div>' : '');
    return `${topbar({ timer: false })}<div class="body ${burns.length ? 'split' : ''}"><div class="col-a">
      <div class="prompt-card"><h1>${burns.length ? (S.round === S.totalRounds ? 'Der letzte Best Burn' : `Best Burn in Runde ${S.round}`) : 'Niemand hat eine Stimme bekommen'}</h1>
        ${S.multiplier > 1 ? '<p class="lead">Finale: Alle Punkte zählen doppelt.</p>' : ''}</div>
      ${burns.length ? `<div class="res-list">${burns.map((p) => `
        <section class="res hero" style="--n:${p.voters.length}">
          ${fav(p)}
          <div class="hero-post">${postHTML(p, { mini: true })}<span class="burn-stamp">🔥 Best Burn</span></div>
          ${voters(p)}
          ${lines(p)}
          ${question(p)}
          ${tv ? '' : `<button class="mini-btn ghosty" data-hl-round="${S.round}" data-hl-twist="${esc(p.twist || '')}">🖼️ Als Bild speichern</button>`}
        </section>`).join('')}</div>` : ''}
      </div><div class="col-b">
      <h2>Punktestand</h2>
      <div class="board" id="board">${players.map((p, i) => {
        const gain = p.score - old(p);
        const up = oldRank.indexOf(p.id) - i;
        return `<div class="brow ${p.id === S.you.id ? 'me' : ''}" style="--c:${esc(p.color)};--off:${S.round > 1 ? up : 0};--from:${Math.max(4, old(p) / max * 100)}%;--to:${Math.max(4, p.score / max * 100)}%">
          ${av(p)}<div class="track"><div class="fill"></div><div class="lbl"><span>${esc(p.name)}${up > 0 && S.round > 1 ? ' <span class="up">▲</span>' : ''}</span><span><span class="sc" data-from="${old(p)}" data-to="${p.score}">${p.score}</span>${gain ? ` <span class="gain">${pts(gain)}</span>` : ''}</span></div></div></div>`;
      }).join('')}</div>
      ${rest.length ? `<h2>Die anderen Beiträge</h2>
      <div class="res-more">${rest.map((p) => `<details class="more" ${tv ? 'open' : ''}><summary>${av(p.twister)}<span class="mt">${p.censored ? 'Vom Host zensiert' : esc(p.twist)}<small>${esc(p.twister.name)} über ${esc(p.victim.name)}${p.joker === 'lost' ? ', Joker verspielt' : ''}${p.caught ? ', erkannt' : ''}</small></span><b class="${p.twisterPts < 0 ? 'neg' : ''}">${pts(p.twisterPts)}</b></summary>
        <div class="res">${fav(p)}${postHTML(p, { mini: true })}${question(p)}${lines(p)}${voters(p)}</div></details>`).join('')}</div>` : ''}
      ${host ? `<div class="actions"><button class="btn" data-act="next">${S.isLastRound ? 'Endstand zeigen' : S.round + 1 === S.totalRounds ? 'Zum Finale' : 'Nächste Runde'}</button></div>`
        : `<p class="small">${esc(S.hostName || 'Der Host')} startet die nächste Runde.</p>`}
    </div></div>`;
  },

  end() {
    const r = S.ranking;
    const host = S.you.isHost;
    // Erst Platz 3, dann 2, dann der Sieger
    const pod = (p, place) => p ? `<div class="pod p${place}" style="--c:${esc(p.color)};--d:${place === 1 ? 2100 : place === 2 ? 1200 : 400}ms">
      <span class="av">${avInner(p)}</span><span class="nm">${esc(p.name)}</span>
      <div class="block"><span class="place">${place}</span><small>${p.score}</small></div></div>` : '<div></div>';
    const winner = r[0];
    return `${topbar({ timer: false })}<div class="body split"><div class="col-a">
      <div class="prompt-card winner"><h1>${winner ? `${esc(winner.name)} hat das Internet überlebt.` : 'Spiel vorbei'}</h1>
        <p class="winner-line">Alle anderen haben jetzt einen Ruf zu reparieren.</p></div>
      <div class="podium">${pod(r[1], 2)}${pod(r[0], 1)}${pod(r[2], 3)}</div>
      </div><div class="col-b">
      <section class="titles"><h2>Dafür seid ihr jetzt bekannt</h2>
        <ol>${r.map((p, i) => `<li class="${p.id === S.you.id ? 'me' : ''}" style="--c:${esc(p.color)};--i:${i}">${av(p)}<span class="tt"><span>${i + 1}. ${esc(p.name)}</span>${p.award ? `<b>${p.award.name}</b><small>${esc(p.award.text)}</small>` : ''}</span><span class="te">${p.award?.emoji || ''}</span></li>`).join('')}</ol></section>
      </div>
      ${S.highlights && S.highlights.length && S.you.role !== 'tv' ? `<section class="hl">
        <h2>Highlights</h2>
        <p class="small">Die Best Burns jeder Runde als Bild zum Teilen oder Speichern.</p>
        <div class="hl-list" id="hllist">${S.highlights.map((h, i) => `<button class="hl-item" data-hl="${i}" aria-label="Highlight Runde ${h.round}"><span class="hl-ph">Bild wird erstellt …</span></button>`).join('')}</div>
        ${S.highlights.length > 1 ? '<button class="btn ghost" data-act="hl-all">Alle Bilder speichern</button>' : ''}
      </section>` : ''}
      ${host ? '<button class="btn ghost danger" data-act="close">Raum schließen</button>' : `<p class="small" style="text-align:center">Startet ${esc(S.hostName || 'der Host')} ein neues Spiel, bekommst du hier einen Button zum Mitspielen.</p>`}
      <div class="actions">${host ? '<button class="btn" data-act="again">Noch ein Spiel</button>' : '<button class="btn ghost" data-act="leave">Raum verlassen</button>'}</div>
    </div>`;
  },
};

// ---------- Rendern ----------
function keyFor() {
  const parts = [S.phase, S.round, S.you.role, S.you.isHost];
  if (S.phase === 'answer' || S.phase === 'twist') parts.push(S.task?.type, S.task?.done, S.task?.prompt);
  if (S.phase === 'reveal') parts.push(S.revealIndex, S.posts[S.revealIndex]?.censored);
  if (S.phase === 'vote') parts.push(S.myVote, S.posts.map((p) => p.censored).join());
  // Lobby wird nie komplett neu aufgebaut: Spieler und Einstellungen werden direkt aktualisiert
  return parts.join('|');
}

function render() {
  if (!S) return renderHome();
  if (!S.you.role) return; // Beitritt läuft noch
  const key = keyFor();
  if (key !== screenKey) {
    const prev = screenKey.split('|')[0];
    screenKey = key;
    if (prev && prev !== S.phase && !['reveal', 'end'].includes(S.phase)) sfx.phase();
    const keepScroll = S.phase === 'vote' && prev === 'vote';
    const y = scrollY;
    const screen = S.you.role === 'invited' ? screens.invited : screens[S.phase];
    app.innerHTML = `<div class="screen p-${S.phase} ${keepScroll ? '' : 'enter'}">${screen()}</div>`;
    if (keepScroll) scrollTo(0, y); else scrollTo(0, 0);
    bind();
    after();
  }
  live();
}

// Teile, die sich ohne Neuaufbau ändern dürfen
// Spielerliste ohne Neuaufbau: nur Geändertes anfassen, nur Neue poppen rein
function chipHTML(p) {
  const badge = !p.connected ? 'kurz weg' : p.id === S.hostId ? 'Host' : p.id === S.you.id ? 'Du' : '';
  return `${av(p)}<span class="nm">${esc(p.name)}</span>${badge ? `<span class="badge">${badge}</span>` : ''}`;
}
function syncPlayers() {
  const list = $('#plist');
  if (!list) return;
  const ids = new Set(S.players.map((p) => p.id));
  $$('li[data-pid]', list).forEach((li) => { if (!ids.has(li.dataset.pid)) li.remove(); });
  let added = false;
  S.players.forEach((p, i) => {
    let li = $(`li[data-pid="${CSS.escape(p.id)}"]`, list);
    if (!li) {
      li = document.createElement('li');
      li.dataset.pid = p.id;
      li.className = 'pchip';
      if (list.dataset.ready) added = true;
    }
    const html = chipHTML(p);
    if (li.dataset.html !== html) { li.innerHTML = html; li.dataset.html = html; }
    li.classList.toggle('off', !p.connected);
    li.classList.toggle('tappable', p.id === S.you.id || S.you.isHost);
    if (list.children[i] !== li) list.insertBefore(li, list.children[i] || null);
  });
  $$('li.empty', list).forEach((li) => li.remove());
  for (let k = S.players.length; k < S.minPlayers; k++) {
    const e = document.createElement('li'); e.className = 'pchip empty'; e.textContent = 'frei'; list.appendChild(e);
  }
  if (added) sfx.join();
  list.dataset.ready = '1';
}
// Eigene Fragen: Liste und Hinweis ohne Neuaufbau aktualisieren
function syncCustom() {
  const box = $('#cq');
  if (!box || !S.custom) return;
  box.hidden = !S.settings.customQuestions;
  const c = S.custom;
  $('#cqinfo').textContent = `${c.total} ${c.total === 1 ? 'Frage' : 'Fragen'} aus der Runde im Topf. Sie kommen vor allen anderen dran, und niemand bekommt seine eigene.`
    + (S.you.role === 'player' ? ` Du hast ${c.mine.length} von ${c.max}.` : '');
  const list = $('#cqlist');
  if (!list) return;
  const sig = JSON.stringify(c.mine);
  if (list.dataset.sig === sig) return;
  list.dataset.sig = sig;
  list.innerHTML = c.mine.map((q) => `<li class="${q.used ? 'used' : ''}"><span>${esc(q.q)}</span>${q.used ? '<small>schon gespielt</small>' : ''}<button data-delq="${esc(q.id)}" aria-label="Frage löschen">✕</button></li>`).join('');
  const add = $('[data-act="addq"]');
  if (add) add.disabled = c.mine.length >= c.max;
}

// Gesperrt: spicy im Familienmodus, 18+ ohne Freischaltung
const catLocked = (c) => !!((S.settings.family && c.spicy) || (c.adult && (!S.settings.adult || S.settings.family)));

function syncSettings() {
  const st = S.settings;
  $$('[data-pf]').forEach((b) => { const on = st.platforms.includes(b.dataset.pf); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.disabled = !S.you.isHost; });
  const fin = $('[data-pffinal]');
  if (fin) { fin.classList.toggle('on', st.photoFinal); fin.setAttribute('aria-pressed', st.photoFinal); fin.disabled = !S.you.isHost; }
  $$('[data-cat]').forEach((b) => {
    const c = S.categories.find((x) => x.id === b.dataset.cat);
    const locked = catLocked(c);
    const on = st.categories.includes(c.id) && !locked;
    b.classList.toggle('on', on); b.classList.toggle('locked', locked);
    b.setAttribute('aria-pressed', on);
    b.disabled = !S.you.isHost || locked;
  });
  $$('.trow').forEach((row) => {
    const k = row.dataset.k; if (!k) return;
    const v = st.times[k]; const opts = S.timeOptions[k]; const i = opts.indexOf(v);
    $('.tv', row).textContent = fmtTime(k, v);
    $$('.tstep', row).forEach((b) => { b.disabled = +b.dataset.dir < 0 ? i <= 0 : i >= opts.length - 1; });
  });
  $$('[data-len]').forEach((b) => { const on = st.textLength === b.dataset.len; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $$('[data-glen]').forEach((b) => { const on = st.gameLength === b.dataset.glen; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const seen = $('#seen'); if (seen) seen.textContent = seenText();
  $$('[data-set]').forEach((sw) => { if (document.activeElement !== sw) sw.checked = !!st[sw.dataset.set]; });
}

function live() {
  syncProfile();
  syncSeenQuestions();
  if (S.phase === 'lobby') {
    const humans = S.players;
    syncPlayers();
    syncSettings();
    syncCustom();
    const pc = $('#pcount'); if (pc) pc.textContent = `Spieler ${humans.length}/${S.maxPlayers}`;
    const ac = $('#audcount'); if (ac) ac.textContent = S.audienceCount ? `${S.audienceCount} im Publikum` : 'Ab dem neunten Gast geht es ins Publikum.';
    const sb = $('#startbtn');
    if (sb) {
      const missing = Math.max(0, S.minPlayers - humans.length);
      sb.disabled = !!missing;
      sb.textContent = missing ? `Noch ${missing} Spieler fehlen` : 'Spiel starten';
    }
    const hw = $('#hostwait');
    if (hw && S.you.role === 'player') hw.textContent = `Du bist drin. ${S.hostName || 'Der Host'} startet gleich.`;
  }
  // Wenn jemand knapp zu spät nachreicht, sieht der Verdreher die neue Version sofort
  if (S.phase === 'twist' && S.task && !S.task.done) {
    const pv = $('#preview');
    if (pv) {
      const a = $('.ans', pv);
      if (a && S.task.answer && !a.classList.contains('photo') && a.textContent !== S.task.answer) {
        a.textContent = S.task.answer;
        const sa = $('#satext');
        if (sa) { sa.textContent = `„${S.task.answer}“`; sa.animate([{ color: 'var(--yellow)' }, { color: 'inherit' }], { duration: 900 }); }
        a.animate([{ background: 'var(--yellow)' }, { background: 'transparent' }], { duration: 900 });
      }
      const img = $('.photo img', pv);
      if (img && S.task.photo && img.getAttribute('src') !== S.task.photo.url) img.src = S.task.photo.url;
    }
  }
  const dl = $('#donelist');
  if (dl) {
    S.players.forEach((p, i) => { const li = dl.children[i]; if (li) { li.classList.toggle('done', p.done); const b = $('[data-poke]', li); if (b) b.disabled = !canPoke(p); } });
  }
  $$('[data-sus]').forEach((x) => x.setAttribute('aria-pressed', S.suspect?.picked === x.dataset.sus));
  $('#joker')?.setAttribute('aria-pressed', !!S.task?.joker?.on);
  tick();
}

// Roter Rand in den letzten fünf Sekunden – nur, wenn man selbst noch dran ist
function needsAction() {
  if (S.phase === 'answer' || S.phase === 'twist') return !!(S.task && !S.task.done);
  if (S.phase === 'vote') return !S.myVote && S.posts.some((p) => p.canVote);
  return false;
}
function edgeGlow(on) {
  const e = $('#edge');
  if (e.classList.contains('on') !== on) e.classList.toggle('on', on);
}

function tick() {
  const el = $('.timer');
  if (!el || !S || !S.deadline) { edgeGlow(false); return; }
  const total = el.dataset.total ? +el.dataset.total : (el.dataset.total = Math.max(1000, S.deadline - (Date.now() + offset)));
  const left = Math.max(0, S.deadline - (Date.now() + offset));
  el.style.setProperty('--p', Math.min(1, left / total).toFixed(3));
  el.querySelector('span').textContent = Math.ceil(left / 1000);
  el.classList.toggle('urgent', left < 10000 && S.phase !== 'reveal');
  const secs = Math.ceil(left / 1000);
  edgeGlow(S.phase !== 'reveal' && left > 0 && left <= 5000 && needsAction());
  const txt = $('#txt');
  if (txt && (S.phase === 'answer' || S.phase === 'twist') && S.task && !S.task.done) {
    // Kurz vor Schluss den aktuellen Stand sofort schicken
    if (left <= 1200 && !txt.dataset.flushed && txt.value.trim()) {
      txt.dataset.flushed = '1';
      send({ t: 'draft', text: txt.value, expect: expect() });
    }
  }
  if (S.phase !== 'reveal' && secs <= 5 && secs > 0 && secs !== tick.last) sfx.tick();
  tick.last = secs;
}
setInterval(tick, 250);

function bind() {
  $$('[data-act]').forEach((b) => b.addEventListener('click', () => act(b.dataset.act, b)));
  $$('[data-set]').forEach((sw) => sw.addEventListener('change', () => {
    // 18+ braucht ein zweites Tippen als Bestätigung
    if (sw.dataset.set === 'adult' && sw.checked && !sw.dataset.armed) {
      sw.checked = false;
      sw.dataset.armed = '1';
      toast('Sind alle hier 18 oder älter? Dann tipp nochmal.');
      setTimeout(() => { delete sw.dataset.armed; }, 4000);
      return;
    }
    delete sw.dataset.armed;
    send({ t: 'settings', patch: { [sw.dataset.set]: sw.checked } });
  }));
  $$('[data-photo]').forEach((b) => b.addEventListener('click', () => {
    vibrate(15);
    photoChoice = +b.dataset.photo;
    send({ t: 'draft', photo: photoChoice, expect: expect() });
    $$('#pgrid .pg-item').forEach((x) => x.classList.toggle('sel', x === b));
    const ok = $('#photook'); ok.disabled = false; ok.textContent = 'Dieses Foto nehmen';
  }));
  const pfile = $('#pfile');
  if (pfile) {
    pfile.addEventListener('change', async () => {
      const file = pfile.files && pfile.files[0];
      if (!file) return;
      const tile = $('#pgup');
      const ok = $('#photook');
      tile.classList.add('busy');
      $$('#pgrid .pg-item').forEach((x) => x.classList.toggle('sel', x === tile));
      ok.disabled = true; ok.textContent = 'Foto wird hochgeladen …';
      // Sofort hochladen – zählt auch, wenn die Zeit abläuft, bevor du bestätigst
      const job = (async () => {
        const blob = await shrinkPhoto(file);
        if (!blob) throw new Error('Das Foto konnte nicht gelesen werden.');
        const preview = URL.createObjectURL(blob);
        if (tile.isConnected) {
          tile.innerHTML = `<img src="${preview}" alt="Dein Foto"><span class="pg-tag">Lädt hoch …</span>`;
          tile.appendChild(pfile);
        }
        const res = window.__fakeUpload
          ? await window.__fakeUpload(blob)
          : await fetch(`/api/photo/${S.code}?pid=${encodeURIComponent(myId)}`, { method: 'POST', body: blob, headers: { 'content-type': 'image/jpeg' } })
            .then((r) => r.json()).catch(() => ({ error: 'Hochladen hat nicht geklappt. Prüf deine Verbindung.' }));
        if (!res.ok) throw new Error(res.error || 'Hochladen hat nicht geklappt.');
        if (res.late) toast('Knapp! Dein Foto zählt noch.');
        return true;
      })();
      photoChoice = { job };
      try {
        await job;
        const tag = $('#pgup .pg-tag');
        if (tag) tag.textContent = 'Dein Foto ✓';
        if (ok.isConnected) { ok.disabled = false; ok.textContent = 'Eigenes Foto nehmen'; }
      } catch (err) {
        toast(err.message);
        photoChoice = null;
        if (ok.isConnected) { ok.disabled = false; ok.textContent = 'Foto auswählen'; }
        if (tile.isConnected) tile.innerHTML = '<span class="pg-up-inner"><span class="ico">🖼️</span>Nochmal versuchen</span>', tile.appendChild(pfile);
      } finally {
        tile.classList.remove('busy');
      }
    });
    // Schon hochgeladenes Foto (z. B. nach Neuladen) direkt auswählbar
    if (S.task?.uploaded) {
      $('#pgup').addEventListener('click', (e) => {
        if (e.target === pfile) return;
        if (photoChoice && photoChoice.job) return;
        e.preventDefault();
        photoChoice = { job: Promise.resolve(true) };
        $$('#pgrid .pg-item').forEach((x) => x.classList.toggle('sel', x.id === 'pgup'));
        const ok = $('#photook'); ok.disabled = false; ok.textContent = 'Eigenes Foto nehmen';
      });
    }
  }
  $$('[data-vote]').forEach((b) => b.addEventListener('click', () => { vibrate(30); sfx.stamp(); send({ t: 'vote', itemId: b.dataset.vote }); }));
  $$('[data-hl]').forEach((b) => b.addEventListener('click', () => saveHighlight(S.highlights[+b.dataset.hl])));
  $('#cqlist')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-delq]');
    if (b) send({ t: 'delq', qid: b.dataset.delq });
  });
  $('#cqtxt')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); act('addq'); } });
  $$('[data-hl-round]').forEach((b) => b.addEventListener('click', () => {
    const h = (S.highlights || []).find((x) => String(x.round) === b.dataset.hlRound && (x.twist || '') === b.dataset.hlTwist);
    if (h) saveHighlight(h); else toast('Das Bild ist gleich fertig.');
  }));
  $$('[data-poke]').forEach((b) => b.addEventListener('click', () => { vibrate(10); sfx.pop(); send({ t: 'poke', playerId: b.dataset.poke }); toast('Angestupst'); }));
  $$('[data-sus]').forEach((b) => b.addEventListener('click', () => { vibrate(15); sfx.stamp(); send({ t: 'suspect', playerId: b.dataset.sus }); }));
  $$('[data-rx]').forEach((b) => b.addEventListener('click', () => {
    const e = b.dataset.rx;
    vibrate(6); sfx.pop();
    b.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 220 });
    floatReaction(e, me()?.color, true);
    send({ t: 'react', emoji: e });
  }));
  $$('[data-glen]').forEach((b) => b.addEventListener('click', () => {
    vibrate(8);
    send({ t: 'settings', patch: { gameLength: b.dataset.glen } });
  }));
  $$('[data-len]').forEach((b) => b.addEventListener('click', () => {
    vibrate(8);
    send({ t: 'settings', patch: { textLength: b.dataset.len } });
  }));
  $$('[data-time]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.time;
    const opts = S.timeOptions[k];
    const i = opts.indexOf(S.settings.times[k]) + +b.dataset.dir;
    if (i < 0 || i >= opts.length) return;
    vibrate(8);
    send({ t: 'settings', patch: { times: { [k]: opts[i] } } });
  }));
  $$('[data-pf]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.pf;
    const cur = S.settings.platforms;
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    if (!next.length) { toast('Mindestens eine Plattform muss dabei sein.'); return; }
    vibrate(10);
    send({ t: 'settings', patch: { platforms: next } });
  }));
  $('[data-pffinal]')?.addEventListener('click', () => { vibrate(10); send({ t: 'settings', patch: { photoFinal: !S.settings.photoFinal } }); });
  $$('[data-cat]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.cat;
    const cur = S.settings.categories.filter((c) => !catLocked(S.categories.find((x) => x.id === c) || {}));
    const next = cur.includes(id) ? cur.filter((c) => c !== id) : [...cur, id];
    if (!next.length) { toast('Mindestens eine Kategorie muss dabei sein.'); return; }
    vibrate(10);
    send({ t: 'settings', patch: { categories: next } });
  }));
  const plist = $('#plist');
  if (plist) {
    plist.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-pid]');
      if (!chip) return;
      const pid = chip.dataset.pid;
      if (pid === S.you.id) { openProfile(); return; }
      if (!S.you.isHost) return;
      if (chip.classList.contains('confirm')) { send({ t: 'kick', playerId: pid }); return; }
      $$('.pchip.confirm', plist).forEach((c) => c.classList.remove('confirm'));
      chip.classList.add('confirm');
      setTimeout(() => chip.classList.remove('confirm'), 2500);
    });
  }

  const txt = $('#txt');
  if (txt) {
    const cnt = $('#cnt');
    const tw = $('#preview .tw');
    const ph = S.platform?.twistPlaceholder || '';
    const update = () => {
      cnt.textContent = `${txt.value.length}/${txt.maxLength}`;
      if (tw) {
        let v = txt.value.trim();
        if (S.platform.id === 'social' && v) v = '#' + v.replace(/^#+/, '').split(/[\s#]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
        tw.textContent = v || ph;
        $('#preview .post').classList.toggle('placeholder', !v);
      }
    };
    txt.addEventListener('input', update);
    // Zwischenstand an den Server, falls die Zeit abläuft
    let draftTimer = null;
    txt.addEventListener('input', () => {
      clearTimeout(draftTimer);
      const tag = expect();
      draftTimer = setTimeout(() => send({ t: 'draft', text: txt.value, expect: tag }), 250);
    });
    txt.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); act('submit'); } });
    update();
  }
}

// Am PC geht alles auch mit der Tastatur: Enter für weiter, Zahlen zum Abstimmen, Reagieren und Raten
const isPC = matchMedia('(min-width: 960px) and (hover: hover) and (pointer: fine)');
addEventListener('keydown', (e) => {
  if (!S || !isPC.matches || e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('#sheet.open')) return;
  if (document.activeElement && document.activeElement !== document.body) {
    if (document.activeElement.matches('input, textarea, select, summary, a')) return;
    if (e.key === 'Enter') return; // der angewählte Knopf reagiert selbst
  }
  if (e.key === 'Enter' && ['reveal', 'results'].includes(S.phase)) { const b = $('.actions [data-act="next"]'); if (b) { e.preventDefault(); b.click(); } return; }
  if (!/^[1-9]$/.test(e.key)) return;
  const list = S.phase === 'vote' ? $$('[data-vote]:not(:disabled)') : S.phase === 'reveal' ? $$('[data-rx]') : S.phase === 'answer' ? $$('[data-photo]') : [];
  const b = list[e.key - 1];
  if (b) { e.preventDefault(); b.click(); }
});

// Bilder einfügen (Strg+V) oder ins Fenster ziehen: fürs Foto-Finale und fürs Profilbild
const photoInput = () => $('#sheet.open #pffile') || $('#pfile');
function takeImage(files) {
  const input = photoInput();
  if (!input) return;
  if ($('#pgup.busy')) { toast('Das letzte Foto lädt noch hoch.'); return; }
  const file = [...files].find((x) => x.type.startsWith('image/'));
  if (!file) { toast('Das ist kein Bild. Nimm zum Beispiel ein JPG oder PNG.'); return; }
  const dt = new DataTransfer();
  dt.items.add(file);
  input.files = dt.files;
  input.dispatchEvent(new Event('change'));
}
addEventListener('paste', (e) => {
  if (!photoInput() || !e.clipboardData) return;
  if (e.clipboardData.files.length) { e.preventDefault(); takeImage(e.clipboardData.files); }
  else if (!e.target.closest?.('input, textarea')) toast('In der Zwischenablage ist kein Bild.');
});
const dropping = (on) => document.body.classList.toggle('dropping', on);
const hasFiles = (e) => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');
addEventListener('dragover', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault(); // sonst öffnet der Browser das Bild und man fliegt aus dem Spiel
  e.dataTransfer.dropEffect = photoInput() ? 'copy' : 'none';
  dropping(!!photoInput());
});
addEventListener('dragleave', (e) => { if (!e.relatedTarget) dropping(false); });
addEventListener('drop', (e) => {
  dropping(false);
  if (!hasFiles(e)) return;
  e.preventDefault();
  takeImage(e.dataTransfer.files);
});

async function act(name, el) {
  switch (name) {
    case 'share': {
      const url = `${location.origin}/?r=${S?.code || session?.code}`;
      const data = { title: 'Ruf Ruiniert', text: `Spiel mit! Raumcode ${S?.code}`, url };
      try {
        if (navigator.share) await navigator.share(data);
        else { await navigator.clipboard.writeText(url); toast('Link kopiert'); }
      } catch { /* abgebrochen */ }
      break;
    }
    case 'start': send({ t: 'start' }); break;
    case 'tvlink': {
      const url = `${location.origin}/?tv=${S.code}`;
      try {
        if (navigator.share) await navigator.share({ title: 'Ruf Ruiniert auf dem großen Bildschirm', text: 'Diesen Link am TV oder Laptop öffnen', url });
        else { await navigator.clipboard.writeText(url); toast('TV-Link kopiert – am Laptop oder TV öffnen'); }
      } catch { /* abgebrochen */ }
      break;
    }
    case 'submit': {
      const v = $('#txt')?.value.trim();
      if (!v) { toast('Schreib erst etwas.'); $('#txt')?.focus(); return; }
      vibrate(25);
      send({ t: 'submit', text: v, expect: expect() });
      sfx.send();
      el && (el.disabled = true);
      break;
    }
    case 'next': send({ t: 'next', expect: { ...expect(), revealIndex: S.phase === 'reveal' ? S.revealIndex : undefined } }); break;
    case 'photo-ok': {
      if (photoChoice === null) return;
      vibrate(25); sfx.send();
      if (typeof photoChoice === 'number') { send({ t: 'photo', index: photoChoice, expect: expect() }); break; }
      const tag = expect();
      el.disabled = true; el.textContent = 'Wird übernommen …';
      try {
        await photoChoice.job;
        send({ t: 'photo', upload: true, expect: tag });
      } catch { /* Fehler wurde schon angezeigt */ }
      break;
    }
    case 'censor': send({ t: 'censor', itemId: el.dataset.id }); toast('Beitrag zensiert'); break;
    case 'again': send({ t: 'again' }); break;
    case 'joinnext': vibrate(20); sfx.join(); send({ t: 'joinnext' }); break;
    case 'declinenext': send({ t: 'declinenext' }); leave(); break;
    case 'addq': {
      const inp = $('#cqtxt');
      const v = inp?.value.trim();
      if (!v) { toast('Schreib zuerst eine Frage.'); inp?.focus(); return; }
      send({ t: 'addq', text: v });
      inp.value = '';
      vibrate(10);
      break;
    }
    case 'hl-all':
      for (let i = 0; i < S.highlights.length; i++) { await saveHighlight(S.highlights[i]); await wait(400); }
      break;
    case 'resetseen':
      store.del('rr-seen');
      send({ t: 'settings', patch: { resetSeen: true } });
      toast('Alle Fragen sind wieder im Spiel.');
      break;
    case 'joker': {
      const on = el.getAttribute('aria-pressed') !== 'true';
      vibrate(on ? [20, 30, 40] : 10); if (on) sfx.stamp(); else sfx.pop();
      send({ t: 'joker', on, expect: expect() });
      break;
    }
    case 'swap': vibrate(10); send({ t: 'swap', expect: expect() }); break;
    case 'close':
      // Zweimal tippen, damit niemand aus Versehen alle rauswirft
      if (!el.classList.contains('armed')) {
        el.classList.add('armed');
        el.textContent = 'Wirklich schließen? Nochmal tippen';
        vibrate(20);
        setTimeout(() => { if (el.isConnected) { el.classList.remove('armed'); el.textContent = 'Raum schließen'; } }, 3000);
        return;
      }
      send({ t: 'close' });
      break;
    case 'leave': leave(); break;
    case 'mute':
      muted = !muted;
      store.set('rr-mute', muted ? '1' : '0');
      el.textContent = muted ? '🔇' : '🔊';
      el.setAttribute('aria-label', muted ? 'Ton einschalten' : 'Ton ausschalten');
      if (!muted) sfx.send();
      break;
    case 'other': break;
  }
}

// Effekte nach dem Neuaufbau
function after() {
  if (S.phase !== 'reveal') { document.body.classList.remove('stage-dark'); $('#rxlayer')?.replaceChildren(); }
  roundIntro();
  if (S.phase === 'lobby') drawQR();
  if (S.phase === 'reveal') playReveal();
  if (S.phase === 'results') playResults();
  if (S.phase === 'end') { confetti(); if (!reduceMotion) sfx.drum(2.1); sfx.fanfare(); drawHighlightThumbs(); }
  if ((S.phase === 'answer' || (S.phase === 'twist' && isPC.matches)) && S.task && !S.task.done && $('#txt')) setTimeout(() => $('#txt')?.focus({ preventScroll: true }), 350);
}

// Auszählung: Stimmen fallen einzeln, dann der Stempel, dann der Täter. Zeiten passen zu .res.hero im CSS.
async function playResults() {
  const board = $('#board');
  const hero = $('.res.hero');
  if (!reduceMotion) $$('.sc', board).forEach((x) => { x.textContent = x.dataset.from; });
  const go = () => {
    board.classList.add('go');
    if (!reduceMotion) $$('.sc', board).forEach((x) => countScore(x));
  };
  // Der Punktestand läuft erst los, wenn man ihn sieht
  const start = () => {
    if (!board.isConnected) return;
    if (!('IntersectionObserver' in window) || S.you.role === 'tv') return go();
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { threshold: 0.4 });
    io.observe(board);
  };
  if (!hero || reduceMotion) return start();
  const n = $$('.vt', hero).length;
  await wait(500);
  for (let i = 0; i < n; i++) { if (!hero.isConnected) return; sfx.drop(i); await wait(220); }
  await wait(250); if (!hero.isConnected) return;
  sfx.slam(); vibrate([30, 30, 60]);
  await wait(500); if (!hero.isConnected) return;
  sfx.notif();
  start();
}
function countScore(el) {
  const a = +el.dataset.from, b = +el.dataset.to, t0 = performance.now() + 350;
  const step = (t) => {
    const k = Math.max(0, Math.min(1, (t - t0) / 1000));
    el.textContent = Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3)));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function drawQR() {
  const box = $('#qr');
  if (!box) return;
  const url = `${location.origin}/?r=${S.code}`;
  const draw = () => {
    if (!window.qrcode) return false;
    const qr = window.qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    return true;
  };
  if (!draw()) {
    box.innerHTML = '<span class="qr-fallback">QR-Code lädt …</span>';
    let tries = 0;
    const iv = setInterval(() => { if (draw() || ++tries > 20) { clearInterval(iv); if (!window.qrcode) box.innerHTML = '<span class="qr-fallback">QR-Code nicht verfügbar. Nutzt den Code.</span>'; } }, 300);
  }
}

// Der große Moment: Push-Benachrichtigung, Antwort tippt sich ein,
// fliegt in den Beitrag, der Zusammenhang knallt rein, Reaktionen steigen auf.
const PF_COLOR = { social: '#2F9BFF', news: '#E3262F', crowd: '#12B76A', checkin: '#FF5A36', job: '#0A4FA8', video: '#FF2D2D', photo: '#FF3D7F', classifieds: '#F2A900', dating: '#FF4F8B', recipe: '#E8702A', chat: '#1FAF6E', forum: '#7C4DFF', quote: '#FF8C42', police: '#1D3A8A' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function playReveal() {
  const el = $('#reveal');
  const p = S.posts[S.revealIndex];
  const key = `${S.round}-${S.revealIndex}`;
  const seen = lastRevealKey === key;
  lastRevealKey = key;
  document.body.classList.add('stage-dark');
  if (reduceMotion || seen || p.censored) { el.classList.add('s-post', 's-slam', 'done'); return; }
  const alive = () => el.isConnected;

  // 1) Benachrichtigung
  el.classList.add('s-notif');
  sfx.notif(); vibrate(15);
  await wait(650); if (!alive()) return;

  // 2) Antwort tippt sich ein
  el.classList.add('s-type');
  const raw = $('#raw', el);
  if (raw) {
    const text = p.answer || '';
    // Lange Antworten tippen schneller (mehrere Zeichen pro Schritt), max. ca. 2,2 Sek.
    const steps = Math.min(text.length, 90);
    const per = Math.ceil(text.length / Math.max(1, steps));
    const step = Math.max(16, Math.min(45, 2200 / Math.max(1, steps)));
    for (let i = per; i < text.length + per; i += per) {
      raw.innerHTML = esc(text.slice(0, i)) + '<span class="caret"></span>';
      if ((i / per) % 2) sfx.key();
      await wait(step); if (!alive()) return;
    }
    raw.innerHTML = esc(text);
    await wait(750);
  } else {
    await wait(1300);
  }
  if (!alive()) return;

  // 3) Antwort fliegt in den Beitrag (FLIP), Rahmen baut sich auf
  const from = raw || $('.raw-photo', el);
  const to = $('.stage-b .ans', el);
  el.classList.remove('s-notif');
  el.classList.add('s-post');
  sfx.whoosh();
  const post = $('.stage-b .post', el);
  post.animate([
    { clipPath: 'inset(48% 0 48% 0 round 18px)', opacity: 0.2 },
    { clipPath: 'inset(0 0 0 0 round 18px)', opacity: 1 },
  ], { duration: 520, easing: 'cubic-bezier(.3,.9,.25,1)' });
  if (from && to) {
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const sc = Math.max(0.3, Math.min(3, a.width / Math.max(1, b.width)));
    to.style.transformOrigin = 'top left';
    to.animate([
      { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${sc})`, color: '#F5F5FF' },
      { transform: 'none' },
    ], { duration: 620, easing: 'cubic-bezier(.3,.9,.25,1)' });
  }
  await wait(700); if (!alive()) return;

  // 4) Der Zusammenhang knallt rein
  el.classList.add('s-slam');
  const f = $('#flash');
  f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  vibrate([40, 30, 70]);
  sfx.slam();
  await wait(550); if (!alive()) return;

  // 5) Reaktionen und Like-Zähler
  burstReactions($('.reactions', el));
  $$('.stage-b .likes', el).forEach((l) => countUp(l));
  el.classList.add('done');
}

// Eine Live-Reaktion steigt am rechten Rand hoch
function floatReaction(emoji, color, mine = false) {
  if (!S || S.phase !== 'reveal' || reduceMotion) return;
  let layer = $('#rxlayer');
  if (!layer) { layer = document.createElement('div'); layer.id = 'rxlayer'; document.body.appendChild(layer); }
  if (layer.childElementCount > 40) return;
  const r = document.createElement('span');
  r.textContent = emoji;
  if (color) r.style.setProperty('--c', color);
  r.style.right = `${4 + Math.random() * (mine ? 30 : 46)}%`;
  layer.appendChild(r);
  const drift = (Math.random() - 0.5) * 70;
  r.animate([
    { transform: 'translate(0, 0) scale(.5)', opacity: 0 },
    { transform: `translate(${drift * 0.3}px, -60px) scale(1.2)`, opacity: 1, offset: 0.15 },
    { transform: `translate(${drift}px, -${260 + Math.random() * 200}px) scale(.95)`, opacity: 0 },
  ], { duration: 1800 + Math.random() * 900, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => r.remove();
}

function burstReactions(box) {
  if (!box) return;
  const set = ['😱', '😂', '💀', '🔥', '🙈', '😬', '👀', '🤡', '😭'];
  for (let i = 0; i < 12; i++) {
    setTimeout(() => {
      if (!box.isConnected) return;
      const r = document.createElement('span');
      r.textContent = set[Math.floor(Math.random() * set.length)];
      r.style.left = `${i % 2 ? -3 + Math.random() * 9 : 85 + Math.random() * 9}%`;
      box.appendChild(r);
      const drift = (Math.random() - 0.5) * 24;
      r.animate([
        { transform: 'translate(0, 0) scale(.4)', opacity: 0 },
        { transform: `translate(${drift * 0.3}px, -60px) scale(1.15)`, opacity: 1, offset: 0.2 },
        { transform: `translate(${drift}px, -${240 + Math.random() * 120}px) scale(.9) rotate(${drift / 3}deg)`, opacity: 0 },
      ], { duration: 1600 + Math.random() * 900, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => r.remove();
      if (i % 3 === 0) sfx.pop();
    }, i * 90);
  }
}

function countUp(el) {
  const n = +el.dataset.n, icon = el.dataset.icon;
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / 1100);
    el.textContent = `${icon} ${fmt(Math.round(n * (1 - Math.pow(1 - k, 3))))}`;
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- Profil anpassen ----------
async function squareImage(file, size = 256) {
  let src = null;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* Fallback */ }
  if (!src) {
    src = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Dieses Bild kann dein Browser nicht öffnen.'));
      img.src = URL.createObjectURL(file);
    });
  }
  const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
  const side = Math.min(w, h);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d').drawImage(src, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size);
  return new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.85));
}

function openProfile() {
  if ($('#sheet') || !S.profileOptions) return;
  const o = document.createElement('div');
  o.id = 'sheet';
  o.innerHTML = `<div class="sheet-bg" data-close></div>
    <div class="sheet" role="dialog" aria-label="Profil anpassen">
      <div class="sheet-grip"></div>
      <div class="sheet-head"><span class="av xl" id="pfav"></span>
        <div class="field" style="flex:1"><label for="pfname">Name</label>
          <input class="input" id="pfname" maxlength="16" enterkeyhint="done" autocomplete="off"></div></div>
      <div class="row">
        <label class="btn ghost sm"><input type="file" accept="image/*" id="pffile" hidden>📷 Eigenes Bild</label>
        <button class="btn ghost sm" id="pfclear">Bild entfernen</button>
      </div>
      <h3>Emoji</h3>
      <div class="emo-grid">${S.profileOptions.avatars.map((a) => `<button data-emo="${a}">${a}</button>`).join('')}</div>
      <h3>Farbe</h3>
      <div class="col-grid">${S.profileOptions.colors.map((c) => `<button data-col="${c}" style="--c:${c}" aria-label="Farbe ${c}"></button>`).join('')}</div>
      <button class="btn" data-close>Fertig</button>
    </div>`;
  document.body.appendChild(o);
  requestAnimationFrame(() => o.classList.add('open'));
  const name = $('#pfname', o);
  name.value = me()?.name || '';
  const saveName = () => { const v = name.value.trim(); if (v && v !== me()?.name) send({ t: 'profile', patch: { name: v } }); };
  name.addEventListener('change', saveName);
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); name.blur(); } });
  $$('[data-emo]', o).forEach((b) => b.addEventListener('click', () => { vibrate(8); send({ t: 'profile', patch: { avatar: b.dataset.emo } }); }));
  $$('[data-col]', o).forEach((b) => b.addEventListener('click', () => { vibrate(8); send({ t: 'profile', patch: { color: b.dataset.col } }); }));
  $('#pfclear', o).addEventListener('click', () => send({ t: 'profile', patch: { clearPhoto: true } }));
  $('#pffile', o).addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const avEl = $('#pfav', o);
    avEl.classList.add('busy');
    try {
      const blob = await squareImage(file);
      if (!blob) throw new Error('Das Bild konnte nicht gelesen werden.');
      const res = window.__fakeAvatar
        ? await window.__fakeAvatar(blob)
        : await fetch(`/api/avatar/${S.code}?pid=${encodeURIComponent(myId)}`, { method: 'POST', body: blob, headers: { 'content-type': 'image/jpeg' } })
          .then((r) => r.json()).catch(() => ({ error: 'Hochladen hat nicht geklappt. Prüf deine Verbindung.' }));
      if (!res.ok) throw new Error(res.error || 'Hochladen hat nicht geklappt.');
    } catch (err) {
      toast(err.message);
    } finally {
      avEl.classList.remove('busy');
      e.target.value = '';
    }
  });
  const close = () => { saveName(); o.classList.remove('open'); setTimeout(() => o.remove(), 300); };
  $$('[data-close]', o).forEach((b) => b.addEventListener('click', close));
  syncProfile();
}

function syncProfile() {
  const o = $('#sheet');
  if (!o) return;
  const p = me();
  if (!p || !S.profileOptions) { o.remove(); return; }
  const avEl = $('#pfav', o);
  avEl.style.setProperty('--c', p.color);
  const inner = avInner(p);
  if (avEl.dataset.inner !== inner) { avEl.innerHTML = inner; avEl.dataset.inner = inner; }
  $('#pfclear', o).hidden = !p.avatarUrl;
  $$('[data-emo]', o).forEach((b) => b.classList.toggle('on', !p.avatarUrl && b.dataset.emo === p.avatar));
  $$('[data-col]', o).forEach((b) => b.classList.toggle('on', b.dataset.col === p.color));
  const name = $('#pfname', o);
  if (document.activeElement !== name) name.value = p.name;
}

// ---------- Highlight-Bilder (Canvas, 1080 × 1350) ----------
const PF_ACCENT = { social: '#1A7CE8', news: '#B3141C', crowd: '#0D7A48', checkin: '#E0401C', job: '#0A4FA8', video: '#D81F1F', photo: '#E0266A', classifieds: '#9A6A00', dating: '#D61F65', recipe: '#B8501A', chat: '#0E7A4B', forum: '#5B2FD6', quote: '#C2571A', police: '#1D3A8A' };
function loadImg(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    if (/^https?:/.test(src) && !src.startsWith(location.origin)) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
function wrapLines(ctx, text, maxW, maxLines) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    if (lines.length === maxLines) break;
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, ' …');
  return lines;
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

async function renderHighlight(h) {
  const F = '"Bricolage Grotesque", system-ui, sans-serif';
  try { await document.fonts.load(`800 40px ${F}`); } catch { /* egal */ }
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  // Hintergrund
  ctx.fillStyle = '#3423E8'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = '#fff';
  for (let i = -H; i < W; i += 90) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 45, 0); ctx.lineTo(i + 45 + H * 0.7, H); ctx.lineTo(i + H * 0.7, H); ctx.fill(); }
  ctx.restore();
  // Logo
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#F5F5FF'; ctx.font = `800 64px ${F}`; ctx.fillText('Ruf', 70, 120);
  ctx.save(); ctx.translate(190, 120); ctx.rotate(-0.05); ctx.fillStyle = '#FFE14D'; ctx.fillText('Ruiniert', 0, 0); ctx.restore();
  // Badge
  const badge = `🔥 Best Burn · ${h.platform === 'photo' ? 'Finale' : `Runde ${h.round}`}`;
  ctx.font = `800 34px ${F}`;
  const bw = ctx.measureText(badge).width + 48;
  ctx.fillStyle = '#FF3D7F'; rr(ctx, W - 70 - bw, 72, bw, 64, 32); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#17134D'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillText(badge, W - 70 - bw + 24, 116);
  // Karte
  const pf = { social: ['🐤', 'Piepser'], news: ['📰', 'Eilmeldung24'], crowd: ['💸', 'Spendierhosen'], checkin: ['📍', 'Hingegangen'], job: ['💼', 'KarriereKontakt'], video: ['▶️', 'GuckTube'], photo: ['📸', 'Knipsgram'], classifieds: ['🏷️', 'Ramschmarkt'], dating: ['💘', 'Herzklopfen'], recipe: ['🍳', 'Kochlöffel'], chat: ['💬', 'Hausflur-Chat'], forum: ['🤔', 'Weißwer?'], quote: ['🌅', 'Weisheit des Tages'], police: ['🚨', 'Polizeibericht'] }[h.platform];
  const cx = 70, cy = 190, cw = W - 140, ch = 920;
  ctx.fillStyle = '#17134D'; rr(ctx, cx, cy + 14, cw, ch, 40); ctx.fill();
  ctx.save(); rr(ctx, cx, cy, cw, ch, 40); ctx.clip();
  ctx.fillStyle = '#fff'; ctx.fillRect(cx, cy, cw, ch);
  ctx.fillStyle = PF_COLOR[h.platform]; ctx.fillRect(cx, cy, cw, 96);
  ctx.fillStyle = '#fff'; ctx.font = `800 40px ${F}`; ctx.fillText(`${pf[0]}  ${pf[1]}`, cx + 40, cy + 63);
  // Autor
  let y = cy + 150;
  const av = await loadImg(h.victim.avatarUrl);
  ctx.save(); ctx.beginPath(); ctx.arc(cx + 80, y + 10, 44, 0, Math.PI * 2); ctx.fillStyle = h.victim.color; ctx.fill(); ctx.clip();
  if (av) ctx.drawImage(av, cx + 36, y - 34, 88, 88);
  else { ctx.font = `52px ${F}`; ctx.textAlign = 'center'; ctx.fillText(h.victim.avatar, cx + 80, y + 28); ctx.textAlign = 'left'; }
  ctx.restore();
  ctx.fillStyle = '#17134D'; ctx.font = `800 40px ${F}`; ctx.fillText(h.victim.name, cx + 144, y + 24);
  y += 100;
  const pad = cx + 40, tw = cw - 80;
  const accent = PF_ACCENT[h.platform];
  const twistBlock = (size, lines) => {
    ctx.fillStyle = accent; ctx.font = `800 ${size}px ${F}`;
    for (const l of wrapLines(ctx, h.twist, tw, lines)) { y += size * 1.15; ctx.fillText(l, pad, y); }
  };
  const answerBlock = (size, lines, label) => {
    if (label) { y += 50; ctx.fillStyle = '#6a6790'; ctx.font = `700 28px ${F}`; ctx.fillText(label, pad, y); }
    ctx.fillStyle = '#17134D'; ctx.font = `500 ${size}px ${F}`;
    for (const l of wrapLines(ctx, h.answer, tw, lines)) { y += size * 1.3; ctx.fillText(l, pad, y); }
  };
  if (h.platform === 'photo') {
    const img = await loadImg(h.photo?.url);
    const ph = 520;
    if (img) {
      const s = Math.max(cw / img.width, ph / img.height);
      // Nur den passenden Ausschnitt zeichnen, sonst ragt das Foto über Name und Bildunterschrift
      ctx.drawImage(img, (img.width - cw / s) / 2, (img.height - ph / s) / 2, cw / s, ph / s, cx, y, cw, ph);
    } else { ctx.fillStyle = '#e4e2f3'; ctx.fillRect(cx, y, cw, ph); ctx.font = `120px ${F}`; ctx.fillText('📸', cx + cw / 2 - 60, y + ph / 2 + 40); }
    y += ph + 10;
    ctx.fillStyle = '#17134D'; ctx.font = `800 40px ${F}`;
    for (const l of wrapLines(ctx, `${h.victim.name}: ${h.twist}`, tw, 3)) { y += 50; ctx.fillText(l, pad, y); }
  } else if (h.platform === 'quote') {
    ctx.fillStyle = '#17134D'; ctx.font = `italic 600 56px Georgia, serif`;
    for (const l of wrapLines(ctx, `„${h.answer}“`, tw, 7)) { y += 72; ctx.fillText(l, pad, y); }
    y += 30; ctx.fillStyle = accent; ctx.font = `800 48px ${F}`;
    for (const l of wrapLines(ctx, `— ${h.twist}`, tw, 2)) { y += 58; ctx.fillText(l, pad, y); }
  } else if (h.platform === 'social') {
    ctx.fillStyle = '#17134D'; ctx.font = `500 50px ${F}`;
    for (const l of wrapLines(ctx, h.answer, tw, 6)) { y += 64; ctx.fillText(l, pad, y); }
    y += 20; twistBlock(56, 2);
  } else {
    const labels = { news: ['', 'Kommentar:'], crowd: ['Spendenprojekt', 'Unterstützer sagt:'], checkin: ['📍', 'Bewertung:'], job: ['Profil von', 'Besondere Fähigkeit:'], video: ['', 'Top-Kommentar:'], classifieds: ['Zu verkaufen', 'Beschreibung:'], dating: ['Profil', 'Über mich:'], recipe: ['Rezept', 'Bewertung:'], chat: ['Nachricht im Chat', `Antwort von ${h.victim.name}:`], forum: ['Frage im Forum', 'Hilfreichste Antwort:'], police: ['Vorfall', `Zeugenaussage von ${h.victim.name}:`] }[h.platform];
    if (labels[0]) { ctx.fillStyle = '#6a6790'; ctx.font = `700 28px ${F}`; y += 10; ctx.fillText(labels[0], pad, y); }
    twistBlock(62, 4);
    if (h.platform === 'checkin') { y += 60; ctx.fillStyle = '#FFB800'; ctx.font = `48px ${F}`; ctx.fillText('★'.repeat(h.stars) + '☆'.repeat(5 - h.stars), pad, y); }
    answerBlock(44, 5, labels[1]);
  }
  ctx.restore();
  // Fußzeile
  y = cy + ch + 90;
  ctx.fillStyle = '#C8C4FF'; ctx.font = `600 32px ${F}`;
  if (h.prompt) for (const l of wrapLines(ctx, `Die Frage war: ${h.prompt}`, W - 140, 2)) { ctx.fillText(l, 70, y); y += 42; }
  ctx.fillStyle = '#F5F5FF'; ctx.font = `800 34px ${F}`;
  ctx.fillText(`Verdreht von ${h.twister.name} · ${h.votes} ${h.votes === 1 ? 'Stimme' : 'Stimmen'}${h.reactions ? ` · ${h.reactions} Reaktionen` : ''}`, 70, Math.max(y + 10, H - 70));
  return new Promise((resolve) => {
    try { c.toBlob((b) => resolve(b), 'image/png'); } catch { resolve(null); }
  });
}

const hlCache = new Map();
async function highlightBlob(h) {
  const key = `${h.round}|${h.twist}|${h.victim.id}`;
  if (!hlCache.has(key)) hlCache.set(key, renderHighlight(h));
  return hlCache.get(key);
}
async function saveHighlight(h) {
  const blob = await highlightBlob(h);
  if (!blob) { toast('Das Bild konnte nicht erstellt werden.'); return; }
  const name = `ruf-ruiniert-runde-${h.round}.png`;
  const file = new File([blob], name, { type: 'image/png' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Ruf Ruiniert – Best Burn' }); return; }
  } catch (err) { if (err && err.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function drawHighlightThumbs() {
  const list = $('#hllist');
  if (!list) return;
  for (const btn of $$('[data-hl]', list)) {
    const h = S.highlights[+btn.dataset.hl];
    const blob = await highlightBlob(h);
    if (!btn.isConnected) return;
    btn.innerHTML = blob ? `<img src="${URL.createObjectURL(blob)}" alt="Best Burn Runde ${h.round}"><span class="hl-save">Speichern</span>` : '<span class="hl-ph">Bild nicht verfügbar</span>';
  }
}

// Intro vor jeder Runde
const PF_INTRO = {
  social: 'Ihr schreibt einen Post. Jemand anderes hängt den Hashtag dran.',
  news: 'Ihr schreibt einen Kommentar. Jemand anderes erfindet die Schlagzeile.',
  crowd: 'Ihr unterstützt etwas. Jemand anderes erfindet das Spendenprojekt.',
  checkin: 'Ihr schreibt eine Bewertung. Jemand anderes bestimmt den Ort.',
  job: 'Ihr nennt eine Fähigkeit. Jemand anderes bestimmt, wessen Profil das ist.',
  video: 'Ihr schreibt einen Kommentar. Jemand anderes betitelt das Video.',
  classifieds: 'Ihr schreibt eine Beschreibung. Jemand anderes bestimmt, was verkauft wird.',
  dating: 'Ihr schreibt euer „Über mich“. Jemand anderes bestimmt, wonach ihr sucht.',
  recipe: 'Ihr schreibt eine Bewertung. Jemand anderes bestimmt das Rezept.',
  forum: 'Ihr schreibt die hilfreichste Antwort im Forum. Jemand anderes erfindet die Frage dazu.',
  quote: 'Euer Satz wird zum Kalenderspruch. Jemand anderes bestimmt, wer ihn gesagt hat.',
  police: 'Ihr macht eine Zeugenaussage. Jemand anderes bestimmt, was passiert ist.',
  chat: 'Ihr antwortet im Nachbarschafts-Chat. Jemand anderes schreibt die Nachricht davor.',
  photo: 'Ihr wählt ein Foto. Jemand anderes schreibt eure Bildunterschrift. Alles zählt doppelt.',
};
let introRound = 0;
function roundIntro() {
  if (S.phase !== 'answer' || introRound === S.round) return;
  introRound = S.round;
  if (reduceMotion) return;
  const pf = S.platform;
  const o = document.createElement('div');
  o.className = 'intro';
  o.style.setProperty('--pc', PF_COLOR[pf.id]);
  o.innerHTML = `<div class="intro-in">
    <span class="intro-round">${S.round === S.totalRounds ? 'Finale' : `Runde ${S.round} von ${S.totalRounds}`}</span>
    <span class="intro-icon">${pf.icon}</span>
    <span class="intro-name" style="--len:${pf.name.length}">${esc(pf.name)}</span>
    <p>${PF_INTRO[pf.id] || ''}</p>
  </div>`;
  document.body.appendChild(o);
  sfx.intro(); vibrate(20);
  const close = () => { o.classList.add('out'); setTimeout(() => o.remove(), 450); };
  o.addEventListener('click', close);
  setTimeout(close, 2600);
}

function confetti() {
  if (reduceMotion) return;
  const c = $('#confetti');
  const ctx = c.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  // Maße einmal festhalten: innerWidth springt am Handy kurz nach dem Aufbau. Wer dann mit dem neuen
  // Wert löscht, löscht nur einen Teil der Fläche, und das Konfetti zieht bleibende Farbspuren.
  const { clientWidth: W, clientHeight: H } = document.documentElement;
  c.width = W * dpr; c.height = H * dpr;
  ctx.scale(dpr, dpr);
  const colors = ['#FFE14D', '#FF3D7F', '#3DF5C8', '#F5F5FF', '#B98CFF'];
  const bits = Array.from({ length: 140 }, () => ({
    x: W / 2 + (Math.random() - .5) * 80, y: H * .35,
    vx: (Math.random() - .5) * 12, vy: -Math.random() * 14 - 4,
    r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3,
    w: 6 + Math.random() * 6, h: 10 + Math.random() * 8, c: colors[Math.floor(Math.random() * colors.length)],
  }));
  // Kurz und hinter dem Inhalt (z-index im CSS): startet mit dem Sieger, nach zwei Sekunden ist alles weg
  const LEN = 2000;
  let start = 0, last = 0;
  const stop = () => { ctx.clearRect(0, 0, W, H); c.width = c.height = 0; c.hidden = true; };
  c.hidden = false;
  const frame = (now) => {
    start ||= now;
    const k = Math.min(3, (now - (last || now)) / 16.7); // unabhängig von der Bildrate
    last = now;
    const t = now - start;
    if (t >= LEN || S?.phase !== 'end') return stop();
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = Math.min(1, (LEN - t) / 600);
    for (const b of bits) {
      b.vy += .32 * k; b.vx *= .99 ** k; b.x += b.vx * k; b.y += b.vy * k; b.r += b.vr * k;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
    }
    requestAnimationFrame(frame);
  };
  setTimeout(() => requestAnimationFrame(frame), 2300);
}

// ---------- Start ----------
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && session && (!ws || ws.readyState === 3)) connect();
  if (document.visibilityState === 'visible') keepAwake();
});

// Zuletzt besuchten Raum wieder betreten (auch nach Tab schließen, bis zu 6 Stunden)
const saved = store.get('rr-session');
const urlCode = new URLSearchParams(location.search).get('r');
const tvCode = new URLSearchParams(location.search).get('tv');
if (tvCode && /^[A-Za-z]{4}$/.test(tvCode)) {
  startTv(tvCode);
} else if (saved) {
  try {
    const s = JSON.parse(saved);
    const fresh = Date.now() - (s.at || 0) < 6 * 60 * 60 * 1000;
    if (fresh && (!urlCode || urlCode.toUpperCase() === s.code)) startSession(s.code, s.name, s.audience);
    else renderHome();
  } catch { renderHome(); }
} else {
  renderHome();
}
