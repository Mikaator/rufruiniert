// Opas Haus: gemeinsamer Plan für Server (Wege, Reichweiten) und 3D-Ansicht (Wände, Möbel, Figuren).
// Meter, x nach rechts, z nach vorn (zur Kamera), y nach oben. Rein und ohne DOM.
//
//            z=-6 ┌──────────────┬────────────┐
//                 │  Wohnzimmer  │   Küche    │
//            z= 0 ├────── ───────┴──── ───────┤
//                 │           Flur            │ Haustür rechts
//            z= 3 ├───────── ─────────────────┤
//                 │  Schlafzimmer │  Garten    │
//            z= 7 └───────────────┴────────────┘
export const RAEUME = {
  wohnzimmer: { name: 'Wohnzimmer', x1: -8, x2: 1, z1: -6, z2: 0 },
  kueche: { name: 'Küche', x1: 1, x2: 8, z1: -6, z2: 0 },
  flur: { name: 'Flur', x1: -8, x2: 8, z1: 0, z2: 3 },
  schlafzimmer: { name: 'Schlafzimmer', x1: -8, x2: -1, z1: 3, z2: 7 },
  garten: { name: 'Vorgarten', x1: -1, x2: 12, z1: 3, z2: 7, draussen: true },
  strasse: { name: 'Straße', x1: 8, x2: 12, z1: -6, z2: 3, draussen: true },
};
// Durchgänge: Mitte der Öffnung und die beiden Räume. breite in Metern, achse = Richtung der Wand
export const TUEREN = {
  wohnen: { a: 'wohnzimmer', b: 'flur', x: -3, z: 0, breite: 1.4, achse: 'x' },
  kochen: { a: 'kueche', b: 'flur', x: 5, z: 0, breite: 1.4, achse: 'x' },
  schlafen: { a: 'schlafzimmer', b: 'flur', x: -4, z: 3, breite: 1.2, achse: 'x' },
  haustuer: { a: 'flur', b: 'strasse', x: 8, z: 1.5, breite: 1.2, achse: 'z' },
  terrasse: { a: 'flur', b: 'garten', x: 3, z: 3, breite: 1.2, achse: 'x' },
  gartentor: { a: 'garten', b: 'strasse', x: 10, z: 3, breite: 1.6, achse: 'x' },
};
// Stationen: Hier kann man etwas tun. x/z ist der Standplatz der Figur, blick der Winkel (0 = nach vorn zur Kamera, im Uhrzeigersinn, Grad),
// mx/mz die Mitte des Möbels
export const STATIONEN = {
  pc: { raum: 'wohnzimmer', name: 'Opas PC', x: -6, z: -4.1, blick: 180, mx: -6, mz: -5.3 },
  steckdose: { raum: 'wohnzimmer', name: 'Steckdose', x: -4.3, z: -5.2, blick: 180, mx: -4.3, mz: -5.9 },
  telefon: { raum: 'flur', name: 'Telefon', x: -0.5, z: 0.95, blick: 180, mx: -0.5, mz: 0.35 },
  sofa: { raum: 'wohnzimmer', name: 'Sofa', x: -2.4, z: -2.6, blick: 270, mx: -1.4, mz: -2.6 },
  pflanze: { raum: 'wohnzimmer', name: 'Zimmerpalme', x: 0.2, z: -5.2, blick: 0, mx: 0.2, mz: -5.5 },
  herd: { raum: 'kueche', name: 'Herd', x: 3, z: -4.8, blick: 180, mx: 3, mz: -5.6 },
  kuehlschrank: { raum: 'kueche', name: 'Kühlschrank', x: 6.8, z: -4.8, blick: 180, mx: 6.8, mz: -5.5 },
  keksdose: { raum: 'kueche', name: 'Keksdose', x: 5, z: -4.8, blick: 180, mx: 5, mz: -5.6 },
  kuechentisch: { raum: 'kueche', name: 'Küchentisch', x: 3.6, z: -1.6, blick: 180, mx: 3.6, mz: -2.7 },
  pinnwand: { raum: 'flur', name: 'Pinnwand', x: 2.2, z: 0.9, blick: 180, mx: 2.2, mz: 0.05 },
  sicherung: { raum: 'flur', name: 'Sicherungskasten', x: -7, z: 0.95, blick: 180, mx: -7, mz: 0.1 },
  tuer: { raum: 'flur', name: 'Haustür', x: 7, z: 1.5, blick: 90, mx: 7.9, mz: 1.5 },
  klingel: { raum: 'strasse', name: 'Klingel', x: 8.9, z: 1.5, blick: 270, mx: 8.1, mz: 0.7 },
  schrank: { raum: 'schlafzimmer', name: 'Kleiderschrank', x: -6.6, z: 5, blick: 270, mx: -7.6, mz: 5 },
  sparschwein: { raum: 'schlafzimmer', name: 'Sparschwein', x: -2.2, z: 5.6, blick: 90, mx: -1.4, mz: 5.6 },
  gebuesch: { raum: 'garten', name: 'Gebüsch', x: 6, z: 6, blick: 0, mx: 6, mz: 6.3 },
  lieferwagen: { raum: 'strasse', name: 'Lieferwagen', x: 10.4, z: -3, blick: 90, mx: 11.4, mz: -3 },
};
// Hindernisse (Rechtecke am Boden), die man umgeht: [x1, z1, x2, z2]
export const HINDERNISSE = [
  [-7.2, -6, -4.9, -4.7], [-1.9, -3.7, -0.9, -1.5], [-4.4, -3.2, -2.9, -2.0], [2.4, -3.3, 4.8, -2.1],
  [1.6, -6, 7.6, -5.2], [-1, 0, 0, 0.6], [-8, 4, -7.1, 6], [-5.6, 5.3, -3.6, 7], [-1.8, 5.1, -1, 6.1], [10.9, -4.6, 12, -1.4],
];
export const TEMPO = 2.6;      // Meter pro Sekunde
export const RADIUS = 0.3;     // Platz, den eine Figur braucht

export const raumVon = (x, z) => Object.keys(RAEUME).find((k) => { const r = RAEUME[k]; return x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2; }) || null;

// ---------- Wegsuche auf einem Raster (0,25 m) ----------
const F = 0.25, X0 = -8, Z0 = -6, NX = 80, NZ = 52;
const mitte = (i, j) => [X0 + (i + 0.5) * F, Z0 + (j + 0.5) * F];
const zelle = (x, z) => [Math.max(0, Math.min(NX - 1, Math.floor((x - X0) / F))), Math.max(0, Math.min(NZ - 1, Math.floor((z - Z0) / F)))];
let raster = null;
export function frei(x, z) {
  const r = raumVon(x, z); if (!r) return false;
  if (HINDERNISSE.some(([a, b, c, d]) => x > a - RADIUS && x < c + RADIUS && z > b - RADIUS && z < d + RADIUS)) return false;
  const q = RAEUME[r];
  if (x - q.x1 > RADIUS && q.x2 - x > RADIUS && z - q.z1 > RADIUS && q.z2 - z > RADIUS) return true;
  // Nah an der Wand nur dort, wo eine Tür ist
  return Object.values(TUEREN).some((t) => (t.achse === 'x' ? Math.abs(x - t.x) < t.breite / 2 - 0.1 && Math.abs(z - t.z) <= RADIUS + 0.05 : Math.abs(z - t.z) < t.breite / 2 - 0.1 && Math.abs(x - t.x) <= RADIUS + 0.05));
}
function bau() { raster = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) raster[j * NX + i] = frei(...mitte(i, j)) ? 1 : 0; }
function naechste(x, z) { // nächste freie Zelle
  const [i, j] = zelle(x, z); if (raster[j * NX + i]) return j * NX + i;
  let best = -1, d = 1e9;
  for (let k = 0; k < raster.length; k++) if (raster[k]) { const a = (k % NX) - i, b = Math.floor(k / NX) - j, q = a * a + b * b; if (q < d) { d = q; best = k; } }
  return best;
}
const sicht = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.1); for (let i = 1; i < n; i++) if (!frei(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
// Weg von Punkt zu Punkt als Liste [[x, z], …] ohne Startpunkt. zu: gesperrte Türen (Namen)
export function weg(x1, z1, x2, z2, zu = []) {
  if (!raster) bau();
  const s = naechste(x1, z1), e = naechste(x2, z2); if (s < 0 || e < 0) return [];
  const gesperrt = zu.map((n) => TUEREN[n]).filter(Boolean), dicht = (k) => { const [x, z] = mitte(k % NX, Math.floor(k / NX)); return gesperrt.some((t) => Math.abs(x - t.x) < (t.achse === 'x' ? t.breite / 2 : 0.3) && Math.abs(z - t.z) < (t.achse === 'z' ? t.breite / 2 : 0.3)); };
  const von = new Int32Array(raster.length).fill(-1), kosten = new Float32Array(raster.length).fill(1e9), offen = [[0, s]]; kosten[s] = 0; von[s] = s;
  const ex = e % NX, ez = Math.floor(e / NX);
  while (offen.length) {
    let b = 0; for (let i = 1; i < offen.length; i++) if (offen[i][0] < offen[b][0]) b = i;
    const [, k] = offen.splice(b, 1)[0]; if (k === e) break;
    const i = k % NX, j = Math.floor(k / NX);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= NX || c >= NZ) continue;
      const q = c * NX + a; if (!raster[q] || (di && dj && (!raster[j * NX + a] || !raster[c * NX + i])) || (gesperrt.length && dicht(q))) continue;
      const g = kosten[k] + (di && dj ? 1.414 : 1); if (g < kosten[q] - 1e-4) { kosten[q] = g; von[q] = k; offen.push([g + Math.hypot(a - ex, c - ez), q]); }
    }
  }
  if (von[e] < 0) return [];
  const p = []; for (let k = e; k !== s; k = von[k]) p.push(mitte(k % NX, Math.floor(k / NX))); p.reverse();
  if (frei(x2, z2)) p.push([x2, z2]);
  const out = []; let da = [x1, z1]; // Ecken glätten
  for (let i = 0; i < p.length;) { let w = i; for (let q = p.length - 1; q > i; q--) if (sicht(da, p[q])) { w = q; break; } out.push(p[w]); da = p[w]; i = w + 1; }
  return out.map(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100]);
}
export const laenge = (x, z, w) => w.reduce(([s, a, b], [c, d]) => [s + Math.hypot(c - a, d - b), c, d], [0, x, z])[0];
