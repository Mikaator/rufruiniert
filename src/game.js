// Spiellogik für "Ruf Ruiniert" – läuft im Durable Object, ohne Abhängigkeiten.
import { VERSION } from './version.js';
import { PLATFORMS, REGULAR_PLATFORMS, FINAL_PLATFORM, CATEGORIES, DEFAULT_CATEGORIES, ADULT_CATEGORIES, QUESTIONS, PHOTO_CHOICES, randomPhotoUrl, FALLBACK } from './content.js';
import { CHILDHOOD } from './questions.js';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const MAX_AUDIENCE = 10000;
export const TOTAL_ROUNDS = 4; // Standard (3 Runden + Finale)
// Spieldauer: Anzahl normaler Runden vor dem Finale
export const GAME_LENGTHS = {
  kurz: { name: 'Kurz', regular: 1 },
  normal: { name: 'Normal', regular: 3 },
  lang: { name: 'Lang', regular: 5 },
};
export const REACTIONS = ['😂', '💀', '😱', '🔥', '🤡', '🙈'];
// Eigene Fragen der Spieler
export const CUSTOM_CATEGORY = { id: 'eigene', name: 'Frage aus der Runde', emoji: '✍️' };
export const MAX_CUSTOM_PER_PLAYER = 5;
export const MAX_CUSTOM_TOTAL = 60;
export const isTvId = (id) => typeof id === 'string' && id.startsWith('tv-');

export const COLORS = ['#FF3D7F', '#FFE14D', '#3DF5C8', '#FF9447', '#B98CFF', '#4DD2FF', '#A6FF4D', '#FF6B6B', '#F5F5FF', '#C9A27E', '#7C6CFF', '#2ED47A'];
export const AVATARS = ['🦊', '🐸', '🦉', '🐙', '🦄', '🐢', '🐼', '🦖', '🐝', '🐧', '🦝', '🐌', '🦩', '🐳',
  '🐱', '🐶', '🐷', '🐵', '🐨', '🐯', '🦁', '🐮', '🐰', '🐻', '🐲', '👽', '🤖', '👻', '💀', '🤡', '🎃', '🍕', '🌵', '🍄', '🔥', '⭐'];
// Sekunden pro Phase
// Standardzeiten in Sekunden. 0 heißt: kein Zeitlimit (beim Aufdecken: Host tippt weiter).
export const DEFAULT_TIMES = { answer: 80, twist: 80, vote: 40, photo: 60, reveal: 10 };
// Wie viel man schreiben darf
export const TEXT_LENGTHS = {
  kurz: { name: 'Kurz', answer: 100, twist: 1 },
  normal: { name: 'Normal', answer: 200, twist: 1.5 },
  lang: { name: 'Lang', answer: 400, twist: 2.5 },
};
export const MAX_SWAPS = 3; // Frage wechseln pro Runde
// Täter raten: erst ab vier Leuten, zu dritt ließe es sich immer ausrechnen
export const SUSPECT_MIN_PLAYERS = 4;
export const SUSPECT_POINTS = 50;
export const JOKER_LOSS = 100;
// Titel am Ende: der Reihe nach vergeben, jeder bekommt höchstens einen
const AWARDS = [
  { stat: 'hits', emoji: '😈', name: 'Rufmörder', text: (n) => (n === 1 ? '1 Stimme für die eigenen Verdrehungen' : `${n} Stimmen für die eigenen Verdrehungen`) },
  { stat: 'hurt', emoji: '🎯', name: 'Lieblingsopfer', text: (n) => (n === 1 ? '1 Stimme abbekommen' : `${n} Stimmen abbekommen`) },
  { stat: 'spy', emoji: '🕵️', name: 'Spürnase', text: (n) => `${n}-mal den Täter erkannt` },
  { stat: 'joker', emoji: '🃏', name: 'Zocker', text: () => 'Joker gesetzt und gewonnen' },
  { stat: 'laughs', emoji: '📣', name: 'Stimmungskanone', text: (n) => (n === 1 ? '1 Reaktion ausgelöst' : `${n} Reaktionen ausgelöst`) },
  { stat: 'late', emoji: '🐌', name: 'Schnarchnase', text: (n) => `${n}-mal nicht fertig geworden` },
  { stat: 'flops', emoji: '🦗', name: 'Grillenzirpen', text: (n) => (n === 1 ? '1 Verdrehung ohne eine Stimme' : `${n} Verdrehungen ohne eine Stimme`) },
];
// So lange darf jemand weg sein (Handy gesperrt, App gewechselt), ohne Platz oder Host-Rolle zu verlieren
export const RECONNECT_GRACE_MS = 3 * 60 * 1000;

export const TIME_OPTIONS = {
  answer: [0, 20, 30, 45, 60, 80, 100, 120, 180, 240, 300],
  twist: [0, 20, 30, 45, 60, 80, 100, 120, 180, 240, 300],
  vote: [0, 15, 20, 30, 40, 60, 90, 120],
  photo: [0, 20, 30, 45, 60, 90, 120, 180],
  reveal: [0, 6, 8, 10, 12, 15, 20, 30],
};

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
    this.settings = { family: false, longTimers: false, categories: [...DEFAULT_CATEGORIES], times: { ...DEFAULT_TIMES }, textLength: 'normal', gameLength: 'normal', customQuestions: false,
      platforms: [...REGULAR_PLATFORMS], photoFinal: true, adult: false };
    this.custom = [];               // eigene Fragen: { id, q, by }
    this.invited = new Map();       // nach „Noch ein Spiel“: wer per Button wieder mitmachen kann
    this.kicked = new Set();
    this.usedPrompts = new Set();   // bleibt über mehrere Partien im Raum
    this.seenBefore = new Set();    // Fragen, die die Gruppe laut Host-Handy schon hatte
    this.resetMatch();
  }

  resetMatch() {
    this.phase = 'lobby';
    this.round = 0;
    this.platforms = [];
    this.items = [];
    this.usedPhotos = new Set();
    this.highlights = [];
    this.stats = {};      // zählt für die Titel am Ende mit
    this.jokerUsed = [];  // wer den Joker in dieser Partie schon gesetzt hat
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
  humans() { return this.players; }
  player(id) { return this.players.find((p) => p.id === id); }
  get platform() { return this.platforms[this.round - 1] || null; }
  get totalRounds() { return this.platforms.length || TOTAL_ROUNDS; }
  // Die letzte Runde ist immer das Finale (doppelte Punkte), mit oder ohne Foto
  get isFinal() { return this.round > 0 && this.round === this.totalRounds; }
  factor(phase) { return this.settings.longTimers && phase !== 'reveal' ? 2 : 1; }

  setTimer(phase, seconds) {
    if (this.timer) this.cancel(this.timer);
    const token = ++this.seq;
    if (seconds == null) { this.deadline = null; this.timer = null; return token; }
    if (!seconds) { this.deadline = null; this.timer = null; return token; } // kein Zeitlimit
    const ms = seconds * 1000 * this.factor(phase);
    this.deadline = this.now() + ms;
    this.timer = this.schedule(ms, () => {
      if (token !== this.seq) return;
      this.onTimeout();
      this.onChange();
    });
    return token;
  }

  // ---------- Speichern & Wiederherstellen (überlebt Deploys) ----------
  toJSON() {
    return {
      v: 1,
      code: this.code,
      players: this.players,
      audience: [...this.audience.values()],
      hostId: this.hostId,
      creatorId: this.creatorId || null,
      settings: this.settings,
      kicked: [...this.kicked],
      phase: this.phase,
      round: this.round,
      platforms: this.platforms,
      items: this.items,
      usedPrompts: [...this.usedPrompts],
      seenBefore: [...this.seenBefore],
      custom: this.custom,
      invited: [...this.invited.values()],
      highlights: this.highlights,
      stats: this.stats,
      jokerUsed: this.jokerUsed,
      usedPhotos: [...this.usedPhotos],
      deadline: this.deadline,
      revealIndex: this.revealIndex,
      results: this.results,
      audienceFavorite: this.audienceFavorite,
      scoreBefore: this.scoreBefore || null,
    };
  }

  static fromJSON(d, opts = {}) {
    const g = new Game(d.code, opts);
    g.players = d.players || [];
    g.audience = new Map((d.audience || []).map((a) => [a.id, a]));
    g.hostId = d.hostId;
    g.creatorId = d.creatorId || undefined;
    g.settings = { ...g.settings, ...d.settings, times: { ...DEFAULT_TIMES, ...(d.settings?.times || {}) } };
    g.kicked = new Set(d.kicked || []);
    g.phase = d.phase;
    g.round = d.round;
    g.platforms = d.platforms || [];
    g.items = d.items || [];
    g.usedPrompts = new Set(d.usedPrompts || []);
    g.seenBefore = new Set(d.seenBefore || []);
    g.custom = d.custom || [];
    g.invited = new Map((d.invited || []).map((p) => [p.id, p]));
    g.highlights = d.highlights || [];
    g.stats = d.stats || {};
    g.jokerUsed = d.jokerUsed || [];
    g.usedPhotos = new Set(d.usedPhotos || []);
    g.deadline = d.deadline;
    g.revealIndex = d.revealIndex;
    g.results = d.results;
    g.audienceFavorite = d.audienceFavorite || [];
    g.scoreBefore = d.scoreBefore || undefined;
    g.resumeAfterRestart();
    return g;
  }

  // Nach einem Neustart: alle gelten als „kurz weg“, bis sie sich neu verbinden,
  // und der Timer läuft mit der ursprünglichen Endzeit weiter.
  resumeAfterRestart() {
    for (const p of this.players) if (p.connected) this.markAway(p.id);
    this.audience.clear(); // Publikum verbindet sich einfach neu
    if (this.deadline && ['answer', 'twist', 'reveal', 'vote'].includes(this.phase)) {
      const token = ++this.seq;
      const ms = Math.max(1500, this.deadline - this.now());
      this.deadline = this.now() + ms;
      this.timer = this.schedule(ms, () => {
        if (token !== this.seq) return;
        this.onTimeout();
        this.onChange();
      });
    }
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
      existing.awaySince = null;
      // Wer den Raum erstellt hat, bekommt die Host-Rolle zurück
      if (!this.hostId || id === this.creatorId) this.hostId = id;
      return { role: 'player' };
    }
    if (this.audience.has(id)) return { role: 'audience' };
    if (this.kicked.has(id)) throw new Error('Der Host hat dich aus diesem Raum entfernt.');
    if (this.invited.has(id)) return { role: 'invited' };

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
      score: 0, connected: true,
    });
    if (!this.creatorId) this.creatorId = id;
    if (!this.hostId || id === this.creatorId) this.hostId = id;
    return { role: 'player' };
  }

  // Verbindung weg: erst mal nur als „kurz weg“ markieren.
  // Platz und Host-Rolle bleiben für RECONNECT_GRACE_MS erhalten.
  leave(id) {
    if (this.audience.has(id)) { this.audience.delete(id); return; }
    if (!this.player(id)) return;
    this.markAway(id);
    if (this.phase === 'vote') this.checkVotesDone();
  }

  markAway(id) {
    const p = this.player(id);
    p.connected = false;
    const since = this.now();
    p.awaySince = since;
    this.schedule(RECONNECT_GRACE_MS, () => {
      const q = this.player(id);
      if (!q || q.connected || q.awaySince !== since) return; // ist zurück
      if (this.phase === 'lobby') this.players = this.players.filter((x) => x.id !== id);
      if (this.hostId === id) {
        const next = this.humans().find((x) => x.connected && x.id !== id);
        if (next) this.hostId = next.id;
        else if (this.phase === 'lobby') this.hostId = null;
      }
      this.onChange();
    });
  }

  requireHost(id) {
    if (id !== this.hostId) throw new Error('Das darf nur der Host.');
  }

  updateSettings(id, patch) {
    this.requireHost(id);
    if (this.phase !== 'lobby') return;
    if (typeof patch.family === 'boolean') this.settings.family = patch.family;
    if (typeof patch.longTimers === 'boolean') this.settings.longTimers = patch.longTimers;
    if (typeof patch.customQuestions === 'boolean') this.settings.customQuestions = patch.customQuestions;
    if (typeof patch.photoFinal === 'boolean') this.settings.photoFinal = patch.photoFinal;
    // 18+: beim Freischalten kommen die 18+-Kategorien direkt dazu, beim Sperren fliegen sie raus
    if (typeof patch.adult === 'boolean' && patch.adult !== this.settings.adult) {
      this.settings.adult = patch.adult;
      const rest = this.settings.categories.filter((c) => !ADULT_CATEGORIES.includes(c));
      this.settings.categories = patch.adult ? [...rest, ...ADULT_CATEGORIES] : (rest.length ? rest : [...DEFAULT_CATEGORIES]);
    }
    if (Array.isArray(patch.platforms)) {
      const valid = [...new Set(patch.platforms.filter((x) => REGULAR_PLATFORMS.includes(x)))];
      if (valid.length) this.settings.platforms = valid;
    }
    if (TEXT_LENGTHS[patch.textLength]) this.settings.textLength = patch.textLength;
    if (GAME_LENGTHS[patch.gameLength]) this.settings.gameLength = patch.gameLength;
    if (Array.isArray(patch.seen)) patch.seen.slice(0, 1000).forEach((q) => typeof q === 'string' && this.seenBefore.add(q.slice(0, 200)));
    if (patch.resetSeen) { this.seenBefore.clear(); this.usedPrompts.clear(); }
    if (patch.times && typeof patch.times === 'object') {
      for (const [k, v] of Object.entries(patch.times)) {
        if (TIME_OPTIONS[k] && TIME_OPTIONS[k].includes(v)) this.settings.times[k] = v;
      }
    }
    if (Array.isArray(patch.categories)) {
      const valid = patch.categories.filter((c) => CATEGORIES.some((x) => x.id === c));
      if (valid.length) this.settings.categories = [...new Set(valid)];
    }
  }

  kick(id, targetId) {
    this.requireHost(id);
    if (this.phase !== 'lobby' || targetId === id) return false;
    if (!this.player(targetId)) return false;
    this.players = this.players.filter((p) => p.id !== targetId);
    this.kicked.add(targetId);
    return true;
  }

  // Öffentliches Aussehen einer Person (Name, Farbe, Emoji oder eigenes Bild)
  face(p) {
    return { id: p.id, name: p.name, color: p.color, avatar: p.avatar, avatarUrl: p.avatarUrl || null };
  }

  // Profil anpassen: Name, Emoji, Farbe; eigenes Bild setzt der Worker über setAvatarUrl
  canEditProfile() { return this.phase === 'lobby' || this.phase === 'end'; }

  updateProfile(id, patch = {}) {
    const p = this.player(id);
    if (!p) return;
    if (!this.canEditProfile()) throw new Error('Dein Profil kannst du in der Lobby ändern.');
    if (typeof patch.name === 'string') {
      const name = clean(patch.name, 16);
      if (!name) throw new Error('Gib dir einen Namen.');
      if (this.players.some((x) => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) throw new Error('Den Namen hat schon jemand.');
      p.name = name;
    }
    if (AVATARS.includes(patch.avatar)) { p.avatar = patch.avatar; p.avatarUrl = null; }
    if (COLORS.includes(patch.color)) p.color = patch.color;
    if (patch.clearPhoto) p.avatarUrl = null;
  }

  setAvatarUrl(id, url) {
    const p = this.player(id);
    if (!p || !this.canEditProfile()) return false;
    p.avatarUrl = url;
    return true;
  }

  changeAvatar(id) {
    const p = this.player(id);
    if (!p || this.phase !== 'lobby') return;
    const used = new Set(this.players.filter((x) => x.id !== id).map((x) => x.avatar));
    const free = AVATARS.filter((a) => !used.has(a));
    p.avatar = free[(free.indexOf(p.avatar) + 1) % free.length];
  }

  start(id) {
    this.requireHost(id);
    if (this.phase !== 'lobby') return;
    // Wer nur kurz weg ist (Handy gesperrt), spielt trotzdem mit
    const n = this.humans().length;
    if (n < MIN_PLAYERS) throw new Error(`Ihr braucht mindestens ${MIN_PLAYERS} Spieler.`);
    this.resetMatch();
    // Nur die Plattformen, die der Host ausgewählt hat; bei wenigen Plattformen wiederholen sie sich
    const enabled = this.settings.platforms.filter((x) => REGULAR_PLATFORMS.includes(x));
    const pool = enabled.length ? enabled : REGULAR_PLATFORMS;
    const need = GAME_LENGTHS[this.settings.gameLength].regular + (this.settings.photoFinal ? 0 : 1);
    const picked = [];
    while (picked.length < need) {
      for (const pf of shuffle(pool, this.rand)) {
        if (picked.length >= need) break;
        if (pool.length > 1 && picked[picked.length - 1] === pf) continue; // nicht zweimal direkt hintereinander
        picked.push(pf);
      }
    }
    this.platforms = this.settings.photoFinal ? [...picked, FINAL_PLATFORM] : picked;
    this.startRound();
  }

  // ---------- Runden ----------
  startRound() {
    this.round++;
    const platform = this.platform;
    const order = shuffle(this.players, this.rand);
    let pool = [];
    if (platform !== FINAL_PLATFORM) {
      pool = this.questionPool(order.length, platform);
    }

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
        item.photoOptions = Array.from({ length: PHOTO_CHOICES }, () => {
          let seed;
          do { seed = Math.floor(this.rand() * 1e9).toString(36); } while (this.usedPhotos.has(seed));
          this.usedPhotos.add(seed);
          return { url: randomPhotoUrl(seed) };
        });
      } else {
        // nie die eigene Frage bekommen, keine Frage doppelt in einer Runde
        const pickIdx = pool.findIndex((x) => !x.taken && x.by !== victim.id);
        const chosen = pool[pickIdx >= 0 ? pickIdx : i % pool.length];
        chosen.taken = true;
        item.prompt = chosen.q;
        item.category = chosen.cat;
        item.askedBy = chosen.by || null;
        this.usedPrompts.add(item.prompt);
      }
      return item;
    });

    this.results = null;
    this.revealIndex = -1;
    this.phase = 'answer';
    this.setTimer('answer', platform === FINAL_PLATFORM ? this.settings.times.photo : this.settings.times.answer);
  }

  // Fragen aus den gewählten Kategorien, jede Frage nur einmal pro Partie
  activeCategories() {
    const allowed = CATEGORIES
      .filter((c) => !(this.settings.family && c.spicy) && !(c.adult && (!this.settings.adult || this.settings.family)))
      .map((c) => c.id);
    const picked = this.settings.categories.filter((c) => allowed.includes(c));
    return picked.length ? picked : allowed;
  }

  // Fragen, deren Antwortform zur Plattform passt. Reihenfolge, wenn die Auswahl knapp wird:
  // neu und passend, neu und fast passend, schon gehabt und passend, erst dann irgendwas.
  questionPool(need, platform) {
    const cats = this.activeCategories();
    // Spielen 18+-Themen mit, fallen Fragen rund um Kindheit und Schule weg
    const adult = cats.some((c) => ADULT_CATEGORIES.includes(c));
    const all = cats.flatMap((cat) => (QUESTIONS[cat] || []).filter((x) => !adult || !CHILDHOOD.test(x.q)).map((x) => ({ q: x.q, shape: x.shape, cat })));
    const { shapes, alt = [] } = PLATFORMS[platform];
    const isFresh = (x) => !this.usedPrompts.has(x.q) && !this.seenBefore.has(x.q);
    const fits = (x) => shapes.includes(x.shape), almost = (x) => alt.includes(x.shape);
    const tiers = [
      all.filter((x) => fits(x) && isFresh(x)),
      all.filter((x) => almost(x) && isFresh(x)),
      all.filter((x) => fits(x) && !isFresh(x)),
      all.filter((x) => almost(x) && !isFresh(x)),
    ];
    const out = [];
    for (const tier of tiers) {
      if (out.length >= need) break;
      // Kategorien gleichmäßig mischen: reihum aus jeder Kategorie ziehen
      const byCat = cats.map((cat) => shuffle(tier.filter((x) => x.cat === cat), this.rand));
      const end = out.length + tier.length;
      for (let i = 0; out.length < end; i++) {
        for (const list of shuffle(byCat, this.rand)) if (list[i]) out.push(list[i]);
      }
    }
    // Eigene Fragen der Runde kommen zuerst dran (jede nur einmal)
    if (this.settings.customQuestions) {
      const own = shuffle(this.custom.filter((c) => !this.usedPrompts.has(c.q)), this.rand)
        .map((c) => ({ q: c.q, cat: CUSTOM_CATEGORY.id, by: c.by }));
      return [...own, ...out];
    }
    return out;
  }

  // ---------- Eigene Fragen ----------
  addQuestion(id, text) {
    if (!this.settings.customQuestions) throw new Error('Eigene Fragen sind gerade ausgeschaltet.');
    if (!this.player(id)) throw new Error('Nur Mitspieler können Fragen stellen.');
    const q = clean(text, 140);
    if (q.length < 5) throw new Error('Die Frage ist zu kurz.');
    if (this.custom.filter((c) => c.by === id).length >= MAX_CUSTOM_PER_PLAYER) throw new Error(`Du kannst höchstens ${MAX_CUSTOM_PER_PLAYER} Fragen stellen.`);
    if (this.custom.length >= MAX_CUSTOM_TOTAL) throw new Error('Es gibt schon genug eigene Fragen.');
    if (this.custom.some((c) => c.q.toLowerCase() === q.toLowerCase())) throw new Error('Die Frage gibt es schon.');
    this.custom.push({ id: Math.floor(this.rand() * 1e12).toString(36), q, by: id });
  }

  removeQuestion(id, qid) {
    const c = this.custom.find((x) => x.id === qid);
    if (!c) return;
    if (c.by !== id && id !== this.hostId) throw new Error('Das ist nicht deine Frage.');
    this.custom = this.custom.filter((x) => x.id !== qid);
  }

  // Gehört eine Nachricht noch zur aktuellen Phase? Verhindert, dass eine
  // zu spät abgeschickte Antwort in der nächsten Phase landet.
  answerMax() { return TEXT_LENGTHS[this.settings.textLength].answer; }
  twistMax(platform) {
    return Math.round(PLATFORMS[platform].twistMax * TEXT_LENGTHS[this.settings.textLength].twist);
  }

  // Frage wechseln: neue, noch ungenutzte Frage aus den gewählten Kategorien
  swapQuestion(id, expect) {
    if (!this.isCurrent(expect) || this.phase !== 'answer') return;
    const item = this.items.find((x) => x.victimId === id);
    if (!item || item.platform === FINAL_PLATFORM || item.answer) return;
    if ((item.swaps || 0) >= MAX_SWAPS) throw new Error('Du hast die Frage schon oft genug gewechselt.');
    const taken = new Set(this.items.map((x) => x.prompt));
    const pool = this.questionPool(1, item.platform);
    const next = pool.find((x) => !taken.has(x.q) && x.by !== id && !this.usedPrompts.has(x.q) && !this.seenBefore.has(x.q))
      || pool.find((x) => !taken.has(x.q) && x.by !== id);
    if (!next) throw new Error('Gerade gibt es keine andere Frage.');
    item.prompt = next.q;
    item.category = next.cat;
    item.askedBy = next.by || null;
    item.draft = '';
    item.swaps = (item.swaps || 0) + 1;
    this.usedPrompts.add(next.q);
  }

  isCurrent(expect) {
    if (!expect) return true;
    if (expect.phase !== this.phase || expect.round !== this.round) return false;
    return expect.revealIndex == null || expect.revealIndex === this.revealIndex;
  }

  // Antwort kam knapp nach Ablauf der Zeit: zählt noch, solange niemand sie verdreht hat
  isLateAnswer(expect) {
    return !!expect && expect.phase === 'answer' && this.phase === 'twist' && expect.round === this.round;
  }

  lateItem(id) {
    const item = this.items.find((x) => x.victimId === id);
    if (!item) return null;
    if (item.twist) throw new Error('Zu spät – deine Antwort wurde schon verdreht. Dein letzter Stand zählt.');
    return item;
  }

  submit(id, text, expect) {
    if (this.isLateAnswer(expect)) {
      const item = this.lateItem(id);
      if (!item || item.platform === FINAL_PLATFORM || item.answerConfirmed) return 'late';
      const t = clean(text, this.answerMax());
      if (!t) return 'late';
      item.answer = t;
      item.answerConfirmed = true;
      item.autoFilled = false;
      return 'late';
    }
    if (!this.isCurrent(expect)) throw new Error('Zu spät – die Zeit war schon um. Dein letzter Stand wurde genommen.');
    if (this.phase === 'answer') {
      const item = this.items.find((x) => x.victimId === id);
      if (!item || item.platform === FINAL_PLATFORM || item.answer) return;
      const t = clean(text, this.answerMax());
      if (!t) throw new Error('Schreib erst etwas.');
      item.answer = t;
      item.answerConfirmed = true;
      if (this.items.every((x) => x.answer)) this.toTwist();
    } else if (this.phase === 'twist') {
      const item = this.items.find((x) => x.twisterId === id);
      if (!item || item.twist) return;
      const max = this.twistMax(item.platform);
      const t = item.platform === 'social' ? toHashtag(text).slice(0, max) : clean(text, max);
      if (!t || t === '#') throw new Error('Schreib erst etwas.');
      item.twist = t;
      if (this.items.every((x) => x.twist)) this.toReveal();
    }
  }

  // Zwischenstand beim Tippen: wird genommen, wenn die Zeit abläuft
  draft(id, text, photo, expect) {
    if (!this.isCurrent(expect)) return;
    if (this.phase === 'answer') {
      const item = this.items.find((x) => x.victimId === id);
      if (!item) return;
      if (item.platform === FINAL_PLATFORM) {
        if (Number.isInteger(photo) && photo >= 0 && photo < item.photoOptions.length) item.photoDraft = { index: photo };
      } else if (!item.answer) {
        item.draft = clean(text, this.answerMax());
      }
    } else if (this.phase === 'twist') {
      const item = this.items.find((x) => x.twisterId === id);
      if (!item || item.twist) return;
      const max = this.twistMax(item.platform);
      const t = item.platform === 'social' ? toHashtag(text).slice(0, max) : clean(text, max);
      item.twistDraft = t === '#' ? '' : t;
    }
  }

  // Foto bestätigen: Zufallsfoto (index) oder das schon hochgeladene eigene Foto (upload)
  pickPhoto(id, index, expect, upload = false) {
    const late = this.isLateAnswer(expect);
    if (!late && !this.isCurrent(expect)) return;
    if (!late && this.phase !== 'answer') return;
    const item = late ? this.lateItem(id) : this.items.find((x) => x.victimId === id);
    if (!item || item.platform !== FINAL_PLATFORM || item.photoConfirmed) return;
    if (upload) {
      if (!item.photoDraft?.url) return;
      item.photo = { url: item.photoDraft.url, own: true };
    } else {
      const i = Number.isInteger(index) && index >= 0 && index < item.photoOptions.length ? index : 0;
      item.photo = item.photoOptions[i];
    }
    item.photoConfirmed = true;
    item.autoFilled = false;
    if (!late && this.items.every((x) => x.photo)) this.toTwist();
  }

  // Eigenes Foto aus der Galerie (vom Worker gespeichert, hier nur die URL).
  // Geht auch noch kurz nach Ablauf der Zeit, solange niemand das Foto verdreht hat.
  canUpload(id) {
    const item = this.items.find((x) => x.victimId === id);
    if (!item || item.platform !== FINAL_PLATFORM || item.photoConfirmed) return false;
    if (this.phase === 'answer') return true;
    return this.phase === 'twist' && !item.twist;
  }

  setUploadedPhoto(id, url, confirm = false) {
    if (!this.canUpload(id)) return false;
    const item = this.items.find((x) => x.victimId === id);
    if (this.phase === 'twist' || confirm) {
      // spät angekommen oder direkt bestätigt: sofort übernehmen
      item.photo = { url, own: true };
      item.photoConfirmed = true;
      item.autoFilled = false;
      if (this.phase === 'answer' && this.items.every((x) => x.photo)) this.toTwist();
    } else {
      item.photoDraft = { url }; // hochgeladen, aber noch nicht bestätigt
    }
    return true;
  }

  toTwist() {
    for (const item of this.items) {
      if (item.platform === FINAL_PLATFORM && !item.photo) {
        const d = item.photoDraft;
        item.photo = d?.url ? { url: d.url, own: true } : item.photoOptions[d?.index ?? 0];
        item.autoFilled = !d;
      }
      if (item.platform !== FINAL_PLATFORM && !item.answer) {
        item.answer = item.draft || pick(FALLBACK.answers[item.platform], this.rand);
        item.autoFilled = !item.draft;
      }
    }
    this.phase = 'twist';
    this.setTimer('twist', this.settings.times.twist);
  }

  toReveal() {
    for (const item of this.items) {
      if (item.autoFilled) this.count(item.victimId, 'late');
      if (!item.twist) {
        if (!item.twistDraft) this.count(item.twisterId, 'late');
        item.twist = item.twistDraft || pick(FALLBACK.twists[item.platform], this.rand);
        item.autoFilled = !item.twistDraft;
      }
    }
    this.items = shuffle(this.items, this.rand);
    this.phase = 'reveal';
    this.revealIndex = 0;
    this.setTimer('reveal', this.settings.times.reveal);
  }

  nextReveal() {
    if (this.phase !== 'reveal') return;
    this.revealIndex++;
    if (this.revealIndex >= this.items.length) this.toVote();
    else this.setTimer('reveal', this.settings.times.reveal);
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

  count(id, stat, n = 1) {
    const s = this.stats[id] || (this.stats[id] = {});
    s[stat] = (s[stat] || 0) + n;
  }

  // ---------- Joker ----------
  // Einmal pro Partie: doppelte Punkte für die eigene Verdrehung, ohne Stimme gibt es Abzug.
  canJoker(id) { return !this.isFinal && !this.jokerUsed.includes(id); }

  setJoker(id, on, expect) {
    if (this.phase !== 'twist' || !this.isCurrent(expect)) return;
    const item = this.items.find((x) => x.twisterId === id);
    if (!item || item.twist || !this.canJoker(id)) return;
    item.joker = !!on;
  }

  // ---------- Täter raten ----------
  // Das Opfer tippt, wer die eigene Antwort verdreht hat – ab dem Aufdecken bis zum Ende der Abstimmung.
  suspectItem(id) {
    if (this.players.length < SUSPECT_MIN_PLAYERS) return null;
    if (this.phase !== 'reveal' && this.phase !== 'vote') return null;
    const i = this.items.findIndex((x) => x.victimId === id);
    if (i < 0 || this.items[i].censored) return null;
    return this.phase === 'vote' || i <= this.revealIndex ? this.items[i] : null;
  }

  suspect(id, playerId) {
    const item = this.suspectItem(id);
    if (!item || playerId === id || !this.player(playerId)) return;
    item.suspectId = playerId;
  }

  // Wer selbst fertig ist, darf Trödler anstupsen
  canPoke(id, targetId) {
    const from = this.player(id), to = this.player(targetId);
    if (!from || !to || id === targetId || !['answer', 'twist', 'vote'].includes(this.phase)) return false;
    return this.doneFor(from) && !this.doneFor(to);
  }

  awards() {
    const free = new Set(this.players.map((p) => p.id));
    const out = new Map();
    for (const a of AWARDS) {
      let best = null;
      for (const id of free) {
        const n = this.stats[id]?.[a.stat] || 0;
        if (n > 0 && (!best || n > best.n)) best = { id, n };
      }
      if (!best) continue;
      free.delete(best.id);
      out.set(best.id, { emoji: a.emoji, name: a.name, text: a.text(best.n) });
    }
    for (const id of free) out.set(id, { emoji: '😇', name: 'Saubere Weste', text: 'Nichts Auffälliges gefunden' });
    return out;
  }

  // ---------- Abstimmung ----------
  // Eigene Verdrehung nie. Die eigene Antwort nur zu dritt, sonst gäbe es nur eine Wahl.
  canVote(id, item) {
    if (item.censored || item.twisterId === id) return false;
    return item.victimId !== id || this.players.length < 4;
  }

  hasVoted(id) {
    return this.items.some((x) => x.votes.includes(id) || x.audienceVotes.includes(id));
  }

  toVote() {
    const open = this.items.filter((x) => !x.censored);
    if (open.length < 2) { this.toResults(); return; }
    this.phase = 'vote';
    this.revealIndex = this.items.length - 1;
    this.setTimer('vote', this.settings.times.vote);
    this.checkVotesDone();
  }

  // Live-Reaktion auf den gerade aufgedeckten Beitrag (wird gezählt)
  react(id, emoji) {
    if (!REACTIONS.includes(emoji)) return false;
    if (!this.player(id) && !this.audience.has(id)) return false;
    if (this.phase === 'reveal') {
      const item = this.items[this.revealIndex];
      if (item) item.reactions = (item.reactions || 0) + 1;
    }
    return true;
  }

  vote(id, itemId) {
    if (isTvId(id)) return;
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
      const twister = this.player(x.twisterId), victim = this.player(x.victimId);
      let twisterPts = (v * 100 + (burn ? 150 : 0)) * mult;
      const victimPts = v * 20 * mult;
      // Ein zensierter Beitrag verbraucht den Joker nicht
      let joker = null;
      if (x.joker && !x.censored) {
        joker = v > 0 ? 'won' : 'lost';
        twisterPts = v > 0 ? twisterPts * 2 : -Math.min(JOKER_LOSS, before[twister.id]); // nie unter null
        this.jokerUsed.push(twister.id);
        if (v > 0) this.count(twister.id, 'joker');
      }
      const guessed = x.censored ? null : this.player(x.suspectId) || null;
      const caught = !!guessed && guessed.id === x.twisterId;
      const spyPts = caught ? SUSPECT_POINTS * mult : 0;
      twister.score += twisterPts;
      victim.score += victimPts + spyPts;
      if (!x.censored) {
        if (v) { this.count(twister.id, 'hits', v); this.count(victim.id, 'hurt', v); } else this.count(twister.id, 'flops');
        if (x.reactions) this.count(twister.id, 'laughs', x.reactions);
        if (caught) this.count(victim.id, 'spy');
      }
      return { id: x.id, votes: v, burn, twisterPts, victimPts, joker, caught, spyPts, suspectName: guessed?.name || null, audienceFavorite: this.audienceFavorite.includes(x.id) };
    });
    this.scoreBefore = before;
    // Best Burns für die Highlight-Bilder am Ende merken
    for (const r of this.results.filter((x) => x.burn)) {
      const x = this.items.find((i) => i.id === r.id);
      this.highlights.push({
        round: this.round, platform: x.platform, prompt: x.prompt, answer: x.answer, twist: x.twist, photo: x.photo,
        stars: x.stars, votes: r.votes, reactions: x.reactions || 0,
        victim: this.face(this.player(x.victimId)), twister: this.face(this.player(x.twisterId)),
      });
    }
    this.phase = 'results';
    this.setTimer('results', null);
  }

  next(id, expect) {
    this.requireHost(id);
    if (!this.isCurrent(expect)) return; // doppelt getippt
    // Host muss nicht auf Nachzügler warten
    if (['answer', 'twist', 'vote'].includes(this.phase)) { this.onTimeout(); return; }
    if (this.phase === 'reveal') this.nextReveal();
    else if (this.phase === 'results') {
      if (this.round >= this.totalRounds) { this.phase = 'end'; this.setTimer('end', null); }
      else this.startRound();
    }
  }

  // „Noch ein Spiel“: der Host startet eine neue Lobby, alle anderen entscheiden
  // per Button selbst, ob sie wieder mitspielen.
  playAgain(id) {
    this.requireHost(id);
    if (this.phase !== 'end') return;
    for (const p of this.players) {
      if (p.id !== id) this.invited.set(p.id, { ...p, score: 0, awaySince: null });
    }
    this.players = this.players.filter((p) => p.id === id);
    this.resetMatch();
  }

  joinNext(id) {
    const p = this.invited.get(id);
    if (!p) return null;
    this.invited.delete(id);
    if (this.phase !== 'lobby' || this.players.length >= MAX_PLAYERS) {
      this.audience.set(id, { id, name: p.name });
      return 'audience';
    }
    this.players.push({ ...p, connected: true, score: 0 });
    return 'player';
  }

  declineNext(id) {
    this.invited.delete(id);
  }

  // ---------- Sicht pro Person ----------
  publicItem(x, withTwister = false) {
    const v = this.player(x.victimId);
    const out = {
      id: x.id, platform: x.platform,
      victim: this.face(v),
      answer: x.censored ? null : x.answer,
      twist: x.censored ? null : x.twist,
      photo: x.censored ? null : x.photo,
      stars: x.stars, censored: x.censored,
    };
    if (withTwister) {
      const t = this.player(x.twisterId);
      out.twister = this.face(t);
      out.prompt = x.prompt;
      out.voters = x.votes.map((vid) => this.player(vid)).filter(Boolean).map((p) => this.face(p));
      out.audienceVotes = x.audienceVotes.length;
      out.reactions = x.reactions || 0;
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
      version: VERSION,
      phase: this.phase,
      round: this.round,
      totalRounds: this.phase === 'lobby' ? GAME_LENGTHS[this.settings.gameLength].regular + 1 : this.totalRounds,
      platform,
      deadline: this.deadline,
      serverNow: this.now(),
      hostId: this.hostId,
      hostName: this.player(this.hostId)?.name || null,
      settings: this.settings,
      minPlayers: MIN_PLAYERS,
      timeOptions: this.phase === 'lobby' ? TIME_OPTIONS : undefined,
      profileOptions: this.canEditProfile() ? { avatars: AVATARS, colors: COLORS } : undefined,
      platformOptions: this.phase === 'lobby' ? REGULAR_PLATFORMS.map((id) => ({ id, name: PLATFORMS[id].name, icon: PLATFORMS[id].icon })) : undefined,
      gameLengths: this.phase === 'lobby' ? Object.entries(GAME_LENGTHS).map(([gid, v]) => ({ id: gid, name: v.name, rounds: v.regular + 1 })) : undefined,
      reactions: REACTIONS,
      seenCount: this.phase === 'lobby' ? new Set([...this.usedPrompts, ...this.seenBefore]).size : undefined,
      custom: this.phase === 'lobby' ? {
        total: this.custom.filter((c) => !this.usedPrompts.has(c.q)).length,
        mine: this.custom.filter((c) => c.by === id).map((c) => ({ id: c.id, q: c.q, used: this.usedPrompts.has(c.q) })),
        max: MAX_CUSTOM_PER_PLAYER,
      } : undefined,
      textLengths: this.phase === 'lobby' ? Object.entries(TEXT_LENGTHS).map(([id, v]) => ({ id, name: v.name, answer: v.answer })) : undefined,
      categories: this.phase === 'lobby' ? CATEGORIES.map((c) => ({ ...c, count: QUESTIONS[c.id].length })) : undefined,
      maxPlayers: MAX_PLAYERS,
      players: this.players.map((p) => ({
        ...this.face(p), score: p.score,
        connected: p.connected, done: this.doneFor(p),
      })),
      audienceCount: this.audience.size,
      you: {
        id,
        role: me ? 'player' : aud ? 'audience' : this.invited.has(id) ? 'invited' : isTvId(id) ? 'tv' : null,
        name: me?.name || aud?.name || null,
        isHost: id === this.hostId,
      },
    };

    if (this.phase === 'answer' && me) {
      const it = this.items.find((x) => x.victimId === id);
      if (it) {
        view.task = it.platform === FINAL_PLATFORM
          ? { type: 'photo', options: it.photoOptions, picked: it.photo, done: !!it.photoConfirmed, uploaded: it.photoDraft?.url || null }
          : { type: 'answer', prompt: it.prompt, category: it.category === CUSTOM_CATEGORY.id ? CUSTOM_CATEGORY : (CATEGORIES.find((c) => c.id === it.category) || null), answer: it.answer, done: !!it.answer, max: this.answerMax(), swapsLeft: MAX_SWAPS - (it.swaps || 0) };
      }
    }
    if (this.phase === 'twist' && me) {
      const it = this.items.find((x) => x.twisterId === id);
      if (it) {
        const victim = this.player(it.victimId);
        view.task = {
          type: 'twist', answer: it.answer, photo: it.photo, twist: it.twist, done: !!it.twist,
          victim: this.face(victim),
          stars: it.stars, max: this.twistMax(it.platform),
          joker: this.canJoker(id) ? { on: !!it.joker, loss: JOKER_LOSS } : null,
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
        canVote: me ? this.canVote(id, x) : aud ? !x.censored : false,
        mine: x.victimId === id ? 'victim' : x.twisterId === id ? 'twister' : null,
      }));
      const voted = this.items.find((x) => x.votes.includes(id) || x.audienceVotes.includes(id));
      view.myVote = voted ? voted.id : null;
    }
    const sus = me && this.suspectItem(id);
    if (sus) {
      view.suspect = {
        itemId: sus.id, picked: sus.suspectId || null, points: SUSPECT_POINTS * (this.isFinal ? 2 : 1),
        options: this.players.filter((p) => p.id !== id).map((p) => this.face(p)),
      };
    }
    if (this.phase === 'results') {
      view.multiplier = this.isFinal ? 2 : 1;
      view.posts = this.items.map((x) => ({ ...this.publicItem(x, true), ...this.results.find((r) => r.id === x.id) }))
        .sort((a, b) => b.votes - a.votes);
      view.scoreBefore = this.scoreBefore;
      view.isLastRound = this.round >= this.totalRounds;
    }
    if (this.phase === 'end' || this.phase === 'results') view.highlights = this.highlights;
    if (this.phase === 'end' && id === this.hostId) view.played = [...this.usedPrompts];
    if (this.phase === 'end') {
      const awards = this.awards();
      view.ranking = [...this.players].sort((a, b) => b.score - a.score)
        .map((p) => ({ ...this.face(p), score: p.score, award: awards.get(p.id) }));
    }
    return view;
  }
}
