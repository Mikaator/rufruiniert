// Was der Zeiger wollte, aber nicht bekam. Füllt Opas Verlauf auch in Runden, in denen wenig gelingt, ohne Namen zu nennen.
import { OS } from './os.js';
import { minuteOf } from '../../public/opas-pc/os.js';
const RICHTUNG = [[1, 0, 'nach rechts'], [-1, 0, 'nach links'], [0, 1, 'nach unten'], [0, -1, 'nach oben']];
const MINDESTENS = 8; // so viele Zeilen soll ein Verlauf haben
const kurz = (s) => String(s || '').replace(/\u00AD/g, '').replace(/„/g, '‚').replace(/“/g, '‘').replace(/\s+/g, ' ').trim().slice(0, 44);

export const neueBeobachtung = () => ({ um: 0, weg: 0, sog: {}, richtung: {}, fast: [], alt: null });

// Beschriftung einer Fläche, damit im Verlauf steht, was beinahe geklickt wurde
export function name(pc, layers, h) {
  if (h.t === 'icon') return kurz(OS.nameOf(pc.icons[h.arg] || {}));
  if (h.t === 'open') return kurz(OS.programs[h.arg]?.title);
  if (h.t === 'dbtn') return kurz(pc.wins.find((w) => w.key === h.layer)?.dlg?.buttons[h.arg]?.label);
  if (h.t === 'shutdown') return 'Ausschalten';
  if (h.t === 'restart') return 'Neu starten';
  if (h.t === 'node') { const t = kurz(layers.find((l) => l.key === h.layer)?.nodes?.find((n) => n.action === h.arg)?.text); return /[a-zäöü]{3}/i.test(t) ? t : ''; }
  return '';
}
// Beinahe-Klick: Der Ring war über halb voll, dann wurde der Zeiger weggerissen
export function beinahe(b, pc, layers, h, prog, geklickt) {
  const alt = b.alt;
  if (alt && alt.key !== h?.key && alt.prog >= 0.5 && alt.name && b.fast.length < 12 && !b.fast.some((f) => f.name === alt.name)) b.fast.push({ m: minuteOf(pc), name: alt.name });
  if (!h || geklickt) b.alt = null;
  else if (alt?.key === h.key) alt.prog = prog;
  else b.alt = { key: h.key, prog, name: name(pc, layers, h) };
}
// Zweimal je Sekunde: Wohin zieht wer? Gezählt wird, welches Symbol in Zugrichtung liegt.
export function schaue(b, pc, z, vs, t) {
  if (t < b.um || pc.screen) return;
  b.um = t + 0.5;
  for (const v of vs) {
    const l = Math.hypot(v.x, v.y); if (l < 0.4) continue;
    const r = RICHTUNG.reduce((a, q) => (q[0] * v.x + q[1] * v.y > a[0] * v.x + a[1] * v.y ? q : a))[2], m = (b.richtung[v.id] ||= {});
    m[r] = (m[r] || 0) + 0.5;
    let best = null, wert = 0.965;
    for (const ic of pc.icons) {
      const dx = ic.x + 48 - z.x, dy = ic.y + 36 - z.y, d = Math.hypot(dx, dy); if (d < 40) continue;
      const c = (dx * v.x + dy * v.y) / d / l; if (c > wert) { wert = c; best = ic; }
    }
    if (best) { const n = kurz(OS.nameOf(best)), s = (b.sog[v.id] ||= {}); s[n] = (s[n] || 0) + 0.5; }
  }
}
// Vager Hinweis auf eine Person: ein Buchstabe, den mindestens zwei Namen enthalten
function jemand(p, players, rand) {
  const andere = players.filter((q) => q.id !== p.id).map((q) => q.name.toUpperCase());
  const b = [...new Set(p.name.toUpperCase())].filter((c) => /[A-ZÄÖÜ]/.test(c) && andere.some((n) => n.includes(c)) && !andere.every((n) => n.includes(c)));
  return b.length ? `Jemand mit ${b[Math.floor(rand() * b.length)]} im Namen` : 'Jemand';
}
export function schreibe(b, pc, players, { rand, raten, rucke }) {
  const top = (o) => Object.entries(o || {}).sort((x, y) => y[1] - x[1])[0], m = minuteOf(pc), neu = [], sek = (s) => `${Math.round(s)} Sekunden lang`;
  const ziele = players.map((p) => ({ p, s: top(b.sog[p.id]), r: top(b.richtung[p.id]) })).sort(() => rand() - 0.5);
  if (raten) {
    let n = 0;
    for (const { p, s, r } of ziele) {
      if (n >= 3) break;
      const wer = n < 2 ? jemand(p, players, rand) : 'Jemand';
      if (s?.[1] >= 4) neu.push(`${wer} zog ${sek(s[1])} Richtung „${s[0]}“.`); else if (r?.[1] >= 5) neu.push(`${wer} zog ${sek(r[1])} nur ${r[0]}.`); else continue;
      n++;
    }
  } else if (ziele[0]?.s?.[1] >= 4) neu.push(`Der Zeiger wollte ${sek(ziele[0].s[1])} zu „${ziele[0].s[0]}“.`);
  if (rucke > 1) neu.push(`${rucke}-mal hat jemand am Mauskabel geruckt. Es ist jetzt länger.`);
  if (b.weg > 1500) neu.push(`Der Zeiger ist ${(b.weg / 3780).toFixed(1).replace('.', ',')} Meter gelaufen. Opa war heute nur beim Bäcker.`);
  const platz = Math.max(2, MINDESTENS - pc.log.length - neu.length), SATZ = ['Um ein Haar geklickt: „X“.', 'Lange über „X“ geschwebt, dann doch nicht.', '„X“ war schon fast gedrückt. Da hat jemand gezogen.', 'Beinahe „X“ erwischt.'];
  for (const [i, f] of b.fast.slice(-platz).entries()) pc.log.push({ m: f.m, text: SATZ[i % SATZ.length].replace('X', () => f.name), id: null });
  pc.log.sort((x, y) => x.m - y.m);
  pc.log.push(...neu.map((text) => ({ m, text, id: null })));
}
