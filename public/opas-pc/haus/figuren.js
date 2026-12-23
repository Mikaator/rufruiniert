// Figuren für Opas Haus: Körper, Gesicht, Kleidung und Bewegung. Jede Figur ist ein einziges Netz mit Knochen.
import { SkinnedMesh, Skeleton, Bone, Sphere, Vector3, Mesh } from './drei.js';
import { Bau, zufall, rgb, misch, heller, DINGE, dingGeometrie } from './modelle.js';
import { TEMPO } from './karte.js';

// Knochen
const K = { huefte: 0, brust: 1, kopf: 2, augen: 3, mund: 4, armL: 5, unterL: 6, armR: 7, unterR: 8, beinL: 9, schienL: 10, beinR: 11, schienR: 12, fussL: 13, fussR: 14, beule: 15, brauen: 16 };
const HY = 0.62, KY = 0.33, AY = 0.06, SY = 1.055, O = 0.235, U = 0.215, KOPF = 1.395, KR = [0.186, 0.197, 0.182];
const HAUT = ['#f6cfac', '#eebb92', '#d99e72', '#b97a50', '#8a5636', '#fadcc2'];
const HAAR = { schwarz: '#2c2422', braun: '#5a3621', hellbraun: '#8a5a34', blond: '#e0b45c', rot: '#b5522b', grau: '#b9b4ad', weiss: '#f2eee6', silber: '#d5d3d6', lila: '#8d6bb0', kastanie: '#6d2f22' };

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

// ---------- Körper bauen ----------
export function koerper(d) {
  const v = wesen(d), b = new Bau(); b.q = 0.76; const klein = new Bau(); klein.q = 0.76; const haut = rgb(HAUT[v.h]), hautD = misch(haut, '#b5543a', 0.28), haarF = rgb(HAAR[v.f[1]]), dick = v.dick || 0, [art, C1, C2, C3] = v.k.map((c, i) => i ? rgb(c) : c), w = !!v.w;
  const rock = v.rock || ['kleid', 'punkte', 'schuerze'].includes(art), jacke = ['anzug', 'leder', 'mantel'].includes(art);
  // Rumpfform: Höhe -> [rx, rz, z-Mitte]
  const FORM = [[0.53, 0.125, 0.105, 0], [0.6, 0.165 + dick * 0.03, 0.135 + dick * 0.04, 0.005], [0.7, 0.158 + dick * 0.06, 0.13 + dick * 0.085, 0.008 + dick * 0.03], [0.82, (w ? 0.142 : 0.16) + dick * 0.055, 0.122 + dick * 0.085, 0.01 + dick * 0.03], [0.93, 0.158 + dick * 0.03, (w ? 0.137 : 0.128) + dick * 0.05, 0.012 + dick * 0.012], [1.03, w ? 0.15 : 0.168, 0.112 + dick * 0.02, 0.002], [1.1, 0.115, 0.085, -0.004], [1.14, 0.068, 0.066, -0.004]];
  const form = (y) => { let i = 0; while (i < FORM.length - 2 && y > FORM[i + 1][0]) i++; const a = FORM[i], e = FORM[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (e[0] - a[0]))), s = t * t * (3 - 2 * t) * 0.5 + t * 0.5; return [1, 2, 3].map((k) => a[k] + (e[k] - a[k]) * s); };
  const vorn = (x, y, plus = 0) => { const [rx, rz, cz] = form(y), q = Math.min(0.99, Math.abs(x) / (rx + plus)) ** (1 / 0.88); return cz + (rz + plus) * Math.sqrt(1 - q * q) ** 0.94; };
  const rumpfW = (x, y) => { const t = Math.max(0, Math.min(1, (y - 0.68) / 0.16)); return [K.brust, K.huefte, t]; };
  const muster = (x, y, z) => { // Farbe des Oberteils
    if (art === 'streifen') return Math.floor((y - 0.02) / 0.062) % 2 ? C2 : C1; if (art === 'karo') return (Math.floor((y + 0.01) / 0.075) % 2) ? C1 : misch(C1, C2, 0.5); if (art === 'latzhose') return C1; return C1;
  };
  // --- Gliedmaßen (große Formen zuerst: sie werfen Schatten) ---
  const strumpf = rock ? misch(haut, v.k[0] === 'schuerze' ? '#8a7a6a' : '#fff', 0.25) : C3;
  for (const s of [1, -1]) {
    const bein = s > 0 ? K.beinL : K.beinR, sch = s > 0 ? K.schienL : K.schienR, fuss = s > 0 ? K.fussL : K.fussR, x = s * 0.086;
    b.w = (_, y) => { const t = Math.max(0, Math.min(1, (y - KY + 0.045) / 0.09)); return [bein, sch, t]; };
    const q = rock ? 0.66 : 1, R = [[0.64, 0.05], [0.6, 0.084 + dick * 0.012], [0.5, 0.082 + dick * 0.01], [0.38, 0.066], [KY, 0.063], [0.24, 0.06], [0.12, 0.06], [0.092, 0.063], [0.088, 0.045]];
    b.netz(7, R.length - 1, (i, k) => { const a = i / 7 * Math.PI * 2, r = R[k][1] * q; return [x + Math.sin(a) * r, R[k][0], Math.cos(a) * r * 1.05 + (k > 3 && k < 7 ? 0.004 : 0), rock ? strumpf : k > 6 ? heller(C3, 0.8) : C3]; });
    b.w = [fuss, 0, 1]; const schuh = rgb(v.familie ? '#fffaf0' : w ? misch(C1, '#4a2f2a', 0.6) : ['#4a3022', '#33302f', '#7a4a2a'][(v.h + Math.round(dick * 10)) % 3]);
    b.netz(9, 5, (i, k) => { const a = i / 9 * Math.PI * 2, t = k / 5 * Math.PI, r = Math.sin(t), h = -Math.cos(t), z = Math.cos(a) * r; return [x + s * 0.006 + Math.sin(a) * r * (0.05 + (z > 0 ? 0.006 : 0)), Math.max(0.004, 0.04 + h * (z > 0.35 ? 0.04 : 0.055)), 0.035 + z * 0.1, h < -0.35 ? rgb(v.familie ? '#d8d2c4' : '#2a2220') : v.familie && z > 0.62 ? C1 : schuh]; });
  }
  for (const s of [1, -1]) {
    const ober = s > 0 ? K.armL : K.armR, unter = s > 0 ? K.unterL : K.unterR, sx = s * ((w ? 0.158 : 0.176) + dick * 0.012), ey = SY - O, hy = ey - U, kurz = ['hawaii', 'punkte'].includes(art), ar = 1 + dick * 0.12;
    b.w = (_, y) => [ober, unter, Math.max(0, Math.min(1, (y - ey + 0.04) / 0.08))];
    const aermel = art === 'weste' ? C1 : art === 'latzhose' ? C1 : C1, st = kurz ? ey + 0.05 : hy + 0.03;
    const R = [[SY + 0.052, 0.018], [SY + 0.036, 0.046], [SY, 0.06], [SY - 0.08, 0.059], [ey + 0.05, kurz ? 0.06 : 0.053], ...(kurz ? [[ey + 0.049, 0.043]] : []), [ey, kurz ? 0.042 : 0.052], [ey - 0.08, kurz ? 0.04 : 0.049], [hy + 0.06, kurz ? 0.034 : 0.045], [hy + 0.03, kurz ? 0.032 : 0.049], [hy + 0.022, 0.03], [hy - 0.005, 0.029]];
    b.netz(7, R.length - 1, (i, k) => { const a = i / 7 * Math.PI * 2, [y, r] = R[k], c = y < st - 0.004 || (kurz && k >= 5) ? haut : y < hy + 0.065 && !kurz ? (jacke ? C1 : art === 'streifen' ? C2 : heller(aermel, 0.82)) : muster(0, y, 0); return [sx + Math.sin(a) * r * ar + (y > SY + 0.03 ? -s * 0.012 : 0), y, Math.cos(a) * r * ar, c]; });
    b.w = [unter, 0, 1]; b.kugel(0.03, 0.05, 0.042, sx, hy - 0.04, 0.004, haut, 8, 6); klein.w = b.w; klein.kugel(0.014, 0.03, 0.016, sx - s * 0.02, hy - 0.026, 0.036, haut, 5, 4);
    klein.w = b.w; for (let f = 0; f < 3; f++) klein.kugel(0.0125, 0.024, 0.0125, sx, hy - 0.077 + Math.abs(f - 1) * 0.005, 0.004 + (f - 1) * 0.024, haut, 5, 3);
  }
  // Rumpf
  b.w = rumpfW; const RY = [0.53, 0.56, 0.6, 0.632, 0.633, 0.655, 0.656, 0.71, 0.769, 0.771, 0.83, 0.9, 0.97, 1.03, 1.075, 1.11, 1.14];
  b.netz(12, RY.length - 1, (i, k) => { const a = i / 12 * Math.PI * 2, y = RY[k], [rx, rz, cz] = form(y), s = Math.sin(a), c = Math.cos(a), saum = y >= 0.633 && y <= 0.655; const f = y < 0.633 ? (rock ? C3 : C3) : saum ? (art === 'latzhose' || art === 'traeger' ? C3 : art === 'hemd' || art === 'hawaii' || art === 'weste' || art === 'karo' ? rgb('#5a3a24') : heller(C1, 0.82)) : art === 'latzhose' && y < 0.77 ? C2 : muster(0, y, 0), p = saum && !rock ? 1.03 : 1; return [Math.sign(s) * Math.abs(s) ** 0.88 * rx * p, y, cz + Math.sign(c) * Math.abs(c) ** 0.94 * rz * p, f]; });
  if (rock || art === 'mantel') { // Rock oder langer Mantel
    const lang = art === 'mantel' ? 0.34 : v.g < 0.94 ? 0.27 : 0.33, f = art === 'mantel' || art === 'kleid' || art === 'punkte' ? C1 : C3, [rx, rz, cz] = form(0.72);
    b.w = (x, y) => { const t = Math.max(0, Math.min(0.62, (0.62 - y) * 2.1)); return [x > 0 ? K.beinL : K.beinR, K.huefte, t * Math.min(1, Math.abs(x) * 9)]; };
    const T = [0, 0.4, 0.86, 0.86, 1, 1]; b.netz(18, 5, (i, k) => { const a = i / 18 * Math.PI * 2, t = T[k], y = k === 5 ? lang + 0.012 : 0.73 - t * (0.73 - lang), g = 1.015 + t * (art === 'mantel' ? 0.2 : 0.42), fa = 1 + Math.sin(a * 6) * 0.05 * t, z = k === 5 ? 0.86 : 1; return [Math.sin(a) * rx * g * fa * z, y, cz * (1 - t) + Math.cos(a) * (rz * (1 - t * 0.3) + 0.045 * t) * g * fa * z, k > 2 && art !== 'mantel' ? (art === 'kleid' ? C2 : heller(f, 1.3)) : heller(f, 0.9 + 0.12 * Math.sin(a * 6))]; });
  }
  // Kopf
  b.w = [K.kopf, 0, 1]; const wange = (x, y, z) => { const e = Math.hypot(Math.abs(x) - 0.105, y + 0.05) / 0.06; return z > 0 && e < 1 ? misch(haut, '#ee6f5a', 0.42 * (1 - e)) : haut; };
  b.netz(16, 10, (i, k) => { const a = i / 16 * Math.PI * 2, t = k / 10 * Math.PI, y = -Math.cos(t), r = Math.sin(t), eng = y < 0 ? 1 - 0.13 * y * y : 1 - 0.03 * y, x = Math.sin(a) * r * KR[0] * eng, z = Math.cos(a) * r * KR[2] * (y < -0.2 ? 1 - 0.06 * (-y) : 1); return [x, KOPF + y * KR[1], z, wange(x, y * KR[1], z)]; });
  b.w = [K.kopf, K.brust, 0.5]; b.netz(10, 2, (i, k) => { const a = i / 10 * Math.PI * 2; return [Math.sin(a) * 0.06, 1.1 + k * 0.07, Math.cos(a) * 0.058 - 0.006, heller(haut, 0.9)]; }); b.w = [K.kopf, 0, 1];
  hut(b, v, C1, C2); const schatten = b.i.length; frisur(b, v, haarF);

  // --- Kleinteile ohne Schatten ---
  const auf = (x, y) => KR[2] * Math.sqrt(Math.max(0, 1 - (x / KR[0]) ** 2 - (y / KR[1]) ** 2)), iris = rgb(['#3a2a20', '#3f5f7a', '#4a6a3f', '#2c2220'][(v.h * 3 + Math.round(dick * 10)) % 4]);
  for (const s of [1, -1]) {
    b.w = [K.augen, 0, 1]; const x = s * 0.066, z = auf(0.066, 0.02);
    b.in(x, KOPF + 0.018, z - 0.012, s * 0.3, () => { b.kugel(0.0365, 0.045, 0.021, 0, 0, 0, '#ffffff', 11, 5); b.kugel(0.0215, 0.029, 0.0105, -s * 0.004, -0.002, 0.0145, iris, 10, 4); b.kugel(0.0125, 0.018, 0.006, -s * 0.004, -0.002, 0.021, '#15100e', 8, 3); b.kugel(0.0068, 0.0085, 0.004, -s * 0.004 + 0.008, 0.011, 0.026, '#ffffff', 5, 3); });
    klein.w = b.w; if (w) for (const e of [0, 1]) klein.stab([x + s * (0.026 + e * 0.004), KOPF + 0.045 - e * 0.016, z - 0.006 - e * 0.004], [x + s * (0.045 + e * 0.004), KOPF + 0.058 - e * 0.016, z - 0.01 - e * 0.004], 0.0042, '#2a1f1c', 3);
    b.w = [K.brauen, 0, 1]; const bf = v.f[1] === 'weiss' || v.f[1] === 'grau' || v.f[1] === 'silber' ? heller(haarF, 0.86) : misch(haarF, '#2a1a14', 0.3), by = KOPF + 0.082, dk = d.art === 'opa' ? 0.0165 : w ? 0.0075 : 0.0115; b.schlauch([[s * 0.032, by + 0.004, auf(0.032, 0.086) + 0.004], [s * 0.054, by + 0.011, auf(0.054, 0.093) + 0.004], [s * 0.08, by + 0.009, auf(0.08, 0.091) + 0.004], [s * 0.104, by - 0.004, auf(0.104, 0.078) + 0.003]], (t) => dk * (1 - 0.45 * t), 5, bf);
    b.w = [K.kopf, 0, 1]; b.kugel(0.024, 0.04, 0.03, s * (KR[0] - 0.002), KOPF - 0.012, -0.004, haut, 8, 4); klein.w = b.w; klein.kugel(0.01, 0.022, 0.014, s * (KR[0] + 0.015), KOPF - 0.012, 0.012, hautD, 5, 4);
    if (v.extra === 'ohrringe' || v.extra === 'kette') b.kugel(0.013, 0.016, 0.013, s * (KR[0] + 0.006), KOPF - 0.062, 0.006, '#e0b04a', 6, 4);
  }
  b.kugel(d.art === 'opa' ? 0.036 : 0.026 + dick * 0.006, 0.025 + dick * 0.004, 0.032, 0, KOPF - 0.032, auf(0, 0.03) + 0.012, misch(haut, '#e0604a', d.art === 'opa' ? 0.32 : 0.2), 9, 6);
  const my = KOPF - 0.096; if (v.bart !== 'opa' && v.bart !== 'schnauzer' && v.bart !== 'zwirbel') { const p = []; for (let i = -3; i <= 3; i++) { const x = i * 0.0185; p.push([x, my + x * x * 5.2 - 0.004, auf(x, 0.094) * (1 - 0.02) + 0.003]); } b.schlauch(p, (t) => 0.0068 * (1 - Math.abs(t - 0.5) * 0.9), 5, w ? '#c23f4a' : '#8a3a30'); }
  b.w = [K.mund, 0, 1]; b.kugel(0.036, 0.026, 0.012, 0, my - 0.006, auf(0, 0.1) * 0.985, '#6d1f22', 9, 5); klein.w = b.w; klein.kugel(0.022, 0.009, 0.008, 0, my - 0.02, auf(0, 0.1) * 0.985 + 0.007, '#e8737a', 7, 4); b.kugel(0.026, 0.007, 0.006, 0, my + 0.009, auf(0, 0.1) * 0.985 + 0.009, '#ffffff', 7, 3); b.w = [K.kopf, 0, 1];
  bart(b, v, haarF, auf); if (v.brille) brille(b, v.brille, auf);

  // Kleidung: aufgesetzte Flicken folgen der Rumpfform
  b.w = rumpfW; const flick = (x1, x2, y1, y2, c, plus = 0.007, nu = 4, nv = 5) => { const f1 = typeof x1 === 'function' ? x1 : () => x1, f2 = typeof x2 === 'function' ? x2 : () => x2; b.netz(nu, nv, (i, k) => { const y = y1 + (y2 - y1) * k / nv, a = f1(k / nv), e = f2(k / nv), x = a + (e - a) * i / nu; return [x, y, vorn(x, y, plus), typeof c === 'function' ? c(i / nu, k / nv) : c]; }, { rund: false, weg: [0, 0, 1] }); };
  const knoepfe = (n, y1, y2, c, x = 0, plus = 0.008) => { for (let i = 0; i < n; i++) { const y = y1 + (y2 - y1) * i / Math.max(1, n - 1); klein.w = b.w; klein.kugel(0.0115, 0.0115, 0.006, x, y, vorn(x, y, plus) + 0.002, c, 7, 3); } };
  const kragen = (c) => { for (const s of [1, -1]) b.netz(3, 2, (i, k) => { const u = i / 3, x = s * (0.006 + u * 0.075), y = 1.128 - u * 0.004 - k * 0.026 * (1.25 - u * 0.5); return [x, y - (k === 2 && i === 1 ? 0.012 : 0), vorn(x, Math.min(1.13, y), 0.012 + k * 0.004), k === 2 ? heller(c, 0.93) : c]; }, { rund: false, weg: [0, 0.4, 1] }); b.netz(14, 2, (i, k) => { const a = i / 14 * Math.PI * 2; return [Math.sin(a) * (0.075 + k * 0.004), 1.112 + k * 0.022, -0.004 + Math.cos(a) * (0.072 + k * 0.004), c]; }); };
  const rundkragen = (c, r = 0.014) => { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; p.push([Math.sin(a) * 0.08, 1.12 - Math.cos(a) * 0.012, Math.cos(a) * 0.076 - 0.002]); } b.schlauch(p, r, 5, c, { zu: false }); };
  const strang = (pts, r, c, flach = 0.4) => b.schlauch(pts, r, 5, c, { flach });
  const herz = (x, y, s, c) => { const z = vorn(x, y, 0.008); for (const q of [-1, 1]) b.in(x + q * s * 0.42, y + s * 0.25, z, 0, () => b.kugel(s * 0.52, s * 0.75, 0.007, 0, 0, 0, c, 8, 4), 0, q * 0.6); };
  const stern = (x, y, s, c) => { const z = vorn(x, y, 0.012), m = b.punkt(x, y, z + 0.004, 0, 0, 1, rgb(c)), q = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, R = i % 2 ? s * 0.45 : s; q.push(b.punkt(x + Math.sin(a) * R, y + Math.cos(a) * R, vorn(x + Math.sin(a) * R, y + Math.cos(a) * R, 0.01), 0, 0, 1, rgb(c))); } for (let i = 0; i < 10; i++) b.drei(m, q[i], q[(i + 1) % 10]); };
  if (art === 'hemd' || art === 'hawaii' || art === 'karo') { kragen(art === 'karo' ? C1 : heller(C1, 1.12)); flick(-0.016, 0.016, 0.66, 1.1, heller(C1, 0.9), 0.005, 1); knoepfe(5, 0.7, 1.07, '#fffaf0'); if (art !== 'hawaii') flick(0.055, 0.115, 0.91, 0.98, heller(C1, 0.88), 0.006, 2, 1); if (art === 'karo') for (const x of [-0.1, -0.05, 0.05, 0.1]) flick(x - 0.008, x + 0.008, 0.66, 1.03, misch(C1, C2, 0.7), 0.004, 1, 6); }
  if (art === 'hawaii' || art === 'punkte') { const r = zufall(8); for (let i = 0; i < 24; i++) { const a = i * 2.4, y = 0.69 + (i / 24) * 0.33, [rx, rz, cz] = form(y), n = art === 'hawaii' ? 3 : 1; for (let j = 0; j < n; j++) { const da = a + (j - 1) * 0.1 * (n > 1), dy = n > 1 ? (j % 2) * 0.022 : 0; b.in(Math.sin(da) * rx, y + dy, cz + Math.cos(da) * rz, da, () => b.kugel(n > 1 ? 0.014 : 0.017, n > 1 ? 0.014 : 0.017, 0.005, 0, 0, 0, n > 1 ? (r() < 0.6 ? C2 : '#ff8a6a') : C2, 6, 2)); } } }
  if (art === 'kleid' || art === 'punkte') { rundkragen(C2, 0.012); const [rx, rz, cz] = form(0.735), p = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; p.push([Math.sin(a) * (rx + 0.006), 0.735, cz + Math.cos(a) * (rz + 0.006)]); } b.schlauch(p, 0.017, 5, C2, { zu: false, flach: 0.5 }); b.kugel(0.02, 0.02, 0.01, 0, 0.735, vorn(0, 0.735, 0.012), '#e0b04a', 7, 4); if (art === 'kleid') knoepfe(3, 0.86, 1.04, C2); }
  if (art === 'strickjacke') { flick((t) => -0.012 - t * 0.035, (t) => 0.012 + t * 0.035, 0.66, 1.12, C2, 0.004, 2, 7); for (const s of [1, -1]) strang([[s * 0.014, 0.655, vorn(0.014, 0.66, 0.006)], [s * 0.024, 0.8, vorn(0.024, 0.8, 0.006)], [s * 0.036, 0.95, vorn(0.036, 0.95, 0.006)], [s * 0.052, 1.09, vorn(0.052, 1.09, 0.008)], [s * 0.066, 1.13, 0.02]], 0.012, heller(C1, 0.78)); knoepfe(4, 0.7, 0.92, '#e0b04a', 0.03, 0.013); for (const s of [1, -1]) { flick(s * 0.075, s * 0.13, 0.7, 0.76, heller(C1, 0.9), 0.007, 2, 1); } kragen(C2); }
  if (jacke) { flick((t) => -0.006 - t * 0.05, (t) => 0.006 + t * 0.05, art === 'mantel' ? 0.92 : 0.84, 1.12, art === 'mantel' ? C2 : '#fffaf0', 0.004, 2, 5); for (const s of [1, -1]) { b.netz(2, 3, (i, k) => { const t = k / 3, x = s * (0.01 + t * 0.048 + i / 2 * (0.03 + 0.03 * Math.sin(t * 2.6))), y = 0.84 + t * 0.28; return [x, y, vorn(x, Math.min(1.12, y), 0.011), heller(C1, 1.35)]; }, { rund: false, weg: [0, 0, 1] }); flick(s * 0.075, s * 0.135, 0.72, 0.745, heller(C1, 0.75), 0.008, 2, 1); } knoepfe(2, 0.72, 0.81, art === 'leder' ? '#c9ced2' : '#e0b04a', 0.016, 0.009); if (art === 'anzug') { flick((t) => -0.012 - Math.sin(t * 3) * 0.009, (t) => 0.012 + Math.sin(t * 3) * 0.009, 0.845, 1.07, C2, 0.011, 1, 4); b.kugel(0.017, 0.015, 0.012, 0, 1.083, vorn(0, 1.08, 0.012), C2, 6, 4); flick(0.075, 0.11, 0.985, 1.005, '#fffaf0', 0.012, 1, 1); kragen('#fffaf0'); } else rundkragen(art === 'leder' ? heller(C1, 1.5) : C2, 0.02); if (art === 'leder') flick(-0.004, 0.004, 0.66, 0.84, '#c9ced2', 0.007, 1, 3); }
  if (art === 'weste') { for (const s of [1, -1]) flick((t) => s * (0.012 + Math.max(0, t - 0.45) * 0.09), (t) => s * (0.13 + dick * 0.04 - Math.max(0, t - 0.5) * 0.05), 0.655, 1.09, C2, 0.009, 4, 7); b.netz(8, 6, (i, k) => { const y = 0.655 + k / 6 * 0.44, a = Math.PI + (i / 8 - 0.5) * 2.5, [rx, rz, cz] = form(y); return [Math.sin(a) * (rx + 0.009), y, cz + Math.cos(a) * (rz + 0.009), C2]; }, { rund: false, weg: [0, 0, -1] }); knoepfe(4, 0.69, 0.88, '#e0b04a', 0, 0.012); kragen(C1); }
  if (art === 'latzhose') { flick(-0.085, 0.085, 0.76, 0.96, C2, 0.009, 4, 3); flick(-0.045, 0.045, 0.86, 0.93, heller(C2, 1.25), 0.013, 2, 1); for (const s of [1, -1]) { strang([[s * 0.072, 0.95, vorn(0.072, 0.95, 0.01)], [s * 0.085, 1.03, vorn(0.085, 1.03, 0.01)], [s * 0.088, 1.092, 0.03], [s * 0.08, 1.09, -0.05], [s * 0.06, 0.95, -vorn(0.06, 0.95) + 0.0], [s * 0.04, 0.76, -form(0.76)[1] + form(0.76)[2] - 0.006]], 0.015, C2); b.kugel(0.014, 0.014, 0.008, s * 0.07, 0.945, vorn(0.07, 0.945, 0.016), '#e0b04a', 7, 3); } rundkragen(heller(C1, 0.85)); }
  if (art === 'traeger' ) { kragen('#fffdf5'); flick(-0.014, 0.014, 0.66, 1.1, '#efe6d2', 0.005, 1); knoepfe(5, 0.7, 1.05, '#c9b48a'); for (const s of [1, -1]) { strang([[s * 0.085, 0.65, vorn(0.085, 0.65, 0.006)], [s * 0.092, 0.75, vorn(0.092, 0.75, 0.008)], [s * 0.094, 0.86, vorn(0.094, 0.86, 0.008)], [s * 0.09, 0.97, vorn(0.09, 0.97, 0.008)], [s * 0.086, 1.05, vorn(0.086, 1.05, 0.009)], [s * 0.084, 1.1, 0.02], [s * 0.08, 1.085, -0.06], [s * 0.05, 0.92, form(0.92)[2] - form(0.92)[1] - 0.004], [s * 0.012, 0.8, form(0.8)[2] - form(0.8)[1] - 0.006], [s * 0.05, 0.65, form(0.65)[2] - form(0.65)[1] - 0.004]], 0.021, C2, 0.75); b.kiste(0.036, 0.022, 0.012, s * 0.086, 0.665, vorn(0.086, 0.67, 0.012), '#e0b04a', { r: 0.004 }); } }
  if (art === 'hoodie') { b.netz(12, 4, (i, k) => { const a = i / 12 * Math.PI * 2, w2 = k / 4 * Math.PI * 1.5 - 0.6, R = 0.095 + Math.cos(w2) * 0.03, bk = Math.cos(a) < 0 ? 1.35 : 0.9; return [Math.sin(a) * R * 1.12, 1.115 + Math.sin(w2) * 0.03 * bk, -0.012 + Math.cos(a) * R * bk, heller(C1, 0.86)]; }); for (const s of [1, -1]) { strang([[s * 0.03, 1.1, vorn(0.03, 1.1, 0.026)], [s * 0.034, 1.0, vorn(0.034, 1.0, 0.012)], [s * 0.032, 0.96, vorn(0.032, 0.96, 0.012)]], 0.006, C2, 1); b.kugel(0.008, 0.012, 0.008, s * 0.032, 0.95, vorn(0.032, 0.95, 0.012), C2, 5, 3); } flick((t) => -0.1 + t * 0.03, (t) => 0.1 - t * 0.03, 0.675, 0.785, heller(C1, 0.86), 0.01, 4, 2); }
  if (art === 'pulli' || art === 'streifen') rundkragen(art === 'streifen' ? C2 : heller(C1, 0.8));
  if (art === 'schuerze') { b.w = (x, y) => y > 0.72 ? rumpfW(x, y) : [x > 0 ? K.beinL : K.beinR, K.huefte, Math.min(0.55, (0.72 - y) * 1.9) * Math.min(1, Math.abs(x) * 9)]; flick(-0.08, 0.08, 0.73, 1.0, C2, 0.012, 3, 4); b.netz(8, 5, (i, k) => { const u = i / 8 * 2 - 1, t = k / 5, y = 0.75 - t * 0.38, x = u * (0.13 + t * 0.03 + dick * 0.03), g = 1.03 + t * 0.4, [rx, rz, cz] = form(0.72); return [x, y, cz * (1 - t) + (rz * (1 - t * 0.3) + 0.045 * t) * g * Math.sqrt(1 - (x / (rx * g * 1.1)) ** 2) + 0.016, k === 5 ? C1 : C2]; }, { rund: false, weg: [0, 0, 1] }); flick(-0.05, 0.05, 0.8, 0.86, heller(C1, 1.2), 0.016, 2, 1); b.w = rumpfW; for (const s of [1, -1]) { strang([[s * 0.07, 0.99, vorn(0.07, 0.99, 0.012)], [s * 0.075, 1.09, 0.035], [s * 0.05, 1.11, -0.06]], 0.011, C2); b.schlauch([[0, 0.74, -form(0.74)[1]], [s * 0.05, 0.78, -form(0.74)[1] - 0.03], [s * 0.085, 0.74, -form(0.74)[1] - 0.02], [0, 0.735, -form(0.74)[1] - 0.005]], 0.012, 5, C2); } rundkragen(heller(C1, 1.2)); }
  const ex = v.extra; if (ex === 'herz') herz(0, 0.9, 0.05, C2); if (ex === 'stern') stern(0, 0.91, 0.062, v.familie ? '#fff7ea' : C2);
  if (ex === 'kette') for (let i = 0; i < 13; i++) { const a = (i / 12 - 0.5) * 3.6, x = Math.sin(a) * 0.088, y = 1.1 - Math.cos(a) * 0.045; b.kugel(0.0135, 0.0135, 0.0135, x, y, Math.cos(a) > -0.2 ? vorn(x, y, 0.012) : 0.02, '#fff6e4', 6, 4); }
  if (ex === 'fliege') { b.kugel(0.013, 0.015, 0.012, 0, 1.1, vorn(0, 1.1, 0.022), C2, 6, 4); for (const s of [1, -1]) b.netz(6, 3, (i, k) => { const a = i / 6 * Math.PI * 2, t = k / 3, r = 0.009 + Math.sin(t * 2.2) * 0.02; return [s * (0.006 + t * 0.052), 1.1 + Math.sin(a) * r, vorn(0, 1.1, 0.02) + Math.cos(a) * r * 0.45 - t * 0.012, k === 3 ? heller(C2, 0.8) : C2]; }); }
  if (ex === 'schal') { const c = art === 'mantel' ? rgb('#c9473a') : C2, p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; p.push([Math.sin(a) * 0.092, 1.125 - Math.cos(a) * 0.018, Math.cos(a) * 0.088]); } b.schlauch(p, 0.031, 7, (t) => Math.floor(t * 12) % 2 ? c : heller(c, 1.3), { zu: false }); strang([[0.04, 1.1, vorn(0.04, 1.1, 0.03)], [0.055, 1.0, vorn(0.055, 1.0, 0.016)], [0.05, 0.86, vorn(0.05, 0.86, 0.014)]], 0.03, c, 0.4); }
  if (ex === 'kamera') { b.kiste(0.1, 0.066, 0.045, 0, 0.86, vorn(0, 0.88, 0.022), '#33302f', { r: 0.01 }); b.in(0, 0.893, vorn(0, 0.88, 0.04), 0, () => b.rolle(0.025, 0.03, 0, 0, 0, '#6a6a72', 9), Math.PI / 2); for (const s of [1, -1]) strang([[s * 0.05, 0.92, vorn(0.05, 0.92, 0.012)], [s * 0.075, 1.06, vorn(0.075, 1.06, 0.008)], [s * 0.07, 1.115, -0.01]], 0.007, '#7a4a2a', 1); }
  const ohneBeule = b.i.length; b.w = [K.beule, 0, 1]; { const x = -0.108 - dick * 0.02, y = 0.79, z = vorn(x, y), c = heller(jacke || art === 'strickjacke' || art === 'weste' ? (art === 'weste' ? C2 : C1) : C1, 0.88); b.kugel(0.066, 0.078, 0.06, x, y, z, (p, q) => heller(c, 0.9 + q * 0.12), 10, 7); b.kiste(0.085, 0.014, 0.02, x - 0.008, y + 0.045, z + 0.042, heller(c, 0.72), { r: 0.005, rx: -0.5 }); for (const q of [-0.026, 0, 0.026]) b.kugel(0.005, 0.012, 0.005, x + q, y - 0.03, z + 0.057, heller(c, 0.65), 4, 3); }
  const nah = b.i.length; b.dazu(klein); const g = b.geometrie(false); g.userData.schatten = schatten; g.userData.fern = nah; g.userData.ohneBeule = ohneBeule; g.userData.beule = [-0.108 - dick * 0.02, 0.79, vorn(0.108, 0.79)]; return { g, v };
}

function frisur(b, v, c) {
  const [art] = v.f, hell = heller(c, 1.18), dunkel = heller(c, 0.8), r = zufall(3), hutAuf = v.hut && !['party', 'blumen'].includes(v.hut);
  // Kappe: Haaransatz kante(Winkel 0 vorn .. 1 hinten) als Höhe -1..1, dicke(Winkel, Höhe)
  const kappe = (kante, dicke, oben = 2, nu = 18, nv = 11) => b.netz(nu, nv, (i, k) => { const a = i / nu * Math.PI * 2, t = k / nv * Math.PI, y = -Math.cos(t), s = Math.sin(t), w = Math.abs(((a / Math.PI + 1) % 2) - 1), e = y - kante(w, Math.sin(a)), d = e > 0 && y < oben ? 1.0 + Math.min(1, e * 6) * dicke(w, y, a) : 0.9; return [Math.sin(a) * s * KR[0] * d, KOPF + y * KR[1] * (d > 1 ? 1 + (d - 1) * (hutAuf ? 0.2 : 0.95) : d), Math.cos(a) * s * KR[2] * d, misch(dunkel, hell, 0.35 + 0.4 * Math.max(0, y) + 0.22 * Math.sin(a * 11))]; });
  const linie = (vorn, seite, hinten) => (w) => w < 0.5 ? vorn + (seite - vorn) * Math.min(1, Math.max(0, (w - 0.2) / 0.22)) : seite + (hinten - seite) * Math.min(1, (w - 0.5) / 0.25);
  if (art === 'kurz') kappe(linie(0.52, -0.05, -0.55), () => 0.1);
  if (art === 'seite') { kappe((w, s) => linie(0.6 - s * 0.16, -0.1, -0.55)(w), (w, y, a) => 0.11 + 0.09 * Math.max(0, y) * (1 + Math.sin(a) * 0.6)); if (!hutAuf) b.schlauch([[0.09, KOPF + 0.165, 0.09], [0.02, KOPF + 0.185, 0.135], [-0.07, KOPF + 0.145, 0.15], [-0.13, KOPF + 0.09, 0.115]], (t) => 0.036 * (1 - t * 0.55), 7, hell); }
  if (art === 'tolle') { kappe(linie(0.6, -0.15, -0.55), () => 0.12); for (const x of [-0.06, 0, 0.06]) b.schlauch([[x, KOPF + 0.12, 0.13], [x * 1.1, KOPF + 0.2, 0.17], [x, KOPF + 0.25, 0.1], [x * 0.8, KOPF + 0.215, 0]], (t) => 0.05 * (1 - t * 0.35), 7, x ? c : hell); for (const s of [1, -1]) b.kugel(0.016, 0.05, 0.03, s * 0.183, KOPF - 0.03, 0.045, dunkel, 6, 4); }
  if (art === 'stachel') { kappe(linie(0.55, 0, -0.5), () => 0.08); if (!hutAuf) for (let i = 0; i < 17; i++) { const a = i * 2.4, q = Math.sqrt(i / 17) * 0.82, x = Math.sin(a) * q, z = Math.cos(a) * q - 0.12, y = Math.sqrt(Math.max(0.05, 1 - x * x - z * z)); b.schlauch([[x * 0.17, KOPF + y * 0.18, z * 0.17], [x * 0.235, KOPF + y * 0.275, z * 0.225 + 0.012]], (t) => 0.036 * (1 - t * 0.93), 5, i % 2 ? c : hell); } else for (let i = -2; i <= 2; i++) b.schlauch([[i * 0.06, KOPF + 0.09, -0.15], [i * 0.075, KOPF + 0.03, -0.21]], (t) => 0.035 * (1 - t * 0.85), 5, c); }
  if (art === 'kranz' || art === 'glatze') { if (art === 'kranz') { kappe((w) => w < 0.4 ? 2 : -0.5 + (w < 0.55 ? 0.25 : 0), (w, y, a) => 0.13 + 0.03 * Math.sin(a * 9), 0.34); for (const s of [1, -1]) for (let i = 0; i < 4; i++) b.kugel(0.036, 0.04, 0.04, s * (0.182 - i * 0.022), KOPF + 0.03 - (i % 2) * 0.05, -0.05 - i * 0.045, i % 2 ? c : hell, 7, 5); } }
  if (art === 'topf') kappe(linie(0.3, -0.12, -0.45), (w) => 0.15 + (w < 0.3 ? 0.02 : 0));
  if (art === 'afro') { b.netz(16, 10, (i, k) => { const a = i / 16 * Math.PI * 2, t = k / 10 * Math.PI, y = -Math.cos(t), s = Math.sin(t), vorn = Math.cos(a) * s, q = 1.42 + 0.05 * Math.sin(a * 7 + k * 2.3) + 0.04 * Math.sin(k * 3.1 + a * 4), d = vorn > 0.42 && y < 0.55 ? 0.88 : y < -0.55 ? 0.9 : q; return [Math.sin(a) * s * KR[0] * d, KOPF + 0.03 + y * KR[1] * d, Math.cos(a) * s * KR[2] * d - 0.015, (i + k) % 2 ? c : heller(c, 1.45)]; }); }
  if (art === 'locken') { kappe(linie(0.55, -0.35, -0.75), () => 0.14); for (let i = 0; i < 30; i++) { const a = i * 2.39996, y = 0.92 - i / 30 * 1.5, q = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(a) * q; if (z > 0.45 && y < 0.62) continue; const R = 0.046 + r() * 0.014; b.kugel(R, R, R, Math.sin(a) * q * 0.205, KOPF + y * 0.205, z * 0.195 - 0.01, i % 3 ? c : heller(c, 1.35), 7, 5); } }
  if (art === 'bob') { kappe(linie(0.42, -0.3, -0.7), () => 0.13); b.netz(16, 5, (i, k) => { const a = 0.62 + i / 16 * (Math.PI * 2 - 1.24), t = k / 5, R = 1.13 + Math.sin(t * 2.6) * 0.09 - (k === 5 ? 0.14 : 0); return [Math.sin(a) * KR[0] * R, KOPF + 0.05 - t * 0.2, Math.cos(a) * KR[2] * R, k > 3 ? dunkel : i % 3 ? c : hell]; }, { rund: false }); }
  if (art === 'lang') { kappe(linie(0.52, -0.3, -0.7), () => 0.12); b.w = (x, y) => [K.kopf, K.brust, Math.max(0.15, Math.min(1, (y - 1.05) / 0.25))]; b.netz(16, 7, (i, k) => { const a = 0.95 + i / 16 * (Math.PI * 2 - 1.9), t = k / 7, R = 1.12 + Math.sin(t * 3) * 0.12 - (k === 7 ? 0.25 : 0); return [Math.sin(a) * KR[0] * R * (1 - t * 0.06), KOPF + 0.06 - t * 0.47, Math.cos(a) * KR[2] * R * (1 - t * 0.12) - 0.012 - t * 0.02, i % 3 ? misch(c, dunkel, t * 0.5) : hell]; }, { rund: false }); b.w = [K.kopf, 0, 1]; }
  if (art === 'dutt') { kappe(linie(0.58, 0.05, -0.55), () => 0.1); b.kugel(0.088, 0.078, 0.088, 0, KOPF + 0.225, -0.07, (x, y, z) => misch(dunkel, hell, 0.5 + 0.4 * Math.sin((x + y * 2) * 7)), 12, 8); b.schlauch([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = i / 8 * Math.PI * 2; return [Math.sin(a) * 0.066, KOPF + 0.168, -0.062 + Math.cos(a) * 0.066]; }), 0.016, 5, v.familie ? v.k[1] : '#c9473a', { zu: false }); }
  if (art === 'turm') { kappe(linie(0.55, 0, -0.6), () => 0.13); for (const [y, R, z] of [[0.17, 0.155, -0.02], [0.245, 0.125, -0.03], [0.315, 0.085, -0.035]]) b.kugel(R, 0.062, R, 0, KOPF + y, z, (x, h) => misch(dunkel, hell, 0.6 + h * 0.4), 14, 6); }
  if (art === 'zopf' || art === 'pferd') { kappe(linie(0.55, 0, -0.6), () => 0.1); b.w = (x, y) => [K.kopf, K.brust, Math.max(0.35, Math.min(1, (y - 1.05) / 0.22))]; if (art === 'zopf') { const p = [[0, KOPF - 0.02, -0.185], [0.015, KOPF - 0.1, -0.235], [0.04, KOPF - 0.2, -0.225], [0.07, KOPF - 0.31, -0.19]]; for (let i = 0; i < 9; i++) { const t = i / 8 * 2.99, k = Math.floor(t), q = t - k, A = p[k], E = p[k + 1]; b.kugel(0.043 - i * 0.0018, 0.032, 0.036, A[0] + (E[0] - A[0]) * q + (i % 2 ? 0.012 : -0.012), A[1] + (E[1] - A[1]) * q, A[2] + (E[2] - A[2]) * q, i % 2 ? c : hell, 7, 5); } b.kugel(0.026, 0.018, 0.026, 0.074, KOPF - 0.335, -0.185, v.familie ? v.k[1] : '#d6442f', 7, 4); b.kugel(0.026, 0.038, 0.026, 0.078, KOPF - 0.37, -0.185, c, 7, 5); } else { b.schlauch([[0, KOPF + 0.06, -0.17], [0, KOPF + 0.07, -0.25], [0, KOPF - 0.04, -0.28], [0.01, KOPF - 0.17, -0.25]], (t) => 0.024 + Math.sin(t * 3) * 0.028, 8, (t) => t < 0.1 ? '#3a3532' : c); } b.w = [K.kopf, 0, 1]; }
  if (art === 'zoepfe') { kappe(linie(0.5, 0, -0.6), () => 0.11); for (const s of [1, -1]) { b.kugel(0.028, 0.028, 0.028, s * 0.2, KOPF - 0.01, -0.05, v.familie ? v.k[1] : '#d6442f', 7, 5); b.schlauch([[s * 0.2, KOPF - 0.01, -0.05], [s * 0.255, KOPF - 0.03, -0.05], [s * 0.265, KOPF - 0.12, -0.04], [s * 0.235, KOPF - 0.22, -0.03]], (t) => 0.02 + Math.sin(t * 2.9) * 0.032, 8, (t) => t > 0.5 ? hell : c); } }
}

function hut(b, v, C1, C2) {
  const y = KOPF, h = v.hut, kippe = (rx, rz, fn) => b.in(0, y + 0.1, 0, 0, fn, rx, rz);
  if (h === 'party') kippe(-0.12, -0.2, () => { const f = ['#e4573d', '#ffd257']; for (let i = 0; i < 6; i++) { const t = i / 6, e = (i + 1) / 6, R = (q) => 0.128 * (1 - q) + 0.004; b.dreh([[R(t), 0.075 + t * 0.31], [R(e), 0.075 + e * 0.31]], 0, 0, 0, f[i % 2], 16); } for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; b.kugel(0.021, 0.018, 0.021, Math.sin(a) * 0.13, 0.078, Math.cos(a) * 0.13, i % 2 ? '#fffaf0' : '#3f9aa3', 5, 3); } for (let i = 0; i < 9; i++) { const a = i * 2.4, u = 0.13 + (i % 3) * 0.075, R = 0.128 * (1 - (u - 0.075) / 0.31) + 0.003; b.kugel(0.013, 0.013, 0.013, Math.sin(a) * R, u, Math.cos(a) * R, '#fffaf0', 5, 3); } b.kugel(0.042, 0.042, 0.042, 0, 0.39, 0, '#3f9aa3', 9, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.kugel(0.016, 0.016, 0.016, Math.sin(a) * 0.036, 0.4, Math.cos(a) * 0.036, '#fffaf0', 4, 3); } });
  if (h === 'stroh' || h === 'sonnenhut') kippe(-0.1, 0.05, () => { const gross = h === 'sonnenhut', R = gross ? 0.37 : 0.31, c = gross ? '#fbeccb' : '#e6bd6a'; b.netz(24, 6, (i, k) => { const a = i / 24 * Math.PI * 2, p = [[R, -0.012 + 0.025 * Math.sin(a * 2)], [R - 0.004, 0.004 + 0.025 * Math.sin(a * 2)], [0.205, 0.012], [0.185, 0.09], [0.15, 0.14], [0.07, 0.155], [0, 0.155]][k]; return [Math.sin(a) * p[0], p[1], Math.cos(a) * p[0], heller(c, (k + i) % 2 ? 0.92 : 1.05)]; }); b.dreh([[R, -0.012], [0.19, 0.0]], 0, 0, 0, heller(c, 0.75), 24); b.dreh([[0.209, 0.012], [0.196, 0.06]], 0, 0, 0, gross ? C1 : '#c9473a', 20); if (gross) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; b.kugel(0.026, 0.026, 0.02, 0.13 + Math.sin(a) * 0.03, 0.05 + Math.cos(a) * 0.03, 0.16, '#e98fa0', 6, 4); } });
  if (h === 'muetze') kippe(-0.12, 0, () => { b.dreh([[0.198, -0.02], [0.212, 0.0], [0.212, 0.045], [0.198, 0.06]], 0, 0, 0, C2, 18); b.netz(18, 4, (i, k) => { const a = i / 18 * Math.PI * 2, R = [0.2, 0.19, 0.14, 0.07, 0][k], q = 1 + 0.03 * Math.sin(a * 9); return [Math.sin(a) * R * q, [0.05, 0.1, 0.16, 0.19, 0.195][k], Math.cos(a) * R * q, i % 2 ? '#3f6d8a' : '#4f86a8']; }); b.kugel(0.05, 0.05, 0.05, 0, 0.23, 0, '#fffaf0', 9, 7); });
  if (h === 'baske') kippe(-0.05, 0.3, () => { b.kugel(0.225, 0.075, 0.215, 0.02, 0.085, -0.01, '#a8323a', 18, 8); b.rolle(0.009, 0.03, 0.02, 0.15, -0.01, '#a8323a', 6); });
  if (h === 'schieber') kippe(-0.08, 0, () => { b.netz(20, 5, (i, k) => { const a = i / 20 * Math.PI * 2, R = [0.196, 0.222, 0.215, 0.13, 0][k > 4 ? 4 : k], z = Math.cos(a); return [Math.sin(a) * R, [0, 0.03, 0.085, 0.13, 0.142, 0.142][k] - (z > 0 ? z * 0.03 * (k > 1 ? 1 : 0) : 0), z * R * 1.04 + 0.012, (i >> 1) % 2 ? '#8a7a5a' : '#776849']; }); b.netz(10, 2, (i, k) => { const a = (i / 10 - 0.5) * 2.1, R = 0.19 + k * 0.045; return [Math.sin(a) * R, 0.012 - k * 0.012, Math.cos(a) * R + k * 0.03, '#6a5c40']; }, { rund: false, weg: [0, 1, 0] }); b.kugel(0.015, 0.01, 0.015, 0, 0.145, 0.012, '#6a5c40', 6, 3); });
  if (h === 'melone') kippe(-0.1, -0.06, () => { b.dreh([[0.185, 0.0], [0.262, -0.004], [0.278, 0.018], [0.262, 0.016], [0.198, 0.016]], 0, 0, 0, '#4a3a34', 22); b.kugel(0.2, 0.165, 0.2, 0, 0.02, 0, '#54433c', 18, 7, 0.5, 1); b.dreh([[0.203, 0.018], [0.2, 0.056]], 0, 0, 0, '#5d8f5a', 18); });
  if (v.extra === 'schleife' && !h) { const c = v.k[0] === 'weste' ? '#d6442f' : C2, z = 0.06; for (const s of [1, -1]) b.netz(8, 4, (i, k) => { const a = i / 8 * Math.PI * 2, t = k / 4, r = 0.012 + Math.sin(t * 2.4) * 0.045; return [0.09 + s * (0.008 + t * 0.09), y + 0.215 + Math.sin(a) * r, z + Math.cos(a) * r * 0.5, k === 4 ? heller(c, 0.8) : c]; }); b.kugel(0.022, 0.024, 0.02, 0.09, y + 0.215, z, heller(c, 0.85), 7, 5); }
  if (h === 'blumen') for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2, x = Math.sin(a) * 0.19, z = Math.cos(a) * 0.187, q = y + 0.115 + Math.cos(a) * 0.012; b.kugel(0.03, 0.026, 0.03, x, q, z, ['#e98fa0', '#fffaf0', '#f0b93f'][i % 3], 7, 4); b.kugel(0.012, 0.012, 0.012, x * 1.1, q + 0.018, z * 1.1, '#e0a13a', 5, 3); b.kugel(0.02, 0.012, 0.026, x * 0.98, q - 0.022, z * 0.98, '#5d8f5a', 5, 3); }
  if (h === 'cap') kippe(-0.08, 0, () => { b.kugel(0.203, 0.15, 0.2, 0, 0.0, 0, (x, q, z) => z > 0.3 ? rgb('#fffaf0') : rgb('#e8883a'), 18, 7, 0.48, 1); b.netz(10, 3, (i, k) => { const a = (i / 10 - 0.5) * 1.9, R = 0.19 + k * 0.05; return [Math.sin(a) * R * 0.92, 0.012 - k * 0.008 - Math.abs(Math.sin(a)) * 0.02, Math.cos(a) * R + k * 0.02, k ? '#e8883a' : '#c96a24']; }, { rund: false, weg: [0, 1, 0] }); b.kugel(0.016, 0.012, 0.016, 0, 0.152, 0, '#fffaf0', 6, 4); });
 }

function bart(b, v, c, auf) {
  const a = v.bart, y = KOPF - 0.068; if (!a) return; const hell = heller(c, 1.15), S = (n, dick, lang, hoch) => { for (const s of [1, -1]) b.schlauch([[s * 0.004, y + 0.003, auf(0.004, 0.066) + 0.014], [s * 0.035, y + 0.002, auf(0.035, 0.066) + 0.013], [s * lang * 0.7, y - 0.012, auf(lang * 0.7, 0.08) + 0.009], [s * lang, y - 0.012 + hoch, auf(Math.min(0.13, lang), 0.075) + 0.008]], (t) => dick * (1 - t * t * 0.75), 7, (t) => t > 0.6 ? hell : c); };
  if (a === 'schnauzer') S(0, 0.021, 0.075, -0.012); if (a === 'opa') S(0, 0.031, 0.098, -0.014); if (a === 'zwirbel') S(0, 0.017, 0.115, 0.038);
  if (a === 'voll') { b.netz(18, 8, (i, k) => { const w = (i / 18 - 0.5) * Math.PI * 1.04, q = -0.98 + k / 8 * 0.98, s = Math.sqrt(1 - q * q), x = Math.sin(w) * s, vorn = Math.cos(w), offen = q > -0.62 + Math.abs(w) * 0.42 && Math.abs(w) < 1.25, d = offen ? 0.93 : 1.09 + 0.05 * Math.max(0, -q) * vorn; return [x * KR[0] * d * 0.98, KOPF + q * KR[1] * (d > 1 ? d + 0.04 : d), vorn * s * KR[2] * d, (i + k) % 2 ? c : heller(c, 1.16)]; }, { rund: false }); S(0, 0.017, 0.07, -0.02); }
  if (a === 'ziege') { b.kugel(0.036, 0.045, 0.026, 0, KOPF - 0.168, auf(0, 0.15) + 0.004, c, 8, 6); S(0, 0.0125, 0.052, -0.014); }
}
function brille(b, art, auf) {
  const c = { rund: '#5a3a24', eckig: '#2f2b2a', katze: '#c9473a', sonne: '#26222a', gross: '#6a4428' }[art], R = art === 'gross' ? 0.056 : art === 'sonne' ? 0.05 : 0.049, z = auf(0.066, 0.02) + 0.017;
  for (const s of [1, -1]) { const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2, e = art === 'eckig' ? 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)), 0.78) : 1; p.push([s * 0.067 + Math.sin(a) * R * e, KOPF + 0.016 + Math.cos(a) * R * 0.95 * (art === 'eckig' ? e * 0.86 : 1) + (art === 'katze' ? Math.max(0, Math.sin(a) * s) * 0.018 : 0), z - Math.abs(Math.sin(a) * R * e + 0.0) * 0.1 - Math.max(0, Math.sin(a) * s) * 0.018]); } b.schlauch(p, art === 'gross' ? 0.0085 : 0.0068, 5, c, { zu: false }); if (art === 'sonne') b.kugel(R, R * 0.95, 0.008, s * 0.067, KOPF + 0.016, z - 0.006, '#33303a', 12, 4); b.schlauch([[s * (0.067 + R), KOPF + 0.026, z - 0.024], [s * 0.172, KOPF + 0.026, 0.07], [s * 0.19, KOPF + 0.02, -0.01]], 0.0058, 4, c); }
  b.schlauch([[-0.02, KOPF + 0.024, z + 0.002], [0, KOPF + 0.031, z + 0.006], [0.02, KOPF + 0.024, z + 0.002]], 0.0062, 4, c);
}

// ---------- Bewegung ----------
// Haltung als Zahlenliste: Hüfte (Höhe, vor, Neigung), Rumpf (x, y, z), Kopf (x, y, z), Arme (vor, seitlich, innen, Ellbogen), Füße (vor, hoch, Kippen), Brauen
const N = { hy: 0, hz: 1, hx: 2, bx: 3, by: 4, bz: 5, kx: 6, ky: 7, kz: 8, l1: 9, l2: 10, l3: 11, l4: 12, r1: 13, r2: 14, r3: 15, r4: 16, fl: 17, flh: 18, flk: 19, fr: 20, frh: 21, frk: 22, br: 23 }, NN = 24;
const DAUER = { reden: 1, rauswurf: 1 };
const dingSpeicher = new Map();
export const dingeFrei = () => { for (const g of dingSpeicher.values()) g.dispose(); dingSpeicher.clear(); };
const dingG = (k) => { if (!dingSpeicher.has(k)) dingSpeicher.set(k, dingGeometrie(k)); return dingSpeicher.get(k); };

export class Figur {
  constructor(d, stoff, dingStoff) {
    const { g, v } = koerper(d); this.id = d.id; this.v = v; this.g = v.g || 1; this.dingStoff = dingStoff; this.saat = zufall((Number(d.aussehen) || 0) * 31 + String(d.id).split('').reduce((s, c) => s * 7 + c.charCodeAt(0), 3) % 9973); this.t0 = this.saat() * 50;
    const kn = this.kn = Array.from({ length: 17 }, () => new Bone()), setz = (i, e, x, y, z) => { kn[i].position.set(x, y, z); if (e !== null) kn[e].add(kn[i]); };
    const sx = (v.w ? 0.158 : 0.176) + (v.dick || 0) * 0.012, B = 0.74;
    setz(0, null, 0, HY, 0); setz(1, 0, 0, B - HY, 0); setz(2, 1, 0, 1.13 - B, -0.005); setz(3, 2, 0, KOPF + 0.012 - 1.13, 0.005); setz(4, 2, 0, KOPF - 0.1 - 1.13, 0.165); setz(16, 2, 0, KOPF + 0.08 - 1.13, 0.1);
    for (const [s, o, u, l, sch, f] of [[1, 5, 6, 9, 10, 13], [-1, 7, 8, 11, 12, 14]]) { setz(o, 1, s * sx, SY - B, 0); setz(u, o, 0, -O, 0); setz(l, 0, s * 0.086, 0, 0); setz(sch, l, 0, KY - HY, 0); setz(f, sch, 0, AY - KY, 0); kn[o].rotation.order = 'YXZ'; }
    const q = g.userData.beule; setz(15, 1, q[0], q[1] - B, q[2] - 0.05);
    const m = this.netz = new SkinnedMesh(g, stoff); m.add(kn[0]); m.updateMatrixWorld(true); m.bind(new Skeleton(kn)); m.boundingSphere = new Sphere(new Vector3(0, 0.85, 0), 1.3); m.castShadow = true; m.receiveShadow = true;
    m.onBeforeShadow = (r, o, c, s, geo) => geo.setDrawRange(0, geo.userData.schatten); m.onAfterShadow = (r, o, c, s, geo) => geo.setDrawRange(0, !this.fern ? Infinity : this.d.beule ? geo.userData.fern : geo.userData.ohneBeule);
    kn[4].scale.set(0.02, 0.02, 0.02); kn[15].scale.setScalar(0.001);
    this.p = new Float32Array(NN); this.z = new Float32Array(NN); this.x = 0; this.zz = 0; this.w = 0; this.phase = this.saat(); this.gang = 0; this.v0 = 0; this.versatz = [0, 0]; this.platz = [0, 0]; this.lidZeit = 1 + this.saat() * 4; this.lid = 1; this.mund = 0; this.redet = 0; this.beule = 0; this.klein = 0.01; this.weg = [[0, 0]]; this.len = [0]; this.t = 0; this.neu = true; this.steht = 0; this.sitz = 0;
    this.daten(d); this.haltung(0, 0); this.p.set(this.z);
  }
  daten(d) { const alt = this.d; this.d = { ...alt, ...d }; if (!alt || d.weg !== undefined || d.von !== undefined) this.geh(this.d); this.trage(); }
  geh({ von, weg = [], t, blick }) {
    if (!Array.isArray(von)) return; const p = [von, ...(weg || [])], len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    if (blick !== undefined) this.d.blick = blick;
    this.weg = p; this.len = len; this.t = t ?? this.t; this.neuerWeg = !this.neu; Object.assign(this.d, { von, weg, t: this.t });
  }
  ort(jetzt) { // [x, z, läuft]
    const s = Math.max(0, (jetzt - this.t) / 1000 * TEMPO), l = this.len, n = l.length - 1; if (!n || s >= l[n]) return [this.weg[n][0], this.weg[n][1], false];
    let i = 1; while (l[i] < s) i++; const a = this.weg[i - 1], b = this.weg[i], q = l[i] - l[i - 1] ? (s - l[i - 1]) / (l[i] - l[i - 1]) : 1; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, true];
  }
  trage() {
    const d = this.d, k = d.tut === 'telefon' ? 'hoerer' : d.traegt && DINGE[d.traegt] ? d.traegt : d.tut === 'naschen' ? 'keks' : d.tut === 'lesen' && !this.wand ? 'zettel' : null, soll = this.lampe && (!k || DINGE[k].halt === 'beide') ? 'lampe' : k; this.zeig('ding', k); this.zeig('licht', this.lampe && !(k && DINGE[k].halt === 'hand') ? 'lampe' : null); return soll;
  }
  zeig(platz, k) {
    const alt = this[platz]; if (alt?.k === k || (!alt && !k)) return; if (alt) { alt.m.removeFromParent(); this[platz] = null; } if (!k) return;
    const m = new Mesh(dingG(k), this.dingStoff); m.castShadow = DINGE[k].halt === 'beide'; if (DINGE[k].halt === 'beide') { m.position.set(0, 0.09, 0.36); this.kn[K.brust].add(m); } else { m.position.set(0, -U - 0.05, 0.02); this.kn[k === 'lampe' ? K.unterL : K.unterR].add(m); } this[platz] = { k, m };
  }
  haltung(t, v) {
    const z = this.z, d = this.d, T = t + this.t0, S = Math.sin, tut = this.gang > 0.5 ? null : d.tut; z.fill(0);
    z[N.fl] = 0.015; z[N.fr] = -0.015; z[N.l2] = 0.13 + (this.v.dick || 0) * 0.13; z[N.r2] = z[N.l2]; z[N.l4] = -0.22; z[N.r4] = -0.22;
    // Stehen: atmen, Gewicht verlagern, umschauen
    const atem = S(T * 1.7); z[N.hy] = -0.008 + atem * 0.003; z[N.bx] = atem * 0.014; z[N.bz] = S(T * 0.55) * 0.025; z[N.kx] = -0.1; const um = S(T * 0.37) + S(T * 0.23 + 2); z[N.ky] = Math.abs(um) > 0.9 ? Math.sign(um) * 0.55 : 0; z[N.kz] = S(T * 0.6) * 0.04;
    if (this.sitz > 0.5) { const h = this.sitz > 1 ? 0.555 : 0.56; z[N.hy] = h - HY; z[N.fl] = 0.33; z[N.fr] = 0.31; z[N.bx] = this.sitz === 2 ? -0.12 : atem * 0.014; z[N.l1] = z[N.r1] = -0.55; z[N.l4] = z[N.r4] = -0.75; z[N.l3] = -0.15; z[N.r3] = 0.15; }
    if (tut === 'pc') { z[N.bx] = 0.1; z[N.kx] = -0.02; z[N.ky] = S(T * 0.8) * 0.12; z[N.l1] = -0.62 + S(T * 13) * 0.03; z[N.r1] = -0.62 + S(T * 11 + 1) * 0.03; z[N.l4] = -0.92 + S(T * 15) * 0.09; z[N.r4] = -0.92 + S(T * 17 + 2) * 0.09; z[N.l3] = -0.2; z[N.r3] = 0.12; }
    else if (tut === 'telefon') { z[N.r1] = -0.75; z[N.r2] = 0.55; z[N.r3] = -0.1; z[N.r4] = -2.25; z[N.kz] = -0.16; z[N.ky] = S(T * 0.7) * 0.25; z[N.l1] = -0.5 + S(T * 2.3) * 0.25; z[N.l4] = -1.2 + S(T * 2.9) * 0.3; z[N.l2] = 0.3; z[N.bz] = S(T * 1.1) * 0.04; }
    else if (tut === 'lesen') { if (this.wand) { z[N.kx] = -0.16 + S(T * 1.1) * 0.05; z[N.ky] = S(T * 0.9) * 0.28; z[N.r1] = -0.95; z[N.r3] = 0.5; z[N.r4] = -2.0; z[N.l1] = -0.45; z[N.l3] = -0.5; z[N.l4] = -1.45; z[N.bx] = 0.05; } else { z[N.kx] = 0.22; z[N.ky] = S(T * 1.2) * 0.14; z[N.r1] = -0.6; z[N.r3] = 0.3; z[N.r4] = -1.25; z[N.l1] = -0.55; z[N.l3] = -0.35; z[N.l4] = -1.2; } }
    else if (tut === 'naschen') { const q = (S(T * 3.2) + 1) / 2, h = q * q * (3 - 2 * q); z[N.r1] = -0.55 - h * 0.62; z[N.r3] = 0.25 + h * 0.3; z[N.r4] = -1.1 - h * 0.98; z[N.kx] = 0.02 - h * 0.1; z[N.l1] = -0.3; z[N.l4] = -0.9; z[N.l3] = -0.3; z[N.bx] = 0.03; }
    else if (tut === 'tisch' || tut === 'klau') { const q = tut === 'klau' ? 7 : 5; z[N.bx] = 0.2; z[N.kx] = tut === 'klau' ? -0.1 : 0.14; z[N.ky] = tut === 'klau' ? Math.sign(S(T * 2.1)) * 0.75 : S(T * 1.1) * 0.12; z[N.r1] = -0.75 + S(T * q) * 0.16; z[N.r3] = 0.2 + Math.cos(T * q) * 0.22; z[N.r4] = -0.75 + S(T * q + 1) * 0.12; z[N.l1] = -0.7; z[N.l3] = -0.15; z[N.l4] = -0.8 + S(T * q * 0.5) * 0.08; }
    else if (tut === 'reden') { z[N.r1] = -0.55 + S(T * 2.4) * 0.3; z[N.r2] = 0.35; z[N.r4] = -1.25 + S(T * 3.1) * 0.35; z[N.l1] = -0.35 + S(T * 1.9 + 1) * 0.25; z[N.l4] = -1.0 + S(T * 2.7) * 0.3; z[N.l2] = 0.3; z[N.kx] = -0.08 + S(T * 4) * 0.05; z[N.ky] = S(T * 1.3) * 0.12; z[N.br] = 0.5 + S(T * 2) * 0.5; z[N.bz] = S(T * 1.4) * 0.04; }
    else if (tut === 'rauswurf') { const q = (S(T * 6) + 1) / 2; z[N.bx] = 0.22 + q * 0.1; z[N.r1] = -1.5; z[N.r4] = -0.15 - (1 - q) * 0.5; z[N.r3] = 0.05; z[N.l1] = -0.5; z[N.l2] = 0.6; z[N.l4] = -1.7; z[N.fl] = 0.15; z[N.fr] = -0.13; z[N.hz] = 0.03; z[N.br] = -1; z[N.kx] = -0.18; }
    const k = this.ding?.k, dg = k && DINGE[k];
    if (this.gang > 0.02) { // Laufen: Füße stehen auf dem Boden still, solange sie ihn berühren
      const g = this.gang, C = 1.25, D = 0.37, fuss = (o) => { const q = (this.phase + o) % 1; if (q < D) { const u = q / D; return [C * D * (0.5 - u), u > 0.78 ? (u - 0.78) * 0.12 : 0, u < 0.2 ? -(0.2 - u) * 1.6 : u > 0.72 ? (u - 0.72) * 2 : 0]; } const u = (q - D) / (1 - D), e = u * u * (3 - 2 * u); return [C * D * (e - 0.5), 0.026 * (1 - u) + S(u * Math.PI) * 0.135, 0.56 * (1 - u) * (1 - u) + S(u * 3) * 0.35 - 0.32 * u * u]; };
      const L = fuss(0), R = fuss(0.5), w = this.phase * Math.PI * 2, schw = S(w + 1.15);
      const mi = (i, q) => { z[i] += (q - z[i]) * g; };
      mi(N.fl, L[0]); mi(N.flh, L[1]); mi(N.flk, L[2]); mi(N.fr, R[0]); mi(N.frh, R[1]); mi(N.frk, R[2]); mi(N.hy, -0.05 + Math.cos(w * 2 - 0.9) * -0.02); mi(N.hx, 0.03); mi(N.bx, 0.12); mi(N.by, schw * 0.14); mi(N.bz, 0); mi(N.kx, -0.18); mi(N.ky, -schw * 0.1); mi(N.kz, S(w * 2) * 0.02);
      mi(N.l1, -0.1 - schw * 0.78); mi(N.r1, -0.1 + schw * 0.78); mi(N.l4, -0.95 - Math.max(0, schw) * 0.4); mi(N.r4, -0.95 - Math.max(0, -schw) * 0.4); mi(N.l2, 0.16 + (this.v.dick || 0) * 0.12); mi(N.r2, 0.16 + (this.v.dick || 0) * 0.12); mi(N.l3, 0); mi(N.r3, 0);
    }
    if (dg?.halt === 'beide') { const q = k === 'girlande' ? 0.35 : 0; z[N.l1] = z[N.r1] = -0.5; z[N.l2] = z[N.r2] = 0.1 + q; z[N.l3] = -0.18 + q; z[N.r3] = 0.18 - q; z[N.l4] = z[N.r4] = -0.98; z[N.bx] = Math.min(z[N.bx], 0) - 0.05; z[N.by] *= 0.3; }
    else if (k === 'giesskanne') { if (tut) { z[N.r1] = -0.95 + S(T * 2) * 0.06; z[N.r4] = -0.35; z[N.r3] = 0.2; z[N.bx] = 0.12; } else { z[N.r1] = z[N.r1] * 0.3 - 0.1; z[N.r4] = -0.35; z[N.r2] += 0.12; } }
    else if (k === 'muell') { z[N.r1] = z[N.r1] * 0.3; z[N.r4] = -0.12; z[N.r2] += 0.16; z[N.bz] -= 0.05; }
    else if (k === 'flasche' && !tut) { z[N.r1] = -0.4 + z[N.r1] * 0.25; z[N.r4] = -1.1; z[N.r3] = 0.1; }
    if (this.licht) { z[N.l1] = -0.75 + S(T * 1.3) * 0.05; z[N.l4] = -0.75; z[N.l3] = -0.05; z[N.l2] = 0.1; }
    if (this.redet > 0 && !tut) { z[N.r1] += -0.4; z[N.r4] += -0.75 + S(T * 3) * 0.25; z[N.br] += 0.6; z[N.kx] -= 0.03; }
  }
  // Ein Bild weiter. zoom: 0.01..1 beim Erscheinen
  tick(dt, t, jetzt, andere, ruhig) {
    const [zx, zz, laeuft] = this.ort(jetzt), d = this.d; if (this.neu) { this.neu = false; this.x = zx; this.zz = zz; this.w = (Number(d.blick) || 0) * Math.PI / 180; this.gang = laeuft ? 1 : 0; }
    else if (this.neuerWeg) { this.neuerWeg = false; const [vx, vz] = this.grund || [zx, zz], e = [vx - zx, vz - zz]; this.versatz = Math.hypot(...e) > 3.5 ? [0, 0] : e; }
    const ab = Math.exp(-dt * 7); this.versatz[0] *= ab; this.versatz[1] *= ab; this.grund = [zx + this.versatz[0], zz + this.versatz[1]];
    this.steht = laeuft ? 0 : this.steht + dt; const [ox, oz] = laeuft ? [0, 0] : andere, q = 1 - Math.exp(-dt * 6); this.platz[0] += (ox - this.platz[0]) * q; this.platz[1] += (oz - this.platz[1]) * q;
    const nx = this.grund[0] + this.platz[0], nz = this.grund[1] + this.platz[1], dx = nx - this.x, dz = nz - this.zz, weg = Math.hypot(dx, dz), v = dt > 0 ? weg / dt : 0; this.x = nx; this.zz = nz;
    this.v0 += (Math.min(v, 6) - this.v0) * (1 - Math.exp(-dt * 16)); this.gang += (Math.min(1, Math.max(0, this.v0 - 0.12) / 1.1) - this.gang) * (1 - Math.exp(-dt * 18)); this.phase = (this.phase + weg / this.g / 1.25) % 1;
    let ziel = this.drehe ?? (Number(d.blick) || 0) * Math.PI / 180; if (this.v0 > 0.5 && weg > 1e-4) ziel = Math.atan2(dx, dz); let dw = ziel - this.w; dw = ((dw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; this.w += dw * (1 - Math.exp(-dt * (this.v0 > 0.5 ? 13 : 9)));
    if (!this.netz.visible) { this.netz.position.set(this.x, 0, this.zz); this.redet = Math.max(0, this.redet - dt); return; }
    this.haltung(t, v); const p = this.p, z = this.z, e = 1 - Math.exp(-dt * 15), f = Math.max(e, this.gang); for (let i = 0; i < NN; i++) p[i] += (z[i] - p[i]) * (i >= N.fl && i <= N.frk ? f : i === 0 ? Math.max(e, this.gang * 0.8) : e);
    const kn = this.kn, s = this.g; this.klein += (1 - this.klein) * (ruhig ? 1 : 1 - Math.exp(-dt * 9)); const m = this.netz; m.position.set(this.x, 0, this.zz); m.rotation.y = this.w; m.scale.setScalar(s * this.klein);
    const hY = HY + p[N.hy]; kn[0].position.set(0, hY, p[N.hz]); kn[0].rotation.x = p[N.hx]; kn[1].rotation.set(p[N.bx], p[N.by], p[N.bz]); kn[2].rotation.set(p[N.kx], p[N.ky], p[N.kz]);
    kn[5].rotation.set(p[N.l1], p[N.l3], p[N.l2]); kn[6].rotation.x = p[N.l4]; kn[7].rotation.set(p[N.r1], p[N.r3], -p[N.r2]); kn[8].rotation.x = p[N.r4];
    for (const [o, u, fu, a, h, kipp] of [[9, 10, 13, p[N.fl], p[N.flh], p[N.flk]], [11, 12, 14, p[N.fr], p[N.frh], p[N.frk]]]) { const y = hY - (AY + h), zf = a - p[N.hz], L1 = HY - KY, L2 = KY - AY, D = Math.min(L1 + L2 - 0.0005, Math.max(0.12, Math.hypot(y, zf))), w = Math.atan2(zf, y), c1 = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))), kn2 = Math.PI - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)))), h1 = -(w + c1); kn[o].rotation.x = h1 - p[N.hx]; kn[u].rotation.x = kn2; kn[fu].rotation.x = -(h1 + kn2) + kipp; }
    // Gesicht
    this.lidZeit -= dt; if (this.lidZeit < 0) { this.lidZeit = this.saat() < 0.2 ? 0.25 : 1.8 + this.saat() * 4; this.zu = 0.13; } this.zu = Math.max(0, (this.zu || 0) - dt); this.lid += ((this.zu > 0 ? 0.08 : 1) - this.lid) * (1 - Math.exp(-dt * 38)); kn[3].scale.y = this.lid;
    this.redet = Math.max(0, this.redet - dt); const kaut = d.tut === 'naschen' && this.gang < 0.3, sp = this.redet > 0 || ((d.tut === 'telefon' || d.tut === 'reden') && this.gang < 0.3) ? 0.45 + 0.55 * Math.abs(Math.sin(t * 11 + this.t0) * Math.sin(t * 6.3)) : kaut ? 0.35 * Math.abs(Math.sin(t * 9)) : 0; this.mund += (sp - this.mund) * (1 - Math.exp(-dt * 25)); const o = this.mund > 0.06; kn[4].scale.set(o ? 0.75 + this.mund * 0.3 : 0.01, o ? this.mund : 0.01, o ? 1 : 0.01); kn[16].position.y = KOPF + 0.08 - 1.13 + p[N.br] * 0.012;
    this.beule += ((d.beule ? 1 : 0.001) - this.beule) * (1 - Math.exp(-dt * 10)); kn[15].scale.setScalar(this.beule);
  }
  ende() { this.netz.removeFromParent(); this.netz.geometry.dispose(); this.netz.skeleton.dispose(); }
}
