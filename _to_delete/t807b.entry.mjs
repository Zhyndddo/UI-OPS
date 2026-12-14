import { readTrackReport } from "./t807lib/csvParse.js";
const head = ["Id","Order","Title","TitleVersion","UpcCode","IsrcCode","ProductTitle","ProductTitleVersion","ProductReleaseDate","Label","Link","MainArtist","FeaturedArtist"];
const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
const lines = [head.join(",")];
for (let i = 1; i <= 3000; i++) lines.push([i, 1, q(i % 5 === 0 ? `Bài, "x"\n${i}` : `Đêm ${i}`), "", "0" + i, "VN" + i, q("SP " + i), "", "2026-11-30T00:00:00Z", "VIEENT", "https://x/" + "a".repeat(100), q("Nghệ sĩ " + (i % 9)), ""].join(","));
const blob = new Blob(["﻿" + lines.join("\r\n") + "\r\n"]);
const r = await readTrackReport(blob, () => {});
console.log(r.rows.length === 3000 && r.rows[4].title === 'Bài, "x"\n5' && r.rows[0].main_artist === "Nghệ sĩ 1" ? "PASS browser reader unchanged" : "FAIL " + r.rows.length + JSON.stringify(r.rows[4]));
