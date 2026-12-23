// Gemeinsame Raumlogik: jedes Spiel lässt sich anlegen, betreten, speichern und wiederherstellen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAMES } from '../src/games.js';
import { VERSION } from '../src/version.js';
import { Room } from '../src/worker.js';

const quiet = { schedule: () => null, cancel: () => {} };
for (const [kind, Cls] of Object.entries(GAMES)) {
  if (kind === 'ruf') continue;
  const g = new Cls('ABCD', quiet);
  assert.equal(Cls.kind, kind);
  ['a', 'b', 'c'].forEach((id) => g.join(id, 'Kim'));
  assert.deepEqual(g.players.map((p) => p.name), ['Kim', 'Kim 2', 'Kim 3']);
  assert.throws(() => g.message('b', { t: 'start' }));
  g.kick('a', 'c');
  assert.throws(() => g.join('c', 'Kim'));
  const h = Cls.fromJSON(JSON.parse(JSON.stringify(g.toJSON())), quiet);
  assert.equal(h.hostId, 'a');
  assert.equal(h.viewFor('b').you.role, 'player');
  assert.equal(h.viewFor('fremd').you.role, null);
  h.dispose?.(); g.dispose?.();
  const html = fs.readFileSync(new URL(`../public/${kind}/index.html`, import.meta.url), 'utf8');
  assert.ok(html.includes(`data-version="${VERSION}"`), `${kind}: data-version passt nicht`);
  for (const f of [`/${kind}/app.js`, `/${kind}/style.css`, '/shared/party.css']) assert.ok(html.includes(`${f}?v=${VERSION}`), `${kind}: ${f} ohne Version`);
}
// Räume alter Versionen haben kein Spiel gespeichert: das ist immer Ruf Ruiniert
{
  const store = new Map();
  const state = { blockConcurrencyWhile(fn) { this.ready = fn(); }, storage: { get: async (k) => store.get(k), put: async (k, v) => { store.set(k, structuredClone(v)); }, deleteAll: async () => store.clear(), setAlarm: async () => {}, list: async () => new Map() } };
  const make = async () => { const r = new Room(state, {}); await state.ready; return r; };
  const which = async (r) => (await r.fetch(new Request('https://room/which'))).json();
  let r = await make();
  assert.ok((await which(r)).error);
  await r.fetch(new Request('https://room/init?code=ABCD&game=opas-pc', { method: 'POST' }));
  assert.equal((await which(await make())).game, 'opas-pc');
  await r.wipe();
  await r.fetch(new Request('https://room/init?code=ABCD', { method: 'POST' }));
  assert.equal(store.get('game').kind, undefined);
  assert.equal((await which(await make())).game, 'ruf');
}
console.log('✓ Gemeinsame Räume: Beitreten, Speichern, Spiel je Raum');
process.exit(0);
