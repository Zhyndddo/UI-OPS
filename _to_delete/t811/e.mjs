import { buildLinkShareNotice, sendLinkNoticeNow } from "../../lib/tgLinkNotice.js";
const ok = (c, s) => console.log(c ? "PASS" : "FAIL", s);
const rel = { id: "r1", did: "ABCD-01012027-0001", title: "Giờ Thì Anh Đã Biết", main_artist: "Huy Vĩnh, ICM", release_date: "2027-01-01", release_time: "19:00:00", link_share: "https://example.com/s?x=1&y=2" };
const t = buildLinkShareNotice(rel, rel.link_share, "@sam_ar");
ok(t.split("\n")[0] === "@sam_ar e gửi link share ạ", "PIC tag first line: " + t.split("\n")[0]);
ok(t.includes("LINK SHARE: Giờ Thì Anh Đã Biết - Huy Vĩnh, ICM · ABCD-01012027-0001") && t.includes("x=1&amp;y=2") && t.includes("/releases/r1"), "title, escaped url, product link");
ok(buildLinkShareNotice(rel, rel.link_share, "").startsWith("Gửi link share ạ"), "no PIC -> plain line");
// sendLinkNoticeNow guards (mock db)
const mk = (row) => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row }) }) }) }) });
ok((await sendLinkNoticeNow(mk(null), "r1", "link_share", "x")).error === "Không tìm thấy sản phẩm.", "missing release");
ok((await sendLinkNoticeNow(mk({ ...rel, link_share: "" }), "r1", "link_share", "")).error.includes("chưa có"), "empty link refused");
ok((await sendLinkNoticeNow(mk(rel), "r1", "link_share", "https://other")).error.includes("Save"), "unsaved edit refused");
ok((await sendLinkNoticeNow(mk(rel), "r1", "bad", "")).ok === false, "bad kind");
