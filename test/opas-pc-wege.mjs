// Klickwege zu allen Aufträgen: für den Nachweis in opas-pc-programme.mjs und die Bots in opas-pc-simulation.mjs.
import { PROGRAMS } from '../public/opas-pc/programs/index.js';
const kopie = (x) => JSON.parse(JSON.stringify(x));

// 'aktion' = Klick im vorderen Fenster, '!Text' = Knopf in der Meldung, '@id' = Programm öffnen, '#n' = n Sekunden warten, Funktion = liefert Schritte
const klickPost = (k, tun) => [(pc) => { const s = pc.st.mail, i = s.post.findIndex((m) => m.k === k), pos = s.roll.ein || 0; const w = []; let z = pos; while (i >= z + 5) { z = Math.min(z + 4, s.post.length - 5); w.push(`roll:ein:${z}`); } return [...w, `lies:${i}`, `tu:${tun}`]; }];
const mailAn = (wer, foto) => ['neu', `an:${wer}`, (pc) => { if (!foto) return []; const f = pc.sys.files.filter((q) => q.typ === 'foto').findIndex((q) => q.id === foto), w = []; let z = 0; while (f >= z + 4) { z += 4; w.push(`roll:anh:${z}`); } return [...w, `anhang:${foto}`]; }, 'senden', '#2'];
const fotoWahl = (id) => (pc) => { const i = pc.sys.files.filter((q) => q.typ === 'foto').findIndex((q) => q.id === id), w = []; let z = 0; while (i > z + 2) { z += 2; w.push(`roll:f:${z}`); } return [...w, `zeig:${i}`]; };
const dateiWahl = (ordner, id) => (pc) => { const l = ordner === 'korb' ? pc.sys.trash : pc.sys.files.filter((f) => f.ordner === ordner); return [...(pc.st.dateien.ordner === ordner ? [] : [`ordner:${ordner}`]), `wahl:${id || l[0].id}`]; };
const minen = (treffer) => (pc) => { const s = pc.st.minen, n = 36; if (treffer) return [`feld:${s.minen[0]}`]; const w = [], probe = kopie(s); for (let i = 0; i < n; i++) if (!probe.minen.includes(i) && !probe.offen.includes(i)) { PROGRAMS.minen.act(probe, `feld:${i}`, { ...pc.os('minen'), log() {}, flag() {}, sound() {} }); w.push(`feld:${i}`); } return w; };
// Kartenspiel: gieriger Spieler, bis ein Ass oben liegt
const assSpiel = (pc) => { const os = { ...pc.os('karten'), log() {}, flag() {}, sound() {} }, s = kopie(pc.st.karten), w = []; for (let i = 0; i < 80 && !s.ablage.some(Boolean); i++) { let ok = false; const zuege = [...(s.offen.length ? ['offen'] : []), ...s.spalten.flatMap((q, j) => (q.auf.length ? [`karte:${j}:${q.auf.length - 1}`, ...(q.zu.length && q.auf.length > 1 ? [`karte:${j}:0`] : [])] : []))]; for (const nurAblage of [true, false]) { for (const z of zuege) { const t = kopie(s); PROGRAMS.karten.act(t, z, os); const ab = t.ablage.some(Boolean); if (nurAblage ? ab : t.zuege > s.zuege && (z === 'offen' || t.spalten.reduce((a, q) => a + q.zu.length, 0) < s.spalten.reduce((a, q) => a + q.zu.length, 0))) { Object.assign(s, t); w.push(z); ok = true; break; } } if (ok) break; } if (!ok) { PROGRAMS.karten.act(s, 'abheben', os); w.push('abheben'); } } return w; };
const DRUCKAUFTRAG = ['test'];
const dauerWahl = (t) => (pc) => [`wahl:${t}`].filter(() => pc.st.kalender.termine.some((q) => q.id === t));

export const WEG = {
  'mail-fuss-pfarrer': mailAn('pfarrer', 'fuss'), 'mail-gerda-krause': mailAn('krause', 'gerda'),
  'mail-kuendigung': ['neu', 'an:arzt', (pc) => Array((3 - pc.st.mail.betreff + 7) % 7).fill('betreff:1'), 'senden', '#2'],
  'mail-kette': [...klickPost('kette', 'kette')], 'mail-kettebruch': [...klickPost('kette', 'kettenein')], 'mail-prinz': [...klickPost('prinz', 'prinzgeld')],
  'mail-virus': [...klickPost('virus', 'virus'), (pc) => (pc.sys.virus ? [] : ['!Trotzdem öffnen'])],
  'mail-alleweg': ['m:Bearbeiten', 'alleweg', '!Alles löschen'], 'mail-retten': ['loeschen', 'korbauf'],
  'mail-schwiegermutter': [...klickPost('gerda', 'mutterja'), '#2'], 'mail-schwiegermutter-nein': [...klickPost('gerda', 'mutternein'), '#2'], 'mail-frikadellen': [...klickPost('kegel', 'frika'), '#2'],
  'netz-gewinn': ['geh:gewinn', 'ab:0', 'ab:1', 'ab:2', 'ab:3'], 'netz-alpaka': ['geh:auktion', 'biet:3'], 'netz-orgel': ['geh:auktion', 'sofort:0'],
  'netz-vase': ['geh:auktion', 'teil:verkaufen', 'verk:0'], 'netz-maeher': ['geh:auktion', 'teil:verkaufen', 'verk:3'], 'netz-fuss': ['geh:suche', 'such:0'], 'netz-heinz': ['geh:suche', 'such:5'],
  'netz-kommentar': ['geh:news', 'komm:1'], 'netz-rouladen': ['geh:koch', 'geheim'], 'netz-schummel': ['geh:kegel', 'gast:2'],
  'netz-leisteweg': ['@install', 'ware:0', 'ok', 'weiter', 'weiter', '#6', '@netz', 'leiste:0'],
  'foto-fuss-hintergrund': [fotoWahl('fuss'), 'hintergrund'], 'foto-bart': [fotoWahl('gerda'), 'verzieren', 'deko:bart'], 'foto-alleweg': ['weg', '!ALLE wegwerfen'], 'foto-retten': ['weg', '!Wegwerfen', 'm:Bearbeiten', 'retten'],
  'foto-daumen': [fotoWahl('daumen'), 'drucken'], 'foto-kopf': ['drehen', 'drehen'], 'foto-gerdaweg': [fotoWahl('gerda'), 'weg', '!Wegwerfen'],
  'klatsch-fuss': ['anruf', '#6', 'tun:fuss'], 'klatsch-pfarrer': ['mit:pfarrer', 'anruf', '#6'], 'klatsch-auflegen': ['anruf', '#6', 'auflegen'], 'klatsch-lieb': ['mit:krause', 'sag:2'],
  'klatsch-tot': ['m:Extras', 'status:tot'], 'klatsch-sperren': ['mit:gerda', 'sperren'],
  'bank-krause': ['seite:ueber', 'an:krause', 'los', '!TAN vom Zettel nehmen'], 'bank-999': ['seite:ueber', 'an:jonas', 'betrag:3', 'los', '!TAN vom Zettel nehmen'], 'bank-pluendern': ['seite:dispo', 'pluendern'], 'bank-sparen': ['seite:dispo', 'sparen'],
  'bank-dispo': ['seite:dispo', 'dispo'], 'bank-dispoweg': ['seite:dispo', 'dispoweg'], 'bank-frieden': ['seite:dauer', 'dauer:3'], 'bank-boot': ['seite:dispo', 'boot'],
  'datei-testament': [dateiWahl('briefe', 'testament'), 'weg'], 'datei-wichtig': [dateiWahl('system', 'kernel'), 'weg', '!Trotzdem löschen'], 'datei-leeren': [dateiWahl('briefe', 'beschwerde'), 'weg', 'ordner:korb', 'leeren', '!Für immer weg'], 'datei-retten': [dateiWahl('briefe', 'beschwerde'), 'weg', dateiWahl('korb'), 'her'],
  'datei-passwort': [dateiWahl('briefe', 'passwort'), 'drucken'], 'datei-gedicht': [dateiWahl('briefe', 'gedicht'), 'auf'], 'datei-name': [dateiWahl('briefe', 'gedicht'), 'name'],
  'musik-schnarchen': ['lied:1'], 'musik-krause': ['laut:100', 'play'], 'musik-aus': ['play', 'stopp'], 'musik-endlos': ['lied:0', 'immer'],
  'brief-liebekrause': ['teil:anrede', 'nimm:0', 'teil:satz1', 'nimm:1', 'post'], 'brief-amt': ['teil:anrede', 'nimm:3', 'post'], 'brief-gerda': ['vorlage:liebe', 'post'], 'brief-tanz': ['tanz'], 'brief-radiweg': ['radiweg'], 'brief-comic': ['schrift:2', 'gross'], 'brief-zerreissen': ['zerreissen'],
  'malen-wurst': ['mal:2:2', 'mal:5:5', 'mal:8:2', 'mal:11:5', 'mal:14:8'], 'malen-schwarz': ['werk:eimer', 'farbe:0', 'mal:8:5'], 'malen-museum': ['mal:8:5', 'museum'], 'malen-gerda': ['m:Extras', 'vorlage:1', 'stempel:bart', 'mal:8:5'], 'malen-wisch': ['mal:8:5', 'wisch'],
  'karten-ass': [assSpiel], 'karten-schummel': ['m:Extras', 'schummel'], 'karten-tisch': ['m:Extras', 'umwerfen'], 'karten-abheben': Array(5).fill('abheben'),
  'minen-bumm': ['feld:40', minen(true)], 'minen-sieg': ['m:Spiel', 'stufe:klein', 'feld:14', minen(false)], 'minen-fahnen': ['modus:fahne', 'feld:0', 'feld:20', 'feld:40', 'feld:60', 'feld:80'],
  'viren-loeschen': ['weg', '!Löschen'], 'viren-frei': ['seite:quar', 'frei:0'], 'viren-reinigen': ['seite:quar', 'frei:0', 'seite:status', 'reinigen'], 'viren-pruefung': ['pruefen', '#8'],
  'modem-an': [(pc) => (pc.sys.online ? ['trennen'] : []), 'waehlen', '#6'], 'modem-aus': [(pc) => (pc.sys.online ? [] : ['waehlen', '#6']), 'trennen'], 'modem-streicheln': ['m:Extras', 'streicheln'],
  'system-latein': ['teil:sprache', 'sprache:latein'], 'system-voll': ['teil:ton', 'laut:100'], 'system-stumm': ['teil:ton', 'laut:0'], 'system-1974': ['teil:uhr', 'jahr:1974'], 'system-wurst': ['teil:maus', 'maus:wurst'], 'system-krause': ['teil:konto', 'name:krause'], 'system-gast': ['teil:konto', 'gast'], 'system-werk': ['m:Datei', 'werk'],
  'kal-hochzeit': [dauerWahl(4), 'weg'], 'kal-wecker': [dauerWahl(4), 'erinnern'], 'kal-schlaf': ['neu', 'anlegen:1'], 'kal-arzt': [dauerWahl(3), 'schieb:1'], 'kal-alles': ['allesweg', '!Alles absagen'],
  'haus-likoer': ['zelle:2:2', 'plus:100'], 'haus-null': ['m:Bearbeiten', 'null', '!Ja, alles null'], 'haus-geheim': ['geheim'], 'haus-streichen': ['zelle:5:0', 'zeileweg'],
  'kegel-krause': ['wer:2', 'raus'], 'kegel-waldi': ['waldi'], 'kegel-kaiser': ['wer:1', 'hoch'], 'kegel-klauen': ['seite:kasse', 'klauen'], 'kegel-freibier': ['seite:kasse', 'freibier'], 'kegel-wurf': ['seite:bahn', 'wurf', 'wurf', 'wurf'],
  'ahnen-adel': ['adel'], 'ahnen-rudi': ['wer:6', 'streichen'], 'ahnen-heinz': ['wer:7', 'streichen'], 'ahnen-krause': ['krause'],
  'druck-99': [...DRUCKAUFTRAG, 'kopien:0'], 'druck-abbruch': [...DRUCKAUFTRAG, 'leeren'], 'druck-stau': [...DRUCKAUFTRAG, 'ziehen'], 'druck-schreien': ['m:Extras', 'schreien'],
  'install-fertig': ['ware:0', 'ok', 'weiter', 'weiter', '#6'], 'install-sauber': ['ware:1', 'ok', 'weiter', 'keine', 'weiter', '#6'], 'install-abbruch': ['ware:2', 'abbruch'], 'install-auswurf': ['m:Datei', 'auswurf'],
  'defrag-format': ['format', '!Ja, weg damit', '!JETZT ERST RECHT'], 'defrag-fertig': ['turbo', 'start', '#8'], 'defrag-chaos': ['chaos'],
  'rechner-null': ['t:7', 't:÷', 't:0', 't:='], 'rechner-gross': ['t:9', 't:00', 't:×', 't:9', 't:='], 'rechner-rouladen': ['m:Extras', 'rouladen'],
};

// Aufträge des Systems. '>art:wert' = Fläche des Betriebssystems, die gibt es nur im echten Fenster 2002.
export const WEG_SYSTEM = {
  'sys-vorlesen': ['lesen'], 'sys-zettelweg': ['weg'], 'sys-hilferuf': ['hilfe'], 'sys-buchstabe': ['t:E', 'los'], 'sys-oma': ['t:O', 't:M', 't:A', 'los'],
  'sys-frueher': ['minus', 'ok'], 'sys-zukunft': ['plus', 'ok'], 'sys-staub': ['puste', 'puste'], 'sys-garantie': ['garantie'],
  'sys-aus': ['>start', '>shutdown', '!Ausschalten'], 'sys-neu': ['>start', '>restart', '!Neu starten'],
  'sys-ordnung': ['>desk', '>ctx:arrange'], 'sys-ordner': ['>desk', '>ctx:folder', '>desk', '>ctx:folder', '>desk', '>ctx:folder'],
};
