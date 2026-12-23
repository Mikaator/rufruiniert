// Spielt komplette Partien mit Fake-Timern durch und prüft die Punkte.
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';

function makeGame(seed = 1) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let t = 0;
  const queue = [];
  const g = new Game('TEST', {
    rand,
    now: () => t,
    schedule: (ms, fn) => { const job = { at: t + ms, fn }; queue.push(job); return job; },
    cancel: (job) => { const i = queue.indexOf(job); if (i >= 0) queue.splice(i, 1); },
  });
  const advance = (ms) => {
    const end = t + ms;
    for (;;) {
      queue.sort((a, b) => a.at - b.at);
      const job = queue[0];
      if (!job || job.at > end) break;
      queue.shift();
      t = job.at;
      job.fn();
    }
    t = end;
  };
  const until = (phase) => { for (let i = 0; i < 400 && g.phase !== phase; i++) advance(1000); };
  return { g, advance, until };
}

function play(nHumans, { timeouts = false, audience = 0 } = {}) {
  const { g, advance, until } = makeGame(nHumans * 7 + (timeouts ? 3 : 0));
  const ids = Array.from({ length: nHumans }, (_, i) => `p${i}`);
  ids.forEach((id, i) => g.join(id, `Spieler${i}`));
  for (let i = 0; i < audience; i++) g.join(`a${i}`, `Zuschauer${i}`, true);
  assert.equal(g.hostId, 'p0');
  g.updateSettings('p0', { family: true });
  g.start('p0');
  assert.equal(g.players.length, nHumans);

  for (let r = 1; r <= 4; r++) {
    assert.equal(g.phase, 'answer');
    if (!timeouts) {
      for (const id of ids) {
        const v = g.viewFor(id);
        if (v.task.type === 'photo') g.pickPhoto(id, 1);
        else g.submit(id, `Antwort von ${id}`);
      }
    }
    until('twist');
    for (const id of ids) if (!timeouts) g.submit(id, 'kleine Gemeinheit');
    until('reveal');
    // reveal läuft automatisch durch
    let guard = 0;
    while (g.phase === 'reveal' && guard++ < 20) { g.next('p0'); }
    if (r === 2) {
      // Host zensiert nichts, aber prüft die Sicht
    }
    assert.equal(g.phase, 'vote', `Runde ${r}: Abstimmung erwartet, ist ${g.phase}`);
    for (const id of ids) {
      const v = g.viewFor(id);
      const opt = v.posts.find((p) => p.canVote);
      if (opt && !timeouts) g.vote(id, opt.id);
    }
    for (let i = 0; i < audience; i++) g.vote(`a${i}`, g.items[0].id);
    until('results');
    assert.equal(g.phase, 'results');
    const view = g.viewFor('p0');
    assert.ok(view.posts.every((p) => p.twister && p.victim));
    const sum = view.posts.reduce((s, p) => s + p.twisterPts + p.victimPts, 0);
    assert.ok(sum >= 0);
    g.next('p0');
  }
  assert.equal(g.phase, 'end');
  const rank = g.viewFor('p1').ranking;
  g.playAgain('p0');
  assert.equal(g.phase, 'lobby');
  assert.ok(g.players.every((p) => p.score === 0));
  return rank;
}

// Punkte-Check mit festen Stimmen
{
  const { g } = makeGame(5);
  ['a', 'b', 'c', 'd'].forEach((id) => g.join(id, id));
  g.start('a');
  for (const id of ['a', 'b', 'c', 'd']) g.submit(id, 'x');
  for (const id of ['a', 'b', 'c', 'd']) g.submit(id, 'y z');
  assert.equal(g.phase, 'reveal');
  if (g.platforms[0] === 'social') assert.ok(g.items[0].twist.startsWith('#'));
  for (let i = 0; i < 4; i++) g.next('a');
  assert.equal(g.phase, 'vote');
  const target = g.items[0];
  const voters = ['a', 'b', 'c', 'd'].filter((id) => g.canVote(id, target));
  assert.equal(voters.length, 2);
  for (const id of voters) g.vote(id, target.id);
  const others = ['a', 'b', 'c', 'd'].filter((id) => !voters.includes(id));
  for (const id of others) {
    const opt = g.items.find((x) => x !== target && g.canVote(id, x));
    g.vote(id, opt.id);
  }
  assert.equal(g.phase, 'results');
  const res = g.results.find((r) => r.id === target.id);
  assert.equal(res.votes, 2);
  assert.equal(res.burn, true);
  assert.equal(res.twisterPts, 350);
  assert.equal(res.victimPts, 40);
  console.log('✓ Punkte: 2 Stimmen = 200 + 150 Best Burn, Opfer 40');
}

console.log('✓ 3 Spieler ohne Bot:', play(3).map((p) => `${p.name} ${p.score}`).join(', '));
console.log('✓ 8 Spieler:', play(8, { audience: 5 }).map((p) => p.score).join(', '));
console.log('✓ alle verpassen die Zeit:', play(4, { timeouts: true }).map((p) => p.score).join(', '));

// Spieler 9 landet im Publikum, späte Beitritte auch
{
  const { g } = makeGame(9);
  for (let i = 0; i < 9; i++) g.join(`p${i}`, 'Max');
  assert.equal(g.humans().length, 8);
  assert.equal(g.audience.size, 1);
  assert.equal(g.players[1].name, 'Max 2');
  console.log('✓ 9. Person wird Publikum, doppelte Namen werden nummeriert');
}
// Zu dritt: zwei Optionen pro Person, nie die eigene Verdrehung
{
  const { g } = makeGame(11);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.start('a');
  assert.equal(g.players.length, 3);
  for (const id of ['a', 'b', 'c']) g.submit(id, 'x');
  for (const id of ['a', 'b', 'c']) g.submit(id, 'y');
  for (let i = 0; i < 3; i++) g.next('a');
  for (const id of ['a', 'b', 'c']) {
    const opts = g.items.filter((x) => g.canVote(id, x));
    assert.equal(opts.length, 2);
    assert.ok(opts.every((x) => x.twisterId !== id));
  }
  console.log('✓ zu dritt: je zwei Beiträge zur Wahl');
}
// Kick + Tier wechseln
{
  const { g } = makeGame(12);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  const before = g.player('b').avatar;
  g.changeAvatar('b');
  assert.notEqual(g.player('b').avatar, before);
  assert.ok(g.kick('a', 'c'));
  assert.equal(g.players.length, 2);
  assert.throws(() => g.join('c', 'c'));
  assert.throws(() => g.kick('b', 'a'));
  console.log('✓ Host kann entfernen, Tier wechselt');
}
// Finale: fünf Fotos, eigenes Foto hochladen
{
  const { g } = makeGame(13);
  ['a', 'b', 'c', 'd'].forEach((id) => g.join(id, id));
  g.start('a');
  g.platforms[g.round - 1] = 'photo';
  g.round = 3; g.startRound();
  assert.equal(g.phase, 'answer');
  const v = g.viewFor('a');
  assert.equal(v.task.options.length, 5);
  assert.ok(v.task.options.every((o) => o.url.startsWith('https://picsum.photos/seed/')));
  assert.equal(new Set(v.task.options.map((o) => o.url)).size, 5);
  assert.ok(g.canUpload('a'));
  assert.ok(g.setUploadedPhoto('a', '/img/TEST/x', true));
  assert.ok(!g.canUpload('a'));
  g.pickPhoto('b', 4); g.pickPhoto('c', 2); g.pickPhoto('d', 99);
  assert.equal(g.phase, 'twist');
  assert.equal(g.items.find((x) => x.victimId === 'a').photo.url, '/img/TEST/x');
  console.log('✓ Finale: 5 Zufallsfotos + eigener Upload');
}
// Kategorien
{
  const { QUESTIONS } = await import('../src/content.js');
  const { g } = makeGame(14);
  ['a', 'b', 'c', 'd', 'e'].forEach((id) => g.join(id, id));
  g.updateSettings('a', { categories: ['liebe', 'quatsch'] });
  assert.deepEqual(g.settings.categories, ['liebe']);
  g.start('a');
  assert.ok(g.items.every((x) => x.category === 'liebe' && QUESTIONS.liebe.some((q) => q.q === x.prompt)));
  assert.equal(new Set(g.items.map((x) => x.prompt)).size, 5);
  const { g: f } = makeGame(15);
  ['a', 'b', 'c'].forEach((id) => f.join(id, id));
  f.updateSettings('a', { family: true, categories: ['peinlich'] });
  f.start('a');
  const { CATEGORIES } = await import('../src/content.js');
  assert.ok(f.items.every((x) => !CATEGORIES.find((c) => c.id === x.category).spicy));
  console.log('✓ Kategorien: Auswahl greift, Familienmodus sperrt spicy');
}
// Unfertige Antworten werden bei Zeitablauf genommen
{
  const { g, until } = makeGame(16);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.platforms = [];
  g.start('a');
  g.draft('a', 'halb fertige Antw');
  until('twist');
  const it = g.items.find((x) => x.victimId === 'a');
  assert.equal(it.answer, 'halb fertige Antw');
  assert.equal(it.autoFilled, false);
  const mine = g.items.find((x) => x.twisterId === 'b');
  g.draft('b', 'fast fertig');
  until('reveal');
  assert.ok(mine.twist === 'fast fertig' || mine.twist === '#FastFertig');
  console.log('✓ Zeit abgelaufen: Entwürfe werden übernommen');
}
// Verspätete Antwort landet nicht in der nächsten Phase
{
  const { g, until } = makeGame(17);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.start('a');
  g.draft('a', 'meine Antwort', undefined, { phase: 'answer', round: 1 });
  until('twist');
  assert.equal(g.submit('a', 'meine Antwort', { phase: 'answer', round: 1 }), 'late');
  assert.throws(() => g.submit('a', 'x', { phase: 'answer', round: 0 }), /Zu spät/);
  g.draft('a', 'alter Entwurf', undefined, { phase: 'answer', round: 1 });
  const mine = g.items.find((x) => x.twisterId === 'a');
  assert.equal(mine.twist, null);
  assert.ok(!mine.twistDraft);
  assert.equal(g.items.find((x) => x.victimId === 'a').answer, 'meine Antwort');
  console.log('✓ Zu spät abgeschickt: landet nicht in der nächsten Phase');
}
// Zeiten einstellbar, 0 = kein Limit
{
  const { g, advance } = makeGame(18);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.updateSettings('a', { times: { answer: 0, vote: 20, reveal: 999 } });
  assert.equal(g.settings.times.answer, 0);
  assert.equal(g.settings.times.vote, 20);
  assert.equal(g.settings.times.reveal, 10);
  g.start('a');
  assert.equal(g.deadline, null);
  advance(10 * 60 * 1000);
  assert.equal(g.phase, 'answer');
  g.submit('a', 'fertig', { phase: 'answer', round: 1 });
  g.next('a', { phase: 'answer', round: 1 });
  assert.equal(g.phase, 'twist');
  g.next('a', { phase: 'answer', round: 1 }); // doppelt getippt: nichts passiert
  assert.equal(g.phase, 'twist');
  console.log('✓ Zeiten einstellbar, ohne Limit bleibt die Phase offen, Host kann weiter');
}
// Frage wechseln + Textlänge
{
  const { g } = makeGame(19);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.updateSettings('a', { textLength: 'lang' });
  g.start('a');
  const ex = { phase: 'answer', round: 1 };
  const it = g.items.find((x) => x.victimId === 'a');
  const first = it.prompt;
  g.swapQuestion('a', ex);
  assert.notEqual(it.prompt, first);
  assert.ok(!g.items.some((x) => x !== it && x.prompt === it.prompt));
  g.swapQuestion('a', ex); g.swapQuestion('a', ex);
  assert.throws(() => g.swapQuestion('a', ex));
  assert.equal(g.viewFor('a').task.swapsLeft, 0);
  const long = 'x'.repeat(390);
  g.submit('a', long, ex);
  assert.equal(it.answer.length, 390);
  g.submit('b', 'y', ex); g.submit('c', 'z', ex);
  const tw = g.viewFor('a').task;
  assert.equal(tw.max, Math.round(g.twistMax(g.platform)));
  console.log('✓ Frage wechseln (max. 3), lange Antworten erlaubt');
}
// Kurz weg: Host-Rolle und Platz bleiben
{
  const { g, advance } = makeGame(20);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.leave('a');
  assert.equal(g.hostId, 'a');
  assert.equal(g.players.length, 3);
  advance(30 * 1000);
  g.join('a', 'a');
  assert.equal(g.hostId, 'a');
  advance(120 * 1000);
  assert.equal(g.hostId, 'a');
  assert.equal(g.players.length, 3);
  // Wirklich weg: nach der Schonfrist wechselt der Host, in der Lobby fliegt man raus
  g.leave('a');
  advance(181 * 1000);
  assert.equal(g.hostId, 'b');
  assert.equal(g.players.length, 2);
  // Ersteller kommt zurück und ist wieder Host
  g.join('a', 'a');
  assert.equal(g.hostId, 'a');
  // Im Spiel: kurz weg zählt trotzdem als Spieler
  g.leave('c');
  g.start('a');
  assert.equal(g.players.length, 3);
  console.log('✓ Kurz weg: Host und Platz bleiben 3 Min., Ersteller bekommt Host zurück');
}
// Joker, Täter raten, Anstupsen, Titel
{
  const setup = (joker) => {
    const { g, until } = makeGame(31);
    const ids = ['a', 'b', 'c', 'd'];
    ids.forEach((id) => g.join(id, id));
    g.start('a');
    const answers = () => ids.forEach((id) => g.submit(id, `Antwort ${id}`));
    answers();
    until('twist');
    const it = g.items[0];
    if (joker) g.setJoker(it.twisterId, true, { phase: 'twist', round: g.round });
    return { g, ids, it, until };
  };
  // gewonnen: alle, die dürfen, stimmen für den Joker-Beitrag
  {
    const { g, ids, it } = setup(true);
    assert.equal(g.viewFor(it.twisterId).task.joker.on, true);
    assert.equal(g.canPoke(it.twisterId, it.victimId), false, 'wer selbst nicht fertig ist, stupst nicht');
    g.submit(it.twisterId, 'fies');
    assert.equal(g.canPoke(it.twisterId, it.victimId), true);
    assert.equal(g.canPoke(it.victimId, it.twisterId), false);
    ids.filter((id) => id !== it.twisterId).forEach((id) => g.submit(id, 'fies'));
    assert.equal(g.phase, 'reveal');
    // erst raten, wenn der eigene Beitrag aufgedeckt ist
    const last = g.items[3].victimId;
    assert.equal(g.viewFor(last).suspect, undefined);
    g.suspect(last, 'a');
    assert.equal(g.items[3].suspectId, undefined);
    while (g.phase === 'reveal') g.next('a');
    assert.ok(!JSON.stringify(g.viewFor(it.victimId)).includes('twisterId'), 'Täter darf nicht verraten werden');
    g.suspect(it.victimId, it.victimId);
    assert.equal(it.suspectId, undefined, 'nicht sich selbst');
    g.suspect(it.victimId, it.twisterId);
    ids.forEach((id) => g.vote(id, (g.canVote(id, it) ? it : g.items.find((x) => g.canVote(id, x))).id));
    assert.equal(g.phase, 'results');
    const r = g.results.find((x) => x.id === it.id);
    assert.equal(r.joker, 'won');
    assert.equal(r.twisterPts, (2 * 100 + 150) * 2);
    assert.equal(r.spyPts, 50);
    assert.ok(g.player(it.victimId).score >= 2 * 20 + 50);
    // Neustart: Joker bleibt verbraucht, Zähler bleiben
    const saved = JSON.parse(JSON.stringify(g.toJSON()));
    const h = Game.fromJSON(saved, { schedule: () => null, cancel: () => {} });
    assert.equal(h.canJoker(it.twisterId), false);
    assert.deepEqual(h.stats, g.stats);
    delete saved.stats; delete saved.jokerUsed; // Raum aus einer älteren Version
    assert.equal(Game.fromJSON(saved, { schedule: () => null, cancel: () => {} }).awards().size, 4);
    const aw = g.awards();
    assert.equal(aw.size, 4, 'jeder bekommt einen Titel');
    assert.equal(aw.get(it.twisterId).name, 'Rufmörder');
  }
  // verloren: Abzug, aber nie unter null
  for (const start of [0, 250]) {
    const { g, ids, it } = setup(true);
    ids.forEach((id) => g.submit(id, 'fies'));
    while (g.phase === 'reveal') g.next('a');
    g.player(it.twisterId).score = start;
    ids.forEach((id) => { const o = g.items.find((x) => x !== it && g.canVote(id, x)); g.vote(id, o.id); });
    const r = g.results.find((x) => x.id === it.id);
    assert.equal(r.joker, 'lost');
    assert.equal(r.twisterPts, start ? -100 : -0);
    assert.ok(g.player(it.twisterId).score >= 0);
  }
  // zensiert: Joker bleibt erhalten; zu dritt kein Raten
  {
    const { g, ids, it } = setup(true);
    ids.forEach((id) => g.submit(id, 'fies'));
    while (g.phase === 'reveal') g.next('a');
    g.censor('a', it.id);
    ids.forEach((id) => { const o = g.items.find((x) => g.canVote(id, x)); if (o) g.vote(id, o.id); });
    assert.equal(g.canJoker(it.twisterId), true);
    const t = makeGame(5).g;
    ['a', 'b', 'c'].forEach((id) => t.join(id, id));
    t.start('a');
    ['a', 'b', 'c'].forEach((id) => t.submit(id, 'x y'));
    ['a', 'b', 'c'].forEach((id) => t.submit(id, 'z'));
    while (t.phase === 'reveal') t.next('a');
    assert.equal(t.viewFor('a').suspect, undefined);
  }
  console.log('✓ Joker, Täter raten, Anstupsen und Titel');
}
// Versionen von Server und Handy-App müssen gleich sein
{
  const { VERSION } = await import('../src/version.js');
  const fs = await import('node:fs');
  const app = fs.readFileSync(new URL('../public/ruf/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../public/ruf/index.html', import.meta.url), 'utf8');
  assert.ok(app.includes(`const APP_VERSION = '${VERSION}'`), 'APP_VERSION passt nicht zu src/version.js');
  assert.ok(html.includes(`app.js?v=${VERSION}`) && html.includes(`style.css?v=${VERSION}`), 'Cache-Version in index.html passt nicht');
  console.log(`✓ Version ${VERSION} überall gleich`);
}
// Neustart (Deploy) mitten im Spiel: Stand bleibt, Timer läuft weiter
{
  const { g, advance } = makeGame(21);
  ['a', 'b', 'c', 'd'].forEach((id) => g.join(id, id));
  g.updateSettings('a', { categories: ['suenden'] });
  g.start('a');
  const ex = { phase: 'answer', round: 1 };
  ['a', 'b', 'c', 'd'].forEach((id) => g.submit(id, `Antwort ${id}`, ex));
  g.draft('b', 'halber Twist', undefined, { phase: 'twist', round: 1 });
  advance(20 * 1000);
  const saved = JSON.parse(JSON.stringify(g.toJSON()));
  // neue Instanz wie nach einem Deploy
  const { Game } = await import('../src/game.js');
  let t = 1e6; const q = [];
  const h = new Game('X', {});
  const g2 = Game.fromJSON(saved, {
    now: () => t,
    schedule: (ms, fn) => { const j = { at: t + ms, fn }; q.push(j); return j; },
    cancel: (j) => { const i = q.indexOf(j); if (i >= 0) q.splice(i, 1); },
  });
  assert.equal(g2.phase, 'twist');
  assert.equal(g2.hostId, 'a');
  assert.ok(g2.players.every((p) => !p.connected));
  assert.deepEqual(g2.settings.categories, ['suenden']);
  assert.equal(g2.items.find((x) => x.victimId === 'a').answer, 'Antwort a');
  g2.join('a', 'a'); g2.join('b', 'b');
  assert.equal(g2.hostId, 'a');
  // Timer feuert: Twist-Entwurf von b wird genommen
  q.sort((x, y) => x.at - y.at);
  const timer = q.find((j) => j.at - t < 80 * 1000 && j.at - t > 0);
  assert.ok(timer, 'Timer wurde wieder gestellt');
  t = timer.at; timer.fn();
  assert.equal(g2.phase, 'reveal');
  assert.ok(['halber Twist', '#HalberTwist'].includes(g2.items.find((x) => x.twisterId === 'b').twist));
  console.log('✓ Neustart mitten im Spiel: Stand, Host, Entwürfe und Timer bleiben');
}
// Spät angekommen: Antwort und Foto zählen noch, solange nicht verdreht
{
  const { g, until } = makeGame(22);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.start('a');
  const ex = { phase: 'answer', round: 1 };
  g.submit('b', 'b fertig', ex);
  g.draft('a', 'halb', undefined, ex);
  until('twist');
  assert.equal(g.items.find((x) => x.victimId === 'a').answer, 'halb');
  assert.equal(g.submit('a', 'halb fertig und jetzt komplett', ex), 'late');
  assert.equal(g.items.find((x) => x.victimId === 'a').answer, 'halb fertig und jetzt komplett');
  // b hatte normal abgeschickt: späte Nachricht ändert nichts
  g.submit('b', 'anders', ex);
  assert.equal(g.items.find((x) => x.victimId === 'b').answer, 'b fertig');
  // c wird verdreht, danach ist Nachreichen vorbei
  const itC = g.items.find((x) => x.victimId === 'c');
  g.submit(itC.twisterId, 'Twist', { phase: 'twist', round: 1 });
  assert.throws(() => g.submit('c', 'zu spät', ex), /schon verdreht/);
  console.log('✓ Knapp zu spät: Antwort zählt noch, bis sie verdreht wurde');
}
{
  const { g, until } = makeGame(23);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.start('a');
  g.platforms[0] = 'photo'; g.round = 0; g.startRound();
  const ex = { phase: 'answer', round: 1 };
  // Upload fertig, aber nicht bestätigt: wird bei Zeitablauf genommen
  g.setUploadedPhoto('a', '/img/T/a');
  assert.equal(g.viewFor('a').task.uploaded, '/img/T/a');
  // b lädt noch hoch, als die Zeit abläuft
  until('twist');
  assert.equal(g.items.find((x) => x.victimId === 'a').photo.url, '/img/T/a');
  assert.ok(g.canUpload('b'));
  assert.ok(g.setUploadedPhoto('b', '/img/T/b'));
  assert.equal(g.items.find((x) => x.victimId === 'b').photo.url, '/img/T/b');
  assert.ok(!g.canUpload('b'));
  // c bestätigt ein Zufallsfoto knapp zu spät
  g.pickPhoto('c', 3, ex);
  assert.equal(g.items.find((x) => x.victimId === 'c').photo, g.items.find((x) => x.victimId === 'c').photoOptions[3]);
  console.log('✓ Fotos: Upload zählt auch unbestätigt und knapp nach Ablauf');
}
// Profil anpassen
{
  const { g } = makeGame(24);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.updateProfile('a', { name: 'Ami', avatar: '🐲', color: '#7C6CFF' });
  const a = g.player('a');
  assert.deepEqual([a.name, a.avatar, a.color], ['Ami', '🐲', '#7C6CFF']);
  assert.throws(() => g.updateProfile('a', { name: 'b' }), /schon jemand/);
  g.updateProfile('a', { avatar: 'nicht erlaubt', color: 'red' });
  assert.equal(a.avatar, '🐲');
  assert.ok(g.setAvatarUrl('a', '/img/T/av-1'));
  assert.equal(g.viewFor('b').players.find((p) => p.id === 'a').avatarUrl, '/img/T/av-1');
  g.updateProfile('a', { avatar: '🦊' });
  assert.equal(a.avatarUrl, null);
  g.start('a');
  assert.throws(() => g.updateProfile('a', { name: 'X' }), /Lobby/);
  console.log('✓ Profil: Name, Emoji, Farbe, eigenes Bild');
}
// Spieldauer, Fragen merken, Reaktionen, TV, Highlights
{
  const { g, until } = makeGame(25);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.updateSettings('a', { gameLength: 'kurz', seen: ['Wie war dein schlimmstes Date?'], categories: ['liebe'] });
  assert.equal(g.viewFor('a').totalRounds, 2);
  g.start('a');
  assert.equal(g.platforms.length, 2);
  assert.ok(!g.items.some((x) => x.prompt === 'Wie war dein schlimmstes Date?'));
  const ex = { phase: 'answer', round: 1 };
  ['a', 'b', 'c'].forEach((id) => g.submit(id, 'x ' + id, ex));
  ['a', 'b', 'c'].forEach((id) => g.submit(id, 'y ' + id, { phase: 'twist', round: 1 }));
  assert.equal(g.phase, 'reveal');
  assert.ok(g.react('b', '🔥')); assert.ok(g.react('c', '🔥'));
  assert.ok(!g.react('b', '🍌'));
  assert.equal(g.items[0].reactions, 2);
  // TV darf nicht abstimmen und ist kein Spieler
  assert.equal(g.viewFor('tv-1').you.role, 'tv');
  while (g.phase === 'reveal') g.next('a', { phase: 'reveal', round: 1, revealIndex: g.revealIndex });
  assert.ok(g.viewFor('tv-1').posts.every((p) => !p.canVote));
  g.vote('tv-1', g.items[0].id);
  assert.equal(g.items[0].votes.length, 0);
  ['a', 'b', 'c'].forEach((id) => { const it = g.items.find((x) => g.canVote(id, x)); g.vote(id, it.id); });
  assert.equal(g.phase, 'results');
  assert.ok(g.highlights.length >= 1);
  assert.ok(g.highlights[0].twister.name && g.highlights[0].victim.name);
  g.next('a');
  g.platforms[1] = 'photo';
  until('twist'); until('reveal'); until('vote'); until('results');
  g.next('a');
  assert.equal(g.phase, 'end');
  const v = g.viewFor('a');
  assert.ok(v.played.length >= 3 && v.highlights.length >= 1);
  assert.ok(!g.viewFor('b').played);
  // Nochmal spielen: Fragen der ersten Partie kommen nicht wieder
  const used = new Set(v.played);
  g.playAgain('a');
  assert.equal(g.joinNext('b'), 'player'); assert.equal(g.joinNext('c'), 'player');
  g.start('a');
  assert.ok(g.items.every((x) => !used.has(x.prompt)));
  g.updateSettings('a', {});
  console.log('✓ Spieldauer, Fragen merken, Reaktionen, TV, Highlights');
}
// „Noch ein Spiel“: andere entscheiden selbst per Button
{
  const { g, until } = makeGame(26);
  ['a', 'b', 'c', 'd'].forEach((id) => g.join(id, id));
  g.updateSettings('a', { gameLength: 'kurz' });
  g.start('a');
  for (let r = 0; r < 2; r++) { until('reveal'); while (g.phase === 'reveal') g.next('a'); until('results'); g.next('a'); }
  assert.equal(g.phase, 'end');
  g.playAgain('a');
  assert.equal(g.phase, 'lobby');
  assert.deepEqual(g.players.map((p) => p.id), ['a']);
  assert.equal(g.viewFor('b').you.role, 'invited');
  assert.equal(g.join('b', 'b').role, 'invited'); // Neu verbinden heißt nicht automatisch mitspielen
  const avatarB = g.invited.get('b').avatar;
  assert.equal(g.joinNext('b'), 'player');
  assert.equal(g.player('b').avatar, avatarB);
  assert.equal(g.joinNext('c'), 'player');
  g.declineNext('d');
  assert.equal(g.viewFor('d').you.role, null);
  g.start('a');
  assert.equal(g.players.length, 3);
  // Wer zu spät tippt, schaut zu
  const { g: h } = makeGame(27);
  ['a', 'b', 'c', 'd'].forEach((id) => h.join(id, id));
  h.phase = 'end';
  h.playAgain('a'); h.joinNext('b'); h.joinNext('c'); h.start('a');
  assert.equal(h.joinNext('d'), 'audience');
  console.log('✓ Noch ein Spiel: Mitspielen per Button, Profil bleibt, Nachzügler schauen zu');
}
// Eigene Fragen
{
  const { g } = makeGame(28);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  assert.throws(() => g.addQuestion('a', 'Wer hier schnarcht am lautesten?'), /ausgeschaltet/);
  g.updateSettings('a', { customQuestions: true });
  g.addQuestion('a', 'Wer hier schnarcht am lautesten?');
  g.addQuestion('b', 'Was war dein schlimmster Urlaub mit uns?');
  assert.throws(() => g.addQuestion('c', 'wer hier schnarcht am lautesten?'), /gibt es schon/);
  assert.throws(() => g.addQuestion('c', 'Hm?'), /zu kurz/);
  for (let i = 0; i < 5; i++) g.addQuestion('c', `Frage Nummer ${i} von c?`);
  assert.throws(() => g.addQuestion('c', 'Noch eine Frage von c?'), /höchstens/);
  assert.equal(g.viewFor('c').custom.mine.length, 5);
  assert.equal(g.viewFor('a').custom.mine.length, 1);
  g.removeQuestion('c', g.custom.find((x) => x.by === 'c').id);
  assert.throws(() => g.removeQuestion('b', g.custom.find((x) => x.by === 'a').id), /nicht deine/);
  g.start('a');
  assert.ok(g.items.every((x) => x.category === 'eigene'));
  assert.ok(g.items.every((x) => x.askedBy !== x.victimId), 'niemand bekommt die eigene Frage');
  assert.equal(g.viewFor('a').task.category.id, 'eigene');
  console.log('✓ Eigene Fragen: Schalter, Limits, nie die eigene Frage');
}
// Plattform-Auswahl und Finale ohne Foto
{
  const { g, until } = makeGame(29);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.updateSettings('a', { platforms: ['classifieds', 'police', 'gibtsnicht'], photoFinal: false, gameLength: 'lang' });
  assert.deepEqual(g.settings.platforms, ['classifieds', 'police']);
  g.updateSettings('a', { platforms: [] });
  assert.deepEqual(g.settings.platforms, ['classifieds', 'police']); // mindestens eine bleibt
  g.start('a');
  assert.equal(g.platforms.length, 6);
  assert.ok(g.platforms.every((p) => ['classifieds', 'police'].includes(p)));
  assert.ok(g.platforms.every((p, i) => i === 0 || p !== g.platforms[i - 1]), 'nie zweimal direkt hintereinander');
  // durchspielen bis zum Finale: doppelte Punkte ohne Foto
  for (let r = 1; r < 6; r++) { until('reveal'); while (g.phase === 'reveal') g.next('a'); until('results'); g.next('a'); }
  assert.equal(g.round, 6);
  assert.ok(g.isFinal);
  assert.equal(g.viewFor('a').task.type, 'answer');
  until('reveal'); while (g.phase === 'reveal') g.next('a'); until('results');
  assert.equal(g.viewFor('a').multiplier, 2);
  const { g: h } = makeGame(30);
  ['a', 'b', 'c'].forEach((id) => h.join(id, id));
  h.updateSettings('a', { platforms: ['quote'] });
  h.start('a');
  assert.deepEqual(h.platforms, ['quote', 'quote', 'quote', 'photo']);
  console.log('✓ Plattform-Auswahl, Finale ohne Foto zählt doppelt');
}
// Fragen passen zur Plattform (Antwortform)
{
  const { QUESTIONS, PLATFORMS, REGULAR_PLATFORMS } = await import('../src/content.js');
  const shapeOf = new Map(Object.values(QUESTIONS).flat().map((x) => [x.q, x.shape]));
  for (const pf of REGULAR_PLATFORMS) {
    const { g } = makeGame(40 + pf.length);
    for (let i = 0; i < 8; i++) g.join(`p${i}`, `p${i}`);
    g.updateSettings('p0', { platforms: [pf], photoFinal: true });
    g.start('p0');
    assert.equal(g.platform, pf);
    for (const it of g.items) assert.ok(PLATFORMS[pf].shapes.includes(shapeOf.get(it.prompt)), `${pf}: ${it.prompt}`);
    // auch beim Wechseln der Frage
    const it = g.items[0];
    g.swapQuestion(it.victimId, { phase: 'answer', round: 1 });
    assert.ok(PLATFORMS[pf].shapes.includes(shapeOf.get(it.prompt)), `${pf} nach Wechsel: ${it.prompt}`);
  }
  // Vollständig: jedes Thema hat jede Form mindestens fünfmal, keine Frage doppelt, nichts zu lang
  const { SHAPES, CATEGORIES } = await import('../src/content.js');
  const all = Object.values(QUESTIONS).flat().map((x) => x.q);
  assert.equal(new Set(all.map((x) => x.toLowerCase())).size, all.length, 'Frage doppelt');
  for (const c of CATEGORIES) for (const s of Object.keys(SHAPES)) assert.ok(QUESTIONS[c.id].filter((x) => x.shape === s).length >= (c.adult ? 6 : 5), `${c.id}/${s}`);
  for (const q of all) assert.ok(q.length <= 110 && /[?.“]$/.test(q), q);
  // Nur eine Kategorie, volle Runde, viele Partien: nie eine völlig unpassende Frage, nie doppelt in einer Runde
  for (const pf of REGULAR_PLATFORMS) {
    const { g } = makeGame(77);
    for (let i = 0; i < 8; i++) g.join(`p${i}`, `p${i}`);
    g.updateSettings('p0', { categories: ['essen'], platforms: [pf], photoFinal: false, gameLength: 'lang' });
    g.start('p0');
    const ok = [...PLATFORMS[pf].shapes, ...PLATFORMS[pf].alt];
    for (let r = 0; r < 5; r++) {
      assert.ok(g.items.every((x) => ok.includes(shapeOf.get(x.prompt))), `${pf} Runde ${r + 1}`);
      if (PLATFORMS[pf].shapes.length + 1 > 2) assert.equal(new Set(g.items.map((x) => x.prompt)).size, 8, `${pf} doppelt`);
      g.startRound();
    }
  }
  console.log('✓ Jede Plattform bekommt nur Fragen mit passender Antwortform');
}
// 18+ Kategorien
{
  const { g } = makeGame(50);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.updateSettings('a', { categories: ['schlafzimmer'] });
  assert.ok(!g.activeCategories().includes('schlafzimmer'), 'ohne Freischaltung gesperrt');
  g.updateSettings('a', { adult: true });
  assert.ok(['schlafzimmer', 'mitternacht', 'zweideutig'].every((c) => g.settings.categories.includes(c)));
  g.updateSettings('a', { categories: ['zweideutig'] });
  assert.deepEqual(g.activeCategories(), ['zweideutig']);
  g.updateSettings('a', { family: true });
  assert.ok(!g.activeCategories().includes('zweideutig'), 'Familienmodus sperrt 18+');
  g.updateSettings('a', { family: false, adult: false });
  assert.ok(!g.settings.categories.some((c) => ['schlafzimmer', 'mitternacht', 'zweideutig'].includes(c)));
  assert.ok(g.settings.categories.length > 0);
  console.log('✓ 18+: nur nach Freischaltung, Familienmodus sperrt sie');
}
// Mit 18+-Themen in der Mischung kommen keine Fragen rund um Kindheit und Schule
{
  const { REGULAR_PLATFORMS, ADULT_CATEGORIES, QUESTIONS } = await import('../src/content.js');
  const { CHILDHOOD } = await import('../src/questions.js');
  for (const cat of ADULT_CATEGORIES) for (const x of QUESTIONS[cat]) assert.ok(!CHILDHOOD.test(x.q) && !/mit 1\d|erstes Mal (Sex|nackt)/i.test(x.q), x.q);
  const { g } = makeGame(51);
  ['a', 'b', 'c'].forEach((id) => g.join(id, id));
  g.updateSettings('a', { categories: ['schule'] });
  assert.ok(REGULAR_PLATFORMS.some((pf) => g.questionPool(999, pf).some((x) => CHILDHOOD.test(x.q))), 'ohne 18+ bleiben Schulfragen drin');
  g.updateSettings('a', { adult: true });
  g.updateSettings('a', { categories: ['schule', 'familie', 'peinlich', 'zweideutig'] });
  for (const pf of REGULAR_PLATFORMS) {
    const pool = g.questionPool(999, pf);
    assert.ok(pool.length >= 8, pf);
    assert.ok(pool.some((x) => x.cat === 'schule'), `${pf}: Schule & Job bleibt dabei`);
    for (const x of pool) assert.ok(!CHILDHOOD.test(x.q), x.q);
  }
  console.log('✓ 18+: keine Fragen zu Kindheit und Schule in derselben Partie');
}
console.log('Alles grün.');
