// Spielauswahl: Code eingeben, letzten Raum wiederfinden
const $ = (s) => document.querySelector(s);
const err = (t) => { $('#err').textContent = t; };
const code = $('#code');
code.addEventListener('input', () => { code.value = code.value.toUpperCase().replace(/[^A-Z]/g, ''); err(''); });
$('#join').addEventListener('submit', async (e) => {
  e.preventDefault();
  const c = code.value;
  if (c.length !== 4) { err('Der Raumcode hat vier Buchstaben.'); code.focus(); return; }
  const b = $('#join button'); b.disabled = true;
  try {
    const d = await fetch(`/api/room/${c}`).then((r) => r.json());
    if (!d.game) throw new Error(d.error);
    location.href = `/${d.game}/?r=${c}`;
  } catch (x) { err(x.message || 'Keine Verbindung. Versuch es nochmal.'); b.disabled = false; }
});
addEventListener('goerror', () => err(window.goError));
if (window.goError) err(window.goError);

// Vor Kurzem in einem Raum gewesen? Dann nur anbieten, wenn es ihn noch gibt.
const GAMES = { ruf: ['rr-session', 'Ruf Ruiniert'], autokorrektur: ['rr-session-autokorrektur', 'Autokorrektur'], 'opas-pc': ['rr-session-opas-pc', 'Opas PC'] };
const recent = Object.entries(GAMES).map(([id, [k, name]]) => { try { return { ...JSON.parse(localStorage.getItem(k)), id, name }; } catch { return {}; } })
  .filter((s) => s.code && Date.now() - s.at < 2 * 36e5).sort((a, b) => b.at - a.at)[0];
if (recent) fetch(`/api/room/${recent.code}`).then((r) => r.json()).then((d) => {
  if (d.game !== recent.id) return;
  const a = $('#back'); a.href = `/${recent.id}/?r=${recent.code}`; a.textContent = `Zurück in deinen Raum ${recent.code} (${recent.name})`; a.hidden = false;
}).catch(() => {});

// ---------- Kostproben ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hit = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };

// Ruf Ruiniert: dieselbe Antwort, immer ein anderer Zusammenhang
const TWISTS = [
  ['Eilmeldung24', 'Zoo testet neue Löwentür', '#C81E27', '#fff'],
  ['Ramschmarkt', 'Fallschirm, leicht gebraucht', '#1F7A3D', '#fff'],
  ['Herzklopfen', 'Meine dritte Ehe', '#FF3D7F', '#17134D'],
  ['KarriereKontakt', 'Bremsenprüfer bei der Achterbahn', '#0B5C8A', '#fff'],
  ['Hingegangen', 'Geldautomat am Bahnhof', '#FFE14D', '#17134D'],
  ['Die Frage war', 'Wie läuft dein neuer Wecker?', '#E4E2FF', '#17134D'],
];
let r = 0;
$('#r-go').addEventListener('click', () => {
  const [where, what, bg, ink] = TWISTS[r++ % TWISTS.length], ctx = $('.r-ctx');
  $('#r-where').textContent = where; $('#r-what').textContent = what;
  ctx.style.background = bg; ctx.style.color = ink;
  $('#r-go').textContent = r % TWISTS.length ? 'Nochmal verdrehen' : 'Antwort verdrehen';
  hit(ctx, 'slam'); hit($('.r-ans'), 'jolt');
});

// Autokorrektur: erst steht das richtige Wort da, dann kippt es
const CHATS = [
  ['Wer bringt was mit?', 'Ich bring den ', 'Grill', 'Opa', ' mit', 'Passt der in den Kofferraum?'],
  ['Was ziehst du an?', 'Nur meine neue ', 'Jacke', 'Torte', '', 'Bei dem Wetter?'],
  ['Kann ich bei dir schlafen?', 'Klar, nimm einfach das ', 'Sofa', 'Pferd', '', 'Schnarcht das?'],
  ['Wie war der Urlaub?', 'Wir lagen jeden Tag am ', 'Strand', 'Zahnarzt', '', 'Für zwei Wochen??'],
];
let c = 0, chatTimer;
function chat(i) {
  const [ask, pre, old, neu, post, re] = CHATS[i % CHATS.length], w = $('.a-word');
  $('#a-ask').textContent = ask; $('#a-pre').textContent = pre; $('#a-old').textContent = old; $('#a-new').textContent = neu; $('#a-post').textContent = post; $('#a-re').textContent = re;
  clearTimeout(chatTimer);
  if (calm) return;
  w.classList.add('before'); $('#a-re').classList.add('wait');
  chatTimer = setTimeout(() => { w.classList.remove('before'); chatTimer = setTimeout(() => { $('#a-re').classList.remove('wait'); hit($('#a-re'), 'pop'); }, 550); }, 750);
}
$('#a-go').addEventListener('click', () => chat(++c));

// Opas PC: drei Mitspieler zerren am Zeiger, und wer die Szene berührt, zieht mit
const DIALOGS = {
  start: ['Virenschutz', 'Wirklich alles löschen, Heinz?', ['Ja', 'weg'], ['Nein', 'leiste']],
  weg: ['Fertig', '4812 Enkelfotos gelöscht.', ['Super', 'start'], ['Oh nein', 'retten']],
  leiste: ['Gratis-Leiste', 'Dann installieren wir eben 7 Suchleisten.', ['Danke', 'start'], ['Alle 7?', 'mehr']],
  mehr: ['Gratis-Leiste', 'Stimmt, 12 sind besser.', ['Na gut', 'start'], ['Hilfe', 'retten']],
  retten: ['Hilfe', 'Der Enkel wird angerufen. Zum dritten Mal heute.', ['Auflegen', 'start'], ['Warten', 'leiste']],
};
{
  const scene = $('#o-scene'), screen = $('#o-screen'), cur = $('#o-cur'), ropes = $('#o-ropes'), A = $('#o-a'), B = $('#o-b');
  const bots = [['#FF5A4E', 'Lena'], ['#FFD91A', 'Murat'], ['#7CF08A', 'Jule']].map(([color, name]) => ({ color, name, aim: 0, until: 0 }));
  const ns = 'http://www.w3.org/2000/svg', el = (t, a) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); ropes.append(e); return e; };
  const pullers = [...bots, { color: '#fff', name: 'Du', me: true }].map((b) => Object.assign(b, { x: 0, y: 0, line: el('line', { stroke: b.color, 'stroke-width': 3, 'stroke-linecap': 'round' }), dot: el('circle', { r: 7, fill: b.color, stroke: '#10201c', 'stroke-width': 2 }), tag: el('text', { fill: '#fff' }) }));
  pullers.forEach((p) => { p.tag.textContent = p.name; });
  let x = 0, y = 0, vx = 0, vy = 0, me = null, dwell = 0, over = null, dlg = 'start', last = 0, run = false, pause = 0;
  const show = (k) => { dlg = k; const [t, text, a, b] = DIALOGS[k]; $('#o-title').textContent = t; $('#o-text').textContent = text; A.textContent = a[0]; B.textContent = b[0]; hit($('.o-win'), 'open'); };
  const spot = (e, f) => { const q = e.getBoundingClientRect(); return { l: q.left - f.left, t: q.top - f.top, r: q.right - f.left, b: q.bottom - f.top, x: (q.left + q.right) / 2 - f.left, y: (q.top + q.bottom) / 2 - f.top }; };
  const draw = () => {
    cur.style.transform = `translate(${x}px,${y}px)`;
    for (const p of pullers) {
      const on = !p.me || me;
      for (const e of [p.line, p.dot, p.tag]) e.style.display = on ? '' : 'none';
      if (!on) continue;
      p.line.setAttribute('x1', x + 4); p.line.setAttribute('y1', y + 6); p.line.setAttribute('x2', p.x); p.line.setAttribute('y2', p.y);
      p.dot.setAttribute('cx', p.x); p.dot.setAttribute('cy', p.y);
    }
    // Namen auseinanderhalten, wenn alle an derselben Stelle ziehen
    const wide = screen.clientWidth; let low = -99;
    for (const p of pullers.filter((q) => !q.me || me).sort((a, b) => a.y - b.y)) {
      low = Math.max(p.y + 5, low + 15); const left = p.x > wide - 58;
      p.tag.setAttribute('text-anchor', left ? 'end' : 'start'); p.tag.setAttribute('x', p.x + (left ? -11 : 11)); p.tag.setAttribute('y', low);
    }
  };
  const step = (now) => {
    if (!run) return;
    const dt = Math.min(40, now - last) / 16.7, f = screen.getBoundingClientRect(); last = now;
    if (now > pause) {
      const a = spot(A, f), b = spot(B, f), marks = [a, b, { x: f.width * .12, y: f.height * .3 }, { x: f.width * .85, y: f.height * .2 }];
      let fx = 0, fy = 0;
      bots.forEach((p, i) => {
        if (now > p.until) { p.aim = Math.random() < .72 ? (i + (Math.random() < .3)) % 2 : 2 + (Math.random() < .5); p.until = now + 900 + Math.random() * 1500; }
        const m = marks[p.aim], d = Math.hypot(m.x - x, m.y - y) || 1, reach = Math.min(64, 26 + d * .5), a2 = Math.atan2(m.y - y, m.x - x) + (i - 1) * .35;
        p.x += (x + Math.cos(a2) * reach - p.x) * .12 * dt; p.y += (y + Math.sin(a2) * reach - p.y) * .12 * dt;
        fx += Math.cos(a2) * Math.min(1, d / 40); fy += Math.sin(a2) * Math.min(1, d / 40);
      });
      if (me) { const p = pullers[3], d = Math.hypot(me.x - x, me.y - y); p.x = me.x; p.y = me.y; const k = Math.min(2.6, d / 22) / (d || 1); fx += (me.x - x) * k; fy += (me.y - y) * k; }
      vx = (vx + fx * .2 * dt) * .9 ** dt; vy = (vy + fy * .2 * dt) * .9 ** dt;
      x = Math.max(2, Math.min(f.width - 16, x + vx * dt)); y = Math.max(2, Math.min(f.height - 24, y + vy * dt));
      const inA = x > a.l && x < a.r && y > a.t && y < a.b, inB = x > b.l && x < b.r && y > b.t && y < b.b, o = inA ? A : inB ? B : null;
      if (o !== over) { over?.classList.remove('hot'); over = o; over?.classList.add('hot'); dwell = 0; }
      if (over && (dwell += dt * 16.7) > 620) {
        const next = DIALOGS[dlg][over === A ? 2 : 3][1], pressed = over;
        pressed.classList.add('down'); pause = now + 260; dwell = 0; over = null;
        setTimeout(() => { pressed.classList.remove('hot', 'down'); show(next); vx = (Math.random() - .5) * 9; vy = -7; }, 240);
      }
    }
    draw(); requestAnimationFrame(step);
  };
  const place = () => { const f = screen.getBoundingClientRect(); x = f.width * .5; y = f.height * .72; pullers.forEach((p, i) => { p.x = x + (i - 1) * 44; p.y = y - 26 + i * 16; }); draw(); };
  const start = () => { if (!run && !calm && !document.hidden) { run = true; last = performance.now(); requestAnimationFrame(step); } };
  const pull = (e) => { const f = screen.getBoundingClientRect(); me = { x: Math.max(0, Math.min(f.width, e.clientX - f.left)), y: Math.max(0, Math.min(f.height, e.clientY - f.top)) }; scene.classList.add('mine'); };
  if (!calm) {
    scene.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') pull(e); });
    scene.addEventListener('pointermove', pull);
    for (const n of ['pointerleave', 'pointercancel', 'pointerup']) scene.addEventListener(n, (e) => { if (n !== 'pointerup' || e.pointerType !== 'mouse') { me = null; scene.classList.remove('mine'); } });
  } else for (const [b, i] of [[A, 2], [B, 3]]) b.addEventListener('click', () => show(DIALOGS[dlg][i][1]));
  place(); addEventListener('resize', place);
  let seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) start(); else run = false; }).observe(scene);
  document.addEventListener('visibilitychange', () => { if (document.hidden) run = false; else if (seen) start(); });
}
