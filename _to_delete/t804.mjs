import { buildBookingText, lyricsDefaultLink } from "../lib/bookingSend.js";
const ctx = (lyrics, ls) => ({ release: { id: "x", title: "Mùa Xuân", main_artist: "Minh Chi", label: "Minh Chi", release_date: "2026-12-26", release_time: "19:30", drive_link: "https://drive.google.com/d", link_share: ls }, packageName: "P", lines: [], lyrics });
const t = (c, o={}) => buildBookingText(c, o).html.split("\n").find((l) => l.startsWith("• Lyrics"));
console.log(t(ctx("long lyrics text here", "https://vieent.labelmaster.app/share/abc")));
console.log(t(ctx("long lyrics text here", "https://vieent.labelmaster.app/share/abc"), { lyricsLink: "https://docs.google.com/doc/1" }));
console.log(t(ctx("https://docs.google.com/doc/2", "https://share/x")));
console.log(t(ctx("lyrics text", "")));
console.log(lyricsDefaultLink("", "https://share/y"));
