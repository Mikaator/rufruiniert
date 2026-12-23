// Töne von Opas PC, alles synthetisiert.
import { tone, noise, vibrate } from '../../shared/party.js';
const folge = (noten, o = {}) => noten.forEach(([f, t, d = 0.18]) => tone(f, d, { type: 'triangle', vol: 0.08, delay: t, ...o }));
const T = {
  click: () => { noise(0.025, 0.09); tone(1700, 0.02, { type: 'square', vol: 0.02 }); },
  ding: () => folge([[880, 0, 0.3], [1318, 0.05, 0.4]]),
  error: () => folge([[196, 0, 0.35], [185, 0.02, 0.4]], { type: 'square', vol: 0.045 }),
  tada: () => folge([[392, 0], [523, 0.1], [659, 0.2], [784, 0.3, 0.6]]),
  mail: () => folge([[659, 0, 0.12], [988, 0.12, 0.35]]),
  trash: () => { noise(0.3, 0.09); noise(0.14, 0.07, 0.16); },
  print: () => { for (let i = 0; i < 9; i++) noise(0.05, 0.06, i * 0.09); tone(140, 0.8, { type: 'sawtooth', vol: 0.02 }); },
  modem: () => { [[1200, 0, .25], [2100, .25, .3], [980, .6, .18], [1650, .8, .2], [2400, 1, .25]].forEach(([f, t, d]) => tone(f, d, { type: 'square', vol: 0.025, delay: t })); noise(0.9, 0.05, 1.25); },
  piep: () => tone(1000, 0.14, { type: 'square', vol: 0.05 }),
  festplatte: () => { for (let i = 0; i < 7; i++) noise(0.02, 0.05, i * 0.07 + (i % 3) * 0.04); },
  hoch: () => folge([[262, 0, .5], [392, .16, .5], [523, .32, .5], [440, .5, .5], [659, .68, 1.2]], { vol: 0.07 }),
  runter: () => folge([[659, 0, .35], [523, .18, .35], [392, .36, .35], [262, .54, .9]], { vol: 0.07 }),
  aus: () => { tone(900, 0.3, { vol: 0.06, slide: 0.05 }); noise(0.05, 0.1); },
  schritte: () => { for (let i = 0; i < 5; i++) { tone(75, 0.14, { type: 'triangle', vol: 0.16, delay: i * 0.5, slide: 0.6 }); noise(0.05, 0.04, i * 0.5); } },
  tuer: () => { tone(170, 0.6, { type: 'sawtooth', vol: 0.03, slide: 1.9 }); noise(0.08, 0.14, 0.55); },
  erwischt: () => { folge([[330, 0, .2], [262, .2, .2], [196, .4, .6]], { type: 'sawtooth', vol: 0.05 }); vibrate(220); },
  blick: () => folge([[1046, 0, .1], [1318, .09, .1], [1568, .18, .3]], { type: 'sine' }),
  wechsel: () => folge([[523, 0, .1], [392, .12, .1], [523, .24, .2]], { type: 'square', vol: 0.03 }),
  funke: () => { noise(0.06, 0.16); noise(0.12, 0.12, 0.1); tone(2600, 0.09, { type: 'sawtooth', vol: 0.03, slide: 0.2 }); },
  geschafft: () => { folge([[659, 0, .14], [784, .1, .14], [1046, .2, .45]]); vibrate([30, 40, 80]); },
  ruck: () => { tone(120, 0.22, { type: 'sawtooth', vol: 0.05, slide: 2.6 }); noise(0.07, 0.12, 0.16); },
  klingeln: () => { for (let i = 0; i < 2; i++) for (let k = 0; k < 8; k++) tone(k % 2 ? 1480 : 1180, 0.06, { type: 'triangle', vol: 0.07, delay: i * 0.95 + k * 0.06 }); vibrate([180, 200, 180]); },
  zeile: () => { for (let i = 0; i < 4; i++) noise(0.03, 0.045, i * 0.045); },
};
export const ton = (n) => (T[n] || T.ding)();
