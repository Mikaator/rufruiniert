// Cloudflare Worker: liefert die App aus und verwaltet Räume über Durable Objects.
import { Game } from './game.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // ohne I und O
const ROOM_IDLE_MS = 20 * 60 * 1000;

function newCode() {
  const buf = new Uint8Array(4);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => LETTERS[b % LETTERS.length]).join('');
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/create' && request.method === 'POST') {
      for (let i = 0; i < 10; i++) {
        const code = newCode();
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const res = await stub.fetch(`https://room/init?code=${code}`, { method: 'POST' });
        if (res.ok) return json({ code });
      }
      return json({ error: 'Gerade ist kein Raum frei. Versuch es gleich nochmal.' }, 503);
    }

    const ws = url.pathname.match(/^\/ws\/([A-Za-z]{4})$/);
    if (ws) {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket erwartet', { status: 426 });
      const code = ws[1].toUpperCase();
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      return stub.fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.game = null;
    this.sockets = new Map(); // WebSocket -> Spieler-ID
    this.idleTimer = null;
  }

  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === '/init') {
      if (this.game) return new Response('belegt', { status: 409 });
      this.game = new Game(url.searchParams.get('code'), { onChange: () => this.broadcast() });
      this.armIdle();
      return new Response('ok');
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    if (!this.game) {
      server.send(JSON.stringify({ type: 'error', fatal: true, code: 'noroom', msg: 'Diesen Raum gibt es nicht (mehr). Prüf den Code.' }));
      server.close(4004, 'noroom');
      return new Response(null, { status: 101, webSocket: client });
    }

    server.addEventListener('message', (ev) => this.onMessage(server, ev.data));
    const closed = () => this.onClose(server);
    server.addEventListener('close', closed);
    server.addEventListener('error', closed);
    return new Response(null, { status: 101, webSocket: client });
  }

  armIdle() {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    if (this.sockets.size === 0) {
      this.idleTimer = setTimeout(() => {
        if (this.sockets.size === 0) this.game = null; // Raumcode wird wieder frei
      }, ROOM_IDLE_MS);
    }
  }

  send(ws, data) {
    try { ws.send(JSON.stringify(data)); } catch { /* Verbindung schon zu */ }
  }

  onMessage(ws, raw) {
    if (!this.game) return;
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    const g = this.game;
    try {
      if (msg.t === 'ping') { this.send(ws, { type: 'pong' }); return; }
      if (msg.t === 'hello') {
        const id = String(msg.id || '').slice(0, 64);
        if (!id) throw new Error('Keine Spieler-ID.');
        g.join(id, msg.name, !!msg.audience);
        this.sockets.set(ws, id);
        this.armIdle();
      } else {
        const id = this.sockets.get(ws);
        if (!id) return;
        switch (msg.t) {
          case 'settings': g.updateSettings(id, msg.patch || {}); break;
          case 'start': g.start(id); break;
          case 'submit': g.submit(id, msg.text); break;
          case 'photo': g.pickPhoto(id, msg.index); break;
          case 'vote': g.vote(id, msg.itemId); break;
          case 'next': g.next(id); break;
          case 'censor': g.censor(id, msg.itemId); break;
          case 'again': g.playAgain(id); break;
          case 'avatar': g.changeAvatar(id); break;
          case 'kick':
            if (g.kick(id, msg.playerId)) {
              for (const [sock, sid] of this.sockets) {
                if (sid !== msg.playerId) continue;
                this.send(sock, { type: 'error', fatal: true, code: 'kicked', msg: 'Der Host hat dich aus dem Raum entfernt.' });
                this.sockets.delete(sock);
                try { sock.close(4001, 'kicked'); } catch { /* schon zu */ }
              }
            }
            break;
          default: return;
        }
      }
    } catch (err) {
      this.send(ws, { type: 'error', fatal: msg.t === 'hello', msg: err.message || 'Das hat nicht geklappt.' });
      return;
    }
    this.broadcast();
  }

  onClose(ws) {
    const id = this.sockets.get(ws);
    if (!this.sockets.delete(ws)) return;
    const stillHere = [...this.sockets.values()].includes(id);
    if (id && !stillHere && this.game) {
      this.game.leave(id);
      this.broadcast();
    }
    this.armIdle();
  }

  broadcast() {
    if (!this.game) return;
    for (const [ws, id] of this.sockets) {
      this.send(ws, { type: 'state', state: this.game.viewFor(id) });
    }
  }
}
