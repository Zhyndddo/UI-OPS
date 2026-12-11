import { buildDraft, resolveDraft, listOf } from "../lib/lbmDraft.js";
const rel = { title:"Không Một Ai Thiếu Ai", main_artist:"Cộng Em", label:"Cộng Em", single_album_ep:"Single", release_date:"2026-12-21", release_time:"19:00", genre:"Pop", publishing_composer:"Cộng Em" };
const d = buildDraft(rel, { featuring:"N/A", genres:["R&B/Soul","Pop"], composer:"Cộng Em", producer:"Cộng Em", mixer:"Cộng Em" });
console.log("feats:", JSON.stringify(d.product.featured ?? d.contributors.filter(c=>/feat/i.test(c.role||"")).map(c=>c.name)), "names:", d.contributors.map(c=>c.name+"/"+c.role).join(" | "));
const wrap = (a) => ({ result: a });
const tool = async (n) => n==="labels_get_labels" ? wrap([{id:628,name:"Cộng Em"}]) : n==="genres_get_genres" ? wrap([{id:1,name:"Pop"},{id:2,name:"R&B/Soul",parent:{id:1,name:"x"}}]) : { data: [], total: 0 };
const r = await resolveDraft(tool, d);
console.log("label", JSON.stringify(r.label), "genres", JSON.stringify(r.genres), "problems", JSON.stringify(r.problems), "artists", r.artists.map(a=>a.name).join(","));
console.log(listOf([1]).length, listOf({data:[1,2]}).length, listOf({x:"a",y:[1,2,3]}).length, listOf(null).length);
