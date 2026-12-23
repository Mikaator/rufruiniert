// Systemsteuerung: Hintergrund, Ton, Uhr, Maus, Sprache, Benutzerkonto, Programme entfernen.
import { programm, box, text, knopf, bild, status, gruppe, zeile, punkt, knoten, meldung, feld, haken } from './_teile.js';
import { HINTERGRUENDE, SYMBOL, FOTOS } from './_bilder.js';
import { wahl } from './_welt.js';

const W = 720, H = 540;
const TEILE = [['anzeige', 'Anzeige', 'schirm'], ['ton', 'Ton', 'note'], ['uhr', 'Datum und Uhr', 'uhr'], ['maus', 'Maus', 'zauber'], ['sprache', 'Sprache', 'text'], ['konto', 'Benutzer', 'schluessel'], ['software', 'Programme', 'zahnrad']];
const SPRACHE = [['deutsch', 'Deutsch', 'Alles wie immer.'], ['bayrisch', 'Bayrisch', 'Passt scho.'], ['latein', 'Latein', 'Pfarrer Huber empfiehlt es.'], ['rueckwaerts', 'Rückwärts', 'tueg radnuhcsoN']];
const SPRACHLOG = { deutsch: 'Computer wieder auf Deutsch umgestellt. Schade eigentlich.', bayrisch: 'Computer auf Bayrisch umgestellt. „Hilfe“ heißt jetzt „Hä?“.', latein: 'Computer auf Latein umgestellt. Nur der Pfarrer versteht ihn noch.', rueckwaerts: 'Computer auf Rückwärts umgestellt.' };
const MAUS = [['normal', 'Pfeil', 'Mauszeiger wieder ganz normal eingestellt.'], ['riesig', 'Riesenpfeil', 'Mauszeiger auf „riesig“ gestellt. Jetzt sieht ihn auch Krause.'], ['wurst', 'Wurst', 'Mauszeiger in eine Wurst verwandelt. Dackel Waldi leckt am Bildschirm.'], ['sanduhr', 'Ewige Sanduhr', 'Mauszeiger auf Sanduhr gestellt. Heinz wartet seitdem.']];
const MB = { normal: '<path d="M10 4l22 24H20l6 14-6 3-6-14-8 8z"/>', riesig: '<path d="M4 0l38 34H24l8 14H18l-6-14-8 10z"/>', wurst: '<path d="M12 12q8 24 28 26" fill="none" stroke="#a8502c" stroke-width="13" stroke-linecap="round"/>', sanduhr: '<path d="M10 4h28v4q0 10-10 16 10 6 10 16v4H10v-4q0-10 10-16Q10 18 10 8z" fill="#fff" stroke="#333" stroke-width="3"/><path d="M16 40q8-10 16 0z" fill="#d9a520"/>' };
const KOPF = [['heinz', 'Heinz'], ['kapitaen', 'Kapitän Heinz'], ['chef', 'DER CHEF'], ['krause', 'K. Krause'], ['gerda', 'Gerda (nicht verraten)']];
const PIEP = [['ding', 'Ding'], ['muh', 'Muh'], ['gerda', 'Gerda ruft „HEINZ!“'], ['orgel', 'Kirchenorgel']];
const SOFT = [['viren', 'Virenwächter Hubertus'], ['drucktreiber', 'Drucker geht nicht (Treiber)'], ['rouladen', 'Rouladenrechner Pro']];

export default programm({
  id: 'system', title: 'System\u00ADsteuerung', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M4 6h40v28H4z" fill="#dcd8c8" stroke="#555" stroke-width="2"/><path d="M8 10h32v20H8z" fill="#4a90c8"/><path d="M12 16h14M12 21h14M12 26h14" stroke="#fff" stroke-width="2"/><path d="M16 13v6M22 18v6M15 23v6" stroke="#ffd23a" stroke-width="4"/><path d="M14 36h20l4 8H10z" fill="#c4bfae" stroke="#555" stroke-width="2"/></svg>',
  info: 'Systemsteuerung. Hier bitte NICHTS verstellen. Gezeichnet: Monika.',
  init: (rand) => ({ teil: 'anzeige', schirm: 'wiese', auf: 'normal', piep: 'ding', jahr: 0, stunde: 0, sommer: true, kennwort: false, gast: false, tempo: 2 + Math.floor(rand() * 2) }),
  oeffne(st, arg) { if (TEILE.some((t) => t[0] === arg)) st.teil = arg; },
  menue: () => ({ Datei: [['Alles zurücksetzen', 'werk'], ['Schließen', 'ende']], Ansicht: TEILE.map((t) => [t[1], `teil:${t[0]}`]), Hilfe: [['Info zur Systemsteuerung', 'info']] }),
  view(st, os) {
    const s = os.sys, x = 212, n = [box(0, 30, 196, H - 58, 'prg-system-seite')];
    TEILE.forEach((t, i) => n.push(knoten('row', 6, 40 + i * 62, 184, 56, { text: '', action: `teil:${t[0]}`, on: st.teil === t[0], cls: `prg-teile-zeile prg-system-punkt${st.teil === t[0] ? ' prg-teile-an' : ''}` }), bild(14, 50 + i * 62, 36, 36, SYMBOL[t[2]]), text(58, 57 + i * 62, 130, 24, t[1], st.teil === t[0] ? 'prg-teile-weiss prg-teile-fett' : 'prg-teile-fett')));
    n.push(text(x, 40, 480, 34, TEILE.find((t) => t[0] === st.teil)[1], 'prg-teile-gross'));
    if (st.teil === 'anzeige') {
      n.push(...gruppe(x, 78, 492, 294, 'Bildschirmhintergrund'));
      Object.entries(HINTERGRUENDE).forEach(([k, h], i) => { const bx = x + 14 + (i % 3) * 158, by = 104 + Math.floor(i / 3) * 132; n.push(bild(bx, by, 148, 96, h.html, `tapete:${k}`, `prg-system-tapete${s.wallpaper === k ? ' prg-system-an' : ''}`), text(bx, by + 98, 148, 22, h.name, 'prg-teile-mitte')); });
      n.push(bild(x + 330, 236, 148, 96, FOTOS.zwerg, 'tapete:foto:zwerg', `prg-system-tapete${s.wallpaper === 'foto:zwerg' ? ' prg-system-an' : ''}`), text(x + 330, 334, 148, 22, 'Zwerg Eugen', 'prg-teile-mitte'));
      n.push(...gruppe(x, 380, 492, 90, 'Auflösung'), punkt(x + 14, 408, 150, 40, 'Normal', st.auf === 'normal', 'auf:normal'), punkt(x + 164, 408, 170, 40, 'Für Maulwürfe', st.auf === 'maulwurf', 'auf:maulwurf'), punkt(x + 340, 408, 146, 40, 'Für Adler', st.auf === 'adler', 'auf:adler'));
    } else if (st.teil === 'ton') {
      n.push(...gruppe(x, 78, 492, 150, 'Lautstärke'), knoten('slider', x + 20, 112, 380, 32, { v: Math.max(0, Math.min(1, s.volume / 100)) }), text(x + 414, 114, 70, 28, `${Math.round(s.volume)} %`, 'prg-teile-fett'), knopf(x + 20, 164, 108, 46, 'Leiser', 'laut:-20'), knopf(x + 136, 164, 108, 46, 'Lauter', 'laut:20'), knopf(x + 252, 164, 108, 46, 'STUMM', 'laut:0'), knopf(x + 368, 164, 108, 46, 'VOLLGAS', 'laut:100'));
      n.push(...gruppe(x, 240, 492, 200, 'Wenn etwas schiefgeht, macht der PC …')); PIEP.forEach((p, i) => n.push(punkt(x + 20, 266 + i * 42, 440, 38, p[1], st.piep === p[0], `piep:${p[0]}`)));
    } else if (st.teil === 'uhr') {
      n.push(...gruppe(x, 78, 492, 130, 'Jahr'), knopf(x + 20, 112, 70, 60, '−', 'jahr:-1'), text(x + 100, 116, 180, 52, String(2002 + st.jahr), 'prg-system-jahr'), knopf(x + 290, 112, 70, 60, '+', 'jahr:1'), knopf(x + 370, 112, 108, 60, '1974', 'jahr:1974'));
      n.push(...gruppe(x, 220, 492, 130, 'Uhr'), knopf(x + 20, 254, 220, 56, 'Eine Stunde vor', 'stunde:1'), knopf(x + 252, 254, 220, 56, 'Eine Stunde zurück', 'stunde:-1'), text(x + 20, 318, 450, 24, st.stunde ? `Die Uhr geht ${Math.abs(st.stunde)} Std. ${st.stunde > 0 ? 'vor' : 'nach'}.` : 'Die Uhr geht richtig.'));
      n.push(haken(x + 10, 366, 460, 40, 'Sommerzeit (auch im Winter)', st.sommer, 'sommer'));
    } else if (st.teil === 'maus') {
      n.push(...gruppe(x, 78, 492, 190, 'Mauszeiger')); MAUS.forEach((m, i) => n.push(bild(x + 14 + i * 118, 106, 110, 110, `<svg viewBox="0 0 48 48">${MB[m[0]]}</svg>`, `maus:${m[0]}`, `prg-system-maus${s.maus === m[0] ? ' prg-system-an' : ''}`), text(x + 14 + i * 118, 222, 110, 40, m[1], 'prg-teile-mitte prg-teile-umbruch')));
      n.push(...gruppe(x, 280, 492, 120, 'Geschwindigkeit')); ['Schnecke', 'Heinz', 'Dackel', 'Rakete'].forEach((t, i) => n.push(knopf(x + 14 + i * 118, 312, 110, 56, t, `tempo:${i}`, { cls: st.tempo === i ? 'prg-teile-gedrueckt' : '' })));
    } else if (st.teil === 'sprache') {
      n.push(...gruppe(x, 78, 492, 300, 'Sprache der Menüs')); SPRACHE.forEach((l, i) => n.push(zeile(x + 14, 106 + i * 64, 464, 58, '', `sprache:${l[0]}`, s.sprache === l[0]), text(x + 28, 112 + i * 64, 200, 24, l[1], `prg-teile-fett ${s.sprache === l[0] ? 'prg-teile-weiss' : ''}`), text(x + 28, 136 + i * 64, 420, 24, l[2], s.sprache === l[0] ? 'prg-teile-weiss' : 'prg-teile-grau')));
      n.push(text(x, 392, 490, 24, 'Die Menüs in allen Programmen ändern sich sofort.', 'prg-teile-grau'));
    } else if (st.teil === 'konto') {
      n.push(...gruppe(x, 78, 492, 224, 'Wer sitzt am Computer?')); KOPF.forEach((k, i) => n.push(zeile(x + 14, 104 + i * 37, 464, 35, k[1], `name:${k[0]}`, s.benutzer === k[1])));
      n.push(haken(x + 10, 314, 470, 40, 'Kennwort verlangen (Kennwort: 1234)', st.kennwort, 'kennwort'), haken(x + 10, 358, 470, 40, 'Gastzugang für Nachbar Krause', st.gast, 'gast'), text(x + 10, 410, 470, 24, `Angemeldet: ${s.benutzer}`, 'prg-teile-fett'));
    } else {
      n.push(text(x, 80, 490, 24, 'Installierte Programme, die keiner mehr braucht:'));
      const l = [...SOFT.filter((p) => !(st.fort || []).includes(p[0])), ...s.programme.map((p) => [`neu-${p}`, p])].slice(0, 7);
      l.forEach((p, i) => n.push(box(x, 110 + i * 52, 492, 48, 'prg-bank-zeile'), text(x + 14, 123 + i * 52, 330, 24, p[1]), knopf(x + 360, 115 + i * 52, 122, 38, 'Entfernen', `fort:${p[0]}`)));
      if (!l.length) n.push(text(x, 130, 480, 24, 'Alles weg. Der Computer ist jetzt sehr schnell.', 'prg-teile-grau'));
    }
    n.push(...status(W, H, [[`Benutzer: ${s.benutzer}`, 220], [st.auf === 'maulwurf' ? 'Auflösung: Maulwurf' : st.auf === 'adler' ? 'Auflösung: Adler' : 'Bereit']]));
    return n;
  },
  act(st, a, os) {
    const p = a.split(':'), was = p[0], x = p.slice(1).join(':'), s = os.sys;
    if (was === 'teil') st.teil = TEILE.some((t) => t[0] === x) ? x : 'anzeige';
    else if (was === 'tapete') { if (!HINTERGRUENDE[x] && x !== 'foto:zwerg') return; s.wallpaper = x; os.flag(`hintergrund:${x}`); os.flag('hintergrund:neu'); os.log(x === 'foto:zwerg' ? 'Gartenzwerg Eugen als Hintergrundbild eingestellt. Er schaut jetzt immer zu.' : `Hintergrundbild „${HINTERGRUENDE[x].name}“ eingestellt.${{ wurst: ' Heinz hat jetzt Hunger.', karo: ' Fast einen Teller draufgestellt.', rose: ' Der Bildschirm verschwindet jetzt in der Wand.' }[x] || ''}`); }
    else if (was === 'auf') { if (st.auf === x) return; st.auf = x; os.flag(`auf:${x}`); os.log({ maulwurf: 'Auflösung für Maulwürfe eingestellt. Ein Buchstabe pro Bildschirm.', adler: 'Auflösung für Adler eingestellt. Die Lesebrille ist jetzt überfordert.', normal: 'Auflösung wieder normal eingestellt.' }[x] || 'Auflösung verstellt.'); }
    else if (was === 'laut') {
      const v = Number(x) || 0, alt = s.volume; s.volume = v === 0 || v === 100 ? v : Math.max(0, Math.min(100, alt + v)); os.sound('ding');
      if (s.volume === 0) { os.flag('ton:stumm'); if (alt) os.log(wahl(os, ['Ton ganz ausgemacht. Heinz hört ihn sowieso nicht.', 'Lautsprecher stumm gestellt. Selige Ruhe.'])); }
      if (s.volume === 100) { os.flag('ton:voll'); if (alt < 100) os.log(wahl(os, ['Lautstärke auf 100 Prozent gedreht. Krause klopft an die Wand.', 'Lautstärke auf Vollgas. Dackel Waldi hat das Haus verlassen.'])); }
    } else if (was === 'piep' && PIEP.some((q) => q[0] === x)) { st.piep = x; os.flag(`piep:${x}`); os.log({ ding: 'Fehlerton wieder auf „Ding“ gestellt.', muh: 'Bei Fehlern macht der Computer jetzt „Muh“.', gerda: 'Bei Fehlern ruft der Computer jetzt „HEINZ!“ mit Gerdas Stimme.', orgel: 'Bei Fehlern spielt der Computer jetzt Kirchenorgel.' }[x]); }
    else if (was === 'jahr') {
      if (x === '1974') { st.jahr = -28; os.flag('uhr:1974'); os.log('Computer auf das Jahr 1974 gestellt. Heinz ist wieder 36 und Krause noch nett.'); }
      else { st.jahr = Math.max(-60, Math.min(60, st.jahr + (Number(x) || 0))); if (st.jahr) os.flag('uhr:jahr'); os.log(st.jahr ? `Das Jahr auf ${2002 + st.jahr} gestellt. ${st.jahr > 0 ? 'Die Milch ist jetzt abgelaufen.' : 'Die Rente ist damit weg.'}` : 'Das Jahr wieder richtig eingestellt.'); }
      s.uhr = st.jahr || st.stunde ? 'falsch' : 'richtig';
    } else if (was === 'stunde') { st.stunde = Math.max(-12, Math.min(12, st.stunde + (Number(x) || 0))); s.uhr = st.jahr || st.stunde ? 'falsch' : 'richtig'; os.flag('uhr:verstellt'); os.log(`Computeruhr eine Stunde ${Number(x) > 0 ? 'vorgestellt. Es gibt jetzt früher Mittag.' : 'zurückgestellt. Noch mal Mittagsschlaf.'}`); }
    else if (was === 'sommer') { st.sommer = !st.sommer; os.flag('uhr:sommer'); os.log(st.sommer ? 'Sommerzeit eingeschaltet. Draußen schneit es trotzdem.' : 'Die Sommerzeit abgeschafft. Zumindest bei Heinz.'); }
    else if (was === 'maus') { const m = MAUS.find((q) => q[0] === x); if (!m) return; s.maus = x; os.flag(`maus:${x}`); os.log(m[2]); }
    else if (was === 'tempo') { st.tempo = +x || 0; os.flag(`tempo:${st.tempo}`); os.log(`Mausgeschwindigkeit auf „${['Schnecke', 'Heinz', 'Dackel', 'Rakete'][st.tempo] || 'Heinz'}“ gestellt.`); }
    else if (was === 'sprache' && SPRACHLOG[x]) { s.sprache = x; os.flag(`sprache:${x}`); os.log(SPRACHLOG[x]); if (x === 'latein') os.notify('Pfarrer Huber', 'Bene, Heinz. Bene.'); }
    else if (was === 'name') { const k = KOPF.find((q) => q[0] === x); if (!k) return; s.benutzer = k[1]; os.flag(`name:${x}`); os.log(x === 'krause' ? 'Benutzerkonto auf „K. Krause“ umbenannt. Heinz sucht jetzt seinen eigenen Computer.' : `Benutzerkonto heißt jetzt „${k[1]}“.`); }
    else if (was === 'kennwort') { st.kennwort = !st.kennwort; os.flag(st.kennwort ? 'konto:kennwort' : 'konto:offen'); os.log(st.kennwort ? 'Kennwort „1234“ eingerichtet und auf einen Zettel am Bildschirm geschrieben.' : 'Kennwort abgeschafft. Es stand ja eh am Bildschirm.'); }
    else if (was === 'gast') { st.gast = !st.gast; os.flag(st.gast ? 'konto:gast' : 'konto:gastweg'); os.log(st.gast ? 'Nachbar Krause einen Gastzugang zum eigenen Computer eingerichtet.' : 'Nachbar Krause den Gastzugang wieder entzogen.'); if (st.gast) os.notify('Nachbar Krause', 'Danke. Ich habe deine Ordner schon sortiert.'); }
    else if (was === 'fort') {
      if (x.startsWith('neu-')) { const i = s.programme.indexOf(x.slice(4)); if (i < 0) return; const [q] = s.programme.splice(i, 1); os.flag('soft:weg'); os.log(`„${q}“ wieder deinstalliert.`); return; }
      const q = SOFT.find((e) => e[0] === x); if (!q || (st.fort || []).includes(x)) return;
      st.fort = [...(st.fort || []), x]; os.sound('trash'); os.flag('soft:weg'); if (x === 'viren') { s.schutz = false; os.flag('viren:aus'); }
      os.log({ viren: 'Virenwächter über die Systemsteuerung entfernt. Es gab keine Gegenwehr.', drucktreiber: 'Druckertreiber entfernt. Der Drucker druckt seitdem besser.', rouladen: 'Rouladenrechner Pro entfernt. Gerda rechnet wieder im Kopf.' }[x]);
    } else if (was === 'werk') { Object.assign(s, { wallpaper: 'wiese', volume: 40, sprache: 'deutsch', maus: 'normal', benutzer: 'Heinz', uhr: 'richtig' }); Object.assign(st, { jahr: 0, stunde: 0, auf: 'normal', piep: 'ding' }); os.flag('system:werk'); os.log('Alle Einstellungen zurückgesetzt. Monika wäre stolz.'); }
  },
  missions: [
    { id: 'system-latein', text: 'Stell Opas Computer auf Latein um.', level: 1, done: 'sprache:latein' },
    { id: 'system-voll', text: 'Dreh die Lautstärke auf 100 Prozent.', level: 1, done: 'ton:voll' },
    { id: 'system-stumm', text: 'Mach den Ton komplett stumm.', level: 1, done: 'ton:stumm' },
    { id: 'system-1974', text: 'Stell den Computer auf das Jahr 1974.', level: 1, done: 'uhr:1974' },
    { id: 'system-wurst', text: 'Verwandle den Mauszeiger in eine Wurst.', level: 1, done: 'maus:wurst' },
    { id: 'system-krause', text: 'Benenne Opas Benutzerkonto in „K. Krause“ um.', level: 1, done: 'name:krause' },
    { id: 'system-gast', seite: 'boese', text: 'Richte Nachbar Krause einen Gastzugang ein.', level: 1, done: 'konto:gast' },
    { id: 'system-werk', seite: 'gut', text: 'Setz alle Einstellungen zurück, wie Monika es wollte.', level: 1, done: 'system:werk' },
  ],
});
