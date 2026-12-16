"use client";

import { useEffect, useState } from "react";

// Round 833 — where a failed LabelMaster sign-in lands. The old landing page was "/", which forwards to /releases and drops the ?why=… text, so the reason was never shown.
export default function LbmResultPage() {
  const [why, setWhy] = useState("");
  const [kind, setKind] = useState("error");
  useEffect(() => {
    try { const q = new URLSearchParams(window.location.search); setKind(q.get("lbm") === "denied" ? "denied" : "error"); setWhy(q.get("why") || ""); } catch { /* ignore */ }
  }, []);
  return (
    <div style={{ maxWidth: 560, margin: "60px auto", padding: "0 16px", color: "var(--text)" }}>
      <h2 style={{ margin: "0 0 8px" }}>Kết nối LabelMaster chưa xong</h2>
      <div style={{ background: "var(--error-bg)", color: "var(--error-fg)", padding: "10px 14px", borderRadius: 8, fontSize: 14, marginBottom: 14 }}>
        {kind === "denied" ? "Bạn đã từ chối (hoặc đóng) màn hình đăng nhập LabelMaster." : (why || "Không rõ lý do.")}
      </div>
      <div style={{ fontSize: 13, color: "var(--text-faint)", marginBottom: 14 }}>
        Mở lại sản phẩm đang làm, vào tab URL, thẻ LabelMaster rồi bấm ② Kết nối một lần và hoàn tất ngay (đừng để màn hình đăng nhập quá 15 phút). Nếu vẫn lỗi, gửi dòng lý do ở trên cho người làm app.
      </div>
      <button type="button" onClick={() => { if (window.history.length > 1) window.history.go(-2); else window.location.href = "/releases"; }} style={{ padding: "9px 16px", fontWeight: 800, borderRadius: 8, border: "none", background: "#ff7a1a", color: "#fff", cursor: "pointer" }}>← Quay lại trang trước</button>{" "}
      <a href="/releases" style={{ fontSize: 13 }}>Về Dashboard</a>
    </div>
  );
}
