// Round 720 — genre list of the release-info form (owner's list). Same strings are validated on the server.
export const GENRES = [
  "Acoustic Blues", "Adult Alternative", "Adult Contemporary", "African", "Afrikaans", "Afro House", "Afro Soul", "Afro-Beat", "Afro-Pop", "Afrobeats", "Alternative", "Alternative & Rock in Spanish", "Alternative Country", "Alternative Folk", "Alternative Rap", "Ambient", "American Trad Rock", "Americana", "Anime", "Arabesque", "Arabic", "Arabic Pop", "Arena Rock", "Art Song", "Asia", "Assamese", "Australia", "Avant-Garde", "Avant-Garde Jazz", "Axé",
  "Baile Funk", "Baladas y Boleros", "Baroque Era", "Bass", "Bebop", "Benga", "Bengali", "Bhojpuri", "Big Band", "Bluegrass", "Blues", "Blues-Rock", "Bolero", "Bollywood", "Bongo-Flava", "Bossa Nova", "Brass & Woodwinds", "Brazilian", "Breakbeat", "British Invasion", "Britpop",
  "Cajun", "Calypso", "Cantata", "Cantopop", "Caribbean", "Carnatic Classical", "CCM", "Cello", "Celtic", "Celtic Folk", "Chachacha", "Chamber Music", "Chant", "Chanukah", "Chicago Blues", "Children's Music", "Chinese", "Chinese Alt", "Chinese Classical", "Chinese Flute", "Chinese Hip-Hop", "Chinese Opera", "Chinese Orchestral", "Chinese Regional Folk", "Chinese Rock", "Chinese Strings", "Choral", "Choro", "Christian & Gospel", "Christian Metal", "Christian Pop", "Christian Rap", "Christian Rock", "Christmas", "Christmas: Children's", "Christmas: Classic", "Christmas: Classical", "Christmas: Jazz", "Christmas: Modern", "Christmas: Pop", "Christmas: R&B", "Christmas: Religious", "Christmas: Rock", "Classic Blues", "Classic Christian", "Classic/Modern Dancehall", "Classical", "Classical Crossover", "Classical Era", "College Rock", "Comedy", "Contemporary Bluegrass", "Contemporary Blues", "Contemporary Celtic", "Contemporary Country", "Contemporary Era", "Contemporary Folk", "Contemporary Gospel", "Contemporary Jazz", "Contemporary Latin", "Contemporary R&B", "Contemporary Singer/Songwriter", "Cool", "Country", "Country Blues", "Country Gospel", "Coupé-Décalé", "Crossover Jazz", "Cuban",
  "Dance", "Dancehall", "Dangdut", "Death Metal/Black Metal", "Deep House", "Delta Blues", "Devotional & Spiritual", "Dini", "Dirty South", "Disco", "Disney", "Dixieland", "Doo Wop", "Downtempo", "Dub", "Dubstep",
  "Early Music", "East Coast Rap", "Easter", "Easy Listening", "Electric Blues", "Electro House", "Electronic", "Electronica", "EMO", "Enka", "Europe", "Experimental",
  "Fado", "Fantezi", "Farsi", "Film Soundtrack", "Fitness & Workout", "Flamenco", "Folk", "Folk-Rock", "Foreign Cinema", "Forró", "France", "French Pop", "Frevo", "Funk", "Fusion",
  "Gangsta Rap", "Garage", "German Folk", "German Pop", "Ghazals", "Glam Rock", "Gospel", "Goth Rock", "Gqom", "Grunge", "Guajira", "Guaracha", "Guitar", "Gujarati",
  "Hair Metal", "Halk", "Halloween", "Hard Bop", "Hard Rock", "Hardcore", "Hardcore Rap", "Haryanvi", "Hawaii", "Healing", "Heavy Metal", "Highlife", "Hindustani Classical", "Hip Hop/Rap", "Hip-Hop", "Hip-Hop/Rap", "Holiday", "Honky Tonk", "House",
  "Iberia", "IDM/Experimental", "Impressionist", "Indian", "Indian Classical", "Indian Folk", "Indian Pop", "Indie Pop", "Indie Rock", "Indo Pop", "Indonesian Religious", "Industrial", "Inspirational", "Instrumental", "Islamic", "Israeli",
  "J-Pop", "Jam Bands", "Japan", "Jazz", "Jungle/Drum'n'bass",
  "K-Pop", "Kannada", "Karaoke", "Kayokyoku", "Khaleeji", "Kizomba", "Klezmer", "Korean", "Korean Folk-Pop", "Korean Hip-Hop", "Korean Indie", "Korean Rock", "Korean Traditional", "Kuduro", "Kwaito",
  "Latin", "Latin Jazz", "Latin Rap", "Latin Urban", "Lounge", "Lounge / Chillout", "Lovers Rock", "Lullabies",
  "Mainstream Jazz", "Malayalam", "Malaysian Pop", "Mambo", "Mandopop", "Manilla Sound", "Marathi", "Marching Bands", "Maskandi", "Mbalax", "Medieval Era", "Meditation", "Metal", "Minimalism", "Modern Era", "Motown", "MPB", "Musicals",
  "Nature", "Ndombolo", "Neo-Soul", "New Acoustic", "New Age", "New Wave", "North African", "North America", "Novelty",
  "Odia", "Old School Rap", "Oldies", "Opera", "Oratorio", "Orchestral", "Original Pilipino Music", "Original Score", "Outlaw Country", "Özgün",
  "Pagode", "Percussion", "Piano", "Pinoy Pop", "Polka", "Pop", "Pop in Spanish", "Pop Punk", "Pop/Rock", "Praise & Worship", "Prog-Rock/Art Rock", "Psychedelic", "Punjabi", "Punjabi Pop", "Punk",
  "R&B/Soul", "Rabindra Sangeet", "Ragtime", "Raices", "Rajasthani", "Rap", "Reggae", "Reggaeton", "Reggaeton / Latin Urban", "Regional Indian", "Regional Mexicano", "Relaxation", "Religious", "Renaissance", "Retro", "Rock", "Rock & Roll", "Rockabilly", "Romantic Era", "Roots Reggae", "Roots Rock", "Russian", "Russian Chanson",
  "Sacred", "Salsa", "Salsa y Tropical", "Samba", "Sanat", "Sertanejo", "Shangaan Electro", "Shows", "Sing-Along", "Singer/Songwriter", "Ska", "Smooth Jazz", "Soca", "Soft Rock", "Solo Instrumental", "Son", "Soukous", "Soul", "Sound Effects", "Soundtrack", "South Africa", "South America", "Southern Gospel", "Southern Rock", "Spoken Word", "Standards", "Standup Comedy", "Stories", "Sufi", "Surf", "Swing",
  "Taarab", "Tai-Pop", "Taiwanese Folk", "Tamil", "Tango", "Techno", "Teen Pop", "Telugu", "Tex-Mex", "Thai Country", "Thai Pop", "Thanksgiving", "Tibetan Native Music", "Timba", "Trad Jazz", "Traditional Bluegrass", "Traditional Celtic", "Traditional Country", "Traditional Folk", "Traditional Gospel", "Traditional Pop", "Trance", "Travel", "Trot", "Turkish", "Turkish Alternative", "Turkish Hip-Hop/Rap", "Turkish Pop", "Turkish Rock", "TV Soundtrack",
  "UK Hip Hop", "Underground Rap", "Urban Cowboy", "Urdu",
  "Video Game", "Violin", "Vocal", "Vocal Jazz", "Vocal Pop",
  "Wedding Music", "West Coast Rap", "World", "Worldbeat",
  "Yoga",
  "Zouglou", "Zydeco",
];
export const GENRE_OPTIONS = GENRES.map((g) => ({ value: g, label: g }));

// Round 842 — resolve a typed / pasted / restored genre to an official one, or "" when it cannot be matched (the form then drops it and says so).
const norm = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "");
const BY_NORM = Object.fromEntries(GENRES.map((g) => [norm(g), g]));
const ALIASES = { nhacnhe: "Easy Listening", nhacpop: "Pop", nhacrock: "Rock", nhacdientu: "Electronic", nhacdance: "Dance", nhacjazz: "Jazz", nhacthien: "Meditation", nhacphim: "Film Soundtrack", rap: "Rap", hiphop: "Hip-Hop", rnb: "R&B/Soul", rb: "R&B/Soul", edm: "Electronic", ballad: "Adult Contemporary", vpop: "Pop", kpop: "K-Pop", jpop: "J-Pop" };
export function matchGenre(raw) {
  const n = norm(raw);
  if (!n) return "";
  if (BY_NORM[n]) return BY_NORM[n];
  const a = ALIASES[n];
  return a && GENRES.includes(a) ? a : "";
}
