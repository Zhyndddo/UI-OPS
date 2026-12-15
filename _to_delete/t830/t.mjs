import { softMissing } from "../../lib/releaseInfoForm.js";
let ok=0,bad=0; const t=(n,c)=>{c?ok++:(bad++,console.log("FAIL",n))};
t("all empty", softMissing({}).join()==="Lyricist,Producer,Mixer,Featuring,Lyrics,Preview time");
t("filled", softMissing({lyricist:"a",producer:"b",mixer:"c",featuring:"d",lyrics:"x",preview_time:"0:45"}).length===0);
t("lyrics file counts", !softMissing({lyricist:"a",producer:"b",mixer:"c",featuring:"d",preview_time:"1",files:{lyrics:"https://x"}}).includes("Lyrics"));
t("demo link when date", softMissing({lyricist:"a",producer:"b",mixer:"c",featuring:"d",lyrics:"x",preview_time:"1",tiktok_demo_date:"2026-12-20"}).join()==="Link sound demo");
t("demo link ok", softMissing({lyricist:"a",producer:"b",mixer:"c",featuring:"d",lyrics:"x",preview_time:"1",tiktok_demo_date:"2026-12-20",demo_links:["https://x"]}).length===0);
console.log("ok",ok,"bad",bad);
