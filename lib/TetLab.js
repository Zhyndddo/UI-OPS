"use client";

import { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { chime, crackle } from "./tetSound";
import styles from "./TetDecor.module.css";

// Round 896 — Tết "lab": preview of the extras for DEV accounts only (nothing is saved to the database, the wishes are sample data):
//   🌸 a mai / đào tree bottom-left — every blossom is a person, click it for their wish, "Nhận lì xì" for a little shower of red envelopes
//   ✍️ write your own wish (kept in this browser only)   🎨 Tết colours for the whole app   🔔 sound on/off (bell)   🧨 firecracker crackle
// To remove: delete this file, tetSound.js, the <TetLab /> line in TetDecor.js and the .labBar … .modal block of TetDecor.module.css + the [data-tettheme] block in globals.css.
const SAMPLE = [
  "Chúc cả nhà năm mới an khang, ticket luôn xanh, deadline luôn lùi 🧧",
  "Năm Mùi chúc team hit nổ liên hoàn, stream tăng như đê vỡ 🚀",
  "Mong năm mới không còn file thiếu credit nào cả 🙏",
  "Chúc mọi người ăn Tết no nê, sức khoẻ dồi dào ❤️",
  "Lì xì năm nay xin phép nhận bằng stream nhé 😄",
  "Chúc các nghệ sĩ của VIEENT năm mới bình an, sáng tác thật nhiều bài hay 🎶",
  "An khang thịnh vượng, vạn sự như ý!",
  "Chúc bộ phận AR mùa Tết ít báo cáo, nhiều giấc ngủ 😴",
  "Cầu cho server ngày Tết luôn xanh và không có cảnh báo nào 🟢",
  "Năm mới tiền vào như nước, ticket ra như mưa 💰",
  "Chúc team Marketing: mỗi video một triệu view 🎬",
  "Xuân sang đón lộc, hạnh phúc ngập tràn 🌸",
];
// blossom positions on the branches (viewBox 100 x 130)
const POINTS = [[88, 70], [78, 86], [70, 76], [14, 52], [24, 70], [34, 60], [70, 38], [60, 56], [66, 46], [22, 20], [30, 36], [26, 28], [52, 12], [48, 28], [42, 20], [56, 22]];
const KEY = "tetLab";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } };
const write = (patch) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch })); } catch (e) { /* ignore */ } };

function Flower({ x, y, color, center, onClick, title, bud }) {
  return (
    <g className={`${styles.bloom} ${bud ? styles.bud : ""}`} onClick={onClick} style={{ animationDelay: `${((x * 7 + y * 3) % 30) / 10}s` }}>
      <title>{title}</title>
      {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx={x} cy={y - 3.6} rx="2.6" ry="3.4" fill={color} stroke="rgba(0,0,0,0.12)" strokeWidth="0.3" transform={`rotate(${r} ${x} ${y})`} />)}
      <circle cx={x} cy={y} r="1.5" fill={center} />
      <circle cx={x} cy={y} r="6" fill="transparent" />
    </g>
  );
}

export default function TetLab() {
  const { realProfile } = useAuth();
  const [ready, setReady] = useState(false);
  const [tree, setTree] = useState(true);
  const [theme, setTheme] = useState(false);
  const [sound, setSound] = useState(true);
  const [mine, setMine] = useState([]);
  const [card, setCard] = useState(null);     // index of the open wish
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    const s = read();
    if (s.tree === false) setTree(false);
    if (s.theme === true) setTheme(true);
    if (s.sound === false) setSound(false);
    if (Array.isArray(s.mine)) setMine(s.mine.slice(0, 2));
    setReady(true);
  }, []);
  const isLab = !!realProfile && realProfile.role === "dev";
  useEffect(() => {
    if (!isLab || !theme) return undefined;
    document.documentElement.setAttribute("data-tettheme", "1");
    return () => document.documentElement.removeAttribute("data-tettheme");
  }, [isLab, theme]);
  if (!ready || !isLab) return null;

  const wishes = [...SAMPLE.map((w, i) => ({ who: `Thành viên ${i + 1}`, w })), ...mine.map((w) => ({ who: "Tôi", w }))];
  const ring = () => { if (sound) chime(0.5); };
  const open = (i) => { setCard(card === i ? null : i); ring(); };
  const lixi = () => { setBurst((b) => b + 1); ring(); };
  const save = () => {
    const w = draft.trim().slice(0, 200); if (!w) return;
    const next = [...mine, w].slice(-2); setMine(next); write({ mine: next }); setDraft(""); setWriting(false); ring();
  };
  const flip = (k, v, set) => { set(v); write({ [k]: v }); };

  return (
    <>
      <div className={styles.labBar}>
        <button type="button" className={styles.labBtn} data-off={tree ? "0" : "1"} title="Cây mai / đào có lời chúc (bản xem thử)" onClick={() => flip("tree", !tree, setTree)}>🌸</button>
        <button type="button" className={styles.labBtn} title="Viết lời chúc của tôi (chỉ lưu trong trình duyệt này)" onClick={() => setWriting(true)}>✍️</button>
        <button type="button" className={styles.labBtn} data-off={theme ? "0" : "1"} title="Màu giao diện Tết (đỏ vàng) cho cả app" onClick={() => flip("theme", !theme, setTheme)}>🎨</button>
        <button type="button" className={styles.labBtn} data-off={sound ? "0" : "1"} title={sound ? "Tắt tiếng chuông" : "Bật tiếng chuông"} onClick={() => { const v = !sound; flip("sound", v, setSound); if (v) chime(0.5); }}>{sound ? "🔔" : "🔕"}</button>
        <button type="button" className={styles.labBtn} title="Pháo nổ!" onClick={() => crackle(0.5)}>🧨</button>
        <span className={styles.labTag}>Bản xem thử · chỉ tài khoản dev</span>
      </div>

      {tree && (
        <div className={styles.treeWrap}>
          {card != null && wishes[card] && (
            <div className={styles.card} role="dialog" aria-label="Lời chúc">
              <b>{wishes[card].who}</b>
              {wishes[card].w}
              <div><button type="button" onClick={lixi}>🧧 Nhận lì xì</button> <button type="button" onClick={() => setCard(null)} style={{ background: "#fff", color: "#b3151c" }}>Đóng</button></div>
            </div>
          )}
          <svg className={styles.tree} viewBox="0 0 100 130" role="img" aria-label="Cây mai đào">
            <g fill="none" stroke="#6b3a1c" strokeLinecap="round">
              <path d="M52 128 C50 108 56 92 48 74 C44 64 40 56 34 44" strokeWidth="4" />
              <path d="M50 100 C62 96 72 92 78 86 C84 80 86 76 88 70" strokeWidth="2" />
              <path d="M48 80 C38 76 30 74 24 70 C18 64 15 58 14 52" strokeWidth="2" />
              <path d="M47 72 C54 66 58 60 60 56 C64 50 68 44 70 38" strokeWidth="1.8" />
              <path d="M40 56 C34 48 30 42 30 36 C28 30 24 24 22 20" strokeWidth="1.8" />
              <path d="M36 46 C44 40 48 34 48 28 C50 22 52 16 52 12" strokeWidth="1.6" />
            </g>
            <rect x="40" y="124" width="24" height="5" rx="2" fill="#a0541f" />
            {POINTS.map(([x, y], i) => {
              const lit = i < wishes.length, mai = i % 2 === 0;
              return <Flower key={i} x={x} y={y} bud={!lit} color={mai ? "#ffd23f" : "#ff9db8"} center={mai ? "#d9480f" : "#c2255c"} title={lit ? `${wishes[i].who}: bấm để xem lời chúc` : "Chưa có lời chúc"} onClick={lit ? () => open(i) : undefined} />;
            })}
          </svg>
        </div>
      )}

      {burst > 0 && Array.from({ length: 9 }, (_, k) => (
        <span key={`${burst}-${k}`} className={styles.coin} style={{ left: `${300 + k * 22}px`, "--dx": `${(k - 4) * 14}px`, "--rot": `${(k % 2 ? 1 : -1) * (30 + k * 9)}deg`, animationDelay: `${k * 0.06}s` }}>🧧</span>
      ))}

      {writing && (
        <div className={styles.modalBg} onClick={() => setWriting(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Lời chúc của tôi">
            <b>🌸 Lời chúc Tết của tôi</b>
            <p style={{ fontSize: 12, margin: "4px 0 8px" }}>Bản xem thử: lời chúc chỉ lưu trong trình duyệt này (tối đa 2 lời), chưa đưa lên cây của cả nhà.</p>
            <textarea value={draft} maxLength={200} onChange={(e) => setDraft(e.target.value)} placeholder="Chúc năm mới…" />
            {mine.length > 0 && <div style={{ fontSize: 12, marginTop: 6 }}>Đã có: {mine.map((w, i) => <div key={i}>• {w}</div>)}</div>}
            <div className={styles.row}><button type="button" onClick={() => setWriting(false)}>Đóng</button><button type="button" className={styles.go} onClick={save}>Treo lên cây</button></div>
          </div>
        </div>
      )}
    </>
  );
}
