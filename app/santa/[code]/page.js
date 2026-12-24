"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

// Round 882 — PUBLIC player page of the Secret Santa hunt: scan a gift's QR -> its picture + wish -> hunt for it -> "found!".
const RED = "#c0392b", GREEN = "#1f7a4d";

export default function SantaGiftPage() {
  const { code } = useParams();
  const [g, setG] = useState(null);
  const [err, setErr] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/santa-public?code=${encodeURIComponent(code || "")}`, { cache: "no-store" })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!alive) return; if (r.ok) setG(j); else setErr(j.error || "Không mở được."); })
      .catch(() => alive && setErr("Không mở được. Thử lại nhé."));
    return () => { alive = false; };
  }, [code]);

  async function found() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch("/api/santa-public", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, name }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) setG(j); else setErr(j.error || "Chưa ghi nhận được.");
    } catch { setErr("Chưa ghi nhận được. Thử lại nhé."); }
    setBusy(false);
  }

  const wrap = { minHeight: "100vh", background: "linear-gradient(180deg,#fff7f0,#f3fbf5)", display: "flex", justifyContent: "center", padding: "22px 14px", fontFamily: "system-ui,-apple-system,Segoe UI,Roboto,sans-serif", color: "#2a2a2a" };
  const card = { width: "100%", maxWidth: 460, background: "#fff", borderRadius: 18, boxShadow: "0 8px 28px rgba(0,0,0,.10)", padding: 18, alignSelf: "flex-start" };

  return (
    <div style={wrap}>
      <div style={card}>
        <div style={{ textAlign: "center", fontWeight: 800, fontSize: 13, letterSpacing: 1.5, color: RED }}>🎅 SECRET SANTA · VIEENT</div>
        {err && !g && <p style={{ textAlign: "center", color: "#b3261e", margin: "28px 0" }}>{err}</p>}
        {!g && !err && <p style={{ textAlign: "center", color: "#888", margin: "28px 0" }}>Đang mở món quà…</p>}
        {g && (
          <>
            {g.photoUrl && (
              <img src={g.photoUrl} alt="Gợi ý món quà" style={{ width: "100%", borderRadius: 12, marginTop: 14, display: "block", maxHeight: 420, objectFit: "cover", background: "#eee" }} />
            )}
            <div style={{ marginTop: 14, fontSize: 12, fontWeight: 800, color: GREEN, textTransform: "uppercase", letterSpacing: 1 }}>Lời ước</div>
            <p style={{ fontSize: 19, lineHeight: 1.45, margin: "4px 0 0", fontWeight: 600, whiteSpace: "pre-wrap" }}>{g.wish}</p>
            <p style={{ color: "#777", fontSize: 13, margin: "14px 0 0" }}>Hãy đi tìm món quà khớp với ảnh và lời ước này. Tìm được rồi thì bấm nút bên dưới nhé.</p>
            {g.found ? (
              <div style={{ marginTop: 14, background: "#e8f6ee", border: `1px solid ${GREEN}`, borderRadius: 12, padding: "12px 14px", color: GREEN, fontWeight: 700, textAlign: "center" }}>
                🎁 Món quà này đã được tìm thấy{g.foundBy ? ` bởi ${g.foundBy}` : ""}!
              </div>
            ) : (
              <div style={{ marginTop: 14 }}>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Tên bạn (không bắt buộc)" style={{ width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 10, border: "1px solid #d8d8d8", fontSize: 15 }} />
                <button type="button" onClick={found} disabled={busy} style={{ marginTop: 10, width: "100%", padding: "13px 14px", borderRadius: 12, border: "none", background: RED, color: "#fff", fontWeight: 800, fontSize: 16, cursor: "pointer", opacity: busy ? 0.7 : 1 }}>
                  {busy ? "Đang ghi nhận…" : "🎁 Mình đã tìm thấy!"}
                </button>
              </div>
            )}
            {err && <p style={{ color: "#b3261e", fontSize: 13, margin: "10px 0 0" }}>{err}</p>}
            {g.progress && g.progress.total > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>{g.progress.hunt ? `${g.progress.hunt} · ` : ""}Đã tìm {g.progress.found}/{g.progress.total} món quà</div>
                <div style={{ height: 8, borderRadius: 8, background: "#eee", overflow: "hidden" }}><div style={{ width: `${Math.round((g.progress.found / g.progress.total) * 100)}%`, height: "100%", background: GREEN }} /></div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
