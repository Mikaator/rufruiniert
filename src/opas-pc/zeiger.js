// Zeigerphysik: Masse, Reibung, Summe aller Zugkräfte. Reine Rechnung ohne Zustand außerhalb von `z`.
import { W, H } from '../../public/opas-pc/os.js';
export const TAKT = 50;            // ms, also 20 Takte pro Sekunde
export const VERWEILEN = 1;        // Sekunden bis zum Klick
const TEMPO = 740, REIBUNG = 4.2, STILL = 8, MAX = 1150;

export const neuerZeiger = () => ({ x: W / 2, y: 330, vx: 0, vy: 0, key: null, prog: 0, lock: null, pause: 0 });

// Zugvektor einer Nachricht prüfen: endlich, höchstens Länge 1
export function vektor(x, y) {
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const l = Math.hypot(x, y);
  if (l < 0.04) return { x: 0, y: 0 };
  return l > 1 ? { x: x / l, y: y / l } : { x, y };
}
// Summe der Kräfte. Mehr Leute sind stärker, aber nicht grenzenlos.
export function kraft(vs, anzahl) {
  const f = 1 / Math.sqrt(Math.max(1, anzahl));
  return { x: vs.reduce((a, v) => a + v.x, 0) * f, y: vs.reduce((a, v) => a + v.y, 0) * f };
}
// Ruck: Wer ruckt, lenkt allein. Die anderen lenken nicht, entscheiden aber, wie lange der Griff hält (siehe ruckhalt).
// pause: so lange ziehen danach wieder alle zusammen, bevor der Nächste rucken kann
export const RUCK = { dauer: 12, pause: (n) => Math.max(1.5, 7 - n), erst: 4, laden: (n) => Math.max(12, (n - 1) * 13), zehrt: 2, hoechstens: 1.5 };
export function ruckkraft(vs, wer) {
  const ich = vs.find((v) => v.id === wer);
  return { x: (ich?.x || 0) * 1.15, y: (ich?.y || 0) * 1.15 };
}
// Wer zieht während eines Rucks mit (1), wer hält dagegen (-1)? Quer ziehen und Loslassen zählen nicht.
export function ruckhalt(vs, wer) {
  const ich = vs.find((v) => v.id === wer), l = ich ? Math.hypot(ich.x, ich.y) : 0, out = {};
  if (l < 0.2) return out;
  for (const v of vs) {
    const m = Math.hypot(v.x, v.y); if (v.id === wer || m < 0.2) continue;
    const c = (v.x * ich.x + v.y * ich.y) / l / m;
    if (Math.abs(c) >= 0.5) out[v.id] = Math.sign(c);
  }
  return out;
}
// So viele Sekunden Griff gehen je Sekunde zusätzlich verloren. Helfer heben Bremser auf.
export const zehrung = (halt, leute) => Math.max(0, Math.min(RUCK.hoechstens, -Object.values(halt).reduce((a, h) => a + h, 0) * RUCK.zehrt / Math.sqrt(Math.max(1, leute - 1))));
export function bewege(z, k, dt, { glatt = 1, schwer = 1 } = {}) {
  const zieht = Math.hypot(k.x, k.y) > 0.03, r = (zieht ? REIBUNG : STILL) * glatt;
  // exakte Lösung der Bewegung mit Reibung, damit lange Takte nicht überschwingen
  const ab = Math.exp(-r * dt), zielX = k.x * TEMPO * schwer, zielY = k.y * TEMPO * schwer;
  z.vx = zielX + (z.vx - zielX) * ab; z.vy = zielY + (z.vy - zielY) * ab;
  const v = Math.hypot(z.vx, z.vy);
  if (v > MAX) { z.vx *= MAX / v; z.vy *= MAX / v; }
  if (v < 1.5 && !zieht) { z.vx = 0; z.vy = 0; }
  z.x += z.vx * dt; z.y += z.vy * dt;
  if (z.x < 1) { z.x = 1; z.vx = 0; } if (z.x > W - 2) { z.x = W - 2; z.vx = 0; }
  if (z.y < 1) { z.y = 1; z.vy = 0; } if (z.y > H - 2) { z.y = H - 2; z.vy = 0; }
}
export const tempo = (z) => Math.hypot(z.vx, z.vy);

// Verweil-Klick. Gibt die Fläche zurück, wenn gerade geklickt wird.
export function verweile(z, hit, dt, flink = 1) {
  const key = hit?.key ?? null;
  if (z.pause > 0) z.pause -= dt;
  if (z.lock) { z.lock.t -= dt; if (z.lock.key !== key || z.lock.t <= 0) z.lock = null; }
  if (key !== z.key) { z.key = key; z.prog = 0; }
  if (!hit || z.lock || z.pause > 0) { z.prog = 0; return null; }
  if (tempo(z) < 340) z.prog += dt * flink / (hit.slow || VERWEILEN);
  if (z.prog < 1) return null;
  z.prog = 0; z.lock = { key, t: hit.einmal ? 9999 : 2.4 }; // Umschalter erst nach dem Verlassen wieder
  z.pause = 0.25;
  return hit;
}
