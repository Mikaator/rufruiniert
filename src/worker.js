// Cloudflare Worker: liefert die App aus und verwaltet Räume über Durable Objects.
import { GAMES } from './games.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // ohne I und O
const ROOM_IDLE_MS = 20 * 60 * 1000;
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024;

// Nur echte Bilddateien annehmen (an den ersten Bytes erkannt)
function sniffImage(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  return null;
}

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
      const kind = url.searchParams.get('game') || 'ruf';
      if (!Object.hasOwn(GAMES, kind)) return json({ error: 'Dieses Spiel gibt es nicht.' }, 400);
      for (let i = 0; i < 10; i++) {
        const code = newCode();
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const res = await stub.fetch(`https://room/init?code=${code}&game=${kind}`, { method: 'POST' });
        if (res.ok) return json({ code, game: kind });
      }
      return json({ error: 'Gerade ist kein Raum frei. Versuch es gleich nochmal.' }, 503);
    }

    // Welches Spiel läuft in diesem Raum? Die Startseite leitet danach weiter.
    const which = url.pathname.match(/^\/api\/room\/([A-Za-z]{4})$/);
    if (which) return env.ROOMS.get(env.ROOMS.idFromName(which[1].toUpperCase())).fetch('https://room/which');

    const media = url.pathname.match(/^\/(?:api\/photo|api\/avatar|img)\/([A-Za-z]{4})(?:\/[\w-]+)?$/);
    if (media) {
      const stub = env.ROOMS.get(env.ROOMS.idFromName(media[1].toUpperCase()));
      return stub.fetch(request);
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
    this.photos = new Map();  // Zwischenspeicher für hochgeladene Fotos
    this.saveTimer = null;
    // Spielstand aus dem Speicher holen: so überlebt ein Raum Deploys und Neustarts
    state.blockConcurrencyWhile(async () => {
      const saved = await state.storage.get('game');
      if (saved) this.setGame(GAMES[saved.kind || 'ruf'].fromJSON(saved, this.gameOpts()), saved.kind || 'ruf');
    });
  }

  gameOpts() {
    return {
      onChange: () => this.broadcast(),
      emit: (id, payload) => {
        const text = JSON.stringify(payload);
        for (const [ws, sid] of this.sockets) {
          if (id === null || sid === id) try { ws.send(text); } catch { /* Verbindung schon zu */ }
        }
      },
    };
  }
  setGame(game, kind) { this.game = game; this.kind = kind; }

  // Gebündelt speichern, damit nicht jeder Tastendruck einen Schreibvorgang auslöst
  persist() {
    if (this.saveTimer || !this.game) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      if (this.game) this.state.storage.put('game', this.game.toJSON());
    }, 400);
  }

  async wipe() {
    if (this.saveTimer) { clearTimeout(this.saveTimer); this.saveTimer = null; }
    this.game?.dispose?.(); // laufende Takte anhalten
    this.game = null;
    this.photos.clear();
    await this.state.storage.deleteAll();
  }

  async clearPhotos() {
    this.photos.clear();
    const keys = [...(await this.state.storage.list({ prefix: 'photo:' })).keys()];
    if (keys.length) await this.state.storage.delete(keys);
  }

  // Wird 20 Minuten nach dem letzten Verlassen ausgelöst
  async alarm() {
    if (this.sockets.size === 0) await this.wipe(); // Raumcode wird wieder frei
  }

  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === '/init') {
      if (this.game) return new Response('belegt', { status: 409 });
      await this.wipe();
      const kind = url.searchParams.get('game') || 'ruf';
      this.setGame(new GAMES[kind](url.searchParams.get('code'), this.gameOpts()), kind);
      await this.state.storage.put('game', this.game.toJSON());
      this.armIdle();
      return new Response('ok');
    }

    if (url.pathname === '/which') return this.game ? json({ game: this.kind }) : json({ error: 'Diesen Raum gibt es nicht (mehr). Prüf den Code.' }, 404);

    // Fotos und Profilbilder gibt es nur bei Ruf Ruiniert
    if (this.kind !== 'ruf' && request.method === 'POST') return json({ error: 'Das geht in diesem Spiel nicht.' }, 409);

    const upload = url.pathname.match(/^\/api\/photo\/([A-Za-z]{4})$/);
    if (upload && request.method === 'POST') {
      if (!this.game) return json({ error: 'Diesen Raum gibt es nicht mehr.' }, 404);
      const pid = url.searchParams.get('pid') || '';
      if (!this.game.canUpload(pid)) return json({ error: 'Gerade kannst du kein Foto hochladen.' }, 409);
      const buf = await request.arrayBuffer();
      if (buf.byteLength > MAX_PHOTO_BYTES) return json({ error: 'Das Foto ist zu groß.' }, 413);
      const type = sniffImage(new Uint8Array(buf.slice(0, 12)));
      if (!type) return json({ error: 'Das ist kein Foto, das wir lesen können.' }, 415);
      const key = crypto.randomUUID();
      this.photos.set(key, { buf, type });
      await this.state.storage.put(`photo:${key}`, { buf, type });
      const late = this.game.phase !== 'answer';
      if (!this.game.setUploadedPhoto(pid, `/img/${this.game.code}/${key}`, url.searchParams.get('confirm') === '1')) {
        return json({ error: 'Gerade kannst du kein Foto hochladen.' }, 409);
      }
      this.broadcast();
      return json({ ok: true, late });
    }

    const avatarUp = url.pathname.match(/^\/api\/avatar\/([A-Za-z]{4})$/);
    if (avatarUp && request.method === 'POST') {
      if (!this.game) return json({ error: 'Diesen Raum gibt es nicht mehr.' }, 404);
      const pid = url.searchParams.get('pid') || '';
      const p = this.game.player(pid);
      if (!p || !this.game.canEditProfile()) return json({ error: 'Dein Profilbild kannst du in der Lobby ändern.' }, 409);
      const buf = await request.arrayBuffer();
      if (buf.byteLength > 400 * 1024) return json({ error: 'Das Bild ist zu groß.' }, 413);
      const type = sniffImage(new Uint8Array(buf.slice(0, 12)));
      if (!type) return json({ error: 'Das ist kein Bild, das wir lesen können.' }, 415);
      // altes Profilbild entfernen
      const old = p.avatarUrl && p.avatarUrl.split('/').pop();
      if (old) { this.photos.delete(old); await this.state.storage.delete(`avatar:${old}`); }
      const key = `av-${crypto.randomUUID()}`;
      this.photos.set(key, { buf, type });
      await this.state.storage.put(`avatar:${key}`, { buf, type });
      this.game.setAvatarUrl(pid, `/img/${this.game.code}/${key}`);
      this.broadcast();
      return json({ ok: true });
    }

    const img = url.pathname.match(/^\/img\/[A-Za-z]{4}\/([\w-]+)$/);
    if (img) {
      let photo = this.photos.get(img[1]);
      if (!photo) {
        photo = await this.state.storage.get(`${img[1].startsWith('av-') ? 'avatar' : 'photo'}:${img[1]}`);
        if (photo) this.photos.set(img[1], photo);
      }
      if (!photo) return new Response('Nicht gefunden', { status: 404 });
      return new Response(photo.buf, {
        headers: { 'content-type': photo.type, 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff' },
      });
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
    // Schließen bestätigen, sonst bleibt die Verbindung beim Client halb offen
    server.addEventListener('close', () => { try { server.close(1000); } catch { /* schon zu */ } closed(); });
    server.addEventListener('error', closed);
    return new Response(null, { status: 101, webSocket: client });
  }

  armIdle() {
    if (this.sockets.size === 0) this.state.storage.setAlarm(Date.now() + ROOM_IDLE_MS);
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
        if (!msg.tv) g.join(id, msg.name, !!msg.audience);
        else if (!id.startsWith('tv-')) throw new Error('Ungültige Bildschirm-ID.');
        this.sockets.set(ws, id);
        this.armIdle();
      } else {
        const id = this.sockets.get(ws);
        if (!id) return;
        if (msg.t === 'close') { g.requireHost(id); this.closeRoom(); return; }
        if (msg.t === 'kick') this.kick(g, id, msg.playerId);
        else if (this.kind !== 'ruf') { if (g.message(id, msg) === false) return; }
        else switch (msg.t) {
          case 'settings': g.updateSettings(id, msg.patch || {}); break;
          case 'start': g.start(id); break;
          case 'submit':
            if (g.submit(id, msg.text, msg.expect) === 'late') this.send(ws, { type: 'info', msg: 'Knapp! Deine Antwort zählt noch.' });
            break;
          case 'swap': g.swapQuestion(id, msg.expect); break;
          case 'photo': g.pickPhoto(id, msg.index, msg.expect, !!msg.upload); break;
          case 'vote': g.vote(id, msg.itemId); break;
          case 'joker': g.setJoker(id, msg.on, msg.expect); break;
          case 'suspect': g.suspect(id, String(msg.playerId || '')); break;
          case 'poke': {
            // höchstens alle 3 Sekunden, damit es ein Stupser bleibt
            const now = Date.now();
            const target = String(msg.playerId || '');
            if (now - (ws.pokeAt || 0) < 3000 || !g.canPoke(id, target)) return;
            ws.pokeAt = now;
            for (const [sock, sid] of this.sockets) {
              if (sid === target) this.send(sock, { type: 'poke', name: g.player(id).name });
            }
            return;
          }
          case 'next': g.next(id, msg.expect); break;
          case 'censor': g.censor(id, msg.itemId); break;
          case 'again': g.playAgain(id); if (g.phase === 'lobby') this.clearPhotos(); break;
          case 'react': {
            // höchstens 5 Reaktionen pro Sekunde und Handy
            const now = Date.now();
            ws.reactAt = (ws.reactAt || []).filter((x) => now - x < 1000);
            if (ws.reactAt.length >= 5 || !g.react(id, msg.emoji)) return;
            ws.reactAt.push(now);
            const who = g.player(id);
            for (const [sock] of this.sockets) {
              if (sock !== ws) this.send(sock, { type: 'react', emoji: msg.emoji, color: who?.color || null });
            }
            this.persist();
            return;
          }
          case 'draft': g.draft(id, msg.text, msg.photo, msg.expect); this.persist(); return; // kein Broadcast nötig
          case 'avatar': g.changeAvatar(id); break;
          case 'profile': g.updateProfile(id, msg.patch || {}); break;
          case 'joinnext': g.joinNext(id); break;
          case 'declinenext': g.declineNext(id); break;
          case 'addq': g.addQuestion(id, msg.text); break;
          case 'delq': g.removeQuestion(id, msg.qid); break;
          default: return;
        }
      }
    } catch (err) {
      this.send(ws, { type: 'error', fatal: msg.t === 'hello', msg: err.message || 'Das hat nicht geklappt.' });
      return;
    }
    this.broadcast();
  }

  kick(g, id, playerId) {
    if (!g.kick(id, playerId)) return;
    for (const [sock, sid] of this.sockets) {
      if (sid !== playerId) continue;
      this.send(sock, { type: 'error', fatal: true, code: 'kicked', msg: 'Der Host hat dich aus dem Raum entfernt.' });
      this.sockets.delete(sock);
      try { sock.close(4001, 'kicked'); } catch { /* schon zu */ }
    }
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

  // Host schließt den Raum: alle rauswerfen, Code wird wieder frei
  closeRoom() {
    for (const [sock] of this.sockets) {
      this.send(sock, { type: 'error', fatal: true, code: 'closed', msg: 'Der Host hat den Raum geschlossen.' });
      try { sock.close(4000, 'closed'); } catch { /* schon zu */ }
    }
    this.sockets.clear();
    if (this.game?.timer) this.game.cancel(this.game.timer);
    if (this.game) this.game.seq++;
    this.wipe();
  }

  broadcast() {
    if (!this.game) return;
    this.persist();
    for (const [ws, id] of this.sockets) {
      this.send(ws, { type: 'state', state: this.game.viewFor(id) });
    }
  }
}
