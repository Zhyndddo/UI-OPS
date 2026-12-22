import { infoBlocks } from "../lib/releaseInfoDocs.js";
import { buildDocx } from "../lib/docxLite.js";
const a = { release_type: "Album", song_title: "T", performer: "P", composer: "A B", tracks: [{ title: "t1", lyrics: "x\ny", rights: { owned: { master: true } } }, { title: "t2", composer: "C D" }, "t3"], project_kind: "normal", deliver_only: true };
for (const v2 of [false, true]) { const b = infoBlocks(a, v2 ? { v2: true } : {}); console.log(v2, b.length, b.filter((x) => x.t === "pagebreak").length, b.filter((x) => /Track \d/.test(x.k || x.text || "")).map((x) => (x.k || x.text) + "=" + (x.v || "")).slice(0, 8).join(" | ")); const u = await buildDocx(b); console.log(u.length); }
