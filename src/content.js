// Alle Spielinhalte: Plattformen, Fragen, Fotos und Ersatztexte.
// `spicy: true` wird im familienfreundlichen Modus ausgeblendet.

import { RAW_QUESTIONS } from './questions.js';

export const PLATFORMS = {
  social: {
    shapes: ['M', 'F'], alt: ['S'],
    id: 'social', name: 'Piepser', icon: '🐤',
    victimTask: 'Antworte ehrlich – kurz wie ein Post.',
    twistTask: 'Häng einen Hashtag dran, der alles kippen lässt.',
    twistLabel: 'Hashtag', twistMax: 32, twistPlaceholder: '#Hashtag',
  },
  news: {
    shapes: ['M'], alt: ['F'],
    id: 'news', name: 'Eilmeldung24', icon: '📰',
    victimTask: 'Antworte ehrlich – als Leserkommentar.',
    twistTask: 'Schreib die Schlagzeile, unter der dieser Kommentar steht.',
    twistLabel: 'Schlagzeile', twistMax: 80, twistPlaceholder: 'Schlagzeile',
  },
  crowd: {
    shapes: ['U'], alt: ['M'],
    id: 'crowd', name: 'Spendierhosen', icon: '💸',
    victimTask: 'Antworte ehrlich – warum du das unterstützt.',
    twistTask: 'Erfinde das Spendenprojekt, das hier unterstützt wird.',
    twistLabel: 'Spendenprojekt', twistMax: 60, twistPlaceholder: 'Name des Projekts',
  },
  checkin: {
    shapes: ['W'], alt: ['F'],
    id: 'checkin', name: 'Hingegangen', icon: '📍',
    victimTask: 'Antworte ehrlich – als kurze Bewertung.',
    twistTask: 'Welcher Ort wurde hier bewertet?',
    twistLabel: 'Ort', twistMax: 44, twistPlaceholder: 'Ort',
  },
  job: {
    shapes: ['K'], alt: ['I'],
    id: 'job', name: 'KarriereKontakt', icon: '💼',
    victimTask: 'Antworte ehrlich – als Fähigkeit im Profil.',
    twistTask: 'Wem gehört dieses Profil? Eine Person oder ein Beruf.',
    twistLabel: 'Profil von', twistMax: 44, twistPlaceholder: 'Person oder Beruf',
  },
  video: {
    shapes: ['M', 'F'], alt: ['S'],
    id: 'video', name: 'GuckTube', icon: '▶️',
    victimTask: 'Antworte ehrlich – als Kommentar.',
    twistTask: 'Gib dem Video, unter dem das steht, einen Titel.',
    twistLabel: 'Videotitel', twistMax: 80, twistPlaceholder: 'Titel des Videos',
  },
  classifieds: {
    shapes: ['B'], alt: ['W'],
    id: 'classifieds', name: 'Ramschmarkt', icon: '🏷️',
    victimTask: 'Antworte ehrlich – das landet in einer Anzeige.',
    twistTask: 'Was wird hier verkauft?',
    twistLabel: 'Artikel', twistMax: 50, twistPlaceholder: 'Was wird verkauft?',
  },
  dating: {
    shapes: ['I', 'K'], alt: ['U'],
    id: 'dating', name: 'Herzklopfen', icon: '💘',
    victimTask: 'Antworte ehrlich – das kommt in dein „Über mich“.',
    twistTask: 'Wonach sucht diese Person? Schreib die Profil-Überschrift.',
    twistLabel: 'Sucht', twistMax: 60, twistPlaceholder: 'Suche …',
  },
  recipe: {
    shapes: ['W'], alt: ['F'],
    id: 'recipe', name: 'Kochlöffel', icon: '🍳',
    victimTask: 'Antworte ehrlich – als Bewertung unter einem Rezept.',
    twistTask: 'Unter welchem Rezept steht diese Bewertung?',
    twistLabel: 'Rezept', twistMax: 50, twistPlaceholder: 'Name des Gerichts',
  },
  chat: {
    shapes: ['S'], alt: ['E'],
    id: 'chat', name: 'Hausflur-Chat', icon: '💬',
    victimTask: 'Antworte ehrlich – als Nachricht im Nachbarschafts-Chat.',
    twistTask: 'Auf welche Nachricht im Nachbarschafts-Chat ist das die Antwort?',
    twistLabel: 'Nachricht davor', twistMax: 90, twistPlaceholder: 'Nachricht eines Nachbarn',
  },
  forum: {
    shapes: ['R'], alt: ['E'],
    id: 'forum', name: 'Weißwer?', icon: '🤔',
    victimTask: 'Antworte ehrlich – das wird die hilfreichste Antwort in einem Ratgeber-Forum.',
    twistTask: 'Welche Frage hat jemand im Forum gestellt?',
    twistLabel: 'Frage im Forum', twistMax: 90, twistPlaceholder: 'Frage eines Users',
  },
  quote: {
    shapes: ['R'], alt: ['M'],
    id: 'quote', name: 'Weisheit des Tages', icon: '🌅',
    victimTask: 'Antworte ehrlich – das wird ein Kalenderspruch.',
    twistTask: 'Wer hat das gesagt? Eine Person, ein Tier oder ein Ding.',
    twistLabel: 'Gesagt von', twistMax: 44, twistPlaceholder: 'Wer hat das gesagt?',
  },
  police: {
    shapes: ['E'], alt: ['S'],
    id: 'police', name: 'Polizeibericht', icon: '🚨',
    victimTask: 'Antworte ehrlich – das wird eine Zeugenaussage.',
    twistTask: 'Was ist hier passiert? Beschreib den Vorfall.',
    twistLabel: 'Vorfall', twistMax: 80, twistPlaceholder: 'Was ist passiert?',
  },
  photo: {
    id: 'photo', name: 'Knipsgram', icon: '📸', final: true,
    victimTask: 'Such dir ein Profilfoto aus – oder lade ein eigenes hoch.',
    twistTask: 'Schreib die Bildunterschrift – im Namen von {victim}.',
    twistLabel: 'Bildunterschrift', twistMax: 100, twistPlaceholder: 'Bildunterschrift',
  },
};

export const REGULAR_PLATFORMS = ['social', 'news', 'crowd', 'checkin', 'job', 'video', 'classifieds', 'dating', 'recipe', 'chat', 'forum', 'quote', 'police'];
export const FINAL_PLATFORM = 'photo';

// Antwortformen: Jede Frage verlangt eine bestimmte Art Antwort.
// `shapes` einer Plattform passen genau in ihr Feld. `alt` passt noch gut und kommt erst dran,
// wenn die Gruppe alle passenden Fragen schon hatte.
export const SHAPES = {
  M: 'Kommentar oder Meinung',
  F: 'Gefühl',
  U: 'Begründung („Weil …“)',
  W: 'Bewertung',
  K: 'Fähigkeit',
  I: 'Über mich',
  B: 'Beschreibung eines Gegenstands oder Zustands',
  S: 'Antwort oder Ausrede, die man sagt',
  R: 'Ratschlag',
  E: 'Erlebnis',
};

// Fragen-Kategorien (Themen). Der Host wählt in der Lobby, welche mitspielen.
// spicy: im Familienmodus gesperrt. adult: nur nach 18+-Freischaltung durch den Host.
export const CATEGORIES = [
  { id: 'peinlich', name: 'Peinlich', emoji: '🙈', spicy: true },
  { id: 'liebe', name: 'Liebe & Dating', emoji: '💘', spicy: true },
  { id: 'party', name: 'Party & Nacht', emoji: '🍻', spicy: true },
  { id: 'suenden', name: 'Geheimnisse & Sünden', emoji: '😈', spicy: true },
  { id: 'runde', name: 'Über die Runde', emoji: '👀', spicy: true },
  { id: 'verrueckt', name: 'Völlig verrückt', emoji: '🤪', spicy: false },
  { id: 'alltag', name: 'Alltag', emoji: '🧺', spicy: false },
  { id: 'essen', name: 'Essen & Trinken', emoji: '🍕', spicy: false },
  { id: 'freizeit', name: 'Freizeit & Urlaub', emoji: '🏖️', spicy: false },
  { id: 'familie', name: 'Familie & Freunde', emoji: '👨‍👩‍👧', spicy: false },
  { id: 'schule', name: 'Schule & Job', emoji: '📚', spicy: false },
  { id: 'schlafzimmer', name: 'Schlafzimmer', emoji: '🛏️', spicy: true, adult: true },
  { id: 'mitternacht', name: 'Nach Mitternacht', emoji: '🌙', spicy: true, adult: true },
  { id: 'zweideutig', name: 'Versaut', emoji: '🍑', spicy: true, adult: true },
];
export const DEFAULT_CATEGORIES = ['peinlich', 'liebe', 'party', 'suenden', 'runde', 'verrueckt', 'alltag', 'essen', 'freizeit', 'familie'];
export const ADULT_CATEGORIES = CATEGORIES.filter((c) => c.adult).map((c) => c.id);

// Fragen je Thema als { shape, q }; die Texte stehen in questions.js
export const QUESTIONS = Object.fromEntries(Object.entries(RAW_QUESTIONS)
  .map(([cat, byShape]) => [cat, Object.entries(byShape).flatMap(([shape, list]) => list.map((q) => ({ shape, q })))]));

// Finale: echte Zufallsfotos von picsum.photos
export const PHOTO_CHOICES = 5;
export const randomPhotoUrl = (seed) => `https://picsum.photos/seed/rr${seed}/720/540`;

// Ersatztexte, falls jemand die Zeit verpasst.
export const FALLBACK = {
  answers: {
    social: ['Ich kann einfach nicht genug davon bekommen.', 'Ehrlich gesagt mach ich das jeden Tag.', 'Hab gestern drei Stunden damit verbracht 😅', 'Das ist mein komplettes Lebensgefühl.', 'Hätte nie gedacht, dass ich das mal so mag.'],
    news: ['Wurde auch Zeit, ehrlich.', 'Ich wusste es schon immer.', 'Finde ich gut, solange es mich nicht betrifft.', 'Endlich sagt es mal jemand!', 'Ich hab vorsorglich schon mal geweint.'],
    crowd: ['Ich würde sofort alles geben, was ich habe!', 'Darauf hab ich mein Leben lang gewartet.', 'Nehmt mein Geld. Alles.', 'Endlich versteht mich jemand.', 'Das brauche ich jeden einzelnen Morgen.'],
    checkin: ['Fünf Sterne. Würde jederzeit wiederkommen.', 'Etwas eng, aber sehr gemütlich.', 'Hat komisch gerochen, aber ich liebe es.', 'War kurz, aber intensiv.', 'Alle waren sehr nett zu mir.'],
    job: ['Ich kann stundenlang regungslos dasitzen.', 'Ich bin extrem gut darin, Dinge zu verstecken.', 'Ich höre alles, was im Nebenraum gesagt wird.', 'Ich kann sehr laut und sehr lange singen.', 'Ich esse schneller als alle anderen.'],
    video: ['Ich hab das bestimmt 40 Mal geguckt.', 'Mein Lieblingsvideo, ohne Witz.', 'Ich musste so heulen 😭', 'Schick ich gleich meiner Mutter.', 'Hab das direkt zu Hause nachgemacht.'],
    classifieds: ['Kaum benutzt, riecht nur ein bisschen.', 'Ich trenne mich schweren Herzens.', 'Funktioniert, wenn man fest dran glaubt.', 'Nur an Selbstabholer, bitte keine Fragen.', 'War ein Geschenk, wollte ich nie.'],
    dating: ['Ich bin spontan und liebe Abenteuer.', 'Ich schlafe gerne lange und viel.', 'Ich kann stundenlang über nichts reden.', 'Meine Mutter findet mich toll.', 'Ich bin eigentlich ganz normal.'],
    recipe: ['Hat die ganze Familie probiert, einmal.', 'Schmeckt besser, als es aussieht.', 'Ich mach das jetzt jeden Sonntag.', 'Fünf Sterne, nie wieder.', 'Meine Katze war begeistert.'],
    forum: ['Einfach fest drücken und dabei lächeln.', 'Bei mir hat warmes Wasser geholfen.', 'Ich mach das immer zweimal am Tag.', 'Nicht nachdenken, einfach machen.', 'Am besten mit einem Freund zusammen.'],
    quote: ['Manchmal muss man einfach liegen bleiben.', 'Alles wird gut, nur nicht heute.', 'Wer nichts erwartet, wird satt.', 'Ich bereue nichts außer allem.', 'Morgen ist auch noch ein Tag.'],
    police: ['Ich hab nur kurz weggeschaut, ehrlich.', 'Es ging alles sehr schnell und war sehr laut.', 'Plötzlich war alles voller Schaum.', 'Er hat gelächelt und ist weggerannt.', 'Ich dachte, das gehört so.'],
    chat: ['Ja, das war ich. Sorry.', 'Ich kümmere mich drum, versprochen.', 'Haha, ihr kennt mich doch 😅', 'Kommt nicht wieder vor.', 'Wer hat euch das erzählt?'],
  },
  twists: {
    social: ['#Zahnarztbesuch', '#MeineSteuererklärung', '#ImFahrstuhlSteckengeblieben', '#BeimElternabend', '#MitDemHundDesNachbarn'],
    news: ['Mann lebt seit neun Jahren unbemerkt in Möbelhaus', 'Studie: Jeder Dritte spricht nachts mit seinem Toaster', 'Ganzes Dorf vergisst gleichzeitig, wie Treppen funktionieren', 'Polizei sucht Unbekannten, der überall Mayo hinterlässt', 'Rentnerin gewinnt Wettessen gegen Braunbär'],
    crowd: ['Ein Schwimmbad nur für Tauben', 'Socken, die nach Lasagne riechen', 'Ein Denkmal für meinen Ex', 'Unterhosen mit eingebautem Navi', 'Ein Musical über Steuerrecht'],
    checkin: ['Die Waschanlage an der A8', 'Der Mülleimer hinter dem Bahnhof', 'Die Toilette im Regionalzug', 'Die Umkleide im Hallenbad', 'Das Wartezimmer beim Tierarzt'],
    job: ['Kaufhausdetektiv in Rente', 'Hochzeitsredner', 'Professioneller Schlafwandler', 'Der Hamster von Familie Müller', 'Dein neuer Zahnarzt'],
    video: ['Mann isst 60 rohe Zwiebeln am Stück', '10 Stunden Staubsaugergeräusche', 'Wie man einen Fisch richtig küsst', 'Ich zeige euch meinen Zehennagel (ASMR)', 'Synchronschwimmen geht komplett schief'],
    classifieds: ['Gebrauchte Zahnbürste, fast neu', 'Omas drittes Gebiss', 'Mein Ex (selbst abholen)', 'Ein Eimer Sand vom Urlaub', 'Halbe Lasagne von gestern'],
    dating: ['Suche jemanden, der meine Steuererklärung macht', 'Suche Mitbewohner für meinen Keller', 'Suche Ersatz für meine Mutter', 'Suche Komplizen, keine Fragen', 'Suche jemanden mit Auto, sonst egal'],
    recipe: ['Rohe Zwiebeln mit Nutella', 'Omas Spezialsuppe (Zutaten geheim)', 'Toast aus der Mikrowelle', 'Fischstäbchen-Tiramisu', 'Angebranntes Leitungswasser'],
    forum: ['Wie werde ich meinen Mitbewohner los?', 'Ist es normal, mit seinem Toaster zu reden?', 'Wie bekomme ich Kaugummi aus den Haaren meiner Oma?', 'Wie überlebe ich ein Abendessen mit den Schwiegereltern?', 'Was tun, wenn der Hamster ausgebüxt ist?'],
    quote: ['Ein müder Hamster', 'Mein Steuerberater', 'Ein Kaktus kurz vor dem Umtopfen', 'Die Mikrowelle um 3 Uhr nachts', 'Oma nach dem dritten Eierlikör'],
    police: ['Einbruch in eine Hüpfburg', 'Wildschwein im Möbelhaus', 'Diebstahl von 40 Gartenzwergen', 'Mann klebt an Supermarkttür fest', 'Nachbarn streiten um ein Trampolin'],
    chat: ['Wer hat schon wieder in den Aufzug gemacht?', 'Hat jemand meine Unterhose vom Balkon gesehen?', 'Ab heute keine Partys mehr nach 20 Uhr!', 'Wer füttert eigentlich die Ratten im Keller?', 'Der Typ aus dem 3. Stock singt wieder nachts.'],
    photo: ['Endlich mit meiner großen Liebe vereint ❤️', 'So sehe ich jeden Morgen aus.', 'Meine Familie, wie sie wirklich ist.', 'Mein neues Bewerbungsfoto.', 'Ich bin jetzt offiziell verlobt!'],
  },
};
