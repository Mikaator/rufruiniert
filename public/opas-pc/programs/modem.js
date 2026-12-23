// Einwahl ins Internet: wählen, pfeifen, verbinden. Setzt os.sys.online.
import { programm, box, text, knopf, feld, status, gruppe, balken, haken, bild, meldung } from './_teile.js';
import { wahl } from './_welt.js';

const W = 480, H = 400;
const SCHRITT = ['Wähle 0 19 12 …', 'Piiiiep krrrrr düdelüdüü …', 'Handschlag mit dem Internet …', 'Kennwort „waldi1938“ wird geprüft …'];
const GERAET = (an) => `<svg viewBox="0 0 130 70"><path d="M8 26h114v34H8z" fill="#d9d4c3" stroke="#6d6858" stroke-width="2"/><path d="M8 26l12-12h90l12 12z" fill="#efeadb" stroke="#6d6858" stroke-width="2"/><path d="M14 60v5h12v-5M104 60v5h12v-5" fill="#555"/><g stroke="#444">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${28 + i * 15}" cy="43" r="5" fill="${an > i ? ['#ff4b3a', '#ffd23a', '#46e05a', '#46e05a', '#46e05a'][i] : '#5b2f2a'}"/>`).join('')}</g><path d="M100 36h14v12h-14z" fill="#333"/><path d="M122 44q8 0 8 16" fill="none" stroke="#333" stroke-width="3"/></svg>`;
const BILDER = [0, 1, 2, 3, 5].map(GERAET);

export default programm({
  id: 'modem', title: 'Ins Internet einwählen', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M4 26h40v14H4z" fill="#ddd8c6" stroke="#5d5848" stroke-width="2"/><circle cx="11" cy="33" r="2.500" fill="#f44"/><circle cx="19" cy="33" r="2.500" fill="#fc3"/><circle cx="27" cy="33" r="2.500" fill="#4d5"/><path d="M8 12q16-12 32 0l-4 7-7-3v-4q-5-2-10 0v4l-7 3z" fill="#4a6fae" stroke="#1f3760" stroke-width="2"/></svg>',
  info: 'Das Modem hat Jonas eingebaut. Während der Einwahl bitte nicht telefonieren, Gerda!',
  init: () => ({ phase: -1, dauer: 0, lautsprecher: true, turbo: false }),
  oeffne(st, arg) { if (arg === 'sofort' && st.phase === -1) st.phase = 0; },
  menue: (st, os) => ({ Datei: [['Einwählen', 'waehlen', os.sys.online || st.phase >= 0], ['Trennen', 'trennen', !os.sys.online], ['Schließen', 'ende']], Extras: [['Modem streicheln', 'streicheln']], Hilfe: [['Info über das Modem', 'info']] }),
  view(st, os) {
    const an = os.sys.online, waehlt = !an && st.phase >= 0;
    const n = [bild(16, 40, 170, 92, BILDER[an ? 4 : waehlt ? Math.min(3, st.phase) : 0]), text(200, 44, 270, 28, an ? 'Verbunden!' : waehlt ? 'Verbindung läuft an …' : 'Nicht verbunden', `prg-modem-titel ${an ? 'prg-teile-gruen' : ''}`), text(200, 76, 270, 24, an ? `Seit ${st.dauer} Sek., 1,2 Cent/Minute` : waehlt ? SCHRITT[Math.min(3, st.phase)] : 'Leitung frei. Gerda strickt.'), text(200, 102, 270, 24, an ? 'Telefon ist besetzt!' : '')];
    n.push(balken(16, 140, W - 32, 24, an ? 1 : waehlt ? (st.phase + 1) / 5 : 0));
    n.push(...gruppe(16, 172, W - 32, 126, 'Anmeldung'), text(30, 198, 110, 24, 'Benutzer:'), feld(140, 194, 300, 30, 'opa_heinz_1938'), text(30, 232, 110, 24, 'Kennwort:'), feld(140, 228, 300, 30, '•••••••••'), haken(30, 262, 200, 30, 'Modem piepst laut', st.lautsprecher, 'laut'), haken(240, 262, 200, 30, 'Turbo (56 kBit)', st.turbo, 'turbo'));
    n.push(knopf(16, 308, 220, 52, waehlt ? 'Wählt …' : 'Einwählen', 'waehlen', { off: an || waehlt, cls: 'prg-teile-haupt' }), knopf(244, 308, 220, 52, waehlt ? 'Abbrechen' : 'Trennen', 'trennen', { off: !an && !waehlt }));
    n.push(...status(W, H, [[an ? 'Online' : 'Offline', 120], [an ? 'Gerda kann nicht telefonieren' : 'Telefonleitung frei']]));
    return n;
  },
  act(st, a, os) {
    if (a === 'waehlen') { if (os.sys.online || st.phase >= 0) return; st.phase = 0; os.sound('modem'); os.flag('modem:waehlt'); }
    else if (a === 'trennen') {
      if (os.sys.online) { os.sys.online = false; st.phase = -1; st.dauer = 0; os.flag('modem:getrennt'); os.sound('error'); os.log(wahl(os, ['Internetverbindung getrennt. Gerda konnte endlich ihre Schwester anrufen.', 'Internet ausgemacht, um Strom zu sparen.', 'Das Internet ordentlich zugemacht.'])); }
      else if (st.phase >= 0) { st.phase = -1; os.flag('modem:abbruch'); os.log('Die Einwahl mitten im Piepsen abgebrochen.'); }
    } else if (a === 'laut') { st.lautsprecher = !st.lautsprecher; os.log(st.lautsprecher ? 'Das Modem darf wieder laut piepsen.' : 'Dem Modem das Piepsen verboten.'); }
    else if (a === 'turbo') { st.turbo = !st.turbo; if (st.turbo) { os.flag('modem:turbo'); os.log('Beim Internet den Turbo eingeschaltet. Es ist jetzt warm.'); } }
    else if (a === 'streicheln') { os.flag('modem:streicheln'); os.log(wahl(os, ['Dem Modem gut zugeredet.', 'Das Modem gestreichelt. Es hat zurückgepiepst.'])); meldung(os, 'Modem', 'Piep.'); }
  },
  tick(st, os) {
    if (os.sys.online) {
      st.phase = -1; st.dauer++;
      if (st.dauer > 15 && os.rand() < 0.025) { os.sys.online = false; st.dauer = 0; os.log('Oma Gerda hat den Hörer abgenommen. Internet weg.'); os.notify('Oma Gerda', 'Heinz, was piepst da so in der Leitung?'); os.flag('modem:gerda'); os.sound('error'); }
      return;
    }
    if (st.phase < 0) return;
    if (st.phase === 0) os.sound('modem');
    st.phase += st.turbo ? 2 : 1;
    if (st.phase >= 4) { st.phase = -1; st.dauer = 0; os.sys.online = true; os.flag('modem:online'); os.sound('tada'); os.log(wahl(os, ['Ins Internet eingewählt. Das Telefon ist jetzt für Stunden besetzt.', 'Heinz ist drin. Im Internet.', 'Mit dem Internet verbunden, nach lautem Pfeifen.'])); }
  },
  missions: [
    { id: 'modem-an', text: 'Bring Opa ins Internet.', level: 1, done: 'modem:online' },
    { id: 'modem-aus', seite: 'gut', text: 'Trenn die Internetverbindung, damit Gerda telefonieren kann.', level: 2, done: 'modem:getrennt' },
    { id: 'modem-streicheln', text: 'Streichle das Modem.', level: 1, done: 'modem:streicheln' },
  ],
});
