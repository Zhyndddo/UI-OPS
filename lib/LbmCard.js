"use client";
// Round 797 — release page → URL tab: "LabelMaster (LBM)". Each person connects THEIR OWN LBM connection first; without it the card can't do anything.
// Shows: link to the LBM product (UPC / title match, confirmed by a person), LBM status + per-store delivery states, cover and an audio player (read-only).
import { Fragment, useCallback, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

const STATE_LABEL = { Draft: "Nháp", ReadyToReview: "Chờ duyệt", ReadyToPublish: "Sẵn sàng phát hành", Published: "Đã phát hành", Takedown: "Đã gỡ", Archived: "Lưu trữ", RequestForChanges: "Cần sửa", Import: "Import", Duplicated: "Bản sao" };
const DEL_COLOR = (s) => (/Completed/.test(s) ? "#2f9e44" : /Failed/.test(s) ? "#e03131" : "#f08c00");
const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }); } catch { return ""; } };
const mmss = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.round((s || 0) % 60)).padStart(2, "0")}`;
const box = { border: "1px solid var(--border, #444)", borderRadius: 12, padding: "14px 16px", margin: "0 0 24px" };
const btn = { padding: "8px 14px", borderRadius: 10, border: "1px solid var(--border, #555)", background: "transparent", color: "inherit", cursor: "pointer", fontSize: 13 };
const btnMain = { ...btn, border: "none", background: "var(--accent, #E8590C)", color: "#fff", fontWeight: 600 };


const ST = { ok: ["✓", "#2f9e44"], default: ["•", "#868e96"], missing: ["✗", "#e03131"] };
function DraftPreview({ pv }) {
  const { draft, resolved } = pv;
  const art = new Map((resolved?.artists || []).map((a) => [a.name, a]));
  return (
    <div style={{ marginTop: 10, fontSize: 13 }}>
      <div style={{ fontWeight: 600, color: draft.ready && !resolved?.problems?.length ? "#2f9e44" : "#e03131", marginBottom: 6 }}>
        {draft.ready ? (resolved?.problems?.length ? "Đủ dữ liệu từ app, nhưng cần xử lý trên LBM:" : "Đủ dữ liệu để tạo bản nháp trên LBM.") : "Chưa đủ dữ liệu để tạo trên LBM:"}
      </div>
      {draft.errors.map((e, i) => <div key={i} style={{ color: "#e03131" }}>✗ {e}</div>)}
      {(resolved?.problems || []).map((e, i) => <div key={"p" + i} style={{ color: "#e03131" }}>✗ {e}</div>)}
      {!resolved && <div style={{ color: "var(--text-faint)", marginTop: 4 }}>Kết nối LabelMaster để kiểm tra thêm label, thể loại và nghệ sĩ có sẵn trên LBM.</div>}
      <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", gap: "4px 12px", marginTop: 8, alignItems: "start" }}>
        {draft.rows.map((r, i) => (<Fragment key={i}>
          <div style={{ color: "var(--text-faint)" }}>{r.field}</div>
          <div style={{ wordBreak: "break-word" }}><span style={{ color: ST[r.status][1] }}>{ST[r.status][0]}</span> {r.value || <i style={{ color: "var(--text-faint)" }}>trống</i>}</div>
          <div style={{ color: "var(--text-faint)", fontSize: 11 }}>{r.src}</div>
        </Fragment>))}
      </div>
      {resolved && resolved.artists.length > 0 && <div style={{ marginTop: 8, fontSize: 12, color: "var(--text-faint)" }}>Nghệ sĩ trên LBM: {resolved.artists.map((a) => `${a.name} ${a.exists ? "(đã có)" : "(sẽ tạo mới)"}`).join(" · ")}</div>}
      <details style={{ marginTop: 8 }}><summary style={{ cursor: "pointer", color: "var(--text-faint)" }}>Ghi chú sẽ ghi vào LBM</summary><pre style={{ whiteSpace: "pre-wrap", margin: "6px 0 0", fontFamily: "inherit", fontSize: 12 }}>{draft.product.notes}</pre></details>
      {draft.warnings.length > 0 && <div style={{ marginTop: 8, fontSize: 12, color: "var(--text-faint)" }}>{draft.warnings.map((w, i) => <div key={i}>⚠ {w}</div>)}</div>}
    </div>
  );
}

export default function LbmCard({ styles, releaseId, onPatch }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const [cands, setCands] = useState(null);
  const [pv, setPv] = useState(null);
  const [done, setDone] = useState(null);

  const call = useCallback(async (method, path, body) => {
    const { data } = await supabase.auth.getSession();
    const res = await fetch(path, { method, headers: { Authorization: `Bearer ${data?.session?.access_token || ""}`, ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { ok: res.ok, j: await res.json().catch(() => ({})) };
  }, []);
  const load = useCallback(async () => {
    const { ok, j } = await call("GET", `/api/lbm/release?release_id=${encodeURIComponent(releaseId)}`);
    if (!ok) { setErr(j.error || "Không tải được."); return; }
    setErr(""); setD(j);
  }, [call, releaseId]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { // result of the browser sign-in ( ?lbm=ok | error | denied )
    try { const q = new URLSearchParams(window.location.search); const r = q.get("lbm"); if (r === "error") setErr(q.get("why") || "Kết nối LabelMaster không thành công."); else if (r === "denied") setErr("Bạn đã từ chối kết nối LabelMaster."); } catch { /* ignore */ }
  }, []);

  const connect = async () => {
    setBusy(true); setErr("");
    const { ok, j } = await call("POST", "/api/lbm/connect", { mcp_url: url.trim(), return_to: `${window.location.pathname}` });
    if (ok && j.url) { window.location.href = j.url; return; }
    setErr(j.error || "Không kết nối được."); setBusy(false);
  };
  const search = async () => { setBusy(true); setErr(""); const { ok, j } = await call("POST", "/api/lbm/release", { action: "search", release_id: releaseId }); setBusy(false); if (!ok) { setErr(j.error || "Không tìm được."); if (j.code === "auth_expired") load(); return; } setCands(j); };
  const preview = async () => { setBusy(true); setErr(""); const { ok, j } = await call("POST", "/api/lbm/release", { action: "preview", release_id: releaseId }); setBusy(false); if (!ok) { setErr(j.error || "Không tạo được bản xem trước."); return; } setPv(j); };
  const create = async () => {
    const dr = pv?.draft, rs = pv?.resolved;
    const news = (rs?.artists || []).filter((a) => !a.exists).map((a) => a.name);
    const msg = `Tạo BẢN NHÁP trên LabelMaster?\n\n• Sản phẩm: ${dr.product.title} — ${dr.contributors.filter((c) => c.role === "MainArtist").map((c) => c.name).join(", ")}\n• Label: ${rs.label.name}\n• Nghệ sĩ tạo mới: ${news.length ? news.join(", ") : "không"}\n• Điền metadata, credits, smartlink và ghi chú.\n\nKhông upload audio/ảnh bìa, không gửi duyệt, không giao nhận. Hành động này ghi lên LBM bằng tài khoản của bạn.`;
    if (!window.confirm(msg)) return;
    setBusy(true); setErr("");
    const { ok, j } = await call("POST", "/api/lbm/release", { action: "create", release_id: releaseId });
    setBusy(false);
    if (!ok) { setErr(j.error || "Không tạo được."); if (j.partial) load(); return; }
    setPv(null); setDone(j); if (j.release_patch && onPatch) onPatch(j.release_patch); load();
  };
  const link = async (id) => { setBusy(true); setErr(""); const { ok, j } = await call("POST", "/api/lbm/release", { action: "link", release_id: releaseId, product_id: id }); setBusy(false); if (!ok) { setErr(j.error || "Không liên kết được."); return; } setCands(null); if (j.release_patch && onPatch) onPatch(j.release_patch); load(); };
  const unlink = async () => { if (!window.confirm("Bỏ liên kết sản phẩm này với LabelMaster? (Không xoá gì trên LabelMaster.)")) return; setBusy(true); await call("POST", "/api/lbm/release", { action: "unlink", release_id: releaseId }); setBusy(false); load(); };
  const disconnect = async () => { if (!window.confirm("Ngắt kết nối LabelMaster của bạn khỏi app? Link kết nối và đăng nhập của bạn sẽ bị xoá.")) return; setBusy(true); await call("DELETE", "/api/lbm"); setBusy(false); load(); };

  if (!d) return err ? <div style={box}><div style={{ fontSize: 13, color: "#e03131" }}>{err}</div></div> : null;
  const p = d.product, cached = d.cached;
  return (
    <div style={box}>
      <div className={styles?.subheading} style={{ marginTop: 0 }}>LabelMaster (LBM)</div>
      {err && <div style={{ fontSize: 13, color: "#e03131", marginBottom: 8 }}>{err}</div>}
      {done && <div style={{ fontSize: 13, marginBottom: 10, padding: "8px 10px", borderRadius: 8, border: "1px solid #2f9e44" }}>
        <b>Đã tạo bản nháp trên LabelMaster.</b> <a href={done.url} target="_blank" rel="noreferrer">Mở ↗</a>
        <div style={{ color: "var(--text-faint)", marginTop: 4 }}>{(done.log || []).map((x, i) => <div key={i}>✓ {x}</div>)}</div>
        {done.validation && <details style={{ marginTop: 4 }}><summary style={{ cursor: "pointer" }}>Kiểm tra của LBM (còn thiếu gì)</summary><pre style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{done.validation}</pre></details>}
        <div style={{ marginTop: 4 }}>Còn lại: upload audio và ảnh bìa trên LBM, rồi gửi duyệt.</div>
      </div>}

      {!d.configured && <div style={{ fontSize: 13, color: "var(--text-faint)" }}>Chưa cấu hình khoá bảo mật (LBM_TOKEN_KEY) trên server — chưa kết nối được LabelMaster.</div>}

      {!d.connected && d.configured && (
        <div>
          {d.expired && <div style={{ fontSize: 13, color: "#f08c00", marginBottom: 6 }}>Phiên đăng nhập LabelMaster của bạn đã hết hạn — hãy kết nối lại.</div>}
          {cached && <div style={{ fontSize: 13, marginBottom: 8 }}>Đã liên kết: <a href={cached.url} target="_blank" rel="noreferrer">mở trên LBM</a>{cached.status ? ` · ${STATE_LABEL[cached.status] || cached.status}` : ""}{cached.deliveries ? ` · ${cached.deliveries.done}/${cached.deliveries.total} store xong` : ""}{cached.checked_at ? ` (cập nhật ${fmtDate(cached.checked_at)})` : ""}</div>}
          <div style={{ fontSize: 13, color: "var(--text-faint)", marginBottom: 8 }}>Để xem trạng thái trực tiếp, nghe thử và liên kết với LBM, bạn cần kết nối tài khoản LabelMaster của <b>chính bạn</b>: trên LBM vào Settings → AI apps, tạo một kết nối rồi dán link vào đây, sau đó đăng nhập LBM trong trang sẽ mở ra. App chỉ hành động khi bạn đã kết nối.</div>
          <div style={{ marginBottom: 8 }}><a href="https://vieent.labelmaster.app/settings/ai-apps" target="_blank" rel="noreferrer" style={{ ...btn, textDecoration: "none", display: "inline-block" }}>① Mở LBM để tạo kết nối ↗</a> <span style={{ fontSize: 12, color: "var(--text-faint)" }}>(dùng tài khoản LBM bạn đang đăng nhập — chỉ làm 1 lần)</span></div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input type="password" autoComplete="off" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://dsp-api.labelmaster.app/mcp/…" style={{ flex: "1 1 320px", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--border, #555)", background: "transparent", color: "inherit" }} />
            <button type="button" style={btnMain} disabled={busy || !url.trim()} onClick={connect}>② Kết nối LabelMaster</button>
          </div>
        </div>
      )}

      {d.connected && !d.linked && (
        <div>
          <div style={{ fontSize: 13, color: "var(--text-faint)", marginBottom: 8 }}>Sản phẩm này chưa được liên kết với LBM. Tìm theo UPC (nếu có) hoặc tên bài rồi xác nhận đúng bản.</div>
          <button type="button" style={btnMain} disabled={busy} onClick={search}>{busy ? "Đang tìm…" : "Tìm trên LBM"}</button>
          {cands && (cands.items.length === 0
            ? <div style={{ fontSize: 13, marginTop: 10 }}>Không thấy sản phẩm nào khớp trên LBM.</div>
            : <div style={{ marginTop: 10, display: "grid", gap: 6 }}>
                <div style={{ fontSize: 12, color: "var(--text-faint)" }}>{cands.exact ? "Khớp UPC:" : "Khớp theo tên — kiểm tra kỹ trước khi liên kết:"}</div>
                {cands.items.map((c) => (
                  <div key={c.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: 13 }}>
                    <span style={{ flex: "1 1 260px" }}><b>{c.title}</b> — {c.artist || "—"} · {STATE_LABEL[c.status] || c.status}{c.upc ? ` · UPC ${c.upc}` : ""}{c.releaseDate ? ` · ${fmtDate(c.releaseDate)}` : ""} · <a href={c.url} target="_blank" rel="noreferrer">xem</a></span>
                    <button type="button" style={btn} disabled={busy} onClick={() => link(c.id)}>Liên kết</button>
                  </div>
                ))}
              </div>)}
        </div>
      )}

      {d.connected && d.linked && (
        <div>
          {d.error && <div style={{ fontSize: 13, color: "#e03131", marginBottom: 6 }}>{d.error}</div>}
          {p ? (
            <>
              <div style={{ display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
                {p.cover ? <img src={p.cover} alt="" width={96} height={96} style={{ borderRadius: 8, objectFit: "cover" }} /> : null}
                <div style={{ flex: "1 1 260px", fontSize: 13, lineHeight: 1.6 }}>
                  <div><b>{p.title}</b> — {p.artist}</div>
                  <div>Trạng thái LBM: <b>{STATE_LABEL[p.status] || p.status}</b>{p.upc ? ` · UPC ${p.upc}` : ""}{p.releaseDate ? ` · phát hành ${fmtDate(p.releaseDate)}` : ""}</div>
                  <div>Giao nhận: <b>{p.deliveries.done}/{p.deliveries.total}</b> store xong{p.deliveries.failed ? <span style={{ color: "#e03131" }}> · {p.deliveries.failed} lỗi</span> : null}{p.deliveries.running ? ` · ${p.deliveries.running} đang chạy` : ""}{p.deliveryDate ? ` · giao lần cuối ${fmtDate(p.deliveryDate)}` : ""}</div>
                  <div><a href={p.url} target="_blank" rel="noreferrer">Mở trên LabelMaster ↗</a></div>
                </div>
              </div>
              {p.deliveries.rows.length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                  {p.deliveries.rows.map((r, i) => <span key={i} title={`${r.state}${r.retries ? ` · thử lại ${r.retries} lần` : ""}${r.date ? ` · ${fmtDate(r.date)}` : ""}`} style={{ fontSize: 11, padding: "2px 8px", borderRadius: 999, border: `1px solid ${DEL_COLOR(r.state)}`, color: DEL_COLOR(r.state) }}>{r.provider}{r.takedown ? " (gỡ)" : ""}</span>)}
                </div>
              )}
              {p.tracks.map((t) => t.audioUrl ? (
                <div key={t.id} style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 4 }}>{t.order ? `${t.order}. ` : ""}{t.title} · {mmss(t.seconds)} · {t.audioType}{t.sizeMb ? ` ${Math.round(t.sizeMb)} MB` : ""}</div>
                  <audio controls preload="none" src={t.audioUrl} style={{ width: "100%", maxWidth: 520 }} />
                </div>
              ) : null)}
            </>
          ) : <div style={{ fontSize: 13 }}>Đang tải từ LBM…</div>}
          <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" style={btn} disabled={busy} onClick={load}>↻ Làm mới</button>
            <button type="button" style={btn} disabled={busy} onClick={unlink}>Bỏ liên kết</button>
          </div>
        </div>
      )}


      {!d.linked && d.configured !== undefined && (
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px dashed var(--border, #555)" }}>
          <div style={{ fontSize: 13, color: "var(--text-faint)", marginBottom: 8 }}>Chưa có trên LBM? Xem trước dữ liệu sẽ được tạo (chỉ xem — chưa ghi gì lên LBM).</div>
          <button type="button" style={btn} disabled={busy} onClick={preview}>{busy ? "Đang tạo…" : "Xem trước dữ liệu tạo trên LBM"}</button>
          {pv && <DraftPreview pv={pv} />}
          {pv && d.connected && pv.draft.ready && pv.resolved?.label && (
            <div style={{ marginTop: 10 }}><button type="button" style={btnMain} disabled={busy} onClick={create}>{busy ? "Đang tạo…" : "Tạo bản nháp trên LBM"}</button></div>
          )}
        </div>
      )}
      {d.connected && <div style={{ marginTop: 10, fontSize: 12 }}><button type="button" onClick={disconnect} style={{ background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer", textDecoration: "underline", padding: 0 }}>Ngắt kết nối LabelMaster của tôi</button></div>}
    </div>
  );
}
