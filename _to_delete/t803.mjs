import { uploadSentText } from "../lib/teamNotices.js";
import { buildUploadNotice } from "../lib/tgUploadNotice.js";
const rel = { id:"abc", did:"KMCE-1", title:"Không Một Ai Thiếu Ai", main_artist:"Cộng Em", label:"Cộng Em", release_date:"2026-12-21", release_time:"19:00", link_lbm:"https://vieent.labelmaster.app/products/27636", drive_link:"https://drive.google.com/x" };
console.log(uploadSentText(rel,"AR A")); console.log("---"); console.log(buildUploadNotice({ rel, tagsHtml:"@a @b", sender:"AR A" }));
console.log("--- no link"); console.log(uploadSentText({ ...rel, link_lbm:null }, ""));
