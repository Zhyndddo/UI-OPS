import { buildDraft } from "../../lib/lbmDraft.js";
const ok = (c, s) => console.log(c ? "PASS" : "FAIL", s);
const base = { title: "Bài A", main_artist: "Huy Vĩnh", label: "Music Co.", single_album_ep: "Single", release_date: "2026-12-26", release_time: "19:30", publishing_composer: "Nguyễn Văn An", credit_lyricist: "Nguyễn Văn An", credit_producer: "Trần Văn Bình", credit_mixer: "Lê Văn Cường" };
const info = { ai_tagging: { level: "none" }, genres: ["Pop"] };
// Single, checklist with owners + fully held
let d = buildDraft({ ...base, copyright_checklist: { master: { owner: "Công ty ABC", fullyHeld: "yes" }, vocal: { owner: "Huy Vĩnh", fullyHeld: "no" }, author: { owner: "Nguyễn Văn An\nvà Bình", fullyHeld: "yes" } } }, info, []);
ok(d.product.pLineText === "Công ty ABC" && d.product.rightHolder === "Công ty ABC", "single: ℗ owner from master: " + d.product.pLineText);
ok(d.product.cLineText === "Nguyễn Văn An, và Bình", "single: © owner from author (newline -> comma): " + d.product.cLineText);
ok(d.product.pLineYear === 2026 && d.product.cLineYear === 2026, "years");
ok(d.singleHeld && d.singleHeld.master && !d.singleHeld.vocal && d.singleHeld.author, "single fully held flags");
// Single, nothing in checklist -> default main artist, no held call
d = buildDraft({ ...base }, info, []);
ok(d.product.pLineText === "Huy Vĩnh" && d.product.cLineText === "Huy Vĩnh" && d.singleHeld === null, "single default: main artist, no fully-held call");
// product-wide fully held
d = buildDraft({ ...base, rights_fully_held: true }, info, []);
ok(d.singleHeld && d.singleHeld.master && d.singleHeld.vocal && d.singleHeld.author, "rights_fully_held ticks all three");
// EP with per-track checklists
d = buildDraft({ ...base, single_album_ep: "EP" }, info, [
  { track_name: "T1", copyright_checklist: { master: { owner: "Hãng X", fullyHeld: "yes" }, author: { owner: "Tác giả Y" } } },
  { track_name: "T2", copyright_checklist: {} },
]);
ok(d.tracks.length === 2 && d.tracks[0].pLine === "Hãng X" && d.tracks[0].cLine === "Tác giả Y" && d.tracks[0].held?.master === true, "EP track 1 own owners + held");
ok(d.tracks[1].pLine === "" && d.tracks[1].held === null, "EP track 2 inherits (no owner, no held)");
ok(d.ready === true || d.errors.length === 0, "still ready: " + JSON.stringify(d.errors));
// records: period + contract
d = buildDraft({ ...base, copyright_checklist: { master: { owner: "Hãng X", validFrom: "2026-01-02", validTo: "2027-12-31", contract: "https://drive.google.com/file/d/abc", note: "ok" }, vocal: { owner: "" }, author: { owner: "Tác giả Y", noTimeLimit: true } } }, info, []);
ok(d.singleRecords.length === 2, "two records (vocal has no owner)");
const m = d.singleRecords.find((x) => x.type === "RecordProducerRight"), a2 = d.singleRecords.find((x) => x.type === "AuthorRight");
ok(m.expiresAt === "2027-12-31T23:59:59+07:00", "expiry from validTo: " + m.expiresAt);
ok(m.notes.includes("https://drive.google.com/file/d/abc") && m.notes.includes("02/01/2026") && m.notes.includes("Ghi chú: ok"), "notes: " + m.notes);
ok(!a2.expiresAt && a2.notes === "Không thời hạn", "no expiry when Không thời hạn");
d = buildDraft({ ...base, single_album_ep: "EP" }, info, [{ track_name: "T1", copyright_checklist: { master: { owner: "Hãng X", validTo: "2027-01-01" } } }, { track_name: "T2" }]);
ok(d.tracks[0].records.length === 1 && d.tracks[1].records.length === 0, "EP per-track records");
