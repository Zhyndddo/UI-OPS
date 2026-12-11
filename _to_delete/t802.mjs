import { buildDraft, resolveDraft } from "../lib/lbmDraft.js";
import { createOnLbm } from "../lib/lbmCreateRun.js";
const rel = { title:"Liu O", main_artist:"Liu Grace", label:"VIEENT Music", single_album_ep:"EP", release_date:"2026-12-27", release_time:"20:26", publishing_composer:"Liu Grace", credit_lyricist:"Liu Grace", credit_producer:"MinhLai", credit_mixer:"Paine Nguyễn", gen_ai:"No AI", genre:"Hip-Hop/Rap" };
const trk = [ {track_name:"Một", main_artist:"Liu Grace", feature_artist:"N/A", sort_order:1}, {track_name:"Hai", main_artist:"Liu Grace", feature_artist:"Nguyễn Khờ", producer:"Nguyễn Khờ", sort_order:2}, {track_name:"", main_artist:"x"} ];
const d = buildDraft(rel, {}, trk);
console.log("ready", d.ready, JSON.stringify(d.errors), "tracks", d.tracks.map(t=>t.title+":"+t.contributors.length).join(" "));
console.log(d.rows.find(r=>/Danh sách/.test(r.field))?.field, "|", d.rows.find(r=>/Danh sách/.test(r.field))?.value);
const calls=[]; let tid=100;
const tool = async (n,a) => { calls.push(n); if(n==="labels_get_labels") return {result:[{id:1,name:"VIEENT Music"}]}; if(n==="genres_get_genres") return {result:[{id:11,name:"Hip-Hop/Rap"}]}; if(n==="artists_get_all") return {data:[]}; if(n==="artists_create") return {id: 5000+calls.length}; if(n==="products_create_draft_product") return {id:27700}; if(n==="product_tracks_add_draft_track_without_audio_file") return {id:++tid}; if(n==="product_tracks_update_track"){ console.log("trk", a.id, a.body.title, a.body.contributors.length, "contributors; any undefined artistId:", a.body.contributors.some(c=>!c.artistId)); } return {}; };
const r = await resolveDraft(tool, d);
const out = await createOnLbm(tool, d, r, async()=>{});
console.log(out.log.join(" | "));
// single regression
const d1 = buildDraft({ ...rel, single_album_ep:"Single" }, { preview_time:"00:30" }, []);
console.log("single ready", d1.ready, "tracks", d1.tracks.length);
const d2 = buildDraft({ ...rel, single_album_ep:"Album" }, {}, []);
console.log("album no tracks -> errors", JSON.stringify(d2.errors), "ready", d2.ready, "warn", d2.warnings.filter(w=>/tracks/.test(w)).length);
