// Alle Zeichnungen der Programme: Opas Fotos, Werkzeugsymbole, Hintergründe. Alles selbst gezeichnet, nur feste Texte.
const foto = (inhalt) => `<svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${inhalt}</svg>`;

export const FOTOS = {
  fuss: foto(`<rect width="160" height="120" fill="#7a9a5a"/><path d="M0 88h160v32H0z" fill="#b98a56"/><path d="M0 98h160M0 109h160" stroke="#99703f" stroke-width="2"/>
<path d="M52 0h42l-2 48c0 14 34 22 40 38 3 10-4 16-14 16H62c-12 0-14-10-13-22z" fill="#eebf9d" stroke="#b67f5c" stroke-width="2"/>
<path d="M52 0h42v20H52z" fill="#5b6b86"/><path d="M52 12h42M52 18h42" stroke="#8fa0bd" stroke-width="2"/>
<g fill="#f3cdb0" stroke="#b67f5c" stroke-width="2"><circle cx="131" cy="89" r="10"/><circle cx="118" cy="97" r="7"/><circle cx="105" cy="99" r="6"/><circle cx="94" cy="100" r="5.5"/><circle cx="84" cy="101" r="5"/></g>
<path d="M127 84q7-3 10 3l-3 5q-7 0-7-8z" fill="#f7e7a0" stroke="#b67f5c"/><path d="M66 42q8 6 18 2M70 56q6 5 14 3" fill="none" stroke="#cf9a78" stroke-width="2"/><circle cx="75" cy="72" r="6" fill="#e58d7c"/><circle cx="75" cy="72" r="2.5" fill="#fff4d8"/>`),
  gerda: foto(`<rect width="160" height="120" fill="#a9d5ef"/><circle cx="136" cy="20" r="11" fill="#ffe27a"/><path d="M0 70q40-16 80-4t80-6v60H0z" fill="#6fae4c"/>
<g fill="#e0564f"><circle cx="16" cy="88" r="5"/><circle cx="34" cy="100" r="5"/><circle cx="140" cy="92" r="5"/><circle cx="126" cy="106" r="5"/></g><g fill="#ffd64d"><circle cx="16" cy="88" r="2"/><circle cx="34" cy="100" r="2"/><circle cx="140" cy="92" r="2"/><circle cx="126" cy="106" r="2"/></g>
<path d="M50 120q0-38 30-38t30 38z" fill="#7a4f9b"/><path d="M64 120l4-32h24l4 32z" fill="#f4f0e6"/><g fill="#d97a9b"><circle cx="74" cy="100" r="2"/><circle cx="86" cy="106" r="2"/><circle cx="78" cy="113" r="2"/></g>
<circle cx="80" cy="54" r="21" fill="#f1c7a6"/><path d="M57 54q-4-30 23-30t23 30q-5-13-13-15-14 5-27 1-4 5-6 14z" fill="#d9d9de"/><circle cx="80" cy="23" r="9" fill="#d9d9de"/>
<g fill="none" stroke="#5a4a3a" stroke-width="2"><circle cx="72" cy="54" r="6"/><circle cx="89" cy="54" r="6"/><path d="M78 54h5M73 65q8 7 15 0"/></g><circle cx="72" cy="54" r="2"/><circle cx="89" cy="54" r="2"/><circle cx="65" cy="62" r="3" fill="#ec9f90"/><circle cx="96" cy="62" r="3" fill="#ec9f90"/>`),
  enkel: foto(`<rect width="160" height="120" fill="#e9d9a8"/><path d="M0 0h160v26H0z" fill="#c9854d"/><path d="M14 0v26M40 0v26M66 0v26M92 0v26M118 0v26M144 0v26" stroke="#a96a38" stroke-width="2"/>
<path d="M44 120q2-32 36-32t36 32z" fill="#d8412f"/><path d="M46 108h68M44 116h72" stroke="#fff" stroke-width="4"/><circle cx="80" cy="60" r="28" fill="#f4cda9"/><path d="M50 58q-2-36 32-34 30 2 27 32-8-16-20-17-20 2-39 19z" fill="#a8662c"/>
<path d="M52 40l-10-6 14-4z" fill="#a8662c"/><circle cx="70" cy="58" r="3"/><circle cx="92" cy="58" r="3"/><path d="M66 70h30q-3 14-15 14t-15-14z" fill="#7d2620"/><path d="M69 70h8v5h-8zM86 70h8v5h-8z" fill="#fff"/><g fill="#c98a5e"><circle cx="62" cy="66" r="1.5"/><circle cx="66" cy="69" r="1.5"/><circle cx="98" cy="66" r="1.5"/></g>`),
  kegeln: foto(`<rect width="160" height="120" fill="#59402d"/><path d="M46 28h68l34 92H12z" fill="#e2b877"/><path d="M58 28l-20 92M70 28l-10 92M90 28l10 92M102 28l20 92" stroke="#c39552" stroke-width="2"/><path d="M36 10h88v20H36z" fill="#2d2019"/>
<g fill="#fffaf0" stroke="#8f8672"><path d="M60 40q-4-9 0-16h5q4 7 0 16zM77 44q-4-10 0-18h6q4 8 0 18zM95 40q-4-9 0-16h5q4 7 0 16z"/></g><g stroke="#d63c30" stroke-width="2"><path d="M60 28h5M77 31h6M95 28h5"/></g>
<circle cx="76" cy="92" r="17" fill="#26375f"/><circle cx="70" cy="85" r="5" fill="#5f76ad"/><circle cx="80" cy="88" r="2" fill="#111a30"/><circle cx="84" cy="94" r="2" fill="#111a30"/><circle cx="77" cy="96" r="2" fill="#111a30"/><path d="M118 96h16v18h-16z" fill="#f0c33c"/><path d="M116 90h20v8h-20z" fill="#fff"/><path d="M134 100h7v9h-7" fill="none" stroke="#f0c33c" stroke-width="3"/>`),
  hund: foto(`<rect width="160" height="120" fill="#c9b38f"/><path d="M0 82h160v38H0z" fill="#9b3f3b"/><path d="M0 88h160M0 114h160" stroke="#e2bd62" stroke-width="3"/><ellipse cx="86" cy="78" rx="52" ry="18" fill="#8a4f24"/><path d="M46 88h9v17h-9zM60 91h9v14h-9zM112 90h9v15h-9zM125 86h9v19h-9z" fill="#74401b"/><path d="M134 70q18-6 18-22" fill="none" stroke="#8a4f24" stroke-width="6" stroke-linecap="round"/>
<circle cx="40" cy="58" r="20" fill="#9c5c2c"/><ellipse cx="22" cy="65" rx="15" ry="9" fill="#b9793f"/><ellipse cx="10" cy="62" rx="5" ry="4" fill="#20140c"/><path d="M46 42q18 4 14 34-14 2-18-16z" fill="#6d3a17"/><circle cx="33" cy="52" r="3.5"/><circle cx="34" cy="51" r="1" fill="#fff"/><path d="M16 73q4 14 10 1z" fill="#e8717a"/><path d="M42 78q8 3 14-3" stroke="#2c62b8" stroke-width="5" fill="none"/>`),
  zwerg: foto(`<rect width="160" height="120" fill="#9bcfe6"/><path d="M0 74h160v46H0z" fill="#5d9e3f"/><g stroke="#3f7a28" stroke-width="2"><path d="M12 84v-8M18 86l3-9M146 90v-9M138 96l-4-8M30 110v-9M126 112v-8"/></g><path d="M62 118l-3-36h42l-3 36z" fill="#2f5fb3"/><path d="M58 92h44v7H58z" fill="#3a2a1c"/><path d="M75 91h10v9H75z" fill="#f1c63c"/>
<circle cx="80" cy="62" r="17" fill="#f0c09a"/><path d="M62 64q18 12 36 0 2 30-18 36-20-6-18-36z" fill="#fbfbf7"/><path d="M58 54q6-40 26-44 14 10 18 44-22-9-44 0z" fill="#d23a2c"/><circle cx="73" cy="60" r="2.5"/><circle cx="87" cy="60" r="2.5"/><circle cx="80" cy="66" r="5" fill="#e4917a"/><path d="M106 118V62" stroke="#7a5430" stroke-width="4"/><path d="M98 62h17l-2-16h-13z" fill="#9aa3ab"/>`),
  urlaub: foto(`<rect width="160" height="120" fill="#8ecbe8"/><circle cx="28" cy="24" r="13" fill="#ffe680"/><path d="M0 52h160v26H0z" fill="#3a86b7"/><path d="M8 60q8-5 16 0t16 0M70 66q8-5 16 0t16 0M120 58q8-5 16 0" stroke="#cfeaf6" stroke-width="2" fill="none"/><path d="M0 76q80-8 160 2v42H0z" fill="#efd79f"/>
<path d="M96 108V58h46v50z" fill="#fff"/><path d="M96 58h12v50H96zM119 58h12v50h-12z" fill="#d94a3d"/><path d="M92 60q26-24 54 0z" fill="#d94a3d"/><path d="M104 86h30v22h-30z" fill="#7a4a25"/><circle cx="118" cy="80" r="9" fill="#efbf9b"/><path d="M109 78q9-14 18 0z" fill="#f3ead0"/><path d="M108 90h20v14h-20z" fill="#4d8fd0"/><path d="M40 52l8-22 8 22z" fill="#fff"/><path d="M34 52h30l-6 8H40z" fill="#7a3a25"/><path d="M62 20q5-5 9 0 4-5 9 0M78 34q4-4 7 0 3-4 7 0" fill="none" stroke="#42596a" stroke-width="2"/>`),
  auto: foto(`<rect width="160" height="120" fill="#b9d6e2"/><path d="M0 40h42v50H0z" fill="#d8b28a"/><path d="M-4 42l24-22 26 22z" fill="#a5472f"/><path d="M0 84h160v36H0z" fill="#8b8d90"/><path d="M70 104h20M110 104h20M30 104h20" stroke="#eee" stroke-width="3"/><path d="M24 88V70l14-4 16-22h62l16 24 8 4v16z" fill="#8a6a2e"/><path d="M60 50h20v16H48zM86 50h26l10 16H86z" fill="#d7ecf4"/><path d="M24 76h116" stroke="#6d5120" stroke-width="3"/><circle cx="52" cy="90" r="11" fill="#222"/><circle cx="52" cy="90" r="5" fill="#bbb"/><circle cx="114" cy="90" r="11" fill="#222"/><circle cx="114" cy="90" r="5" fill="#bbb"/><path d="M24 72h7v7h-7z" fill="#ffe98a"/><path d="M58 40h52v-5H58z" fill="#5d4a20"/><path d="M66 22h34v13H66z" fill="#b25d3a"/><path d="M83 22v13" stroke="#7d3b20" stroke-width="2"/>`),
  torte: foto(`<rect width="160" height="120" fill="#f3e2e6"/><path d="M0 86h160v34H0z" fill="#d6485c"/><path d="M0 86h160v34H0z" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="10 10"/><ellipse cx="80" cy="96" rx="62" ry="13" fill="#fdfdfd" stroke="#b9c4d2"/><path d="M34 46v44q46 16 92 0V46z" fill="#4a281a"/><path d="M34 60q46 14 92 0v8q-46 14-92 0zM34 76q46 14 92 0v6q-46 14-92 0z" fill="#fff6ea"/><ellipse cx="80" cy="46" rx="46" ry="14" fill="#fff9f0"/><g fill="#fff"><circle cx="46" cy="42" r="7"/><circle cx="64" cy="36" r="7"/><circle cx="96" cy="36" r="7"/><circle cx="114" cy="42" r="7"/><circle cx="80" cy="52" r="7"/></g><g fill="#c9182f"><circle cx="46" cy="36" r="5"/><circle cx="64" cy="30" r="5"/><circle cx="96" cy="30" r="5"/><circle cx="114" cy="36" r="5"/><circle cx="80" cy="46" r="5"/></g><g fill="#5a3322"><path d="M72 41l6-3v3zM88 44l7-2-2 4zM58 48l7 1-4 2z"/></g>`),
  daumen: foto(`<rect width="160" height="120" fill="#7f9db0"/><path d="M0 80h160v40H0z" fill="#8aa267"/><circle cx="34" cy="60" r="10" fill="#d6b092"/><path d="M20 100q0-28 14-28t14 28z" fill="#66749a"/><path d="M68 120Q50 40 96 14q40-18 72 10v96z" fill="#eaa98a"/><path d="M84 110Q72 50 104 26" stroke="#d88b6d" stroke-width="4" fill="none"/><path d="M106 60q2-34 34-36 22 0 26 14v40q-34 14-60-18z" fill="#f6d3c0" stroke="#d88b6d" stroke-width="2"/><path d="M118 100q20 10 42 2" stroke="#d88b6d" stroke-width="3" fill="none"/>`),
  krause: foto(`<rect width="160" height="120" fill="#bcdcec"/><path d="M98 22h56v60H98z" fill="#eee0bf"/><path d="M92 24l34-22 34 22z" fill="#8e4a35"/><path d="M112 36h26v24h-26z" fill="#cde6f2" stroke="#8a6c49" stroke-width="3"/><circle cx="125" cy="48" r="8" fill="#efbf9d"/><path d="M118 45h14" stroke="#5b4636" stroke-width="3"/><path d="M120 53q5-4 10 0" stroke="#7a3a2a" stroke-width="2" fill="none"/><path d="M0 60q10-14 22-6 8-14 22-5 10-12 22 0 12-10 22 2 12-8 20 4 14-8 24 2 12-8 28 4v60H0z" fill="#3f7d35"/><g fill="#57994a"><circle cx="18" cy="76" r="8"/><circle cx="52" cy="70" r="8"/><circle cx="88" cy="80" r="8"/><circle cx="126" cy="78" r="8"/><circle cx="148" cy="94" r="8"/><circle cx="34" cy="100" r="8"/><circle cx="104" cy="104" r="8"/></g><path d="M66 120V84h14v36z" fill="#2c5a26"/>`),
};

// Reihenfolge und Beschriftung. log = Form für Verlaufssätze ("Fußfoto an Pfarrer Huber gesendet.")
export const FOTO_INFO = {
  fuss: { datei: 'fuss_fuer_arzt.bld', name: 'Mein Fuß', log: 'Fußfoto' },
  gerda: { datei: 'gerda_garten.bld', name: 'Gerda, Garten', log: 'Foto von Gerda im Garten' },
  enkel: { datei: 'jonas_zahn.bld', name: 'Zahnlücke', log: 'Foto von Jonas ohne Zahn' },
  kegeln: { datei: 'kegelabend.bld', name: 'Kegelabend', log: 'Foto vom Kegelabend' },
  hund: { datei: 'waldi.bld', name: 'Waldi', log: 'Foto von Dackel Waldi' },
  zwerg: { datei: 'zwerg_eugen.bld', name: 'Zwerg Eugen', log: 'Foto von Gartenzwerg Eugen' },
  urlaub: { datei: 'ostsee_1998.bld', name: 'Ostsee 1998', log: 'Strandfoto von 1998' },
  auto: { datei: 'der_kombi.bld', name: 'Der Kombi', log: 'Foto vom Kombi' },
  torte: { datei: 'torte.bld', name: 'Die Torte', log: 'Tortenfoto' },
  daumen: { datei: 'bild_0047.bld', name: 'Bild 47', log: 'Foto von Opas Daumen' },
  krause: { datei: 'beweis_hecke.bld', name: 'Beweis Hecke', log: 'Beweisfoto von Krauses Hecke' },
};

const s = (inhalt) => `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${inhalt}</svg>`;
export const SYMBOL = {
  neu: s(`<path d="M5 2h10l4 4v16H5z" fill="#fff" stroke="#456"/><path d="M15 2v4h4" fill="#cde" stroke="#456"/><path d="M8 10h8M8 13h8M8 16h5" stroke="#89a"/>`),
  brief: s(`<path d="M2 5h20v14H2z" fill="#fff8dc" stroke="#765"/><path d="M2 5l10 8 10-8" fill="none" stroke="#765"/>`),
  senden: s(`<path d="M1 7h14v11H1z" fill="#fff8dc" stroke="#765"/><path d="M1 7l7 6 7-6" fill="none" stroke="#765"/><path d="M14 11h4V7l6 6-6 6v-4h-4z" fill="#3a9a3a" stroke="#1d5c1d"/>`),
  loeschen: s(`<path d="M5 5l14 14M19 5L5 19" stroke="#c62020" stroke-width="4" stroke-linecap="round"/>`),
  korb: s(`<path d="M5 7h14l-2 15H7z" fill="#d8dee4" stroke="#567"/><path d="M4 4h16v3H4zM9 2h6v2H9z" fill="#aab6c0" stroke="#567"/><path d="M9 10l1 9M12 10v9M15 10l-1 9" stroke="#567"/>`),
  drucken: s(`<path d="M6 2h12v7H6z" fill="#fff" stroke="#456"/><path d="M2 9h20v9H2z" fill="#cfd3d6" stroke="#456"/><path d="M6 15h12v7H6z" fill="#fff" stroke="#456"/><circle cx="19" cy="12" r="1.3" fill="#2a2"/>`),
  speichern: s(`<path d="M2 2h18l2 2v18H2z" fill="#3a5fa8" stroke="#1c3260"/><path d="M6 2h11v8H6z" fill="#e8eef8"/><path d="M13 3h3v6h-3z" fill="#3a5fa8"/><path d="M5 13h14v9H5z" fill="#fff"/><path d="M7 16h10M7 19h10" stroke="#89a"/>`),
  zurueck: s(`<circle cx="12" cy="12" r="10.5" fill="#3f9b46" stroke="#1f5c25"/><path d="M13 5l-7 7 7 7v-4h6V9h-6z" fill="#fff"/>`),
  start: s(`<path d="M12 2L1 12h3v10h16V12h3z" fill="#f0d8a0" stroke="#7a5a28"/><path d="M12 2L1 12h22z" fill="#c8482f" stroke="#7a2a18"/><path d="M10 14h5v8h-5z" fill="#7a4a25"/>`),
  stopp: s(`<path d="M7 2h10l5 5v10l-5 5H7l-5-5V7z" fill="#d42a20" stroke="#7a1410"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="3"/>`),
  suchen: s(`<circle cx="10" cy="10" r="7" fill="#dff0fb" stroke="#345" stroke-width="2"/><path d="M15 15l7 7" stroke="#8a5a28" stroke-width="4" stroke-linecap="round"/>`),
  hilfe: s(`<circle cx="12" cy="12" r="10.5" fill="#2f6fd0" stroke="#16407f"/><path d="M8 9q0-4 4-4t4 4q0 2-3 4v2M13 17v3" stroke="#fff" stroke-width="2.6" fill="none"/>`),
  drehen: s(`<path d="M4 12a8 8 0 1 1 3 6" fill="none" stroke="#2f6fd0" stroke-width="3.4"/><path d="M0 11h9l-5 7z" fill="#2f6fd0"/>`),
  bild: s(`<path d="M2 4h20v16H2z" fill="#aee0f7" stroke="#456"/><path d="M3 19l6-8 5 5 3-3 4 6z" fill="#4f9a3f"/><circle cx="17" cy="8" r="2" fill="#ffd94a"/>`),
  schirm: s(`<path d="M2 3h20v14H2z" fill="#cfcabb" stroke="#555"/><path d="M4 5h16v10H4z" fill="#3a8fc8"/><path d="M4 15l5-5 4 3 3-2 4 4z" fill="#56a048"/><path d="M8 17h8l2 4H6z" fill="#b5b0a0" stroke="#555"/>`),
  geld: s(`<ellipse cx="12" cy="17" rx="9" ry="4" fill="#d9a520" stroke="#7a5a10"/><ellipse cx="12" cy="13" rx="9" ry="4" fill="#ebbd38" stroke="#7a5a10"/><ellipse cx="12" cy="9" rx="9" ry="4" fill="#fbd75a" stroke="#7a5a10"/>`),
  ordner: s(`<path d="M1 5h8l2 3h12v13H1z" fill="#f3cf63" stroke="#8f6d18"/><path d="M1 10h22v11H1z" fill="#fbe08a" stroke="#8f6d18"/>`),
  hoch: s(`<path d="M1 7h8l2 3h12v12H1z" fill="#f3cf63" stroke="#8f6d18"/><path d="M12 10l5 6h-3v5h-4v-5H7z" fill="#3a9a3a" stroke="#1d5c1d"/>`),
  retten: s(`<circle cx="12" cy="12" r="10" fill="#fff" stroke="#666"/><circle cx="12" cy="12" r="7.5" fill="none" stroke="#e0452f" stroke-width="5" stroke-dasharray="6 5.8"/><circle cx="12" cy="12" r="4.5" fill="#d6ecf7" stroke="#666"/>`),
  schild: s(`<path d="M12 1l9 3q0 13-9 19Q3 17 3 4z" fill="#4aa64a" stroke="#1d5c1d"/><path d="M7 11l4 5 6-9" fill="none" stroke="#fff" stroke-width="3"/>`),
  uhr: s(`<circle cx="12" cy="12" r="10" fill="#fff" stroke="#345" stroke-width="2"/><path d="M12 5v7l5 3" fill="none" stroke="#c33" stroke-width="2"/>`),
  plus: s(`<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill="#3fa23f" stroke="#1d5c1d"/>`),
  minus: s(`<path d="M2 9h20v6H2z" fill="#d0392b" stroke="#7a1410"/>`),
  stern: s(`<path d="M12 1l3.4 7.4 8 .8-6 5.3 1.8 8L12 18.300l-7.200 4.200 1.800-8-6-5.300 8-.8z" fill="#ffcf3a" stroke="#93700c"/>`),
  play: s(`<path d="M5 3l15 9-15 9z" fill="#2f8f3a" stroke="#175020"/>`),
  halt: s(`<path d="M5 5h14v14H5z" fill="#333"/>`),
  note: s(`<path d="M9 4l11-2v14" fill="none" stroke="#234" stroke-width="2"/><path d="M9 4v14" stroke="#234" stroke-width="2"/><ellipse cx="6" cy="18.500" rx="4" ry="3" fill="#234"/><ellipse cx="17" cy="16.500" rx="4" ry="3" fill="#234"/>`),
  hoerer: s(`<path d="M3 5l4-3 4 6-3 3q2 4 6 6l3-3 5 4-3 4q-5 2-12-5T3 5z" fill="#3a9a3a" stroke="#1d5c1d"/>`),
  auflegen: s(`<path d="M2 14q10-9 20 0l-2 5-5-2v-3q-3-1-6 0v3l-5 2z" fill="#d42a20" stroke="#7a1410"/>`),
  text: s(`<path d="M2 3h20v13H11l-5 5v-5H2z" fill="#fffbd0" stroke="#765"/><path d="M6 7h12M6 11h9" stroke="#765" stroke-width="1.500"/>`),
  zauber: s(`<path d="M3 21L15 9" stroke="#432" stroke-width="4"/><path d="M15 9l3-3" stroke="#fff" stroke-width="4"/><path d="M18 1v4M22 6h-4M21 11l-2-2M13 3l2 2" stroke="#e0a010" stroke-width="2"/>`),
  schluessel: s(`<circle cx="7" cy="8" r="5" fill="#f0c440" stroke="#7a5a10"/><circle cx="7" cy="8" r="1.700" fill="#fff" stroke="#7a5a10"/><path d="M11 11l10 10-3 1-2-2-2 1-1-3-4-4z" fill="#f0c440" stroke="#7a5a10"/>`),
  herz: s(`<path d="M12 22Q0 13 2 7q3-6 10 0 7-6 10 0 2 6-10 15z" fill="#e2324a" stroke="#7d1020"/>`),
  tabelle: s(`<path d="M2 3h20v18H2z" fill="#fff" stroke="#456"/><path d="M2 3h20v5H2z" fill="#6da85a"/><path d="M2 12h20M2 16h20M9 3v18M15 3v18" stroke="#789"/>`),
  torte: s(`<circle cx="12" cy="12" r="10" fill="#4a86d0" stroke="#234"/><path d="M12 12V2a10 10 0 0 1 9 14z" fill="#e0a030" stroke="#234"/><path d="M12 12l9 4a10 10 0 0 1-12 5z" fill="#c8482f" stroke="#234"/>`),
  zahnrad: s(`<path d="M10 1h4l1 3 3-1 3 3-2 3 4 1v4l-4 1 2 3-3 3-3-2-1 4h-4l-1-4-3 2-3-3 2-3-4-1v-4l4-1-2-3 3-3 3 1z" fill="#a9b4be" stroke="#456"/><circle cx="12" cy="12" r="4" fill="#fff" stroke="#456"/>`),
};

const hg = (inhalt) => `<svg viewBox="0 0 1024 728" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${inhalt}</svg>`;
// Bildschirmhintergründe: os.sys.wallpaper enthält einen dieser Schlüssel oder "foto:<id>"
export const HINTERGRUENDE = {
  wiese: { name: 'Hinterm Haus', html: hg(`<defs><linearGradient id="hgw" x2="0" y2="1"><stop stop-color="#3f86d8"/><stop offset="1" stop-color="#cfe8fa"/></linearGradient></defs><rect width="1024" height="728" fill="url(#hgw)"/><g fill="#fff" opacity=".85"><ellipse cx="230" cy="150" rx="120" ry="30"/><ellipse cx="290" cy="128" rx="80" ry="30"/><ellipse cx="760" cy="220" rx="150" ry="26"/><ellipse cx="700" cy="200" rx="70" ry="28"/></g><path d="M0 560Q300 400 620 500t404-60v288H0z" fill="#69a83c"/><path d="M0 640Q400 520 1024 610v118H0z" fill="#4f8f2c"/>`) },
  blau: { name: 'Einfach Blau', html: hg(`<rect width="1024" height="728" fill="#2b6a8f"/>`) },
  karo: { name: 'Küchentischdecke', html: hg(`<defs><pattern id="hgk" width="96" height="96" patternUnits="userSpaceOnUse"><rect width="96" height="96" fill="#fdf6ee"/><path d="M0 0h48v96H0z" fill="#d23c3c" opacity=".55"/><path d="M0 0h96v48H0z" fill="#d23c3c" opacity=".55"/></pattern></defs><rect width="1024" height="728" fill="url(#hgk)"/>`) },
  rose: { name: 'Gerdas Tapete', html: hg(`<defs><pattern id="hgr" width="128" height="128" patternUnits="userSpaceOnUse"><rect width="128" height="128" fill="#efe3c6"/><g><circle cx="34" cy="34" r="20" fill="#d9738c"/><circle cx="34" cy="34" r="12" fill="#c65573"/><circle cx="34" cy="34" r="5" fill="#8f2f4c"/><path d="M50 48q20 0 22 16-20 2-22-16zM18 48q-14 6-10 20 16-2 10-20z" fill="#7c9a5a"/></g><circle cx="98" cy="98" r="20" fill="#d9738c"/><circle cx="98" cy="98" r="12" fill="#c65573"/><circle cx="98" cy="98" r="5" fill="#8f2f4c"/></pattern></defs><rect width="1024" height="728" fill="url(#hgr)"/>`) },
  wurst: { name: 'Wurstplatte', html: hg(`<defs><pattern id="hgs" width="150" height="120" patternUnits="userSpaceOnUse"><rect width="150" height="120" fill="#f4d9a4"/><path d="M20 40q35 34 80 4" stroke="#a8502c" stroke-width="22" stroke-linecap="round" fill="none"/><path d="M36 48l8-10M56 56l6-12M78 54l3-12" stroke="#7d3317" stroke-width="4"/><circle cx="118" cy="92" r="17" fill="#e08a8a" stroke="#b25656" stroke-width="4"/><circle cx="113" cy="88" r="3" fill="#fbe3dc"/><circle cx="123" cy="96" r="3" fill="#fbe3dc"/></pattern></defs><rect width="1024" height="728" fill="url(#hgs)"/>`) },
};
export function hintergrundHtml(id) {
  if (typeof id === 'string' && id.startsWith('foto:') && FOTOS[id.slice(5)]) return FOTOS[id.slice(5)];
  return (HINTERGRUENDE[id] || HINTERGRUENDE.wiese).html;
}
