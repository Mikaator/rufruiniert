// Ahnenforscher: Stammbaum mit Personen, Berufen, Streichungen und erfundenen Vorfahren.
import { programm, box, text, knopf, bild, status, werkzeuge, gruppe, knoten, meldung } from './_teile.js';
import { wahl, drucke } from './_welt.js';

const W = 800, H = 580;
const START = [['Uropa Egon', '1871', 'Schmied', 0, 0], ['Uroma Trude', '1874', 'hatte die Hosen an', 1, 0], ['Uropa Ferdi', '1869', 'Bienenzüchter', 2, 0], ['Uroma Wilma', '1877', 'Rouladen-Erfinderin', 3, 0], ['Opa Karl', '1902', 'Lokführer', 0.5, 1], ['Oma Frieda', '1905', 'Köchin', 2.5, 1], ['Onkel Rudi', '1931', 'schuldet 40 Mark', 0, 2], ['Heinz', '1938', 'Kassenwart', 1.5, 2], ['Tante Hilde', '1941', 'Kettenbriefe', 3, 2]];
const LINIEN = '<svg viewBox="0 0 580 300"><path d="M62 52v24h140V52M132 76v28M350 52v24h140V52M420 76v28M132 156v24M420 156v24M62 208v-28h430v28M277 180v28" fill="none" stroke="#7a5a30" stroke-width="3"/></svg>';
const BERUF = ['König von Preußen (glaubt Heinz)', 'Seeräuber', 'Erfinder der Bratkartoffel', 'heimlich ein Krause', 'Astronaut (1902)', 'Dackelflüsterer', 'Wunderheiler für Füße'];

export default programm({
  id: 'ahnen', title: 'Ahnenforscher', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M22 46V26L12 16M26 46V26l10-10M24 26V10" stroke="#7a4a25" stroke-width="4" fill="none"/><circle cx="24" cy="10" r="8" fill="#5a9a3a" stroke="#2c5a18" stroke-width="2"/><circle cx="10" cy="17" r="8" fill="#6fae4c" stroke="#2c5a18" stroke-width="2"/><circle cx="38" cy="17" r="8" fill="#6fae4c" stroke="#2c5a18" stroke-width="2"/></svg>',
  info: 'Ahnenforscher. Findet auch Vorfahren, die es nie gab.',
  init: (rand) => ({ leute: START.map((p) => ({ n: p[0], j: p[1], b: p[2], weg: false })), wahl: Math.floor(rand() * 9), adel: false, geforscht: 0, nachbar: false }),
  menue: (st) => ({ Datei: [['Stammbaum drucken', 'drucken'], ['Schließen', 'ende']], Bearbeiten: [['Person streichen', 'streichen'], ['Alle zurückholen', 'zurueck']], Extras: [['Adelstitel verleihen', 'adel'], ['Krause als Verwandten prüfen', 'krause']], Hilfe: [['Info über den Ahnenforscher', 'info']] }),
  view(st, os) {
    const p = st.leute[st.wahl], n = [...werkzeuge(W, 30, [['suchen', 'Forschen', 'forschen'], ['stern', 'Adelstitel', 'adel'], ['loeschen', 'Streichen', 'streichen'], ['retten', 'Zurückholen', 'zurueck'], ['text', 'Verwandt?', 'krause'], ['drucken', 'Drucken', 'drucken']], 106)];
    n.push(box(0, 86, 592, H - 114, 'prg-ahnen-blatt'), text(20, 94, 550, 34, st.adel ? 'Stammbaum derer VON UND ZU HEINZ' : 'Stammbaum der Familie Heinz', 'prg-ahnen-titel'), bild(6, 146, 580, 300, LINIEN));
    st.leute.forEach((q, i) => { const [, , , sx, sy] = START[i], x = 6 + sx * 144 + 4, y = 146 + sy * 104; n.push(knoten('box', x, y, 134, 74, { action: `wer:${i}`, cls: `prg-ahnen-karte${i === st.wahl ? ' prg-ahnen-an' : ''}${q.weg ? ' prg-ahnen-weg' : ''}` }), text(x + 2, y + 6, 130, 24, q.weg ? 'GESTRICHEN' : st.adel ? `${q.n.split(' ').at(-1)} von Heinz` : q.n, 'prg-teile-mitte prg-ahnen-name'), text(x + 2, y + 34, 130, 24, q.weg ? '✝ aus dem Buch' : `* ${q.j}`, 'prg-teile-mitte')); });
    n.push(bild(20, 446, 130, 92, WAPPEN(st.adel)), text(170, 460, 400, 26, st.nachbar ? 'Nebenlinie: K. Krause (Cousin 3. Grades!)' : 'Nebenlinie: keine bekannt', st.nachbar ? 'prg-teile-rot prg-teile-fett' : 'prg-teile-grau'), text(170, 490, 400, 26, st.geforscht ? `${st.geforscht} neue Erkenntnis(se), 0 Beweise` : 'Klicken Sie auf „Forschen“!'));
    n.push(...gruppe(602, 92, 190, 428, 'Person'));
    if (p) { n.push(text(612, 118, 172, 28, p.n, 'prg-teile-fett'), text(612, 146, 172, 24, `geboren ${p.j}`), knoten('text', 612, 174, 172, 76, { text: p.b, cls: 'prg-teile-t prg-teile-umbruch' }), knopf(612, 258, 170, 46, 'Beruf erfinden', 'beruf'), knopf(612, 312, 170, 46, '100 Jahre älter', 'alter'), knopf(612, 366, 170, 46, p.weg ? 'Verzeihen' : 'Enterben', 'streichen'), knopf(612, 420, 170, 46, 'Forschen', 'forschen'), knopf(612, 474, 170, 38, 'Adelstitel', 'adel')); }
    n.push(...status(W, H, [[`${st.leute.filter((q) => !q.weg).length} Personen`, 140], [st.adel ? 'Adel: selbst verliehen' : 'Adel: leider nein', 240], ['Quelle: Tante Hilde, mündlich']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':'), p = st.leute[st.wahl];
    if (was === 'wer') { if (st.leute[+x]) st.wahl = +x; }
    else if (was === 'beruf' && p) { p.b = wahl(os, BERUF.filter((b) => b !== p.b)); os.flag('ahnen:beruf'); os.log(`Im Stammbaum eingetragen: ${p.n} war ${p.b}.`); }
    else if (was === 'alter' && p) { p.j = String(Math.max(-800, Number(p.j) - 100)); os.flag('ahnen:alter'); if (Number(p.j) < 1700) os.flag('ahnen:uralt'); os.log(p.n === 'Heinz' ? `Sein eigenes Geburtsjahr auf ${p.j} geändert. Die Rente müsste jetzt nachgezahlt werden.` : `${p.n} 100 Jahre älter gemacht, geboren jetzt ${p.j}.`); }
    else if (was === 'streichen' && p) { p.weg = !p.weg; os.flag(p.weg ? 'ahnen:weg' : 'ahnen:zurueck'); if (p.weg) os.flag(`ahnen:weg:${st.wahl}`); os.sound(p.weg ? 'trash' : 'ding'); os.log(p.weg ? { 6: 'Onkel Rudi aus dem Stammbaum gestrichen. Er schuldet noch 40 Mark.', 7: 'Sich selbst aus dem Stammbaum gestrichen. Heinz gibt es jetzt nicht mehr.', 8: 'Tante Hilde enterbt, wegen der Kettenbriefe.' }[st.wahl] || `${p.n} aus der Familie gestrichen.` : `${p.n} wieder in die Familie aufgenommen.`); }
    else if (was === 'zurueck') { if (!st.leute.some((q) => q.weg)) return; st.leute.forEach((q) => { q.weg = false; }); os.flag('ahnen:zurueck'); os.log('Alle gestrichenen Verwandten begnadigt. Auch Onkel Rudi.'); }
    else if (was === 'adel') { st.adel = !st.adel; if (st.adel) { os.flag('ahnen:adel'); os.sound('tada'); os.log(wahl(os, ['Sich selbst geadelt. Er heißt jetzt „Heinz von und zu Heinz“.', 'Der Familie einen Adelstitel verliehen. Gerda soll knicksen.'])); os.notify('Oma Gerda', 'Der Herr Graf kann den Müll rausbringen.'); } else os.log('Den Adelstitel zurückgegeben. Schweren Herzens.'); }
    else if (was === 'krause') { st.nachbar = !st.nachbar; if (st.nachbar) { os.flag('ahnen:krause'); os.sound('error'); os.log('Herausgefunden, dass Nachbar Krause ein Cousin dritten Grades ist.'); os.notify('Nachbar Krause', 'Das nimmst du SOFORT zurück.'); } else os.log('Die Verwandtschaft mit Krause wieder aus den Akten entfernt.'); }
    else if (was === 'forschen') { st.geforscht++; os.flag('ahnen:forschen'); os.log(`Ahnenforschung: ${wahl(os, ['Ein Vorfahr hat 1788 eine Hecke angezündet', 'Die Familie stammt vermutlich aus einem anderen Zimmer', 'Uroma Trude hat zweimal denselben Mann geheiratet', 'Ein Urahn war Dackel', 'Uropa Egon hat das Rad erfunden, aber viereckig', 'Der Bowletopf ist seit 1911 in der Familie'])}.`); }
    else if (was === 'drucken') { os.flag('ahnen:druck'); os.log('Den Stammbaum gedruckt, auf 9 Seiten zum Zusammenkleben.'); drucke(os, 'Stammbaum', 9); }
  },
  missions: [
    { id: 'ahnen-adel', text: 'Verleih Opas Familie einen Adelstitel.', level: 1, done: 'ahnen:adel' },
    { id: 'ahnen-rudi', text: 'Streich Onkel Rudi aus dem Stammbaum.', level: 2, done: 'ahnen:weg:6' },
    { id: 'ahnen-heinz', seite: 'boese', text: 'Streich Heinz aus seinem eigenen Stammbaum.', level: 2, done: 'ahnen:weg:7' },
    { id: 'ahnen-krause', text: 'Finde heraus, ob Opa mit Krause verwandt ist.', level: 1, done: 'ahnen:krause' },
  ],
});
const W1 = '<svg viewBox="0 0 130 92"><path d="M35 6h60v40q0 28-30 40Q35 74 35 46z" fill="#c9c2ae" stroke="#7a6a48" stroke-width="3"/><path d="M52 34h26M52 44h26M52 54h18" stroke="#8f8468" stroke-width="3"/></svg>';
const W2 = '<svg viewBox="0 0 130 92"><path d="M45 14l4-12 8 8 8-10 8 10 8-8 4 12z" fill="#f0c33c" stroke="#7a5a10" stroke-width="2"/><path d="M35 16h60v32q0 26-30 40-30-14-30-40z" fill="#2f5fb3" stroke="#f0c33c" stroke-width="4"/><path d="M46 48q6-9 14-6h18q6 2 5 11h-6v-5H60v5h-5v-7q-7 3-9 2z" fill="#f0c33c"/><path d="M50 66q14 9 30-2" stroke="#c9673a" stroke-width="7" stroke-linecap="round" fill="none"/></svg>';
function WAPPEN(adel) { return adel ? W2 : W1; }
