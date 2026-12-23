# Opas PC: Schnittstelle zwischen Betriebssystem und Programmen

Alle ziehen am selben Mauszeiger. Der Server kennt die ganze Oberfläche, denn er entscheidet, was angeklickt wird.
Deshalb beschreiben Programme ihre Oberfläche als **Daten mit festen Rechtecken**. Client und Server rufen dieselbe
`view()` auf: Der Client zeichnet sie, der Server prüft damit Treffer. Programme sind reine ES-Module ohne DOM,
ohne Importe aus npm und ohne `Date.now()` oder `Math.random()`.

- Virtueller Bildschirm: 1024 × 768, davon unten 40 px Taskleiste. Der Client skaliert.
- Programme: `public/opas-pc/programs/<id>.js`, gesammelt in `public/opas-pc/programs/index.js`
  (`export const PROGRAMS = { mail, … }`, Schlüssel = `id`). Aussehen: `public/opas-pc/programs/programs.css`.
- Betriebssystem: `src/opas-pc/*`, `public/opas-pc/os.js` (gemeinsam für Client und Server), `app.js`, `style.css`.

## Ein Programm

```js
export default {
  id: 'mail',
  title: 'Opas Post',            // Fenstertitel und Name auf dem Desktop
  kurz: 'Post',                  // optional: kürzerer Name für Symbol und Taskleiste
  icon: '<svg viewBox="0 0 48 48">…</svg>',  // eigene Zeichnung, keine echten Marken
  size: [640, 460],              // Größe des Fensterinhalts (ohne Rahmen/Titelleiste), höchstens 960 × 660
  desktop: true,                 // Symbol auf dem Desktop? sonst nur im Startmenü
  init(rand) { return { … }; },  // JSON-fähiger Zustand, einmal pro Runde
  view(st, os) { return [ …Knoten ]; },   // rein: verändert nichts, gleiche Eingabe = gleiche Ausgabe
  act(st, action, os) { … },     // Klick auf einen Knoten mit `action`; verändert st
  tick(st, os) { … },            // optional, einmal pro Sekunde, solange das Programm offen ist
  missions: [
    { id: 'mail-pfarrer', text: 'Schick dem Pfarrer das Fußfoto.', level: 2, done: 'mail:fussfoto:pfarrer' },
  ],
};
```

### Knoten

`{ x, y, w, h, k, text, html, action, off, cls, title }`, Koordinaten relativ zum Fensterinhalt, Pixel, ganze Zahlen.

- `k`: `box` (Fläche), `text`, `button`, `icon`, `row` (Listenzeile), `field` (Textfeld-Optik), `check` (mit `on`), `radio` (mit `on`), `tab` (mit `on`), `slider`/`progress` (mit `v` von 0 bis 1), `art` (`html` mit eigener SVG-Zeichnung).
- `action`: String. Nur Knoten mit `action` und ohne `off` sind anklickbar. Spätere Knoten liegen oben und gewinnen bei Überlappung.
- `text` wird vom Client escaped. `html` nur für feste, im Programm hinterlegte Zeichnungen, nie für Zustand aus Nachrichten.
- Klickflächen mindestens 28 × 28, gefährliche Knöpfe gern eng nebeneinander: daraus entsteht der Witz.

### `os` (in `view` nur lesen)

- `os.rand()` Zufall, nur in `act`/`tick`
- `os.log(text)` Zeile in Opas Verlauf, ganzer Satz ohne Uhrzeit, z. B. `Fußfoto an Pfarrer Huber gesendet.` Das ist die Pointe des Spiels.
- `os.flag(name)` meldet, dass etwas passiert ist. Missionen gelten als erfüllt, sobald ihr `done`-Flag gesetzt wurde.
- `os.has(name)` ob ein Flag schon gesetzt ist
- `os.open(id, arg)` anderes Programm öffnen; `os.close()` dieses Programm schließen
- `os.dialog({ title, text, icon, buttons: [{ label, action }] })` Meldungsfenster; der Klick landet als `act(st, action, os)` beim Programm. `icon`: `info`, `warn`, `error`, `ask`
- `os.notify(title, text)` Sprechblase unten rechts, z. B. eine Antwort vom Pfarrer
- `os.later(seconds, action)` ruft später `act(st, action, os)` auf
- `os.sound(name)` `ding`, `error`, `tada`, `click`, `modem`, `mail`, `print`, `trash`
- `os.sys` gemeinsamer Zustand des PCs, JSON: `{ wallpaper, volume, online, virus, money, files, trash, printed, mode }`. Änderungen in `act` wirken überall
- `os.arg` Argument, mit dem das Programm geöffnet wurde
