// Alle Spielinhalte: Plattformen, Fragen, Fotos und Ersatztexte.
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
    victimTask: 'Such dir ein Profilfoto aus – oder lade ein eigenes hoch.',
    twistTask: 'Schreib die Bildunterschrift – im Namen von {victim}.',
    twistLabel: 'Bildunterschrift', twistMax: 100, twistPlaceholder: 'Bildunterschrift',
  },
};

export const REGULAR_PLATFORMS = ['social', 'news', 'crowd', 'checkin', 'job', 'video'];
export const FINAL_PLATFORM = 'photo';

// Fragen fürs Opfer. Die meisten sind absichtlich spicy und unangenehm ehrlich.
// `spicy: true` fliegt im familienfreundlichen Modus raus.
export const PROMPTS = {
  social: [
    { q: 'Was postest du nie, denkst es aber ständig?', spicy: true },
    { q: 'Was ist das Peinlichste, das du heimlich richtig gut findest?', spicy: true },
    { q: 'Wie fühlst du dich, wenn dein Ex was Neues postet?', spicy: true },
    { q: 'Was denkst du wirklich über die Gruppe, mit der du gerade spielst?', spicy: true },
    { q: 'Was würdest du tun, wenn dich 24 Stunden niemand beobachtet?', spicy: true },
    { q: 'Was machst du als Erstes, wenn du allein zu Hause bist?', spicy: true },
    { q: 'Wie oft checkst du, wer deine Story angeschaut hat?', spicy: true },
    { q: 'Was war deine schlechteste Entscheidung in diesem Jahr?', spicy: true },
    { q: 'Was hältst du von Ananas auf Pizza?' },
    { q: 'Wie fühlst du dich montags um sieben Uhr morgens?' },
    { q: 'Was hältst du von Sprachnachrichten über drei Minuten?' },
    { q: 'Wie findest du deinen eigenen Musikgeschmack?' },
    { q: 'Wie stehst du zum Mittagsschlaf?' },
    { q: 'Was denkst du über Weihnachtsdeko im September?' },
  ],
  news: [
    { q: 'Was sagst du zu: Ab sofort werden alle Chatverläufe öffentlich.', spicy: true },
    { q: 'Was sagst du zu: Deine Eltern bekommen Zugriff auf dein Handy.', spicy: true },
    { q: 'Was sagst du zu: Lügen wird ab morgen mit 50 Euro bestraft.', spicy: true },
    { q: 'Was sagst du zu: Man muss jedem Ex einmal im Jahr schreiben.', spicy: true },
    { q: 'Was sagst du zu: Ab sofort sieht jeder, wie oft du auf seinem Profil warst.', spicy: true },
    { q: 'Was sagst du zu: Alkohol ist ab heute erst ab 25 erlaubt.', spicy: true },
    { q: 'Was sagst du zu: Wer zu spät kommt, zahlt die Rechnung für alle.', spicy: true },
    { q: 'Was sagst du zu: Dein Gehalt wird ab sofort öffentlich angezeigt.', spicy: true },
    { q: 'Was sagst du zu: Die Mensa streicht Pommes vom Speiseplan.' },
    { q: 'Sollte es Hausaufgaben überhaupt noch geben?' },
    { q: 'Was sagst du zu: Ein neues Smartphone kostet jetzt 3000 Euro.' },
    { q: 'Was sagst du zu: Forscher wollen den Schlaf abschaffen.' },
    { q: 'Was hältst du von der Vier-Tage-Woche?' },
    { q: 'Was sagst du zu: Die Bahn ist ab heute immer pünktlich.' },
  ],
  crowd: [
    { q: 'Wofür würdest du heimlich richtig viel Geld ausgeben?', spicy: true },
    { q: 'Wie viel würdest du zahlen, damit dein Suchverlauf für immer gelöscht wird?', spicy: true },
    { q: 'Was würdest du kaufen, wenn es garantiert niemand erfährt?', spicy: true },
    { q: 'Wofür würdest du sofort deine Würde verkaufen?', spicy: true },
    { q: 'Was bräuchtest du, um endlich über jemanden hinwegzukommen?', spicy: true },
    { q: 'Wofür würdest du eine Freundschaft beenden?', spicy: true },
    { q: 'Wofür würdest du nachts um drei noch losfahren?', spicy: true },
    { q: 'Was müsste man dir zahlen, damit du einen Monat ohne Handy lebst?', spicy: true },
    { q: 'Was wünschst du dir schon dein ganzes Leben?' },
    { q: 'Welches Problem in deinem Alltag muss endlich jemand lösen?' },
    { q: 'Was würdest du von einem Lottogewinn als Erstes kaufen?' },
    { q: 'Wofür würdest du stundenlang Schlange stehen?' },
    { q: 'Was würde deinen Morgen sofort besser machen?' },
    { q: 'Womit könnte man dich jederzeit bestechen?' },
  ],
  checkin: [
    { q: 'Wie war dein schlimmstes Date?', spicy: true },
    { q: 'Wie war die Nacht, an die du dich am wenigsten erinnerst?', spicy: true },
    { q: 'Wie war dein letzter richtig schlimmer Kater?', spicy: true },
    { q: 'Wie war es, als du zuletzt so richtig erwischt wurdest?', spicy: true },
    { q: 'Wie fühlt es sich an, wenn du nachts allein Essen bestellst?', spicy: true },
    { q: 'Wie war der peinlichste Ort, an dem du je eingeschlafen bist?', spicy: true },
    { q: 'Wie war die letzte Party, die du heimlich früher verlassen hast?', spicy: true },
    { q: 'Wie war dein letztes Treffen mit deinem Ex?', spicy: true },
    { q: 'Wie war dein letztes Frühstück?' },
    { q: 'Wie war dein letzter Urlaub?' },
    { q: 'Wie bequem ist dein Bett?' },
    { q: 'Wie war dein erster Schultag?' },
    { q: 'Wie schmeckt das Essen bei deinen Großeltern?' },
    { q: 'Wie war dein letzter Ausflug?' },
  ],
  job: [
    { q: 'Was kannst du richtig gut, worauf du aber nicht stolz bist?', spicy: true },
    { q: 'Worin bist du ein besserer Lügner als alle anderen?', spicy: true },
    { q: 'Was machst du, wenn dich keiner sieht?', spicy: true },
    { q: 'Was ist dein fiesester Trick, um aus etwas rauszukommen?', spicy: true },
    { q: 'Wie überzeugst du Leute, die dich eigentlich nicht mögen?', spicy: true },
    { q: 'Was hast du schon mal getan, nur um jemanden eifersüchtig zu machen?', spicy: true },
    { q: 'Was ist deine schlechteste Angewohnheit, die du nie ablegen wirst?', spicy: true },
    { q: 'Worin hast du leider sehr viel Übung?', spicy: true },
    { q: 'Was kannst du besser als die meisten?' },
    { q: 'Was ist dein geheimes Talent?' },
    { q: 'Was würden deine Freunde als deine größte Stärke nennen?' },
    { q: 'Was beherrschst du im Schlaf?' },
    { q: 'Wofür bist du in deinem Freundeskreis bekannt?' },
    { q: 'Was hast du dir selbst beigebracht?' },
  ],
  video: [
    { q: 'Was ist das Peinlichste, das du je an die falsche Person geschickt hast?', spicy: true },
    { q: 'Worüber hast du zuletzt heimlich geweint?', spicy: true },
    { q: 'Was war der dümmste Grund, aus dem du jemanden geblockt hast?', spicy: true },
    { q: 'Was war dein peinlichster Moment vor jemandem, den du mochtest?', spicy: true },
    { q: 'Was hast du gemacht, als du dachtest, die Kamera ist aus?', spicy: true },
    { q: 'Was ist das Seltsamste, das du dir nachts angeschaut hast?', spicy: true },
    { q: 'Was war dein schlimmster Auftritt auf einer Party?', spicy: true },
    { q: 'Worüber lachst du, obwohl du weißt, dass man es nicht sollte?', spicy: true },
    { q: 'Was sagst du zu deinem Lieblingsessen?' },
    { q: 'Worüber hast du zuletzt laut gelacht?' },
    { q: 'Was hast du zuletzt zum ersten Mal ausprobiert?' },
    { q: 'Was beruhigt dich am meisten?' },
    { q: 'Welches Geräusch liebst du?' },
    { q: 'Wie findest du Katzenvideos?' },
  ],
};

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
