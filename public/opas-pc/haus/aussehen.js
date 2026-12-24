// Wer wie aussieht: Kleidung, Frisur, Hut, Brille, Bart. Rein und ohne DOM, damit Server und 3D-Ansicht dasselbe wissen.
export const zufall = (saat) => { let a = (saat * 2654435761 + 1013904223) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// 24 Gäste, die man von oben und von vorn auseinanderhalten kann
// w = weiblich, h = Hautton, f = [Frisur, Haarfarbe], k = [Kleidung, Oberteil, Zweitfarbe, Hose/Rock]
export const GAESTE = [
  { w: 1, h: 0, f: ['dutt', 'grau'], k: ['strickjacke', '#9a6b94', '#f7ead2', '#6a5a78'], brille: 'rund', extra: 'kette', dick: 0.5, g: 0.93, rock: 1 },
  { h: 1, f: ['glatze', 'braun'], k: ['hawaii', '#3f9aa3', '#ffd257', '#c9ab7c'], bart: 'schnauzer', dick: 0.9, g: 1.0, hut: 'stroh' },
  { w: 1, h: 3, f: ['locken', 'schwarz'], k: ['kleid', '#f0b93f', '#fff3da', '#f0b93f'], extra: 'schleife', dick: 0.25, g: 0.98 },
  { h: 0, f: ['seite', 'blond'], k: ['anzug', '#3a4a68', '#d6442f', '#3a4a68'], brille: 'eckig', dick: 0.1, g: 1.07 },
  { w: 1, h: 1, f: ['zopf', 'rot'], k: ['latzhose', '#7fb35a', '#4a6f9a', '#4a6f9a'], dick: 0.15, g: 0.95 },
  { h: 4, f: ['kurz', 'schwarz'], k: ['weste', '#fff7ea', '#8a2f3a', '#4a4340'], extra: 'fliege', bart: 'ziege', dick: 0.2, g: 1.05 },
  { w: 1, h: 5, f: ['turm', 'weiss'], k: ['kleid', '#4f8a7c', '#fffaf0', '#4f8a7c'], brille: 'katze', extra: 'kette', dick: 0.7, g: 0.92 },
  { h: 2, f: ['kurz', 'braun'], k: ['karo', '#c9473a', '#33302f', '#4a5a78'], bart: 'voll', hut: 'muetze', dick: 0.55, g: 1.04 },
  { w: 1, h: 2, f: ['bob', 'kastanie'], k: ['mantel', '#d9a46a', '#8a5a3a', '#5a4636'], hut: 'baske', extra: 'schal', dick: 0.15, g: 0.98 },
  { h: 1, f: ['kranz', 'grau'], k: ['strickjacke', '#6b8a55', '#fff3da', '#7a6a55'], hut: 'schieber', brille: 'rund', bart: 'voll', dick: 0.65, g: 0.95 },
  { w: 1, h: 0, f: ['lang', 'blond'], k: ['pulli', '#e98fa0', '#fff3da', '#5b6f95'], extra: 'herz', dick: 0.1, g: 0.99 },
  { h: 3, f: ['afro', 'schwarz'], k: ['streifen', '#e8883a', '#fff3da', '#5a4636'], brille: 'sonne', dick: 0.2, g: 1.02 },
  { w: 1, h: 1, f: ['kurz', 'silber'], k: ['schuerze', '#c65f4d', '#fffaf0', '#7a4a5a'], dick: 0.85, g: 0.91, rock: 1 },
  { h: 0, f: ['tolle', 'schwarz'], k: ['leder', '#33302f', '#fff7ea', '#3f5878'], dick: 0.15, g: 1.04, brille: 'sonne' },
  { w: 1, h: 4, f: ['dutt', 'schwarz'], k: ['punkte', '#d6442f', '#fff7ea', '#d6442f'], extra: 'ohrringe', dick: 0.35, g: 0.97 },
  { h: 5, f: ['topf', 'rot'], k: ['hoodie', '#8a6bb8', '#f0b93f', '#4a5a78'], dick: 0.35, g: 0.92 },
  { w: 1, h: 2, f: ['zoepfe', 'braun'], k: ['streifen', '#3f7fb0', '#fff7ea', '#b5603f'], hut: 'blumen', dick: 0.2, g: 0.93, rock: 1 },
  { h: 1, f: ['kranz', 'weiss'], k: ['anzug', '#7a5a45', '#5d8f5a', '#7a5a45'], hut: 'melone', bart: 'zwirbel', dick: 0.75, g: 0.97 },
  { w: 1, h: 0, f: ['lang', 'schwarz'], k: ['kleid', '#5f4a80', '#d9a441', '#5f4a80'], hut: 'sonnenhut', dick: 0.15, g: 1.05 },
  { h: 2, f: ['pferd', 'hellbraun'], k: ['hemd', '#a9cfd6', '#fff7ea', '#8a6a45'], bart: 'voll', extra: 'kamera', dick: 0.15, g: 1.08 },
  { w: 1, h: 3, f: ['locken', 'kastanie'], k: ['hemd', '#f4efe4', '#e98fa0', '#2f7f86'], brille: 'rund', extra: 'schal', dick: 0.45, g: 0.94 },
  { h: 0, f: ['glatze', 'braun'], k: ['pulli', '#d9a441', '#7a4520', '#4a4340'], bart: 'voll', extra: 'stern', dick: 0.8, g: 1.09 },
  { w: 1, h: 1, f: ['bob', 'lila'], k: ['weste', '#fff3da', '#3f7f86', '#a04a5c'], brille: 'eckig', extra: 'schleife', dick: 0.3, g: 0.96, rock: 1 },
  { h: 5, f: ['stachel', 'blond'], k: ['karo', '#5d8f5a', '#f7ead2', '#5a6a88'], hut: 'cap', dick: 0.1, g: 0.99 },
];
const FAMILIE = [
  { h: 0, f: ['seite', 'braun'], k: 'hoodie' }, { w: 1, h: 1, f: ['zopf', 'hellbraun'], k: 'pulli', extra: 'stern' }, { h: 3, f: ['kurz', 'schwarz'], k: 'streifen' }, { w: 1, h: 0, f: ['bob', 'blond'], k: 'latzhose' },
  { h: 1, f: ['stachel', 'rot'], k: 'pulli', extra: 'stern' }, { w: 1, h: 4, f: ['locken', 'schwarz'], k: 'hoodie' }, { h: 2, f: ['topf', 'hellbraun'], k: 'latzhose' }, { w: 1, h: 2, f: ['lang', 'kastanie'], k: 'streifen' },
  { h: 5, f: ['tolle', 'blond'], k: 'hoodie' }, { w: 1, h: 5, f: ['zoepfe', 'rot'], k: 'pulli', extra: 'herz' }, { h: 4, f: ['afro', 'schwarz'], k: 'pulli', extra: 'stern' }, { w: 1, h: 3, f: ['dutt', 'braun'], k: 'latzhose' },
];
const OPA = { h: 0, f: ['kranz', 'weiss'], k: ['traeger', '#f7f1e2', '#c9473a', '#7a5a45'], brille: 'gross', bart: 'opa', hut: 'party', extra: 'fliege', dick: 0.75, g: 0.97 };

const PALETTEN = [['#c9473a', '#fff3da', '#4a4340'], ['#e0a13a', '#7a4520', '#4a5a78'], ['#5d8f5a', '#f7ead2', '#7a5a45'], ['#2f7f86', '#ffd257', '#5a4636'], ['#4a6fa8', '#fff7ea', '#8a6a45'], ['#8a6bb8', '#f3dfae', '#4a4a5a'], ['#e98fa0', '#8a2f4a', '#5b6f95'], ['#f4e8cf', '#c65f4d', '#6b5a48'], ['#7a4a35', '#f0b93f', '#3f5358'], ['#9fcfc4', '#d6442f', '#7a5a6a'], ['#d97757', '#2f5f66', '#c9ab7c'], ['#3a4258', '#e98fa0', '#3a4258']];
export function wesen(d) {
  const n = Math.abs(Math.floor(Number(d.aussehen) || 0));
  if (d.art === 'opa') return OPA;
  if (d.art === 'familie') { const v = FAMILIE[n % FAMILIE.length], c = d.farbe || '#3f9aa3'; return { ...v, k: [v.k, c, v.k === 'latzhose' ? '#4a5f86' : '#fff7ea', v.k === 'latzhose' ? '#4a5f86' : ['#4a5a78', '#5a4a42', '#3f5358'][n % 3]], dick: (n * 7 % 5) / 10, g: 0.95 + (n * 3 % 5) * 0.025, familie: 1 }; }
  // Gerade Zahl = Frau, ungerade = Mann (so vergibt sie der Server passend zum Namen). Die ersten 24 sind handgemacht, danach wird gemischt
  const m = n % 2, liste = GAESTE.filter((g) => !!g.w === !m), v = liste[(n >> 1) % liste.length]; if (n < GAESTE.length) return v;
  const r = zufall(n), aus = (a) => a[Math.floor(r() * a.length)], andere = () => aus(liste);
  for (let i = 0; i < 6; i++) r();
  const [c1, c2, c3] = aus(PALETTEN), kleid = andere(), haar = andere(), alt = r() < 0.35, extras = m ? [null, null, 'fliege', 'schal', 'kamera'] : [null, 'kette', 'schleife', 'schal', 'ohrringe'], art = kleid.k[0];
  const hut = r() < 0.5 ? aus(m ? ['stroh', 'muetze', 'schieber', 'melone', 'cap'] : ['baske', 'blumen', 'sonnenhut', 'stroh']) : null, f = hut === 'melone' && haar.f[0] === 'afro' ? 'kurz' : hut && ['turm', 'afro', 'dutt', 'tolle'].includes(haar.f[0]) && hut !== 'blumen' ? (m ? 'kurz' : 'bob') : haar.f[0];
  return { w: v.w, h: Math.floor(r() * 6), f: [f, alt ? aus(['weiss', 'grau', 'silber']) : aus(['schwarz', 'braun', 'hellbraun', 'blond', 'rot', 'kastanie'])], k: [art, c1, c2, ['kleid', 'punkte'].includes(art) ? c1 : c3], hut, brille: r() < 0.4 ? aus(m ? ['rund', 'eckig', 'sonne'] : ['rund', 'eckig', 'katze']) : null, bart: m && r() < 0.6 ? aus(['schnauzer', 'voll', 'ziege', 'zwirbel']) : null, extra: ['hoodie', 'anzug'].includes(art) ? null : aus(extras), dick: r() ** 1.4 * 0.95, g: (m ? 0.97 : 0.91) + r() * 0.12, rock: kleid.rock };
}

// Was man an einem Gast sehen kann. Unklares (Blumenkranz, Kapuze) heißt null und kommt im Spiel nicht vor.
export const merkmale = (aussehen) => { const v = wesen({ art: 'gast', aussehen }); return { hut: v.hut === 'blumen' ? null : !!v.hut, brille: !!v.brille, bart: !!v.bart }; };
