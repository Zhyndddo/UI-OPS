import { buildDraft, resolveDraft, fullName, notesBlock } from "../lib/lbmDraft.js";
let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL", m); process.exitCode = 1; } };
const rel = { title: "PAPA (của Mina)", main_artist: "QuocDat", composer: "Huỳnh Quốc Đạt", producer: "JayD", mixer: "Lewiuy", label: "QuocDat", release_date: "2026-11-26", release_time: "16:00:00", genre: "Pop", single_album_ep: "Single", drive_link: "https://drive/x", link_share: "https://share/y", smartlink: "https://vieent.lnk.to/papacuamina", upc: "016627830715", link_media_report: "https://internal.vieent.com/pick-package/ab", requester_segment: "VIEENT", gen_ai: "No AI" };
const info = { lyricist: "Huỳnh Quốc Đạt", ai_tagging: { level: "none" }, genres: ["Pop"] };
let d = buildDraft(rel, info);
ok(d.ready && d.errors.length === 0, "PAPA ready: " + d.errors.join("|"));
ok(d.product.releaseDate === "2026-11-26T16:00:00+07:00" && d.product.containsAi === "None" && d.product.cLineYear === 2026 && d.product.cLineText === "QuocDat", "product fields");
const roles = d.contributors.map((c) => c.role + ":" + c.name).join(" ");
ok(/MainArtist:QuocDat/.test(roles) && /Composer:Huỳnh Quốc Đạt/.test(roles) && /Lyricist:Huỳnh Quốc Đạt/.test(roles) && /MusicPublisher:VIEENT Music/.test(roles) && /Producer:JayD/.test(roles) && /Mixer:Lewiuy/.test(roles) && /Performer:QuocDat/.test(roles), "contributors " + roles);
ok(d.product.notes.includes("4. LINKDASH: \n5. UPC: 016627830715") && d.product.notes.includes("CHANNEL: VIEENT") && d.product.notes.startsWith("Tên Bài Hát: PAPA (của Mina)\nCa sĩ: QuocDat\nNgày Phát Hành: 2026-11-26 16:00:00"), "notes block");
// rule checks
d = buildDraft({ ...rel, composer: "Đạt" }, info); ok(!d.ready && d.errors.some((e) => /Composer "Đạt"/.test(e)), "composer full name");
d = buildDraft(rel, { ...info, lyricist: "" }); ok(d.errors.some((e) => /Lyricist/.test(e)), "lyricist required");
d = buildDraft(rel, { ...info, ai_tagging: { level: "all" } }); ok(d.errors.some((e) => /AI/.test(e)), "all-AI refused");
d = buildDraft({ ...rel, gen_ai: "" }, { lyricist: "Huỳnh Quốc Đạt" }); ok(d.errors.some((e) => /AI/.test(e)), "AI required");
d = buildDraft({ ...rel, single_album_ep: "EP" }, info); ok(d.errors.some((e) => /EP/.test(e)), "EP not auto");
d = buildDraft({ ...rel, main_artist: "A, B, C, D, E" }, info); ok(d.errors.some((e) => /tối đa 4/.test(e)), "max 4 main");
d = buildDraft({ ...rel, main_artist: "Tabee Nguyễn", feature_artist: "Tabee Nguyễn, Nguyễn LyNa" }, info); ok(d.contributors.filter((c) => c.role === "FeaturedArtist").map((c) => c.name).join() === "Nguyễn LyNa", "feature ≠ main");
d = buildDraft({ ...rel, release_time: "" }, info); ok(d.warnings.some((w) => /giờ/.test(w)) && d.product.releaseDate.endsWith("T00:00:00+07:00"), "no time warning");
d = buildDraft({}, null); ok(!d.ready && d.errors.length >= 6, "empty release lists everything: " + d.errors.length);
ok(fullName("Huỳnh Quốc Đạt") && !fullName("QuocDat") && !fullName(" "), "fullName");
d = buildDraft(rel, info);
const tool = async (name, args) => ({ labels_get_labels: [{ id: 400, name: "QuocDat" }, { id: 401, name: "Other" }], genres_get_genres: [{ id: 17, name: "Pop" }], artists_get_all: { data: args.search === "QuocDat" ? [{ id: 5554, name: "QuocDat" }] : [] } }[name]);
const rs = await resolveDraft(tool, d);
ok(rs.label?.id === 400 && rs.genres[0].id === 17 && rs.artists.find((a) => a.name === "QuocDat").exists && !rs.artists.find((a) => a.name === "JayD").exists && rs.problems.length === 0, "resolve");
const rs2 = await resolveDraft(async () => [], d); ok(rs2.problems.some((p) => /Label/.test(p)), "label missing flagged");
console.log(n + " checks run", process.exitCode ? "WITH FAILURES" : "all passed");
// ---- create run (fake LBM that records every write) ----
const { createOnLbm } = await import("../lib/lbmCreateRun.js");
const calls = []; let nextArtist = 9000;
const fake = async (name, args) => {
  calls.push({ name, args });
  if (name === "artists_create") return { id: ++nextArtist };
  if (name === "products_create_draft_product") return { id: 777 };
  if (name === "products_validate") return { errors: [{ message: "Cover missing" }], warnings: [] };
  return {};
};
const d2 = buildDraft(rel, info);
const res2 = { label: { id: 400, name: "QuocDat" }, genres: [{ id: 17, name: "Pop" }], artists: [{ name: "QuocDat", id: 5554, exists: true }, { name: "Huỳnh Quốc Đạt", id: null, exists: false }, { name: "VIEENT Music", id: 22, exists: true }, { name: "JayD", id: null, exists: false }, { name: "Lewiuy", id: 9350, exists: true }] };
let created = null;
const out = await createOnLbm(fake, d2, res2, async (id) => { created = id; });
ok(out.productId === 777 && created === 777 && out.url.endsWith("/products/777"), "create returns id, onCreated called");
const order = calls.map((c) => c.name).join(">");
ok(order === "artists_create>artists_create>products_create_draft_product>products_update_product>products_update_smartlink>products_update_notes>products_validate", "write order: " + order);
const up = calls.find((c) => c.name === "products_update_product").args;
ok(up.id === "777" && up.body.labelId === 400 && up.body.primaryGenreId === 17 && up.body.containsAi === "None" && up.body.contributors.length === d2.contributors.length && up.body.contributors.every((c) => Number.isInteger(c.artistId)), "update body");
ok(up.body.contributors.find((c) => c.contributorRole === "Composer").artistId === 9001, "new artist id used");
ok(calls.find((c) => c.name === "products_update_notes").args.body.notes.includes("4. LINKDASH: https://vieent.labelmaster.app/products/777"), "LINKDASH filled");
ok(!calls.some((c) => /upload|ready_to|publish|deliver|delete/.test(c.name)), "never uploads / submits / delivers / deletes");
ok(calls.filter((c) => c.name === "artists_create").length === 2, "only missing artists created");
// failure after the draft exists keeps the product id (so the page links it and a retry cannot duplicate)
let partial = null; created = null;
try { await createOnLbm(async (n, a) => { if (n === "products_update_product") throw new Error("boom"); return fake(n, a); }, d2, res2, async (id) => { created = id; }); } catch (e) { partial = e; }
ok(partial && partial.productId === 777 && created === 777 && /Điền thông tin sản phẩm/.test(partial.message), "partial failure keeps product id");
let nolabel = null; try { await createOnLbm(fake, d2, { ...res2, label: null }, null); } catch (e) { nolabel = e; } ok(nolabel, "no label → refuse");
console.log(n + " checks total", process.exitCode ? "WITH FAILURES" : "all passed");
