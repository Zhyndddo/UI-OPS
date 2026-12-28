"use client";

import { useEffect, useMemo, useState } from "react";
import { CHIP, ME, ZODIAC, PITY, shortHash } from "./tetChips";
import { chime } from "./tetSound";
import S from "./TetLab.module.css";

// Round 897 — red packages (each holds one zodiac chip), the merchant's old grocery booth, and the sticker chips. PREVIEW: dev accounts only, data kept in this browser.
export function ChipSticker({ id, size = 78, locked = false, glow = false }) {
  const z = CHIP[id];
  if (!z) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={`${locked ? S.locked : ""} ${glow ? S.chipGlow : ""}`.trim()} role="img" aria-label={`${z.vn} — ${z.name}`}>
      <defs>
        <linearGradient id={`sh-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.18" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill="#fff" stroke="#1d1d1d" strokeOpacity="0.35" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="42" fill={z.color} />
      <circle cx="50" cy="50" r="42" fill={`url(#sh-${id})`} />
      <circle cx="50" cy="50" r="37" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.2" strokeDasharray="2 4" />
      <text x="50" y="58" textAnchor="middle" fontSize="40" style={{ filter: locked ? "grayscale(1)" : "none" }}>{locked ? "❓" : z.emoji}</text>
      <path d="M14 70 Q50 84 86 70 L86 84 Q50 98 14 84Z" fill="#c4161c" stroke="#ffc83d" strokeWidth="1.5" />
      <text x="50" y="86" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff4d6" fontFamily="Georgia, serif">{locked ? "???" : z.vn}</text>
    </svg>
  );
}

const Pack = () => (
  <svg viewBox="0 0 44 44" aria-hidden="true"><rect x="5" y="9" width="34" height="32" rx="4" fill="#d62828" stroke="#8f1017" strokeWidth="1.2" /><rect x="5" y="9" width="34" height="9" rx="4" fill="#e63c3c" /><rect x="19" y="9" width="6" height="32" fill="#ffc83d" /><path d="M22 9 C16 1 8 4 14 9 M22 9 C28 1 36 4 30 9" fill="none" stroke="#ffc83d" strokeWidth="2.2" strokeLinecap="round" /><circle cx="22" cy="25" r="5" fill="#ffc83d" /><text x="22" y="28" textAnchor="middle" fontSize="8" fontWeight="700" fill="#8f1017">福</text></svg>
);

const SAY = ["Chào cháu! Tiệm bác có đủ hết, nhưng hôm nay chỉ nhận trao đổi chip con giáp thôi nhé.", "Kẹo dừa Bến Tre đấy, ngọt thanh, cháu ngửi thử xem!", "Bánh quy bơ này giòn tan, để dành đón khách ngày Tết.", "Nước ngọt ướp lạnh đây, nhưng bác chỉ nhận xu may mắn thôi 😄", "Hạt dưa, hạt bí, hạt dẻ — Tết mà thiếu là mất vui.", "Mứt gừng, mứt dừa… bác tự tay sên đấy.", "Ai gom đủ 12 con giáp, bác có quà riêng cho!", "Đừng quên: chip trùng thì đem qua quầy trao đổi."];
const SHELVES = [
  [["🍬", "Kẹo dừa"], ["🍭", "Kẹo mút"], ["🍫", "Sô cô la"], ["🍡", "Bánh dẻo"], ["🍘", "Bánh gạo"]],
  [["🍪", "Bánh quy"], ["🥜", "Hạt dưa"], ["🌰", "Hạt dẻ"], ["🍿", "Bắp rang"], ["🥠", "Bánh may mắn"]],
  [["🥤", "Nước ngọt"], ["🧃", "Nước cam"], ["🍊", "Quýt"], ["🍵", "Trà sen"], ["🥥", "Dừa tươi"]],
];
const NPC = ["Thành viên 2", "Thành viên 4", "Thành viên 5", "Thành viên 7", "Thành viên 9", "Thành viên 11"];
const KIND = { mint: "phát hành", trade: "trao đổi" };

const PACK_COLORS = ["#d62828", "#1e6fd9", "#ffc83d", "#2e9e4f", "#ff7a1a", "#c4161c", "#1aa6c8"];
// hanging strings of snack packets, like the shopfront in the photos
function PackWall({ side }) {
  return (
    <div className={`${S.packs} ${side === "L" ? S.packsL : S.packsR}`} aria-hidden="true">
      {[0, 1, 2].map((c) => (
        <div key={c} className={S.packCol} style={{ animationDelay: `${-(c * 0.9 + (side === "L" ? 0 : 1.3))}s` }}>
          {Array.from({ length: 7 + ((c + (side === "L" ? 0 : 1)) % 3) }, (_, i) => { const k = PACK_COLORS[(i * 3 + c * 2 + (side === "L" ? 0 : 4)) % PACK_COLORS.length]; return <i key={i} style={{ background: `linear-gradient(90deg, ${k} 0 62%, rgba(255,255,255,0.55) 62% 70%, ${k} 70%)` }} />; })}
        </div>
      ))}
    </div>
  );
}

export function Booth({ chips, onClose }) {
  const { st, tokens, have, trade, verify, reset } = chips;
  const [tab, setTab] = useState("col");
  const [say, setSay] = useState(SAY[0]);
  const [sel, setSel] = useState(null);       // chip whose tokens are shown
  const [seed, setSeed] = useState(1);
  const [ver, setVer] = useState(null);
  const [busy, setBusy] = useState(false);
  const owned = ZODIAC.filter((z) => have[z.id]).length;
  const mine = useMemo(() => tokens.filter((t) => t.owner === ME), [tokens]);
  const offers = useMemo(() => {
    const spare = ZODIAC.filter((z) => (have[z.id] || 0) > 1).map((z) => z.id);
    const miss = ZODIAC.filter((z) => !have[z.id]).map((z) => z.id);
    const pool = miss.length ? miss : ZODIAC.map((z) => z.id);
    let s = seed * 9301 + 49297; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    return NPC.slice(0, 4).map((npc, i) => ({ npc, give: pool[Math.floor(r() * pool.length)], want: spare.length ? spare[Math.floor(r() * spare.length)] : null, k: i }));
  }, [have, seed]);
  const doTrade = async (o) => {
    const myToken = mine.filter((t) => t.chip === o.want)[0]?.token;
    if (!myToken || busy) return;
    setBusy(true); try { await trade({ npc: o.npc, give: o.give, want: o.want, myToken }); chime(0.5); setSay(`Giao dịch xong với ${o.npc}! Chip mới đã vào túi cháu.`); } finally { setBusy(false); }
  };
  const history = sel ? st.ledger.filter((e) => mine.some((t) => t.chip === sel && t.token === e.token)) : [];
  return (
    <div className={S.noteBg} onClick={onClose}>
      <div className={S.booth} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Tiệm tạp hoá">
        <div className={S.roof}><div className={S.sign}>TẠP HOÁ XUÂN</div></div>
        <button type="button" className={S.close} onClick={onClose} aria-label="Đóng">✕</button>
        <div className={S.stall}>
          <PackWall side="L" />
          <PackWall side="R" />
          <div className={S.shop}>
            <div className={S.keeper} aria-hidden="true">🧓</div>
            <div className={S.say}>{say}</div>
            <svg className={S.vase} viewBox="0 0 70 90" aria-hidden="true"><path d="M35 88 V40 M35 60 L14 34 M35 52 L56 28 M35 70 L18 56" stroke="#6a3c1c" strokeWidth="2.4" fill="none" strokeLinecap="round" /><path d="M24 88 Q22 70 28 62 H42 Q48 70 46 88Z" fill="#f4e6d0" stroke="#a98a5a" /><g fill="#ffd23f" stroke="#e0a800" strokeWidth="0.6">{[[14, 34], [56, 28], [35, 38], [18, 56], [30, 22], [48, 44], [40, 14]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.5" />)}</g><g fill="#d9480f">{[[14, 34], [56, 28], [35, 38], [18, 56], [30, 22], [48, 44], [40, 14]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" />)}</g></svg>
          </div>
          {SHELVES.map((row, i) => (
            <div key={i} className={S.shelf}>
              {row.map(([e, name], k) => <button key={k} type="button" className={S.item} onClick={() => { setSay(SAY[1 + ((i * 5 + k) % (SAY.length - 1))]); chime(0.25); }} title={name}>{e}<small>{name}</small></button>)}
            </div>
          ))}
        </div>
        <div className={S.counter}>
          <div className={S.tabs}>
            {[["col", `🧧 Bộ sưu tập ${owned}/12`], ["trade", "🔁 Trao đổi"], ["ledger", "⛓️ Sổ cái"]].map(([k, l]) => <button key={k} type="button" data-on={tab === k ? "1" : "0"} onClick={() => setTab(k)}>{l}</button>)}
          </div>
          <div className={S.pane}>
            {tab === "col" && (
              <>
                <div className={S.grid12}>
                  {ZODIAC.map((z) => <div key={z.id} className={S.chipCell} onClick={() => setSel(sel === z.id ? null : z.id)}><ChipSticker id={z.id} size={74} locked={!have[z.id]} glow={sel === z.id} />{have[z.id] > 1 && <span className={S.cnt}>x{have[z.id]}</span>}</div>)}
                </div>
                {sel && (
                  <div style={{ marginTop: 10 }}>
                    <b>{CHIP[sel].vn} — {CHIP[sel].name}</b>{!have[sel] && <span> · bạn chưa có chip này</span>}
                    {mine.filter((t) => t.chip === sel).map((t) => <div key={t.token} className={S.mono}>🔗 {t.token}</div>)}
                    {history.length > 0 && <div style={{ marginTop: 4 }}>Lịch sử: {history.map((e) => `#${e.i} ${KIND[e.kind]} ${e.from}→${e.to}`).join(" · ")}</div>}
                  </div>
                )}
                {owned === 12
                  ? <div className={`${S.prize} ${S.sheen}`}>🎉 Đủ 12 con giáp! Phần thưởng: (chưa đặt — bạn quyết định)</div>
                  : <div style={{ marginTop: 10, fontSize: 12 }}>Còn thiếu {12 - owned} con giáp. Mỗi gói lì xì tìm được có một chip; sau {PITY.boostAt} gói không có chip mới, cơ hội có chip mới tăng dần, và sau {PITY.guaranteeAt} gói thì gói kế tiếp chắc chắn có chip mới. Gói đã mở không mới: <b>{st.dry}</b>.</div>}
              </>
            )}
            {tab === "trade" && (
              <>
                <div style={{ marginBottom: 8, fontSize: 12 }}>Chỉ đổi chip <b>trùng</b> (bạn có từ 2 chip cùng loại trở lên). Các bạn đổi dưới đây là mô phỏng.</div>
                {offers.map((o) => (
                  <div key={o.k} className={S.offer}>
                    <b style={{ minWidth: 92 }}>{o.npc}</b>
                    <ChipSticker id={o.give} size={46} /> <span>⇄</span>
                    {o.want ? <ChipSticker id={o.want} size={46} /> : <i>cần chip trùng của bạn</i>}
                    <button type="button" disabled={!o.want || busy} onClick={() => doTrade(o)}>Đổi</button>
                  </div>
                ))}
                <button type="button" style={{ padding: "5px 12px", borderRadius: 8, border: "1px solid #b3151c", background: "#fff", color: "#b3151c", fontWeight: 700, cursor: "pointer" }} onClick={() => setSeed((x) => x + 1)}>Làm mới đề nghị</button>
              </>
            )}
            {tab === "ledger" && (
              <>
                <div style={{ marginBottom: 6, fontSize: 12 }}>Mỗi chip là một token có mã riêng; sổ cái ghi ai giữ token nào. Mỗi dòng mang mã băm của dòng trước, nên sửa một dòng cũ sẽ làm hỏng cả chuỗi phía sau. Ảnh chip sẽ lưu trên Google Drive, sổ cái chỉ giữ mã token. <i>(Bản xem thử: dữ liệu ở trình duyệt này.)</i></div>
                <button type="button" style={{ padding: "5px 12px", borderRadius: 8, border: "1px solid #b3151c", background: "#d62828", color: "#fff", fontWeight: 700, cursor: "pointer" }} onClick={async () => setVer(await verify())}>Xác minh chuỗi</button>
                {ver && <span style={{ marginLeft: 8, fontWeight: 700 }}>{ver.ok ? `✅ Chuỗi hợp lệ (${st.ledger.length} dòng)` : `❌ Chuỗi bị sửa tại dòng ${ver.at}`}</span>}
                <div style={{ marginTop: 8, maxHeight: 230, overflow: "auto" }}>
                  {st.ledger.length === 0 && <i>Chưa có dòng nào — tìm gói lì xì đầu tiên!</i>}
                  {[...st.ledger].reverse().slice(0, 40).map((e) => <div key={e.i} className={`${S.entry} ${S.mono}`}>#{e.i} {KIND[e.kind]} · {e.token} · {e.from} → {e.to}<br />⛓ {shortHash(e.prev)} → {shortHash(e.hash)}</div>)}
                </div>
                <div style={{ marginTop: 10 }}><button type="button" style={{ padding: "4px 10px", borderRadius: 8, border: "1px solid #999", background: "#fff", color: "#666", cursor: "pointer", fontSize: 12 }} onClick={() => { if (window.confirm("Xoá toàn bộ chip và sổ cái thử trong trình duyệt này?")) reset(); }}>Xoá dữ liệu thử</button></div>
              </>
            )}
          </div>
        </div>
        <div className={S.base} aria-hidden="true">
          <svg viewBox="0 0 120 120" width="96" height="96"><circle cx="60" cy="60" r="54" fill="none" stroke="#3b2210" strokeWidth="7" /><circle cx="60" cy="60" r="8" fill="#3b2210" />{Array.from({ length: 12 }, (_, i) => <line key={i} x1="60" y1="60" x2={60 + 52 * Math.cos((i * Math.PI) / 6)} y2={60 + 52 * Math.sin((i * Math.PI) / 6)} stroke="#5a3418" strokeWidth="3" />)}</svg>
          <span className={S.stool} /><span className={`${S.stool} ${S.blue}`} /><span className={S.stool} />
        </div>
      </div>
    </div>
  );
}

// the hidden package: only its top edge peeks out of the bottom of the window; clicking opens it
export function HiddenPackage({ left, onFind }) {
  return <button type="button" className={S.hidPack} style={{ left, background: "none", border: 0, padding: 0 }} onClick={onFind} aria-label="Gói lì xì bí ẩn"><Pack /></button>;
}
export function TreePackage({ onOpen }) {
  return <button type="button" className={S.treePack} onClick={onOpen} title="Thương nhân bí ẩn — bấm để vào tiệm" aria-label="Tiệm tạp hoá"><Pack /></button>;
}

export function Reveal({ found, onClose }) {
  useEffect(() => { chime(0.6); }, []);
  const z = CHIP[found.id];
  return (
    <div className={S.noteBg} onClick={onClose}>
      <div className={S.note} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Chip mới">
        <div style={{ fontSize: 15 }}>🧧 Bạn mở được gói lì xì!</div>
        <div style={{ margin: "8px 0" }}><ChipSticker id={found.id} size={130} glow={found.isNew} /></div>
        <b>{z.vn} — {z.name}</b>
        <div style={{ fontSize: 14, marginTop: 4 }}>{found.isNew ? "✨ Chip MỚI trong bộ sưu tập!" : "Chip trùng — đem qua quầy trao đổi nhé."}</div>
        <small>Mã token: {found.token}{found.dryBefore >= PITY.boostAt ? ` · đã ${found.dryBefore} gói không mới nên cơ hội được cộng thêm` : ""}</small>
        <div><button type="button" onClick={onClose}>Cất vào túi</button></div>
      </div>
    </div>
  );
}
