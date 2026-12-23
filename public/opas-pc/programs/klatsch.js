// Klatschfunk: Nachrichten und Bildtelefon mit Kontaktliste. Braucht Internet.
import { programm, box, text, knopf, bild, status, knoten, zeile, meldung, gruppe } from './_teile.js';
import { FOTOS, SYMBOL } from './_bilder.js';
import { LEUTE, wahl, netzDa } from './_welt.js';

const W = 760, H = 550;
const WER = ['gerda', 'jonas', 'pfarrer', 'krause', 'moni', 'arzt', 'kegel'];
const LAGE = { gerda: 'in der Küche', jonas: 'zockt gerade', pfarrer: 'betet, bitte leise', krause: 'beobachtet', moni: 'in Besprechung', arzt: 'operiert', kegel: '34 Leute online' };
const SPRUCH = ['Hallo? Hört mich jemand?', 'Wie macht man das aus?', 'Ich hab dich lieb.', 'Wo ist meine Brille?', ':-)  :-)  :-)', 'Deine Hecke ist schief.'];
const ANT = {
  gerda: ['Heinz, ich bin NEBENAN.', 'Die Brille hast du auf.', 'Ich dich auch. Bring den Müll raus.', 'Tipp nicht so laut.'], jonas: ['opa das ist ein chat', 'lol opa', 'opa du bist auf großbuchstaben', 'hab dich auch lieb opa'],
  pfarrer: ['Amen, Heinz.', 'Der Herr hört dich. Ich lese es nur.', 'Suchet, so werdet ihr finden. Auch die Brille.'], krause: ['Ich habe eine Wasserwaage hier.', 'Das wird protokolliert.', 'WER HAT DIR DIESE NUMMER GEGEBEN?'],
  moni: ['Papa, ich arbeite.', 'Papa, das sehen hier gerade alle auf der Leinwand.', 'Oben rechts ist das X, Papa.'], arzt: ['Kommen Sie Donnerstag.', 'Tief einatmen, Computer ausmachen.'], kegel: ['Wer ist das?', 'Heinz! Bier steht kalt!', 'An alle: Wer hat Heinz’ Brille?'],
};
const KOPF = {
  gerda: ['#f1c7a6', '<path d="M47 52q-4-36 33-36t33 36q-8-17-33-17T47 52z" fill="#d9d9de"/><circle cx="80" cy="14" r="11" fill="#d9d9de"/>', '#7a4f9b'], jonas: ['#f4cda9', '<path d="M46 52q0-36 36-34 34 2 32 32-10-14-34-16-20 2-34 18z" fill="#a8662c"/>', '#d8412f'],
  pfarrer: ['#efc09c', '<path d="M46 56q-2-14 6-22v18zM114 56q2-14-6-22v18z" fill="#8f8f8f"/>', '#1c1c22'], krause: ['#eab892', '<path d="M44 40q36-26 72 0l4 5H40z" fill="#5a6b3a"/><path d="M62 74q18-10 36 0-18 8-36 0z" fill="#5a5048"/>', '#6d7c4a'],
  moni: ['#f3c9a8', '<path d="M42 84q-8-68 38-68t38 68l-12-4q4-32-10-42-22 8-32 0-14 12-10 42z" fill="#7a3a1e"/>', '#2f7f86'], arzt: ['#edc3a0', '<path d="M46 50q0-34 34-32t34 32q-6-16-34-18-26 2-34 18z" fill="#3a3a3a"/><circle cx="80" cy="26" r="9" fill="#dfe6ea" stroke="#777" stroke-width="2"/>', '#ffffff'],
  kegel: ['#f0bb96', '<path d="M48 40h64l-6-32H54z" fill="#9fb0ba" stroke="#5f6f78" stroke-width="2"/><path d="M46 40h68v6H46z" fill="#7f919c"/>', '#2f5fb3'],
};
const szene = (w, laune) => { const [haut, haar, hemd] = KOPF[w]; return `<svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice"><rect width="160" height="120" fill="#c9bfa4"/><path d="M0 0h160v70H0z" fill="#dcd3b8"/><path d="M8 10h34v30H8z" fill="#a9d5ef" stroke="#8a6c49" stroke-width="3"/><path d="M36 120q4-32 44-32t44 32z" fill="${hemd}" stroke="#333"/>${`<circle cx="80" cy="58" r="30" fill="${haut}"/>`}${haar}<circle cx="69" cy="56" r="3.500"/><circle cx="91" cy="56" r="3.500"/>${laune === 'sauer' ? '<path d="M60 46l14 5M100 46l-14 5M68 76q12-9 24 0" stroke="#222" stroke-width="3" fill="none"/>' : laune === 'froh' ? '<path d="M66 68q14 16 28 0z" fill="#7d2620" stroke="#222" stroke-width="2"/>' : '<path d="M70 73h20" stroke="#222" stroke-width="3"/>'}</svg>`; };
const SZENE = Object.fromEntries(WER.map((w) => [w, { ruhig: szene(w, 'ruhig'), froh: szene(w, 'froh'), sauer: szene(w, 'sauer') }]));
const TUN = [['winken', 'Winken', 'gewunken', 'froh'], ['zunge', 'Zunge raus', 'die Zunge rausgestreckt', 'sauer'], ['nase', 'Nase zeigen', 'fünf Minuten lang nur die Nase gezeigt', 'ruhig'], ['fuss', 'Fuß zeigen', 'den Fuß in die Kamera gehalten', 'sauer']];

export default programm({
  id: 'klatsch', title: 'Klatschfunk', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M4 8h28v20H18l-8 8v-8H4z" fill="#8fd05a" stroke="#3c6b1a" stroke-width="2"/><path d="M20 20h24v16h-4v8l-8-8H20z" fill="#ffd23a" stroke="#8a6a08" stroke-width="2"/><circle cx="27" cy="28" r="2"/><circle cx="32" cy="28" r="2"/><circle cx="37" cy="28" r="2"/></svg>',
  info: 'Klatschfunk mit Bildtelefon. Die Kamera zeigt meistens die Decke.',
  init: (rand) => ({ mit: WER[Math.floor(rand() * 3)], chat: {}, ruf: null, laune: 'ruhig', dauer: 0, mikro: true, offen: false, status: 'da', gesperrt: [] }),
  oeffne(st, arg) { if (WER.includes(arg)) st.mit = arg; },
  menue: (st) => ({ Datei: [['Bildtelefon anrufen', 'anruf'], ['Abmelden', 'ende']], Extras: [['Status: Bin da', 'status:da'], ['Status: Bin weg', 'status:weg'], ['Status: Verstorben', 'status:tot'], [st.gesperrt.includes(st.mit) ? 'Kontakt entsperren' : 'Kontakt sperren', 'sperren']], Hilfe: [['Info über Klatschfunk', 'info']] }),
  view(st, os) {
    const da = os.sys.online, n = [box(0, 30, 212, H - 58, 'prg-klatsch-liste'), text(12, 38, 190, 24, 'Heinz', 'prg-teile-fett'), text(12, 62, 196, 22, { da: '(Bin da)', weg: '(Bin weg)', tot: '(Verstorben)' }[st.status], 'prg-teile-grau')];
    WER.forEach((w, i) => { const an = st.mit === w, y = 92 + i * 60; n.push(knoten('row', 6, y, 200, 56, { text: '', on: an, action: `mit:${w}`, cls: `prg-teile-zeile prg-klatsch-kontakt${an ? ' prg-teile-an' : ''}` }), bild(12, y + 6, 44, 44, SZENE[w].ruhig), text(62, y + 7, 140, 22, LEUTE[w].name, an ? 'prg-teile-weiss prg-teile-fett' : 'prg-teile-fett'), text(62, y + 29, 142, 22, st.gesperrt.includes(w) ? 'GESPERRT' : da ? LAGE[w] : 'offline', an ? 'prg-teile-weiss' : 'prg-teile-grau')); });
    const x = 220, b = W - x - 8, p = LEUTE[st.mit];
    if (st.ruf) {
      n.push(box(x, 36, b, 330, 'prg-klatsch-schirm'));
      const wer = st.ruf.wer;
      if (st.ruf.lage === 'klingelt') n.push(text(x, 170, b, 40, `Es klingelt bei ${LEUTE[wer].name} …`, 'prg-klatsch-klingel'), knopf(x + 176, 240, 180, 50, 'Auflegen', 'auflegen'));
      else {
        n.push(bild(x + 8, 44, b - 16, 314, SZENE[wer][st.laune], null, 'prg-klatsch-video'), bild(x + b - 150, 246, 134, 104, st.offen ? KLAPPE : FOTOS.daumen, null, 'prg-klatsch-selbst'), text(x + 18, 50, 300, 26, `${LEUTE[wer].name}, ${st.dauer} Sek.`, 'prg-klatsch-name'));
        TUN.forEach((t, i) => n.push(knopf(x + i * 133, 374, 129, 46, t[1], `tun:${t[0]}`)));
        n.push(knopf(x, 426, 172, 46, st.mikro ? 'Mikro ausschalten' : 'Mikro einschalten', 'mikro'), knopf(x + 178, 426, 172, 46, st.offen ? 'Kamera auf' : 'Kamera zuhalten', 'kamera'), knopf(x + 356, 426, 172, 46, 'AUFLEGEN', 'auflegen', { cls: 'prg-klatsch-rot' }));
        n.push(text(x, 480, b, 28, st.mikro ? 'Man hört: Fernseher, Dackel, Heinz.' : 'Mikro aus. Heinz redet trotzdem weiter.', 'prg-teile-grau'));
      }
    } else {
      n.push(box(x, 36, b, 40, 'prg-klatsch-kopf'), text(x + 10, 44, 300, 26, `Gespräch mit ${p.name}`, 'prg-teile-fett'), knopf(x + b - 190, 38, 186, 36, 'Bildtelefon', 'anruf'));
      n.push(box(x, 78, b, 252, 'prg-klatsch-verlauf'));
      const c = st.chat[st.mit] || [];
      if (!c.length) n.push(text(x + 14, 92, b - 28, 24, `Noch nichts geschrieben. ${p.name} wartet nicht.`, 'prg-teile-grau'));
      c.slice(-8).forEach((z, i) => n.push(text(x + 12, 84 + i * 30, b - 24, 28, `${z[0] ? p.name : 'Heinz'}: ${z[1]}`, z[0] ? 'prg-klatsch-er' : 'prg-klatsch-ich')));
      n.push(text(x + 2, 334, 300, 22, 'Nachricht schreiben:', 'prg-teile-fett'));
      SPRUCH.forEach((s, i) => n.push(knopf(x + (i % 2) * 268, 358 + Math.floor(i / 2) * 42, 262, 38, s, `sag:${i}`)));
      n.push(knopf(x, 484, 262, 34, 'Allen „Hallo“ schreiben', 'alle'), knopf(x + 268, 484, 262, 34, st.gesperrt.includes(st.mit) ? 'Entsperren' : 'Sperren', 'sperren'));
    }
    n.push(...status(W, H, [[da ? 'Angemeldet als opa_heinz_1938' : 'Nicht angemeldet', 260], [da ? (st.ruf ? 'Bildtelefon läuft' : '7 Kontakte') : 'Erst ins Internet einwählen']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':'), p = LEUTE[st.mit];
    const schreib = (w, er, t) => { const c = st.chat[w] || (st.chat[w] = []); c.push([er ? 1 : 0, t]); st.chat[w] = c.slice(-9); };
    if (was === 'mit' && WER.includes(x)) { st.mit = x; return; }
    if (was === 'auflegen') { if (!st.ruf) return; const w = st.ruf.wer, sprach = st.ruf.lage === 'da'; st.ruf = null; os.flag('ruf:aus'); os.sound('error'); os.log(sprach ? `Bei ${dem(w)} mitten im Satz aufgelegt, nach ${st.dauer} Sekunden.` : `Bei ${dem(w)} angeklingelt und schnell aufgelegt.`); return; }
    if (was === 'antwort') { if (!os.sys.online || st.gesperrt.includes(x) || !ANT[x]) return; const t = wahl(os, ANT[x]); schreib(x, 1, t); os.sound('ding'); os.flag('klatsch:antwort'); os.log(`${LEUTE[x].name} schreibt zurück: „${t}“`); return; }
    if (was === 'abgehoben') { if (!st.ruf || st.ruf.lage !== 'klingelt' || !os.sys.online) return; st.ruf.lage = 'da'; st.dauer = 0; st.laune = 'froh'; st.mikro = true; os.flag('ruf:da'); os.flag(`ruf:${st.ruf.wer}`); os.log(`Mit ${dem(st.ruf.wer)} bildtelefoniert. ${wahl(os, ['Zu sehen war nur die Zimmerdecke.', 'Zu sehen war ein Daumen.', 'Heinz im Unterhemd.', 'Beide riefen drei Minuten „HALLO?“.'])}`); return; }
    if (was !== 'status' && was !== 'sperren' && !netzDa(os, 'Klatschfunk')) return;
    if (was === 'sag' && SPRUCH[+x]) {
      if (st.gesperrt.includes(st.mit)) return meldung(os, 'Klatschfunk', `${p.name} ist gesperrt. Von Heinz selbst.`, 'warn');
      schreib(st.mit, 0, SPRUCH[+x]); os.sound('click'); os.flag('klatsch:text'); os.flag(`klatsch:${st.mit}:${x}`); if (+x === 1 || +x === 3) os.flag(`klatsch:sag:${x}`);
      os.log(`${p.name} geschrieben: „${SPRUCH[+x]}“`); os.later(3 + Math.floor(os.rand() * 4), `antwort:${st.mit}`);
    } else if (was === 'alle') { WER.forEach((w) => schreib(w, 0, 'Hallo')); os.flag('klatsch:alle'); os.log('Allen Kontakten „Hallo“ geschrieben. Niemand weiß, warum.'); os.later(3, `antwort:${wahl(os, WER)}`); os.later(6, `antwort:${wahl(os, WER)}`); }
    else if (was === 'anruf') { if (st.ruf) return; if (st.gesperrt.includes(st.mit)) return meldung(os, 'Klatschfunk', `${p.name} ist gesperrt.`, 'warn'); st.ruf = { wer: st.mit, lage: 'klingelt' }; os.sound('modem'); os.flag('ruf:klingelt'); os.later(3 + Math.floor(os.rand() * 3), 'abgehoben'); }
    else if (was === 'tun' && st.ruf?.lage === 'da') { const t = TUN.find((q) => q[0] === x); if (!t) return; st.laune = t[3]; os.flag(`ruf:${x}`); os.flag(`ruf:${x}:${st.ruf.wer}`); os.log(`Beim Bildtelefon ${dem(st.ruf.wer, true)} ${t[2]}.`); if (x === 'fuss') os.notify(LEUTE[st.ruf.wer].name, wahl(os, ['Heinz. Nimm den Fuß da weg.', 'Ist das ein Fuß?!'])); }
    else if (was === 'mikro' && st.ruf) { st.mikro = !st.mikro; os.flag(st.mikro ? 'ruf:mikroan' : 'ruf:mikroaus'); if (!st.mikro) os.log('Beim Bildtelefon das Mikro ausgeschaltet und weitererzählt.'); }
    else if (was === 'kamera' && st.ruf) { st.offen = !st.offen; os.flag('ruf:kamera'); if (st.offen) os.log('Die Kamera mit einem Bierdeckel zugehalten.'); }
    else if (was === 'status') { st.status = ['da', 'weg', 'tot'].includes(x) ? x : 'da'; os.flag(`status:${st.status}`); os.log({ da: 'Status auf „Bin da“ gestellt.', weg: 'Status auf „Bin weg“ gestellt und sitzen geblieben.', tot: 'Status aus Versehen auf „Verstorben“ gestellt. Es kamen schon zwei Kränze.' }[st.status]); if (st.status === 'tot') os.notify('Tochter Monika', 'PAPA?! Geh SOFORT ans Telefon!'); }
    else if (was === 'sperren') { const i = st.gesperrt.indexOf(st.mit); if (i >= 0) { st.gesperrt.splice(i, 1); os.log(`${p.name} wieder entsperrt. Man ist ja kein Unmensch.`); os.flag('klatsch:entsperrt'); } else { st.gesperrt.push(st.mit); os.flag('klatsch:gesperrt'); os.flag(`klatsch:gesperrt:${st.mit}`); os.log(st.mit === 'gerda' ? 'Gerda im Klatschfunk gesperrt. Sie hat es sofort gemerkt.' : `${p.name} im Klatschfunk gesperrt.`); } }
  },
  tick(st, os) { if (!st.ruf) return; if (!os.sys.online) { st.ruf = null; os.log('Bildtelefon abgerissen, weil das Internet weg war.'); return; } if (st.ruf.lage === 'da') { st.dauer++; if (st.dauer % 9 === 0) st.laune = 'ruhig'; } },
  missions: [
    { id: 'klatsch-fuss', text: 'Zeig jemandem beim Bildtelefon den Fuß.', level: 3, done: 'ruf:fuss' },
    { id: 'klatsch-pfarrer', text: 'Ruf Pfarrer Huber mit dem Bildtelefon an.', level: 2, done: 'ruf:pfarrer' },
    { id: 'klatsch-auflegen', text: 'Leg bei einem Bildtelefon-Gespräch einfach auf.', level: 2, done: 'ruf:aus' },
    { id: 'klatsch-lieb', text: 'Schreib Nachbar Krause im Klatschfunk „Ich hab dich lieb.“', level: 2, done: 'klatsch:krause:2' },
    { id: 'klatsch-tot', seite: 'boese', text: 'Stell Opas Status im Klatschfunk auf „Verstorben“.', level: 2, done: 'status:tot' },
    { id: 'klatsch-sperren', seite: 'boese', text: 'Sperr Oma Gerda im Klatschfunk.', level: 2, done: 'klatsch:gesperrt:gerda' },
  ],
});
// Dativform für Verlaufssätze
function dem(w) { return { gerda: 'Oma Gerda', jonas: 'Enkel Jonas', pfarrer: 'Pfarrer Huber', krause: 'Nachbar Krause', moni: 'Tochter Monika', arzt: 'Dr. Sauer', kegel: 'dem ganzen Kegelverein' }[w]; }
const KLAPPE = '<svg viewBox="0 0 160 120"><rect width="160" height="120" fill="#1b1b1b"/><circle cx="80" cy="60" r="44" fill="#d9b98a" stroke="#8a6a3c" stroke-width="4"/><text x="80" y="67" font-size="19" text-anchor="middle" font-family="Georgia,serif" fill="#7a2a1a">PROST</text></svg>';
