// Inhalte der Autokorrektur: Ersatzwörter, verfluchbare Wörter mit Lockfragen, Szenarien mit Rollen.

import { matches } from './sprache.js';

// ---------- Ersatzwörter ----------
// Einzahl:Mehrzahl, „=“ gleiche Form, „-“ keine Mehrzahl. Zusätze: w schwache Beugung, cs gleicht einem Verb, gen=… Genitiv.
const FUNNY = {
  m: `Opa:Opas, Dackel:=, Schnurrbart:Schnurrbärte, Zahnarzt:Zahnärzte, Pfarrer:=, Hamster:=, Rollator:Rollatoren, Gartenzwerg:Gartenzwerge,
    Kaktus:Kakteen gen=Kaktus, Toaster:=, Staubsauger:=, Nachbar:Nachbarn w, Elefant:Elefanten w, Vampir:Vampire, Busfahrer:=, Bademantel:Bademäntel,
    Waschbär:Waschbären w, Hausmeister:=, Fußpilz:Fußpilze, Schwager:Schwäger, Dinosaurier:=, Zauberer:=, Pinguin:Pinguine, Popel:=, Wackelpudding:Wackelpuddings,
    Gorilla:Gorillas, Lehrer:=, Klempner:=, Frosch:Frösche, Bürgermeister:=, Regenwurm:Regenwürmer, Kaugummi:Kaugummis, Yeti:Yetis, Pudel:=, Föhn:Föhne,
    Papagei:Papageien, Weihnachtsmann:Weihnachtsmänner, Bauchnabel:=, Kobold:Kobolde, Lockenwickler:=, Schornsteinfeger:=, Tintenfisch:Tintenfische, Pickel:=,
    Wackeldackel:=, Ohrwurm:Ohrwürmer, Türsteher:=, Gummibär:Gummibären w, Kuhfladen:=, Sumoringer:=, Klodeckel:=`,
  f: `Oma:Omas, Schwiegermutter:Schwiegermütter, Unterhose:Unterhosen, Zahnbürste:Zahnbürsten, Socke:Socken, Nonne:Nonnen, Leberwurst:Leberwürste, Kuh:Kühe,
    Ente:Enten, Perücke:Perücken, Steuererklärung:Steuererklärungen, Toilette:Toiletten, Chefin:Chefinnen, Badewanne:Badewannen, Windel:Windeln, Mumie:Mumien,
    Giraffe:Giraffen, Schnecke:Schnecken, Tante:Tanten, Zahnspange:Zahnspangen, Warze:Warzen, Klobürste:Klobürsten, Wärmflasche:Wärmflaschen, Seekuh:Seekühe,
    Taube:Tauben, Hexe:Hexen, Gurke:Gurken, Fußmatte:Fußmatten, Motorsäge:Motorsägen, Vogelscheuche:Vogelscheuchen, Qualle:Quallen, Glatze:Glatzen,
    Nachbarin:Nachbarinnen, Badekappe:Badekappen, Kniescheibe:Kniescheiben, Raupe:Raupen, Gans:Gänse, Politesse:Politessen,
    Achselhöhle:Achselhöhlen, Stinkbombe:Stinkbomben, Quietscheente:Quietscheenten, Zahnfee:Zahnfeen, Klapperschlange:Klapperschlangen, Krampfader:Krampfadern`,
  n: `Baby:Babys, Kamel:Kamele, Schwein:Schweine, Gebiss:Gebisse, Skelett:Skelette, Toupet:Toupets, Meerschweinchen:=, Krokodil:Krokodile, Einhorn:Einhörner,
    Gespenst:Gespenster, Klavier:Klaviere, Bügeleisen:=, Nilpferd:Nilpferde, Huhn:Hühner, Planschbecken:=, Pony:Ponys, Faultier:Faultiere, Hühnerauge:Hühneraugen,
    Alpaka:Alpakas, Klo:Klos, Gehirn:Gehirne, Walross:Walrosse, Monster:=, Wildschwein:Wildschweine, Nudelholz:Nudelhölzer, Murmeltier:Murmeltiere,
    Kuscheltier:Kuscheltiere, Doppelkinn:Doppelkinne, Holzbein:Holzbeine, Stinktier:Stinktiere, Känguru:Kängurus, Mammut:Mammuts,
    Nasenhaar:Nasenhaare, Gummihuhn:Gummihühner, Lama:Lamas, Trampolin:Trampoline, Nashorn:Nashörner, Sauerkraut:-, Ohrenschmalz:-`,
};
const CHEEKY = {
  m: `Exfreund:Exfreunde, Stripper:=, Tanga:Tangas, Hintern:=, Furz:Fürze, Gerichtsvollzieher:=, Schwips:Schwipse, Knutschfleck:Knutschflecke, Liebhaber:=, Durchfall:Durchfälle, Seitensprung:Seitensprünge`,
  f: `Exfreundin:Exfreundinnen, Affäre:Affären, Domina:Dominas, Hämorrhoide:Hämorrhoiden, Blähung:Blähungen, Leiche:Leichen, Ausnüchterungszelle:Ausnüchterungszellen, Poritze:Poritzen, Orgie:Orgien, Scheidung:Scheidungen`,
  n: `Kondom:Kondome, Sexspielzeug:Sexspielzeuge, Tattoo:Tattoos, Furzkissen:=, Nacktfoto:Nacktfotos, Arschgeweih:Arschgeweihe, Bordell:Bordelle, Nudistencamp:Nudistencamps, Dekolleté:Dekolletés, Strafregister:=`,
};

// ---------- Verfluchbare Wörter ----------
// Wort Genus Mehrzahl [Zusätze] | Lockfrage für die anderen (ohne das Wort selbst) | Ersatzwörter, „!“ = nur im frechen Modus
const LIST = `
# passt fast überall
Auto n Autos | Wie kommst du eigentlich hin? | Kamel, Trampolin, Gebiss, !Bordell
Handy n Handys | Womit machst du heimlich Bilder von uns? | Meerschweinchen, Gummihuhn, Hühnerauge, !Sexspielzeug
Geld n - | Was fehlt uns noch, damit das klappt? | Nasenhaar, Sauerkraut, Toupet, !Nacktfoto
Hund m Hunde | Wen bringst du auf vier Beinen mit? | Schwager, Zahnarzt, Staubsauger, !Exfreund
Kaffee m Kaffees | Was brauchst du morgens als Erstes? | Hamster, Wackelpudding, Türsteher, !Schwips
Bier n Biere | Was trinkst du abends? | Huhn, Planschbecken, Gehirn, !Kondom
Essen n = cs | Wie versorgen wir alle Hungrigen? | Murmeltier, Stinktier, Gummihuhn, !Strafregister
Bruder m Brüder | Wer aus deiner Familie könnte helfen? | Gartenzwerg, Pudel, Toaster, !Gerichtsvollzieher
Mutter f Mütter | Wen rufst du an, wenn etwas schiefgeht? | Motorsäge, Klapperschlange, Quietscheente, !Scheidung
Schwester f Schwestern | Wen aus deiner Familie bringst du mit? | Vogelscheuche, Giraffe, Badewanne, !Ausnüchterungszelle
Termin m Termine | Was müssen wir uns alle freihalten? | Pickel, Ohrwurm, Sumoringer, !Seitensprung
Uhr f Uhren | Wann genau geht es los? | Unterhose, Oma, Windel, !Orgie
Foto n Fotos | Wie halten wir das für die Ewigkeit fest? | Hühnerauge, Gespenst, Doppelkinn, !Tattoo
Musik f - | Wozu tanzen wir? | Stinkbombe, Schwiegermutter, Klobürste, !Blähung
Tasche f Taschen | Worin trägst du dein Zeug? | Seekuh, Achselhöhle, Badewanne, !Leiche
Jacke f Jacken | Was ziehst du drüber, wenn es kalt wird? | Nonne, Mumie, Qualle, !Exfreundin
Schuh m Schuhe | Was hast du an den Füßen? | Frosch, Pinguin, Papagei, !Tanga
Wasser n - | Was trinken alle, die noch fahren müssen? | Ohrenschmalz, Gehirn, Walross, !Furzkissen
Wetter n - | Was könnte uns alles verderben? | Doppelkinn, Monster, Einhorn, !Dekolleté
Kuchen m = | Was gibt es Süßes? | Hausmeister, Fußpilz, Regenwurm, !Hintern
Tisch m Tische | Worauf stellen wir alles ab? | Sumoringer, Elefant, Yeti, !Stripper
Stuhl m Stühle | Worauf sitzen wir alle? | Pfarrer, Gorilla, Schwager, !Liebhaber
Schlüssel m = | Wie kommen wir rein, wenn keiner da ist? | Popel, Kuhfladen, Zauberer, !Knutschfleck
Bett n Betten | Wo schläfst du danach? | Nilpferd, Nashorn, Planschbecken, !Nudistencamp
Rucksack m Rucksäcke | Worin schleppst du deine Sachen? | Nachbar, Opa, Waschbär, !Gerichtsvollzieher
Fahrrad n Fahrräder | Womit kommst du, wenn du etwas trinken willst? | Skelett, Bügeleisen, Lama, !Tattoo
Zug m Züge | Womit fährst du, wenn alles staut? | Dinosaurier, Bürgermeister, Dackel, !Furz
Decke f Decken cs | Was hilft, wenn uns kalt wird? | Tante, Leberwurst, Chefin, !Exfreundin
Tür f Türen | Wo klopft man, wenn man zu spät kommt? | Glatze, Nachbarin, Achselhöhle, !Poritze
Dusche f Duschen cs | Wo gehst du danach als Erstes hin? | Seekuh, Kniescheibe, Schwiegermutter, !Affäre
# Grillabend
Grill m Grills cs | Worauf braten wir das Fleisch? | Opa, Dackel, Schnurrbart, !Stripper
Kohle f - | Womit machen wir das Feuer an? | Oma, Zahnspange, Socke, !Leiche
Salat m Salate | Was gibt es für alle, die kein Fleisch essen? | Kaktus, Bademantel, Tintenfisch, !Tanga
Wurst f Würste | Was willst du heute unbedingt essen? | Klobürste, Schnecke, Unterhose, !Hämorrhoide
Senf m - | Was gehört zum Fleisch unbedingt dazu? | Fußpilz, Hamster, Popel, !Durchfall
Garten m Gärten | Wo genau feiern wir? | Bauchnabel, Schornsteinfeger, Kobold, !Hintern
Fleisch n - | Was landet als Erstes auf dem Rost? | Gebiss, Meerschweinchen, Klavier, !Arschgeweih
Brot n Brote | Womit wird man satt, wenn alles andere anbrennt? | Holzbein, Toupet, Murmeltier, !Kondom
# Strandurlaub
Strand m Strände | Wo liegst du den ganzen Tag? | Zahnarzt, Kuhfladen, Staubsauger, !Exfreund
Koffer m = | Worin ist dein ganzes Gepäck? | Busfahrer, Pudel, Gorilla, !Gerichtsvollzieher
Hotel n Hotels | Wo übernachten wir? | Klo, Krokodil, Planschbecken, !Bordell
Sonnencreme f Sonnencremes | Womit schmierst du dich ein? | Leberwurst, Schnecke, Steuererklärung, !Exfreundin
Flug m Flüge | Wie kommen wir auf die Insel? | Regenwurm, Pfarrer, Toaster, !Furz
Handtuch n Handtücher | Womit reservierst du morgens um sechs deine Liege? | Baby, Faultier, Toupet, !Nacktfoto
Bikini m Bikinis | Was trägst du beim Baden? | Rollator, Schnurrbart, Schwager, !Knutschfleck
Pool m Pools | Wohin gehst du, wenn dir das Meer zu salzig ist? | Wackelpudding, Hausmeister, Bademantel, !Schwips
Buffet n Buffets | Wo gibt es morgens das ganze Essen? | Nilpferd, Monster, Einhorn, !Nudistencamp
# Umzug
Karton m Kartons | Worin packen wir alles ein? | Hamster, Vampir, Lehrer, !Liebhaber
Sofa n Sofas | Was ist das schwerste Teil in der Wohnung? | Walross, Mammut, Schwein, !Sexspielzeug
Waschmaschine f Waschmaschinen | Was will garantiert niemand tragen? | Schwiegermutter, Seekuh, Nonne, !Domina
Transporter m = | Womit fahren wir die Möbel? | Dinosaurier, Pudel, Weihnachtsmann, !Stripper
Schrank m Schränke | Was passt nicht durch den Flur? | Bürgermeister, Elefant, Yeti, !Exfreund
Treppe f Treppen | Wo müssen wir alles hochtragen? | Giraffe, Glatze, Tante, !Scheidung
Lampe f Lampen | Was hängt noch an der Decke? | Taube, Perücke, Mumie, !Leiche
Pizza f Pizzas | Was kriegen die Helfer als Dankeschön? | Zahnbürste, Badekappe, Qualle, !Blähung
Wohnung f Wohnungen | Wo ziehen wir hin? | Badewanne, Kuh, Achselhöhle, !Ausnüchterungszelle
# Überraschungsparty
Torte f Torten | Was tragen wir mit Kerzen herein? | Stinkbombe, Hexe, Klobürste, !Orgie
Geschenk n Geschenke | Was kriegt das Geburtstagskind von uns? | Gebiss, Alpaka, Skelett, !Furzkissen
Kerze f Kerzen | Was pustet man aus? | Zahnfee, Krampfader, Socke, !Domina
Luftballon m Luftballons | Womit dekorieren wir den Raum? | Bauchnabel, Opa, Kobold, !Hintern
Einladung f Einladungen | Woher wissen die Leute Bescheid? | Warze, Unterhose, Ente, !Scheidung
Gast m Gäste | Wer kommt denn alles? | Regenwurm, Pinguin, Schnurrbart, !Gerichtsvollzieher
Lied n Lieder | Was singen wir beim Reinkommen? | Huhn, Hühnerauge, Kamel, !Strafregister
Versteck n Verstecke | Wo warten wir, bis das Licht angeht? | Klo, Wildschwein, Pony, !Bordell
Sekt m - | Womit stoßen wir an? | Fußpilz, Lockenwickler, Papagei, !Durchfall
# Camping
Zelt n Zelte cs | Worin schlafen wir? | Kamel, Krokodil, Toupet, !Tattoo
Schlafsack m Schlafsäcke | Was hält dich nachts warm? | Waschbär, Klempner, Schwager, !Liebhaber
Lagerfeuer n = | Worum sitzen wir abends herum? | Gespenst, Bügeleisen, Kuscheltier, !Arschgeweih
Mücke f Mücken | Was sticht uns nachts? | Politesse, Nonne, Kuh, !Exfreundin
Taschenlampe f Taschenlampen | Womit findest du nachts den Weg? | Quietscheente, Leberwurst, Chefin, !Hämorrhoide
Wald m Wälder | Wo bauen wir auf? | Vampir, Toaster, Bademantel, !Tanga
See m Seen | Wo springen wir morgens rein? | Wackelpudding, Nachbar, Pfarrer, !Schwips
Klopapier n - | Was hat beim letzten Mal gefehlt? | Meerschweinchen, Gehirn, Einhorn, !Nacktfoto
Hering m Heringe | Womit machen wir das alles am Boden fest? | Zahnarzt, Dackel, Gorilla, !Stripper
# Weihnachten
Weihnachtsbaum m Weihnachtsbäume | Was stellen wir ins Wohnzimmer und schmücken es? | Schornsteinfeger, Rollator, Yeti, !Exfreund
Gans f Gänse | Was kommt an Heiligabend in den Ofen? | Tante, Steuererklärung, Badekappe, !Leiche
Plätzchen n = | Was backen wir vorher? | Hühnerauge, Holzbein, Stinktier, !Kondom
Stern m Sterne | Was kommt ganz oben auf die Spitze? | Popel, Hausmeister, Frosch, !Knutschfleck
Krippe f Krippen | Wo legen wir Maria und Josef hin? | Toilette, Motorsäge, Windel, !Ausnüchterungszelle
Glühwein m - | Was trinken wir auf dem Markt? | Wackelpudding, Hamster, Staubsauger, !Furz
Lichterkette f Lichterketten | Was hängen wir ans Fenster? | Unterhose, Raupe, Zahnspange, !Blähung
Kirche f Kirchen | Wohin gehen wir vor der Bescherung? | Badewanne, Giraffe, Zahnfee, !Ausnüchterungszelle
Kartoffelsalat m Kartoffelsalate | Was gibt es zu den Würstchen? | Fußpilz, Bürgermeister, Regenwurm, !Durchfall
# Hochzeit
Braut f Bräute | Wer steht heute im Mittelpunkt? | Seekuh, Vogelscheuche, Mumie, !Affäre
Bräutigam m Bräutigame | Wer darf auf keinen Fall weglaufen? | Gartenzwerg, Kaktus, Pudel, !Gerichtsvollzieher
Ring m Ringe | Was darf der Trauzeuge auf keinen Fall vergessen? | Toaster, Frosch, Opa, !Tanga
Kleid n Kleider | Was zieht die Hauptperson an? | Nilpferd, Gebiss, Planschbecken, !Dekolleté
Rede f Reden cs | Was hält der Vater vor allen Leuten? | Glatze, Krampfader, Stinkbombe, !Blähung
Blumenstrauß m Blumensträuße | Was wird in die Menge geworfen? | Waschbär, Schwager, Bademantel, !Hintern
Kapelle f Kapellen | Wo findet die Trauung statt? | Toilette, Nachbarin, Achselhöhle, !Orgie
Standesamt n Standesämter | Wo wird unterschrieben? | Alpaka, Klo, Mammut, !Bordell
Kutsche f Kutschen | Womit fährt das Paar vor? | Badewanne, Schnecke, Oma, !Leiche
# WG-Putzplan
Müll m - | Was stinkt in der Küche so? | Fußpilz, Lehrer, Opa, !Exfreund
Bad n Bäder cs | Was müsste dringend geschrubbt werden? | Schwein, Baby, Monster, !Dekolleté
Küche f Küchen | Wo stapelt sich das Geschirr? | Chefin, Perücke, Hexe, !Poritze
Kühlschrank m Kühlschränke | Wo wohnt der alte Joghurt? | Schnurrbart, Dinosaurier, Zauberer, !Liebhaber
Putzplan m Putzpläne | Woran hält sich hier niemand? | Hamster, Weihnachtsmann, Kobold, !Seitensprung
Staubsauger m = | Womit kriegen wir die Krümel weg? | Pfarrer, Gorilla, Pinguin, !Gerichtsvollzieher
Miete f Mieten cs | Was müssen wir am Ersten überweisen? | Warze, Zahnfee, Tante, !Scheidung
Schwamm m Schwämme | Womit spülst du ab? | Frosch, Regenwurm, Tintenfisch, !Tanga
Socke f Socken | Was liegt überall herum? | Nonne, Qualle, Leberwurst, !Exfreundin
# Spieleabend
Würfel m = cs | Was rollt immer unters Sofa? | Popel, Zahnarzt, Dackel, !Hintern
Karte f Karten | Was mischst und verteilst du? | Unterhose, Schnecke, Hexe, !Affäre
Regel f Regeln cs | Worüber streiten wir jedes Mal? | Warze, Schwiegermutter, Ente, !Hämorrhoide
Spiel n Spiele cs | Was packen wir als Erstes aus? | Kamel, Gebiss, Känguru, !Sexspielzeug
Figur f Figuren | Was schiebst du über das Brett? | Kuh, Glatze, Vogelscheuche, !Exfreundin
Punkt m Punkte | Was zählen wir am Ende zusammen? | Vampir, Pickel, Kaugummi, !Knutschfleck
Gewinner m = | Wer kriegt am Ende den Pokal? | Regenwurm, Staubsauger, Bürgermeister, !Stripper
Chips p Chips | Was knabbern wir nebenbei? | Zahnbürste, Socke, Hühnerauge, !Kondom
Limo f Limos | Was trinken alle, die kein Bier wollen? | Leberwurst, Krampfader, Seekuh, !Blähung
# Klassenfahrt
Lehrerin f Lehrerinnen | Wer passt auf uns auf? | Motorsäge, Giraffe, Mumie, !Blähung
Bus m Busse | Womit fährt die ganze Klasse? | Pinguin, Toaster, Schwager, !Furz
Jugendherberge f Jugendherbergen | Wo schlafen wir alle? | Badewanne, Toilette, Taube, !Ausnüchterungszelle
Zimmer n = | Was teilst du dir mit drei anderen? | Pony, Meerschweinchen, Klo, !Furzkissen
Museum n Museen | Was müssen wir uns alle anschauen? | Nilpferd, Doppelkinn, Kamel, !Strafregister
Stadtplan m Stadtpläne | Wie finden wir den Weg zurück? | Bauchnabel, Papagei, Rollator, !Durchfall
Heimweh n - | Was kriegt immer einer am zweiten Abend? | Hühnerauge, Toupet, Alpaka, !Furzkissen
Süßigkeit f Süßigkeiten | Was schmuggelst du mit rein? | Zahnspange, Socke, Stinkbombe, !Leiche
Nachtwanderung f Nachtwanderungen | Was machen wir, wenn es dunkel ist? | Steuererklärung, Vogelscheuche, Gans, !Ausnüchterungszelle
# Dinner
Nudel f Nudeln | Was kochen wir, wenn alles andere schiefgeht? | Schnecke, Windel, Warze, !Poritze
Soße f Soßen | Was kommt oben drüber? | Tante, Qualle, Badekappe, !Blähung
Topf m Töpfe | Worin kochst du das? | Bademantel, Lehrer, Hamster, !Exfreund
Messer n = | Womit schneidest du das alles? | Gebiss, Kuscheltier, Alpaka, !Furzkissen
Rezept n Rezepte | Woher weißt du, wie das geht? | Schwein, Gehirn, Hühnerauge, !Strafregister
Nachtisch m Nachtische | Was gibt es zum Schluss? | Fußpilz, Kuhfladen, Vampir, !Hintern
Zwiebel f Zwiebeln | Wovon musst du beim Schneiden weinen? | Schwiegermutter, Unterhose, Glatze, !Scheidung
Ofen m Öfen | Wo wird das Ganze heiß? | Weihnachtsmann, Opa, Pudel, !Liebhaber
Wein m Weine cs | Was trinken wir dazu? | Kobold, Pinguin, Hausmeister, !Durchfall
# Schrebergarten
Schaufel f Schaufeln cs | Womit graben wir das Loch? | Nonne, Zahnbürste, Giraffe, !Domina
Rasen m = cs | Was muss dringend gemäht werden? | Schnurrbart, Bademantel, Dackel, !Tanga
Tomate f Tomaten | Was pflanzen wir an? | Oma, Seekuh, Ente, !Hämorrhoide
Zaun m Zäune | Was trennt uns vom Nachbargrundstück? | Elefant, Zauberer, Rollator, !Stripper
Laube f Lauben | Wo stellen wir uns bei Regen unter? | Badewanne, Perücke, Kuh, !Ausnüchterungszelle
Gießkanne f Gießkannen | Womit kriegen die Pflanzen etwas zu trinken? | Wärmflasche, Chefin, Mumie, !Exfreundin
Kompost m - | Wohin mit den Küchenabfällen? | Bürgermeister, Wackelpudding, Yeti, !Exfreund
Schubkarre f Schubkarren | Womit fahren wir die Erde weg? | Schwiegermutter, Zahnspange, Badewanne, !Affäre
Unkraut n - | Was wächst hier wie verrückt? | Nasenhaar, Toupet, Stinktier, !Dekolleté
# Roadtrip
Tankstelle f Tankstellen | Wo halten wir zum ersten Mal an? | Toilette, Nachbarin, Hexe, !Domina
Reifen m = cs | Was könnte unterwegs platzen? | Bauchnabel, Hamster, Pfarrer, !Hintern
Kofferraum m Kofferräume | Wo passt das ganze Gepäck hin? | Zahnarzt, Gorilla, Elefant, !Liebhaber
Stau m Staus | Warum kommen wir garantiert zu spät? | Schwager, Klempner, Regenwurm, !Durchfall
Navi n Navis | Woher wissen wir, wo es langgeht? | Alpaka, Einhorn, Gehirn, !Strafregister
Pause f Pausen | Was brauchst du nach drei Stunden? | Windel, Leberwurst, Tante, !Affäre
Autobahn f Autobahnen | Welchen Weg nehmen wir? | Kniescheibe, Schnecke, Glatze, !Exfreundin
Führerschein m Führerscheine | Was brauchst du, um uns zu fahren? | Schnurrbart, Kaktus, Papagei, !Schwips
Brötchen n = | Was schmierst du für unterwegs? | Meerschweinchen, Gebiss, Holzbein, !Kondom
# Band
Gitarre f Gitarren | Was spielst du bei uns? | Klobürste, Schwiegermutter, Klapperschlange, !Exfreundin
Schlagzeug n Schlagzeuge | Was macht bei uns den meisten Krach? | Walross, Baby, Bügeleisen, !Sexspielzeug
Sänger m = | Wer steht vorne am Mikro? | Frosch, Hausmeister, Kaktus, !Stripper
Bühne f Bühnen | Wo stehen wir beim Auftritt? | Toilette, Glatze, Badewanne, !Poritze
Proberaum m Proberäume | Wo üben wir, ohne dass einer die Polizei ruft? | Vampir, Klodeckel, Bademantel, !Exfreund
Konzert n Konzerte | Worauf arbeiten wir hin? | Kamel, Wildschwein, Mammut, !Nudistencamp
Fan m Fans | Wer kreischt in der ersten Reihe? | Pinguin, Popel, Rollator, !Gerichtsvollzieher
Mikrofon n Mikrofone | Wo singt man rein? | Klo, Gummihuhn, Holzbein, !Kondom
Verstärker m = | Was brauchen wir, damit es richtig laut wird? | Opa, Staubsauger, Föhn, !Furz
# Flohmarkt
Stand m Stände cs | Wo verkaufen wir das ganze Zeug? | Zauberer, Regenwurm, Dackel, !Tanga
Vase f Vasen | Welches hässliche Erbstück muss endlich weg? | Kuh, Zahnspange, Mumie, !Leiche
Preis m Preise | Worüber wird gefeilscht? | Hamster, Pickel, Schwager, !Hintern
Kunde m Kunden w | Wer will uns immer runterhandeln? | Gorilla, Nachbar, Vampir, !Liebhaber
Kiste f Kisten | Worin liegt der ganze Kram? | Oma, Qualle, Giraffe, !Affäre
Puppe f Puppen | Welches Spielzeug schaut einen so gruselig an? | Nonne, Schwiegermutter, Vogelscheuche, !Exfreundin
Bild n Bilder | Was hing jahrelang bei der Oma im Flur? | Schwein, Skelett, Doppelkinn, !Nacktfoto
Buch n Bücher | Was hast du dreimal und nie gelesen? | Krokodil, Toupet, Faultier, !Strafregister
Teppich m Teppiche | Was rollen wir auf dem Boden aus? | Schnurrbart, Pfarrer, Pudel, !Exfreund
# Zoo
Affe m Affen w | Wen willst du dir als Erstes ansehen? | Lehrer, Bürgermeister, Opa, !Stripper
Elefant m Elefanten w | Wer hat den Rüssel? | Schwager, Busfahrer, Staubsauger, !Liebhaber
Löwe m Löwen w | Vor wem hast du ein bisschen Angst? | Zahnarzt, Hausmeister, Wackelpudding, !Gerichtsvollzieher
Eis n - gen=Eises | Was kaufen wir am Kiosk? | Baby, Ohrenschmalz, Gebiss, !Furzkissen
Käfig m Käfige | Wo sitzen die Tiere drin? | Schnurrbart, Bademantel, Bauchnabel, !Tanga
Ticket n Tickets | Was kaufen wir am Eingang? | Nasenhaar, Hühnerauge, Holzbein, !Nacktfoto
Fütterung f Fütterungen | Was dürfen wir um drei nicht verpassen? | Steuererklärung, Glatze, Unterhose, !Orgie
Kamera f Kameras | Womit machst du die Bilder? | Klobürste, Schwiegermutter, Taube, !Domina
Spielplatz m Spielplätze | Wohin wollen die Kinder am Ende? | Rollator, Kaktus, Toaster, !Schwips
# Skiurlaub
Ski m Skier | Was schnallst du dir an die Füße? | Hamster, Lockenwickler, Tintenfisch, !Tanga
Lift m Lifte | Wie kommen wir auf den Berg? | Hausmeister, Schwager, Dinosaurier, !Liebhaber
Schnee m - | Was muss fallen, damit das klappt? | Fußpilz, Weihnachtsmann, Wackelpudding, !Durchfall
Hütte f Hütten | Wo trinken wir nach der Abfahrt etwas? | Toilette, Chefin, Badewanne, !Ausnüchterungszelle
Piste f Pisten | Wo legst du dich garantiert hin? | Glatze, Tante, Leberwurst, !Exfreundin
Helm m Helme | Was schützt deinen Kopf? | Toaster, Kaktus, Frosch, !Hintern
Skilehrer m = | Wer bringt den Anfängern das Bremsen bei? | Pudel, Gartenzwerg, Staubsauger, !Stripper
Kaiserschmarrn m = | Was isst du auf dem Berg? | Regenwurm, Rollator, Popel, !Furz
Handschuh m Handschuhe | Was brauchst du gegen kalte Finger? | Pinguin, Zahnarzt, Kobold, !Knutschfleck
# Büro
Chef m Chefs | Wer darf davon auf keinen Fall erfahren? | Dackel, Kobold, Wackelpudding, !Stripper
Drucker m = | Was ist hier schon wieder kaputt? | Pfarrer, Hamster, Klempner, !Hintern
Meeting n Meetings | Was hätte auch eine Mail sein können? | Kamel, Skelett, Planschbecken, !Bordell
Computer m = | Womit arbeitest du den ganzen Tag? | Schornsteinfeger, Yeti, Kaktus, !Liebhaber
Kollege m Kollegen w | Wer isst immer die fremden Joghurts? | Waschbär, Vampir, Pudel, !Exfreund
Kaffeemaschine f Kaffeemaschinen | Was ist das wichtigste Gerät hier? | Nonne, Motorsäge, Seekuh, !Domina
Vertrag m Verträge | Was müssen wir noch unterschreiben? | Regenwurm, Schnurrbart, Zauberer, !Seitensprung
Rechnung f Rechnungen | Was hat die Buchhaltung noch nicht bezahlt? | Badekappe, Warze, Ente, !Scheidung
Kantine f Kantinen | Wo gehen wir mittags hin? | Badewanne, Hexe, Klobürste, !Orgie
# Filmdreh
Schauspieler m = | Wer spielt die Hauptrolle? | Gartenzwerg, Busfahrer, Frosch, !Liebhaber
Regisseur m Regisseure | Wer schreit hier „Action“? | Papagei, Klempner, Gorilla, !Gerichtsvollzieher
Drehbuch n Drehbücher | Wo steht, was alle sagen sollen? | Hühnerauge, Nilpferd, Toupet, !Strafregister
Kostüm n Kostüme | Was hast du vor der Kamera an? | Gebiss, Walross, Gespenst, !Nacktfoto
Szene f Szenen | Was drehen wir zuerst? | Unterhose, Windel, Krampfader, !Affäre
Leiche f Leichen | Was findet der Kommissar im ersten Akt? | Steuererklärung, Taube, Socke, !Orgie
Explosion f Explosionen | Was knallt am Ende? | Oma, Leberwurst, Perücke, !Blähung
Popcorn n - | Was essen die Leute im Saal? | Meerschweinchen, Baby, Murmeltier, !Furzkissen
Pistole f Pistolen | Womit bedroht der Bösewicht die Heldin? | Zahnbürste, Quietscheente, Klobürste, !Domina
# Renovieren
Farbe f Farben | Was streichen wir an die Wände? | Leberwurst, Schwiegermutter, Windel, !Leiche
Pinsel m = | Womit kommst du in die Ecken? | Dackel, Zahnarzt, Schnurrbart, !Tanga
Leiter f Leitern | Wie kommst du da oben ran? | Giraffe, Nonne, Tante, !Domina
Bohrer m = cs | Womit machst du das Loch? | Popel, Pfarrer, Nachbar, !Liebhaber
Wand f Wände | Was reißen wir raus? | Kuh, Glatze, Chefin, !Exfreundin
Tapete f Tapeten | Was kleben wir im Flur an? | Unterhose, Qualle, Hexe, !Scheidung
Handwerker m = | Wen rufen wir, wenn alles schiefgeht? | Kaktus, Vampir, Pudel, !Stripper
Boden m Böden | Was schleifen wir ab? | Lehrer, Hamster, Bauchnabel, !Hintern
Hammer m Hämmer cs | Womit haust du den Nagel rein? | Regenwurm, Opa, Frosch, !Exfreund
# Halloween
Kürbis m Kürbisse | Was höhlen wir aus? | Lehrer, Schwager, Hausmeister, !Hintern
Maske f Masken | Was setzt du dir auf? | Unterhose, Glatze, Schnecke, !Domina
Vampir m Vampire | Als was könntest du gehen? | Zahnarzt, Klempner, Kaugummi, !Gerichtsvollzieher
Sarg m Särge | Was stellen wir in den Eingang, damit sich alle erschrecken? | Wackeldackel, Rollator, Hamster, !Liebhaber
Blut n - | Was läuft da an der Wand runter? | Sauerkraut, Ohrenschmalz, Einhorn, !Tattoo
Spinne f Spinnen cs | Was krabbelt da in der Ecke? | Schwiegermutter, Chefin, Raupe, !Exfreundin
Friedhof m Friedhöfe | Wo treffen wir uns um Mitternacht? | Bademantel, Bauchnabel, Weihnachtsmann, !Schwips
Bonbon n Bonbons | Was wollen die Kinder an der Tür? | Gebiss, Hühnerauge, Kamel, !Furzkissen
Nebelmaschine f Nebelmaschinen | Woher kommt der ganze Rauch? | Oma, Motorsäge, Toilette, !Blähung
# Fitness
Muskel m Muskeln | Was willst du bis zum Sommer haben? | Popel, Kaktus, Schnurrbart, !Knutschfleck
Trainer m = | Wer schreit dich dabei an? | Staubsauger, Waschbär, Weihnachtsmann, !Stripper
Hantel f Hanteln | Was stemmst du? | Tante, Leberwurst, Kuh, !Leiche
Laufband n Laufbänder | Worauf hältst du nur zwei Minuten durch? | Klavier, Krokodil, Planschbecken, !Nudistencamp
Shake m Shakes | Was trinkst du direkt danach? | Tintenfisch, Wackelpudding, Fußpilz, !Durchfall
Diät f Diäten | Was hältst du immer nur bis Mittwoch durch? | Perücke, Steuererklärung, Schwiegermutter, !Affäre
Kniebeuge f Kniebeugen | Wovon hast du am nächsten Tag Muskelkater? | Nonne, Zahnspange, Seekuh, !Orgie
Sauna f Saunas | Wo schwitzt du freiwillig? | Badewanne, Kniescheibe, Giraffe, !Poritze
Schweiß m - | Was tropft hier von den Geräten? | Fußpilz, Opa, Toaster, !Exfreund
# Café
Kellner m = | Wer bringt die Bestellungen? | Pinguin, Dinosaurier, Schornsteinfeger, !Stripper
Koch m Köche cs | Wer steht hinten am Herd? | Vampir, Staubsauger, Yeti, !Exfreund
Speisekarte f Speisekarten | Woraus suchen sich die Leute etwas aus? | Unterhose, Mumie, Steuererklärung, !Domina
Trinkgeld n Trinkgelder | Was lassen nette Leute auf dem Tisch liegen? | Gebiss, Nasenhaar, Kuscheltier, !Kondom
Milch f - | Was kommt in den Cappuccino? | Achselhöhle, Qualle, Schwiegermutter, !Blähung
Theke f Theken | Wo wird bestellt? | Badewanne, Hexe, Nachbarin, !Affäre
Toilette f Toiletten | Wo ist immer eine Schlange? | Chefin, Oma, Zahnfee, !Ausnüchterungszelle
Kredit m Kredite | Wie bezahlen wir das alles? | Hamster, Gartenzwerg, Bauchnabel, !Hintern
Name m Namen gen=Namens w | Wie soll der Laden heißen? | Regenwurm, Frosch, Papagei, !Furz
# Haustier
Katze f Katzen | Um wen geht es hier eigentlich? | Schwiegermutter, Motorsäge, Hexe, !Exfreundin
Leine f Leinen | Was brauchst du beim Gassigehen? | Perücke, Krampfader, Zahnspange, !Domina
Futter n - | Was geben wir dreimal am Tag? | Klavier, Toupet, Gebiss, !Tattoo
Tierarzt m Tierärzte | Wen rufen wir an, wenn er hustet? | Bademantel, Weihnachtsmann, Klempner, !Stripper
Napf m Näpfe | Woraus frisst er? | Bauchnabel, Schnurrbart, Toaster, !Tanga
Körbchen n = | Wo schläft er? | Planschbecken, Holzbein, Klo, !Furzkissen
Haufen m = | Was müssen wir unterwegs aufsammeln? | Schwager, Pfarrer, Wackelpudding, !Hintern
Ball m Bälle | Was soll er zurückbringen? | Lehrer, Regenwurm, Kaktus, !Liebhaber
Floh m Flöhe | Was hüpft ihm im Fell herum? | Zauberer, Gorilla, Busfahrer, !Gerichtsvollzieher
# Schulfest
Direktor m Direktoren | Wer hält die Ansprache? | Dackel, Waschbär, Lockenwickler, !Gerichtsvollzieher
Tombola f Tombolas | Wo kann man etwas gewinnen? | Stinkbombe, Badewanne, Kuh, !Blähung
Waffel f Waffeln | Was backen die Eltern am Stand? | Zahnbürste, Windel, Schnecke, !Leiche
Hüpfburg f Hüpfburgen | Wo toben die Kleinen? | Schwiegermutter, Leberwurst, Seekuh, !Ausnüchterungszelle
Kostümfest n Kostümfeste | Was könnte unser Motto sein? | Huhn, Krokodil, Mammut, !Furzkissen
Zeugnis n Zeugnisse | Was gibt es kurz darauf? | Toupet, Skelett, Gespenst, !Strafregister
Eltern p Eltern | Wer kommt da alles und schaut zu? | Nilpferd, Kobold, Nonne, !Durchfall
Turnhalle f Turnhallen | Wo bauen wir bei Regen auf? | Perücke, Toilette, Giraffe, !Blähung
Kreide f Kreiden | Womit malen wir auf den Schulhof? | Leberwurst, Raupe, Klobürste, !Leiche
`;

// ---------- Szenarien ----------
// Titel | Auftrag | Einstiegsfragen; danach je Zeile eine Rolle: Name: Aufgabe | weitere Wörter, die dieser Rolle leicht herausrutschen
// „*“ vor der Kennung: Hier sind Kinder dabei. Im frechen Modus kommt das Thema nicht dran.
const SCENES = `
= grill | Grillabend | Plant den Grillabend am Samstag. Klärt, wer was mitbringt und wo ihr feiert. | Wer bringt was mit? / Was gibt es für Vegetarier?
Grillmeister: Du kümmerst dich um Grill und Kohle. | Fleisch, Wurst, Bier
Fleischbeauftragte: Du besorgst Wurst und Fleisch. | Grill, Senf, Geld
Beilagenchef: Du bringst Salat, Brot und Senf mit. | Tisch, Kuchen
Gastgeber: Du stellst deinen Garten bereit und willst, dass er heil bleibt. | Stuhl, Tisch, Grill, Wetter
Musikchefin: Du sorgst für Musik und genug Bier. | Handy, Garten, Wasser
Nachzügler: Du kommst später und willst, dass noch Wurst und Salat da sind. | Bier, Fahrrad, Fleisch
= strand | Strandurlaub | Bucht zusammen eine Woche am Meer. Einigt euch auf Unterkunft, Anreise und Programm. | Wohin geht es überhaupt? / Wer hat schon gepackt?
Reiseleitung: Du buchst Flug und Hotel. | Geld, Koffer, Strand
Sonnenanbeter: Du willst nur an den Strand und hast Angst um deine Sonnencreme. | Handtuch, Wetter, Pool
Wasserratte: Du verlangst einen Pool und hast nur einen Bikini gepackt. | Handtuch, Strand, Hotel
Frühaufsteher: Du reservierst mit dem Handtuch die Liegen am Pool. | Uhr, Buffet, Kaffee
Vielfraß: Dich interessiert nur das Buffet im Hotel. | Essen, Kuchen, Bier, Strand
Packesel: Dein Koffer ist viel zu schwer. | Flug, Tasche, Schuh, Handtuch, Sonnencreme
= umzug | Umzug | Morgen zieht einer von euch um, und nichts ist gepackt. Verteilt die Arbeit. | Wer hilft morgen wirklich? / Was tragen wir zuerst?
Fahrer: Du besorgst den Transporter. | Auto, Schlüssel, Sofa, Karton
Packer: Dir fehlen noch Kartons für die ganze Wohnung. | Lampe, Schrank, Kiste
Muskelprotz: Du trägst Sofa und Waschmaschine. | Treppe, Schrank, Bett
Schrauber: Du baust Schrank und Lampe ab. | Bett, Tisch, Hammer
Bedenkenträger: Du sorgst dich um die Treppe und um deinen Rücken. | Waschmaschine, Sofa, Tür, Schrank
Verpflegung: Du bestellst Pizza und verteilst Bier. | Geld, Essen, Wasser
= party | Überraschungsparty | Plant eine Überraschungsparty für eure Freundin Uschi. Sie darf nichts merken. | Wie locken wir Uschi hin? / Wer hält den Mund?
Konditor: Du backst die Torte und besorgst die Kerzen. | Kuchen, Ofen, Sekt
Dekorateurin: Du bist für Luftballons zuständig und übertreibst. | Kerze, Lichterkette, Tisch, Geld
Schatzmeister: Du sammelst Geld für das Geschenk ein. | Torte, Sekt, Gast
Gästeliste: Du verschickst die Einladungen und zählst die Gäste. | Handy, Uhr, Bruder
Strippenzieher: Du suchst ein gutes Versteck für alle. | Schlüssel, Tür, Handy, Gast
Stimmungskanone: Du planst ein Lied und kaufst den Sekt. | Musik, Gitarre, Bier
= camping | Campingwochenende | Ihr fahrt zwei Nächte raus in die Natur. Klärt Ausrüstung, Platz und Essen. | Wer hat so etwas schon mal gemacht? / Was vergessen wir garantiert?
Zeltmeister: Du bringst das Zelt mit und suchst noch die Heringe. | Hammer, Wald, Wetter
Frostbeule: Du brauchst einen dicken Schlafsack. | Decke, Jacke, Zelt, Lagerfeuer
Feuerteufel: Du willst ein Lagerfeuer im Wald. | Wurst, Bier, Zelt
Angsthase: Du hast Angst vor Mücken und nimmst eine Taschenlampe mit. | Wald, Zelt, Handy
Wasserratte: Du willst morgens in den See springen. | Handtuch, Wasser, Wetter, Zelt
Realist: Du denkst als Einziger an Klopapier. | Auto, Wetter, Essen, Rucksack
= weihnachten | Weihnachten | Ihr feiert dieses Jahr alle zusammen. Plant Heiligabend, bevor es Streit gibt. | Bei wem feiern wir? / Was gibt es zu essen?
Baumbeauftragte: Du besorgst den Weihnachtsbaum und den Stern für die Spitze. | Auto, Lichterkette, Kerze
Küchenchef: Du entscheidest zwischen Gans und Kartoffelsalat. | Ofen, Wein, Essen
Bäckerin: Du backst Plätzchen und bringst Glühwein mit. | Ofen, Kuchen, Stern
Elektriker: Du hängst die Lichterkette auf. | Weihnachtsbaum, Leiter, Stern, Kerze
Traditionalist: Du willst in die Kirche und eine Krippe aufbauen. | Lied, Weihnachtsbaum, Gans
Geschenkemuffel: Du willst wissen, wer wem ein Geschenk kauft. | Geld, Mutter, Bruder, Weihnachtsbaum
= hochzeit | Hochzeit | Eure Freunde heiraten in einer Woche, und ihr habt versprochen, alles zu organisieren. | Was fehlt noch? / Wer behält die Nerven?
Trauzeuge: Du passt auf den Ring und den Bräutigam auf. | Braut, Uhr, Bier
Trauzeugin: Du kümmerst dich um die Braut und ihr Kleid. | Schuh, Bräutigam, Blumenstrauß
Redner: Du sollst eine Rede halten und hast noch keine. | Braut, Bräutigam, Mikrofon, Sekt
Floristin: Du bestellst den Blumenstrauß und schmückst die Kapelle. | Braut, Tisch, Kutsche
Fahrdienst: Du organisierst eine Kutsche zum Standesamt. | Auto, Braut, Uhr
Konditor: Du bringst die Torte heil zum Fest. | Auto, Kuchen, Tisch, Braut
= wg | Putzplan in der WG | In eurer WG lebt inzwischen etwas in der Spüle. Verteilt endlich die Aufgaben. | Wer hat zuletzt geputzt? / Was riecht hier so?
Ordnungsamt: Du willst einen Putzplan, an den sich alle halten. | Müll, Bad, Küche, Schuh
Drückeberger: Du würdest höchstens den Müll runterbringen. | Putzplan, Bett, Küche, Handy
Schrubber: Du machst das Bad, aber nur mit neuem Schwamm. | Dusche, Toilette, Putzplan
Küchenhilfe: Du sollst Küche und Kühlschrank sauber machen. | Schwamm, Müll, Topf
Kassenwart: Du sammelst die Miete ein. | Geld, Putzplan, Küche, Klopapier
Chaot: Überall liegen deine Socken, und der Staubsauger macht dir Angst. | Bett, Müll, Jacke
= spiele | Spieleabend | Organisiert den Spieleabend am Freitag. Einigt euch auf ein Spiel, bevor jemand beleidigt ist. | Was spielen wir? / Wer schummelt immer?
Regelfuchs: Du kennst jede Regel und korrigierst alle. | Spiel, Karte, Punkt, Würfel
Schlechter Verlierer: Du wirst wütend, wenn der Würfel gegen dich ist. | Spiel, Regel, Gewinner, Punkt
Zocker: Du willst mit Karten um Punkte spielen. | Geld, Spiel, Bier
Gastgeberin: Du stellst Chips und Limo hin. | Tisch, Stuhl, Spiel
Streitschlichter: Du bestimmst, wer der Gewinner ist. | Regel, Punkt, Spiel, Würfel
Pedant: Dir fehlt in jedem Spiel eine Figur. | Würfel, Karte, Regel
=* klassenfahrt | Klassenfahrt | Ihr seid wieder in der 8. Klasse und fahrt fünf Tage weg. Plant alles, was die Lehrer nicht wissen sollen. | Wer schläft bei wem? / Was schmuggeln wir rein?
Klassensprecher: Du verhandelst mit der Lehrerin. | Handy, Zimmer, Bus, Nachtwanderung
Rückbank: Du willst im Bus ganz hinten sitzen. | Musik, Süßigkeit, Handy, Lehrerin
Zimmerchefin: Du verteilst die Zimmer in der Jugendherberge. | Bett, Schlüssel, Tür
Schmuggler: Du versorgst alle mit Süßigkeiten. | Rucksack, Chips, Zimmer, Lehrerin
Streber: Du freust dich auf das Museum und hast einen Stadtplan. | Lehrerin, Buch, Uhr
Angsthase: Du kriegst Heimweh und hasst die Nachtwanderung. | Mutter, Taschenlampe, Handy
= dinner | Dreigangmenü | Ihr kocht zusammen für eure Schwiegereltern und könnt eigentlich nicht kochen. Rettet den Abend. | Was kochen wir? / Wer hat das schon mal gekocht?
Chefkoch: Du suchst ein Rezept und den größten Topf. | Fleisch, Soße, Ofen
Schnippler: Du schneidest Zwiebeln und brauchst ein gutes Messer. | Salat, Tomate, Topf
Italiener ehrenhalber: Du willst Nudeln mit viel Soße. | Topf, Tomate, Wein
Sommelière: Du suchst den Wein aus. | Wasser, Geld, Fleisch, Nachtisch
Süßmaul: Dir geht es nur um den Nachtisch. | Kuchen, Eis, Rezept, Ofen
Pessimist: Du glaubst, dass der Ofen kaputt ist. | Pizza, Soße, Topf, Rezept
= garten | Schrebergarten | Ihr habt einen verwilderten Kleingarten geerbt. Macht einen Plan, bevor der Vereinsvorstand kommt. | Was machen wir zuerst? / Was pflanzen wir an?
Gärtnerin: Du willst Tomaten anbauen und suchst die Gießkanne. | Unkraut, Wasser, Schaufel
Rasenkönig: Dein Rasen muss kurz sein. | Unkraut, Zaun, Wasser, Garten
Baumeister: Du reparierst Zaun und Laube. | Hammer, Tür, Farbe
Schwerarbeiter: Du hast nur eine Schaufel und keine Schubkarre. | Kompost, Unkraut, Bier
Öko: Du verteidigst den Kompost und jedes Unkraut. | Tomate, Rasen, Müll
Faulpelz: Du willst einen Stuhl und ein Bier. | Laube, Grill, Rasen
= roadtrip | Roadtrip | Fünf Tage, ein Auto, kein Plan. Legt Route und Aufgaben fest. | Wo geht es hin? / Wer fährt?
Fahrer: Du hast als Einziger einen Führerschein dabei. | Auto, Pause, Autobahn, Schlüssel
Navigator: Du traust dem Navi nicht und meidest die Autobahn. | Handy, Stau, Karte
Kleine Blase: Du brauchst jede Stunde eine Pause an der Tankstelle. | Toilette, Wasser, Autobahn
Packmeister: Du musst alles in den Kofferraum kriegen. | Koffer, Tasche, Rucksack, Zelt
Schwarzseher: Du rechnest mit Stau und einem platten Reifen. | Auto, Wetter, Navi
Proviantchef: Du schmierst Brötchen für alle. | Kaffee, Wasser, Pause, Essen
= band | Bandgründung | Ihr gründet eine Band und habt in zwei Wochen euren ersten Auftritt. Leider kann keiner etwas. | Wie heißen wir? / Wer kann ein Instrument?
Frontfrau: Du willst ans Mikrofon und auf die Bühne. | Lied, Fan, Kostüm
Gitarrist: Du hast eine Gitarre, aber keinen Verstärker. | Lied, Bühne, Proberaum
Taktgeber: Du spielst Schlagzeug und wohnst in einem Mietshaus. | Proberaum, Auto, Gitarre, Musik
Manager: Du organisierst das Konzert. | Geld, Fan, Bühne, Vertrag
Raumsucher: Du suchst einen Proberaum. | Miete, Schlüssel, Schlagzeug, Verstärker
Größter Fan: Du bist der einzige Fan und findest den Sänger toll. | Konzert, Foto, Lied
= flohmarkt | Flohmarkt | Ihr verkauft am Sonntag euren alten Kram. Klärt, was weg darf und was es kostet. | Was kommt weg? / Wie viel wollen wir einnehmen?
Standleitung: Du baust den Stand auf und brauchst einen Tisch. | Stuhl, Auto, Wetter
Erbin: Du willst die hässliche Vase und das Bild von Tante Gerda loswerden. | Preis, Lampe, Geld
Feilscher: Du setzt für jeden Kunden einen neuen Preis fest. | Geld, Stand, Vase
Sammler: Du kannst dich von keinem Buch trennen. | Kiste, Bild, Preis, Puppe
Gruselfan: Du verkaufst eine Puppe, die nachts die Augen öffnet. | Kunde, Preis, Maske, Kiste
Lagerist: Du schleppst Kisten und einen alten Teppich. | Auto, Tisch, Stand
= zoo | Zoobesuch | Plant einen Tag im Zoo. Klärt, welche Tiere ihr seht und was es zu essen gibt. | Zu wem gehen wir zuerst? / Wer hat Angst vor Tieren?
Tierfreund: Du willst den Elefanten und die Affen sehen. | Löwe, Fütterung, Foto
Mutprobe: Du willst ganz nah an den Käfig vom Löwen. | Affe, Foto, Fütterung
Kassenwart: Du kaufst die Tickets. | Geld, Eis, Uhr, Elefant
Fotografin: Du hast die Kamera dabei. | Foto, Affe, Löwe, Elefant
Hungerhaken: Du willst nur Eis essen. | Kuchen, Affe, Geld, Spielplatz
Zeitplaner: Du willst zur Fütterung und danach auf den Spielplatz. | Uhr, Elefant, Eis
= ski | Skiurlaub | Ein Wochenende im Schnee. Einigt euch auf Ausrüstung, Hütte und Tagesplan. | Wer kann überhaupt fahren? / Was machen die Anfänger?
Profi: Du willst als Erster auf die Piste. | Ski, Lift, Schnee, Helm
Anfängerin: Du brauchst einen Skilehrer und einen Helm. | Piste, Lift, Ski
Hüttenwirt: Du willst nur in die Hütte und Kaiserschmarrn essen. | Bier, Glühwein, Pause
Materialwart: Du leihst für alle Skier und Handschuhe aus. | Helm, Schuh, Jacke
Wetterfrosch: Du sorgst dich, ob genug Schnee liegt. | Wetter, Piste, Handy, Lift
Höhenangst: Du hast Angst vor dem Lift. | Hütte, Piste, Skilehrer, Schnee
= buero | Büro ohne Chefin | Eure Chefs sind eine Woche weg. Haltet den Laden am Laufen, ohne dass es auffällt. | Was müssen wir unbedingt erledigen? / Was darf keiner erfahren?
Stellvertretung: Du tust so, als wärst du der Chef. | Meeting, Termin, Kollege, Vertrag
Technik: Du kämpfst mit Drucker und Computer. | Kollege, Kaffee, Meeting
Kaffeedienst: Du bewachst die Kaffeemaschine. | Kaffee, Milch, Kuchen, Kollege
Buchhaltung: Du suchst eine Rechnung und einen Vertrag. | Geld, Drucker, Chef
Petze: Du beobachtest jeden Kollegen. | Chef, Handy, Pause, Kantine
Mittagspause: Du sagst jedes Meeting ab und gehst in die Kantine. | Essen, Kaffee, Termin
= film | Filmdreh | Ihr dreht einen Krimi mit einem Budget von 50 Euro. Klärt Handlung, Rollen und Effekte. | Worum geht es in dem Film? / Wer spielt mit?
Regie: Du bist der Regisseur und änderst ständig das Drehbuch. | Szene, Kamera, Schauspieler
Star: Du bist der beste Schauspieler und willst in jede Szene. | Kostüm, Drehbuch, Geld
Requisite: Du besorgst eine Pistole aus Plastik. | Leiche, Auto, Blut, Messer
Effekte: Du willst eine Explosion. | Blut, Auto, Szene, Nebelmaschine
Kostümbild: Du suchst für jeden ein Kostüm. | Schuh, Schauspieler, Kleid, Maske
Nebenrolle: Du spielst die Leiche und willst Popcorn. | Szene, Blut, Pause
= renovieren | Renovieren | Ihr macht eure Wohnung schön, ohne Ahnung und ohne Kaution. Verteilt die Arbeiten. | Welches Zimmer zuerst? / Wer kann so etwas?
Malerin: Du suchst Farbe und Pinsel aus. | Wand, Leiter, Tapete
Abrissbirne: Du willst eine Wand einreißen und hast einen Hammer. | Bohrer, Tür, Müll
Kletterer: Du stehst auf der Leiter und siehst nicht nach unten. | Lampe, Pinsel, Farbe, Wand
Heimwerker: Du leihst dir den Bohrer. | Wand, Hammer, Lampe, Leiter
Tapezierer: Du klebst die Tapete schief an. | Wand, Leiter, Wasser, Farbe
Vernünftige: Du willst einen Handwerker für den Boden rufen. | Geld, Termin, Wand
= halloween | Halloweenparty | Plant die gruseligste Party der Stadt. Klärt Deko, Kostüme und Schockmomente. | Als was geht ihr? / Womit erschrecken wir alle?
Schnitzer: Du höhlst die Kürbisse aus. | Messer, Kerze, Tisch, Bonbon
Verwandlungskünstler: Du gehst als Vampir oder mit Maske. | Kostüm, Blut, Sarg
Bühnenbau: Du besorgst einen Sarg und eine Nebelmaschine. | Auto, Tür, Vampir
Schminkerin: Du rührst in der Küche falsches Blut an. | Vampir, Maske, Kostüm
Mutige: Du willst auf den Friedhof. | Taschenlampe, Sarg, Handy, Vampir
Süßwarenchef: Du verteilst Bonbons und hast Angst vor Spinnen. | Kürbis, Tür, Geld
= fitness | Fit bis zum Sommer | Ihr wollt gemeinsam in Form kommen. Macht einen Trainingsplan, den ihr nicht nach zwei Tagen aufgebt. | Wer fängt an? / Was ist unser Ziel?
Antreiberin: Du spielst den Trainer und kennst keine Gnade. | Kniebeuge, Schweiß, Uhr, Laufband
Bodybuilder: Du zählst deine Muskeln und stemmst jede Hantel. | Shake, Foto, Trainer
Theoretiker: Du planst eine Diät und trinkst jeden Shake. | Buch, Muskel, Salat
Ausdauerwunder: Du willst nur auf das Laufband. | Schuh, Musik, Wasser, Schweiß
Wellnessfan: Du willst sofort in die Sauna. | Handtuch, Dusche, Pause, Schweiß
Jammerlappen: Du hasst Schweiß und Kniebeugen. | Pause, Muskel, Pizza
= cafe | Café eröffnen | Ihr eröffnet nächsten Monat ein Café. Einigt euch auf Namen, Angebot und Personal. | Wie heißt unser Laden? / Was gibt es bei uns?
Geschäftsführung: Du brauchst einen Kredit und einen Namen. | Geld, Miete, Vertrag
Service: Du bist Kellner und lebst vom Trinkgeld. | Tisch, Kuchen, Kaffee
Küche: Du bist der Koch und schreibst die Speisekarte. | Kuchen, Ofen, Brötchen
Barista: Du stehst hinter der Theke und brauchst Milch. | Kaffee, Kaffeemaschine, Trinkgeld
Einrichterin: Du suchst Stühle und Tische aus. | Lampe, Farbe, Theke
Hygiene: Du willst eine saubere Toilette. | Wasser, Müll, Kellner, Klopapier
= haustier | Haustier in Pflege | Ihr passt zwei Wochen auf die Tiere der Nachbarn auf. Teilt euch auf, bevor etwas entläuft. | Wer nimmt wen? / Was darf auf keinen Fall passieren?
Katzenflüsterer: Du nimmst die Katze. | Futter, Sofa, Tierarzt, Tür
Gassigeher: Du läufst mit dem Hund an der Leine. | Haufen, Ball, Wetter
Futtermeisterin: Du füllst Napf und Futter auf. | Katze, Hund, Wasser
Notfallkontakt: Du hast die Nummer vom Tierarzt. | Handy, Katze, Hund, Floh
Tatortreiniger: Du sammelst jeden Haufen ein. | Hund, Tasche, Katze, Leine
Spielkind: Du wirfst den Ball und kaufst ein neues Körbchen, weil im alten ein Floh wohnt. | Hund, Katze
=* schulfest | Schulfest | Ihr organisiert das Sommerfest der Grundschule. Verteilt Stände und Aufgaben. | Welche Stände brauchen wir? / Was machen wir bei Regen?
Elternvertretung: Du verhandelst mit Eltern und Direktor. | Termin, Kuchen, Zeugnis
Losverkäufer: Du planst die Tombola. | Geld, Geschenk, Tisch, Eltern
Waffelbäcker: Du backst Waffeln und brauchst dringend Strom. | Tisch, Geld, Kaffee, Eltern
Aufsicht: Du bewachst die Hüpfburg. | Eltern, Schuh, Wetter, Direktor
Bastelecke: Du verteilst Kreide. | Farbe, Tisch, Kostümfest, Bild
Schlechtwetterplan: Du reservierst die Turnhalle. | Wetter, Direktor, Hüpfburg, Schlüssel
`;

export const NOUNS = {};
const parseNoun = (g, sg, pl, flags = []) => {
  const n = { g, sg: g === 'p' ? null : sg, pl: pl === '-' ? null : pl === '=' ? sg : pl };
  for (const f of flags) { if (f === 'w') n.w = true; else if (f === 'cs') n.cs = true; else if (f.startsWith('gen=')) n.gen = f.slice(4); }
  return n;
};
export const CHEEKY_KEYS = new Set();
export const FUNNY_KEYS = []; // alle Ersatzwörter, auch die frechen
for (const [src, cheeky] of [[FUNNY, false], [CHEEKY, true]]) for (const [g, list] of Object.entries(src)) for (const item of list.split(',')) {
  const [head, ...flags] = item.trim().split(/\s+/), [sg, pl] = head.split(':');
  NOUNS[sg] = parseNoun(g, sg, pl, flags);
  FUNNY_KEYS.push(sg);
  if (cheeky) CHEEKY_KEYS.add(sg);
}

// key -> { q, r: [Ersatz], x: [freche Ersatzwörter] }
export const WORDS = {};
export const GENERAL = [];
export const RAW_PAIRS = []; // für die Prüfung im Test
let general = false;
const sections = [];
for (const line of LIST.trim().split('\n')) {
  if (line.startsWith('#')) { general = line.includes('überall'); if (!general) sections.push([]); continue; }
  const [head, q, repl] = line.split('|').map((s) => s.trim()), [key, g, pl, ...flags] = head.split(/\s+/);
  NOUNS[key] = { ...parseNoun(g, key, pl, flags), ...(NOUNS[key]?.w ? { w: true } : {}) };
  const all = repl.split(',').map((s) => s.trim());
  WORDS[key] = { q, r: all.filter((s) => !s.startsWith('!')), x: all.filter((s) => s.startsWith('!')).map((s) => s.slice(1)) };
  for (const r of all) RAW_PAIRS.push([key, r.replace('!', ''), r.startsWith('!')]);
  (general ? GENERAL : sections[sections.length - 1]).push(key);
}

// Szenario: { id, title, text, kids, start: [Fragen], roles: [{ t, d, w: [Wörter, die in der Rolle naheliegen] }], w: [Wörter des Themas], all: [w und alle Rollenwörter] }
export const SCENARIOS = [];
for (const line of SCENES.trim().split('\n')) {
  if (line.startsWith('=')) {
    const [id, title, text, start] = line.slice(1).split('|').map((s) => s.trim());
    SCENARIOS.push({ id: id.replace('*', '').trim(), kids: id.startsWith('*'), title, text, start: start.split('/').map((s) => s.trim()), roles: [], w: sections[SCENARIOS.length] });
  } else {
    const i = line.indexOf(':'), [d, more = ''] = line.slice(i + 1).split('|').map((s) => s.trim()), sc = SCENARIOS[SCENARIOS.length - 1];
    const found = [...d.matchAll(/\p{Lu}\p{L}+/gu)].map((m) => Object.keys(WORDS).find((k) => matches(NOUNS[k], m[0]))).filter(Boolean);
    const extra = more.split(',').map((s) => s.trim()).filter(Boolean);
    for (const w of extra) if (!WORDS[w]) throw new Error(`${sc.id}: „${w}“ steht nicht in der Wortliste`);
    sc.roles.push({ t: line.slice(0, i), d, w: [...new Set([...found, ...extra])] });
  }
}
for (const sc of SCENARIOS) sc.all = [...new Set([...sc.w, ...sc.roles.flatMap((r) => r.w)])];
export const scenario = (id) => SCENARIOS.find((s) => s.id === id);

// ---------- Modi ----------
export const MODES = {
  klassisch: { name: 'Klassisch', text: 'Jeder verflucht ein Wort von jemand anderem.' },
  kette: { name: 'Kettenfluch', text: 'Jede Runde ein Fluch mehr. Unentdeckte bleiben geheim bis zum Schluss.' },
  einer: { name: 'Alle gegen einen', text: 'Alle Flüche treffen dieselbe Person. Ist es wirklich die, die du denkst?' },
  selbst: { name: 'Selber tippen', text: 'Du erfindest selbst, was die anderen lesen.' },
  maulwurf: { name: 'Maulwurf', text: 'Eine Person ist nicht verflucht und tut nur so. Wer?' },
  blitz: { name: 'Blitz', text: 'Kurzer Chat, zwei Flüche pro Person. Melde sie sofort.' },
};
