"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AppShell from "../../../lib/AppShell";
import styles from "../../shared.module.css";
import LyricTimerPanel from "../../../lib/LyricTimerPanel";

// Round 742 — Lyric video (Đĩa Nhạc Quê Hương): MV + lời từng chữ (LRC) + tên bài + ca sĩ -> video, một hoặc nhiều bài.
// This page is ONLY the screen. Rendering happens on the staff member's own computer: a small local program
// ("DNQH helper", dnqh_helper.py) drives Concat there and listens on http://127.0.0.1:7421. Files go from the
// browser straight to that local program — nothing is uploaded to this site or to Supabase, nothing is stored here.
// Round 743 — "Làm lời" on each row opens lib/LyricTimerPanel.js: time the lyrics on the MV itself, the result becomes the row's LRC (offset 0).
// The helper only answers sites listed in its allowed-origins file, so each machine needs this site's address added once.
const HELPER = "http://127.0.0.1:7421";
const VIDEO_RE = /\.(mp4|mov|m4v|mkv|webm)$/i;
// Audio-only files (mp3 …) can be timed in "Làm lời" to make an .lrc / .sbv, but the video template needs a real MV, so such a row cannot be rendered.
const AUDIO_RE = /\.(mp3|m4a|wav|aac|flac|ogg|opus)$/i;
const isAudio = (f) => !!f && ((f.type || "").startsWith("audio/") || AUDIO_RE.test(f.name));
const MV_ACCEPT = "video/*,audio/*,.mkv,.mp3,.m4a,.wav,.aac,.flac,.ogg,.opus";
const STEPS = ["Chờ", "Tạo dự án", "Đặt lời", "Dựng video", "Xong"];

let uid = 0;
const baseName = (n) => n.replace(/\.[^.]+$/, "");
const guessTitle = (n) => baseName(n).replace(/[-_]+/g, " ").trim().toUpperCase();
const newRow = (mv = null, lrc = null) => ({ id: ++uid, mv, lrc, title: mv ? guessTitle(mv.name) : "", artist: "", offset: "0", state: "", step: 0, video: "", error: "", jobId: "" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const cell = { padding: "6px 8px", borderBottom: "1px solid var(--border)", verticalAlign: "middle", fontSize: 13 };
const th = { ...cell, fontWeight: 700, background: "var(--bg-hover)", textAlign: "left", whiteSpace: "nowrap" };
const inp = { width: "100%", boxSizing: "border-box", padding: "6px 8px", fontSize: 13, border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg)", color: "inherit", fontFamily: "inherit" };
const fileBtn = { ...inp, cursor: "pointer", textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 190 };

export default function LyricVideoPage() {
  const [helper, setHelper] = useState("checking");      // checking | ok | blocked | off
  const [rows, setRows] = useState([newRow()]);
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState("");
  const [timer, setTimer] = useState(null);              // { id, file, text } while the "Làm lời" panel is open
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const stopRef = useRef(false);

  const checkHelper = useCallback(async () => {
    try {
      const r = await fetch(`${HELPER}/status`, { cache: "no-store" });
      if (r.ok) { setHelper("ok"); return "ok"; }
    } catch (e) { /* fall through: either not running or this site is not in its allowed list */ }
    try {
      await fetch(`${HELPER}/status`, { mode: "no-cors", cache: "no-store" });   // resolves only if something answers
      setHelper("blocked"); return "blocked";
    } catch (e) { setHelper("off"); return "off"; }
  }, []);

  useEffect(() => {
    checkHelper();
    const t = setInterval(() => { if (!stopRef.current) checkHelper(); }, 8000);
    return () => clearInterval(t);
  }, [checkHelper]);

  const upd = (id, patch) => setRows((o) => o.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const pickFile = (id, key, accept) => {
    const el = document.createElement("input");
    el.type = "file"; el.accept = accept;
    el.onchange = () => {
      const f = el.files?.[0];
      if (!f) return;
      const cur = rowsRef.current.find((r) => r.id === id);
      upd(id, key === "mv" && cur && !cur.title ? { mv: f, title: guessTitle(f.name) } : { [key]: f });
    };
    el.click();
  };

  // Many files at once: each video becomes a row, and a .lrc with the same name is attached to it.
  function addMany(e) {
    const files = Array.from(e.target.files || []); e.target.value = "";
    const lrcs = new Map(files.filter((f) => /\.lrc$/i.test(f.name)).map((f) => [baseName(f.name).toLowerCase(), f]));
    const vids = files.filter((f) => VIDEO_RE.test(f.name) || isAudio(f));
    if (!vids.length) { setMsg("Không thấy file video hoặc âm thanh nào trong các file vừa chọn."); return; }
    const add = vids.map((v) => newRow(v, lrcs.get(baseName(v.name).toLowerCase()) || null));
    setRows((o) => [...o.filter((r) => r.mv || r.lrc || r.title || r.artist), ...add]);
    const noLrc = add.filter((r) => !r.lrc).length;
    setMsg(`Đã thêm ${add.length} bài.` + (noLrc ? ` ${noLrc} bài chưa có file lời trùng tên — chọn tay.` : ""));
  }

  async function openTimer(r) {
    if (!r.mv) { setMsg("Chọn MV hoặc file âm thanh trước rồi mới làm lời."); return; }
    let text = "";
    if (r.lrc) { try { text = await r.lrc.text(); } catch (e) { text = ""; } }
    setTimer({ id: r.id, file: r.mv, text });
  }
  function timerDone(lrcText) {
    const name = baseName(timer.file.name) + ".lrc";
    upd(timer.id, { lrc: new File([lrcText], name, { type: "text/plain" }), offset: "0" });   // timed on the MV itself: no offset
    setMsg(`Đã gắn lời vừa làm (${name}) vào bài, offset = 0.`);
    setTimer(null);
  }

  const problem = (r) => (!r.mv ? "thiếu MV" : isAudio(r.mv) ? "file âm thanh: dùng để làm file lời, chưa dựng được video (cần file MV)" : !r.lrc ? "thiếu file lời" : !r.title.trim() ? "thiếu tên bài" : !r.artist.trim() ? "thiếu ca sĩ" : !/^-?\d+$/.test(String(r.offset).trim() || "0") ? "offset phải là số (mili giây)" : "");
  const todo = rows.filter((r) => r.state !== "done");
  const ready = todo.filter((r) => !problem(r));

  async function upload(file) {
    const r = await fetch(`${HELPER}/upload?name=${encodeURIComponent(file.name)}`, { method: "PUT", body: file });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "không chép được file");
    return j.path;
  }

  async function renderOne(row) {
    upd(row.id, { state: "uploading", step: 0, error: "", video: "" });
    const mv = await upload(row.mv), lrc = await upload(row.lrc);
    const r = await fetch(`${HELPER}/jobs`, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mv, lrc, title: row.title.trim(), artist: row.artist.trim(), offset_ms: parseInt(String(row.offset).trim() || "0", 10) }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "helper từ chối");
    upd(row.id, { state: "running", jobId: j.id });
    for (;;) {
      await sleep(2000);
      const s = await (await fetch(`${HELPER}/jobs/${j.id}`, { cache: "no-store" })).json();
      upd(row.id, { step: s.step || 0 });
      if (s.state === "done") { upd(row.id, { state: "done", step: 4, video: s.video }); return; }
      if (s.state === "failed") throw new Error((s.log || []).slice(-1)[0] || "dựng video lỗi");
    }
  }

  async function renderAll() {
    if ((await checkHelper()) !== "ok") { setMsg("Chưa kết nối được chương trình trên máy (xem hướng dẫn bên dưới)."); return; }
    const list = rowsRef.current.filter((r) => r.state !== "done" && !problem(r));
    if (!list.length) { setMsg("Chưa có bài nào đủ thông tin."); return; }
    setRunning(true); stopRef.current = true; setMsg("");
    let ok = 0, bad = 0;
    for (const row of list) {
      try { await renderOne(row); ok += 1; }
      catch (e) { bad += 1; upd(row.id, { state: "failed", error: e?.message || String(e) }); }
    }
    stopRef.current = false; setRunning(false);
    setMsg(`Xong: ${ok} video` + (bad ? `, ${bad} lỗi (sửa rồi bấm dựng lại — bài đã xong không dựng lại).` : "."));
  }

  async function openInConcat(row) {
    try {
      const o = await (await fetch(`${HELPER}/jobs/${row.jobId}/open`, { cache: "no-store" })).json();
      setMsg(o.auto ? `Đã mở dự án ${o.project} trong Concat.` : `Đã mở Concat — bấm dự án ${o.project} trong mục Gần đây.`);
    } catch (e) { setMsg("Không mở được Concat (chương trình trên máy đã tắt hoặc vừa khởi động lại?)."); }
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const pill = helper === "ok" ? ["Đã kết nối chương trình trên máy", "#0a7a2f"] : helper === "checking" ? ["Đang kiểm tra...", "var(--text-muted)"] : helper === "blocked" ? ["Chương trình đang chạy nhưng chưa cho phép trang này", "#b26a00"] : ["Chưa thấy chương trình trên máy", "#b00020"];

  return (
    <AppShell>
      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "28px 20px 80px" }}>
        <div className={styles.eyebrow}>Tools · thử nghiệm</div>
        <h1 className={styles.title}>Lyric video — Đĩa Nhạc Quê Hương</h1>
        <p style={{ color: "var(--text-muted)", fontSize: 13.5, margin: "6px 0 14px", maxWidth: 760 }}>
          MV + file lời từng chữ (LRC) + tên bài + ca sĩ → video. Video được dựng ngay trên máy của bạn bằng Concat; file không tải lên website.
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 600, color: pill[1] }}>
            <span style={{ width: 9, height: 9, borderRadius: 9, background: pill[1], display: "inline-block" }} />{pill[0]}
          </span>
          {helper !== "ok" && <button type="button" className={styles.btnSmall} onClick={checkHelper}>Kiểm tra lại</button>}
        </div>

        {(helper === "off" || helper === "blocked") && (
          <div className={styles.errorBox} style={{ marginBottom: 16, fontSize: 13.5, lineHeight: 1.6 }}>
            {helper === "off" ? (<>
              <b>Chưa thấy chương trình DNQH trên máy này.</b>
              <div>1. Mở thư mục <code>concat-dia-nhac-que-huong</code> và bấm đúp <code>start-helper.command</code> (để cửa sổ đó mở).</div>
              <div>2. Dùng Chrome hoặc Edge. Nếu trình duyệt hỏi quyền truy cập thiết bị trong mạng nội bộ, chọn Cho phép.</div>
              <div>3. Bấm <b>Kiểm tra lại</b>.</div>
            </>) : (<>
              <b>Chương trình đang chạy nhưng chưa cho phép trang này.</b>
              <div>Thêm dòng sau vào file <code>dnqh_origins.txt</code> (cùng thư mục với <code>start-helper.command</code>), rồi tắt và mở lại chương trình:</div>
              <div><code style={{ userSelect: "all" }}>{origin}</code></div>
            </>)}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap", alignItems: "center" }}>
          <label className={styles.btnSecondary} style={{ cursor: running ? "not-allowed" : "pointer", opacity: running ? 0.5 : 1 }}>
            + Thêm nhiều file (MV + LRC)
            <input type="file" multiple accept={`${MV_ACCEPT},.lrc`} onChange={addMany} disabled={running} style={{ display: "none" }} />
          </label>
          <button type="button" className={styles.btnSecondary} disabled={running} onClick={() => setRows((o) => [...o, newRow()])}>+ Thêm 1 dòng</button>
          <span style={{ color: "var(--text-faint)", fontSize: 12.5 }}>File MV và file lời trùng tên (bai-hat.mp4 + bai-hat.lrc) sẽ tự ghép.</span>
        </div>

        <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1040 }}>
            <thead><tr>
              <th style={{ ...th, width: 30 }}>#</th><th style={th}>MV</th><th style={th}>File lời (LRC)</th><th style={th}>Tên bài</th><th style={th}>Ca sĩ</th>
              <th style={{ ...th, width: 110 }} title="Nếu MV bắt đầu giữa bài: số mili giây của bài hát ứng với giây 0 của MV">Offset (ms)</th>
              <th style={{ ...th, width: 250 }}>Trạng thái</th><th style={{ ...th, width: 34 }} />
            </tr></thead>
            <tbody>
              {rows.map((r, i) => {
                const lock = running || r.state === "done";
                const p = problem(r);
                return (
                  <tr key={r.id}>
                    <td style={{ ...cell, color: "var(--text-faint)" }}>{i + 1}</td>
                    <td style={cell}><button type="button" style={fileBtn} disabled={lock} title={r.mv?.name || ""} onClick={() => pickFile(r.id, "mv", MV_ACCEPT)}>{r.mv ? r.mv.name : "Chọn MV / âm thanh..."}</button></td>
                    <td style={{ ...cell, whiteSpace: "nowrap" }}><button type="button" style={{ ...fileBtn, maxWidth: 150, width: "auto", display: "inline-block", verticalAlign: "middle" }} disabled={lock} title={r.lrc?.name || ""} onClick={() => pickFile(r.id, "lrc", ".lrc,.txt")}>{r.lrc ? r.lrc.name : "Chọn file lời..."}</button>
                      <button type="button" className={styles.btnSmall} style={{ marginLeft: 6 }} disabled={lock || !r.mv} title={r.mv ? "Bấm thời gian từng chữ ngay trên file này" : "Chọn MV hoặc file âm thanh trước"} onClick={() => openTimer(r)}>{r.lrc ? "Sửa lời" : "Làm lời"}</button></td>
                    <td style={cell}><input style={inp} value={r.title} disabled={lock} onChange={(e) => upd(r.id, { title: e.target.value })} placeholder="NÊN ĐÔI" /></td>
                    <td style={cell}><input style={inp} value={r.artist} disabled={lock} onChange={(e) => upd(r.id, { artist: e.target.value })} placeholder="NHƯ NGỌC" /></td>
                    <td style={cell}><input style={{ ...inp, textAlign: "right" }} value={r.offset} disabled={lock} inputMode="numeric" onChange={(e) => upd(r.id, { offset: e.target.value })} /></td>
                    <td style={{ ...cell, fontSize: 12.5 }}>
                      {r.state === "done" ? (<span style={{ color: "#0a7a2f", fontWeight: 600 }}>Xong <button type="button" className={styles.btnSmall} style={{ marginLeft: 6 }} onClick={() => openInConcat(r)}>Mở trong Concat</button><div style={{ color: "var(--text-faint)", fontWeight: 400, wordBreak: "break-all" }}>{r.video}</div></span>)
                        : r.state === "failed" ? <span style={{ color: "#b00020" }}>Lỗi: {r.error}</span>
                        : r.state === "uploading" ? "Đang chép file vào máy..."
                        : r.state === "running" ? `Bước ${Math.max(r.step, 1)}/4: ${STEPS[Math.max(r.step, 1)]}...`
                        : p ? <span style={{ color: "var(--text-faint)" }}>{p}</span> : <span style={{ color: "var(--text-muted)" }}>Sẵn sàng</span>}
                    </td>
                    <td style={cell}>{!running && <button type="button" title="Bỏ dòng này" onClick={() => setRows((o) => (o.length > 1 ? o.filter((x) => x.id !== r.id) : [newRow()]))} style={{ border: "none", background: "none", cursor: "pointer", color: "var(--text-faint)", fontSize: 16 }}>×</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 16, flexWrap: "wrap" }}>
          <button type="button" className={styles.btnPrimary} disabled={running || helper !== "ok" || !ready.length} onClick={renderAll}>
            {running ? "Đang dựng..." : `Dựng ${ready.length} video`}
          </button>
          {todo.length > ready.length && !running && <span style={{ color: "var(--text-faint)", fontSize: 12.5 }}>{todo.length - ready.length} dòng chưa đủ thông tin sẽ bị bỏ qua.</span>}
          {msg && <span style={{ fontSize: 13 }}>{msg}</span>}
        </div>
        <p style={{ color: "var(--text-faint)", fontSize: 12.5, marginTop: 18, maxWidth: 760, lineHeight: 1.6 }}>
          Video dựng lần lượt từng bài, giữ trang này mở cho tới khi xong. Đóng cửa sổ Concat trước khi dựng. File lời phải là LRC có thời gian từng chữ: bấm "Làm lời" trên từng dòng để tự làm ngay trên MV (khi đó offset = 0).
        </p>
      </main>
      {timer && <LyricTimerPanel file={timer.file} initialText={timer.text} onDone={timerDone} onClose={() => setTimer(null)} />}
    </AppShell>
  );
}
