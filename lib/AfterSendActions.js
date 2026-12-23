"use client";
// Round 874 (demo) — the last screen after a form was sent: fix the form that was just sent (its code is filled in for you), or send a new request.
// The latest code is remembered in this browser only (localStorage, best effort) so the "Tôi có mã" box on /VIEENTforartistsdemo can offer it too.
import { useEffect, useState } from "react";
import qrcode from "./vendor/qrcode-generator";
import { L } from "./i18n";

const KEY = "vfa_last_sent_demo";
export function saveLastSent(code) { try { if (code) localStorage.setItem(KEY, JSON.stringify({ code: String(code), at: Date.now() })); } catch (e) { /* private mode: fine */ } }
export function getLastSent() { try { const j = JSON.parse(localStorage.getItem(KEY) || "null"); return j && /^(RQ|PS)-/i.test(j.code || "") ? j : null; } catch (e) { return null; } }

const OR = "#e8590c";
export default function AfterSendActions({ code, hub = "/VIEENTforartistsdemo" }) {
  useEffect(() => { saveLastSent(code); }, [code]);
  const btn = (primary) => ({ flex: "1 1 220px", display: "block", textAlign: "center", boxSizing: "border-box", padding: "13px 14px", borderRadius: 12, fontWeight: 800, fontSize: 16, textDecoration: "none", fontFamily: "inherit", border: `2px solid ${OR}`, background: primary ? OR : "#fff", color: primary ? "#fff" : OR });
  return (
    <div style={{ marginTop: 16, textAlign: "left" }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {code && <a href={`${hub}?code=${encodeURIComponent(code)}`} style={btn(true)} title={L("Mở lại phiếu vừa gửi để sửa. Đang dùng phiếu bạn gửi gần nhất; muốn sửa phiếu khác, đổi mã trong ô “Tôi có mã”.")}>{L("✎ Sửa phiếu vừa gửi")}</a>}
        <a href={hub} style={btn(false)}>{L("+ Gửi yêu cầu mới")}</a>
      </div>
      {code && <p style={{ fontSize: 12.5, color: "#777", margin: "8px 0 0" }}>{L("ⓘ Nút “Sửa” dùng mã {0} — phiếu bạn vừa gửi (gần nhất). Muốn sửa phiếu khác, mở “Tôi có mã” ở trang đầu và đổi mã.", code)}</p>}
    </div>
  );
}

// Round 878 — a QR code (+ link) that opens the tracking page for ONE form without typing the e-mail. `k` is signed by the server (lib/trackKey.js).
export function TrackQR({ code, k }) {
  const [img, setImg] = useState(""); const [url, setUrl] = useState("");
  useEffect(() => {
    try { const u = `${window.location.origin}/tracuudemo?code=${encodeURIComponent(code)}&k=${encodeURIComponent(k)}`; const qr = qrcode(0, "M"); qr.addData(u); qr.make(); setUrl(u); setImg(qr.createDataURL(5, 8)); } catch (e) { /* no QR: the link below still works */ }
  }, [code, k]);
  if (!code || !k) return null;
  return (
    <div style={{ marginTop: 14, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", textAlign: "left", border: "1px solid #eee", borderRadius: 12, padding: "12px 14px" }}>
      {img && <img src={img} alt="QR" width={110} height={110} style={{ flex: "none", imageRendering: "pixelated" }} />}
      <div style={{ flex: "1 1 220px", minWidth: 0 }}>
        <b>{L("Theo dõi tình trạng bằng điện thoại")}</b>
        <p style={{ fontSize: 13, color: "#666", margin: "4px 0 6px" }}>{L("Quét mã QR để xem tình trạng phiếu {0} — không cần nhập email. Link này cũng có trong email xác nhận.", code)}</p>
        {url && <a href={url} style={{ color: OR, fontWeight: 800, fontSize: 14 }}>{L("Mở trang tra cứu →")}</a>}
      </div>
    </div>
  );
}
