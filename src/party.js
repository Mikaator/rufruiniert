// Gemeinsame Grundlage für alle Spiele außer Ruf Ruiniert: Spieler, Host, Publikum,
// Verbindungsabbrüche, Timer, Speichern. Läuft im Durable Object, ohne Abhängigkeiten.
import { VERSION } from './version.js';
import { COLORS, AVATARS, RECONNECT_GRACE_MS } from './game.js';

export const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const shuffle = (arr, rand) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const pick = (arr, rand) => arr[Math.floor(rand() * arr.length)];
export const isTvId = (id) => typeof id === 'string' && id.startsWith('tv-');

/*
 * Unterklassen überschreiben:
 *   static kind, static minPlayers, static maxPlayers
 *   defaults()          eigener Zustand einer frischen Partie (JSON-fähig) -> landet in this.d
 *   defaultSettings()   Einstellungen der Lobby -> this.settings
 *   applySettings(patch)  geprüfte Übernahme, nur in der Lobby
 *   onStart()           Partie beginnt (Host hat gestartet, genug Spieler sind da)
 *   onTimeout()         Phasen-Timer abgelaufen
 *   onNext()            Host tippt „Weiter“ / „Nicht mehr warten“
 *   onMessage(id, msg)  eigene Nachrichten; return false = kein Broadcast nötig
 *   onLeave(id)         jemand ist weg (Zustand prüfen, ob es weitergehen kann)
 *   onResume()          nach einem Neustart des Servers
 *   doneFor(p)          Häkchen in der Warteliste
 *   view(id, role)      zusätzliche, nur für diese Person bestimmte Felder. NIE Geheimnisse anderer!
 * Alles, was gespeichert werden soll, gehört in this.d (JSON) oder p.* der Spieler.
 */
export class PartyGame {
  static kind = 'party';
  static minPlayers = 3;
  static maxPlayers = 8;

  constructor(code, opts = {}) {
    this.code = code;
    this.rand = opts.rand || Math.random;
    this.now = opts.now || (() => Date.now());
    this.schedule = opts.schedule || ((ms, fn) => setTimeout(fn, ms));
    this.cancel = opts.cancel || ((t) => clearTimeout(t));
    this.onChange = opts.onChange || (() => {});        // speichern + Ansicht an alle
    this.emit = opts.emit || (() => {});                // emit(id | null, payload): flüchtige Nachricht an eine Person / alle
    this.players = [];
    this.audience = new Map();
    this.kicked = new Set();
    this.hostId = null;
    this.creatorId = null;
    this.settings = this.defaultSettings();
    this.seq = 0;
    this.timer = null;
    this.reset();
  }

  defaults() { return {}; }
  defaultSettings() { return {}; }
  applySettings() {}
  onStart() {}
  onTimeout() {}
  onNext() {}
  onMessage() { return false; }
  onLeave() {}
  onResume() {}
  doneFor() { return false; }
  view() { return {}; }

  reset() {
    this.clearTimer();
    this.phase = 'lobby';
    this.round = 0;
    this.d = this.defaults();
    for (const p of this.players) p.score = 0;
  }

  player(id) { return this.players.find((p) => p.id === id); }
  face(p) { return { id: p.id, name: p.name, color: p.color, avatar: p.avatar, avatarUrl: null }; }
  requireHost(id) { if (id !== this.hostId) throw new Error('Das darf nur der Host.'); }

  // ---------- Timer ----------
  clearTimer() {
    if (this.timer) this.cancel(this.timer);
    this.timer = null; this.deadline = null; this.seq++;
  }
  // Neue Phase, optional mit Zeitlimit in Sekunden (0/null = ohne)
  setPhase(phase, seconds = 0) {
    this.clearTimer();
    this.phase = phase;
    if (seconds) this.arm(seconds * 1000);
  }
  arm(ms) {
    const token = ++this.seq;
    this.deadline = this.now() + ms;
    this.timer = this.schedule(ms, () => {
      if (token !== this.seq) return;
      this.timer = null;
      this.onTimeout();
      this.onChange();
    });
  }
  // Einmalige Aktion später; verfällt, sobald die Phase wechselt
  later(ms, fn) {
    const token = this.seq;
    return this.schedule(ms, () => { if (token !== this.seq) return; fn(); this.onChange(); });
  }

  // ---------- Speichern ----------
  toJSON() {
    return { v: 1, kind: this.constructor.kind, code: this.code, players: this.players, hostId: this.hostId, creatorId: this.creatorId,
      kicked: [...this.kicked], settings: this.settings, phase: this.phase, round: this.round, deadline: this.deadline, d: this.d };
  }
  static fromJSON(s, opts = {}) {
    const g = new this(s.code, opts);
    g.players = s.players || [];
    g.hostId = s.hostId; g.creatorId = s.creatorId || null;
    g.kicked = new Set(s.kicked || []);
    g.settings = { ...g.settings, ...s.settings };
    g.phase = s.phase; g.round = s.round || 0;
    g.d = { ...g.d, ...s.d };
    for (const p of g.players) if (p.connected) g.markAway(p.id);
    if (s.deadline) g.arm(Math.max(1500, s.deadline - g.now()));
    g.onResume();
    return g;
  }

  // ---------- Kommen und Gehen ----------
  join(id, rawName, asAudience = false) {
    const p = this.player(id);
    if (p) {
      p.connected = true; p.awaySince = null;
      if (!this.hostId || id === this.creatorId) this.hostId = id;
      return;
    }
    if (this.audience.has(id)) return;
    if (this.kicked.has(id)) throw new Error('Der Host hat dich aus diesem Raum entfernt.');
    let name = clean(rawName, 16);
    if (!name) throw new Error('Gib dir zuerst einen Namen.');
    const taken = new Set(this.players.map((x) => x.name.toLowerCase()));
    if (taken.has(name.toLowerCase())) { let n = 2; while (taken.has(`${name} ${n}`.toLowerCase())) n++; name = `${name} ${n}`; }
    if (asAudience || this.phase !== 'lobby' || this.players.length >= this.constructor.maxPlayers) {
      if (this.audience.size >= 500) throw new Error('Das Publikum ist voll.');
      this.audience.set(id, { id, name });
      return;
    }
    const colors = new Set(this.players.map((x) => x.color)), avatars = new Set(this.players.map((x) => x.avatar));
    this.players.push({ id, name, score: 0, connected: true,
      color: COLORS.find((c) => !colors.has(c)) || pick(COLORS, this.rand),
      avatar: pick(AVATARS.filter((a) => !avatars.has(a)), this.rand) || '🙂' });
    if (!this.creatorId) this.creatorId = id;
    if (!this.hostId) this.hostId = id;
  }
  leave(id) {
    if (this.audience.delete(id) || !this.player(id)) return;
    this.markAway(id);
    this.onLeave(id);
  }
  markAway(id) {
    const p = this.player(id), since = this.now();
    p.connected = false; p.awaySince = since;
    this.schedule(RECONNECT_GRACE_MS, () => {
      const q = this.player(id);
      if (!q || q.connected || q.awaySince !== since) return;
      if (this.phase === 'lobby') this.players = this.players.filter((x) => x.id !== id);
      if (this.hostId === id) {
        const next = this.players.find((x) => x.connected && x.id !== id);
        if (next) this.hostId = next.id; else if (this.phase === 'lobby') this.hostId = null;
      }
      this.onChange();
    });
  }
  kick(id, target) {
    this.requireHost(id);
    if (this.phase !== 'lobby' || target === id || !this.player(target)) return false;
    this.players = this.players.filter((p) => p.id !== target);
    this.kicked.add(target);
    return true;
  }

  // ---------- Nachrichten ----------
  isCurrent(expect) { return !expect || (expect.phase === this.phase && expect.round === this.round); }

  message(id, msg) {
    switch (msg.t) {
      case 'settings': this.requireHost(id); if (this.phase !== 'lobby') return false; this.applySettings(msg.patch || {}); return true;
      case 'profile': {
        const p = this.player(id);
        if (!p || this.phase !== 'lobby') return false;
        if (AVATARS.includes(msg.avatar)) p.avatar = msg.avatar;
        if (COLORS.includes(msg.color)) p.color = msg.color;
        return true;
      }
      case 'start':
        this.requireHost(id);
        if (this.phase !== 'lobby') return false;
        if (this.players.length < this.constructor.minPlayers) throw new Error(`Ihr braucht mindestens ${this.constructor.minPlayers} Spieler.`);
        this.reset(); this.onStart(); return true;
      case 'next': this.requireHost(id); if (!this.isCurrent(msg.expect)) return false; this.onNext(); return true;
      case 'again': // zurück in die Lobby, alle bleiben; das Publikum rückt auf freie Plätze nach
        this.requireHost(id);
        if (this.phase !== 'end') return false;
        this.reset();
        for (const a of [...this.audience.values()]) {
          if (isTvId(a.id) || this.players.length >= this.constructor.maxPlayers) continue;
          this.audience.delete(a.id); this.join(a.id, a.name);
        }
        return true;
      default: return this.onMessage(id, msg);
    }
  }

  viewFor(id) {
    const me = this.player(id), aud = this.audience.get(id);
    const role = me ? 'player' : aud ? 'audience' : isTvId(id) ? 'tv' : null;
    return {
      game: this.constructor.kind, code: this.code, version: VERSION, phase: this.phase, round: this.round,
      deadline: this.deadline, serverNow: this.now(), settings: this.settings,
      hostId: this.hostId, hostName: this.player(this.hostId)?.name || null,
      minPlayers: this.constructor.minPlayers, maxPlayers: this.constructor.maxPlayers,
      players: this.players.map((p) => ({ ...this.face(p), score: p.score, connected: p.connected, done: !!this.doneFor(p) })),
      audienceCount: this.audience.size,
      profileOptions: this.phase === 'lobby' ? { avatars: AVATARS, colors: COLORS } : undefined,
      you: { id, role, name: me?.name || aud?.name || null, isHost: id === this.hostId },
      ...this.view(id, role),
    };
  }
}
