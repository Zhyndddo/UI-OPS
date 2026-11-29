"use client";
// Round 724 — Christmas look for the PUBLIC pages (no sign-in, no tree API): twinkling garland across the top + snowfall.
// On 20 Nov – 31 Dec (Vietnam date). ?noel=preview forces it, ?noel=off hides it. Click-through, respects reduced-motion.
import { useEffect, useState } from "react";
import styles from "./NoelDecor.module.css";

const COLORS = ["#ff4d5e", "#ffd166", "#3ddc84", "#4cc9f0"];
const SWAGS = 9, PER_SWAG = 7, SAG = 16;
const BULBS = Array.from({ length: SWAGS * PER_SWAG }, (_, n) => {
  const swag = Math.floor(n / PER_SWAG), t = ((n % PER_SWAG) + 0.5) / PER_SWAG;
  return { left: ((swag + t) / SWAGS) * 100, top: 4 * SAG * t * (1 - t) + 2, color: COLORS[n % COLORS.length], delay: ((n * 0.37) % 2.4).toFixed(2) };
});
const FLAKES = Array.from({ length: 22 }, (_, i) => [(i * 37) % 100, 4 + ((i * 7) % 6), 12 + ((i * 5) % 11), -((i * 3.3) % 20), ((i % 2 ? 1 : -1) * (14 + (i % 4) * 6)), (i * 53) % 360, (i % 3 === 0 ? -1 : 1) * (200 + (i % 5) * 90)]);

export default function NoelPublic() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let q = "";
    try { q = new URLSearchParams(window.location.search).get("noel") || ""; } catch { /* ignore */ }
    const s = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).split("-").map(Number);
    const key = s[1] * 100 + s[2];
    const inSeason = key >= 1120 && key <= 1231;
    setOn(q !== "off" && (q === "preview" || inSeason));
  }, []);
  if (!on) return null;
  return (
    <>
      <style>{`@media (prefers-reduced-motion: reduce){ .noelpub-snow{display:none!important} }`}</style>
      <div className={styles.garland} style={{ left: 0, right: 0, top: 0, zIndex: 40 }} aria-hidden="true">
        <svg className={styles.wire} viewBox={`0 0 ${SWAGS * 100} ${SAG + 6}`} preserveAspectRatio="none">
          {Array.from({ length: SWAGS }, (_, s) => <path key={s} d={`M${s * 100} 1 Q${s * 100 + 50} ${SAG * 2 + 1} ${s * 100 + 100} 1`} fill="none" stroke="#2c3a33" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />)}
        </svg>
        {BULBS.map((b, i) => <span key={i} className={styles.bulb} style={{ left: `${b.left}%`, top: b.top, "--c": b.color, animationDelay: `${b.delay}s` }} />)}
      </div>
      <div className={`${styles.snow} noelpub-snow`} style={{ zIndex: 40 }} aria-hidden="true">
        {FLAKES.map(([x, size, dur, delay, sway, r0, spin], i) => (
          <span key={i} className={styles.flake} style={{ left: `${x}%`, width: size * 2, height: size * 2, animationDuration: `${dur}s`, animationDelay: `${delay}s`, "--sway": `${sway}px`, "--r0": `${r0}deg`, "--spin": `${spin}deg` }} />
        ))}
      </div>
    </>
  );
}
