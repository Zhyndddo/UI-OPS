// lib/pickerOptions.js
var MV_TYPE_OPTIONS = ["", "Full", "Lyric", "Visualization"];

// lib/releaseInfoForm.js
var MV_TYPES = MV_TYPE_OPTIONS.filter(Boolean);
function softMissing(i) {
  const d = i || {}, e = (v) => !String(v ?? "").trim();
  const out = [];
  if (e(d.lyricist)) out.push("Lyricist");
  if (e(d.producer)) out.push("Producer");
  if (e(d.mixer)) out.push("Mixer");
  if (e(d.featuring)) out.push("Featuring");
  if (String(d.tiktok_demo_date || "").trim() && !(Array.isArray(d.demo_links) ? d.demo_links : []).some((x) => String(x || "").trim())) out.push("Link sound demo");
  if (e(d.lyrics) && !(d.files && String(d.files.lyrics || "").trim())) out.push("Lyrics");
  if (e(d.preview_time)) out.push("Preview time");
  return out;
}

// _to_delete/t830/t.mjs
var ok = 0;
var bad = 0;
var t = (n, c) => {
  c ? ok++ : (bad++, console.log("FAIL", n));
};
t("all empty", softMissing({}).join() === "Lyricist,Producer,Mixer,Featuring,Lyrics,Preview time");
t("filled", softMissing({ lyricist: "a", producer: "b", mixer: "c", featuring: "d", lyrics: "x", preview_time: "0:45" }).length === 0);
t("lyrics file counts", !softMissing({ lyricist: "a", producer: "b", mixer: "c", featuring: "d", preview_time: "1", files: { lyrics: "https://x" } }).includes("Lyrics"));
t("demo link when date", softMissing({ lyricist: "a", producer: "b", mixer: "c", featuring: "d", lyrics: "x", preview_time: "1", tiktok_demo_date: "2026-12-20" }).join() === "Link sound demo");
t("demo link ok", softMissing({ lyricist: "a", producer: "b", mixer: "c", featuring: "d", lyrics: "x", preview_time: "1", tiktok_demo_date: "2026-12-20", demo_links: ["https://x"] }).length === 0);
console.log("ok", ok, "bad", bad);
