// Round 863 — "Đề xuất sửa" for a Phái sinh form AR has already taken: a field-by-field difference between the stored form and the sender's edited copy
// (diffForms), and applying the ones AR accepts (applyChanges). Pure functions, no database.
const SKIP_TOP = new Set(["contact_email", "inbox_key", "parent"]);
const TOP = {
  label: "Label", sender_name: "Tên người gửi", sender_role: "Vai trò", original_title: "Tên bài gốc", original_artist: "Nghệ sĩ bài gốc", original_did: "DID bài gốc",
  original_link: "Link bài gốc", original_upc: "UPC bài gốc", original_isrc: "ISRC bài gốc", batch_type: "Loại gửi",
};
const TRACK = {
  ten_bai: "Tên bài", version: "Phiên bản", artist: "Nghệ sĩ", featuring: "Feat.", release_time: "Giờ phát hành", release_date: "Ngày phát hành", link_audio: "Link audio", link_artwork: "Link artwork",
  composer: "Sáng tác", lyricist: "Lời", producer: "Producer", mixer: "Mixer", rights_note: "Ghi chú quyền", album: "Album", own_original: "Bài gốc của chính mình",
  orig_title: "Bài gốc (tên)", orig_artist: "Bài gốc (nghệ sĩ)", orig_link: "Bài gốc (link)", orig_upc: "Bài gốc (UPC)", orig_isrc: "Bài gốc (ISRC)", note: "Ghi chú",
};
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const norm = (v) => (v == null ? "" : v);
const same = (a, b) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));
const clone = (v) => JSON.parse(JSON.stringify(v));

// every leaf of the form as { "tracks[0].ten_bai": "Foo", "label": "X" } — keys starting with "_" and the temp React key are skipped
function flat(v, prefix, out) {
  if (Array.isArray(v)) { v.forEach((x, i) => flat(x, `${prefix}[${i}]`, out)); if (!v.length) out[prefix] = []; return out; }
  if (isObj(v)) { Object.keys(v).filter((k) => !k.startsWith("_")).forEach((k) => flat(v[k], prefix ? `${prefix}.${k}` : k, out)); return out; }
  out[prefix] = v; return out;
}
const trackName = (t) => [t?.ten_bai, t?.version ? `(${t.version})` : ""].filter(Boolean).join(" ") || "(chưa đặt tên)";
export function labelOf(path, form) {
  const m = path.match(/^tracks\[(\d+)\]\.(.+)$/);
  if (m) { const i = Number(m[1]); const f = m[2].split(".").pop().replace(/\[\d+\]$/, ""); return `Bản ${i + 1}${form?.tracks?.[i]?.ten_bai ? ` “${form.tracks[i].ten_bai}”` : ""} · ${TRACK[f] || m[2]}`; }
  const top = path.split(/[.[]/)[0];
  return (TOP[path] || TOP[top] || path);
}
export function showVal(v) {
  if (v === true) return "Có"; if (v === false) return "Không";
  if (v == null || v === "") return "(trống)";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export function diffForms(oldForm, newForm) {
  const o = clone(oldForm || {}), n = clone(newForm || {});
  SKIP_TOP.forEach((k) => { delete o[k]; delete n[k]; });
  const ot = Array.isArray(o.tracks) ? o.tracks : [], nt = Array.isArray(n.tracks) ? n.tracks : [];
  const out = [];
  // tracks added / removed are ONE change each (not dozens of empty-to-filled boxes)
  for (let i = ot.length; i < nt.length; i++) out.push({ path: `tracks[${i}]`, kind: "add_track", label: `Thêm bản ${i + 1}: ${trackName(nt[i])}`, old: "", new: trackName(nt[i]), value: nt[i], status: "pending" });
  for (let i = nt.length; i < ot.length; i++) out.push({ path: `tracks[${i}]`, kind: "remove_track", label: `Bỏ bản ${i + 1}: ${trackName(ot[i])}`, old: trackName(ot[i]), new: "", status: "pending" });
  const common = Math.min(ot.length, nt.length);
  const fo = flat({ ...o, tracks: ot.slice(0, common) }, "", {}), fn = flat({ ...n, tracks: nt.slice(0, common) }, "", {});
  for (const p of new Set([...Object.keys(fo), ...Object.keys(fn)])) {
    if (same(fo[p], fn[p])) continue;
    out.push({ path: p, kind: "set", label: labelOf(p, n), old: norm(fo[p]), new: norm(fn[p]), status: "pending" });
  }
  return out;
}

function setPath(obj, path, val) {
  const parts = path.replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean);
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i], nxt = parts[i + 1];
    if (cur[k] == null || typeof cur[k] !== "object") cur[k] = /^\d+$/.test(nxt) ? [] : {};
    cur = cur[k];
  }
  cur[parts[parts.length - 1]] = val;
}
// payload + the accepted changes -> the new payload (internal "_" keys kept). Removals last, from the highest index down.
export function applyChanges(payload, accepted) {
  const p = clone(payload || {});
  for (const c of accepted.filter((x) => x.kind === "set")) setPath(p, c.path, c.new);
  if (!Array.isArray(p.tracks)) p.tracks = [];
  for (const c of accepted.filter((x) => x.kind === "add_track")) p.tracks.push(c.value);
  const rm = accepted.filter((x) => x.kind === "remove_track").map((x) => Number(x.path.match(/\[(\d+)\]/)[1])).sort((a, b) => b - a);
  rm.forEach((i) => { if (i < p.tracks.length) p.tracks.splice(i, 1); });
  return p;
}
