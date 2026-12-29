// Round 858 — DEMO copy of the public /newproject form (Sản phẩm mới). Same code as lib/RightsFormPage.js; the demo header comes from <meta name="vieent-demo"> (DemoFetch), so every call goes to the test mail / Telegram chat / Drive folder.
// Its own draft key, so a half-filled demo never shows up on the real /newproject. Edit freely: the real page is untouched.
"use client";

import "./DemoFetch";
import DemoBanner from "./DemoBanner";
import DateInput from "./DateInput";
import { LinkChips } from "./Linkify";
import { useEffect, useRef, useState } from "react";
import { RIGHTS, cleanDeclaration, rsub } from "./rightsForm";
import { composerRule } from "./personName";
import { TERMS_URL, COPYRIGHT_POLICY_URL } from "./releaseInfoForm";
import { buildRightsPdf } from "./rightsPdf";
import { buildInfoPdf } from "./releaseInfoPdf";
import { infoBlocks, metadataBlocks, infoFileName, metadataFileName } from "./releaseInfoDocs";
import { buildDocx } from "./docxLite";
import { rightsBlocks } from "./rightsDocBlocks";
import { cleanReleaseInfo, isMediaKind, restFilled, softMissing } from "./releaseInfoForm";
import { InfoPasteImport, META_KEYS } from "./ReleaseInfoPaste";
import { ForkCards, getRememberedCarry, setCarry } from "./EntryFork";
import { ReleaseInfoSections, AiTaggingBlock, FileSlot, TracksDetail, InfoTip, LyricsField, EMPTY as INFO_EMPTY, InfoDocsPanel, makeInfoDocs, prefillInfo, productPatch, infoSectionCount, INFO_MOBILE_CSS } from "./ReleaseInfoSections";
import ReleaseIntroStep, { TermsBlock, ProductCard } from "./ReleaseIntroStep";

import { L, LE, getLang } from "./i18n";
import { useLang, LangSwitch } from "./useLang";
import { RolePicker } from "./PhaiSinhPickers";
// Round 633 — PUBLIC "Khai báo bản quyền ca khúc mới" (no login, per-release signed link). Not wrapped in AppShell.
// Submit = save the answers (pending, for AR) + store the signed PDF in Drive + download the same PDF here.
const OR = "#f26a0f", OR_DK = "#c2410c", BORDER = "#f5d9c3";
const card = { background: "#fff", border: "1px solid #ececec", borderRadius: 24, padding: "22px 22px 24px", marginBottom: 18 };
const optBox = (on) => ({ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px 12px 14px", background: "#fff", border: `1px solid ${on ? OR : BORDER}`, borderRadius: 12, cursor: "pointer", flex: "1 1 200px", minWidth: 0, maxWidth: "100%", boxSizing: "border-box", fontWeight: 700, fontSize: 15 });   // Round 731: minWidth 0 + right padding so a ticked chip never lets its text run past the box

function Num({ n, title }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
      <span style={{ width: 40, height: 40, borderRadius: 20, background: "#fdeadd", color: OR_DK, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{n}</span>
      <h2 style={{ margin: 0, fontSize: 21 }}>{title}</h2>
    </div>
  );
}
const blobUrl = (u, type) => URL.createObjectURL(new Blob([u], { type }));
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const HELP = {
  get song_title() { return L("Tên chính thức của ca khúc, đúng như sẽ hiển thị khi phát hành."); },
  get composer() { return L("Nhập tên thật của người sáng tác. Nhiều người: cách nhau bằng dấu phẩy."); },
  get performer() { return L("Ca sĩ / nghệ sĩ trình bày chính trên bản ghi."); },
  get producer() { return L("Người sản xuất âm nhạc (hòa âm phối khí) của bản ghi."); },
  get mixer() { return L("Người mix bản ghi."); },
};
const RIGHT_HELP = {
  get master() { return L("Quyền của nhà sản xuất bản ghi âm: quyền đối với chính bản thu âm (file master) — ai bỏ vốn / sở hữu bản thu. Quyết định việc phát hành, phân phối, đăng tải bản ghi lên các nền tảng."); },
  get performing() { return L("Quyền của người biểu diễn (ca sĩ, nhạc công): quyền đối với phần trình diễn có trong bản ghi — được nêu tên, bảo vệ sự toàn vẹn của phần biểu diễn, và cho phép / nhận thù lao khi bản ghi được khai thác."); },
  get publishing() { return L("Quyền tác giả (nhạc và lời): quyền của nhạc sĩ / nhà xuất bản âm nhạc đối với chính tác phẩm âm nhạc — cho phép sao chép, phát hành, biểu diễn, đưa lên mạng bản nhạc / lời của ca khúc."); },
};
const HOW_HELP = () => [
  [L("Sở hữu"), L("Bạn (hoặc công ty bạn) là chủ của quyền đó.")],
  [L("Được cấp phép"), L("Quyền thuộc người khác, nhưng họ đã cho phép bạn phát hành — cần gửi kèm xác nhận (tin nhắn / email / hợp đồng).")],
];

function Check({ on, onChange, label, sub, fit }) {
  // fit = the box is at least as wide as its own text on one line (Round 731: the platform / term chips), wrapping to the next row when the screen is narrower
  return (
    <label style={fit ? { ...optBox(on), flex: "1 1 max-content" } : optBox(on)}>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, flexShrink: 0 }} />
      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{label}{sub && <span style={{ display: "block", fontWeight: 400, fontSize: 13, color: "#666" }}>{sub}</span>}</span>
    </label>
  );
}

// Round 715 — one track's rights, collapsed by default (same fields as the shared block; empty = same as shared)
const trackRightsUsed = (t) => { const r = t.rights || {}; return !!(String(t.rights_note || "").trim() || r.platforms || r.term || r.proof || RIGHTS.some((x) => r.owned?.[x.key] || r.licensed?.[x.key])); };
function TrackRights({ n, t, upd, input, help }) {
  const r = t.rights || {};
  const setR = (patch) => upd({ rights: { ...r, ...patch } });
  const setRt = (grp, key, on) => { const other = grp === "owned" ? "licensed" : "owned"; setR({ [grp]: { ...(r[grp] || {}), [key]: on }, [other]: on ? { ...(r[other] || {}), [key]: false } : (r[other] || {}) }); };
  const used = trackRightsUsed(t);
  const anyLic = RIGHTS.some((x) => r.licensed?.[x.key]);
  const h = { fontWeight: 700, margin: "12px 0 8px", fontSize: 14 };
  return (
    <details style={{ border: `1px solid ${used ? OR : "#ececec"}`, borderRadius: 14, padding: "10px 12px", marginTop: 10, background: "#fff" }}>
      <summary style={{ cursor: "pointer", fontWeight: 700, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span>{n}. {t.title}</span>
        <span style={{ fontWeight: 600, fontSize: 12.5, color: used ? OR_DK : "#777" }}>{used ? L("● đã ghi riêng") : L("giống phần chung")}</span>
        <InfoTip text={L("Mở ra để điền quyền riêng cho track này nếu khác phần xác nhận chung (quyền sở hữu / cấp phép, nền tảng, thời hạn). Track nào giống phần chung thì không cần mở.")} />
      </summary>
      <div style={{ background: "#fdf1e8", border: `1px solid ${BORDER}`, borderRadius: 14, padding: 12, marginTop: 10 }}>
        <div style={{ ...h, marginTop: 0 }}>{L("Các quyền tôi sở hữu:")}</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {RIGHTS.map((x) => <Check key={x.key} on={!!r.owned?.[x.key]} onChange={(on) => setRt("owned", x.key, on)} label={x.vi} sub={rsub(x)} />)}
        </div>
        <div style={h}>{L("Các quyền được cấp phép sử dụng bởi chủ sở hữu quyền:")}</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {RIGHTS.map((x) => <Check key={x.key} on={!!r.licensed?.[x.key]} onChange={(on) => setRt("licensed", x.key, on)} label={x.vi} sub={rsub(x)} />)}
        </div>
        {anyLic && (<div><label style={h}>{L("Link minh chứng từ chủ sở hữu (nếu có):")}</label><textarea style={{ ...input, minHeight: 56 }} value={r.proof || ""} maxLength={500} onChange={(e) => setR({ proof: e.target.value })} /><LinkChips text={r.proof} /></div>)}
        <div style={h}>{L("Nền tảng được cấp phép:")}</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Check fit on={r.platforms === "all"} onChange={(on) => setR({ platforms: on ? "all" : "" })} label={L("Tất cả các nền tảng")} />
          <Check fit on={r.platforms === "some"} onChange={(on) => setR({ platforms: on ? "some" : "" })} label={L("Một số nền tảng theo thỏa thuận")} />
        </div>
        {r.platforms === "some" && <input style={{ ...input, marginTop: 8 }} placeholder={L("Nền tảng nào? (ví dụ: Spotify, Zing MP3)")} value={r.platforms_note || ""} maxLength={300} onChange={(e) => setR({ platforms_note: e.target.value })} />}
        <div style={h}>{L("Thời hạn đăng tải bản ghi:")}<InfoTip text={L("Thời gian nghệ sĩ sở hữu hoặc được cấp phép sử dụng bản ghi. Thời hạn VIEENT phát hành vẫn theo hợp đồng đã ký.")} /></div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Check fit on={r.term === "perpetual"} onChange={(on) => setR({ term: on ? "perpetual" : "" })} label={L("Vĩnh viễn")} />
          <Check fit on={r.term === "limited"} onChange={(on) => setR({ term: on ? "limited" : "" })} label={L("Có thời hạn")} />
        </div>
        {r.term === "limited" && (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
            {[["term_from", L("Từ ngày")], ["term_to", L("Đến ngày")]].map(([k, lab]) => (
              <label key={k} style={{ flex: "1 1 160px", fontSize: 13, fontWeight: 700 }}>{lab}:
                <DateInput value={r[k] || ""} min={k === "term_to" ? r.term_from || undefined : undefined} onChange={(e) => setR({ [k]: e.target.value })} style={{ width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: "#fff" }} />
              </label>
            ))}
          </div>
        )}
        <div style={h}>{L("Ghi chú thêm cho track này:")}</div>
        <textarea style={{ ...input, minHeight: 56 }} value={t.rights_note || ""} maxLength={600} placeholder={L("vd: beat mua của producer X, chỉ được cấp phép đến 12/2027")} onChange={(e) => upd({ rights_note: e.target.value })} />
        <LinkChips text={t.rights_note} />
      </div>
    </details>
  );
}

const openTerms = (e) => { const el = document.getElementById("terms-block"); if (el) { e.preventDefault(); el.open = true; el.scrollIntoView({ behavior: "smooth", block: "center" }); } };
const SHOW_RIGHT_EXPIRY = false;   // per-right "Thời hạn" pickers: hidden for now (data field kept)

export default function RightsFormPageDemo(props) {
  useLang(!!props.demo);   // Round 737: the language button + English / bilingual text only on the demo (/newproject) pages for now
  return (<>{!props.embedded && <DemoBanner />}{props.demo && !props.embedded && <LangSwitch />}<RightsFormPageInner {...props} /></>);
}
// Round 806 — read-only, greyed copy of the declaration that already exists for this song (shown instead of emailing it)
function OldDeclarationView({ v }) {
  const grey = { width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd", background: "#eceff1", color: "#666", fontSize: 14, fontFamily: "inherit" };
  const row = (label, val) => (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 12.5, color: "#777", fontWeight: 600, marginBottom: 3 }}>{label}</div>
      <input readOnly disabled style={grey} value={val || "—"} />
    </div>
  );
  const rightLine = (r) => (v.owned?.[r.key] ? L("Quyền sở hữu") : v.licensed?.[r.key] ? L("Quyền được cấp phép") + (v.licensed_until?.[r.key] ? ` (${String(v.licensed_until[r.key]).split("-").reverse().join("/")})` : "") : "—");
  const platformsTxt = v.platforms === "all" ? L("Tất cả nền tảng") : v.platforms === "some" ? (v.platforms_note || L("Một số nền tảng")) : "";
  const termTxt = v.term === "perpetual" ? L("Vĩnh viễn") : v.term === "limited" ? (v.term_note || L("Có thời hạn")) : "";
  return (
    <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 12, background: "#f4f5f6", border: "1px dashed #bbb" }}>
      <div style={{ fontWeight: 800, fontSize: 14, color: "#444" }}>{L("Bản đã khai báo (chỉ xem — không thể sửa, không gửi email)")}</div>
      {row(L("Tên bài hát"), v.song_title)}
      {row(L("Sáng tác"), v.composer)}
      {row(L("Nghệ sĩ trình bày"), v.performer)}
      {row(L("Producer"), v.producer)}
      {row(L("Mixer"), v.mixer)}
      {RIGHTS.map((r) => <div key={r.key}>{row(r.vi, rightLine(r))}</div>)}
      {row(L("Nền tảng"), platformsTxt)}
      {row(L("Thời hạn đăng tải bản ghi:"), termTxt)}
      {v.created_at ? <div style={{ marginTop: 8, fontSize: 12.5, color: "#888" }}>{L("Khai báo lúc")} {new Date(v.created_at).toLocaleString("vi-VN")}</div> : null}
    </div>
  );
}

function RightsFormPageInner({ token = "", withInfo = false, demo = false, hideFork = false, embedded = false, noIntro = false }) {
  const inlineIntro = noIntro && !embedded;   // Round 887 — standalone /newprojectdemo: no page 0; the product card (label + Single/EP/Album + tracklist) sits at the top of the form
  const infoOn = !!withInfo;   // Round 698: rights + Thông tin phát hành on ONE page / one code / one submit (needs the per-release link for uploads)
  const [info, setInfo] = useState(INFO_EMPTY);
  // Round 793 — /newproject (blank, no per-release link): label + sender typed on the shared first page are carried in; the fork cards can send them to the Phái sinh form
  useEffect(() => {
    if (!(demo && !token && withInfo)) return;
    const c = getRememberedCarry();
    if (c) { setInfo((o) => ({ ...o, label: o.label || c.label || "", sender_name: o.sender_name || c.sender_name || "", sender_role: o.sender_role || c.sender_role || "", contact_email: o.contact_email || c.contact_email || "" })); if (c.contact_email) setF((p) => ({ ...p, contact_email: p.contact_email || c.contact_email })); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [aiPolicyOpen, setAiPolicyOpen] = useState(0);   // Round 746 — bumped to open the AI policy (expanded) on page 1
  const [step, setStep] = useState(withInfo && !embedded && !inlineIntro ? 0 : 1);   // Round 860 — embedded (merged upload page): no page 1, the "Sản phẩm" card (Single / EP / Album + tracklist) opens the form   // Round 701: page 0 = label + type + terms, page 1 = the form
  const [introErr, setIntroErr] = useState("");
  const [genreOpts, setGenreOpts] = useState([]);
  const [savedInfoStatus, setSavedInfoStatus] = useState("");   // Round 708 — this product already has a submitted info form -> offer the view / edit page
  const [inboxKey, setInboxKey] = useState("");   // Round 700: random folder key for uploads made before the song is linked to a product
  useEffect(() => { try { const a = new Uint8Array(12); crypto.getRandomValues(a); setInboxKey(Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("")); } catch (e) { /* uploads then need a product link */ } }, []);
  const [infoOut, setInfoOut] = useState({ status: "idle", pdfUrl: "", docs: null, msg: "" });
  const [localDocs, setLocalDocs] = useState([]);   // Round 873 — files built in the browser, downloadable on the last screen
  const [help, setHelp] = useState(false);   // "Hướng dẫn" toggle: red hints inside the fields + what each right means
  const [picked, setPicked] = useState({ title: "", token: "" });   // song chosen from the search list
  // token empty = the ONE public link (blank form, nothing remembered: refresh / new device = fresh form).
  const [state, setState] = useState(token ? "loading" : "ready");   // loading | ready | bad | done
  const [f, setF] = useState({ song_title: "", composer: "", performer: "", producer: "", mixer: "", owned: {}, licensed: {}, licensed_until: {}, contact_email: "", term_from: "", term_to: "", holder_name: "", holder_email: "", proof: "", proof_image: "", platforms: "", platforms_note: "", term: "", term_note: "", signer_name: "" });
  const [err, setErr] = useState("");
  // Round 731 — every validation problem at once: [{ key, msg }]; the page marks the blocks, scrolls to the first one and lists them all (click = jump)
  const [errList, setErrList] = useState([]);
  const langNow = getLang();
  useEffect(() => { setErrList([]); setIntroErr(""); setErr(""); }, [langNow]);   // Round 746 — error texts are stored as text: drop them when the language changes
  const errMarks = useRef([]);
  const ERR_ID = { meta: "sec-meta", tracks: "sec-tracks", rights: "sec-rights", holder: "sec-rights", platforms: "e-platforms", term: "e-term", extra: "sec-extra", time: "sec-time", files: "sec-files", promo: "sec-promo", package: "sec-package", sender: "sec-sender", reason: "e-reason", consent: "ck-consent", truth: "ck-truth", terms: "ck-terms", ai: "ck-ai", ai_tagging: "e-ai-tag" };
  const clearErrMarks = () => { errMarks.current.forEach((el) => { el.style.outline = ""; el.style.outlineOffset = ""; }); errMarks.current = []; };
  const errTarget = (key, target) => { const own = target ? document.getElementById(target) : null; if (own) return own; const el = document.getElementById(ERR_ID[key] || ""); if (!el) return null; return /^sec-/.test(ERR_ID[key]) ? (el.parentElement || el) : el; };   // Round 771: target = the exact input
  const markErrs = (list) => {
    clearErrMarks();
    list.forEach(({ key, target }) => { const box = errTarget(key, target); if (!box || errMarks.current.includes(box)) return; box.style.outline = "2px solid #d12a1c"; box.style.outlineOffset = "3px"; errMarks.current.push(box); });
  };
  // Round 645 — duplicate song: { declared, masked, claim, release } from /api/rights-declaration?check=1
  const [dup, setDup] = useState(null);
  const [dupMode, setDupMode] = useState("");   // "" | "delete" | "view"
  // Round 807 — every button that sends an email first opens this box ("Xác nhận thông tin và gửi email"): what is sent, to whom, then Hủy / Xác nhận
  const [mailAsk, setMailAsk] = useState(null);
  const askMail = (what, to) => new Promise((resolve) => setMailAsk({ what, to, resolve }));
  const answerMail = (yes) => { const r = mailAsk?.resolve; setMailAsk(null); if (r) r(!!yes); };
  const [dd, setDd] = useState({ email: "", reason: "", challenge: "", code: "", msg: "", busy: false, copyMsg: "", view: null });
  const [unlock, setUnlock] = useState(null);   // { replaceToken } once the OLD email proved
  const [changeReason, setChangeReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");   // what the button says while working (masks the wait)
  const [consent, setConsent] = useState(false);   // "I agree ... for identifying purposes only"
  const tokens = useRef({ vt: "", st: "" });   // Round 649: server-signed "form opened" / "code sent" evidence
  const [agreeTruth, setAgreeTruth] = useState(false);   // Round 720 — commitment (accurate info / lawful owner)
  const [agreeTerms, setAgreeTerms] = useState(false);   // Round 720 — terms of use + copyright policy
  const clientInfo = () => { try { return { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lang: navigator.language, screen: `${screen.width}x${screen.height}`, platform: navigator.userAgentData?.platform || navigator.platform || "" }; } catch (e) { return {}; } };
  useEffect(() => {   // warm-ups so the first search / first PDF are not slow
    try { ["400", "600", "700", "800"].forEach((w) => document.fonts.load(`${w} 24px ${getComputedStyle(document.body).fontFamily}`, "Khai báo bản quyền")); } catch (e) { /* ignore */ }
    if (!token) fetch("/api/rights-declaration?q=_warm").catch(() => {});
    fetch("/api/rights-declaration?view=1", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j?.vt) tokens.current.vt = j.vt; }).catch(() => {});   // Round 649: "form opened" evidence for the audit trail
  }, [token]);
  const [result, setResult] = useState(null);   // { pdfBlobUrl, pdfSaved }
  const hp = useRef(null);   // honeypot (bots fill it)

  useEffect(() => {
    if (!token) return;
    fetch(`/api/rights-declaration?token=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j?.release) { setState("bad"); return; }
        setF((p) => ({ ...p, song_title: j.release.title, performer: j.release.performer, composer: j.release.composer }));
        setState("ready");
      })
      .catch(() => setState("bad"));
  }, [token]);

  // Round 699: the product link that unlocks uploads + Drive documents = the link in the URL, or the product the artist picked from the search list (blank form)
  const multiRel = infoOn && (info.release_type === "EP" || info.release_type === "Album");
  const infoToken = token || (picked.token && picked.title === f.song_title ? picked.token : "");
  useEffect(() => {
    if (!infoOn) return;
    if (!infoToken) { fetch("/api/release-info?genres=1", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && Array.isArray(j.genres)) setGenreOpts(j.genres); }).catch(() => {}); return; }
    fetch(`/api/release-info?token=${encodeURIComponent(infoToken)}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j?.release) return;
      setInfo((cur) => (draftAppliedRef.current || hasPrefill.current ? cur : { ...prefillInfo(j), ...(j.saved ? {} : { lyricist: cur.lyricist, genres: cur.genres, lyrics: cur.lyrics, project_kind: cur.project_kind, release_time: cur.release_time, preview_time: cur.preview_time, tiktok_demo_date: cur.tiktok_demo_date, profile_links: cur.profile_links, release_date: cur.release_date || prefillInfo(j).release_date }) }));
      setGenreOpts(Array.isArray(j.genres) ? j.genres : []);
      if (j.product && !draftAppliedRef.current && !hasPrefill.current) setInfo((cur) => productPatch(j.product, cur, j.genres));   // Round 811 — fill the blank form from the product
      setSavedInfoStatus(j.saved ? String(j.saved.status || "submitted") : "");
    }).catch(() => {});
  }, [infoOn, infoToken]);
  // Round 704 — draft autosave in THIS browser (a long lyrics box survives a refresh / the phone sleeping). Never stored: signature, email code, consent.
  const draftKey = `vieent_khaibao_draft_${token ? token.slice(0, 40) : "blank"}_demo_page`;
  const restoredRef = useRef(false);
  const draftAppliedRef = useRef(false);
  const hasPrefill = useRef(typeof window !== "undefined" && /[?&]p=/.test(window.location.search));   // Round 800 — AR's resend link carries ?p=: the answers are filled in
  const [draftNote, setDraftNote] = useState(false);
  useEffect(() => {
    if (state !== "ready" || restoredRef.current) return;
    restoredRef.current = true;
    try {
      const d = JSON.parse(window.localStorage.getItem(draftKey) || "null");
      if (!d || !d.f || Date.now() - (d.at || 0) > 14 * 86400000) return;
      setF((p) => ({ ...p, ...d.f }));
      if (infoOn && d.info) setInfo((cur) => ({ ...cur, ...d.info }));
      if (d.picked && d.picked.title) setPicked(d.picked);
      if (infoOn && d.step === 1) setStep(1);
      draftAppliedRef.current = true; setDraftNote(true);
    } catch (e) { /* no storage: no draft */ }
  }, [state, draftKey, infoOn]);
  useEffect(() => {
    if (state !== "ready" || !restoredRef.current) return;
    const t = setTimeout(() => { try { window.localStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), f, info: infoOn ? info : null, step, picked })); } catch (e) { /* storage full / blocked */ } }, 800);
    return () => clearTimeout(t);
  }, [state, draftKey, f, info, step, picked, infoOn]);
  useEffect(() => {   // Round 800 — fill the form from the declaration the AR link points at (after the draft restore, so it wins)
    if (state !== "ready" || !hasPrefill.current) return;
    const p = new URLSearchParams(window.location.search).get("p");
    hasPrefill.current = false;
    fetch(`/api/rights-declaration?prefill=${encodeURIComponent(p || "")}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j?.form) return;
      draftAppliedRef.current = true;
      setF((o) => ({ ...o, ...j.form }));
      if (infoOn && j.info && Object.keys(j.info).length) setInfo((o) => ({ ...o, ...prefillInfo({ saved: { answers: j.info } }) }));
    }).catch(() => {});
  }, [state, infoOn]);
  const clearDraft = () => { try { window.localStorage.removeItem(draftKey); } catch (e) { /* ignore */ } };
  const reopenUrl = infoOn && infoToken ? `${typeof window !== "undefined" ? window.location.origin : ""}/newprojectdemo/${encodeURIComponent(infoToken)}/thong-tin` : "";
  const reopenBox = infoOn && savedInfoStatus && reopenUrl ? (
    <div style={{ background: "#eef6ff", border: "1px solid #c7d8f5", borderRadius: 12, padding: "12px 14px", margin: "10px 0", fontSize: 14 }}>
      <b>{L("Sản phẩm này đã có thông tin phát hành được gửi.")}</b> {L("Bạn có thể xem lại, sửa và tải thêm file tại trang riêng.")}
      <div style={{ marginTop: 8 }}><a href={reopenUrl} style={{ display: "inline-block", padding: "10px 14px", borderRadius: 10, background: OR, color: "#fff", fontWeight: 800, textDecoration: "none" }}>{L("Xem / sửa thông tin đã gửi →")}</a></div>
    </div>
  ) : null;
  const draftBox = draftNote ? <div style={{ background: "#eef6ff", border: "1px solid #c7d8f5", borderRadius: 12, padding: "10px 14px", margin: "12px 0 0", fontSize: 14 }}>{L("Đã khôi phục bản nháp từ lần điền trước trên thiết bị này.")} <button type="button" onClick={() => { clearDraft(); window.location.reload(); }} style={{ border: "none", background: "none", color: "#c2410c", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", padding: 0 }}>{L("Bắt đầu lại")}</button></div> : null;

  // the answers of the info part = the extra fields + the 5 basics the rights section already asks (one source) + the same email
  const mergedInfo = (d) => ({ ...info, song_title: d.song_title, performer: d.performer, composer: d.composer, producer: d.producer, mixer: d.mixer, lyricist: String(info.lyricist || "").trim() || d.composer, contact_email: d.contact_email });

  // Round 873 — order: product, main artist, featuring, composer, lyricist, producer, mixer. Featuring + lyricist belong to the info part (only when it is on); composer<->lyricist and producer<->mixer can copy each other.
  const metaOrder = [
    { key: "song_title", store: "f", label: L("Tên sản phẩm / Product title") },
    { key: "performer", store: "f", label: L("Nghệ sĩ trình bày / Main artist") },
    ...(infoOn ? [{ key: "featuring", store: "info", label: L("Nghệ sĩ hợp tác / Featuring artist"), hint: L("(nếu có / if any)") }] : []),
    { key: "composer", store: "f", label: L("Sáng tác / Composer"), copy: infoOn ? "lyricist" : "", short: L("Sáng tác") },
    ...(infoOn ? [{ key: "lyricist", store: "info", label: L("Người viết lời / Lyricist"), hint: L("(trống = như người sáng tác / empty = same as composer)"), copy: "composer", short: L("Người viết lời") }] : []),
    { key: "producer", store: "f", label: L("Nhà sản xuất / Producer"), copy: "mixer", short: "Producer" },
    { key: "mixer", store: "f", label: L("Người phối âm / Mixer"), copy: "producer", short: "Mixer" },
  ];
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {   // Round 645 — is this song (title + performer, ignoring accents / case / symbols) already declared?
    setUnlock(null); setDupMode(""); setDd((d) => ({ ...d, challenge: "", code: "", msg: "", copyMsg: "", view: null }));
    const t = f.song_title.trim(), a = f.performer.trim();
    if (t.length < 2 || !a) { setDup(null); return; }
    let live = true;
    const h = setTimeout(() => {
      fetch(`/api/rights-declaration?check=1&title=${encodeURIComponent(t)}&artist=${encodeURIComponent(a)}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (live) setDup(j); }).catch(() => {});
    }, 600);
    return () => { live = false; clearTimeout(h); };
  }, [f.song_title, f.performer]);
  const locked = !!(dup?.declared && !unlock);

  async function dupCall(payload) {
    setDd((d) => ({ ...d, busy: true, msg: "" }));
    const { r, j } = await post({ claim: dup.claim, ...payload });
    setDd((d) => ({ ...d, busy: false }));
    if (!r.ok) { setDd((d) => ({ ...d, msg: j.error ? LE(j.error) : LE("Lỗi {0}", r.status) })); return null; }
    return j;
  }
  // Round 806 — "xem lại" shows the old declaration on screen in grey (read-only); NO email is sent for it any more
  async function viewOld() { setDupMode("view"); const j = await dupCall({ action: "view" }); if (j?.view) setDd((d) => ({ ...d, view: j.view })); }
  async function sendOldCode() {
    if (!(await askMail(L("Mã xác nhận 6 số để xoá khai báo cũ"), [dd.email.trim() || dup?.masked || L("email đã dùng cho khai báo cũ")]))) return;
    const j = await dupCall({ action: "old_code", typed_email: dd.email, reason: dd.reason });
    if (j) setDd((d) => ({ ...d, challenge: j.challenge, code: "", maskedTo: j.masked || "" }));
  }
  async function verifyOld() {
    const j = await dupCall({ action: "old_verify", challenge: dd.challenge, code: dd.code.trim(), typed_email: dd.email, reason: dd.reason });
    if (j) { setUnlock({ replaceToken: j.replaceToken }); setChangeReason(dd.reason); }
  }
  const setRight = (grp, key, on) => setF((p) => {
    const other = grp === "owned" ? "licensed" : "owned";
    return { ...p, [grp]: { ...p[grp], [key]: on }, [other]: on ? { ...p[other], [key]: false } : p[other] };
  });

  const post = async (payload) => { const r = await fetch("/api/rights-declaration", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ website: hp.current?.value || "", ...payload }) }); return { r, j: await r.json().catch(() => ({})) }; };

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setErr(""); setErrList([]); clearErrMarks();
    const senderName = String(info.sender_name || "").trim(), senderRole = String(info.sender_role || "").trim();
    if (locked) { setErr(LE("Bài hát này đã được khai báo — vui lòng chọn xoá khai báo cũ hoặc xem lại bản đã khai báo.")); return; }
    // Round 731: collect EVERY problem (was: stop at the first one and jump to the top), then scroll to the first block
    const errs = [];
    const add = (key, msg, target) => { if (!errs.some((x) => x.msg === msg)) errs.push({ key, msg, ...(target ? { target } : {}) }); };
    if (!senderName) add("sender", LE("Vui lòng nhập Tên Người Gửi Thông Tin."));
    if (!senderRole) add("sender", LE("Vui lòng nhập chức vụ / vai trò của bạn (vd: đại diện nghệ sĩ, label nghệ sĩ)."));
    const v = cleanDeclaration({ ...f, signer_name: senderName, signer_role: senderRole });
    if (!v.ok) (v.errors || [{ key: "meta", error: v.error }]).forEach((x) => add(x.key, x.error, x.target));
    // Round 873 (demo) — main and featuring artist can't be the same person; a composer is a real name (at least two words, per person)
    { const nk = (x) => String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const people = (x) => String(x || "").split(/[,;&\/+]| và | and /i).map(nk).filter(Boolean);
      const mains = people(f.performer);
      const dup = infoOn ? people(info.featuring).find((x) => mains.includes(x)) : "";
      if (dup) add("meta", LE("Nghệ sĩ hợp tác không thể trùng với nghệ sĩ trình bày chính (“{0}”).", dup));
      const one = people(f.composer).find((x) => x.split(" ").length < 2);
      if (one) add("meta", LE("Người sáng tác phải là tên thật gồm ít nhất 2 từ (“{0}” chỉ có 1 từ). Nhiều người: cách nhau bằng dấu phẩy.", one)); }
    if (unlock && changeReason.trim().length < 5) add("reason", LE("Vui lòng nhập lý do thay đổi (ít nhất 5 ký tự)."));
    if (infoOn && v.data) {
      const ci = cleanReleaseInfo(mergedInfo(v.data), { intro: true });
      if (!ci.ok) (ci.errors || [{ key: "meta", error: ci.error }]).forEach((x) => { if (x.key === "sender" && errs.some((e) => e.key === "sender" && /email/i.test(e.msg))) return; add(x.key, x.error, x.target); });
      // Round 841 — the server only accepts genres from the list; a stale / typed value (e.g. "Nhạc nhẹ" from a draft or pasted text) used to fail AFTER the long "saving…" wait, with no email and no saved row
      else if (genreOpts.length) (ci.data.genres || []).forEach((g, i) => { if (!genreOpts.some((o) => o.value === g)) add("meta", LE("Thể loại “{0}” không có trong danh sách. Hãy bấm vào ô Thể loại và chọn lại từ danh sách.", g), `genre-sel-${i}`); });
    }
    if (!consent) add("consent", LE("Vui lòng tích đồng ý cho VIEENT ghi nhận thông tin xác minh."));
    if (!agreeTruth) add("truth", LE("Vui lòng tích xác nhận cam kết thông tin khai báo chính xác và quyền sở hữu / ủy quyền."));
    if (!agreeTerms) add("terms", LE("Vui lòng tích đồng ý Điều khoản sử dụng, Chính sách bản quyền và Quy định phát hành nhạc có sử dụng AI của VIEENT."));
    if (errs.length) {
      setErrList(errs);
      if (errs[0].key === "intro") { setIntroErr(errs[0].msg); if (embedded || inlineIntro) { setTimeout(() => { try { document.getElementById("prod-card")?.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { /* ignore */ } }, 50); } else goStep(0); return; }
      const shown = errs.filter((x) => x.key !== "intro");
      markErrs(shown);
      setTimeout(() => { const t = errTarget(errs[0].key, errs[0].target); if (t) { t.style.scrollMarginTop = "90px"; t.scrollIntoView({ behavior: "smooth", block: errs[0].target ? "center" : "start" }); if (errs[0].target) { try { t.focus({ preventScroll: true }); } catch (e) { /* ignore */ } } } }, 30);
      return;
    }
    if (infoOn && v.data) {
    // Round 781 — promo assets are optional now: warn once when nothing was filled (they can update later)
  if (isMediaKind(mergedInfo(v.data).project_kind) && restFilled(mergedInfo(v.data)) === 0 && !window.confirm(L("Bạn chưa điền mục nào ở phần Tư liệu truyền thông / Định hướng nội dung. Nếu gửi bây giờ, bạn sẽ cần gửi cập nhật bổ sung cho VIEENT sau. Vẫn gửi?"))) { const t = document.getElementById("sec-promo"); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    }
    if (infoOn && v.data) { const softMiss = softMissing(mergedInfo(v.data)); if (softMiss.length && !window.confirm(L("Bạn chưa điền: {0}. Các mục này không bắt buộc, nhưng điền đủ giúp VIEENT phát hành nhanh hơn và tránh phải hỏi lại. Vẫn gửi?", softMiss.join(", ")))) return;   // Round 830 — soft warning, never blocks
 }
    // Round 806 — submitting sends emails: say to whom and ask first
    { const to = [v.data.contact_email, v.data.holder_email].filter(Boolean); if (unlock) to.push(L("email của khai báo cũ (thông báo bị thay thế)"));
      if (to.length && !(await askMail(L("Bản ghi nhận khai báo (PDF) và thông báo"), to))) return; }
    setBusy(true);
    try {
      setStage(L("Đang ghi nhận…"));   // Round 720 — no email code any more
      const vr = await post({ action: "attest", form: v.data, consent: true, agreements: { consent, truth: agreeTruth, terms: agreeTerms, ai_policy: agreeTerms, lang: getLang() }, client: clientInfo(), viewToken: tokens.current.vt });
      if (!vr.r.ok) { setErr(vr.j.error ? LE(vr.j.error) : LE("Lỗi {0}", vr.r.status)); setBusy(false); return; }
      setStage(L("Đang tạo file PDF…"));
      const fam = getComputedStyle(document.body).fontFamily;
      const multiTr = infoOn && (info.release_type === "EP" || info.release_type === "Album") && (info.tracks || []).some((t) => String((typeof t === "string" ? t : t?.title) || "").trim());
      const bytes = await buildRightsPdf({ ...v.data, release_date: info.release_date || "" }, null, fam, null, multiTr ? { product: mergedInfo(v.data), tracks: info.tracks } : null);   // Round 874 — EP/Album: extra pages, one frame per product + a card per track   // Round 725: no signature, no audit page in the file (the audit stays in the database)
      let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      // Round 725: the info part is its own PDF (second file) — sent by email and saved to Drive next to the rights PDF
      let infoPdf64 = "";
      if (infoOn) { try { const ib = await buildInfoPdf(infoBlocks({ ...mergedInfo(v.data), sender_name: senderName, sender_role: senderRole }, { v2: true })); let s2 = ""; for (let i = 0; i < ib.length; i += 0x8000) s2 += String.fromCharCode.apply(null, ib.subarray(i, i + 0x8000)); infoPdf64 = btoa(s2); } catch (e) { /* the rights file still goes */ } }
      const pdfBlobUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      setStage(L("Đang lưu lên hệ thống & gửi email… (vài giây)"));
      const { r, j } = await post({ token: token || (picked.token && picked.title === f.song_title ? picked.token : ""), form: v.data, pdfBase64: btoa(bin), ...(infoPdf64 ? { infoPdfBase64: infoPdf64 } : {}), auditToken: vr.j.auditToken, ...(infoOn ? { info: mergedInfo(v.data), infoDemo: !!demo, inboxKey } : {}), ...(unlock ? { replaceToken: unlock.replaceToken, change_reason: changeReason.trim() } : {}) });
      if (!r.ok) { setErr(j.error ? LE(j.error) : LE("Lỗi {0}", r.status)); setResult({ pdfBlobUrl, failed: true }); setBusy(false); return; }
      setResult({ replaced: !!j.replaced, pdfBlobUrl, pdfSaved: j.pdfSaved, emailed: !!j.emailed, email: v.data.contact_email, signRequested: !!j.signRequested, holderMailed: j.holderMailed, holderEmail: v.data.holder_email });
      if (infoOn) { setInfoOut({ status: "working", pdfUrl: "", docs: null, msg: "" }); if (infoToken) makeInfoDocs(infoToken, mergedInfo(v.data), { v2: true }).then(setInfoOut); else setInfoOut({ status: "unlinked", pdfUrl: "", docs: null, msg: "" }); }
      clearDraft();
      setState("done");
      // Round 873 — the Word copies for the download buttons are built AFTER the form has closed (the e-mailed / Drive copies are built by the server while it saves), so sending never waits for them
      setTimeout(async () => {
        try {
          const mi = { ...mergedInfo(v.data), sender_name: senderName, sender_role: senderRole }, docs = [];
          if (infoOn) {
            const wi = await buildDocx(infoBlocks(mi, { v2: true })), wm = await buildDocx(metadataBlocks(mi));
            docs.push({ name: infoFileName(mi) + ".docx", label: L("⬇ Tải file Word — Thông tin phát hành (.docx)"), url: blobUrl(wi, DOCX) }, { name: metadataFileName(mi) + ".docx", label: L("⬇ Tải file Word — Metadata (Lyrics) (.docx)"), url: blobUrl(wm, DOCX) });
            if (infoPdf64) { const bin2 = atob(infoPdf64), ab = new Uint8Array(bin2.length); for (let i = 0; i < bin2.length; i++) ab[i] = bin2.charCodeAt(i); docs.unshift({ name: infoFileName(mi) + ".pdf", label: L("⬇ Tải PDF — Thông tin phát hành"), url: blobUrl(ab, "application/pdf") }); }
          } else {
            const wr = await buildDocx(rightsBlocks(v.data, { name: senderName, role: senderRole }));
            docs.push({ name: "Khai-bao-ban-quyen.docx", label: L("⬇ Tải file Word — Khai báo bản quyền (.docx)"), url: blobUrl(wr, DOCX) });
          }
          setLocalDocs(docs);
        } catch (e) { /* the e-mailed copies are unaffected */ }
      }, 0);
      if (j.emailed) { setBusy(false); return; }   // sent to their inbox: no automatic download
      const a = document.createElement("a"); a.href = pdfBlobUrl; a.download = `Khai-bao-ban-quyen-${(v.data.song_title || "ca-khuc").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40)}.pdf`; document.body.appendChild(a); a.click(); a.remove();
    } catch (ex) { setErr(LE("Có lỗi khi tạo file PDF. Vui lòng thử lại.")); }
    setBusy(false); setStage("");
  }

  const wrap = { minHeight: "100vh", background: "#fafafa", color: "#111", padding: "20px 16px 48px" };
  const inner = { maxWidth: 760, margin: "0 auto" };
  if (state === "loading") return <div style={wrap}><div style={inner}>{L("Đang tải…")}</div></div>;
  if (state === "bad") return <div style={wrap}><div style={inner}><h1>{L("Link không hợp lệ")}</h1><p>{L("Link này không đúng hoặc đã bị thay đổi. Vui lòng xin lại link từ VIEENT.")}</p></div></div>;
  if (state === "done") return (
    <div style={wrap}><div style={inner}>
      <div style={{ ...card, textAlign: "center" }}>
        <div style={{ fontSize: 44 }}>✅</div>
        <h1 style={{ fontSize: 26 }}>{L("Đã gửi khai báo")}</h1>
        {result?.replaced && <p style={{ fontWeight: 700 }}>{L("Khai báo mới đã thay thế khai báo cũ của bài hát (bản cũ được lưu lại để đối chiếu).")}</p>}
        <p>{L("Cảm ơn bạn. Bộ phận AR của VIEENT sẽ kiểm tra và xác nhận.")} {result?.emailed ? L("Bản khai báo (PDF) đã được gửi tới {0}.", result.email) : L("File PDF đã được tải xuống thiết bị của bạn.")}{result?.email && !result?.emailed ? L(" Không gửi được email, nên file đã được tải về thiết bị.") : ""}</p>
        <p style={{ fontSize: 14, color: "#9a3412", fontWeight: 600 }}>{L("ⓘ Nếu bạn không nhận được bản ghi nhận khai báo gửi về email, bạn có thể liên hệ quản lý đối tác trực tiếp để được hỗ trợ nha")}</p>
        {result?.signRequested && <p style={{ fontWeight: 700, color: "#2b4a7a" }}>{result.holderMailed === false ? L("Chưa gửi được email xác nhận tới {0} — AR sẽ gửi lại.", result.holderEmail) : L("Đã gửi link xác nhận tới {0}. Khai báo sẽ được AR xác nhận sau khi chủ sở hữu quyền xác nhận.", result.holderEmail)}</p>}
        <a href={result?.pdfBlobUrl} download="Khai-bao-ban-quyen.pdf" style={{ color: OR_DK, fontWeight: 700 }}>{L("Tải lại file PDF")}</a>
        {localDocs.length > 0 && (infoOut.status === "unlinked" || !infoOn) && (
          <div style={{ marginTop: 14, padding: "12px 14px", border: `1px solid ${BORDER}`, borderRadius: 14, textAlign: "left", fontSize: 14 }}>
            <b>{L("File để xem lại những gì bạn đã điền")}</b>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
              {localDocs.map((x) => <a key={x.name} href={x.url} download={x.name} style={{ color: OR_DK, fontWeight: 700 }}>{x.label}</a>)}
            </div>
            <div style={{ fontSize: 12.5, color: "#777", marginTop: 6 }}>{L("Các file này cũng đã được gửi kèm email xác nhận.")}</div>
          </div>
        )}
        {infoOn && infoOut.status === "unlinked" && <div style={{ marginTop: 14, padding: "12px 14px", border: `1px solid ${BORDER}`, borderRadius: 14, textAlign: "left", fontSize: 14 }}><b>{L("Thông tin phát hành đã được ghi nhận.")}</b> {L("VIEENT sẽ liên kết với sản phẩm và tạo hồ sơ (PDF / Word) trong thư mục Drive của sản phẩm.")}</div>}
        {infoOn && infoToken && infoOut.status !== "unlinked" && <div style={{ marginTop: 14 }}><InfoDocsPanel token={infoToken} out={infoOut} /></div>}
        {reopenUrl && infoOut.status !== "unlinked" && (
          <div style={{ marginTop: 14, padding: "12px 14px", border: `1px solid ${BORDER}`, borderRadius: 14, textAlign: "left", fontSize: 14 }}>
            <b>{L("Link để quay lại xem / sửa thông tin phát hành và tải thêm file")}</b>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
              <input readOnly value={reopenUrl} onFocus={(e) => e.target.select()} style={{ flex: "1 1 220px", minWidth: 0, padding: "10px 12px", border: "1px solid #ddd", borderRadius: 10, fontSize: 14 }} />
              <button type="button" onClick={() => { try { navigator.clipboard.writeText(reopenUrl); } catch (e) { /* select the box */ } }} style={{ padding: "10px 14px", borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer" }}>Copy link</button>
            </div>
          </div>
        )}
        {!infoOn && process.env.NEXT_PUBLIC_RELEASE_INFO_STEP2 === "1" && (token || picked.token) && (
          <div style={{ marginTop: 18, padding: "14px 16px", border: `1px solid ${BORDER}`, borderRadius: 14, textAlign: "left" }}>
            <b>{L("Bước 2 (tiếp theo): Thông tin phát hành")}</b>
            <div style={{ fontSize: 14, color: "#555", margin: "4px 0 10px" }}>{L("Điền thêm thể loại, lời bài hát, ngày giờ phát hành, tải file audio / artwork…")}</div>
            <a href={`/newprojectdemo/${encodeURIComponent(token || picked.token)}/thong-tin`} style={{ display: "inline-block", padding: "11px 16px", borderRadius: 12, background: OR, color: "#fff", fontWeight: 800, textDecoration: "none" }}>{L("Tiếp tục bước 2 →")}</a>
          </div>
        )}
        {result?.pdfSaved === false && <p style={{ fontSize: 13, color: "#888" }}>{L("Lưu ý: bản PDF chưa lưu được lên hệ thống — vui lòng giữ lại file vừa tải và gửi cho AR nếu được yêu cầu.")}</p>}
      </div>
    </div></div>
  );

  const goStep = (n) => { setStep(n); try { window.scrollTo({ top: 0 }); } catch (e) { /* ignore */ } };
  const goToErr = (key, target) => { if (key === "intro") { goStep(0); return; } const t = errTarget(key, target); if (t) { t.style.scrollMarginTop = "90px"; t.scrollIntoView({ behavior: "smooth", block: target ? "center" : "start" }); if (target) { try { t.focus({ preventScroll: true }); } catch (e) { /* ignore */ } } } };
  function introNext() {
    const multi = info.release_type === "EP" || info.release_type === "Album";
    if (!String(info.label || "").trim()) { setIntroErr(LE("Vui lòng nhập Label (hoặc ghi tên nghệ sĩ nếu không có hãng).")); return; }
    if (!info.release_type) { setIntroErr(LE("Vui lòng chọn loại hình: Single / EP / Album.")); return; }
    // Round 806 — the sender is asked on page 0 too (section 6 stays, prefilled from here)
    if (demo && !token) {
      if (String(info.sender_name || "").trim().length < 2) { setIntroErr(LE("Vui lòng nhập tên người gửi.")); return; }
      if (!String(info.sender_role || "").trim()) { setIntroErr(LE("Vui lòng chọn vai trò của bạn (Label owner, Label team hoặc ghi rõ vai trò khác).")); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(f.contact_email || "").trim())) { setIntroErr(LE("Vui lòng nhập email liên hệ hợp lệ.")); return; }
    }
    if (multi && (info.tracks || []).filter((t) => String((typeof t === "string" ? t : t?.title) || "").trim()).length < (info.release_type === "Album" ? 6 : 4)) { setIntroErr(LE("Vui lòng nhập tracklist của {0} (ít nhất {1} track).", info.release_type, info.release_type === "Album" ? 6 : 4)); return; }
    setIntroErr(""); goStep(1);
  }
  // Round 806 — "Người gửi" on page 0 (same state as section 6 "Thông tin người gửi", so the artist can correct it there)
  const pin = { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" };
  const senderCard = (
    <div style={{ ...card, padding: "14px 16px" }}>
      <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L("Người gửi")}</h2>
      <div>
        <label style={{ fontWeight: 700, fontSize: 14 }}>{L("Tên người gửi *")}</label>
        <input style={pin} value={info.sender_name || ""} maxLength={120} onChange={(e) => setInfo((o) => ({ ...o, sender_name: e.target.value }))} autoComplete="name" />
      </div>
      <div style={{ marginTop: 14 }}><RolePicker value={info.sender_role || ""} onChange={(v) => setInfo((o) => ({ ...o, sender_role: v }))} /></div>
      <div style={{ marginTop: 14 }}>
        <label style={{ fontWeight: 700, fontSize: 14 }}>{L("Email liên hệ *")}</label>
        <input type="email" inputMode="email" style={pin} value={f.contact_email} maxLength={120} placeholder="ten@email.com" autoComplete="email" onChange={(e) => { set("contact_email", e.target.value); setInfo((o) => ({ ...o, contact_email: e.target.value })); }} />
      </div>
    </div>
  );
  if (infoOn && step === 0) return (
    <div style={wrap} className="rf-shell"><style>{INFO_MOBILE_CSS}</style><div style={inner}>
      {!embedded && <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}><b style={{ letterSpacing: 1 }}>VIEENT</b><span style={{ color: "#666", fontSize: 14 }}>{L("Bước 1/2")}</span></div>}
      {draftBox}
      {reopenBox}
      {demo && !token && !hideFork && <ForkCards value="new" onPick={(k) => { if (k === "phai_sinh") { setCarry({ label: info.label, sender_name: info.sender_name, sender_role: info.sender_role, contact_email: f.contact_email || info.contact_email }); window.location.href = "/newphaisinhdemo?fork=phai_sinh"; } }} />}
      <ReleaseIntroStep f={info} setF={setInfo} onNext={introNext} err={introErr} demo={demo} openAi={aiPolicyOpen} hideLabel={embedded} extra={demo && !token && !embedded ? senderCard : null} />
    </div></div>
  );

  const anyLicensed = RIGHTS.some((r) => f.licensed[r.key]);
  const input = { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" };
  return (
    <form onSubmit={submit} style={wrap} autoComplete="off" className={`rf-shell${help ? " rf-help" : ""}`}>{mailAsk && (
      <div role="dialog" aria-modal="true" onClick={() => answerMail(false)} style={{ position: "fixed", inset: 0, zIndex: 90, background: "rgba(0,0,0,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", color: "#222", borderRadius: 16, padding: "20px 18px", maxWidth: 460, width: "100%", boxShadow: "0 12px 40px rgba(0,0,0,.3)" }}>
          <div style={{ fontSize: 28, lineHeight: 1 }}>✉️</div>
          <h3 style={{ margin: "10px 0 6px", fontSize: 19, color: OR_DK }}>{L("Xác nhận thông tin và gửi email")}</h3>
          <p style={{ margin: "0 0 6px", fontSize: 14.5, lineHeight: 1.5 }}>{L("Bấm xác nhận sẽ GỬI EMAIL:")} <b>{mailAsk.what}</b></p>
          <ul style={{ margin: "0 0 10px", paddingLeft: 20, fontSize: 14.5 }}>{mailAsk.to.map((t, i) => <li key={i}><b>{t}</b></li>)}</ul>
          <p style={{ margin: "0 0 14px", fontSize: 13, color: "#777" }}>{L("Chỉ bấm xác nhận khi đúng là bạn muốn gửi. Bấm Hủy để quay lại, không có email nào được gửi.")}</p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" autoFocus onClick={() => answerMail(true)} style={{ flex: "1 1 200px", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>{L("Xác nhận & gửi email")}</button>
            <button type="button" onClick={() => answerMail(false)} style={{ flex: "0 1 110px", padding: "14px", background: "#fff", color: "#333", border: "1px solid #ccc", borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{L("Hủy")}</button>
          </div>
        </div>
      </div>
    )}<div style={inner}>
      <input ref={hp} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
        <b style={{ letterSpacing: 1 }}>VIEENT</b><button type="button" onClick={() => setHelp((h) => !h)} aria-pressed={help} title={L("Bấm để xem hướng dẫn điền form")} style={{ color: help ? OR_DK : "#555", fontSize: 13, fontWeight: 700, background: help ? "#fdeadd" : "none", border: `1px dashed ${help ? OR : "#bbb"}`, borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }}>{L("ⓘ Hướng dẫn khai báo bản quyền · Ca khúc mới")}</button>
      </div>
      <span style={{ background: OR, color: "#fff", fontWeight: 800, padding: "8px 18px", borderRadius: 20, fontSize: 14, display: "inline-block" }}>{L("FORM KHAI BÁO")}</span>
      {draftBox}
      {reopenBox}
      {infoOn && (embedded || inlineIntro) && (
        <div id="prod-card" style={{ margin: "12px 0 4px" }}>
          <ProductCard f={info} setF={setInfo} hideLabel={embedded} />
          {introErr && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", marginBottom: 14, fontWeight: 600 }}>{introErr}</div>}
        </div>)}
      {infoOn && !embedded && !inlineIntro && <button type="button" onClick={() => goStep(0)} style={{ border: "none", background: "none", color: OR_DK, fontWeight: 700, cursor: "pointer", padding: "10px 0 0", fontFamily: "inherit" }}>← {info.label || "Label"} · {info.release_type || L("Loại hình")} {L("(sửa)")}</button>}
      <h1 style={{ fontSize: 34, margin: "14px 0 4px", lineHeight: 1.15 }}>{infoOn ? L("Xác nhận bản quyền & thông tin phát hành") : L("Khai báo bản quyền ca khúc mới")}</h1>
      {/* Round 649 — phone shell: nothing may be wider than the screen; text wraps instead of clipping; 16px inputs stop iOS zooming */}
      <style>{INFO_MOBILE_CSS}</style>
      <style>{`
        html, body { overflow-x: hidden; }
        .rf-shell, .rf-shell * { box-sizing: border-box; min-width: 0; }
        .rf-shell { overflow-wrap: anywhere; word-break: normal; -webkit-text-size-adjust: 100%; }
        .rf-shell input, .rf-shell textarea, .rf-shell select, .rf-shell button { max-width: 100%; font-size: 16px; }
        .rf-shell h1 { overflow-wrap: break-word; }
        @media (max-width: 560px) {
          .rf-shell { padding: 12px 10px 40px !important; }
          .rf-shell h1 { font-size: 25px !important; line-height: 1.2 !important; }
          .rf-shell h2 { font-size: 18px !important; }
          .rf-shell label { flex: 1 1 100% !important; }
          .rf-shell div[style*="flex: 1 1 200px"] { flex: 1 1 100% !important; }
          .rf-shell input[inputmode="numeric"] { letter-spacing: 6px !important; font-size: 22px !important; }
          .rf-shell input[type="date"], .rf-shell input[data-date] { min-height: 44px; }
          .rf-shell button { min-height: 44px; }
        }
        .rf-help input::placeholder, .rf-help textarea::placeholder { color: #d12a1c; opacity: 0.85; font-weight: 600; }
      `}</style>
      <p style={{ color: "#555", marginTop: 0 }}>{L("Vui lòng điền và tích đủ các mục.")}{help && <b style={{ color: "#d12a1c" }}> {L("Đang bật hướng dẫn: chữ đỏ trong ô là gợi ý cần điền.")}</b>}</p>

      <div style={card}>
        <Num id="sec-meta" n={1} title={L("Thông tin metadata")} />
        {infoOn
          ? <InfoPasteImport f={info} setF={setInfo} extraApply={(p) => setF((o) => { const n = { ...o }; META_KEYS.forEach((k) => { if (p[k]) n[k] = p[k]; }); return n; })} />
          : <InfoPasteImport onlyKeys={META_KEYS} extraApply={(p) => setF((o) => { const n = { ...o }; META_KEYS.forEach((k) => { if (p[k]) n[k] = p[k]; }); return n; })} />}
        {metaOrder.map((m) => {
          const val = m.store === "info" ? (info[m.key] || "") : (f[m.key] || "");
          const put = (v) => (m.store === "info" ? setInfo((o) => ({ ...o, [m.key]: v })) : set(m.key, v));
          const twin = m.copy ? metaOrder.find((x) => x.key === m.copy) : null;
          const twinVal = twin ? (twin.store === "info" ? (info[twin.key] || "") : (f[twin.key] || "")) : "";
          return (
            <div key={m.key} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                <label style={{ fontWeight: 700, fontSize: 14 }}>{m.label}{m.hint && <> <span style={{ fontWeight: 400, color: "#777", fontSize: 12.5 }}>{m.hint}</span></>}:{m.key === "composer" && <InfoTip text={composerRule()} />}</label>
                {twin && <button type="button" disabled={!String(twinVal).trim()} onClick={() => put(twinVal)} title={L("Chép nội dung từ ô {0} sang ô này", twin.short)}
                  style={{ border: `1px solid ${OR}`, background: "#fff", color: OR_DK, borderRadius: 8, padding: "2px 9px", fontSize: 12, fontWeight: 700, cursor: String(twinVal).trim() ? "pointer" : "default", opacity: String(twinVal).trim() ? 1 : 0.4, fontFamily: "inherit" }}>{L("↤ Giống {0}", twin.short)}</button>}
              </div>
              <div style={{ position: "relative" }}>
                <input style={{ ...input, color: OR_DK, fontWeight: 700 }} value={val} onChange={(e) => put(e.target.value)} maxLength={200}
                  placeholder={help ? HELP[m.key] || "" : ""} autoComplete="off" />
              </div>
            </div>
          );
        })}
        {infoOn && <LyricsField token={infoToken} inboxKey={infoToken ? "" : inboxKey} value={info.lyrics} onChange={(v) => setInfo((o) => ({ ...o, lyrics: v }))} />}
        {infoOn && <AiTaggingBlock f={info} setF={setInfo} onReenter={() => { try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { /* ignore */ } }} onPolicy={() => { setAiPolicyOpen((n) => n + 1); goStep(0); }} />}
      </div>

      {dup?.release && !dup.declared && <div style={{ background: "#eef6ff", border: "1px solid #c7d8f5", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14 }}>{L("Hệ thống nhận ra sản phẩm")} <b>{dup.release.title}</b> {L("của VIEENT — khai báo sẽ được gắn vào sản phẩm này.")}</div>}
      {dup?.declared && !unlock && (
        <div style={{ ...card, border: "2px solid #d12a1c", background: "#fff5f4" }}>
          <div style={{ background: "#d12a1c", color: "#fff", fontWeight: 800, fontSize: 18, borderRadius: 12, padding: "14px 16px", textAlign: "center" }}>{L("Bài hát đã được khai báo, bạn có chắc muốn xoá khai báo cũ?")}</div>
          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            <button type="button" onClick={() => setDupMode("delete")} style={{ flex: 1, minWidth: 180, padding: "12px", fontWeight: 800, fontSize: 15, borderRadius: 12, border: "none", cursor: "pointer", background: dupMode === "delete" ? "#a11" : "#d12a1c", color: "#fff", fontFamily: "inherit" }}>{L("1. Đồng ý xoá")}</button>
            <button type="button" onClick={viewOld} style={{ flex: 1, minWidth: 180, padding: "12px", fontWeight: 800, fontSize: 15, borderRadius: 12, border: "2px solid #d12a1c", cursor: "pointer", background: "#fff", color: "#d12a1c", fontFamily: "inherit" }}>{L("2. Xem lại bản đã khai báo")}</button>
          </div>
          {dupMode === "delete" && (
            <div style={{ marginTop: 12, fontSize: 14 }}>
              <p style={{ margin: "0 0 8px" }}>{L("Hãy nhập email bạn đã dùng để khai báo để xác nhận khai báo trước. Email đã sử dụng là")} <b>{dup.masked || L("(không có)")}</b>{(dup.maskedAlt || []).length > 0 && <> {L("hoặc email khác VIEENT đã cho phép:")} <b>{dup.maskedAlt.join(", ")}</b></>}{" "}{L("Nhân viên VIEENT có thể dùng email nội bộ (email đăng nhập hệ thống).")}</p>
              <input type="email" style={input} placeholder={L("Email đã dùng để khai báo")} value={dd.email} onChange={(e) => setDd((d) => ({ ...d, email: e.target.value }))} disabled={!!dd.challenge} />
              <textarea style={{ ...input, marginTop: 8, minHeight: 70 }} placeholder={L("Lý do xoá khai báo cũ")} value={dd.reason} onChange={(e) => setDd((d) => ({ ...d, reason: e.target.value }))} maxLength={500} disabled={!!dd.challenge} />
              {!dd.challenge ? (
                <button type="button" disabled={dd.busy} onClick={sendOldCode} style={{ marginTop: 8, padding: "10px 16px", fontWeight: 800, borderRadius: 10, border: "none", background: "#d12a1c", color: "#fff", cursor: "pointer", fontFamily: "inherit" }}>{dd.busy ? L("Đang gửi…") : L("Gửi mã xác nhận về email cũ")}</button>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>{L("Đã gửi mã 6 số tới")} {dd.maskedTo || dup.masked}{L(". Nhập mã:")}</div>
                  <input inputMode="numeric" maxLength={6} value={dd.code} onChange={(e) => setDd((d) => ({ ...d, code: e.target.value.replace(/\D/g, "").slice(0, 6) }))} placeholder="______" style={{ ...input, fontSize: 24, letterSpacing: 8, textAlign: "center", fontWeight: 800 }} />
                  <button type="button" disabled={dd.busy || dd.code.length !== 6} onClick={verifyOld} style={{ marginTop: 8, padding: "10px 16px", fontWeight: 800, borderRadius: 10, border: "none", background: "#d12a1c", color: "#fff", cursor: "pointer", fontFamily: "inherit" }}>{dd.busy ? L("Đang kiểm tra…") : L("Xác nhận & xoá khai báo cũ")}</button>
                </div>
              )}
            </div>
          )}
          {dupMode === "view" && dd.view && <OldDeclarationView v={dd.view} />}
          {dd.msg && <div style={{ marginTop: 10, color: "#a11", fontWeight: 700 }}>{dd.msg}</div>}
        </div>
      )}
      {unlock && <div style={{ background: "#fff8e6", border: "1px solid #f0d089", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14 }}>{L("Đã xác nhận email cũ. Khai báo mới dưới đây sẽ")} <b>{L("thay thế")}</b> {L("khai báo cũ (bản cũ vẫn được lưu để đối chiếu).")}</div>}

      <div style={locked ? { filter: "blur(3px) grayscale(1)", opacity: 0.45, pointerEvents: "none", userSelect: "none" } : undefined} aria-hidden={locked}>
      {multiRel && <TracksDetail f={info} setF={setInfo} n={2} />}
      <div style={card}>
        <Num id="sec-rights" n={multiRel ? 3 : 2} title={multiRel ? L("Xác nhận quyền — chung cho cả {0}", info.release_type) : L("Xác nhận quyền")} sub={multiRel ? L("Phần này áp dụng chung cho tất cả các track trong {0}. Track nào khác thì ghi chú riêng ở cuối mục.", info.release_type) : undefined} />
        <div style={{ background: "#fdf1e8", border: `1px solid ${BORDER}`, borderRadius: 18, padding: 16 }}>
          <p style={{ marginTop: 0 }}>{L("Tôi cam kết có")} <b>{L("đầy đủ 3 quyền")}</b> {L("để phát hành")} {multiRel ? L("các ca khúc trong {0} này", info.release_type) : L("ca khúc này")}{L(", gồm:")}</p>
          {help && (
            <div style={{ background: "#fff", border: "1px solid #f2b58e", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontSize: 13, lineHeight: 1.55, color: "#d12a1c" }}>
              {RIGHTS.map((r) => <div key={r.key} style={{ marginBottom: 6 }}><b>{r.vi}{rsub(r) ? ` ${rsub(r)}` : ""}:</b> {RIGHT_HELP[r.key]}</div>)}
              {HOW_HELP().map(([k, v]) => <div key={k}><b>{k}:</b> {v}</div>)}
            </div>
          )}
          <div style={{ fontWeight: 700, margin: "10px 0 8px" }}>{L("Các quyền tôi sở hữu:")}</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {RIGHTS.map((r) => <Check key={r.key} on={!!f.owned[r.key]} onChange={(on) => setRight("owned", r.key, on)} label={r.vi} sub={rsub(r)} />)}
          </div>
          <div style={{ fontWeight: 700, margin: "16px 0 8px" }}>{L("Các quyền được cấp phép sử dụng bởi chủ sở hữu quyền:")}</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {RIGHTS.map((r) => (
              <div key={r.key} style={{ flex: "1 1 200px", display: "flex", flexDirection: SHOW_RIGHT_EXPIRY ? "column" : "row", gap: 6 }}>
                <Check on={!!f.licensed[r.key]} onChange={(on) => setRight("licensed", r.key, on)} label={r.vi} sub={rsub(r)} />
                {SHOW_RIGHT_EXPIRY && <label style={{ fontSize: 13, fontWeight: 700, opacity: f.licensed[r.key] ? 1 : 0.45 }}>{L("Thời hạn (có hiệu lực đến ngày):")}
                  <DateInput disabled={!f.licensed[r.key]} value={f.licensed_until[r.key] || ""} onChange={(e) => setF((p) => ({ ...p, licensed_until: { ...p.licensed_until, [r.key]: e.target.value } }))}
                    style={{ width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: f.licensed[r.key] ? "#fff" : "#f3f3f3" }} />
                </label>}
              </div>
            ))}
          </div>
          {SHOW_RIGHT_EXPIRY && help && <div style={{ color: "#d12a1c", fontSize: 12, fontWeight: 600, marginTop: 6 }}>{L("Thời hạn: chọn ngày cuối cùng mà quyền được cấp phép còn hiệu lực. Để trống nếu không giới hạn / chưa rõ.")}</div>}
          <div style={{ background: "#fde3d3", border: "1px solid #f2b58e", color: "#b0390b", fontWeight: 700, borderRadius: 12, padding: "12px 14px", margin: "14px 0", fontSize: 14 }}>
            {L("Đối với các quyền được cấp phép, vui lòng gửi kèm xác nhận từ chủ sở hữu: ảnh chụp màn hình tin nhắn / email hoặc hợp đồng.")}
          </div>
          {anyLicensed && (
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontWeight: 700, fontSize: 14 }}>{L("Link minh chứng từ chủ sở hữu (nếu có — Drive, email, hợp đồng…):")}</label>
              <textarea style={{ ...input, minHeight: 64 }} value={f.proof} onChange={(e) => set("proof", e.target.value)} maxLength={500} placeholder={help ? L("Dán link Drive chứa ảnh chụp tin nhắn / email / hợp đồng, hoặc ghi rõ đã gửi cho ai") : ""} />
              <LinkChips text={f.proof} />
              {(infoToken || (infoOn && inboxKey)) && <div style={{ marginTop: 8 }}><FileSlot token={infoToken} inboxKey={infoToken ? "" : inboxKey} field="proof.image" label={L("Hoặc tải lên ảnh chụp minh chứng (nếu có)")} hint={L("ảnh chụp tin nhắn / email / hợp đồng — được lưu vào thư mục Drive của sản phẩm")} value={f.proof_image} onChange={(v) => set("proof_image", v)} /></div>}
            </div>
          )}
          <div id="e-platforms" style={{ fontWeight: 700, margin: "10px 0 8px" }}>{L("Nền tảng được cấp phép:")}</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Check fit on={f.platforms === "all"} onChange={(on) => set("platforms", on ? "all" : "")} label={L("Tất cả các nền tảng")} />
            <Check fit on={f.platforms === "some"} onChange={(on) => set("platforms", on ? "some" : "")} label={L("Một số nền tảng theo thỏa thuận")} />
          </div>
          {f.platforms === "some" && <input style={{ ...input, marginTop: 8 }} placeholder={L("Nền tảng nào? (ví dụ: Spotify, Zing MP3)")} value={f.platforms_note} onChange={(e) => set("platforms_note", e.target.value)} maxLength={300} />}
          <div id="e-term" style={{ fontWeight: 700, margin: "16px 0 8px" }}>{L("Thời hạn đăng tải bản ghi:")}<InfoTip text={L("Thời gian nghệ sĩ sở hữu hoặc được cấp phép sử dụng bản ghi. Thời hạn VIEENT phát hành vẫn theo hợp đồng đã ký.")} /></div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Check fit on={f.term === "perpetual"} onChange={(on) => set("term", on ? "perpetual" : "")} label={L("Vĩnh viễn")} />
            <Check fit on={f.term === "limited"} onChange={(on) => set("term", on ? "limited" : "")} label={L("Có thời hạn")} />
          </div>
          {f.term === "limited" && (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
              {[["term_from", L("Từ ngày")], ["term_to", L("Đến ngày")]].map(([k, lab]) => (
                <label key={k} style={{ flex: "1 1 200px", fontSize: 13, fontWeight: 700 }}>{lab}:
                  <DateInput value={f[k]} min={k === "term_to" ? f.term_from || undefined : undefined} onChange={(e) => set(k, e.target.value)}
                    style={{ width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: "#fff" }} />
                </label>
              ))}
            </div>
          )}
        </div>
        {multiRel && (info.tracks || []).some((t) => String((typeof t === "string" ? t : t?.title) || "").trim()) && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>{L("Track nào khác phần chung?")}<InfoTip text={L("Nếu một track có chủ sở hữu, quyền được cấp phép, nền tảng hoặc thời hạn khác với phần xác nhận chung ở trên, hãy ghi rõ ở ô của track đó (ví dụ: track 3 là beat mua của producer X, chỉ được cấp phép đến 12/2027). Track nào giống phần chung thì để trống.")} /></div>
            <div style={{ color: "#777", fontSize: 12.5, margin: "4px 0 8px" }}>{L("Mỗi track mặc định giống phần chung ở trên. Bấm vào track để mở và điền riêng nếu track đó khác.")}</div>
            {(info.tracks || []).map((t, i) => { const tt = typeof t === "string" ? { title: t } : (t || {}); if (!String(tt.title || "").trim()) return null; return (
              <TrackRights key={i} n={i + 1} t={tt} input={input} help={help} upd={(patch) => setInfo((o) => ({ ...o, tracks: (o.tracks || []).map((x, xi) => (xi === i ? { ...(typeof x === "string" ? { title: x } : x), ...patch } : x)) }))} />
            ); })}
          </div>
        )}
      </div>

      {infoOn && <ReleaseInfoSections token={infoToken} inboxKey={infoToken ? "" : inboxKey} f={info} setF={setInfo} genreOpts={genreOpts} n0={multiRel ? 4 : 3} core={false} modern />}

      {infoOn && <TermsBlock />}

      <div style={card}>
        <Num id="sec-sender" n={infoOn ? (multiRel ? 4 : 3) + infoSectionCount(info) : 3} title={L("Thông tin người gửi")} />
        <div>
          <label style={{ fontWeight: 700, fontSize: 14 }}>{L("Tên Người Gửi Thông Tin (bắt buộc):")}</label>
          <input style={{ width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" }} value={info.sender_name || ""} onChange={(e) => setInfo((o) => ({ ...o, sender_name: e.target.value }))} maxLength={120} placeholder={L("Họ và tên người điền form")} autoComplete="name" />
        </div>
        <div style={{ marginTop: 16 }}>
          <RolePicker value={info.sender_role || ""} onChange={(v) => setInfo((o) => ({ ...o, sender_role: v }))} />
        </div>
        <div style={{ marginTop: 16 }}>
          <label style={{ fontWeight: 700, fontSize: 14 }}>{L("Email của bạn (bắt buộc — bản ghi nhận khai báo sẽ gửi về đây):")}</label>
          <input type="email" inputMode="email" style={{ width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" }}
            value={f.contact_email} onChange={(e) => set("contact_email", e.target.value)} maxLength={120} placeholder="ten@email.com" autoComplete="email"
            title={L("Bản khai báo (PDF) sẽ được gửi về email này.")} />
        </div>
      </div>

      <label id="ck-consent" style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "0 0 14px", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" }}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" }} />
        <span>{L("Tôi đồng ý cho VIEENT ghi nhận thiết bị, nền tảng và thời gian khi tôi gửi khai báo này — chỉ nhằm mục đích xác định người khai báo.")}</span>
      </label>
      <label id="ck-truth" style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "0 0 14px", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" }}>
        <input type="checkbox" checked={agreeTruth} onChange={(e) => setAgreeTruth(e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" }} />
        <span>{L("Tôi cam kết các thông tin khai báo là chính xác; tôi là chủ sở hữu hoặc được ủy quyền hợp pháp đối với toàn bộ nội dung đã gửi. Tôi chịu hoàn toàn trách nhiệm trước pháp luật đối với mọi khiếu nại, tranh chấp phát sinh liên quan đến nội dung đã khai báo, và hiểu rằng VIEENT có quyền từ chối, tạm ngưng phân phối hoặc gỡ bỏ nội dung nếu phát hiện thông tin không chính xác hoặc có tranh chấp bản quyền.")}</span>
      </label>
      <label id="ck-terms" style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "0 0 14px", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" }}>
        <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" }} />
        <span>{L("Tôi đã đọc và đồng ý với")} <a href={TERMS_URL || "#terms-block"} target={TERMS_URL ? "_blank" : undefined} rel="noreferrer" onClick={TERMS_URL ? undefined : openTerms} style={{ color: OR_DK, textDecoration: "underline" }}>{L("Điều khoản sử dụng")}</a>, <a href={COPYRIGHT_POLICY_URL || "#terms-block"} target={COPYRIGHT_POLICY_URL ? "_blank" : undefined} rel="noreferrer" onClick={COPYRIGHT_POLICY_URL ? undefined : openTerms} style={{ color: OR_DK, textDecoration: "underline" }}>{L("Chính sách bản quyền")}</a> {L("và")} <a href="#terms-block" onClick={openTerms} style={{ color: OR_DK, textDecoration: "underline" }}>{L("Quy định phát hành nhạc có sử dụng AI")}</a> {L("của VIEENT.")}</span>
      </label>
      {unlock && (
        <div id="e-reason" style={{ marginBottom: 14 }}>
          <label style={{ fontWeight: 700, fontSize: 14 }}>{L("Lý do thay đổi khai báo:")}</label>
          <textarea style={{ ...input, minHeight: 70 }} value={changeReason} onChange={(e) => setChangeReason(e.target.value)} maxLength={500} placeholder={L("Vì sao bạn khai báo lại?")} />
        </div>
      )}
      <div style={{ background: "#fff7ed", border: "1px solid #f5d9c3", color: "#9a3412", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14, fontWeight: 600 }}>{L("ⓘ Nếu bạn không nhận được bản ghi nhận khai báo gửi về email, bạn có thể liên hệ quản lý đối tác trực tiếp để được hỗ trợ nha")}</div>
      {errList.length > 0 && (
        <div role="alert" style={{ position: "fixed", left: 12, right: 12, bottom: 12, maxWidth: 680, margin: "0 auto", zIndex: 50, maxHeight: "40vh", overflowY: "auto", background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 14, padding: "12px 38px 12px 14px", fontWeight: 600, fontSize: 14, boxShadow: "0 6px 24px rgba(0,0,0,.18)" }}>
          <button type="button" aria-label={L("Đóng")} onClick={() => { setErrList([]); clearErrMarks(); }} style={{ position: "absolute", top: 6, right: 8, border: "none", background: "none", color: "#a11", fontSize: 20, cursor: "pointer", lineHeight: 1 }}>×</button>
          {errList.length > 1 && <div style={{ marginBottom: 6 }}>{L("Còn")} {errList.length} {L("mục cần sửa (bấm vào từng mục để đến chỗ cần sửa):")}</div>}
          <ol style={{ margin: 0, paddingLeft: errList.length > 1 ? 20 : 0, listStyle: errList.length > 1 ? "decimal" : "none" }}>
            {errList.map((x, i) => <li key={i} style={{ margin: "4px 0" }}><a href="#" onClick={(e) => { e.preventDefault(); goToErr(x.key, x.target); }} style={{ color: "#a11", textDecoration: "underline" }}>{x.msg}</a></li>)}
          </ol>
        </div>
      )}
      {err && <div style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", marginBottom: 14, fontWeight: 600 }}>{err}
        {result?.failed && <div style={{ marginTop: 6 }}><a href={result.pdfBlobUrl} download="Khai-bao-ban-quyen.pdf" style={{ color: OR_DK }}>{L("Tải file PDF vừa tạo")}</a></div>}</div>}
      <button type="submit" disabled={busy} style={{ width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: busy ? "wait" : "pointer", opacity: busy ? 0.7 : 1 }}>
        {busy ? (stage || L("Đang xử lý…")) : L("Gửi khai báo")}
      </button>
      <p style={{ marginTop: 18, borderTop: "2px solid #222", paddingTop: 12, fontWeight: 700 }}><span style={{ color: OR_DK }}>{L("Lưu ý:")}</span> {L("Thiếu xác nhận nào, bài hát sẽ chưa được phát hành.")}</p>
    </div></div></form>
  );
}
