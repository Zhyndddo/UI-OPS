"use client";
// Round 789 — the album wrapper of /newphaisinh: album-level fields (name, EP/Album, artwork, date/time) + the locked original + the song cards inside.
import DateInput from "./DateInput";
import { card, inp, Field, hintS, OR, OR_DK, FileSlot } from "./ReleaseInfoSections";
import { L } from "./i18n";
import { ALBUM_KINDS } from "./phaiSinhForm";

const smallBtn = { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "5px 10px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700, fontSize: 13 };

export function AlbumBlock({ n, album, count, original, batchType = "song", inboxKey, open, onToggle, upd, onAddSong, onSplit, children }) {
  const lockedLine = original?.title ? `${original.artist ? original.artist + " – " : ""}${original.title}` : "";
  return (
    <div id={"ps-album-" + album.id} style={{ border: `2px solid ${OR}`, borderRadius: 14, padding: 12, margin: "14px 0", background: "#fff8f2" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <b style={{ fontSize: 15, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>💿 {album.kind} {n}: {album.name || <span style={hintS}>{L("(chưa đặt tên)")}</span>} <span style={hintS}>· {count} {L("bài")}</span></b>
        <button type="button" onClick={onToggle} style={smallBtn}>{open ? L("▲ Thu gọn") : L("▼ Mở")}</button>
      </div>
      {open && (
        <div>
          {batchType === "song"
            ? <div style={{ ...hintS, margin: "6px 0" }}>🔒 {L("Bài gốc (khóa theo phần Thông tin chung)")}: {lockedLine || "—"}</div>
            : (
              <div style={{ border: "1px solid #f1d7c0", borderRadius: 10, padding: "6px 10px", margin: "6px 0", background: "#fffdfb" }}>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{L("Album gốc")} <span style={hintS}>{L("(nếu bài gốc phát hành theo album — mỗi bài vẫn có thông tin bài gốc riêng bên dưới)")}</span></div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <div style={{ flex: "1 1 160px" }}><Field label={L("UPC của album gốc")}><input style={inp} inputMode="numeric" value={album.orig_upc || ""} maxLength={14} onChange={(e) => upd({ orig_upc: e.target.value.replace(/\D/g, "") })} /></Field></div>
                  <div style={{ flex: "2 1 260px" }}><Field label={L("Link Spotify của album gốc")}><input style={inp} value={album.orig_link || ""} maxLength={500} onChange={(e) => upd({ orig_link: e.target.value })} placeholder="https://" /></Field></div>
                </div>
              </div>
            )}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <div style={{ flex: "2 1 240px" }}><Field label={L("Tên album / EP *")}><input id={"ps-fld-album-" + album.id} style={inp} value={album.name} maxLength={200} onChange={(e) => upd({ name: e.target.value })} /></Field></div>
            <div style={{ flex: "1 1 120px" }}><Field label={L("Loại *")}>
              <select style={inp} value={album.kind} onChange={(e) => upd({ kind: e.target.value })}>{ALBUM_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}</select>
            </Field></div>
          </div>
          {inboxKey
            ? <FileSlot domId={`ps-fld-album-${album.id}-artwork`} inboxKey={inboxKey} field="files.artwork" label={L("Artwork của album")} hint={L("tải ảnh lên, hoặc dán link")} value={album.link_artwork} onChange={(v) => upd({ link_artwork: String(v || "").slice(0, 500) })} />
            : <Field label={L("Link artwork của album")}><input style={inp} value={album.link_artwork} maxLength={500} onChange={(e) => upd({ link_artwork: e.target.value })} placeholder="https://" /></Field>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 140px" }}><Field label={L("Ngày phát hành dự kiến")}><DateInput style={inp} value={album.release_date} onChange={(e) => upd({ release_date: e.target.value })} /></Field></div>
            <div style={{ flex: "1 1 110px" }}><Field label={L("Giờ phát hành")} hint={L("(nếu có)")}><input type="time" style={inp} value={album.release_time} onChange={(e) => upd({ release_time: e.target.value })} /></Field></div>
          </div>
          <div style={hintS}>{L("Artwork, ngày và giờ phát hành áp dụng cho mọi bài trong album.")}</div>
          {children}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
            <button type="button" onClick={onAddSong} style={{ ...smallBtn, border: `1px dashed ${OR}`, color: OR_DK }}>{L("+ Thêm bài vào album")}</button>
            <button type="button" onClick={onSplit} style={smallBtn}>{L("Tách album (mọi bài thành Single)")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
