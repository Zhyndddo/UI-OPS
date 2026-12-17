import { matchGenre } from "../lib/releaseGenres.js";
for (const x of ["Nhạc nhẹ","pop","Hip hop","hip-hop","R&B","nhạc trẻ","EDM","",  "Easy listening"]) console.log(JSON.stringify(x), "->", JSON.stringify(matchGenre(x)));
