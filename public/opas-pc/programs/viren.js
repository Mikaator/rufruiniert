// Virenwächter: prüfen, reinigen, Quarantäne, abschalten, löschen. Virus liegt in os.sys.virus.
import { programm, box, text, knopf, bild, status, gruppe, balken, haken, reiter, meldung, rollliste } from './_teile.js';
import { wahl, zahle } from './_welt.js';

const W = 640, H = 480;
const SCHILD = (f, z) => `<svg viewBox="0 0 100 110"><path d="M50 4l42 14q2 60-42 88Q6 78 8 18z" fill="${f}" stroke="#2c3a2c" stroke-width="3"/><path d="M50 12l34 12q1 48-34 72z" fill="#fff" opacity=".18"/>${z}</svg>`;
const GUT = SCHILD('#43a047', '<path d="M28 54l16 18 28-36" fill="none" stroke="#fff" stroke-width="10"/>'), SCHLECHT = SCHILD('#d32f2f', '<path d="M32 36l36 36M68 36L32 72" stroke="#fff" stroke-width="10"/>'), AUS = SCHILD('#8f8f8f', '<path d="M36 34h10v40H36zM55 34h10v40H55z" fill="#fff"/>');
const FUND = ['Katzen-Wurm „Miau.exe“', 'Trojanischer Dackel', 'Socken-Virus Typ B'];
const PFAD = ['C:\\Opa\\Rezepte\\Rouladen_geheim', 'C:\\Opa\\Kegeln\\Kasse_FINAL2', 'C:\\Opa\\Krause\\Hecke_1998.bild', 'C:\\Fenster\\System\\NICHT_LÖSCHEN', 'C:\\Opa\\Musik\\Gerda_schnarcht', 'C:\\Opa\\Neuer Ordner (14)', 'D:\\Keks im Laufwerk'];

export default programm({
  id: 'viren', title: 'Virenwächter Hubertus', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M24 3l18 6q1 26-18 37Q5 35 6 9z" fill="#3f9b46" stroke="#1d4d22" stroke-width="2"/><path d="M14 23l8 9 13-18" fill="none" stroke="#fff" stroke-width="5"/></svg>',
  info: 'Virenwächter Hubertus. Virenliste vom 3. März 1999. Bitte bald erneuern.',
  init: () => ({ seite: 'status', scan: -1, funde: 0, liste: 0, quarantaene: ['Lustige_Karte.exe', 'Bildschirmschoner_Aquarium'], geloescht: false }),
  menue: (st, os) => ({ Datei: [['Jetzt prüfen', 'pruefen'], ['Schließen', 'ende']], Extras: [['Schutz ausschalten', 'aus', !os.sys.schutz], ['Virenwächter löschen', 'weg']], Hilfe: [['Info über Hubertus', 'info']] }),
  view(st, os) {
    const v = !!os.sys.virus, an = os.sys.schutz;
    const n = [];
    [['status', 'Schutz'], ['quar', 'Quarantäne'], ['liste', 'Virenliste']].forEach(([k, t], i) => n.push(reiter(8 + i * 140, 36, 136, 36, t, st.seite === k, `seite:${k}`)));
    n.push(box(8, 71, W - 16, H - 107, 'prg-teile-karte'));
    if (st.geloescht) n.push(text(40, 180, 560, 40, 'Der Virenwächter wurde gelöscht.', 'prg-teile-gross'), text(40, 226, 560, 26, 'Hubertus wohnt hier nicht mehr. Viren freuen sich.'), knopf(40, 270, 280, 50, 'Neu installieren', 'neu', { cls: 'prg-teile-haupt' }));
    else if (st.seite === 'status') {
      n.push(bild(28, 90, 130, 144, v ? SCHLECHT : an ? GUT : AUS), text(180, 92, 440, 34, v ? 'ACHTUNG! Virus gefunden!' : an ? 'Ihr PC ist geschützt' : 'Schutz ist AUS', `prg-teile-gross ${v || !an ? 'prg-teile-rot' : 'prg-teile-gruen'}`), text(180, 132, 440, 24, v ? 'Eine Katze hat die Kontrolle übernommen.' : an ? 'Hubertus passt auf. Er schläft nie.' : 'Hubertus darf gerade nicht arbeiten.'), text(180, 158, 440, 24, `Virenliste: ${st.liste ? 'frisch, von heute' : '1.384 Tage alt'}`));
      n.push(haken(180, 194, 380, 36, 'Hubertus passt auf (Dauerschutz)', an, an ? 'aus' : 'an'));
      n.push(...gruppe(24, 246, W - 48, 100, 'Prüfung'), balken(40, 272, W - 80, 26, st.scan < 0 ? 0 : st.scan / PFAD.length), text(40, 306, W - 80, 24, st.scan < 0 ? (st.funde ? `Letzte Prüfung: ${st.funde} Fund(e)` : 'Noch nie geprüft') : `Prüfe ${PFAD[Math.min(st.scan, PFAD.length - 1)]}`));
      n.push(knopf(24, 360, 190, 56, st.scan < 0 ? 'Jetzt prüfen' : 'Abbrechen', st.scan < 0 ? 'pruefen' : 'stopp', { cls: 'prg-teile-haupt' }), knopf(224, 360, 190, 56, 'Virus entfernen', 'reinigen', { off: !v }), knopf(424, 360, 192, 56, 'Wächter löschen', 'weg'));
    } else if (st.seite === 'quar') {
      n.push(text(28, 84, 580, 24, 'Hier sitzen gefährliche Dateien hinter Gittern:', 'prg-teile-fett'));
      n.push(...rollliste(st, 'q', 24, 114, W - 48, 232, 44, st.quarantaene, (q, x, y, w, h, i) => [box(x, y, w, h, 'prg-bank-zeile'), text(x + 12, y + 11, 330, 24, q), knopf(x + 370, y + 4, 100, 36, 'Freilassen', `frei:${i}`), knopf(x + 476, y + 4, 90, 36, 'Löschen', `tot:${i}`)]));
      if (!st.quarantaene.length) n.push(text(44, 130, 400, 24, 'Alle Zellen leer.', 'prg-teile-grau'));
      n.push(knopf(24, 360, 280, 56, 'Amnestie: alle freilassen', 'amnestie', { off: !st.quarantaene.length }));
    } else {
      n.push(text(28, 90, 580, 26, `Bekannte Viren: ${st.liste ? 41873 + st.liste : 212}`, 'prg-teile-fett'), text(28, 122, 580, 24, st.liste ? 'Die Liste ist aktuell.' : 'Die Liste kennt nur Viren von 1999. Und Schnupfen.'));
      n.push(...FUND.map((f, i) => text(44, 160 + i * 30, 540, 24, `• ${f}`)), text(44, 250, 540, 24, '• Schnupfen (harmlos)'));
      n.push(knopf(24, 300, 280, 56, 'Liste aus dem Netz holen', 'update'), knopf(320, 300, 296, 56, 'Vollversion kaufen (59 €)', 'kaufen'));
    }
    n.push(...status(W, H, [[st.geloescht ? 'Kein Schutz' : an ? 'Schutz aktiv' : 'Schutz aus', 160], [v ? '1 aktive Bedrohung' : 'Keine Bedrohung bekannt']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':');
    const befall = (satz) => { if (!os.sys.virus) { os.sys.virus = true; os.flag('virus:da'); } os.sound('error'); os.log(satz); };
    if (was === 'seite') { st.seite = ['status', 'quar', 'liste'].includes(x) ? x : 'status'; return; }
    if (was === 'neu') { st.geloescht = false; os.sys.schutz = true; os.flag('viren:neu'); os.log('Virenwächter neu installiert. Hubertus tut so, als wäre nichts gewesen.'); return; }
    if (st.geloescht) return;
    if (was === 'pruefen') { if (st.scan >= 0) return; st.scan = 0; st.seite = 'status'; os.flag('viren:pruefung'); }
    else if (was === 'stopp') { st.scan = -1; os.log('Virenprüfung abgebrochen, weil sie so ernst geguckt hat.'); }
    else if (was === 'an') { os.sys.schutz = true; os.flag('viren:an'); os.log('Virenschutz eingeschaltet. Hubertus salutiert.'); }
    else if (was === 'aus') { if (!os.sys.schutz) return; os.sys.schutz = false; os.flag('viren:aus'); os.log(wahl(os, ['Virenschutz ausgeschaltet, weil er „so gemeckert“ hat.', 'Virenschutz ausgeschaltet, um Strom zu sparen.'])); }
    else if (was === 'weg') meldung(os, 'Virenwächter', 'Hubertus wirklich löschen? Er hat vier Jahre treu gedient.', 'warn', [{ label: 'Löschen', action: 'wegja' }, { label: 'Behalten', action: 'nix' }]);
    else if (was === 'wegja') { st.geloescht = true; st.scan = -1; os.sys.schutz = false; os.sound('trash'); os.flag('viren:weg'); os.log(wahl(os, ['Virenschutz gelöscht.', 'Virenschutz gelöscht. Hubertus hat vier Jahre treu gedient.', 'Virenschutz gelöscht, wegen Platz.'])); }
    else if (was === 'reinigen') { if (!os.sys.virus) return; os.sys.virus = false; st.funde = 0; os.sound('tada'); os.flag('virus:weg'); os.log(wahl(os, ['Virus entfernt. Der Computer miaut nicht mehr.', 'Den Virus rausgeworfen. Persönlich.'])); }
    else if (was === 'frei') { const q = st.quarantaene[+x]; if (!q) return; st.quarantaene.splice(+x, 1); os.flag('viren:frei'); befall(`„${q}“ aus der Quarantäne freigelassen, wegen guter Führung.`); }
    else if (was === 'tot') { const q = st.quarantaene[+x]; if (!q) return; st.quarantaene.splice(+x, 1); os.sound('trash'); os.flag('viren:tot'); os.log(`„${q}“ in der Quarantäne gelöscht.`); }
    else if (was === 'amnestie') { if (!st.quarantaene.length) return; st.quarantaene = []; os.flag('viren:frei'); os.flag('viren:amnestie'); befall('Große Amnestie: alle Viren aus der Quarantäne freigelassen.'); }
    else if (was === 'update') { if (!os.sys.online) return meldung(os, 'Virenwächter', 'Die Liste kommt aus dem Internet. Das ist aber aus.', 'warn', [{ label: 'Einwählen', action: 'netz:an' }, { label: 'Abbrechen', action: 'nix' }]); st.liste++; os.flag('viren:update'); os.sound('ding'); os.log('Virenliste erneuert. Hubertus kennt jetzt 41.874 Viren und einen Schnupfen.'); }
    else if (was === 'kaufen') { zahle(os, 59); os.flag('viren:gekauft'); os.log('Virenwächter-Vollversion für 59 Euro gekauft. Sie bellt jetzt auch.'); meldung(os, 'Danke!', 'Danke! Hubertus bellt ab sofort bei Gefahr.'); }
  },
  tick(st, os) {
    if (st.scan < 0) return;
    st.scan++;
    if (st.scan < PFAD.length) return;
    st.scan = -1; st.funde = os.sys.virus ? 1 : 0; os.flag('viren:geprueft');
    if (os.sys.virus) { os.sound('error'); os.log(`Virenprüfung: ${wahl(os, FUND)} gefunden.`); meldung(os, 'Virenwächter', 'Virus gefunden! Soll Hubertus zubeißen?', 'error', [{ label: 'Virus entfernen', action: 'reinigen' }, { label: 'Er tut doch nichts', action: 'behalten' }]); }
    else { os.sound('ding'); os.log('Computer auf Viren geprüft. Nur einen Keks im Laufwerk gefunden.'); }
  },
  missions: [
    { id: 'viren-loeschen', seite: 'boese', text: 'Lösche den Virenschutz.', level: 1, done: 'viren:weg' },
    { id: 'viren-frei', seite: 'boese', text: 'Lass einen Virus aus der Quarantäne frei.', level: 1, done: 'viren:frei' },
    { id: 'viren-reinigen', seite: 'gut', text: 'Befreie Opas PC von einem Virus. Notfalls erst einen reinlassen.', level: 3, done: 'virus:weg' },
    { id: 'viren-pruefung', seite: 'gut', text: 'Lass eine Virenprüfung ganz durchlaufen.', level: 2, done: 'viren:geprueft' },
  ],
});
