import { buildBookingText, lyricsDefaultLink } from "../lib/bookingSend.js";
const base={release:{title:"X",main_artist:"A",label:"L",link_share:"https://share/x",release_date:"2026-12-26",release_time:"19:30",drive_link:"https://d"},packageName:"P",lines:[],lyrics:"https://lyr/y",lyricsDoc:"https://docs.google.com/doc"};
console.log(buildBookingText(base,{}).html.split("\n").find(l=>l.includes("Lyrics")));
console.log(buildBookingText({...base,lyricsDoc:""},{}).html.split("\n").find(l=>l.includes("Lyrics")));
console.log(buildBookingText(base,{lyricsLink:"https://manual"}).html.split("\n").find(l=>l.includes("Lyrics")));
console.log(lyricsDefaultLink("text","","https://doc"));
