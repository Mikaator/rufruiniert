// Spiellogik für "Ruf Ruiniert" – läuft im Durable Object, ohne Abhängigkeiten.
import { PLATFORMS, REGULAR_PLATFORMS, FINAL_PLATFORM, PROMPTS, PHOTOS, BOT } from './content.js';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const MAX_AUDIENCE = 10000;
export const TOTAL_ROUNDS = 4;

const COLORS = ['#FF3D7F', '#FFE14D', '#3DF5C8', '#FF9447', '#B98CFF', '#4DD2FF', '#A6FF4D', '#FF6B6B'];
const AVATARS = ['🦊', '🐸', '🦉', '🐙', '🦄', '🐢', '🐼', '🦖', '🐝', '🐧', '🦝', '🐌', '🦩', '🐳'];
// Sekunden pro Phase
const TIMES = { answer: 80, photo: 30, twist: 80, vote: 40, reveal: 10 };

const shuffle = (arr, rand) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (arr, rand) => arr[Math.floor(rand() * arr.length)];
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export function toHashtag(text) {
  const words = clean(text, 60).replace(/^#+/, '').split(/[\s#]+/).filter(Boolean);
  if (!words.length) return '';
  return '#' + words.map((w, i) => (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w.charAt(0).toUpperCase() + w.slice(1))).join('');
}

export class Game {
  constructor(code, opts = {}) {
    this.code = code;
    this.rand = opts.rand || Math.random;
    this.now = opts.now || (() => Date.now());
    this.schedule = opts.schedule || ((ms, fn) => setTimeout(fn, ms));
    this.cancel = opts.cancel || ((t) => clearTimeout(t));
    this.onChange = opts.onChange || (() => {});
    this.players = [];
    this.audience = new Map();
    this.hostId = null;
    this.settings = { family: false, longTimers: false };
    this.resetMatch();
  }

  resetMatch() {
    this.phase = 'lobby';
    this.round = 0;
    this.platforms = [];
    this.items = [];
    this.usedPrompts = new Set();
    this.usedPhotos = new Set();
    this.deadline = null;
    this.revealIndex = -1;
    this.results = null;
    this.audienceFavorite = [];
    this.seq = (this.seq || 0) + 1;
    if (this.timer) this.cancel(this.timer);
    this.timer = null;
    for (const p of this.players) p.score = 0;
  }

  // ---------- Hilfen ----------
  humans() { return this.players.filter((p) => !p.bot); }
  player(id) { return this.players.find((p) => p.id === id); }
  get platform() { return this.platforms[this.round - 1] || null; }
  get isFinal() { return this.platform === FINAL_PLATFORM; }
  factor(phase) { return this.settings.longTimers && phase !== 'reveal' ? 2 : 1; }

  setTimer(phase, seconds) {
    if (this.timer) this.cancel(this.timer);
    const token = ++this.seq;
    if (seconds == null) { this.deadline = null; this.timer = null; return token; }
    const ms = seconds * 1000 * this.factor(phase);
    this.deadline = this.now() + ms;
    this.timer = this.schedule(ms, () => {
      if (token !== this.seq) return;
      this.onTimeout();
      this.onChange();
    });
    return token;
  }

  later(ms, fn) {
    const token = this.seq;
    this.schedule(ms, () => {
      if (token !== this.seq) return;
      fn();
      this.onChange();
    });
  }

  onTimeout() {
    if (this.phase === 'answer') this.toTwist();
    else if (this.phase === 'twist') this.toReveal();
    else if (this.phase === 'reveal') this.nextReveal();
    else if (this.phase === 'vote') this.toResults();
  }

  // ---------- Lobby ----------
  join(id, rawName, asAudience = false) {
    const existing = this.player(id);
    if (existing) {
      existing.connected = true;
      if (!this.hostId || !this.player(this.hostId)?.connected) this.hostId = id;
      return { role: 'player' };
    }
    if (this.audience.has(id)) return { role: 'audience' };

    let name = clean(rawName, 16);
    if (!name) throw new Error('Gib dir zuerst einen Namen.');
    const taken = new Set(this.players.map((p) => p.name.toLowerCase()));
    if (taken.has(name.toLowerCase())) {
      let n = 2;
      while (taken.has(`${name} ${n}`.toLowerCase())) n++;
      name = `${name} ${n}`;
    }

    const full = this.humans().length >= MAX_PLAYERS;
    if (asAudience || this.phase !== 'lobby' || full) {
      if (this.audience.size >= MAX_AUDIENCE) throw new Error('Das Publikum ist voll.');
      this.audience.set(id, { id, name });
      return { role: 'audience' };
    }

    const usedColors = new Set(this.players.map((p) => p.color));
    const usedAvatars = new Set(this.players.map((p) => p.avatar));
    this.players.push({
      id, name,
      color: COLORS.find((c) => !usedColors.has(c)) || pick(COLORS, this.rand),
      avatar: pick(AVATARS.filter((a) => !usedAvatars.has(a)), this.rand) || '🙂',
      score: 0, connected: true, bot: false,
    });
    if (!this.hostId || !this.player(this.hostId)?.connected) this.hostId = id;
    return { role: 'player' };
  }

  leave(id) {
    if (this.audience.has(id)) { this.audience.delete(id); return; }
    const p = this.player(id);
    if (!p) return;
    if (this.phase === 'lobby') this.players = this.players.filter((x) => x.id !== id);
    else p.connected = false;
    if (this.hostId === id) {
      const next = this.humans().find((x) => x.connected && x.id !== id);
      this.hostId = next ? next.id : (this.phase === 'lobby' ? null : id);
    }
    if (this.phase === 'vote') this.checkVotesDone();
  }

  requireHost(id) {
    if (id !== this.hostId) throw new Error('Das darf nur der Host.');
  }

  updateSettings(id, patch) {
    this.requireHost(id);
    if (this.phase !== 'lobby') return;
    if (typeof patch.family === 'boolean') this.settings.family = patch.family;
    if (typeof patch.longTimers === 'boolean') this.settings.longTimers = patch.longTimers;
  }

  start(id) {
    this.requireHost(id);
    if (this.phase !== 'lobby') return;
    this.players = this.players.filter((p) => !p.bot && p.connected);
    const n = this.humans().length;
    if (n < MIN_PLAYERS) throw new Error(`Ihr braucht mindestens ${MIN_PLAYERS} Spieler.`);
    if (n === 3) {
      this.players.push({ id: 'bot-bernd', name: BOT.name, color: '#C9C9D9', avatar: BOT.avatar, score: 0, connected: true, bot: true });
    }
    this.resetMatch();
    this.platforms = [...shuffle(REGULAR_PLATFORMS, this.rand).slice(0, TOTAL_ROUNDS - 1), FINAL_PLATFORM];
    this.startRound();
  }

  // ---------- Runden ----------
  startRound() {
    this.round++;
    const platform = this.platform;
    const order = shuffle(this.players, this.rand);
    let pool = [];
    if (platform !== FINAL_PLATFORM) {
      pool = PROMPTS[platform].filter((p) => !(this.settings.family && p.spicy)).map((p) => p.q);
      const fresh = pool.filter((q) => !this.usedPrompts.has(q));
      pool = shuffle(fresh.length >= order.length ? fresh : pool, this.rand);
    }
    let photoPool = shuffle(PHOTOS.filter((_, i) => !this.usedPhotos.has(i)).map((p) => PHOTOS.indexOf(p)), this.rand);

    this.items = order.map((victim, i) => {
      const twister = order[(i + 1) % order.length];
      const item = {
        id: `r${this.round}-${i}`,
        platform,
        victimId: victim.id,
        twisterId: twister.id,
        prompt: null, answer: null, twist: null,
        photoOptions: null, photo: null,
        stars: 3 + Math.floor(this.rand() * 3),
        votes: [], audienceVotes: [], censored: false, autoFilled: false,
      };
      if (platform === FINAL_PLATFORM) {
        if (photoPool.length < 2) photoPool = shuffle(PHOTOS.map((_, k) => k), this.rand);
        const a = photoPool.pop(), b = photoPool.pop();
        this.usedPhotos.add(a); this.usedPhotos.add(b);
        item.photoOptions = [PHOTOS[a], PHOTOS[b]];
      } else {
        item.prompt = pool[i % pool.length];
        this.usedPrompts.add(item.prompt);
      }
      return item;
    });

    this.results = null;
    this.revealIndex = -1;
    this.phase = 'answer';
    this.setTimer('answer', platform === FINAL_PLATFORM ? TIMES.photo : TIMES.answer);
    for (const item of this.items) {
      const v = this.player(item.victimId);
      if (v.bot) this.later(1500 + this.rand() * 4000, () => this.botAnswer(item));
    }
  }

  botAnswer(item) {
    if (this.phase !== 'answer') return;
    if (item.platform === FINAL_PLATFORM) this.pickPhoto(item.victimId, Math.floor(this.rand() * 2));
    else this.submit(item.victimId, pick(BOT.answers[item.platform], this.rand));
  }

  botTwist(item) {
    if (this.phase !== 'twist') return;
    this.submit(item.twisterId, pick(BOT.twists[item.platform], this.rand));
  }

  submit(id, text) {
    if (this.phase === 'answer') {
      const item = this.items.find((x) => x.victimId === id);
      if (!item || item.platform === FINAL_PLATFORM || item.answer) return;
      const t = clean(text, 140);
      if (!t) throw new Error('Schreib erst etwas.');
      item.answer = t;
      if (this.items.every((x) => x.answer)) this.toTwist();
    } else if (this.phase === 'twist') {
      const item = this.items.find((x) => x.twisterId === id);
      if (!item || item.twist) return;
      const max = PLATFORMS[item.platform].twistMax;
      const t = item.platform === 'social' ? toHashtag(text).slice(0, max) : clean(text, max);
      if (!t || t === '#') throw new Error('Schreib erst etwas.');
      item.twist = t;
      if (this.items.every((x) => x.twist)) this.toReveal();
    }
  }

  pickPhoto(id, index) {
    if (this.phase !== 'answer') return;
    const item = this.items.find((x) => x.victimId === id);
    if (!item || item.platform !== FINAL_PLATFORM || item.photo) return;
    item.photo = item.photoOptions[index === 1 ? 1 : 0];
    if (this.items.every((x) => x.photo)) this.toTwist();
  }

  toTwist() {
    for (const item of this.items) {
      if (item.platform === FINAL_PLATFORM && !item.photo) { item.photo = item.photoOptions[0]; item.autoFilled = true; }
      if (item.platform !== FINAL_PLATFORM && !item.answer) { item.answer = pick(BOT.answers[item.platform], this.rand); item.autoFilled = true; }
    }
    this.phase = 'twist';
    this.setTimer('twist', TIMES.twist);
    for (const item of this.items) {
      if (this.player(item.twisterId).bot) this.later(3000 + this.rand() * 6000, () => this.botTwist(item));
    }
  }

  toReveal() {
    for (const item of this.items) {
      if (!item.twist) { item.twist = pick(BOT.twists[item.platform], this.rand); item.autoFilled = true; }
    }
    this.items = shuffle(this.items, this.rand);
    this.phase = 'reveal';
    this.revealIndex = 0;
    this.setTimer('reveal', TIMES.reveal);
  }

  nextReveal() {
    if (this.phase !== 'reveal') return;
    this.revealIndex++;
    if (this.revealIndex >= this.items.length) this.toVote();
    else this.setTimer('reveal', TIMES.reveal);
  }

  censor(id, itemId) {
    this.requireHost(id);
    if (this.phase !== 'reveal' && this.phase !== 'vote') return;
    const item = this.items.find((x) => x.id === itemId);
    if (!item) return;
    item.censored = true;
    item.votes = [];
    item.audienceVotes = [];
    if (this.phase === 'vote') this.checkVotesDone();
  }

  // ---------- Abstimmung ----------
  canVote(id, item) {
    return !item.censored && item.victimId !== id && item.twisterId !== id;
  }

  hasVoted(id) {
    return this.items.some((x) => x.votes.includes(id) || x.audienceVotes.includes(id));
  }

  toVote() {
    const open = this.items.filter((x) => !x.censored);
    if (open.length < 2) { this.toResults(); return; }
    this.phase = 'vote';
    this.revealIndex = this.items.length - 1;
    this.setTimer('vote', TIMES.vote);
    for (const bot of this.players.filter((p) => p.bot)) {
      this.later(2000 + this.rand() * 5000, () => {
        const options = this.items.filter((x) => this.canVote(bot.id, x));
        if (options.length) this.vote(bot.id, pick(options, this.rand).id);
      });
    }
    this.checkVotesDone();
  }

  vote(id, itemId) {
    if (this.phase !== 'vote' || this.hasVoted(id)) return;
    const item = this.items.find((x) => x.id === itemId);
    if (!item) return;
    if (this.audience.has(id)) {
      if (item.censored) return;
      item.audienceVotes.push(id);
      return;
    }
    if (!this.player(id)) return;
    if (!this.canVote(id, item)) throw new Error('Dafür kannst du nicht stimmen.');
    item.votes.push(id);
    this.checkVotesDone();
  }

  checkVotesDone() {
    if (this.phase !== 'vote') return;
    const voters = this.players.filter((p) => p.connected && this.items.some((x) => this.canVote(p.id, x)));
    if (voters.every((p) => this.hasVoted(p.id))) this.toResults();
  }

  toResults() {
    const mult = this.isFinal ? 2 : 1;
    const before = Object.fromEntries(this.players.map((p) => [p.id, p.score]));
    const open = this.items.filter((x) => !x.censored);
    const maxAud = Math.max(0, ...open.map((x) => x.audienceVotes.length));
    this.audienceFavorite = maxAud > 0 ? open.filter((x) => x.audienceVotes.length === maxAud).map((x) => x.id) : [];

    const total = (x) => (x.censored ? 0 : x.votes.length + (this.audienceFavorite.includes(x.id) ? 1 : 0));
    const best = Math.max(0, ...this.items.map(total));

    this.results = this.items.map((x) => {
      const v = total(x);
      const burn = best > 0 && v === best;
      const twisterPts = (v * 100 + (burn ? 150 : 0)) * mult;
      const victimPts = v * 20 * mult;
      this.player(x.twisterId).score += twisterPts;
      this.player(x.victimId).score += victimPts;
      return { id: x.id, votes: v, burn, twisterPts, victimPts, audienceFavorite: this.audienceFavorite.includes(x.id) };
    });
    this.scoreBefore = before;
    this.phase = 'results';
    this.setTimer('results', null);
  }

  next(id) {
    this.requireHost(id);
    if (this.phase === 'reveal') this.nextReveal();
    else if (this.phase === 'results') {
      if (this.round >= TOTAL_ROUNDS) { this.phase = 'end'; this.setTimer('end', null); }
      else this.startRound();
    }
  }

  playAgain(id) {
    this.requireHost(id);
    if (this.phase !== 'end') return;
    this.players = this.players.filter((p) => !p.bot && p.connected);
    this.resetMatch();
  }

  // ---------- Sicht pro Person ----------
  publicItem(x, withTwister = false) {
    const v = this.player(x.victimId);
    const out = {
      id: x.id, platform: x.platform,
      victim: { id: v.id, name: v.name, color: v.color, avatar: v.avatar },
      answer: x.censored ? null : x.answer,
      twist: x.censored ? null : x.twist,
      photo: x.censored ? null : x.photo,
      stars: x.stars, censored: x.censored,
    };
    if (withTwister) {
      const t = this.player(x.twisterId);
      out.twister = { id: t.id, name: t.name, color: t.color, avatar: t.avatar };
      out.prompt = x.prompt;
      out.voters = x.votes.map((vid) => this.player(vid)).filter(Boolean).map((p) => ({ name: p.name, avatar: p.avatar, color: p.color }));
      out.audienceVotes = x.audienceVotes.length;
    }
    return out;
  }

  doneFor(p) {
    if (this.phase === 'answer') {
      const it = this.items.find((x) => x.victimId === p.id);
      return !!(it && (it.answer || it.photo));
    }
    if (this.phase === 'twist') {
      const it = this.items.find((x) => x.twisterId === p.id);
      return !!(it && it.twist);
    }
    if (this.phase === 'vote') return this.hasVoted(p.id) || !this.items.some((x) => this.canVote(p.id, x));
    return false;
  }

  viewFor(id) {
    const me = this.player(id);
    const aud = this.audience.get(id);
    const platform = this.platform ? PLATFORMS[this.platform] : null;
    const view = {
      code: this.code,
      phase: this.phase,
      round: this.round,
      totalRounds: TOTAL_ROUNDS,
      platform,
      deadline: this.deadline,
      serverNow: this.now(),
      hostId: this.hostId,
      hostName: this.player(this.hostId)?.name || null,
      settings: this.settings,
      minPlayers: MIN_PLAYERS,
      maxPlayers: MAX_PLAYERS,
      players: this.players.map((p) => ({
        id: p.id, name: p.name, color: p.color, avatar: p.avatar, score: p.score,
        connected: p.connected, bot: p.bot, done: this.doneFor(p),
      })),
      audienceCount: this.audience.size,
      you: {
        id,
        role: me ? 'player' : aud ? 'audience' : null,
        name: me?.name || aud?.name || null,
        isHost: id === this.hostId,
      },
    };

    if (this.phase === 'answer' && me) {
      const it = this.items.find((x) => x.victimId === id);
      if (it) {
        view.task = it.platform === FINAL_PLATFORM
          ? { type: 'photo', options: it.photoOptions, picked: it.photo, done: !!it.photo }
          : { type: 'answer', prompt: it.prompt, answer: it.answer, done: !!it.answer, max: 140 };
      }
    }
    if (this.phase === 'twist' && me) {
      const it = this.items.find((x) => x.twisterId === id);
      if (it) {
        const victim = this.player(it.victimId);
        view.task = {
          type: 'twist', answer: it.answer, photo: it.photo, twist: it.twist, done: !!it.twist,
          victim: { name: victim.name, color: victim.color, avatar: victim.avatar },
          stars: it.stars,
        };
      }
    }
    if (this.phase === 'reveal') {
      view.revealIndex = this.revealIndex;
      view.total = this.items.length;
      view.posts = this.items.slice(0, this.revealIndex + 1).map((x) => this.publicItem(x));
    }
    if (this.phase === 'vote') {
      view.posts = this.items.map((x) => ({
        ...this.publicItem(x),
        canVote: me ? this.canVote(id, x) : !x.censored,
        mine: x.victimId === id ? 'victim' : x.twisterId === id ? 'twister' : null,
      }));
      const voted = this.items.find((x) => x.votes.includes(id) || x.audienceVotes.includes(id));
      view.myVote = voted ? voted.id : null;
    }
    if (this.phase === 'results') {
      view.multiplier = this.isFinal ? 2 : 1;
      view.posts = this.items.map((x) => ({ ...this.publicItem(x, true), ...this.results.find((r) => r.id === x.id) }))
        .sort((a, b) => b.votes - a.votes);
      view.scoreBefore = this.scoreBefore;
      view.isLastRound = this.round >= TOTAL_ROUNDS;
    }
    if (this.phase === 'end') {
      view.ranking = [...this.players].sort((a, b) => b.score - a.score)
        .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, color: p.color, score: p.score, bot: p.bot }));
    }
    return view;
  }
}
