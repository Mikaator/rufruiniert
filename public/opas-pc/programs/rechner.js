// Taschenrechner: rechnet richtig (außer bei Virus), mit Papierstreifen.
import { programm, box, text, knopf, status } from './_teile.js';
import { wahl } from './_welt.js';

const W = 440, H = 470;
const TASTEN = [['C', '±', '√', '÷'], ['7', '8', '9', '×'], ['4', '5', '6', '−'], ['1', '2', '3', '+'], ['0', '00', ',', '=']];
const rund = (n) => Number(n.toPrecision(8));
const zeig = (n) => { const s = String(rund(n)); return (Math.abs(n) >= 1e8 ? 'zu viel' : s.slice(0, 9)).replace('.', ',').replace('-', '−'); };

export default programm({
  id: 'rechner', title: 'Taschenrechner', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><rect x="9" y="3" width="30" height="42" rx="3" fill="#cfd4d8" stroke="#444" stroke-width="2"/><rect x="13" y="8" width="22" height="9" fill="#a9c99a" stroke="#444"/><g fill="#444"><path d="M13 22h6v5h-6zM21 22h6v5h-6zM13 30h6v5h-6zM21 30h6v5h-6zM13 38h6v4h-6zM21 38h6v4h-6z"/></g><path d="M29 22h6v5h-6zM29 30h6v12h-6z" fill="#d9452f"/></svg>',
  info: 'Taschenrechner. Große Tasten, kleine Fehler.',
  init: () => ({ anzeige: '0', alt: null, op: null, frisch: true, band: ['Rente', '1.120', '− alles', '= Rest']  }),
  menue: () => ({ Datei: [['Band abreißen', 'band'], ['Schließen', 'ende']], Extras: [['Rouladen pro Person', 'rouladen'], ['Alter von Heinz', 'alter']], Hilfe: [['Info über den Rechner', 'info']] }),
  view(st, os) {
    const n = [box(10, 38, 300, 64, 'prg-rechner-anzeige'), text(18, 46, 282, 48, st.anzeige, 'prg-rechner-zahl')];
    TASTEN.forEach((r, y) => r.forEach((t, x) => n.push(knopf(10 + x * 76, 112 + y * 65, 72, 60, t, `t:${t}`, { cls: `prg-rechner-taste${'÷×−+='.includes(t) ? ' prg-rechner-op' : t === 'C' ? ' prg-rechner-c' : ''}` }))));
    n.push(box(322, 38, 108, 394, 'prg-rechner-band')); st.band.slice(-13).forEach((b, i) => n.push(text(326, 46 + i * 29, 98, 26, b, 'prg-rechner-bandtext')));
    n.push(...status(W, H, [[st.op ? `${zeig(st.alt)} ${st.op}` : 'Bereit', 170], [os.sys.virus ? 'Die Katze rechnet mit' : 'Ohne Gewähr']]));
    return n;
  },
  act(st, a, os) {
    const wert = () => Number(st.anzeige.replace('−', '-').replace(',', '.')) || 0;
    const band = (t) => { st.band.push(t); st.band = st.band.slice(-14); };
    if (a === 'band') { st.band = []; os.flag('rechner:band'); os.log('Vom Taschenrechner den Papierstreifen abgerissen und als Lesezeichen benutzt.'); return; }
    if (a === 'rouladen') { st.anzeige = '3,5'; st.frisch = true; os.flag('rechner:rouladen'); os.log('Ausgerechnet: 3,5 Rouladen pro Person. Die halbe bekommt Waldi.'); band('= 3,5 R.'); return; }
    if (a === 'alter') { st.anzeige = '64'; st.frisch = true; os.flag('rechner:alter'); os.log('Sein Alter ausgerechnet und nachgerechnet, ob das stimmt.'); band('= 64 ?!'); return; }
    if (!a.startsWith('t:')) return;
    const t = a.slice(2);
    if (/^\d+$/.test(t)) { if (st.frisch) { st.anzeige = t === '00' ? '0' : t; st.frisch = false; } else if (st.anzeige.length < 8) st.anzeige = st.anzeige === '0' ? String(Number(t)) : st.anzeige + t; }
    else if (t === ',') { if (st.frisch) { st.anzeige = '0,'; st.frisch = false; } else if (!st.anzeige.includes(',') && st.anzeige.length < 10) st.anzeige += ','; }
    else if (t === 'C') { Object.assign(st, { anzeige: '0', alt: null, op: null, frisch: true }); os.flag('rechner:c'); }
    else if (t === '±') { const w = wert(); if (w) st.anzeige = zeig(-w); }
    else if (t === '√') { const w = wert(); st.frisch = true; if (w < 0) { st.anzeige = 'Na, na!'; os.flag('rechner:fehler'); os.log('Versucht, die Wurzel aus einer negativen Zahl zu ziehen. Der Zahnarzt wäre stolz.'); } else st.anzeige = zeig(Math.sqrt(w)); }
    else {
      let w = wert();
      if (st.op && !st.frisch) {
        const { alt, op } = st; band(`${op} ${zeig(w)}`);
        if (op === '÷' && w === 0) { Object.assign(st, { anzeige: 'AUA', alt: null, op: null, frisch: true }); os.sound('error'); os.flag('rechner:null'); os.log(wahl(os, ['Durch null geteilt. Kurz ging das Licht aus.', 'Durch null geteilt. Der Taschenrechner hat „Aua“ gesagt.'])); band('= AUA'); return; }
        w = rund(op === '+' ? alt + w : op === '−' ? alt - w : op === '×' ? alt * w : alt / w);
        if (os.sys.virus) w += 1;
        st.anzeige = zeig(w);
        if (st.anzeige === 'zu viel') w = 0;
        if (t === '=') { band(`= ${zeig(w)}`); os.flag('rechner:ergebnis'); os.log(os.sys.virus ? `Ausgerechnet: ${zeig(alt)} ${op} … = ${zeig(w)}. Das stimmt nicht, aber die Katze war sich sicher.` : wahl(os, [`Mit dem Computer ${zeig(w)} ausgerechnet. Mit den Fingern kam etwas anderes raus.`, `Ein Ergebnis ausgerechnet: ${zeig(w)}. Wovon, weiß er nicht mehr.`])); if (w === 42) os.flag('rechner:42'); if (w === 10) os.flag('rechner:10'); if (w >= 1000) os.flag('rechner:gross'); }
      }
      if (t === '=') Object.assign(st, { alt: null, op: null, frisch: true });
      else { if (st.anzeige === 'AUA' || st.anzeige === 'Na, na!') st.anzeige = '0'; Object.assign(st, { alt: w, op: t, frisch: true }); band(`${zeig(w)}`); }
    }
  },
  missions: [
    { id: 'rechner-null', text: 'Teile auf dem Taschenrechner etwas durch null.', level: 2, done: 'rechner:null' },
    { id: 'rechner-gross', text: 'Rechne auf dem Taschenrechner etwas aus, das mindestens 1000 ergibt.', level: 3, done: 'rechner:gross' },
    { id: 'rechner-rouladen', text: 'Lass den Rechner die Rouladen pro Person berechnen.', level: 1, done: 'rechner:rouladen' },
  ],
});
