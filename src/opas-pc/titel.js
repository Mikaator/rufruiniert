// Titel für alle am Ende. Jeder bekommt genau einen, der zu seinem Verhalten passt.
const LISTE = [
  { t: 'Auf frischer Tat ertappt', s: 'Opa kennt jetzt deinen Namen.', w: (x) => x.erwischt, ab: 1 },
  { t: 'Geisterfahrer', s: 'Hat am meisten gegen alle anderen gezogen.', w: (x) => x.gegen, ab: 3 },
  { t: 'Kommissar Computermaus', s: 'Hat am besten geraten, wer was wollte.', w: (x) => x.treffer, ab: 1 },
  { t: 'Unschuldslamm', s: 'Hat alle am längsten getäuscht.', w: (x) => x.tarn, ab: 1 },
  { t: 'Systemadministrator', s: 'Hat die meisten Aufträge erledigt.', w: (x) => x.geschafft, ab: 1 },
  { t: 'Rückenwind', s: 'Hat beim Ruck der anderen am meisten mitgezogen.', w: (x) => x.mit, ab: 3 },
  { t: 'Kabelreißer', s: 'Hat am stärksten gezogen.', w: (x) => x.zug, ab: 1 },
  { t: 'Beifahrer', s: 'Hat die Maus kaum berührt.', w: (x) => 1000 - x.zug, ab: 0 },
];
const REST = [['Mausflüsterer', 'Sanft, aber bestimmt.'], ['Häkeldeckchen', 'Lag schön daneben und hat gut ausgesehen.'], ['Warteschleife', 'Ihr Anruf ist uns wichtig.'], ['Druckertreiber', 'Wird gebraucht, macht aber selten mit.'], ['Diskettenfach', 'Immer offen für alles.'], ['Sanduhr', 'Hat allen beim Warten geholfen.']];
export function titel(players, stats, modus) {
  const out = {}, frei = [...players];
  const nimm = (p, t, s) => { out[p.id] = [t, s]; frei.splice(frei.indexOf(p), 1); };
  const max = Math.max(...players.map((p) => p.score)), vorn = players.filter((p) => p.score === max);
  if (modus !== 'koop' && modus !== 'frei' && vorn.length === 1) nimm(vorn[0], 'Opas Liebling', 'Meiste Punkte. Bekommt das Passwort vererbt.');
  for (const l of LISTE) {
    if (!frei.length) break;
    const wert = (p) => l.w({ zug: 0, gegen: 0, treffer: 0, tarn: 0, geschafft: 0, erwischt: 0, mit: 0, ...stats[p.id] });
    const best = [...frei].sort((a, b) => wert(b) - wert(a))[0];
    if (wert(best) >= l.ab && wert(best) > 0) nimm(best, l.t, l.s);
  }
  [...frei].forEach((p, i) => nimm(p, ...REST[i % REST.length]));
  return out;
}
