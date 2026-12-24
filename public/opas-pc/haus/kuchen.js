// „Ab zum Kuchen!“: was man sieht und antippen kann.
import { esc, av, vibrate } from '../../shared/party.js';
import { MERKMALE, BEUTE_ORT } from './texte.js';
import { STATIONEN } from './karte.js';
import { urkunden } from './spiel.js';

export function baueKuchen(k) {
  let wen = null, ziel = null;
  const keks = (n) => `<span class="hb-kekse" aria-label="${n} von 3 Keksen übrig">${[0, 1, 2].map((i) => `<i class="${i < n ? '' : 'weg'}">🍪</i>`).join('')}</span>`;
  const zeichen = (m, cls = '') => `<span class="hb-merk ${cls} ${m.ja ? '' : 'nein'}"><i>${MERKMALE[m.k].zeichen}</i>${m.ja ? '' : 'kein '}${MERKMALE[m.k].kurz}</span>`;
  const jetzt = (h) => h.merk[h.idx];
  const spielt = (S) => S.you.role === 'player' && !!S.haus.ich;

  function oben(S) {
    const h = S.haus, m = jetzt(h), w = m && MERKMALE[m.k]; let satz = '';
    if (h.teil === 'klau') satz = `<b>Da klaut einer ${esc(h.beute)}!</b><span>Der Dieb versteckt sich gleich unter den Gästen.</span>`;
    else if (h.teil === 'sortieren') satz = `<b>Der Dieb hatte ${m.ja ? w.mit : w.ohne}.</b><span>Schickt alle ${m.ja ? w.nochOhne : w.nochMit} zum Kuchen. Noch <em>${h.noch}</em>!</span>`;
    else if (h.teil === 'stoerung') satz = h.stoerung === 'telefon' ? '<b>Das Telefon klingelt!</b><span>Opa redet erst weiter, wenn jemand rangeht. Die Zeit steht so lange.</span>' : '<b>Das Licht ist aus!</b><span>Jemand muss zum Sicherungskasten. Die Zeit steht so lange.</span>';
    else if (h.teil === 'verdacht') satz = h.gilt ? '<b>Alle haben gezeigt!</b><span>Opa zählt die Finger …</span>' : '<b>Einer von den dreien lügt.</b><span>Seht im Haus nach, wer. Dann zeigt auf den Lügner.</span>';
    if (!satz) return '';
    return `<div class="hb-kopf"><div class="hb-reihe1">${h.merk.length ? h.merk.map((q, i) => zeichen(q, i === h.idx && h.teil === 'sortieren' ? 'an' : '')).join('') : ''}${keks(h.kekse)}</div><p class="hb-satz">${satz}</p>${['sortieren', 'verdacht'].includes(h.teil) ? '<div class="hb-zeit" aria-hidden="true"><i></i></div>' : ''}</div>`;
  }
  function unten(S) {
    const h = S.haus, ich = spielt(S);
    if (h.teil === 'sortieren') {
      if (ich && wen) {
        const m = jetzt(h), w = MERKMALE[m.k];
        return `<div class="hb-wahl">${k.bild(wen, 'gross')}<div><b>${k.name(wen)}</b>
          <button class="p-btn" data-tu="raus">${m.ja ? w.knopfOhne : w.knopfMit} Ab zum Kuchen!</button>
          <button class="p-btn ghost" data-tu="lass">Bleibt hier</button></div></div>`;
      }
      return `<div class="hb-gaeste"><p>${ich ? 'Tippe einen Gast an' : 'Diese Gäste sind noch da'}</p><div class="hb-reihe">${h.da.map((f) => `<button data-tu="wen" data-f="${f}" class="${h.tipp === f ? 'tipp' : ''}" ${ich ? '' : 'disabled'} aria-label="${k.name(f)}">${k.bild(f)}</button>`).join('')}</div></div>`;
    }
    if (h.teil === 'stoerung' && ich) return `<button class="p-btn hb-gross" data-tu="hin">${h.stoerung === 'telefon' ? 'Ich gehe ans Telefon' : 'Ich mache das Licht an'}</button>`;
    if (h.teil === 'verdacht') return `<div class="hb-drei">${h.aussagen.map((a) => {
      const ja = Object.values(a.urteil).filter(Boolean).length, nein = Object.keys(a.urteil).length - ja, mein = a.urteil[S.you.id];
      return `<article class="${h.meine === a.f ? 'meiner' : ''}"><header>${k.bild(a.f)}<div><b>${k.name(a.f)}</b><p>„${esc(a.satz)}“</p></div></header>
        ${a.bild ? `<div class="hb-beweis"><span>${a.bild.join('')}</span><p>${esc(a.wo)} siehst du ${esc(a.ist)}.</p></div>` : ''}
        ${ja + nein ? `<p class="hb-urteil">${ja ? `<span class="ja">${ja}× stimmt</span>` : ''}${nein ? `<span class="nein">${nein}× gelogen</span>` : ''}</p>` : ''}
        ${ich ? `<div class="hb-knoepfe">${!a.bild ? `<button class="p-btn ghost" data-tu="sieh" data-f="${a.f}">${ziel === a.f ? 'Unterwegs …' : 'Nachsehen'}</button>` : S.players.filter((p) => p.connected).length > 1 && mein === undefined ? `<button class="p-btn ghost" data-tu="stimmt" data-f="${a.f}">Stimmt</button><button class="p-btn ghost" data-tu="luegt" data-f="${a.f}">Gelogen</button>` : ''}
        <button class="p-btn hb-finger" data-tu="zeig" data-f="${a.f}" aria-pressed="${h.meine === a.f}">Der war’s!</button></div>` : ''}
        ${a.stimmen.length ? `<div class="hb-stimmen">${a.stimmen.map((p) => (k.leute(p) ? av(k.leute(p)) : '')).join('')}</div>` : ''}</article>`; }).join('')}</div>`;
    return '';
  }
  function karte(S) {
    const h = S.haus, e = h.ergebnis; if (h.teil !== 'ende' || !e) return '';
    const letzter = S.round >= S.runden || h.kekse < 1;
    return `<div class="hb-blatt ${e.ok ? 'gut' : 'schlecht'}">${k.bild(e.dieb, 'gross')}<h2>${e.ok ? 'Erwischt!' : 'Entkommen!'}</h2>
      <p>${e.gewaehlt === null ? `Der dritte Keks ist weg. ${k.name(e.dieb)} war der Dieb.` : e.ok ? `${k.name(e.dieb)} war es. ${esc(h.beute.replace(/^./, (c) => c.toUpperCase()))} ist wieder da.` : `${k.name(e.gewaehlt)} war unschuldig. ${k.name(e.dieb)} war es und ist über alle Berge.`}</p>
      ${e.satz ? `<p class="hb-luege">„${esc(e.satz)}“ <b>${esc(e.wo)} sah man aber ${esc(e.ist)}.</b></p>` : ''}${e.opa && e.gewaehlt ? '<p>Es stand unentschieden, Opa hat entschieden. Er war sich ganz sicher.</p>' : ''}
      <p class="hb-stand">${keks(h.kekse)}</p>${k.weiter(S, letzter ? 'Weiter' : `Weiter zu Fall ${S.round + 1}`)}</div>`;
  }
  return {
    teile: (S) => ({ oben: oben(S), unten: unten(S), karte: karte(S) }),
    neuerTeil() { wen = null; ziel = null; },
    szene(S, haus) {
      const h = S.haus; if (wen && !h.da.includes(wen)) wen = null; if (ziel && h.aussagen.find((a) => a.f === ziel)?.bild) ziel = null;
      const s = h.teil === 'klau' ? STATIONEN[BEUTE_ORT[h.beuteWeg]] : null;
      haus.raum(s ? [s.x - 3.2, s.x + 3.2, s.mz - 0.6, s.z + 3.6] : null); haus.folge(h.teil === 'klau' ? null : h.teil === 'ende' ? h.ergebnis?.dieb : h.ich);
      haus.weg(h.ergebnis?.ok ? [] : [h.beuteWeg]); haus.dunkel(h.stoerung === 'licht'); haus.klingelt(h.stoerung === 'telefon');
      haus.markiere(h.teil === 'stoerung' ? [{ s: h.stoerung === 'telefon' ? 'telefon' : 'sicherung', art: 'alarm' }] : h.teil === 'verdacht' ? h.aussagen.map((a) => ({ s: a.ort, art: 'aufgabe' })) : []);
      haus.ziel(h.teil === 'sortieren' ? wen || h.tipp : null);
    },
    tipp({ s, f, x, z }, S) {
      const h = S.haus; if (!spielt(S)) return;
      if (h.teil === 'sortieren' && f && h.da.includes(f)) return this.tu({ tu: 'wen', f }, S), k.neu();
      if (h.teil === 'stoerung' && s === (h.stoerung === 'telefon' ? 'telefon' : 'sicherung')) return k.los('hin');
      const a = h.teil === 'verdacht' && h.aussagen.find((q) => q.ort === s); if (a) return this.tu({ tu: 'sieh', f: a.f }, S), k.neu();
      k.haus?.ziel([x, z]); k.los('geh', { x, z });
    },
    tu(d, S) {
      const h = S.haus;
      if (d.tu === 'wen') { wen = d.f; k.haus?.ziel(wen); k.los('zu', { f: wen }); }
      else if (d.tu === 'raus') { k.los('raus', { f: wen }); wen = null; }
      else if (d.tu === 'lass') { wen = null; k.haus?.ziel(null); }
      else if (d.tu === 'hin') k.los('hin');
      else if (d.tu === 'sieh') { ziel = d.f; k.haus?.ziel(h.aussagen.find((a) => a.f === d.f)?.ort); k.los('sieh', { f: d.f }); }
      else if (d.tu === 'stimmt' || d.tu === 'luegt') k.los('urteil', { f: d.f, ja: d.tu === 'stimmt' });
      else if (d.tu === 'zeig') { vibrate(25); k.los('zeig', { f: d.f }); }
    },
    schluss() { wen = null; ziel = null; },
    ende(S) { const h = S.haus, g = h.ausgang === 'gewonnen'; return `<div class="breit ende"><h1>${g ? 'Ihr habt Opas Geburtstag gerettet!' : 'Opa sitzt ohne Kekse da'}</h1><p class="hb-stand gross">${keks(h.kekse)}</p><p>${g ? (h.kekse === 3 ? 'Kein einziger Keks fehlt. Opa ist sprachlos, und das kommt selten vor.' : `${h.kekse === 1 ? 'Ein Keks ist' : `${h.kekse} Kekse sind`} noch da. Opa teilt. Ausnahmsweise.`) : 'Firma Krümel & Söhne bedankt sich. Beim nächsten Mal klappt es.'}</p>${urkunden(S, false)}</div>`; },
  };
}
