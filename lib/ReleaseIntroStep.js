"use client";
// Round 701 — first page of the combined form: label + release type (Single / EP / Album, with a tracklist for EP/Album) + the terms text.
import { useEffect, useState } from "react";
import { OR, OR_DK, BORDER, card, inp, Field, hintS } from "./ReleaseInfoSections";

import { L, getLang } from "./i18n";
export const RELEASE_TYPES = [{ key: "Single", label: "Single" }, { key: "EP", label: "EP" }, { key: "Album", label: "Album" }];

export const SPOTIFY_GUIDE_URL = "https://providersupport.spotify.com/article/spotify-metadata-style-guide-msg";
// Round 727 — recap of Spotify's Single / EP / Album rule (Metadata Style Guide 9.1–9.7), shown on hover over EP / Album
const typeRule = () => [
  L("Quy tắc Spotify phân loại Single / EP / Album:"),
  L("• Sản phẩm 1 track: tên sản phẩm phải trùng tên track."),
  L("• 1–3 track, tổng ≤ 30 phút: là Single (trừ khi nghệ sĩ/label muốn phát hành là EP)."),
  L("• 4–6 track, tổng ≤ 30 phút: là EP (trừ khi muốn phát hành là Single)."),
  L("• Cùng 1 bài ở nhiều phiên bản: là Single (trừ khi nghệ sĩ/label gọi rõ là EP)."),
  L("• Đạt tiêu chí trên mà không chọn Single/EP: Spotify có thể tự hiển thị là Single/EP."),
  L("• Hơn 6 track hoặc > 30 phút: vẫn có thể là Single hoặc EP theo ý nghệ sĩ/label."),
  L("• Không ghi “Single” / “EP” trong tên sản phẩm hay version, trừ khi là một phần tên gốc (vd Elastica - 6 Track EP)."),
].join("\n");

const sec = { margin: "0 0 16px" };
const warn = { display: "flex", gap: 10, alignItems: "flex-start", padding: "12px 12px", background: "#fffdf3", border: "1px solid #f1e3a6", borderRadius: 12, margin: "10px 0" };
const dot = (c) => <span style={{ color: c, fontSize: 13, lineHeight: "22px", flex: "none" }}>●</span>;
const PROJECTS = [
  { get name() { return L("Dự án Pitching & Hỗ trợ truyền thông"); }, get min() { return L("Trước tối thiểu 14 ngày"); }, get why() { return L("Dành cho các dự án muốn Pitching Playlist/Banner trên các nền tảng và nhận hỗ trợ đồng hành truyền thông từ VIEENT."); } },
  { get name() { return L("Dự án chỉ Phát hành/Phân phối (Không Pitching)"); }, get min() { return L("Trước tối thiểu 04 ngày làm việc"); }, get why() { return L("Phát hành chuẩn quy trình, kỹ thuật và đảm bảo đúng ngày phát hành."); } },
  { get name() { return L("Dự án Truyền thông sau phát hành"); }, get min() { return L("Gửi trước ngày phát hành tối thiểu 04 ngày"); }, get why() { return L("Dành cho dự án cần VIEENT hỗ trợ truyền thông sau khi sản phẩm phát hành (không Pitching trước phát hành)."); } },
  { get name() { return L("Dự án Gấp (Phát hành trong 24 - 48h)"); }, get min() { return L("Tùy theo từng nền tảng"); }, get why() { return L("• TikTok: Tối thiểu 24h.\n• Zing MP3: Tối thiểu 48h (chỉ nhận từ Thứ 2 – Thứ 5).\n• Meta (Facebook/Instagram): Tối thiểu 04 ngày."); } },
];


// Round 745 — VIEENT rules for music that uses AI: shown in a panel after "Continue" on page 1 and as policy 03 on page 2.
export function AiPolicyBody() {
  const items = [
    [L("1. Không nhận sản phẩm 100% AI"), L("Không tiếp nhận các sản phẩm mà cả beat và vocal đều được tạo hoàn toàn bằng AI.")],
    [L("2. Bắt buộc có bản gốc vocal người thật"), L("Mỗi tác phẩm phải có một bản gốc do ca sĩ thật thể hiện. Bản gốc này được phát hành trước, sau đó mới phát hành các bản phái sinh có sử dụng AI.")],
    [L("3. Beat phải có sự sáng tạo của con người"), L("Beat phải được chỉnh sửa hoặc sản xuất lại, thể hiện rõ sự can thiệp sáng tạo của con người, không dùng nguyên bản do AI tạo ra.")],
    [L("4. Cung cấp file multitrack (stems)"), L("Đối tác cam kết cung cấp đầy đủ file multitrack (stems) khi VIEENT hoặc nền tảng phân phối yêu cầu.")],
    [L("5. Sử dụng tài khoản AI có quyền thương mại"), L("Nếu sử dụng Suno, Udio hoặc bất kỳ nền tảng tạo nhạc AI nào khác, đối tác phải dùng gói trả phí (Pro / Premium / Creator…) có bao gồm quyền khai thác thương mại (Commercial Rights).")],
    [L("6. Cam kết về quyền và trách nhiệm"), L("Đối tác cam kết có đầy đủ quyền khai thác thương mại đối với sản phẩm và tự chịu toàn bộ trách nhiệm nếu phát sinh tranh chấp bản quyền.")],
  ];
  return (
    <>
      <p style={{ margin: "8px 0 10px" }}>{L("Để bảo đảm tuân thủ chính sách của các nền tảng phân phối và hạn chế rủi ro bản quyền, VIEENT áp dụng các quy định sau với mọi sản phẩm âm nhạc có sử dụng công nghệ AI:")}</p>
      {items.map(([t, b]) => (
        <div key={t} style={{ background: "#f3f3f3", borderRadius: 12, padding: "10px 14px", marginBottom: 8 }}>
          <div style={{ fontWeight: 800 }}>{t}</div>
          <div style={{ marginTop: 4 }}>{b}</div>
        </div>
      ))}
      <p style={{ margin: "8px 0 0", fontWeight: 700 }}>{L("VIEENT có quyền từ chối phát hành hoặc gỡ bỏ sản phẩm vi phạm các quy định trên.")}</p>
    </>
  );
}

// Round 747 — Cover / Soundalike / Hidden Recording rules (policy 04 on page 2, no extra tick; effective now)
function CoverPolicyBody() {
  const box = { background: "#f3f3f3", borderRadius: 12, padding: "10px 14px", marginBottom: 8 };
  const conds = [L("1. Ghi đúng tác giả gốc trong metadata."), L("2. Dùng nghệ danh riêng, không dùng tên nghệ sĩ gốc hay tên dễ gây nhầm lẫn."), L("3. ISRC mới, không dùng lại ISRC của bản gốc hay bản khác."), L("4. Tên bài/ version không nhắc nghệ sĩ gốc (“Cover of”, “In the Style of”, “Tribute to”…)."), L("5. Không giả giọng nghệ sĩ khác, kể cả giọng AI.")];
  return (
    <>
      <div style={{ ...box, marginTop: 8 }}>
        <div style={{ fontWeight: 800 }}>{L("COVER & SOUNDALIKE")}</div>
        <p style={{ margin: "6px 0" }}><b>{L("Soundalike – VIEENT không nhận:")}</b> {L("bản bắt chước bản gốc tới mức khó phân biệt (giọng, âm sắc, phối, sản xuất), kể cả speed up, slowed, đổi tempo. Chỉ nhận khi do nghệ sĩ gốc làm hoặc có văn bản cho phép của chủ sở hữu bản ghi gốc.")}</p>
        <p style={{ margin: "6px 0 2px" }}><b>{L("Cover – chỉ nhận khi có cách thể hiện riêng và đủ 5 điều kiện:")}</b></p>
        {conds.map((c) => <div key={c} style={{ paddingLeft: 10 }}>{c}</div>)}
      </div>
      <div style={box}>
        <div style={{ fontWeight: 800 }}>{L("HIDDEN RECORDING (TIKTOK)")}</div>
        <p style={{ margin: "6px 0" }}><b>{L("Hidden Recording – VIEENT không nhận:")}</b> {L("bản thu chứa bài hát không được phép nhưng cố tình che giấu (biến đổi âm thanh) hoặc khai metadata sai lệch để lọt bộ lọc kiểm duyệt, chiếm doanh thu từ video UGC.")}</p>
        <p style={{ margin: "6px 0 0" }}><b>{L("Hậu quả:")}</b> {L("bị gỡ khỏi thư viện nhạc TikTok, loại khỏi hệ thống quét UGC, không được tính doanh thu; phí")} <b>{L("10 USD/bản")}</b> {L("trừ vào doanh thu tháng. Gửi lại với mã định danh mới mà vẫn vi phạm sẽ bị phạt tiếp.")}</p>
      </div>
      <p style={{ margin: "8px 0 0", fontWeight: 700 }}>⛔ {L("Label vi phạm từ 2 lần trở lên, VIEENT sẽ ngưng nhận phát hành từ label đó.")}</p>
      <p style={{ margin: "6px 0 0", fontSize: 12, color: "#666" }}>{L("Áp dụng cho tất cả sản phẩm phát hành qua VIEENT · Cover & Soundalike theo Spotify Covers and Soundalike Policy · Hidden Recording theo TikTok Problematic Delivery Penalty Program")}</p>
    </>
  );
}

// Round 716 — the label box is plain typing (no suggestions from the Labels list). AR matches it to a real label in the workstation when the song cannot be matched.
function LabelPick({ value, onChange }) {
  return <input style={inp} value={value || ""} maxLength={120} autoComplete="off" onChange={(e) => onChange(e.target.value)} placeholder={L("Gõ tên hãng đĩa (hoặc tên nghệ sĩ nếu không có hãng)")} />;
}

// Round 707 — the 01/02 terms text, now shown collapsed just above the signer section of the form page
export function TermsBlock() {
  return (
    <details id="terms-block" style={{ ...card, padding: "14px 18px" }}>
      <summary style={{ cursor: "pointer", fontWeight: 800, fontSize: 17 }}>{L("Chính sách bản quyền & quy định thời gian gửi dự án (bấm để xem)")}</summary>
      <div style={{ ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }}>
        <h2 style={{ margin: 0, fontSize: 20, lineHeight: 1.25 }}>{L("01 . XÁC NHẬN BẢN QUYỀN & CAM KẾT SỬ DỤNG")}{getLang() === "vi" && <><br />(COPYRIGHT DECLARATION & TERMS)</>}</h2>
        <p style={{ margin: "8px 0 0" }}>{L("Bằng việc điền và gửi Bản Thông Tin Phát Hành này, Quý Đối tác và Nghệ sĩ cam kết:")}</p>
        <div style={warn}><span style={{ fontSize: 18, lineHeight: "22px", flex: "0 0 auto", width: 24, textAlign: "center" }}>⚠️</span><div style={{ flex: "1 1 auto", minWidth: 0 }}>
          <b>{L("QUYỀN SỞ HỮU & TÍNH SÁNG TẠO")}</b>
          <p style={sec}>{L("Cam kết tác phẩm gửi phát hành là tác phẩm nguyên bản, tự sáng tạo, không sao chép/nhái lại và tuân thủ đúng Luật Sở hữu trí tuệ.")}</p>
          <p style={{ margin: "0 0 6px" }}><b>{L("Đối với các Sản phẩm KHÔNG sở hữu 100%:")}</b><br />{L("Đối tác bắt buộc khai báo đầy đủ, chính xác thông tin các bên liên quan + thời hạn sở hữu cụ thể đối với 03 nhóm quyền:")}</p>
          <div>○ <b>Master Rights</b> <i>{L("(Quyền Nhà xuất bản / Bản Ghi)")}</i></div>
          <div>○ <b>Performing Rights</b> <i>{L("(Quyền Biểu diễn / Nghệ sĩ)")}</i></div>
          <div>○ <b>Publishing Rights</b> <i>{L("(Quyền Tác giả / Sáng tác)")}</i></div>
        </div></div>
        <div style={warn}><span style={{ fontSize: 18, lineHeight: "22px", flex: "0 0 auto", width: 24, textAlign: "center" }}>⚠️</span><div style={{ flex: "1 1 auto", minWidth: 0 }}>
          <b>{L("CAM KẾT CHỐNG GIAN LẬN & TRÁCH NHIỆM PHÁP LÝ")}</b>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>{dot("#111")}<span>{L("Nghiêm cấm mọi hành vi khai báo giả mạo, gian lận hoặc cung cấp thông tin/tài liệu sai sự thật.")}</span></div>
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>{dot("#111")}<span>{L("Trong trường hợp phát sinh tranh chấp, vi phạm bản quyền hoặc gian lận thông tin:")} <b>{L("Quý Đối tác chịu hoàn toàn trách nhiệm trước pháp luật, đồng thời chi trả toàn bộ chi phí bồi thường thiệt hại liên quan")}</b>.</span></div>
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>{dot("#111")}<span>{L("Bên phát hành có quyền")} <b>{L("ngay lập tức gỡ bỏ sản phẩm, tạm dừng hợp tác và khấu trừ doanh thu")}</b> {L("để khắc phục hậu quả.")}</span></div>
        </div></div>
      </div>

      <div style={{ ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }}>
        <h2 style={{ margin: 0, fontSize: 20, lineHeight: 1.25 }}>{L("02 . QUY ĐỊNH VỀ THỜI GIAN GỬI DỰ ÁN")}{getLang() === "vi" && <><br />(DEADLINE SEEDING & RELEASE)</>}</h2>
        <p style={{ margin: "8px 0 12px" }}>{L("Để đảm bảo kế hoạch phát hành và hỗ trợ quảng bá đạt hiệu quả tốt nhất, Quý Đối tác và Nghệ sĩ vui lòng lưu ý các mốc thời gian sau:")}</p>
        {PROJECTS.map((p) => (
          <div key={p.name} style={{ background: "#f3f3f3", borderRadius: 12, padding: "12px 14px", marginBottom: 8 }}>
            <div style={{ fontWeight: 800 }}>{p.name}</div>
            <div style={{ marginTop: 4 }}><span style={hintS}>{L("Thời gian gửi tối thiểu:")} </span><b>{p.min}</b></div>
            <div style={{ marginTop: 4, whiteSpace: "pre-line" }}><span style={hintS}>{L("Mục đích:")} </span>{p.why}</div>
          </div>
        ))}
      </div>

      <div style={{ ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }}>
        <h2 style={{ margin: 0, fontSize: 20, lineHeight: 1.25 }}>{L("03 . QUY ĐỊNH PHÁT HÀNH NHẠC CÓ SỬ DỤNG AI")}</h2>
        <AiPolicyBody />
      </div>

      <div style={{ ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }}>
        <h2 style={{ margin: 0, fontSize: 20, lineHeight: 1.25 }}>{L("04 . QUY ĐỊNH COVER, SOUNDALIKE & HIDDEN RECORDING")}</h2>
        <CoverPolicyBody />
      </div>

    </details>
  );
}

// Round 708 — label + Single/EP/Album + tracklist (page 1 of the form, and the top of the re-access page)
export function ProductCard({ f, setF, hideLabel = false }) {   // Round 859 — hideLabel: the label was already typed on page 0 (/VIEENTforartists)
  const [tipFor, setTipFor] = useState(null);
  const isMulti = f.release_type === "EP" || f.release_type === "Album";
  const minT = f.release_type === "Album" ? 6 : f.release_type === "EP" ? 4 : 2;   // Round 724: EP >= 4, Album >= 6 (a minimum; they can add more)
  const base = Array.isArray(f.tracks) && f.tracks.length ? f.tracks.map((t) => (typeof t === "string" ? { title: t } : t)) : [];
  const tracks = base.length >= minT ? base : [...base, ...Array.from({ length: minT - base.length }, () => ({ title: "" }))];
  useEffect(() => { if (isMulti && base.length < minT) setF((o) => ({ ...o, tracks })); }, [isMulti, minT]);   // eslint-disable-line react-hooks/exhaustive-deps
  const setTrack = (i, v) => setF((o) => ({ ...o, tracks: tracks.map((t, x) => (x === i ? { ...t, title: v } : t)) }));
  const addTrack = () => setF((o) => ({ ...o, tracks: [...tracks, { title: "" }].slice(0, 40) }));
  const delTrack = (i) => setF((o) => ({ ...o, tracks: tracks.filter((_, x) => x !== i) }));
  return (
    <>
      <div style={card}>
        <h2 style={{ margin: "0 0 12px", fontSize: 21 }}>{L("Sản phẩm")}</h2>
        {!hideLabel && <Field label={L("Label / Hãng đĩa *")} hint={L("(ghi tên hãng đĩa, hoặc tên nghệ sĩ nếu không có hãng)")}><LabelPick value={f.label} onChange={(v) => setF((o) => ({ ...o, label: v }))} /></Field>}
        <label style={{ display: "block", fontWeight: 700, fontSize: 14, margin: `${hideLabel ? 0 : 14}px 0 6px` }}>{L("Loại hình / Type *")}</label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {RELEASE_TYPES.map((t) => {
            const on = f.release_type === t.key;
            return (
              <label key={t.key} onMouseEnter={() => setTipFor(t.key)} onMouseLeave={() => setTipFor(null)} style={{ position: "relative", flex: "1 1 100px", display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", background: "#fff", border: `1px solid ${on ? OR : BORDER}`, borderRadius: 12, cursor: "pointer", fontWeight: 700, fontSize: 15 }}>
                <input type="radio" name="release_type" checked={on} onChange={() => setF((o) => ({ ...o, release_type: t.key }))} style={{ width: 20, height: 20, accentColor: OR }} />{t.label}
                {tipFor === t.key && (t.key === "EP" || t.key === "Album") && (
                  <span role="tooltip" style={{ position: "absolute", zIndex: 6, left: 0, top: "100%", marginTop: 6, width: 340, maxWidth: "80vw", whiteSpace: "pre-line", background: "#222", color: "#fff", fontSize: 13, lineHeight: 1.5, fontWeight: 500, borderRadius: 10, padding: "10px 12px", boxShadow: "0 4px 14px rgba(0,0,0,.25)", pointerEvents: "none" }}>{typeRule()}</span>
                )}
              </label>
            );
          })}
        </div>
        <div style={{ ...hintS, marginTop: 8 }}>
          <a href={SPOTIFY_GUIDE_URL} target="_blank" rel="noreferrer" style={{ color: OR_DK, fontWeight: 700 }}>{L("Hướng dẫn nhập metadata theo SPOTIFY")}</a>
        </div>
        {isMulti && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Tracklist {f.release_type} <span style={hintS}>{L("(ít nhất")} {minT} {L("track — thêm được nếu nhiều hơn; ghi đúng thứ tự phát hành)")}</span></div>
            {tracks.map((t, i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
                <span style={{ flex: "0 0 28px", color: OR_DK, fontWeight: 800, textAlign: "right" }}>{i + 1}</span>
                <input style={{ ...inp, flex: "1 1 auto", width: "auto" }} placeholder={L("Tên track {0}", i + 1)} value={t.title || ""} maxLength={200} onChange={(e) => setTrack(i, e.target.value)} />
                {tracks.length > minT && <button type="button" onClick={() => delTrack(i)} aria-label={L("Xoá track {0}", i + 1)} style={{ flex: "0 0 auto", width: 40, height: 40, borderRadius: 10, border: "1px solid #ddd", background: "#fff", cursor: "pointer", color: "#a01818", fontWeight: 800 }}>✕</button>}
              </div>
            ))}
            <button type="button" onClick={addTrack} style={{ marginTop: 10, padding: "10px 14px", borderRadius: 10, border: `1px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer" }}>{L("+ Thêm track")}</button>
          </div>
        )}
      </div>
    </>
  );
}

// Round 887 — the "AI music" warning popup, shared by page 1 of the form and the /VIEENTforartists hub ("Gửi nhạc" card).
export function AiWarningDialog({ onContinue, onBack, startFull = false }) {
  const [aiFull, setAiFull] = useState(startFull);
  return (
    <div role="dialog" aria-modal="true" onClick={onBack} style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(0,0,0,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 16, padding: "20px 18px", maxWidth: 560, width: "100%", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,.35)" }}>
        <div style={{ fontSize: 28, lineHeight: 1 }}>⚠️</div>
        <p style={{ margin: "10px 0 8px", fontSize: 16, fontWeight: 700, lineHeight: 1.45 }}>{L("Để bảo đảm tuân thủ chính sách của các nền tảng phân phối và hạn chế rủi ro bản quyền, VIEENT sẽ từ chối các tác phẩm được làm hoàn toàn bằng AI cả phần vocal và beat.")}</p>
        <button type="button" onClick={() => setAiFull((v) => !v)} style={{ background: "none", border: "none", padding: 0, color: OR_DK, textDecoration: "underline", fontSize: 13, cursor: "pointer", textAlign: "left" }}>{aiFull ? L("Thu gọn") : L("Xem thêm các quy định về phát hành nhạc có sử dụng A.I của VIEENT")}</button>
        {aiFull && <div style={{ marginTop: 10, borderTop: "1px solid #eee", paddingTop: 6 }}><h3 style={{ margin: "6px 0 0", fontSize: 16 }}>{L("QUY ĐỊNH PHÁT HÀNH NHẠC CÓ SỬ DỤNG AI")}</h3><AiPolicyBody /></div>}
        <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
          <button type="button" onClick={onContinue} style={{ flex: "1 1 200px", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: "pointer" }}>{L("Tôi đã hiểu, tiếp tục")}</button>
          <button type="button" onClick={onBack} style={{ flex: "0 1 120px", padding: "14px", background: "#fff", color: "#333", border: "1px solid #ccc", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer" }}>{L("Quay lại")}</button>
        </div>
      </div>
    </div>
  );
}

export default function ReleaseIntroStep({ f, setF, onNext, err, demo, openAi = 0, extra = null, hideLabel = false }) {
  const [aiOpen, setAiOpen] = useState(false);
  const [aiFull, setAiFull] = useState(false);
  useEffect(() => { if (openAi > 0) { setAiOpen(true); setAiFull(true); } }, [openAi]);   // Round 746 — AI Tagging "no": show the full AI policy right away
  return (
    <>
      {aiOpen && <AiWarningDialog startFull={aiFull} onBack={() => { setAiOpen(false); setAiFull(false); }} onContinue={() => { setAiOpen(false); setAiFull(false); onNext(); }} />}
      <span style={{ background: OR, color: "#fff", fontWeight: 800, padding: "8px 18px", borderRadius: 20, fontSize: 14, display: "inline-block", marginTop: 12 }}>{L("THÔNG TIN PHÁT HÀNH")}</span>
      <h1 style={{ fontSize: 34, margin: "14px 0 14px", lineHeight: 1.15, color: OR }}>{L("THÔNG TIN PHÁT HÀNH")}</h1>

      <ProductCard f={f} setF={setF} hideLabel={hideLabel} />
      {extra}

      {err && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", marginBottom: 14, fontWeight: 600 }}>{err}</div>}
      <button type="button" onClick={() => setAiOpen(true)} style={{ width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: "pointer" }}>{L("Tiếp tục →")}</button>
    </>
  );
}
