# Opas Geburtstag (3D)

Zwei Spiele in Opas Haus. Für beide gilt: das Ziel in einem Satz, höchstens fünf Regeln, nie zwei Störungen auf einmal, langsam anfangen. Zeiten sind für Menschen gerechnet (lesen, entscheiden, laufen, Reserve), nicht für Testspieler.
Keine Witze über Herkunft, keine echten Marken, keine echten Betrugsanleitungen. Betrüger gehören zur erfundenen „Firma Krümel & Söhne“.

## Ab zum Kuchen! (`hauskoop`, 1 bis 8 Leute, alle gegen den Computer)
**Schickt alle Unschuldigen zum Kuchen, bis nur noch der Dieb übrig ist.**
1. Opa nennt ein Merkmal. Wer nicht passt, darf zum Kuchen.
2. Wer sich verguckt, verliert 10 Sekunden. Der allererste Irrtum ist geschenkt.
3. Von den letzten drei lügt genau einer. Seht im Haus nach, wer.
4. Zeigt gemeinsam auf einen, die Mehrheit gilt. Bei Gleichstand entscheidet Opa.
5. Falscher erwischt oder Zeit abgelaufen: ein Keks weg. Ist nach drei Fällen noch einer da, habt ihr gewonnen.

Je mehr Leute, desto mehr Gäste (`KUCHEN.gaeste`), damit alle etwas zu tun haben.
Fälle: 1 Hut und Brille, 2 zwei andere Merkmale und das Telefon klingelt, 3 drei Merkmale (eins verneint), Licht aus, und bei den Aussagen zählt die Anzahl. Während Telefon oder Licht steht die Uhr.
Abschnitte (`h.teil`): `klau`, `sortieren`, `stoerung`, `verdacht`, `ende`. Nur wer am Ort war, bekommt `bild` und `ist` einer Aussage geschickt.

## Opa hat genuschelt (`haus`, 1 bis 8 Leute, am besten ab 4)
**Familie: Findet den, der Opa nie versteht. Betrüger: Tu so, als hättest du ihn verstanden.**
1. Opa flüstert einen von drei Orten. Geh hin, bevor die Musik ausgeht. Umdrehen ist erlaubt.
2. Betrüger hören immer „Mmpf“. Jedes Mal versteht auch ein Unschuldiger nichts, jedes Mal ein anderer.
3. Steht ein Betrüger richtig, fehlt dort danach etwas.
4. Nach jedem Flüstern zeigt jeder auf genau eine Person.
5. Beim dritten Mal zählt es: Der Meistgezeigte wird enttarnt. Bei Gleichstand entkommen die Betrüger.

- Ab 4 Leuten tragen alle ihren Namen, ab 7 gibt es zwei Betrüger, die sich nicht kennen.
- Zu zweit und zu dritt steckt der Betrüger namenlos unter Computergästen, nur die Familie zeigt, bei Gleichstand entscheidet das Los.
- Allein: drei Runden, abwechselnd Familie und Betrüger.
- Abschnitte: `rolle`, dreimal `horch`, `lauf`, `steh`, `zeig`, dann `finale`, `ende`.
- **Geheim:** Wer nichts versteht, bekommt genau dasselbe, egal ob Betrüger oder Pechvogel. Der Ort geht nur an die, die ihn hören, das Ende der Musik steht in keiner Nachricht. Fernseher und Zuschauer sehen beides nicht.
- Punkte: Sieg der Familie 100, dazu 50 für den richtigen Finger. Sieg der Betrüger 150, dazu 25 je richtigem Ort.

# Technik
Der Server führt alles, der Browser zeigt nur.
- `src/opas-pc/buehne.js`: Figuren, Wege, Abschnitte, Nachzügler. `kuchen.js` und `genuschelt.js` bauen darauf auf (Klassenkette `OpasTelefon`, `OpasBuehne`, `OpasKuchen`, `OpasGenuschelt`). Jede greift nur in ihrem Modus, sonst `super`. Namen wie `takt` gehören dem Maus-Spiel und dürfen hier nicht überschrieben werden.
- `public/opas-pc/haus/`: `texte.js` (alle Zahlen und Sätze), `aussehen.js` (wer wie aussieht, `merkmale()`), `karte.js` (Räume, Stationen, `weg()`), `spiel.js` (Rahmen), `kuchen.js`, `genuschelt.js` (Bildschirme), `szene.js`, `figuren.js`, `modelle.js`, `drei.js` (3D).
- Es gibt nur die Phasen `haus` und `end`. Innerhalb einer Runde wechselt `S.haus.teil`, damit die 3D-Ansicht stehen bleibt. `S.haus.bis` ist die Serverzeit, zu der ein Abschnitt endet (0 = unbekannt).
- Wege: `{type:'geh', f, von, weg, t, blick}`, alle rechnen die Position selbst (`TEMPO` oder `tempo` der Figur). Geänderte Figur: `fig`, Sprechblase: `sag`, Hinweis: `meldung`, Ton: `ton`.
- Räume aus Versionen vor 3.3 gehen beim Aufwachen in die Lobby zurück, alle bleiben drin.
- Tests: `node test/opas-haus.mjs`.
