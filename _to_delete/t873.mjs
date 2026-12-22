import { buildDocx } from "../lib/docxLite.js";
import { metadataBlocks, infoBlocks } from "../lib/releaseInfoDocs.js";
const a = { song_title: "T", performer: "A", composer: "Nguyen Van A", producer: "P", mixer: "M", lyricist: "Nguyen Van A", release_date: "2027-01-18", release_time: "14:00", lyrics: "l1\nl2", tracks: [{title:"t1"},{title:"t2"}] };
for (const [n, b] of [["meta", metadataBlocks(a)], ["info", infoBlocks(a)]]) { const u = await buildDocx(b); console.log(n, u.length, String.fromCharCode(u[0], u[1])); }
