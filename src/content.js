// Alle Spielinhalte: Plattformen, Fragen, Fotos und die Texte von Bot "Bernd".
// `spicy: true` wird im familienfreundlichen Modus ausgeblendet.

export const PLATFORMS = {
  social: {
    id: 'social', name: 'Piepser', icon: '🐤',
    victimTask: 'Antworte ehrlich – als kurzer Post.',
    twistTask: 'Häng einen Hashtag dran, der alles kippen lässt.',
    twistLabel: 'Hashtag', twistMax: 32, twistPlaceholder: '#Hashtag',
  },
  news: {
    id: 'news', name: 'Eilmeldung24', icon: '📰',
    victimTask: 'Antworte ehrlich – als Leserkommentar.',
    twistTask: 'Schreib die Schlagzeile, unter der dieser Kommentar steht.',
    twistLabel: 'Schlagzeile', twistMax: 80, twistPlaceholder: 'Schlagzeile',
  },
  crowd: {
    id: 'crowd', name: 'Spendierhosen', icon: '💸',
    victimTask: 'Antworte ehrlich – als Unterstützer-Kommentar.',
    twistTask: 'Erfinde das Spendenprojekt, das hier unterstützt wird.',
    twistLabel: 'Spendenprojekt', twistMax: 60, twistPlaceholder: 'Name des Projekts',
  },
  checkin: {
    id: 'checkin', name: 'Hingegangen', icon: '📍',
    victimTask: 'Antworte ehrlich – als kurze Bewertung.',
    twistTask: 'Welcher Ort wurde hier bewertet?',
    twistLabel: 'Ort', twistMax: 44, twistPlaceholder: 'Ort',
  },
  job: {
    id: 'job', name: 'KarriereKontakt', icon: '💼',
    victimTask: 'Antworte ehrlich – als Fähigkeit im Profil.',
    twistTask: 'Wem gehört dieses Profil? Eine Person oder ein Beruf.',
    twistLabel: 'Profil von', twistMax: 44, twistPlaceholder: 'Person oder Beruf',
  },
  video: {
    id: 'video', name: 'GuckTube', icon: '▶️',
    victimTask: 'Antworte ehrlich – als Kommentar.',
    twistTask: 'Gib dem Video, unter dem das steht, einen Titel.',
    twistLabel: 'Videotitel', twistMax: 80, twistPlaceholder: 'Titel des Videos',
  },
  photo: {
    id: 'photo', name: 'Knipsgram', icon: '📸', final: true,
    victimTask: 'Such dir ein Foto für dein Profil aus.',
    twistTask: 'Schreib die Bildunterschrift – im Namen von {victim}.',
    twistLabel: 'Bildunterschrift', twistMax: 100, twistPlaceholder: 'Bildunterschrift',
  },
};

export const REGULAR_PLATFORMS = ['social', 'news', 'crowd', 'checkin', 'job', 'video'];
export const FINAL_PLATFORM = 'photo';

export const PROMPTS = {
  social: [
    { q: 'Was hältst du von Ananas auf Pizza?' },
    { q: 'Wie fühlst du dich montags um sieben Uhr morgens?' },
    { q: 'Was denkst du über Leute, die im Zug laut telefonieren?' },
    { q: 'Dein ehrliches Urteil über Socken in Sandalen?' },
    { q: 'Was hältst du von Sprachnachrichten, die länger als drei Minuten sind?' },
    { q: 'Wie findest du deinen eigenen Musikgeschmack?' },
    { q: 'Was sagst du zu Glitzer?' },
    { q: 'Wie stehst du zum Mittagsschlaf?' },
    { q: 'Was hältst du von Gruppenchats?' },
    { q: 'Wie fandest du deinen letzten Haarschnitt?' },
    { q: 'Was denkst du über Weihnachtsdeko im September?' },
    { q: 'Wie findest du es, früh aufzustehen?' },
    { q: 'Wie war deine letzte Party?', spicy: true },
    { q: 'Was hältst du von Dating-Apps?', spicy: true },
  ],
  news: [
    { q: 'Was sagst du dazu: Die Mensa streicht Pommes vom Speiseplan.' },
    { q: 'Was hältst du davon, dass es nächstes Jahr mehr Feiertage gibt?' },
    { q: 'Sollte es Hausaufgaben überhaupt noch geben?' },
    { q: 'Was sagst du dazu: Ein neues Smartphone kostet jetzt 3000 Euro.' },
    { q: 'Was hältst du von E-Scootern in der Innenstadt?' },
    { q: 'Was sagst du dazu: Forscher wollen den Schlaf abschaffen.' },
    { q: 'Was hältst du vom Wetter in letzter Zeit?' },
    { q: 'Was sagst du dazu: Ab sofort ist Rasenmähen am Sonntag Pflicht.' },
    { q: 'Was hältst du von der Vier-Tage-Woche?' },
    { q: 'Was sagst du dazu: Die Bahn ist ab heute immer pünktlich.' },
    { q: 'Was sagst du dazu: Bier wird schon wieder teurer.', spicy: true },
  ],
  crowd: [
    { q: 'Wofür würdest du sofort 50 Euro ausgeben?' },
    { q: 'Was wünschst du dir schon dein ganzes Leben?' },
    { q: 'Welches Problem in deinem Alltag muss endlich jemand lösen?' },
    { q: 'Was würdest du von einem Lottogewinn als Erstes kaufen?' },
    { q: 'Was fehlt in deinem Zimmer noch?' },
    { q: 'Wofür würdest du stundenlang Schlange stehen?' },
    { q: 'Welches Hobby würdest du gern anfangen?' },
    { q: 'Was sollte es in jedem Supermarkt geben?' },
    { q: 'Was würde deinen Morgen sofort besser machen?' },
    { q: 'Womit könnte man dich jederzeit bestechen?' },
  ],
  checkin: [
    { q: 'Wie war dein letztes Frühstück?' },
    { q: 'Wie war dein letzter Urlaub?' },
    { q: 'Wie bequem ist dein Bett?' },
    { q: 'Wie war das letzte Konzert, auf dem du warst?' },
    { q: 'Wie war dein erster Schultag?' },
    { q: 'Wie schmeckt das Essen bei deinen Großeltern?' },
    { q: 'Wie findest du deinen Arbeits- oder Lernplatz?' },
    { q: 'Wie war die letzte Geburtstagsfeier, auf der du warst?' },
    { q: 'Wie war dein letzter Ausflug?' },
    { q: 'Wie war dein letzter Kater?', spicy: true },
  ],
  job: [
    { q: 'Was kannst du besser als die meisten?' },
    { q: 'Was ist dein geheimes Talent?' },
    { q: 'Was würden deine Freunde als deine größte Stärke nennen?' },
    { q: 'Was machst du, wenn dich keiner sieht?' },
    { q: 'Worin hast du jahrelange Erfahrung?' },
    { q: 'Was ist deine Superkraft im Alltag?' },
    { q: 'Was beherrschst du im Schlaf?' },
    { q: 'Wofür bist du in deinem Freundeskreis bekannt?' },
    { q: 'Was hast du dir selbst beigebracht?' },
    { q: 'Was kannst du stundenlang machen, ohne müde zu werden?' },
  ],
  video: [
    { q: 'Was sagst du zu deinem Lieblingsessen?' },
    { q: 'Worüber hast du zuletzt laut gelacht?' },
    { q: 'Was hast du zuletzt zum ersten Mal ausprobiert?' },
    { q: 'Wie findest du Tanzvideos?' },
    { q: 'Was beruhigt dich am meisten?' },
    { q: 'Was war dein peinlichster Moment in der Schule?' },
    { q: 'Welches Geräusch liebst du?' },
    { q: 'Was isst du am liebsten um Mitternacht?' },
    { q: 'Was war das Beste an deinem letzten Wochenende?' },
    { q: 'Wie findest du Katzenvideos?' },
  ],
};

// Fotos fürs Finale: Beschreibung + Emoji-Motiv
export const PHOTOS = [
  { d: 'Ein Opa auf einem Skateboard', e: '👴🛹' },
  { d: 'Eine Taube mit Sonnenbrille', e: '🐦🕶️' },
  { d: 'Ein Eisblock mitten im Wald', e: '🧊🌲' },
  { d: 'Jemand umarmt einen riesigen Kürbis', e: '🤗🎃' },
  { d: 'Ein Hund im Pulli vor dem Laptop', e: '🐶💻' },
  { d: 'Eine Torte, die gerade in sich zusammenfällt', e: '🎂💥' },
  { d: 'Ein Mann im Anzug im Planschbecken', e: '🕴️💦' },
  { d: 'Ein Lama vor dem Eiffelturm', e: '🦙🗼' },
  { d: 'Zwanzig Gummienten in einer Badewanne', e: '🛁🦆' },
  { d: 'Eine Oma mit Boxhandschuhen', e: '👵🥊' },
  { d: 'Ein Toastbrot mit Wackelaugen', e: '🍞👀' },
  { d: 'Jemand schläft auf einem Stapel Pizzakartons', e: '😴🍕' },
  { d: 'Ein Pferd in der Straßenbahn', e: '🐴🚋' },
  { d: 'Ein Clown beim Steuerberater', e: '🤡📊' },
  { d: 'Eine Katze, die einen Fisch ignoriert', e: '🐱🐟' },
  { d: 'Ein Kaktus mit Partyhut', e: '🌵🥳' },
  { d: 'Eine Astronautin im Supermarkt', e: '🧑‍🚀🛒' },
  { d: 'Ein nasser Teddy auf der Wäscheleine', e: '🧸💧' },
  { d: 'Jemand joggt im Dinosaurierkostüm', e: '🦖🏃' },
  { d: 'Ein Berg aus Socken', e: '🧦⛰️' },
];

// Bot "Bernd" springt ein, wenn nur drei Menschen mitspielen.
// Seine Texte dienen auch als Ersatz, wenn jemand die Zeit verpasst.
export const BOT = {
  name: 'Bernd',
  avatar: '🤖',
  answers: {
    social: ['Ich kann einfach nicht genug davon bekommen.', 'Ehrlich gesagt mach ich das jeden Tag.', 'Hab gestern drei Stunden damit verbracht 😅', 'Das ist mein komplettes Lebensgefühl.', 'Hätte nie gedacht, dass ich das mal so mag.'],
    news: ['Wurde auch Zeit, ehrlich.', 'Ich wusste es schon immer.', 'Finde ich gut, solange es mich nicht betrifft.', 'Endlich sagt es mal jemand!', 'Ich hab vorsorglich schon mal geweint.'],
    crowd: ['Ich würde sofort alles geben, was ich habe!', 'Darauf hab ich mein Leben lang gewartet.', 'Nehmt mein Geld. Alles.', 'Endlich versteht mich jemand.', 'Das brauche ich jeden einzelnen Morgen.'],
    checkin: ['Fünf Sterne. Würde jederzeit wiederkommen.', 'Etwas eng, aber sehr gemütlich.', 'Hat komisch gerochen, aber ich liebe es.', 'War kurz, aber intensiv.', 'Alle waren sehr nett zu mir.'],
    job: ['Ich kann stundenlang regungslos dasitzen.', 'Ich bin extrem gut darin, Dinge zu verstecken.', 'Ich höre alles, was im Nebenraum gesagt wird.', 'Ich kann sehr laut und sehr lange singen.', 'Ich esse schneller als alle anderen.'],
    video: ['Ich hab das bestimmt 40 Mal geguckt.', 'Mein Lieblingsvideo, ohne Witz.', 'Ich musste so heulen 😭', 'Schick ich gleich meiner Mutter.', 'Hab das direkt zu Hause nachgemacht.'],
  },
  twists: {
    social: ['#Zahnarztbesuch', '#MeineSteuererklärung', '#ImFahrstuhlSteckengeblieben', '#BeimElternabend', '#MitDemHundDesNachbarn'],
    news: ['Mann lebt seit neun Jahren unbemerkt in Möbelhaus', 'Studie: Jeder Dritte spricht nachts mit seinem Toaster', 'Ganzes Dorf vergisst gleichzeitig, wie Treppen funktionieren', 'Polizei sucht Unbekannten, der überall Mayo hinterlässt', 'Rentnerin gewinnt Wettessen gegen Braunbär'],
    crowd: ['Ein Schwimmbad nur für Tauben', 'Socken, die nach Lasagne riechen', 'Ein Denkmal für meinen Ex', 'Unterhosen mit eingebautem Navi', 'Ein Musical über Steuerrecht'],
    checkin: ['Die Waschanlage an der A8', 'Der Mülleimer hinter dem Bahnhof', 'Mein Kinderzimmer bei Mama', 'Die Umkleide im Hallenbad', 'Das Wartezimmer beim Tierarzt'],
    job: ['Kaufhausdetektiv in Rente', 'Hochzeitsredner', 'Professioneller Schlafwandler', 'Der Hamster von Familie Müller', 'Dein neuer Zahnarzt'],
    video: ['Mann isst 60 rohe Zwiebeln am Stück', '10 Stunden Staubsaugergeräusche', 'Wie man einen Fisch richtig küsst', 'Ich zeige euch meinen Zehennagel (ASMR)', 'Synchronschwimmen geht komplett schief'],
    photo: ['Endlich mit meiner großen Liebe vereint ❤️', 'So sehe ich jeden Morgen aus.', 'Meine Familie, wie sie wirklich ist.', 'Mein neues Bewerbungsfoto.', 'Ich bin jetzt offiziell verlobt!'],
  },
};
