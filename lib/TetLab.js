"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { chime, crackle } from "./tetSound";
import TetBranch, { NOTES } from "./TetBranch";
import TetRadio from "./TetRadio";
import TetBonsai, { Lantern } from "./TetBonsai";
import { Booth, HiddenPackage, Reveal, TreePackage } from "./TetBooth";
import useTetChips from "./useTetChips";
import styles from "./TetDecor.module.css";
import S from "./TetLab.module.css";

// Round 897 — Tết "lab" (DEV accounts only, nothing goes to the database; state lives in this browser):
//   🌿 woven mai / đào branch on the right (click branch or blossoms = switch yellow ↔ pink)   🌬️ wind after a random number of clicks, bringing a letter
//   special pin buds (unlock by reading the matching letter)   📻 radio (desktop)   🧧 hidden red packages → zodiac chips → merchant booth (package is also on mobile once found)
// To remove: delete this file, TetBranch.js, TetRadio.js, TetBooth.js, useTetChips.js, tetChips.js, tetSound.js, TetLab.module.css, the <TetLab /> line in TetDecor.js and the labBar block of TetDecor.module.css + [data-tettheme] in globals.css.
// Round 903 — the woven branch + the two photo branches are switched OFF for now (a new decoration idea is coming); set true to bring them back (lib/TetBranch.js is untouched)
const SHOW_BRANCH = false;
const WIND_RANGE = [4, 4];              // [min, max] clicks before the wind — fixed at 4 for testing (real values would be e.g. [12, 30])
const KEY = "tetLab2";
const SAMPLE = [
  "Chúc cả nhà năm mới an khang, ticket luôn xanh, deadline luôn lùi 🧧",
  "Năm Mùi chúc team hit nổ liên hoàn, stream tăng như đê vỡ 🚀",
  "Mong năm mới không còn file thiếu credit nào cả 🙏",
  "Chúc mọi người ăn Tết no nê, sức khoẻ dồi dào ❤️",
  "Lì xì năm nay xin phép nhận bằng stream nhé 😄",
  "Chúc các nghệ sĩ của VIEENT năm mới bình an, sáng tác thật nhiều bài hay 🎶",
];
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } };
const write = (patch) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch })); } catch (e) { /* ignore */ } };

export default function TetLab() {
  const { realProfile } = useAuth();
  const chips = useTetChips();
  const [ready, setReady] = useState(false);
  const [desktop, setDesktop] = useState(true);
  const [color, setColor] = useState("mai");
  const [pin, setPin] = useState(null);
  const [unlocked, setUnlocked] = useState({ mai: false, dao: false });
  const [letters, setLetters] = useState([]);
  const [theme, setTheme] = useState(false);
  const [sound, setSound] = useState(true);
  const [radio, setRadio] = useState(false);
  const [mine, setMine] = useState([]);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [wind, setWind] = useState(null);
  const [clicks, setClicks] = useState(0);
  const [target, setTarget] = useState(() => rnd(WIND_RANGE[0], WIND_RANGE[1]));
  const [note, setNote] = useState(null);
  const [pack, setPack] = useState(null);       // hidden package { left }
  const [found, setFound] = useState(null);     // revealed chip
  const [booth, setBooth] = useState(false);
  const [bonsai, setBonsai] = useState(false);   // Round 903 — bonsai popup with 100 red packages
  const [showPack, setShowPack] = useState(true);
  const timer = useRef(null);

  useEffect(() => {
    const s = read();
    if (s.color === "mai" || s.color === "dao") setColor(s.color);
    if (s.pin === "mai" || s.pin === "dao") { setPin(s.pin); setColor(s.pin); }
    if (s.unlocked) setUnlocked({ mai: !!s.unlocked.mai, dao: !!s.unlocked.dao });
    if (Array.isArray(s.letters)) setLetters(s.letters.slice(-6));
    if (s.theme === true) setTheme(true);
    if (s.sound === false) setSound(false);
    if (s.radio === true) setRadio(true);
    if (s.showPack === false) setShowPack(false);
    if (Array.isArray(s.mine)) setMine(s.mine.slice(0, 2));
    setReady(true);
  }, []);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 769px)");
    const on = () => setDesktop(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const isLab = !!realProfile && realProfile.role === "dev";
  useEffect(() => {
    if (!isLab || !theme) return undefined;
    const el = document.documentElement;
    el.setAttribute("data-tettheme", "1");
    // Round 904 — the red-gold colours deepen as Tết gets closer: --tet-heat goes 0 → 1 over the last 40 days before mùng 1 (6/2/2027, Vietnam date)
    try {
      const t = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).split("-").map(Number);
      const days = Math.round((Date.UTC(2027, 1, 6) - Date.UTC(t[0], t[1] - 1, t[2])) / 864e5);
      el.style.setProperty("--tet-heat", String(Math.min(1, Math.max(0, 1 - days / 40)).toFixed(2)));
    } catch (e) { /* default tone */ }
    return () => { el.removeAttribute("data-tettheme"); el.style.removeProperty("--tet-heat"); };
  }, [isLab, theme]);

  // a hidden red package appears now and then (desktop only, none on screen, none while a window is open)
  useEffect(() => {
    if (!isLab || !desktop || pack || found || booth) return undefined;
    timer.current = setTimeout(() => setPack({ left: rnd(8, 82) + "%" }), rnd(40, 110) * 1000);
    return () => clearTimeout(timer.current);
  }, [isLab, desktop, pack, found, booth]);

  const ring = useCallback(() => { if (sound) chime(0.5); }, [sound]);
  const startWind = useCallback((c) => { setWind((w) => w || { id: Date.now(), color: c }); }, []);
  const toggle = () => {
    const next = pin ? pin : (color === "mai" ? "dao" : "mai");
    if (!pin) { setColor(next); write({ color: next }); }
    ring();
    if (!desktop || wind) return;
    const n = clicks + 1;
    if (n >= target) { setClicks(0); setTarget(rnd(WIND_RANGE[0], WIND_RANGE[1])); startWind(next); } else setClicks(n);
  };
  const windDone = (c) => {
    setWind(null);
    setLetters((ls) => {
      const same = ls.filter((x) => x.color === c).slice(-1);           // keep the newest one of this colour, so two (old + new) stay
      const next = [...ls.filter((x) => x.color !== c), ...same, { id: `L${Date.now()}`, color: c, read: false }];
      write({ letters: next }); return next;
    });
  };
  const openLetter = (id) => {
    const l = letters.find((x) => x.id === id); if (!l) return;
    setNote(l); ring();
    const next = letters.map((x) => (x.id === id ? { ...x, read: true } : x));
    setLetters(next);
    const u = { ...unlocked, [l.color]: true }; setUnlocked(u);
    write({ letters: next, unlocked: u });
  };
  const doPin = (c) => {
    const next = pin === c ? null : c;
    setPin(next); if (next) setColor(next);
    write({ pin: next, color: next || color }); ring();
  };
  const flip = (k, v, set) => { set(v); write({ [k]: v }); };
  const save = () => {
    const w = draft.trim().slice(0, 200); if (!w) return;
    const next = [...mine, w].slice(-2); setMine(next); write({ mine: next }); setDraft(""); ring();
  };
  const grab = async () => { setPack(null); const r = await chips.claim(); setFound(r); };

  if (!ready || !isLab) return null;
  return (
    <>
      {SHOW_BRANCH && <TetBranch desktop={desktop} color={color} pin={pin} unlocked={unlocked} letters={letters} onToggle={toggle} onPin={doPin} onOpenLetter={openLetter} wind={desktop ? wind : null} onWindDone={windDone} />}
      {desktop && radio && <TetRadio />}
      {desktop && pack && !found && <HiddenPackage left={pack.left} onFind={grab} />}
      {chips.st.unlocked && showPack && <TreePackage onOpen={() => setBooth(true)} />}
      {booth && <Booth chips={chips} onClose={() => setBooth(false)} />}
      {found && <Reveal found={found} onClose={() => setFound(null)} />}
      {bonsai && <TetBonsai onClose={() => setBonsai(false)} />}
      {desktop && <><Lantern className={`${S.topLan} ${S.topLanL}`} uid="tlL" /><Lantern className={`${S.topLan} ${S.topLanR}`} uid="tlR" /></>}
      {!bonsai && <button type="button" className={S.spark} title="Mở cây mai đào · 100 bao lì xì (mỗi ngày một bao)" aria-label="Mở cây mai đào, 100 bao lì xì" onClick={() => setBonsai(true)}><span aria-hidden="true">🧧</span></button>}

      <div className={styles.labBar}>
        {desktop && <button type="button" className={styles.labBtn} data-off={radio ? "0" : "1"} title="Tivi Tết (YouTube)" onClick={() => flip("radio", !radio, setRadio)}>📺</button>}
        {desktop && SHOW_BRANCH && <button type="button" className={styles.labBtn} title={`Thử gió ngay (đếm ${clicks}/${target} lần bấm cành)`} onClick={() => { if (!wind) startWind(color); }}>🌬️</button>}
        {desktop && <button type="button" className={styles.labBtn} title="Thử: thả một gói lì xì bí ẩn" onClick={() => setPack({ left: rnd(10, 80) + "%" })}>📦</button>}
        {chips.st.unlocked && <button type="button" className={styles.labBtn} data-off={showPack ? "0" : "1"} title={showPack ? "Ẩn gói lì xì thương nhân" : "Hiện gói lì xì thương nhân (dính thanh trên cùng)"} onClick={() => flip("showPack", !showPack, setShowPack)}>🧧</button>}
        <button type="button" className={styles.labBtn} title="Lời chúc Tết" onClick={() => setWriting(true)}>✍️</button>
        <button type="button" className={styles.labBtn} title="Cây mai / đào bonsai · 100 bao lì xì" onClick={() => setBonsai(true)}>🌳</button>
        <button type="button" className={styles.labBtn} data-off={theme ? "0" : "1"} title="Màu giao diện Tết (đỏ vàng) cho cả app" onClick={() => flip("theme", !theme, setTheme)}>🎨</button>
        <button type="button" className={styles.labBtn} data-off={sound ? "0" : "1"} title={sound ? "Tắt tiếng chuông" : "Bật tiếng chuông"} onClick={() => { const v = !sound; flip("sound", v, setSound); if (v) chime(0.5); }}>🔔</button>
        <button type="button" className={styles.labBtn} title="Pháo nổ!" onClick={() => crackle(0.5)}>🧨</button>
        <span className={styles.labTag}>Bản xem thử · chỉ tài khoản dev{desktop ? ` · 🌬️ ${clicks}/${target}` : ""}</span>
      </div>

      {note && (
        <div className={S.noteBg} onClick={() => setNote(null)}>
          <div className={S.note} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Thư của gió">
            <div style={{ fontSize: 28 }}>💌</div>
            <p>{NOTES[note.color]}</p>
            <small>{unlocked[note.color] ? `Một nụ đặc biệt đã nở trên cành: bấm vào để ghim cây luôn nở hoa ${note.color === "dao" ? "đào" : "mai"}.` : ""}</small>
            <div><button type="button" onClick={() => setNote(null)}>Cất thư</button></div>
          </div>
        </div>
      )}

      {writing && (
        <div className={styles.modalBg} onClick={() => setWriting(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Lời chúc Tết">
            <b>🌸 Lời chúc Tết</b>
            <div style={{ fontSize: 12, margin: "6px 0", maxHeight: 130, overflow: "auto" }}>
              {SAMPLE.map((w, i) => <div key={i}>• <b>Thành viên {i + 1}:</b> {w}</div>)}
              {mine.map((w, i) => <div key={`m${i}`}>• <b>Tôi:</b> {w}</div>)}
            </div>
            <p style={{ fontSize: 12, margin: "4px 0 8px" }}>Bản xem thử: lời chúc của bạn (tối đa 2) chỉ lưu trong trình duyệt này.</p>
            <textarea value={draft} maxLength={200} onChange={(e) => setDraft(e.target.value)} placeholder="Chúc năm mới…" />
            <div className={styles.row}><button type="button" onClick={() => setWriting(false)}>Đóng</button><button type="button" className={styles.go} onClick={save}>Lưu</button></div>
          </div>
        </div>
      )}
    </>
  );
}
