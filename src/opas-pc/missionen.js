// Aufträge auswählen und verteilen. Die Aufträge selbst stehen in den Programmen.
import { shuffle } from '../party.js';
import { SEITE, NICHT_FAMILIE, KLICKS, streit, gegen } from './einordnung.js';

export const seite = (m) => SEITE[m.id] || 'frech';
const passt = (a, b, liste) => a.done !== b.done && a.id !== b.id && !streit(a.id, b.id) && !(liste && gegen(a.id, b.id));

// klicks: längster erlaubter Klickweg
export function topf(alle, familie, klicks = 99) {
  const seen = new Set();
  return alle.map(nehmen).filter((m) => !(familie && NICHT_FAMILIE.has(m.id)) && (KLICKS[m.id] || 3) <= klicks && !seen.has(m.done) && seen.add(m.done));
}
const nehmen = (m) => ({ id: m.id, text: m.text, level: m.level || 1, done: m.done, prog: m.prog, seite: seite(m) });

// n Aufträge, die einander nicht ausschließen. `benutzt` kommt erst dran, wenn nichts Neues mehr passt.
// liste: Alle Aufträge gehören denselben Leuten, dann sind auch Gegenteile verboten.
export function ziehe(pool, n, rand, { schon = [], benutzt = [], filter = () => true, streuen = true, liste = true } = {}) {
  const out = [];
  const neu = shuffle(pool.filter(filter), rand).sort((a, b) => benutzt.includes(a.id) - benutzt.includes(b.id));
  for (const nurAndere of streuen ? [true, false] : [false]) {
    for (const m of neu) {
      if (out.length >= n) break;
      const rest = [...schon, ...out];
      if (rest.every((x) => passt(x, m, liste)) && !(nurAndere && out.some((x) => x.prog === m.prog))) out.push(m);
    }
  }
  return out;
}

// Jeder bekommt einen Hauptauftrag und einen kleinen Nebenauftrag aus einem anderen Programm
export function verteile(pool, ids, rand, benutzt) {
  const haupt = ziehe(pool, ids.length, rand, { benutzt, liste: false, filter: (m) => m.level >= 2 });
  if (haupt.length < ids.length) haupt.push(...ziehe(pool, ids.length - haupt.length, rand, { schon: haupt, benutzt, liste: false }));
  const vergeben = [...haupt], out = {};
  ids.forEach((id, i) => {
    const h = haupt[i];
    const [neben] = ziehe(pool, 1, rand, { schon: vergeben, benutzt, liste: false, filter: (m) => m.level === 1 && m.prog !== h?.prog && !(h && gegen(m.id, h.id)) });
    if (neben) vergeben.push(neben);
    out[id] = { haupt: h, neben: neben || null };
  });
  return out;
}
