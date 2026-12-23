// Opas Fotoalbum: Fotos liegen als Dateien in os.sys.files. Drehen, verzieren, löschen, drucken, Hintergrund, versenden.
import { programm, box, text, knopf, bild, status, werkzeuge, meldung, knoten } from './_teile.js';
import { FOTOS, FOTO_INFO } from './_bilder.js';
import { fotosVon, wahl, wirfWeg, holZurueck, drucke } from './_welt.js';

const W = 800, H = 580;
const DEKO = {
  bart: ['Schnurrbart', '<svg viewBox="0 0 160 120"><path d="M80 66q-8-9-20-3-9 6-17-1 4 15 20 13 12-1 17-7 5 6 17 7 16 2 20-13-8 7-17 1-12-6-20 3z" fill="#2b1a10"/></svg>'],
  hut: ['Partyhut', '<svg viewBox="0 0 160 120"><path d="M80 0l22 36q-22 9-44 0z" fill="#e23b8a"/><path d="M71 14l19 6M64 26l34 8" stroke="#ffe23a" stroke-width="4"/><circle cx="80" cy="3" r="5" fill="#3ad0ff"/></svg>'],
  brille: ['Sonnenbrille', '<svg viewBox="0 0 160 120"><path d="M50 46h60v4H50z" fill="#111"/><path d="M54 47h24v9q-12 13-24 0zM82 47h24v9q-12 13-24 0z" fill="#111"/><path d="M58 50l8 0-6 6zM86 50l8 0-6 6z" fill="#7ac"/></svg>'],
  herz: ['Herzchen', '<svg viewBox="0 0 160 120"><g fill="#ff3560"><path d="M24 34q-16-13-12-22 5-7 12 0 7-7 12 0 4 9-12 22zM136 40q-16-13-12-22 5-7 12 0 7-7 12 0 4 9-12 22zM30 106q-16-13-12-22 5-7 12 0 7-7 12 0 4 9-12 22zM132 108q-16-13-12-22 5-7 12 0 7-7 12 0 4 9-12 22z"/></g></svg>'],
};

export default programm({
  id: 'fotos', title: 'Opas Fotoalbum', size: [W, H], desktop: true,
  icon: '<svg viewBox="0 0 48 48"><path d="M8 6l34 4-4 32-34-4z" fill="#fff" stroke="#666" stroke-width="2"/><path d="M12 11l26 3-2 20-26-3z" fill="#8ecbe8"/><path d="M10 31l8-10 7 6 4-4 7 11z" fill="#4f9a3f"/><circle cx="32" cy="18" r="3" fill="#ffd94a"/></svg>',
  info: 'Opas Fotoalbum. 11 Bilder in 4 Jahren. Bild 1 bis 46 zeigen alle den Daumen.',
  init: (rand) => ({ wahl: 0, dreh: {}, deko: {}, verziert: false, schau: -1, erste: Math.floor(rand() * 11) }),
  oeffne(st, arg, os) { const i = fotosVon(os.sys).findIndex((f) => f.id === arg); if (i >= 0) st.wahl = i; },
  menue: (st, os) => {
    const leer = !fotosVon(os.sys).length;
    return { Datei: [['Foto drucken', 'drucken', leer], ['Per Post verschicken', 'senden', leer], ['Album schließen', 'ende']], Bearbeiten: [['Drehen', 'drehen', leer], ['Verzierung entfernen', 'pur', leer], ['Foto löschen', 'weg', leer], ['Gelöschte Fotos retten', 'retten', !os.sys.trash.some((f) => f.typ === 'foto')]], Ansicht: [['Diaschau starten', 'schau', leer], ['Als Hintergrund', 'hintergrund', leer]], Hilfe: [['Info über das Album', 'info']] };
  },
  view(st, os) {
    const f = fotosVon(os.sys), leer = !f.length, i = Math.min(st.wahl, f.length - 1), d = f[i];
    const n = [...werkzeuge(W, 30, [['zurueck', 'Vorher', 'vor:-1', leer], ['play', 'Nächstes', 'vor:1', leer], ['drehen', 'Drehen', 'drehen', leer], ['zauber', 'Verzieren', 'verzieren', leer], ['schirm', 'Hintergrund', 'hintergrund', leer], ['drucken', 'Drucken', 'drucken', leer], ['senden', 'Senden', 'senden', leer], ['loeschen', 'Löschen', 'weg', leer]], 98)];
    n.push(box(0, 86, 176, H - 114, 'prg-fotos-streifen'));
    const pos = Math.min(Math.max(0, f.length - 3), Math.max(0, st.roll.f ?? 0));
    n.push(knopf(8, 90, 160, 32, '▲', `roll:f:${Math.max(0, pos - 2)}`, { off: pos === 0 }), knopf(8, H - 64, 160, 32, '▼', `roll:f:${pos + 2}`, { off: pos + 3 >= f.length }));
    f.slice(pos, pos + 3).forEach((g, k) => n.push(bild(18, 128 + k * 128, 140, 104, FOTOS[g.id], `zeig:${pos + k}`, `prg-fotos-klein${pos + k === i ? ' prg-fotos-an' : ''} prg-fotos-d${st.dreh[g.id] || 0}`), text(8, 233 + k * 128, 160, 20, FOTO_INFO[g.id].name, 'prg-teile-weiss prg-teile-mitte')));
    n.push(box(176, 86, W - 176, H - 114, 'prg-fotos-tisch'));
    if (d) {
      const q = ((st.dreh[d.id] || 0) + (os.sys.virus ? 2 : 0)) % 4;
      n.push(box(232, 100, 512, 392, 'prg-fotos-rahmen'), bild(248, 114, 480, 360, FOTOS[d.id], null, `prg-fotos-gross prg-fotos-d${q}`));
      (st.deko[d.id] || []).forEach((k) => n.push(bild(248, 114, 480, 360, DEKO[k][1], null, `prg-fotos-gross prg-fotos-durch prg-fotos-d${q}`)));
      if (st.verziert) { n.push(box(190, 496, 596, 52, 'prg-teile-leiste')); Object.entries(DEKO).forEach(([k, v], j) => n.push(knopf(196 + j * 118, 502, 112, 40, v[0], `deko:${k}`, { cls: st.deko[d.id]?.includes(k) ? 'prg-teile-gedrueckt' : '' }))); n.push(knopf(668, 502, 112, 40, 'Fertig', 'verzieren')); }
      else n.push(text(232, 502, 512, 34, st.schau >= 0 ? `Diaschau läuft: „${FOTO_INFO[d.id].name}“` : `„${FOTO_INFO[d.id].name}“`, 'prg-fotos-titel'));
    } else n.push(text(200, 260, 570, 40, 'Das Album ist leer.', 'prg-fotos-titel'), knopf(360, 310, 250, 48, 'Gelöschte Fotos retten', 'retten', { off: !os.sys.trash.length }));
    n.push(...status(W, H, [[leer ? '0 Fotos' : `Foto ${i + 1} von ${f.length}`, 150], [d ? d.name : 'nichts da', 230], [os.sys.virus ? 'Bilder stehen Kopf. Seltsam.' : 'Mein Album, bitte nicht knicken']]));
    return n;
  },
  act(st, a, os) {
    const [was, x] = a.split(':');
    const f = fotosVon(os.sys);
    if (was === 'retten') { const g = os.sys.trash.filter((t) => t.typ === 'foto'); if (!g.length) return meldung(os, 'Fotoalbum', 'Im Papierkorb liegen keine Fotos.'); g.forEach((t) => holZurueck(os, t.id)); os.flag('foto:gerettet'); os.sound('ding'); os.log(g.length === 1 ? `${FOTO_INFO[g[0].id]?.log || 'Foto'} aus dem Papierkorb gerettet.` : `${g.length} Fotos aus dem Papierkorb gerettet.`); return; }
    if (!f.length) return;
    st.wahl = Math.max(0, Math.min(st.wahl, f.length - 1));
    const d = f[st.wahl], name = FOTO_INFO[d.id].log;
    if (was === 'vor') { st.wahl = (st.wahl + Number(x) + f.length) % f.length; st.schau = -1; st.roll.f = Math.max(0, Math.min(f.length - 3, st.wahl - 1)); }
    else if (was === 'zeig' && f[+x]) { st.wahl = +x; st.schau = -1; os.flag(`foto:zeig:${f[+x].id}`); }
    else if (was === 'drehen') { const v = ((st.dreh[d.id] || 0) + 1) % 4; st.dreh[d.id] = v; os.flag('foto:gedreht'); if (v === 2) { os.flag('foto:kopf'); os.log(`${name} auf den Kopf gestellt. Heinz hat dazu den Kopf schief gehalten.`); } }
    else if (was === 'verzieren') st.verziert = !st.verziert;
    else if (was === 'deko' && DEKO[x]) {
      const l = st.deko[d.id] || (st.deko[d.id] = []); const j = l.indexOf(x);
      if (j >= 0) l.splice(j, 1);
      else { l.push(x); os.flag(`foto:deko:${x}`); os.flag(`foto:${x}:${d.id}`); os.log(x === 'bart' && d.id === 'gerda' ? 'Gerda auf dem Gartenfoto einen Schnurrbart gemalt.' : `${name} mit ${{ bart: 'Schnurrbart', hut: 'Partyhut', brille: 'Sonnenbrille', herz: 'Herzchen' }[x]} verschönert.`); }
    } else if (was === 'pur') { st.deko[d.id] = []; st.dreh[d.id] = 0; }
    else if (was === 'hintergrund') { os.sys.wallpaper = `foto:${d.id}`; os.flag(`hintergrund:foto:${d.id}`); os.flag('hintergrund:neu'); os.log(wahl(os, [`${name} als Bildschirmhintergrund eingestellt.`, `${name} ist jetzt überall auf dem Bildschirm.`])); }
    else if (was === 'drucken') { os.log(`${name} in den Drucker geschickt.`); os.flag(`foto:gedruckt:${d.id}`); drucke(os, FOTO_INFO[d.id].name, d.id === 'fuss' ? 4 : 2, d.id); }
    else if (was === 'senden') { os.flag('foto:versenden'); os.open('mail', `foto:${d.id}`); }
    else if (was === 'weg') meldung(os, 'Foto löschen', `„${FOTO_INFO[d.id].name}“ wirklich wegwerfen?`, 'ask', [{ label: 'Wegwerfen', action: `wegja:${d.id}` }, { label: 'Behalten', action: 'nix' }, { label: 'ALLE wegwerfen', action: 'alleweg' }]);
    else if (was === 'wegja') { if (!wirfWeg(os, x)) return; os.flag('foto:weg'); os.flag(`foto:weg:${x}`); st.wahl = Math.max(0, st.wahl - (st.wahl >= f.length - 1 ? 1 : 0)); os.log(`${FOTO_INFO[x].log} ${wahl(os, ['gelöscht', 'in den Papierkorb geworfen', 'weggeworfen und es sofort bereut'])}.`); if (x === 'gerda') os.notify('Oma Gerda', 'Danke. Auf dem Bild sah ich furchtbar aus.'); }
    else if (was === 'alleweg') { f.forEach((g) => wirfWeg(os, g.id)); os.flag('foto:alleweg'); os.flag('foto:weg'); os.log(`Das komplette Fotoalbum gelöscht, ${f.length} Bilder. Sogar den Daumen.`); os.notify('Tochter Monika', 'Papa? Wo sind die Bilder von Jonas?'); }
    else if (was === 'schau') { st.schau = 0; os.flag('foto:schau'); os.log('Diaschau gestartet und Gerda aufs Sofa gerufen.'); }
  },
  tick(st, os) {
    if (st.schau < 0) return;
    const z = fotosVon(os.sys).length; if (!z) { st.schau = -1; return; }
    st.schau++;
    if (st.schau % 3 === 0) { st.wahl = (st.wahl + 1) % z; st.roll.f = Math.max(0, Math.min(z - 3, st.wahl - 1)); }
    if (st.schau > 32) st.schau = -1;
  },
  missions: [
    { id: 'foto-fuss-hintergrund', text: 'Mach das Fußfoto zum Bildschirmhintergrund.', level: 2, done: 'hintergrund:foto:fuss' },
    { id: 'foto-bart', text: 'Verpass Gerda auf dem Gartenfoto einen Schnurrbart.', level: 2, done: 'foto:bart:gerda' },
    { id: 'foto-alleweg', seite: 'boese', text: 'Lösche das ganze Fotoalbum.', level: 2, done: 'foto:alleweg' },
    { id: 'foto-retten', seite: 'gut', text: 'Rette gelöschte Fotos zurück ins Album.', level: 3, done: 'foto:gerettet' },
    { id: 'foto-daumen', text: 'Druck das Foto mit Opas Daumen (Bild 47).', level: 2, done: 'foto:gedruckt:daumen' },
    { id: 'foto-kopf', text: 'Stell ein Foto auf den Kopf.', level: 1, done: 'foto:kopf' },
    { id: 'foto-gerdaweg', seite: 'boese', text: 'Lösche das Foto von Gerda im Garten.', level: 2, done: 'weg:gerda' },
  ],
});
