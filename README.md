# Ruf Ruiniert und zwei weitere Partyspiele

Eine Webseite mit drei Partyspielen für Handy und PC. Auf der Startseite wählt man ein Spiel oder gibt einen Raumcode ein und landet automatisch im richtigen Spiel. Eine App oder ein Konto braucht niemand.

| Spiel | Adresse | Worum es geht |
|---|---|---|
| Ruf Ruiniert | `/ruf/` | Ehrliche Antworten landen in peinlichen Zusammenhängen. |
| Autokorrektur | `/autokorrektur/` | Im Gruppenchat ist heimlich eins deiner Wörter verflucht. Alle sehen das falsche, nur du nicht. |
| Opas PC | `/opas-pc/` | Betrüger am Telefon, ein Dieb auf Opas Geburtstag in 3D oder alle an einer Maus. |

Alle Spiele haben Lobby mit QR-Code, eine TV-Ansicht und Wiederverbinden nach einem Abbruch.

## Autokorrektur

Die Gruppe plant im Chat etwas Alltägliches. Der Server ersetzt verfluchte Wörter für jeden Leser einzeln und achtet dabei auf Fall, Mehrzahl und Großschreibung. Danach rät jeder, welches Wort bei ihm verflucht war und von wem.

- **Modi:** Klassisch, Kettenfluch, Alle gegen einen, Selber tippen, Maulwurf und Blitz.
- **Einstellungen:** Runden, Chatdauer, familienfreundlich oder frech.
- **Code:** Regeln in `src/autokorrektur/game.js`, Ersetzung in `sprache.js`, Szenarien und Wörter in `content.js`.

## Opas PC

Drei Spiele in einem, wählbar in der Lobby. Alle benutzen denselben nachgebauten Computer von 2002 mit eigenem Betriebssystem und 22 bedienbaren Programmen.

- **Betrüger am Telefon (2 bis 8 Leute):** Der Senior sitzt an seinem eigenen PC, der Anrufer sieht ihn live und redet. Von drei Bitten sind zwei harmlos und eine ist die Falle. Der Senior kann nachfragen, die echte Firma anrufen, die Maus hergeben oder auflegen. Danach werden die Rollen getauscht.
- **Opas Geburtstag in 3D (1 bis 8 Leute):** Zwei Spiele im selben Haus. **Ab zum Kuchen!** (alle gegen den Computer, auch allein): Opa sagt, was der Dieb anhatte, alle anderen dürfen zum Kuchen, und von den letzten drei lügt einer. **Opa hat genuschelt** (am besten ab vier): Opa flüstert allen einen Ort zu, nur der Betrüger hört „Mmpf“ und muss abgucken, wohin die anderen gehen. Regeln und Zahlen in `docs/opas-geburtstag.md`.
- **Eine Maus für alle (1 bis 8 Leute):** Alle ziehen am selben Mauszeiger. Bleibt er kurz auf etwas stehen, wird geklickt. Mit dem Ruck lenkt ihn einer bis zu zwölf Sekunden allein, die anderen ziehen mit oder halten dagegen. Spielarten: Jeder gegen jeden, Enkel gegen Halunken, Der Maulwurf, Opa kommt rein, Alle zusammen, Wackelkontakt und Freies Spiel.
- **Steuerung in 3D:** Große Knöpfe unten, oder Gäste und Orte direkt antippen. Die Figur läuft selbst.
- **Code:** Server in `src/opas-pc/` (`game.js` gemeinsame Maus, `anruf.js` Telefon, `buehne.js` 3D-Haus, `kuchen.js` und `genuschelt.js` die Spiele darin). Betriebssystem in `public/opas-pc/os.js` und `system/`, Programme in `programs/`, 3D-Ansicht in `haus/`. Wie man ein Programm ergänzt, steht in `docs/opas-pc-programme.md`.

## Ruf Ruiniert

Für 3–8 Leute plus Publikum. Jeder beantwortet ehrlich eine Frage. Die Antwort landet bei jemand anderem, der ihr ohne Kenntnis der Frage einen neuen, möglichst peinlichen Zusammenhang gibt. Danach stimmen alle ab, wer am schlimmsten dasteht.

### Ablauf

- **Lobby:** Der Host erstellt einen Raum. Die anderen scannen den QR-Code mit der Handykamera oder geben den vierstelligen Code ein. Ab dem neunten Gast geht es ins Publikum.
- **Runden auf zufälligen Plattformen:** Piepser (Hashtag), Eilmeldung24 (Schlagzeile), Spendierhosen (Spendenprojekt), Hingegangen (Ort), KarriereKontakt (Profil), GuckTube (Videotitel), Ramschmarkt (Kleinanzeige), Herzklopfen (Dating-Profil), Kochlöffel (Rezept), Hausflur-Chat (Nachricht davor), Weißwer? (Forumsfrage), Weisheit des Tages (wer hat's gesagt?) und Polizeibericht (Vorfall). Der Host wählt in der Lobby, welche Plattformen mitspielen und ob es ein Foto-Finale gibt – jede mit eigenem Design und eigener Aufdeck-Animation.
- **Finale auf Knipsgram:** Jeder wählt aus fünf echten Zufallsfotos (picsum.photos) oder nimmt ein eigenes: aus der Galerie, per Strg+V oder ins Fenster gezogen. Jemand anderes schreibt die Bildunterschrift in seinem Namen. Alle Punkte zählen doppelt.
- **Fragen passen zur Plattform:** Jede der 730 Fragen (`src/questions.js`) gehört zu einer Antwortform (Kommentar, Gefühl, Begründung, Bewertung, Fähigkeit, Über mich, Beschreibung, Ausrede, Ratschlag, Erlebnis). Jede Plattform zieht nur Formen, die in ihr Feld passen. Die Fragen sind so gestellt, dass die Antwort ihr Thema nicht verrät und sich gut verdrehen lässt.
- **14 Themen-Kategorien:** Peinlich, Liebe & Dating, Party & Nacht, Geheimnisse & Sünden, Über die Runde, Völlig verrückt, Alltag, Essen & Trinken, Freizeit & Urlaub, Familie & Freunde, Schule & Job – plus die 18+-Kategorien Schlafzimmer, Nach Mitternacht und Versaut (direkte Fragen über Sex), die der Host extra freischalten muss.
- **Inszenierung:** Intro vor jeder Runde; beim Aufdecken kommt eine Push-Benachrichtigung, die Antwort tippt sich ein, fliegt in den Beitrag, der Zusammenhang knallt rein und Reaktionen steigen auf.
- **Punkte:** 100 pro Stimme für den Verdreher, 20 Mitleidspunkte pro Stimme fürs Opfer und 150 Bonus für den Best Burn. Das Publikum zählt gemeinsam als eine Stimme.
- **Joker:** Einmal pro Partie (nicht im Finale) auf die eigene Verdrehung setzen: doppelte Punkte, ohne eine Stimme 100 Abzug, aber nie unter null.
- **Täter raten:** Ab vier Leuten tippt das Opfer, wer die eigene Antwort verdreht hat. Richtig gibt 50 Punkte (Finale 100).
- **Anstupsen:** Wer fertig ist, kann auf Trödler tippen; deren Handy wackelt.
- **Titel am Ende:** Rufmörder, Lieblingsopfer, Spürnase, Zocker, Stimmungskanone und mehr. Jeder bekommt einen.
- **Nur echte Leute, kein Bot.** Zu dritt darf man auch für den Beitrag mit der eigenen Antwort stimmen, nur nie für die eigene Verdrehung.
- **Extras:** synthetisierte Soundeffekte (abschaltbar), Bildschirm bleibt während des Spiels an, Tier per Tipp wechseln, Host kann Leute aus der Lobby entfernen, als App zum Homescreen hinzufügbar.
- **Host-Optionen:** Zeiten pro Phase einstellbar (auch ohne Limit), familienfreundliche Fragen, längere Timer für Streams, Zensieren einzelner Beiträge, „Nicht mehr warten“ bei Nachzüglern und Raum schließen.
- **Zeitablauf:** Unfertige Antworten werden übernommen. Was nach Ablauf noch ankommt, wird verworfen und landet nie in der nächsten Phase.

### Extras

- **Großer Bildschirm:** Der Host tippt in der Lobby auf „Auf TV zeigen“ und öffnet den Link (`/ruf/?tv=CODE`) am Laptop oder Fernseher. Dort laufen Lobby, Enthüllungen und Ergebnisse groß mit Sound.
- **Live-Reaktionen** beim Aufdecken, gezählt pro Beitrag.
- **Highlights:** Am Ende werden die Best Burns als Bilder (1080 × 1350) erstellt – zum Teilen oder Speichern.
- **Spieldauer:** Kurz (2 Runden), Normal (4) oder Lang (6).
- **Noch ein Spiel:** Der Host startet eine neue Lobby, alle anderen entscheiden per Button, ob sie wieder mitspielen.
- **Eigene Fragen:** Schaltet der Host sie ein, kann jeder bis zu 5 Fragen einreichen. Sie kommen zuerst dran, niemand bekommt seine eigene.
- **Am PC:** eigenes Layout und Tastatur. Enter schickt ab und geht weiter, die Zahlen stimmen ab, reagieren und wählen Fotos.
- **Fragen merken:** Gespielte Fragen kommen im selben Raum und über das Host-Handy auch in neuen Räumen nicht nochmal.

## Technik

Ein einziger Cloudflare Worker liefert die App aus `public/` aus. Jeder Raum ist ein Durable Object (`src/worker.js`), das per WebSocket mit allen Handys spricht. `src/games.js` listet alle Spiele auf, `src/party.js` und `public/shared/` enthalten, was die beiden neuen gemeinsam nutzen (Beitreten, Lobby, Neustart). Die Logik von Ruf Ruiniert steht in `src/game.js`, seine Inhalte in `src/content.js` und `src/questions.js`.

Bei jeder Veröffentlichung wird die Versionsnummer erhöht, `npm test` prüft, dass sie überall gleich ist.

```
npm install
npm run dev      # lokal testen
npm test         # spielt alle drei Spiele automatisch durch
npm run deploy   # auf Cloudflare veröffentlichen
```

## Auf Cloudflare mit GitHub verbinden

1. Cloudflare-Dashboard → Workers & Pages → Erstellen → Repository importieren → dieses Repo auswählen.
2. Als Build-Befehl nichts eintragen, als Deploy-Befehl `npx wrangler deploy`.
3. Nach dem ersten Deploy: Worker → Einstellungen → Domains & Routes → eigene Domain hinzufügen (z. B. `spiel.deinedomain.de`).

Ab dann wird jeder Push auf `main` automatisch veröffentlicht. Durable Objects (SQLite) funktionieren auch im kostenlosen Workers-Tarif.
