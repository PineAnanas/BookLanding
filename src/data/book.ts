/**
 * All swappable book content in one place. Placeholder copy —
 * final text gets a native Lithuanian pass later.
 */

export const BOOK = {
  title: "Posūkio nebuvo",
  author: "Autoriaus Vardas",
  kicker: "Psichologinis detektyvas",
  heroLine:
    "Eismo įvykis kelyje A1. Jokių stabdymo žymių. " +
    "Tyrimas, kuris turėjo užtrukti savaitę.",
  blurb:
    "Šeimą ištinka tai, kas iš pirmo žvilgsnio atrodo kaip eismo įvykis. " +
    "Tyrėjas, narpliodamas įvykius aplink našlę, atranda, kad kelias, " +
    "kuriame nėra stabdymo žymių, veda ne ten, kur rodo žemėlapis. " +
    "Psichologinis detektyvas apie meilę, kaltę ir sovietmečio šešėlį, " +
    "kuris Lietuvoje vis dar krenta ant kiekvieno stalo.",
  buyUrl: "#pirkti", // real buy integration deferred
  formats: "Kietas viršelis · El. knyga",
};

/** Evidence photos in the locations album. `scene` picks the CSS art. */
export const LOCATIONS = [
  {
    scene: "road",
    title: "Kelias A1, 47 km",
    note: "Įvykio vieta. Stabdymo žymių NĖRA.",
  },
  {
    scene: "house",
    title: "Vasiliauskų namas, Kaunas",
    note: "Užuolaidos užtrauktos jau 06:30?",
  },
  {
    scene: "farm",
    title: "Galdiko sodyba",
    note: "2 km nuo įvykio. Iš čia nieko nesimato.",
  },
  {
    scene: "archive",
    title: "VRPK archyvas, rūsys",
    note: "Byla Nr. 1989-?? — lentyna tuščia.",
  },
];

/** Dictaphone transcript. `t` = seconds into public/audio/diktofonas.wav. */
export const TRANSCRIPT = [
  { t: 2, text: "— Apklausa. Du tūkstančiai keturiolikti, kovo dvidešimta. Apklausiamas P. Galdikas." },
  { t: 9, text: "— Sakėte, smūgį išgirdote septintą penkiolika?" },
  { t: 14, text: "— Ne... šeštą penkiasdešimt. Aš... susipainiojau." },
  { t: 21, text: "— Kas jums paskambino prieš pakartotinę apklausą?" },
  { t: 27, text: "(tyla)" },
  { t: 31, text: "— Įrašas sustabdytas tyrėjo prašymu." },
];

export const AUTHOR_FILE = {
  name: "Autoriaus Vardas",
  role: "Autorius",
  lines: [
    "Gim. Kaune. Pagal išsilavinimą — teisininkas,",
    "dešimt metų dirbęs su ikiteisminiais tyrimais.",
    "„Posūkio nebuvo“ — debiutinis romanas,",
    "rašytas ketverius metus.",
  ],
  quote:
    "„Norėjau parašyti apie bylas, kurios uždaromos ne todėl, " +
    "kad atsakymas rastas, o todėl, kad jo niekas nebeklausia.“",
};
