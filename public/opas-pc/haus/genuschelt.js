// „Opa hat genuschelt“: was man sieht und antippen kann.
import { esc, av, tone, noise, vibrate } from '../../shared/party.js';
import { NUSCHEL, ORT } from './texte.js';
import { urkunden } from './spiel.js';

// Kleine Kapelle, solange die Musik läuft
const LIED = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1046, 988, 784, 698, 587], BASS = [131, 196, 147, 220, 131, 196, 165, 196];
export function baueGenuschelt(k) {
  let musik = 0, schlag = 0, meins = null;
  const an = () => { if (musik) return; schlag = 0; musik = setInterval(() => { const i = schlag++; if (i % 2 === 0) tone(BASS[(i / 2) % 8], 0.2, { type: 'triangle', vol: 0.1 }); else noise(0.03, 0.03); tone(LIED[i % 16], 0.17, { type: 'square', vol: 0.022 }); }, 230); };
  const aus = () => { clearInterval(musik); musik = 0; };
  const liste = (l) => l.map((f) => k.name(f)).join(', ').replace(/, ([^,]*)$/, ' und $1');

  function oben(S) {
    const h = S.haus, ich = !!h.ich, boese = h.rolle === 'betrueger'; let satz = '';
    if (h.teil === 'horch') satz = '<b>Psst! Opa flüstert …</b><span>Gleich geht die Musik an.</span>';
    else if (h.teil === 'lauf') satz = !ich ? '<b>Die Musik läuft</b><span>Wer weiß wirklich, wohin?</span>' : h.hoert === 'mmpf' ? `<b>Opa sagt: „Mmpf“</b><span>${boese ? 'Guck, wohin die anderen gehen, und geh mit.' : 'Du hast Opa nicht verstanden. Guck, wohin die anderen gehen.'}</span>` : `<b>Opa sagt: ${ORT[h.hoert][2]}!</b><span>Sei dort, bevor die Musik ausgeht. Täusch ruhig erst mal an.</span>`;
    else if (h.teil === 'steh') { const w = Object.keys(h.steht).filter((f) => h.steht[f] !== h.ort); satz = `<b>${h.fehlt ? `${esc(h.fehlt)} ist weg!` : 'Nichts ist verschwunden.'}</b><span>${h.fehlt ? `Also ging ein Betrüger richtig ${esc(ORT[h.ort][2].replace(/^Z/, 'z'))}.` : w.length ? `Also stand ${h.betrueger > 1 ? 'jeder Betrüger' : 'der Betrüger'} falsch.` : ''}</span>`; }
    else if (h.teil === 'zeig') satz = h.zeiger.includes(h.ich) ? `<b>${h.letzte ? 'Jetzt zählt es! Wer ist es?' : 'Auf wen zeigst du?'}</b><span>${h.letzte ? 'Wer die meisten Finger auf sich hat, wird enttarnt.' : `Noch zählt es nicht. Erst beim dritten Mal.`}</span>` : `<b>${h.letzte ? 'Jetzt wird entschieden' : 'Die Finger gehen hoch'}</b><span>${boese ? 'Lass dir nichts anmerken.' : 'Wer wird verdächtigt?'}</span>`;
    else if (h.teil === 'finale') satz = `<b>${h.urteil.vorn.length ? 'Opa schaut ganz genau hin …' : 'Niemand hat gezeigt'}</b><span>${h.urteil.vorn.length ? `Ist es ${h.urteil.vorn.map((f) => k.name(f)).join(' oder ')}?` : 'Opa wundert sich.'}</span>`;
    if (!satz) return '';
    return `<div class="hb-kopf"><div class="hb-reihe1"><span class="hb-punkte" aria-label="Flüstern ${h.mal + 1} von 3">${[0, 1, 2].map((i) => `<i class="${i < h.mal ? 'ok' : i === h.mal ? 'an' : ''}"></i>`).join('')}</span><span class="hb-wo">${NUSCHEL.zimmer[h.mal].name}</span>${h.teil === 'lauf' ? '<span class="hb-noten" aria-label="Musik läuft"><i>♪</i><i>♫</i><i>♪</i></span>' : ''}</div><p class="hb-satz">${satz}</p>${h.teil === 'zeig' ? '<div class="hb-zeit" aria-hidden="true"><i></i></div>' : ''}</div>`;
  }
  const spur = (h, f) => `<span class="hb-spur">${h.spuren.map((s) => `<i class="${s.richtig.includes(f) ? 'r' : 'f'}${s.fehlt ? ' w' : ''}">${s.richtig.includes(f) ? '✓' : '✗'}</i>`).join('')}</span>`;
  function unten(S) {
    const h = S.haus;
    if (h.teil === 'lauf' && h.ich) return `<div class="hb-orte">${h.orte.map((s) => `<button class="p-btn" data-tu="ort" data-s="${s}" aria-pressed="${meins === s}"><i>${ORT[s][0]}</i>${ORT[s][1]}</button>`).join('')}</div>`;
    if (h.teil === 'zeig') {
      const darf = h.zeiger.includes(h.ich), finger = {}; for (const [von, f] of Object.entries(h.finger)) (finger[f] ||= []).push(von);
      return `${h.ausreden ? `<div class="hb-ausreden"><p>Du standest falsch. Sag was dazu:</p>${h.ausreden.map((t, i) => `<button data-tu="ausrede" data-n="${i}">${esc(t)}</button>`).join('')}</div>` : ''}
        <div class="hb-gesichter">${h.verdaechtig.map((f) => `<button data-tu="zeig" data-f="${f}" ${darf && f !== h.ich ? '' : 'disabled'} aria-pressed="${h.finger[h.ich] === f}" class="${f === h.ich ? 'ich' : ''}">${k.bild(f)}<b>${f === h.ich ? 'Du' : k.name(f)}</b>${spur(h, f)}${finger[f] ? `<em aria-label="${finger[f].length} zeigen darauf">${'👉'.repeat(Math.min(3, finger[f].length))}${finger[f].length > 3 ? finger[f].length : ''}</em>` : ''}</button>`).join('')}</div>
        <p class="hb-legende"><b>✓</b> stand richtig, <b>✗</b> stand falsch. Gelb: Da ist etwas verschwunden, der Betrüger stand also richtig.</p>`;
    }
    return '';
  }
  function karte(S) {
    const h = S.haus, boese = h.rolle === 'betrueger';
    if (h.teil === 'rolle') {
      if (!h.rolle) return '<div class="hb-blatt"><h2>Opa hat genuschelt</h2><p>Du schaust zu. Finde den Betrüger, der Opa nie versteht!</p></div>';
      const viele = h.art === 'alle', zwei = h.betrueger > 1;
      return `<div class="hb-blatt ${boese ? 'boese' : 'gut'}">${k.bild(h.ich, 'gross')}<h2>${boese ? 'Du bist der Betrüger' : 'Du gehörst zur Familie'}</h2>
        <p class="hb-ziel">${boese ? 'Tu so, als hättest du Opa verstanden.' : `Findet ${zwei ? 'einen der zwei, die' : 'den, der'} Opa nie ${zwei ? 'verstehen' : 'versteht'}.`}</p>
        <ol>${(boese ? ['Opa flüstert allen einen Ort zu. Du hörst nur „Mmpf“.', 'Guck, wohin die anderen laufen, und geh mit. Manche täuschen an!', `Nach dem dritten Flüstern wird abgestimmt.${viele ? '' : ` Du bist verkleidet als ${k.name(h.ich)}.`}`]
          : ['Opa flüstert dir einen Ort zu. Geh hin, bevor die Musik ausgeht.', `Der Betrüger hört nur „Mmpf“ und läuft anderen nach. Jedes Mal versteht aber auch ein Unschuldiger nichts.`, `Nach dem dritten Flüstern zählt, auf wen ${viele ? 'die meisten zeigen' : 'ihr zeigt'}.${viele ? '' : ' Der Betrüger ist einer der Gäste ohne Farbring.'}`]).map((t) => `<li>${t}</li>`).join('')}</ol>${k.weiter(S, 'Alles klar')}</div>`;
    }
    if (h.teil === 'horch') return h.ich ? `<div class="hb-fluester ${h.hoert === 'mmpf' ? 'mmpf' : ''}"><small>Opa flüstert dir ins Ohr:</small><b>${h.hoert === 'mmpf' ? 'Mmpf …' : `${ORT[h.hoert][2]}!`}</b><span>${h.hoert === 'mmpf' ? '❓' : ORT[h.hoert][0]}</span></div>` : '';
    if (h.teil === 'ende' && h.ende) {
      const e = h.ende, fam = e.sieger === 'familie', wer = h.boese.map((b) => (b.pid && k.leute(b.pid) && h.art !== 'alle' ? `${k.name(b.f)} (${esc(k.leute(b.pid).name)})` : k.name(b.f))), gewonnen = h.rolle && (h.rolle === 'familie') === fam;
      return `<div class="hb-blatt ${h.rolle ? (gewonnen ? 'gut' : 'schlecht') : ''}"><div class="hb-tater">${h.boese.map((b) => k.bild(b.f, 'gross')).join('')}</div><h2>${fam ? 'Der Schnurrbart fällt ab!' : 'Krümel & Söhne entkommen!'}</h2>
        <p>${wer.join(' und ')} ${wer.length > 1 ? 'waren die Betrüger' : 'war der Betrüger'}.</p>${fam ? '' : `<p>${e.niemand ? 'Niemand hat auf jemanden gezeigt.' : e.gleich ? 'Es stand unentschieden, da hat Opa keinen rausgeworfen.' : `Ihr habt ${k.name(e.wer)} beschuldigt. Der Schnurrbart war echt.`}</p>`}
        ${h.plus?.[S.you.id] ? `<p class="hb-stand">+${h.plus[S.you.id]} Punkte für dich</p>` : ''}${k.weiter(S, S.round < S.runden ? 'Nächste Runde' : 'Weiter')}</div>`;
    }
    return '';
  }
  return {
    teile: (S) => ({ oben: oben(S), unten: unten(S), karte: karte(S) }),
    neuerTeil(S) { meins = null; if (S.haus.teil === 'lauf') an(); else aus(); if (S.haus.teil === 'steh') vibrate([60, 40, 60]); },
    szene(S, haus) {
      const h = S.haus, z = NUSCHEL.zimmer[h.mal]; haus.raum(z.box); haus.folge(null); haus.dunkel(h.teil === 'finale'); haus.klingelt(false); haus.weg([]);
      haus.markiere(h.teil === 'steh' ? [{ s: h.ort, art: h.fehlt ? 'beute' : 'aufgabe' }] : []); haus.ziel(h.teil === 'rolle' ? null : h.teil === 'lauf' && meins ? meins : h.ich);
    },
    tipp({ s, f }, S) { const h = S.haus; if (h.teil === 'lauf' && h.ich && h.orte.includes(s)) { this.tu({ tu: 'ort', s }, S); k.neu(); } else if (h.teil === 'zeig' && f && f !== h.ich && h.zeiger.includes(h.ich) && h.verdaechtig.includes(f)) this.tu({ tu: 'zeig', f }, S); },
    tu(d) { if (d.tu === 'ort') { meins = d.s; k.haus?.ziel(d.s); k.los('ort', { s: d.s }); } else if (d.tu === 'zeig') { vibrate(25); k.los('zeig', { f: d.f }); } else if (d.tu === 'ausrede') k.los('ausrede', { n: +d.n }); },
    schluss: aus,
    ende(S) { const l = [...S.players].sort((a, b) => b.score - a.score), v = l.filter((p) => p.score === l[0].score); return `<div class="breit ende"><h1>${l.length < 2 ? `${l[0].score} Punkte` : v.length > 1 ? `Gleichstand: ${v.map((p) => esc(p.name)).join(' und ')}` : `${esc(l[0].name)} bekommt das größte Stück Torte`}</h1>${urkunden(S, true)}</div>`; },
  };
}
