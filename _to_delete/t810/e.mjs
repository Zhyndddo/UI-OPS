import { buildDraft, fullName } from "../../lib/lbmDraft.js";
let p = 0, f = 0; const ok = (c, m) => { if (c) p++; else { f++; console.log("FAIL", m); } };
const rel = { title: "Not MOB", main_artist: "NICORUS", label: "EEZO", release_date: "2026-12-15", single_album_ep: "Single", genre: "R&B/Soul", publishing_composer: "Phạm Văn Tâm", credit_lyricist: "Phạm Văn Tâm, Vũ Văn Nam", credit_producer: "Micheal Vu, 개이리", credit_mixer: "개이리" };
const d = buildDraft(rel, {}, []);
const mixer = d.rows.find((r) => r.field === "Mixer"), prod = d.rows.find((r) => r.field === "Producer");
ok(mixer && mixer.status === "ok" && mixer.value === "개이리", "mixer kept " + JSON.stringify(mixer));
ok(prod && prod.value === "Micheal Vu, 개이리", "producer kept both " + JSON.stringify(prod));
ok(!d.errors.some((e) => /Mixer/.test(e)), "no missing-mixer error " + JSON.stringify(d.errors));
ok(fullName("개이리") && fullName("Nguyễn Văn A") && !fullName("Nguyen") && fullName("王小明"), "fullName rules");
// still blank-ish values are not people
const d2 = buildDraft({ ...rel, credit_mixer: "N/A", credit_producer: "none" }, {}, []);
ok(d2.errors.some((e) => /Mixer/.test(e)), "N/A still blank -> missing mixer");
// Vietnamese dedupe still folds accents / case
const d3 = buildDraft({ ...rel, credit_mixer: "Phạm Văn Tâm, pham van tam" }, {}, []);
ok(d3.rows.find((r) => r.field === "Mixer").value === "Phạm Văn Tâm", "accent dedupe");
// Korean main artist / feature
const d4 = buildDraft({ ...rel, main_artist: "NICORUS", feature_artist: "개이리" }, {}, []);
ok(d4.rows.find((r) => r.field === "Feature").value.includes("개이리"), "korean feature kept");
console.log(p + " pass, " + f + " fail");
