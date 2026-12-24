"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AppShell from "../../lib/AppShell";
import qrcode from "../../lib/vendor/qrcode-generator";
import { noelFetch } from "../../lib/NoelExtras";

// Round 882 — Secret Santa gift hunt, HOST page (signed in). Add a gift = picture + wish -> a QR (links to /santa/<code>).
// "Bàn thẻ" shows each QR as a face-down card; click a card to flip it and scan it.
const RED = "#c0392b", GREEN = "#1f7a4d";
const MAX_SIDE = [[800, 0.7], [700, 0.6], [560, 0.55], [420, 0.5]];

async function toSmallJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    for (const [side, q] of MAX_SIDE) {
      const k = Math.min(1, side / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const out = c.toDataURL("image/jpeg", q);
      if (out.length <= 150000) return out;
    }
    return null;
  } finally { URL.revokeObjectURL(url); }
}
const qrUrl = (link, scale = 8) => { const q = qrcode(0, "M"); q.addData(link); q.make(); return q.createDataURL(scale, 3); };

export default function SantaHostPage() {
  const [gifts, setGifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [hunt, setHunt] = useState("Secret Santa");
  const [wish, setWish] = useState("");
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState("list");       // list | board
  const [flipped, setFlipped] = useState({});     // id -> true
  const [boards, setBoards] = useState([]);       // [{ hunt, k }] — signed keys of the public card board

  const base = typeof window !== "undefined" ? window.location.origin : "";
  const linkOf = useCallback((g) => `${base}/santa/${g.code}`, [base]);

  const load = useCallback(async () => {
    setErr("");
    try {
      const r = await noelFetch("/api/santa"); const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
      setGifts(j.gifts || []); setBoards(j.boards || []);
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function post(body) {
    const r = await noelFetch("/api/santa", { method: "POST", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
    return j;
  }
  async function pick(e) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    try { const out = await toSmallJpeg(f); if (!out) { setErr("Ảnh quá nặng, chọn ảnh khác."); return; } setPhoto(out); setErr(""); } catch { setErr("Không đọc được ảnh."); }
  }
  async function add(e) {
    e.preventDefault();
    if (busy) return;
    if (!wish.trim()) { setErr("Hãy nhập lời ước."); return; }
    setBusy(true); setErr("");
    try { await post({ action: "create", wish, photo: photo || null, hunt }); setWish(""); setPhoto(""); await load(); } catch (e2) { setErr(e2.message); }
    setBusy(false);
  }
  async function act(body, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return;
    try { await post(body); await load(); } catch (e) { setErr(e.message); }
  }
  function download(g, i) {
    const a = document.createElement("a"); a.href = qrUrl(linkOf(g), 14); a.download = `santa-${String(i + 1).padStart(2, "0")}-qr.png`; a.click();
  }

  const found = gifts.filter((g) => g.foundAt).length;
  const allFlipped = gifts.length > 0 && gifts.every((g) => flipped[g.id]);
  const inp = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 8, border: "1px solid var(--border, #ccc)", background: "var(--surface, #fff)", color: "inherit", fontSize: 14 };
  const btn = (on) => ({ padding: "7px 12px", borderRadius: 8, border: "1px solid var(--border, #ccc)", background: on ? RED : "transparent", color: on ? "#fff" : "inherit", fontWeight: 700, cursor: "pointer", fontSize: 13 });

  const qrs = useMemo(() => Object.fromEntries(gifts.map((g) => [g.id, qrUrl(linkOf(g))])), [gifts, linkOf]);

  return (
    <AppShell>
      <div style={{ maxWidth: 980, margin: "0 auto", padding: "8px 4px 40px" }}>
        <h2 style={{ margin: "4px 0 2px" }}>🎅 Secret Santa — săn quà</h2>
        <p style={{ margin: "0 0 14px", color: "var(--text-faint, #777)", fontSize: 13 }}>
          Mỗi món quà gồm ảnh gợi ý và lời ước. Hệ thống tạo một mã QR; ai quét sẽ thấy ảnh và lời ước, rồi đi tìm món quà. Bấm &ldquo;Mình đã tìm thấy&rdquo; trên trang quét để đánh dấu.
        </p>

        <form onSubmit={add} style={{ border: "1px solid var(--border, #ccc)", borderRadius: 12, padding: 14, marginBottom: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Tên cuộc chơi (để đếm tiến độ)</label>
              <input style={inp} value={hunt} maxLength={80} onChange={(e) => setHunt(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Lời ước của món quà</label>
              <textarea style={{ ...inp, minHeight: 70 }} value={wish} maxLength={600} onChange={(e) => setWish(e.target.value)} placeholder="vd: Mình ước có thứ giúp buổi sáng bớt uể oải…" />
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <label style={{ ...btn(false), display: "inline-block" }}>
                {photo ? "Đổi ảnh" : "Chọn ảnh món quà"}
                <input type="file" accept="image/*" onChange={pick} style={{ display: "none" }} />
              </label>
              {photo && (<><img src={photo} alt="Xem trước" style={{ height: 64, borderRadius: 8 }} /><button type="button" style={btn(false)} onClick={() => setPhoto("")}>Bỏ ảnh</button></>)}
              <button type="submit" disabled={busy} style={{ ...btn(true), marginLeft: "auto", opacity: busy ? 0.7 : 1 }}>{busy ? "Đang lưu…" : "+ Thêm món quà"}</button>
            </div>
          </div>
          {err && <div style={{ color: "#d13b3b", fontSize: 13, marginTop: 8 }}>{err}</div>}
        </form>

        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
          <button type="button" style={btn(view === "list")} onClick={() => setView("list")}>Danh sách</button>
          <button type="button" style={btn(view === "board")} onClick={() => setView("board")}>Bàn thẻ</button>
          {view === "board" && gifts.length > 0 && <button type="button" style={btn(false)} onClick={() => setFlipped(allFlipped ? {} : Object.fromEntries(gifts.map((g) => [g.id, true])))}>{allFlipped ? "Úp tất cả" : "Lật tất cả"}</button>}
          {boards.map((b) => (
            <span key={b.k} style={{ display: "inline-flex", gap: 4 }}>
              <a href={`/santa/board?k=${encodeURIComponent(b.k)}`} target="_blank" rel="noreferrer" style={{ ...btn(false), textDecoration: "none" }}>Mở bàn thẻ{b.hunt ? ` “${b.hunt}”` : ""} ↗</a>
              <button type="button" style={btn(false)} onClick={() => navigator.clipboard?.writeText(`${base}/santa/board?k=${encodeURIComponent(b.k)}`)}>Chép link bàn thẻ</button>
            </span>
          ))}
          <span style={{ marginLeft: "auto", fontSize: 13, color: "var(--text-faint, #777)" }}>{gifts.length} món · đã tìm {found}</span>
        </div>

        {loading && <p style={{ color: "#888" }}>Đang tải…</p>}
        {!loading && gifts.length === 0 && !err && <p style={{ color: "#888" }}>Chưa có món quà nào. Thêm món đầu tiên ở trên.</p>}

        {view === "list" && (
          <div style={{ display: "grid", gap: 10 }}>
            {gifts.map((g, i) => (
              <div key={g.id} style={{ display: "flex", gap: 12, border: "1px solid var(--border, #ccc)", borderRadius: 12, padding: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
                {g.photoUrl ? <img src={g.photoUrl} alt={`Quà ${i + 1}`} style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 8 }} /> : <div style={{ width: 96, height: 96, borderRadius: 8, background: "#eee", display: "grid", placeItems: "center", color: "#999", fontSize: 12 }}>Không ảnh</div>}
                <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                  <div style={{ fontWeight: 800 }}>#{i + 1}{g.hunt ? ` · ${g.hunt}` : ""} {g.foundAt && <span style={{ color: GREEN, fontSize: 12 }}>✔ đã tìm{g.foundBy ? ` (${g.foundBy})` : ""}</span>}</div>
                  <div style={{ whiteSpace: "pre-wrap", fontSize: 14, margin: "2px 0 6px" }}>{g.wish}</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button type="button" style={btn(false)} onClick={() => download(g, i)}>Tải QR</button>
                    <button type="button" style={btn(false)} onClick={() => navigator.clipboard?.writeText(linkOf(g))}>Chép link</button>
                    <button type="button" style={btn(false)} onClick={() => { const w = window.prompt("Sửa lời ước", g.wish); if (w && w.trim()) act({ action: "update", id: g.id, wish: w }); }}>Sửa lời ước</button>
                    {g.foundAt && <button type="button" style={btn(false)} onClick={() => act({ action: "reset", id: g.id })}>Bỏ đánh dấu đã tìm</button>}
                    <button type="button" style={{ ...btn(false), color: "#d13b3b" }} onClick={() => act({ action: "delete", id: g.id }, "Xoá món quà này? Mã QR đã in sẽ không còn dùng được và không khôi phục được.")}>Xoá</button>
                  </div>
                </div>
                <img src={qrs[g.id]} alt={`QR ${i + 1}`} style={{ width: 96, height: 96, imageRendering: "pixelated" }} />
              </div>
            ))}
          </div>
        )}

        {view === "board" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 14 }}>
            {gifts.map((g, i) => {
              const up = !!flipped[g.id];
              return (
                <div key={g.id} onClick={() => setFlipped((o) => ({ ...o, [g.id]: !o[g.id] }))} style={{ perspective: 800, cursor: "pointer" }}>
                  <div style={{ position: "relative", paddingTop: "136%", transformStyle: "preserve-3d", transition: "transform .55s", transform: up ? "rotateY(180deg)" : "none" }}>
                    <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", borderRadius: 14, background: `repeating-linear-gradient(45deg,${RED},${RED} 10px,#a93226 10px,#a93226 20px)`, border: "3px solid #fff", boxShadow: "0 4px 14px rgba(0,0,0,.25)", display: "grid", placeItems: "center", color: "#fff", fontSize: 34 }}>
                      <div style={{ textAlign: "center" }}>🎁<div style={{ fontSize: 13, fontWeight: 800, marginTop: 4 }}>#{i + 1}</div></div>
                    </div>
                    <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateY(180deg)", borderRadius: 14, background: "#fff", border: "3px solid " + (g.foundAt ? GREEN : "#fff"), boxShadow: "0 4px 14px rgba(0,0,0,.25)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 8, color: "#222" }}>
                      <img src={qrs[g.id]} alt={`QR ${i + 1}`} style={{ width: "88%", imageRendering: "pixelated" }} />
                      <div style={{ fontSize: 12, fontWeight: 800, marginTop: 4 }}>#{i + 1} {g.foundAt ? "✔" : ""}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
