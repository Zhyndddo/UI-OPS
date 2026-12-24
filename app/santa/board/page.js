"use client";

import { useEffect, useRef, useState } from "react";
import qrcode from "../../../lib/vendor/qrcode-generator";

// Round 883 — PUBLIC card board of the Secret Santa hunt: every gift is a face-down invitation card.
// Click a card -> it flips and shows its QR code (links to /santa/<code>). "Không quét được? Xem ảnh" opens the picture + wish right here.
const GOLD = "#f3d58a", RED = "#8e1b12";
const qrUrl = (link) => { const q = qrcode(0, "M"); q.addData(link); q.make(); return q.createDataURL(7, 3); };

export default function SantaBoardPage() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [flipped, setFlipped] = useState({});
  const [open, setOpen] = useState(null);      // { n, code, loading, gift, err }
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const key = useRef("");

  async function load() {
    try {
      const r = await fetch(`/api/santa-public?board=${encodeURIComponent(key.current)}`, { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (r.ok) setData(j); else setErr(j.error || "Không mở được bàn thẻ.");
    } catch { setErr("Không mở được bàn thẻ. Thử lại nhé."); }
  }
  useEffect(() => {
    try { key.current = new URLSearchParams(window.location.search).get("k") || ""; } catch { key.current = ""; }
    if (!key.current) { setErr("Link bàn thẻ không hợp lệ."); return; }
    load();
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  async function showPhoto(c) {
    setOpen({ n: c.n, code: c.code, loading: true }); setName("");
    try {
      const r = await fetch(`/api/santa-public?code=${encodeURIComponent(c.code)}`, { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      setOpen((o) => (o && o.code === c.code ? (r.ok ? { ...o, loading: false, gift: j } : { ...o, loading: false, err: j.error || "Không mở được." }) : o));
    } catch { setOpen((o) => (o ? { ...o, loading: false, err: "Không mở được. Thử lại nhé." } : o)); }
  }
  async function found() {
    if (!open || busy) return;
    setBusy(true);
    try {
      const r = await fetch("/api/santa-public", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: open.code, name }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { setOpen((o) => ({ ...o, gift: j })); load(); } else setOpen((o) => ({ ...o, err: j.error || "Chưa ghi nhận được." }));
    } catch { setOpen((o) => ({ ...o, err: "Chưa ghi nhận được." })); }
    setBusy(false);
  }

  const gifts = data?.gifts || [];
  const foundN = gifts.filter((g) => g.found).length;
  const allUp = gifts.length > 0 && gifts.every((g) => flipped[g.code]);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const face = { position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", borderRadius: 14, overflow: "hidden" };

  return (
    <div style={{ minHeight: "100vh", background: `radial-gradient(circle at 50% -10%,#b3261e,${RED} 55%,#5e0f09)`, color: "#fff", fontFamily: "system-ui,-apple-system,Segoe UI,Roboto,sans-serif", padding: "20px 14px 40px" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 14 }}>
          <div style={{ fontFamily: "Georgia,serif", fontSize: 28, fontWeight: 700, color: GOLD, letterSpacing: 1 }}>Secret Santa{data?.hunt ? ` · ${data.hunt}` : ""}</div>
          <div style={{ fontSize: 14, opacity: 0.9, marginTop: 4 }}>Chọn một lá thư, bấm để lật và quét mã QR. Không quét được thì bấm “Xem ảnh”.</div>
          {gifts.length > 0 && <div style={{ fontSize: 13, marginTop: 6, color: GOLD }}>Đã tìm {foundN}/{gifts.length} món quà</div>}
          {gifts.length > 0 && <button type="button" onClick={() => setFlipped(allUp ? {} : Object.fromEntries(gifts.map((g) => [g.code, true])))} style={{ marginTop: 8, padding: "6px 14px", borderRadius: 999, border: `1px solid ${GOLD}`, background: "transparent", color: GOLD, fontWeight: 700, cursor: "pointer" }}>{allUp ? "Úp tất cả" : "Lật tất cả"}</button>}
        </div>
        {err && <p style={{ textAlign: "center", color: "#ffd2cd" }}>{err}</p>}
        {!data && !err && <p style={{ textAlign: "center", opacity: 0.8 }}>Đang mở bàn thẻ…</p>}
        {data && gifts.length === 0 && <p style={{ textAlign: "center", opacity: 0.8 }}>Chưa có món quà nào trong cuộc chơi này.</p>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 16 }}>
          {gifts.map((g) => {
            const up = !!flipped[g.code];
            return (
              <div key={g.code} style={{ perspective: 900 }}>
                <div onClick={() => setFlipped((o) => ({ ...o, [g.code]: !o[g.code] }))} style={{ position: "relative", paddingTop: "150%", cursor: "pointer", transformStyle: "preserve-3d", transition: "transform .6s", transform: up ? "rotateY(180deg)" : "none" }}>
                  <div style={{ ...face, backgroundImage: "url(/santa/hoho.jpg)", backgroundSize: "cover", backgroundPosition: "center", boxShadow: "0 6px 18px rgba(0,0,0,.45)", border: `2px solid ${GOLD}` }}>
                    <div style={{ position: "absolute", left: 8, bottom: 8, background: "rgba(90,12,8,.82)", color: GOLD, borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 800 }}>#{g.n}{g.found ? " ✔" : ""}</div>
                  </div>
                  <div style={{ ...face, transform: "rotateY(180deg)", background: "#fff8e6", border: `3px solid ${g.found ? "#1f7a4d" : GOLD}`, color: "#3a1410", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 8, boxShadow: "0 6px 18px rgba(0,0,0,.45)" }}>
                    <img src={qrUrl(`${origin}/santa/${g.code}`)} alt={`QR quà ${g.n}`} style={{ width: "86%", imageRendering: "pixelated" }} />
                    <div style={{ fontSize: 12, fontWeight: 800, marginTop: 4 }}>Quà #{g.n}{g.found ? " ✔ đã tìm" : ""}</div>
                    <button type="button" onClick={(e) => { e.stopPropagation(); showPhoto(g); }} style={{ marginTop: 6, padding: "6px 10px", borderRadius: 8, border: "none", background: RED, color: "#fff", fontWeight: 800, fontSize: 12, cursor: "pointer" }}>Không quét được? Xem ảnh</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {open && (
        <div onClick={() => setOpen(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14, zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 440, maxHeight: "92vh", overflowY: "auto", background: "#fff8e6", color: "#3a1410", borderRadius: 16, padding: 16, border: `3px solid ${GOLD}` }}>
            <div style={{ fontWeight: 800, color: RED }}>Quà #{open.n}</div>
            {open.loading && <p>Đang mở…</p>}
            {open.err && <p style={{ color: "#b3261e" }}>{open.err}</p>}
            {open.gift && (
              <>
                {open.gift.photoUrl && <img src={open.gift.photoUrl} alt="Gợi ý món quà" style={{ width: "100%", borderRadius: 10, marginTop: 8, maxHeight: 360, objectFit: "cover" }} />}
                <p style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.45, margin: "10px 0 0", whiteSpace: "pre-wrap" }}>{open.gift.wish}</p>
                {open.gift.found ? (
                  <div style={{ marginTop: 12, background: "#e8f6ee", border: "1px solid #1f7a4d", borderRadius: 10, padding: 10, color: "#1f7a4d", fontWeight: 700, textAlign: "center" }}>🎁 Đã được tìm thấy{open.gift.foundBy ? ` bởi ${open.gift.foundBy}` : ""}!</div>
                ) : (
                  <div style={{ marginTop: 12 }}>
                    <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Tên bạn (không bắt buộc)" style={{ width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, border: "1px solid #d8c9a0", fontSize: 15 }} />
                    <button type="button" onClick={found} disabled={busy} style={{ marginTop: 8, width: "100%", padding: 12, borderRadius: 10, border: "none", background: RED, color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer", opacity: busy ? 0.7 : 1 }}>{busy ? "Đang ghi nhận…" : "🎁 Mình đã tìm thấy!"}</button>
                  </div>
                )}
              </>
            )}
            <button type="button" onClick={() => setOpen(null)} style={{ marginTop: 12, width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d8c9a0", background: "transparent", cursor: "pointer", fontWeight: 700 }}>Đóng</button>
          </div>
        </div>
      )}
    </div>
  );
}
