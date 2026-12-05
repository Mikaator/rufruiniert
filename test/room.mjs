// Prüft das Durable Object mit einem nachgebauten Speicher: Anlegen, Speichern,
// Wiederherstellen nach Neustart, Foto-Upload und Aufräumen.
import assert from 'node:assert/strict';
import { Room } from '../src/worker.js';

function makeState(store = new Map()) {
  let alarm = null;
  let ready = Promise.resolve();
  return {
    store,
    get alarm() { return alarm; },
    blockConcurrencyWhile(fn) { ready = fn(); return ready; },
    get ready() { return ready; },
    storage: {
      async get(k) { return store.has(k) ? structuredClone(store.get(k)) : undefined; },
      async put(k, v) { store.set(k, structuredClone(v)); },
      async delete(k) { (Array.isArray(k) ? k : [k]).forEach((x) => store.delete(x)); },
      async deleteAll() { store.clear(); },
      async list({ prefix }) { return new Map([...store].filter(([k]) => k.startsWith(prefix))); },
      async setAlarm(t) { alarm = t; },
    },
  };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const state = makeState();
const room = new Room(state, {});
await state.ready;
let res = await room.fetch(new Request('https://room/init?code=ABCD', { method: 'POST' }));
assert.equal(res.status, 200);
assert.ok(state.store.has('game'));
res = await room.fetch(new Request('https://room/init?code=ABCD', { method: 'POST' }));
assert.equal(res.status, 409);

// Spieler direkt über die Spiellogik hinzufügen und Spiel ins Finale bringen
const g = room.game;
['a', 'b', 'c'].forEach((id) => g.join(id, id));
g.start('a');
g.platforms[0] = 'photo'; g.round = 0; g.startRound();
room.broadcast();
await wait(500);
assert.equal(state.store.get('game').phase, 'answer');

// Foto hochladen
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
res = await room.fetch(new Request('https://x/api/photo/ABCD?pid=a&confirm=1', { method: 'POST', body: jpeg }));
assert.equal(res.status, 200);
const url = room.game.items.find((x) => x.victimId === 'a').photo.url;
assert.match(url, /^\/img\/ABCD\//);
res = await room.fetch(new Request('https://x/api/photo/ABCD?pid=a', { method: 'POST', body: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) }));
assert.equal(res.status, 409); // schon gewählt
res = await room.fetch(new Request('https://x/api/photo/ABCD?pid=b', { method: 'POST', body: new Uint8Array(12) }));
assert.equal(res.status, 415); // kein Bild
await wait(500);

// Neustart: neue Instanz mit demselben Speicher
const room2 = new Room(state, {});
await state.ready;
assert.equal(room2.game.phase, 'answer');
assert.equal(room2.game.hostId, 'a');
res = await room2.fetch(new Request(`https://x${url}`));
assert.equal(res.status, 200);
assert.equal(res.headers.get('content-type'), 'image/jpeg');
assert.equal((await res.arrayBuffer()).byteLength, jpeg.length);

// Aufräumen nach Leerlauf
await room2.alarm();
assert.equal(room2.game, null);
assert.equal(state.store.size, 0);
console.log('✓ Raum: speichern, Neustart überstehen, Foto-Upload, aufräumen');
process.exit(0);
