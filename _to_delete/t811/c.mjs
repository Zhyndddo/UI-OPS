import { productPatch } from "../../lib/ReleaseInfoSections.js";
const base = { label: "", producer: "", mixer: "", lyricist: "", featuring: "", release_time: "", release_type: "", genres: ["", ""], tracks: [{ title: "" }, { title: "" }] };
let r = productPatch({ label: "Music Co." }, base, []);
console.log(r.label === "Music Co." ? "PASS" : "FAIL", "label filled");
r = productPatch({ label: "Music Co." }, { ...base, label: "Đã gõ" }, []);
console.log(r.label === "Đã gõ" ? "PASS" : "FAIL", "typed label kept");
