// Opas Verlauf als teilbares Bild: Endlospapier aus dem Nadeldrucker auf dem Schreibtisch.
import { clock } from '../os.js';

function umbruch(c, text, breite) {
  const out = []; let z = '';
  for (const w of text.split(' ')) { const t = z ? `${z} ${w}` : w; if (c.measureText(t).width > breite && z) { out.push(z); z = w; } else z = t; }
  return [...out, z];
}
export async function verlaufsbild(tag, fuss) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), B = 1080;
  c.width = B;
  const text = '34px "Courier New", Courier, monospace', bold = `bold ${text}`;
  x.font = text;
  const alle = tag.zeilen.length ? tag.zeilen : [{ m: 842, text: 'Heute ist nichts passiert. Verdächtig.' }];
  const zeilen = alle.slice(-22).map((z) => ({ zeit: clock(z.m), t: umbruch(x, z.text + (z.n > 1 ? ` (${z.n}-mal)` : ''), 690) }));
  const n = zeilen.reduce((a, z) => a + z.t.length, 0), LH = 46, y0 = 300;
  const papierH = y0 - 60 + (n + zeilen.length * 0.35) * LH + 90;
  c.height = Math.round(Math.max(1080, papierH + 240));
  // Tisch
  x.fillStyle = '#8f5c34'; x.fillRect(0, 0, B, c.height);
  for (let i = 0; i < c.height; i += 9) { x.fillStyle = `rgba(60,30,10,${0.05 + 0.07 * Math.abs(Math.sin(i * 1.7))})`; x.fillRect(0, i, B, 3 + (i % 4)); }
  // Papier mit Lochrand
  x.save(); x.shadowColor = 'rgba(30,12,0,.5)'; x.shadowBlur = 26; x.shadowOffsetY = 12; x.fillStyle = '#fbfbf4'; x.fillRect(60, 60, 960, papierH); x.restore();
  for (let y = 60; y < 60 + papierH; y += LH * 2) { x.fillStyle = '#dcebdc'; x.fillRect(110, y, 860, Math.min(LH, 60 + papierH - y)); }
  x.strokeStyle = '#b9c4b6'; x.setLineDash([6, 6]); for (const lx of [108, 972]) { x.beginPath(); x.moveTo(lx, 60); x.lineTo(lx, 60 + papierH); x.stroke(); } x.setLineDash([]);
  x.fillStyle = '#7a4c29'; for (let y = 84; y < 40 + papierH; y += 44) for (const lx of [84, 996]) { x.beginPath(); x.arc(lx, y, 9, 0, 7); x.fill(); }
  x.fillStyle = '#23302c'; x.font = 'bold 60px "Trebuchet MS", sans-serif'; x.fillText('Opas Verlauf', 134, 160);
  x.font = '32px "Trebuchet MS", sans-serif'; x.fillText(tag.tag, 136, 214);
  let y = y0;
  for (const z of zeilen) {
    x.font = bold; x.fillText(z.zeit, 134, y); x.font = text;
    for (const t of z.t) { x.fillText(t, 262, y); y += LH; }
    y += LH * 0.35;
  }
  x.font = 'bold 34px "Trebuchet MS", sans-serif'; x.fillStyle = '#fff3dc'; x.textAlign = 'center'; x.fillText(`Opas PC, alle an einer Maus: ${fuss}`, B / 2, c.height - 54);
  return c;
}
export async function teile(tag, fuss, toast) {
  const c = await verlaufsbild(tag, fuss), blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const datei = new File([blob], 'opas-verlauf.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [datei] })) { try { await navigator.share({ files: [datei], title: 'Opas Verlauf' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = datei.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Bild gespeichert');
}
