// Alle Spielinhalte: Plattformen, Fragen, Fotos und Ersatztexte.
// `spicy: true` wird im familienfreundlichen Modus ausgeblendet.

export const PLATFORMS = {
  social: {
    id: 'social', name: 'Piepser', icon: '🐤',
    victimTask: 'Antworte ehrlich – kurz wie ein Post.',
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

// Fragen-Kategorien. Der Host wählt in der Lobby, welche mitspielen.
// spicy-Kategorien sind im familienfreundlichen Modus gesperrt.
export const CATEGORIES = [
  { id: 'peinlich', name: 'Peinlich', emoji: '🙈', spicy: true },
  { id: 'liebe', name: 'Liebe & Dating', emoji: '💘', spicy: true },
  { id: 'geheim', name: 'Geheimnisse', emoji: '🤫', spicy: true },
  { id: 'party', name: 'Party & Nacht', emoji: '🍻', spicy: true },
  { id: 'ehrlich', name: 'Unbequem ehrlich', emoji: '🔥', spicy: true },
  { id: 'runde', name: 'Über die Runde', emoji: '👀', spicy: true },
  { id: 'geld', name: 'Geld & Gier', emoji: '💸', spicy: false },
  { id: 'alltag', name: 'Alltag', emoji: '🧺', spicy: false },
  { id: 'schule', name: 'Schule & Job', emoji: '📚', spicy: false },
];
export const DEFAULT_CATEGORIES = ['peinlich', 'liebe', 'geheim', 'party', 'ehrlich', 'runde', 'geld'];

export const QUESTIONS = {
  peinlich: [
    'Was ist das Peinlichste, das du heimlich richtig gut findest?',
    'Was ist das Peinlichste, das du je an die falsche Person geschickt hast?',
    'Was war dein peinlichster Moment vor jemandem, den du mochtest?',
    'Was hast du gemacht, als du dachtest, die Kamera ist aus?',
    'Wo bist du schon mal an der unpassendsten Stelle eingeschlafen?',
    'Welches Lied singst du, wenn du sicher bist, dass dich keiner hört?',
    'Was steht in deinem Suchverlauf, das niemand sehen darf?',
    'Was war die dümmste Ausrede, die du je benutzt hast?',
    'Was machst du als Erstes, wenn du allein zu Hause bist?',
    'Welches Foto von dir würdest du sofort löschen lassen?',
    'Was war dein schlimmster Versuch, cool zu wirken?',
    'Wofür schämst du dich bis heute, obwohl es Jahre her ist?',
  ],
  liebe: [
    'Wie war dein schlimmstes Date?',
    'Wie fühlst du dich, wenn dein Ex was Neues postet?',
    'Was ist deine größte Red Flag beim Daten?',
    'Was war der dümmste Grund, aus dem du jemanden geblockt hast?',
    'Was hast du schon mal getan, nur um jemanden eifersüchtig zu machen?',
    'Wie lange stalkst du ein Profil, bevor du zurückschreibst?',
    'Was ist dein schlechtester Anmachspruch?',
    'Was würdest du deinem Ex heute gern sagen?',
    'Wie merkst du, dass du jemanden wirklich magst?',
    'Was ist für dich ein sofortiges Aus beim ersten Treffen?',
    'Wie reagierst du, wenn dich jemand ghostet?',
    'Was hast du für einen Crush schon Verrücktes gemacht?',
  ],
  geheim: [
    'Was postest du nie, denkst es aber ständig?',
    'Was würdest du tun, wenn dich 24 Stunden niemand beobachtet?',
    'Was weiß nicht mal deine beste Freundin oder dein bester Freund über dich?',
    'Was ist deine schlechteste Angewohnheit, die du nie ablegen wirst?',
    'Was machst du, wenn dich keiner sieht?',
    'Welche Lüge erzählst du am häufigsten?',
    'Worüber hast du zuletzt heimlich geweint?',
    'Was hast du mal heimlich gemacht und bist nie erwischt worden?',
    'Was würdest du kaufen, wenn es garantiert niemand erfährt?',
    'Welches Geheimnis würdest du gerade noch verraten?',
    'Wen hast du schon mal heimlich gegoogelt?',
    'Was ist dein fiesester Trick, um aus etwas rauszukommen?',
  ],
  party: [
    'Wie war die Nacht, an die du dich am wenigsten erinnerst?',
    'Wie war dein letzter richtig schlimmer Kater?',
    'Was war dein schlimmster Auftritt auf einer Party?',
    'Wie war die letzte Party, die du heimlich früher verlassen hast?',
    'Was bestellst du nachts um drei?',
    'Was ist dein Signature-Move auf der Tanzfläche?',
    'Was hast du schon mal betrunken gekauft?',
    'Wem schreibst du nach dem dritten Drink?',
    'Was war die schlechteste Idee, die du nach Mitternacht hattest?',
    'Wie sieht dein Heimweg nach einer guten Nacht aus?',
    'Was sagst du, wenn du morgens neben deinem Handy aufwachst und es ist leer?',
    'Was war dein schlimmster Moment im Club?',
  ],
  ehrlich: [
    'Welche Meinung von dir würde hier sofort Streit auslösen?',
    'Was denkst du über Leute, die nie zu spät kommen?',
    'Welchen Trend findest du komplett lächerlich?',
    'Was ist an dir selbst am nervigsten?',
    'Was sagst du anderen ins Gesicht, denkst aber das Gegenteil?',
    'Welche Regel brichst du ohne schlechtes Gewissen?',
    'Wen beneidest du, obwohl du es nie zugeben würdest?',
    'Was findest du an deinen Eltern peinlich?',
    'Welches Kompliment hast du nie ernst gemeint?',
    'Was war deine schlechteste Entscheidung in diesem Jahr?',
    'Worüber lachst du, obwohl du weißt, dass man es nicht sollte?',
    'Was würdest du an deinem Freundeskreis sofort ändern?',
  ],
  runde: [
    'Was denkst du wirklich über die Gruppe, mit der du gerade spielst?',
    'Wer hier würde als Erstes eine Zombie-Apokalypse verlieren?',
    'Wem hier würdest du nie deinen Hausschlüssel geben?',
    'Wer hier hat den schlechtesten Musikgeschmack?',
    'Mit wem hier würdest du nie zusammenwohnen?',
    'Wer hier lügt am besten?',
    'Wer hier wird am ehesten mal berühmt – und wofür?',
    'Was würdest du über die Person rechts neben dir in die Zeitung schreiben?',
    'Wer hier schreibt die längsten Sprachnachrichten?',
    'Wer hier ist heimlich am verliebtesten?',
    'Was ist der beste Klatsch, den du über jemanden hier weißt?',
    'Wer hier würde für Geld alles machen?',
  ],
  geld: [
    'Wofür würdest du heimlich richtig viel Geld ausgeben?',
    'Wie viel würdest du zahlen, damit dein Suchverlauf für immer gelöscht wird?',
    'Wofür würdest du sofort deine Würde verkaufen?',
    'Was müsste man dir zahlen, damit du einen Monat ohne Handy lebst?',
    'Was würdest du von einem Lottogewinn als Erstes kaufen?',
    'Wofür gibst du viel zu viel Geld aus?',
    'Für wie viel Geld würdest du eine Woche nicht duschen?',
    'Womit könnte man dich jederzeit bestechen?',
    'Was ist das Teuerste, das du je bereut hast?',
    'Wofür würdest du stundenlang Schlange stehen?',
    'Was hast du dir zuletzt gegönnt, obwohl du pleite warst?',
    'Was würdest du für eine Million Euro sofort tun?',
  ],
  alltag: [
    'Was hältst du von Ananas auf Pizza?',
    'Wie fühlst du dich montags um sieben Uhr morgens?',
    'Was hältst du von Sprachnachrichten über drei Minuten?',
    'Wie stehst du zum Mittagsschlaf?',
    'Was denkst du über Weihnachtsdeko im September?',
    'Wie war dein letztes Frühstück?',
    'Wie bequem ist dein Bett?',
    'Was isst du am liebsten um Mitternacht?',
    'Welches Geräusch liebst du?',
    'Was beruhigt dich am meisten?',
    'Was hast du zuletzt zum ersten Mal ausprobiert?',
    'Wie findest du Katzenvideos?',
  ],
  schule: [
    'Was kannst du besser als die meisten?',
    'Was ist dein geheimes Talent?',
    'Wie überstehst du einen richtig langweiligen Tag?',
    'Was war dein schlimmster erster Tag irgendwo?',
    'Was machst du, wenn du etwas komplett vergessen hast?',
    'Was hast du dir selbst beigebracht?',
    'Wofür bist du in deinem Freundeskreis bekannt?',
    'Was beherrschst du im Schlaf?',
    'Sollte es Hausaufgaben überhaupt noch geben?',
    'Was hältst du von der Vier-Tage-Woche?',
    'Was war die beste Ausrede für eine verpasste Abgabe?',
    'Wie sieht dein Platz aus, wenn du lernst oder arbeitest?',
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
