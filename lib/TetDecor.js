"use client";

import { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import styles from "./TetDecor.module.css";
import TetLab from "./TetLab";

// Round 895 — Lunar New Year (Tết Đinh Mùi, mùng 1 = 6/2/2027) decoration: a row of swaying red lanterns and lì xì envelopes under the header,
// slowly falling mai / đào petals, a small countdown / greeting that shows for a few seconds once a day, and a 🏮 switch (remembered per browser).
// Live for every signed-in account from 28/12/2026 to 20/02/2027 (Vietnam date). ?tet=off hides it, ?tet=preview shows it on any day.
// Click-through except the switch; honours "reduce motion". To remove for good: delete this file + the .module.css and the mount in AppShell.js.
export const TET_ENABLED = true;
const FROM = "2026-12-28", TO = "2027-02-20", TET = "2027-02-06";

const PETALS = Array.from({ length: 22 }, (_, i) => [(i * 41) % 100, 9 + ((i * 7) % 9), 13 + ((i * 5) % 11), -((i * 3.1) % 20), (i % 2 ? 1 : -1) * (14 + (i % 4) * 6), (i * 53) % 360, (i % 3 === 0 ? -1 : 1) * (180 + (i % 5) * 70), i % 3 === 0 ? "dao" : "mai"]);
const HANGS = Array.from({ length: 10 }, (_, i) => ({ left: (i + 0.5) * 10, kind: i % 3 === 1 ? "env" : "lan", w: [22, 26, 20, 24, 28][i % 5], delay: -((i * 0.7) % 4) }));

function Lantern() {
  return (
    <svg viewBox="0 0 24 42" aria-hidden="true">
      <line x1="12" y1="0" x2="12" y2="7" stroke="#e0a800" strokeWidth="1" />
      <rect x="7" y="7" width="10" height="3" rx="1" fill="#ffc83d" />
      <ellipse cx="12" cy="21" rx="10" ry="11" fill="#d62828" />
      <path d="M12 10 C5 15 5 27 12 32 C19 27 19 15 12 10Z" fill="none" stroke="#ff6b5b" strokeWidth="0.8" opacity="0.8" />
      <path d="M12 10 V32" stroke="#ff6b5b" strokeWidth="0.8" opacity="0.7" />
      <circle cx="12" cy="21" r="3.2" fill="#ffc83d" />
      <rect x="7" y="31" width="10" height="3" rx="1" fill="#ffc83d" />
      <line x1="12" y1="34" x2="12" y2="40" stroke="#ffc83d" strokeWidth="1.2" />
      <circle cx="12" cy="40.5" r="1.4" fill="#ffc83d" />
    </svg>
  );
}
function Envelope() {
  return (
    <svg viewBox="0 0 20 36" aria-hidden="true">
      <line x1="10" y1="0" x2="10" y2="8" stroke="#e0a800" strokeWidth="1" />
      <rect x="2" y="8" width="16" height="26" rx="2" fill="#d62828" stroke="#ffc83d" strokeWidth="0.8" />
      <path d="M2 8 L10 18 L18 8" fill="none" stroke="#ffc83d" strokeWidth="0.9" />
      <circle cx="10" cy="23" r="4" fill="#ffc83d" />
      <text x="10" y="26" textAnchor="middle" fontSize="7" fontWeight="700" fill="#b3151c">福</text>
    </svg>
  );
}

export default function TetDecor() {
  const { profile } = useAuth();
  const [today, setToday] = useState("");
  const [preview, setPreview] = useState(false);
  const [off, setOff] = useState(false);
  const [greet, setGreet] = useState("");
  useEffect(() => {
    const t = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
    setToday(t);
    try {
      const q = new URLSearchParams(window.location.search).get("tet");
      if (q === "off") setOff(true);
      setPreview(q === "preview");
      if (window.localStorage.getItem("tetDecorOff") === "1") setOff(true);
      const days = Math.round((Date.UTC(...TET.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0))) - Date.UTC(...t.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0)))) / 864e5);
      let msg = "";
      if (days > 1) msg = `🏮 Còn ${days} ngày nữa là Tết Đinh Mùi 2027`;
      else if (days === 1) msg = "🏮 Hôm nay là ngày cuối năm — tối nay là Giao thừa";
      else if (days <= 0 && days >= -4) msg = "🧧 Chúc mừng năm mới Đinh Mùi 2027 — vạn sự như ý, an khang thịnh vượng!";
      if (msg && window.localStorage.getItem("tetGreetDay") !== t) { window.localStorage.setItem("tetGreetDay", t); setGreet(msg); }
    } catch { /* storage may be blocked */ }
  }, []);
  const active = TET_ENABLED && !!profile && !!today && ((today >= FROM && today <= TO) || preview);
  if (!active) return null;
  const toggle = () => { const next = !off; setOff(next); try { window.localStorage.setItem("tetDecorOff", next ? "1" : "0"); } catch { /* ignore */ } };
  return (
    <>
      {!off && (
        <>
          <div className={styles.strip} aria-hidden="true">
            <div className={styles.wire} />
            {HANGS.map((h, i) => (
              <div key={i} className={styles.hang} style={{ left: `${h.left}%`, width: h.w, marginLeft: -h.w / 2, animationDelay: `${h.delay}s` }}>
                {h.kind === "lan" ? <Lantern /> : <Envelope />}
              </div>
            ))}
          </div>
          <div className={styles.petals} aria-hidden="true">
            {PETALS.map(([x, size, dur, delay, sway, r0, spin, kind], i) => (
              <span key={i} className={`${styles.petal} ${styles[kind]}`} style={{ left: `${x}%`, width: size, height: size, animationDuration: `${dur}s`, animationDelay: `${delay}s`, "--sway": `${sway}px`, "--r0": `${r0}deg`, "--spin": `${spin}deg` }} />
            ))}
          </div>
          {greet && <div className={styles.greet} role="status">{greet}</div>}
        </>
      )}
      <TetLab />
      <button type="button" className={styles.sw} data-off={off ? "1" : "0"} onClick={toggle} title={off ? "Bật trang trí Tết" : "Tắt trang trí Tết"} aria-label={off ? "Bật trang trí Tết" : "Tắt trang trí Tết"} aria-pressed={!off}>🏮</button>
    </>
  );
}
