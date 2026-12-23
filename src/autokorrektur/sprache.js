// Deutsch für die Autokorrektur: Substantive beugen, im Text finden und formgleich ersetzen.
// Ein Substantiv ist ein JSON-Objekt { g, sg, pl, w, cs, gen }:
//   g    'm' | 'f' | 'n' | 'p' (nur Mehrzahl, z. B. Pommes)
//   sg/pl Grundform Einzahl / Mehrzahl (null = gibt es nicht)
//   w    schwache Beugung (der Elefant, den Elefanten)
//   cs   gleicht kleingeschrieben einem Verb oder Adjektiv (Essen/essen): klein nur mit Artikel davor ersetzen
//   gen  abweichender Genitiv Einzahl (des Kaktus)
// Fälle als Zahlen: 0–3 Einzahl Nominativ, Genitiv, Dativ, Akkusativ; 4–7 dasselbe in der Mehrzahl.

export const fold = (s) => s.normalize('NFC').toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');

const cache = new WeakMap();
export function forms(n) {
  let f = cache.get(n);
  if (f) return f;
  f = Array(8).fill(null);
  if (n.sg) {
    const { sg, g } = n;
    if (g === 'f') f.fill(sg, 0, 4);
    else if (n.w) { const obl = /e$|[^aeiouäöü](er|ar)$/.test(sg) ? `${sg}n` : `${sg}en`; f[0] = sg; f[1] = f[2] = f[3] = obl; if (n.gen) f[1] = n.gen; }
    else {
      f[0] = f[2] = f[3] = sg;
      f[1] = n.gen || sg + (/(s|ß|x|z|sch|st|zt|d)$/.test(sg) ? 'es' : 's');
if (/([^e]is|[^a]us)$/.test(sg) && !n.gen) f[1] = `${sg}ses`;
    }
  }
  if (n.pl) { f[4] = f[5] = f[7] = n.pl; f[6] = /[ns]$|[aiou]$/.test(n.pl) ? n.pl : `${n.pl}n`; }
  cache.set(n, f);
  return f;
}
// Welche Formen des Wortes passen zu dieser Schreibweise?
const surfaces = new WeakMap();
function cellsOf(n, folded) {
  let m = surfaces.get(n);
  if (!m) {
    m = new Map();
    const add = (s, c) => { if (!s) return; const k = fold(s); if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(c)) m.get(k).push(c); };
    forms(n).forEach(add);
    if (n.sg && n.g !== 'f' && n.g !== 'p' && !n.w && !n.gen) { // des Grills, des Grilles
      if (/[^aeiouäöüyns]$/.test(n.sg) && !/(er|el|en)$/.test(n.sg)) { add(`${n.sg}s`, 1); const es = fold(`${n.sg}es`); if (!m.has(es)) add(`${n.sg}es`, 1); }
    }
    surfaces.set(n, m);
  }
  return m.get(folded) || null;
}
export const matches = (n, word) => !!cellsOf(n, fold(word));

const ART = { m: 'der', f: 'die', n: 'das', p: 'die' };
export const word = (n) => n.sg || n.pl;
export const lemma = (n) => `${n.sg ? ART[n.g] : 'die'} ${word(n)}`;
export const inflect = (n, cell) => forms(n)[cell] || forms(n)[(cell + 4) % 8];

// ---------- Fall aus dem Zusammenhang ----------
const DAT = new Set(['mit', 'von', 'bei', 'aus', 'zu', 'nach', 'seit', 'gegenüber', 'außer']);
const AKK = new Set(['für', 'ohne', 'durch', 'gegen', 'um']);
const MANY = new Set(['viele', 'alle', 'einige', 'mehrere', 'wenige', 'paar', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'zwanzig', 'hundert', 'tausend']);
const SHORT = { im: [2], am: [2], vom: [2], beim: [2], zum: [2], zur: [2], ins: [3], ans: [3], aufs: [3], fürs: [3], durchs: [3], ums: [3] };
const FILL = new Set(['sehr', 'ganz', 'so', 'richtig', 'total', 'echt', 'voll', 'extra', 'super']);
function cellsAfter(w, g) {
  const m = g === 'm', f = g === 'f', n = g === 'n';
  const list = (...x) => x.filter((c) => c !== false);
  switch (w) {
    case 'der': return list(m && 0, f && 2, f && 1, 5);
    case 'die': return list(f && 0, f && 3, 4, 7);
    case 'das': return list(n && 0, n && 3);
    case 'den': return list(m && 3, 6);
    case 'dem': return [2];
    case 'des': return [1];
    default:
  }
  if (SHORT[w]) return SHORT[w];
  if (MANY.has(w)) return [4, 7, 6, 5];
  if (['vielen', 'allen', 'einigen', 'mehreren', 'beiden'].includes(w)) return [6, 4];
  let e = w.match(/^(?:mein|dein|sein|ihr|unser|unsr|euer|eur|kein|ein|irgendein)(e|en|em|er|es)?$/);
  const weak = !!e;
  e ||= w.match(/^(?:dies|jed|jen|welch|manch|solch)(er|e|es|en|em)$/);
  if (!e) return null;
  switch (e[1]) {
    case 'e': return list(f && 0, f && 3, 4, 7);
    case 'en': return list(m && 3, 6);
    case 'em': return [2];
    case 'er': return list(m && !weak && 0, f && 2, f && 1, 5);
    case 'es': return weak ? [1] : list(n && 0, n && 3, 1);
    default: return list(m && 0, n && 0, n && 3);
  }
}
// tok: abwechselnd Zwischenraum und Wort (ungerade = Wort)
function context(tok, i, g) {
  let gap = tok[i - 1];
  const num = gap.match(/(\d+)\s*$/);
  if (num) return { cells: Number(num[1]) === 1 ? [0, 3, 2] : [4, 7, 6, 5], det: true };
  for (let k = i - 2, skipped = 0; k > 0 && skipped < 4; k -= 2, skipped++) {
    if (/[.!?,:;()\n]/.test(gap)) return null;
    const w = tok[k].toLowerCase();
    const cells = cellsAfter(w, g);
    if (cells) {
      // „mit den Nachbarn“, „von den Tellern“: nach Dativ-Präposition ist „den“ Mehrzahl
      if (/en$/.test(w) && cells.includes(6) && k > 2 && DAT.has(tok[k - 2].toLowerCase())) return { cells: [6], det: true };
      return { cells, det: true };
    }
    if (DAT.has(w)) return { cells: [2, 6], det: false };
    if (AKK.has(w)) return { cells: [3, 7], det: false };
    if (!(FILL.has(w) || (tok[k] === w && /(e|en|er|es|em)$/.test(w)))) return null;
    gap = tok[k - 1];
  }
  return null;
}

function copyCase(from, to) {
  const f = from.replace(/ß/g, ''); // „SOßE“ gilt auch als groß geschrieben
  if (from.length > 1 && f === f.toUpperCase() && f !== f.toLowerCase()) return to.toUpperCase();
  return from[0] === from[0].toLowerCase() ? to.toLowerCase() : to;
}
// Ersetzt das Wort w (an Stelle i im Text) durch die passende Form, sonst null
// hint: 'sg' oder 'pl', falls sich die Zahl nicht aus dem Satz ergibt
function swap(w, tok, i, from, to, hint) {
  const cells = cellsOf(from, fold(w));
  if (!cells) return null;
  const lower = w === w.toLowerCase();
  const compound = tok[i + 1]?.startsWith('-') && tok[i + 2]; // Grill-Party: Grundform
  const ctx = context(tok, i, from.g);
  if (from.cs && lower && !ctx?.det) return null;
  const targets = forms(to);
  const get = (c) => targets[c] || targets[(c + 4) % 8];
  let cell;
  if (cells.length === 1 || new Set(cells.map(get)).size === 1) cell = cells[0];
  else {
    cell = compound ? cells.find((c) => c === 0) : ctx?.cells.find((c) => cells.includes(c));
    if (cell === undefined && hint) cell = (hint === 'pl' ? [4, 7, 6, 5] : [0, 3, 2]).find((c) => cells.includes(c));
    if (cell === undefined) cell = !ctx?.det && from.sg === from.pl && cells.includes(4) ? 4 : [0, 3, 2, 4, 7, 1, 6, 5].find((c) => cells.includes(c));
    if (!ctx?.det && !tok[i - 1].match(/\d/) && to.w && (cell === 2 || cell === 3)) cell = 0; // „ohne Elefant“
  }
  return copyCase(w, get(cell));
}
const first = (w, tok, i, rules) => { for (const [from, to, hint] of rules) { const s = swap(w, tok, i, from, to, hint); if (s !== null) return s; } return null; };

const WORD = /(\p{L}[\p{L}\p{M}]*)/u;
export const tokens = (text) => text.split(new RegExp(WORD.source, 'gu'));

/*
 * Übersetzt einen Text. fwd: Flüche der schreibenden Person [Original, Ersatz], back: Flüche der lesenden Person [Ersatz, Original, 'sg' | 'pl' im Zweifel].
 * Jedes Wort wird höchstens einmal je Richtung ersetzt, Ketten entstehen nie. back läuft zuletzt: Wer liest, sieht sein Ersatzwort nie.
 */
export function translate(text, fwd = [], back = []) {
  if (!fwd.length && !back.length) return text;
  const tok = tokens(text);
  return tok.map((t, i) => {
    if (i % 2 === 0) return t;
    const x = first(t, tok, i, fwd) ?? t;
    return first(x, tok, i, back) ?? x;
  }).join('');
}
// Beide Fassungen als Stücke [{ t, s? }]: t = so geschrieben, s = so gelesen
export function sideBySide(text, fwd = [], hide = []) {
  const tok = tokens(text), out = [];
  tok.forEach((t, i) => {
    let a = t, s = null;
    if (i % 2) { s = first(t, tok, i, fwd); a = first(t, tok, i, hide) ?? t; if (s === null || s === a) s = null; }
    if (s !== null) out.push({ t: a, s });
    else if (a) { const last = out[out.length - 1]; if (last && last.s === undefined) last.t += a; else out.push({ t: a }); }
  });
  return out;
}
// Wie oft trifft eine Regel in diesem Text?
export function countHits(text, from, to) {
  const tok = tokens(text);
  return tok.reduce((n, t, i) => n + (i % 2 && swap(t, tok, i, from, to) !== null ? 1 : 0), 0);
}

// Kam das Wort in diesem Text zuletzt in der Einzahl oder Mehrzahl vor?
export function numberIn(text, noun) {
  let out = null;
  for (const t of tokens(text)) { const c = cellsOf(noun, fold(t)); if (c) out = c.some((x) => x < 4) ? 'sg' : 'pl'; }
  return out;
}

// ---------- Selbst ausgedachte Wörter ----------
export function guessPlural(g, sg) {
  if (g === 'f') return /in$/.test(sg) ? `${sg}nen` : /e$|[^aeiou]e[lr]$/.test(sg) ? `${sg}n` : /[aiou]$/.test(sg) ? `${sg}s` : `${sg}en`;
  if (/(er|el|en|chen|lein)$/.test(sg)) return sg;
  if (/[aiouy]$/.test(sg)) return `${sg}s`;
  return /e$/.test(sg) ? `${sg}n` : `${sg}e`;
}
export function customNoun(g, rawSg, rawPl) {
  const tidy = (s) => { const x = String(s ?? '').normalize('NFC').trim(); return x ? x[0].toUpperCase() + x.slice(1) : ''; };
  const sg = tidy(rawSg), pl = tidy(rawPl), ok = (s) => /^\p{L}{2,24}$/u.test(s);
  if (!ok(sg)) throw new Error('Nimm ein einzelnes Wort aus 2 bis 24 Buchstaben.');
  if (pl && !ok(pl)) throw new Error('Die Mehrzahl muss auch ein einzelnes Wort sein.');
  if (g === 'p') return { g, sg: null, pl: sg };
  return { g, sg, pl: pl || guessPlural(g, sg) };
}
