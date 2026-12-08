"use client";
// Round 787 — "Songs in this product": a product (version card) is a Single until a 2nd song is added; then it is an EP/Album tracklist.
import { inp, Field, hintS, OR, OR_DK, FileSlot } from "./ReleaseInfoSections";
import { L } from "./i18n";
import { emptySong, MAX_SONGS } from "./phaiSinhForm";

export function SongsBlock({ n, t, upd, inboxKey }) {
  const songs = Array.isArray(t.songs) ? t.songs : [];
  const album = songs.length >= 2;
  const setSong = (j, patch) => upd({ songs: songs.map((x, k) => (k === j ? { ...x, ...patch } : x)) });
  const add = () => {
    if (songs.length >= MAX_SONGS) return;
    upd({ songs: songs.length ? [...songs, emptySong()] : [{ ...emptySong(), title: t.ten_bai || "" }, emptySong()] });
  };
  const del = (j) => { const next = songs.filter((_, k) => k !== j); upd({ songs: next.length <= 1 ? [] : next }); };
  return (
    <div style={{ margin: "10px 0", padding: "10px 12px", border: `1px dashed ${album ? OR : "#ddd"}`, borderRadius: 10, background: album ? "#fff8f2" : "#fff" }}>
      <div style={{ fontWeight: 700, fontSize: 14 }}>{album ? L("EP / Album — {0} bài", songs.length) : L("Single — 1 bài")}</div>
      <div style={hintS}>{album ? L("Mỗi bài có tên riêng; file audio, credits của từng bài là tùy chọn (tên sản phẩm, tác quyền, artwork… dùng chung cho cả sản phẩm).") : L("Sản phẩm này có nhiều hơn một bài (EP / Album)? Bấm thêm bài.")}</div>
      {songs.map((x, j) => (
        <div key={j} style={{ borderTop: "1px solid #eee", marginTop: 8, paddingTop: 8 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
            <div style={{ flex: 1 }}><Field label={`${j + 1}. ${L("Tên bài *")}`}><input style={inp} value={x.title} maxLength={200} onChange={(e) => setSong(j, { title: e.target.value })} /></Field></div>
            <button type="button" onClick={() => del(j)} title={L("Xóa bài này")} style={{ marginBottom: 10, padding: "8px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#fff", cursor: "pointer" }}>🗑</button>
          </div>
          {inboxKey
            ? <FileSlot domId={`ps-fld-${n - 1}-song-${j}`} inboxKey={inboxKey} field="files.audio" label={L("File audio của bài này")} hint={L("(tùy chọn)")} value={x.link_audio} onChange={(v) => setSong(j, { link_audio: String(v || "").slice(0, 500) })} />
            : <Field label={L("Link audio của bài này")} hint={L("(tùy chọn)")}><input style={inp} value={x.link_audio} maxLength={500} onChange={(e) => setSong(j, { link_audio: e.target.value })} placeholder="https://" /></Field>}
          <details>
            <summary style={{ cursor: "pointer", fontSize: 13, color: OR_DK }}>{L("Credits của bài (tùy chọn)")}</summary>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lab]) => (
                <div key={k} style={{ flex: "1 1 180px" }}><Field label={lab}><input style={inp} value={x[k]} maxLength={200} onChange={(e) => setSong(j, { [k]: e.target.value })} /></Field></div>
              ))}
            </div>
          </details>
        </div>
      ))}
      <button type="button" onClick={add} disabled={songs.length >= MAX_SONGS} style={{ marginTop: 8, padding: "7px 12px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>+ {L("Thêm bài")}</button>
    </div>
  );
}
