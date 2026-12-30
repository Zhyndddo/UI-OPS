"use client";

import { useEffect, useRef, useState } from "react";
import { whoosh } from "./tetSound";
import S from "./TetLab.module.css";

// Round 897 — a woven (two strands) branch runs along the line under the top bar (Round 902: the big tree is gone, two photo branches sit in the corners).
// Sticker blossoms hang from it. Click the branch or any petal → the tree swaps between yellow (mai) and pink (đào).
// Desktop only: the wind (a petal + letter sweep after N clicks) — the letter sticks to the branch; once read it unlocks a "pin" bud that fixes the colour.
export const NOTES = {
  dao: "Miền Bắc thì có hoa đào, gặp nhau phải có lời chào đầu tiên",
  mai: "Miền Nam thì có hoa mai, gặp nhau phải có một hai lời chào",
};
const PAL = {
  mai: { petal: "#ffd23f", edge: "#e0a800", core: "#d9480f", bud: "#f2b705", name: "mai" },
  dao: { petal: "#ff9db8", edge: "#e0527d", core: "#c2255c", bud: "#f07fa0", name: "đào" },
};
export function useGeo(desktop) {
  const [g, setG] = useState(null);
  useEffect(() => {
    const calc = () => {
      const cs = getComputedStyle(document.documentElement);
      const tb = parseFloat(cs.getPropertyValue("--topbar-height")) || 52, bb = parseFloat(cs.getPropertyValue("--bottombar-height")) || 46;
      const w = window.innerWidth, h = window.innerHeight;
      const x0 = desktop ? 262 : 14;
      // Round 902 — two photo branches: NORTH (đào, top-left, growing out from behind the sidebar) and SOUTH (mai, bottom-right, mirrored)
      const nw = desktop ? Math.max(170, Math.min(w * 0.17, 280)) : Math.max(110, Math.min(w * 0.3, 150));   // north a little smaller than the south branch
      const sw = desktop ? Math.max(170, Math.min(w * 0.19, 310)) : Math.max(110, Math.min(w * 0.3, 150));
      // Round 902 — the woven branch and the root of the north branch now live INSIDE the top bar (drawn on a plane above it); the north branch is mirrored and turned down 60 degrees,
      // the south branch is turned up 30 degrees around its root (ROT / ORG below)
      const base = Math.round(tb * 0.42);
      const nrx = x0 + nw * (desktop ? 0.62 : 0.55);
      const srY = h - bb - 2 - sw * 0.45;
      setG({ w, h, tb, bb, x0, xt: w + 8, xs: w - (desktop ? 150 : 120), base, nw, nl: nrx - nw, nt: base - ORG[1] * 0.6 * nw, sw, sl: w - sw * 0.93, st: srY - ORG[1] * 0.6 * sw });
    };
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, [desktop]);
  return g;
}

// ---- Round 902 — the photo branches (public/tet/tet-branch-*.webp, cut in two: wood = back layer UNDER the page text, hanging blossoms = front layer ABOVE the text;
// buttons and fields float above the front layer, see the data-tetbranch rule in globals.css). Hang points are in the picture's own 600 x 360 pixel space.
const HANG_A = [338, 93], HANG_B = [361, 162], HANG_D = [440, 103];
const SLOTS = { dao: [HANG_A, HANG_D], mai: [HANG_A, HANG_B] };   // north letters on A and D, south letters on A and B (the package takes D)
// silhouette of the photo (600 x 360 space) — the click area, so a click on empty air still reaches the page under it
const HIT_PATH = "M550 360L542 356L538 360L526 360L502 336L504 326L510 320L515 320L520 313L514 314L506 308L500 299L502 289L509 282L518 282L510 272L494 286L498 295L494 298L486 296L474 304L472 315L466 324L457 312L447 312L442 308L448 301L442 291L446 284L446 274L455 266L463 270L470 266L480 253L480 248L467 264L460 264L448 255L448 240L456 234L465 232L476 242L480 240L478 237L451 206L387 176L384 177L386 201L391 198L400 200L407 196L418 204L418 211L424 218L417 232L406 240L400 240L405 242L412 238L419 242L428 262L426 269L410 284L402 284L389 276L384 266L386 287L393 290L398 286L414 286L422 300L418 308L424 313L424 317L416 322L408 316L410 326L392 348L386 350L369 338L358 348L350 348L345 342L334 352L330 346L334 338L326 336L318 327L325 322L333 322L334 312L344 304L352 306L363 302L376 275L374 265L368 260L372 266L370 273L362 279L354 296L347 298L338 284L333 286L318 267L320 257L326 252L337 252L344 245L333 240L328 230L330 220L337 214L349 212L358 219L358 224L364 224L376 208L376 196L369 170L357 164L320 156L320 166L328 168L334 164L344 172L346 180L350 186L348 195L333 208L327 208L321 214L313 208L302 216L298 206L286 202L282 194L284 182L291 176L299 176L310 158L310 148L300 135L300 129L296 121L288 114L286 108L286 115L281 118L276 114L267 130L260 127L255 116L250 120L252 136L241 146L228 142L223 134L217 134L208 143L213 146L221 142L227 146L236 166L234 173L218 186L214 184L210 188L200 181L219 198L227 192L238 192L246 197L248 212L236 224L248 233L252 242L247 246L241 246L236 256L226 264L222 262L222 269L219 272L213 270L198 278L198 286L204 294L202 302L187 316L183 314L178 316L171 310L165 316L159 310L150 316L146 312L145 306L141 310L133 310L126 318L118 308L115 308L104 301L104 287L110 280L121 280L138 265L144 245L139 236L127 238L110 227L108 219L112 212L113 202L100 215L102 225L111 230L121 242L126 240L134 247L136 262L125 272L111 268L105 258L95 256L90 248L75 262L66 262L62 260L53 264L48 259L50 247L46 243L50 237L50 227L60 218L68 222L76 218L83 222L90 213L88 208L80 203L72 192L78 185L76 177L86 168L96 170L104 163L110 147L110 135L100 119L80 106L74 130L78 128L88 137L88 145L94 151L92 160L76 174L67 174L54 165L48 154L40 156L36 152L44 142L38 137L42 117L50 110L61 110L68 115L60 94L64 83L62 51L55 42L42 42L34 48L30 44L2 50L0 43L8 18L12 14L19 14L73 20L85 28L89 26L109 46L126 52L195 44L209 38L231 46L238 46L242 50L249 44L261 44L270 50L273 68L302 82L308 82L318 72L306 61L308 47L316 40L327 40L334 48L340 38L330 30L326 22L332 16L330 7L339 0L360 0L368 5L368 13L374 20L370 28L355 42L346 43L347 46L356 46L364 60L368 54L366 46L377 38L385 40L393 36L404 45L404 53L407 54L414 48L412 43L416 33L422 26L434 26L442 32L446 42L442 50L446 63L438 76L446 82L448 91L446 99L450 108L445 112L436 106L428 120L422 116L420 110L414 116L420 127L412 139L416 147L410 152L404 146L392 148L381 142L372 153L399 164L408 170L416 170L431 180L432 170L442 162L451 164L458 160L468 169L468 177L474 184L472 188L473 192L488 192L494 184L490 164L480 155L480 151L486 142L492 141L488 135L492 124L499 118L509 118L518 124L520 135L512 145L522 146L522 136L526 132L532 134L530 132L534 126L534 116L545 108L555 110L561 106L568 112L583 112L590 118L594 127L592 133L582 142L584 158L588 162L580 169L584 177L578 182L568 178L556 190L543 184L524 186L528 190L546 190L559 196L569 186L579 188L585 184L596 192L600 204L600 215L584 228L575 230L558 217L556 210L560 203L558 198L554 198L554 208L542 217L542 223L548 229L546 237L536 244L538 258L542 256L542 243L550 236L561 236L568 241L572 252L564 263L572 268L568 276L580 300L578 306L570 313L578 331L576 340L561 354L555 352L550 360Z";
const ROT = { dao: -60, mai: 30 };     // degrees, css rotate (clockwise positive): north turned down, south turned up
const ORG = [1, 0.09];                 // the root of each (mirrored) branch inside its box: right edge, 9% down
const img = (name, mai) => `/tet/tet-${name}${mai ? "-mai" : ""}.webp`;
const hangPos = (g, color, [x, y]) => {
  const dao = color === "dao";
  const L = dao ? g.nl : g.sl, T = dao ? g.nt : g.st, W = dao ? g.nw : g.sw;
  const px = L + ((600 - x) * W) / 600, py = T + (y * W) / 600;          // both boxes are mirrored
  const ox = L + W * ORG[0], oy = T + W * 0.6 * ORG[1], a = (ROT[color] * Math.PI) / 180;
  const dx = px - ox, dy = py - oy;
  return { x: ox + dx * Math.cos(a) - dy * Math.sin(a), y: oy + dx * Math.sin(a) + dy * Math.cos(a) };
};

// a sticker blossom (the three hand-drawn flowers) — pink or, for mai, the yellow copy
function Bloom({ n, x, y, size, mai, onClick, delay, title }) {
  return (
    <g transform={`translate(${x} ${y})`} onClick={onClick} style={{ cursor: "pointer" }}>
      <title>{title}</title>
      <g className={S.flower} style={{ animationDelay: `${delay}s` }}>
        <image href={img(`flower-${n}`, mai)} x={-size / 2} y={-size / 2} width={size} height={size} preserveAspectRatio="xMidYMid meet" transform={`rotate(${(n * 47) % 70 - 20})`} />
      </g>
      <circle r={size * 0.5} fill="transparent" />
    </g>
  );
}
function Leaf({ x, y, rot, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} style={{ pointerEvents: "none" }}>
      <path d="M0 0 C5 -7 14 -7 19 0 C14 7 5 7 0 0Z" fill="#5d9b3c" stroke="#3f7228" strokeWidth="0.7" />
      <path d="M1 0 L17 0" stroke="#3f7228" strokeWidth="0.6" />
    </g>
  );
}

function Envelope({ x, y, unread, onClick, sway, title }) {
  return (
    <g transform={`translate(${x} ${y})`} onClick={onClick} style={{ cursor: "pointer" }} className={unread ? S.unread : undefined}>
      <title>{title}</title>
      <line x1="0" y1="-14" x2="0" y2="0" stroke="#8a5a2b" strokeWidth="1" />
      <g className={sway ? S.sway : undefined}>
        <rect x="-13" y="0" width="26" height="17" rx="2" fill="#fff4d6" stroke="#d9a300" strokeWidth="1" />
        <path d="M-13 0 L0 10 L13 0" fill="none" stroke="#d9a300" strokeWidth="1" />
        <circle cx="0" cy="10" r="3.4" fill="#d62828" />
      </g>
      <rect x="-14" y="-2" width="28" height="22" fill="transparent" />
    </g>
  );
}

// ---- the wind: sweeping streaks + petals of the tree's colour + a letter that drops, rides the wind and sticks to the branch ----
function Wind({ color, w, h, anchor, onDone }) {
  const [ph, setPh] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    whoosh(0.28);
    const t1 = setTimeout(() => setPh(1), 60), t2 = setTimeout(() => setPh(2), 3000), t3 = setTimeout(() => done.current(), 4900);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);
  const pos = ph === 0 ? { left: w * 0.34, top: -70, transform: "rotate(-12deg) scale(1)", transition: "none" }
    : ph === 1 ? { left: w * 0.6, top: h * 0.46, transform: "rotate(24deg) scale(1.1)", transition: "left 2.9s ease-in-out, top 2.9s cubic-bezier(.3,.1,.5,1), transform 2.9s ease-in-out" }
    : { left: anchor.x - 13, top: anchor.y, transform: "rotate(0deg) scale(0.9)", transition: "left 1.8s ease-in-out, top 1.8s ease-in-out, transform 1.8s ease-in-out" };
  return (
    <div className={S.windLayer} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => <span key={`l${i}`} className={S.windLine} style={{ top: `${8 + ((i * 11) % 82)}vh`, width: `${34 + ((i * 9) % 30)}vw`, animationDelay: `${i * 0.22}s` }} />)}
      {Array.from({ length: 38 }, (_, i) => <span key={`p${i}`} className={`${S.windPetal} ${color === "dao" ? S.pinkP : S.yellowP}`} style={{ top: `${4 + ((i * 17) % 88)}vh`, width: 14 + ((i * 5) % 14), height: 14 + ((i * 5) % 14), animationDelay: `${0.1 + (i % 12) * 0.25}s`, animationDuration: `${3.2 + ((i * 3) % 14) / 10}s`, "--dy": `${((i % 7) - 3) * 9}vh`, "--rot": `${(i % 2 ? 1 : -1) * (360 + i * 11)}deg` }} />)}
      <svg className={S.letter} style={pos} width="28" height="20" viewBox="-14 0 28 20"><rect x="-13" y="1" width="26" height="17" rx="2" fill="#fff4d6" stroke="#d9a300" /><path d="M-13 1 L0 11 L13 1" fill="none" stroke="#d9a300" /><circle cx="0" cy="11" r="3.4" fill="#d62828" /></svg>
    </div>
  );
}

export default function TetBranch({ desktop, color, pin, unlocked, letters, onToggle, onPin, onOpenLetter, wind, onWindDone }) {
  const g = useGeo(desktop);
  const [fl, setFl] = useState(false);   // a short sway of both photo branches after a click
  const flT = useRef(null);
  useEffect(() => () => clearTimeout(flT.current), []);
  // the top bar takes the colour of the petals (TopBar.js reads --tet-bar)
  useEffect(() => { document.documentElement.style.setProperty("--tet-bar", PAL[color].petal); return () => document.documentElement.style.removeProperty("--tet-bar"); }, [color]);
  useEffect(() => { document.documentElement.setAttribute("data-tetbranch", "1"); return () => document.documentElement.removeAttribute("data-tetbranch"); }, []);
  // the red package of the merchant hangs from the SOUTH branch (TetBooth's .treePack reads these two)
  const pk = g ? hangPos(g, "mai", HANG_D) : null;
  const pkx = pk ? pk.x : null, pky = pk ? pk.y : null, gw = g ? g.w : 0;
  useEffect(() => {
    if (pkx == null) return undefined;
    const r = document.documentElement.style;
    r.setProperty("--tet-pk-right", `${Math.max(4, gw - pkx - 20)}px`); r.setProperty("--tet-pk-top", `${pky + 12}px`);
    return () => { r.removeProperty("--tet-pk-right"); r.removeProperty("--tet-pk-top"); };
  }, [pkx, pky, gw]);
  if (!g) return null;
  const { w, h, x0, xt, base } = g;
  const mai = color === "mai";
  const ay = (x, s) => base + s * 4.5 * Math.sin(x * 0.075);
  const strand = (s) => { let d = ""; for (let x = xt; x >= -8; x -= 6) d += `${d ? "L" : "M"}${x} ${ay(x, s).toFixed(1)}`; return d; };
  const hit = (e) => { e.stopPropagation(); onToggle(); setFl(true); clearTimeout(flT.current); flT.current = setTimeout(() => setFl(false), 1100); };
  // blossoms along the woven branch (the left part is left to the north branch)
  const slots = []; { let x = g.xs - 40, i = 0; const xmin = desktop ? x0 + g.nw * 0.62 + 44 : x0 + g.nw * 0.55 + 30; while (x > xmin) { slots.push({ x, i }); x -= 74 + ((i * 17) % 26); i += 1; } }
  const size = desktop ? 30 : 24;
  const byColor = (c) => letters.filter((l) => l.color === c).slice(-2);
  const northBox = { left: g.nl, top: g.nt, width: g.nw, height: g.nw * 0.6 }, southBox = { left: g.sl, top: g.st, width: g.sw, height: g.sw * 0.6 };
  const pct = (x, y) => ({ left: `${((600 - x) / 600) * 100}%`, top: `${(y / 360) * 100}%` });
  const hang = (c, ls) => ls.map((l, i) => {
    const [x, y] = SLOTS[c][i] || SLOTS[c][0];
    return (
      <svg key={l.id} className={S.hangLetter} style={{ ...pct(x, y), rotate: `${-ROT[c]}deg`, transformOrigin: "50% 0%" }} width="30" height="38" viewBox="-15 -14 30 38" role="button" aria-label="Thư"
        onClick={(e) => { e.stopPropagation(); onOpenLetter(l.id); }}>
        <Envelope x={0} y={0} unread={!l.read} sway onClick={() => {}} title={l.read ? "Thư đã đọc — bấm để đọc lại" : "Có thư mới! Bấm để mở"} />
      </svg>
    );
  });
  const clipLow = { clipPath: `inset(${g.tb}px 0 0 0)` }, clipUp = { clipPath: `inset(0 0 calc(100% - ${g.tb}px) 0)` };
  const layers = (names) => names.flatMap((n) => [
    <img key={`${n}p`} className={S.layer} src={img(n, false)} alt="" draggable={false} style={{ opacity: mai ? 0 : 1 }} />,
    <img key={`${n}y`} className={S.layer} src={img(n, true)} alt="" draggable={false} style={{ opacity: mai ? 1 : 0 }} />,
  ]);
  // one branch: the photo layers, the click silhouette (front copy and the top-bar copy) and the letters (front copy only, desktop)
  const box = (k, c, names, front, hitOnly) => (
    <div key={k} className={`${S.brBox} ${S.mirror} ${fl ? S.flutter : ""}`} style={{ ...(c === "dao" ? northBox : southBox), rotate: `${ROT[c]}deg`, transformOrigin: `${ORG[0] * 100}% ${ORG[1] * 100}%` }}
      aria-label={front || hitOnly ? (c === "dao" ? "Cành đào" : "Cành mai") : undefined}>
      {layers(names)}
      {(front || hitOnly) && <svg className={S.hitSvg} viewBox="0 0 600 360" preserveAspectRatio="none" aria-hidden="true"><path d={HIT_PATH} fill="transparent" onClick={hit} /></svg>}
      {front && desktop && hang(c, byColor(c))}
    </div>
  );
  const anchorFor = (c) => { const p = hangPos(g, c, SLOTS[c][Math.min(byColor(c).length, SLOTS[c].length - 1)]); return { x: p.x, y: p.y + 14 }; };
  return (
    <>
      {/* the photo branches. Wood = UNDER the page text, hanging blossoms = ABOVE the text (buttons above them), the part inside the top bar = on its own plane above the bar */}
      <div className={S.brBack} aria-hidden="true">
        <div className={S.clipN} style={clipLow}>{box("N", "dao", ["branch-back"])}</div>
        {box("S", "mai", ["branch-back"])}
      </div>
      <div className={S.brFront}>
        <div className={S.clipN} style={clipLow}>{box("N", "dao", ["branch-front"], true)}</div>
        {box("S", "mai", ["branch-front"], true)}
      </div>
      <div className={S.brTop}>
        <div className={S.clipN} style={clipUp}>{box("Nt", "dao", ["branch-back", "branch-front"], false, true)}</div>
      </div>
      <svg className={S.branchSvg} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-label="Cành mai đào">
        <g fill="none" strokeLinecap="round" style={{ pointerEvents: "stroke", cursor: "pointer" }} onClick={hit}>
          <path d={strand(1)} stroke="#5a3418" strokeWidth="4" />
          <path d={strand(-1)} stroke="#8a5226" strokeWidth="3.2" />
          <path d={strand(1)} stroke="transparent" strokeWidth="16" />
        </g>
        {slots.map(({ x, i }) => {
          const fy = ay(x, 1) + (i % 2 ? 24 : 16);
          return (
            <g key={i}>
              <path d={`M${x} ${ay(x, 1).toFixed(1)} Q${x + 4} ${(ay(x, 1) + fy) / 2} ${x} ${fy - 6}`} stroke="#5a3418" strokeWidth="1.3" fill="none" />
              <Leaf x={x - 3} y={ay(x, 1) + 3} rot={i % 2 ? 150 : 205} s={0.9} />
              <Leaf x={x + 4} y={ay(x, 1) + 4} rot={i % 2 ? -20 : 25} s={0.8} />
              <Bloom n={(i % 3) + 1} x={x} y={fy} size={i % 4 === 0 ? size * 1.25 : size} mai={mai} onClick={hit} delay={(i * 0.37) % 3} title={`Hoa ${PAL[color].name} — bấm để đổi màu`} />
            </g>
          );
        })}
        {/* special "pin" blossoms (they replace the old buds) appear under a bloom once the matching letter has been read */}
        {["mai", "dao"].map((c, k) => {
          if (!unlocked[c]) return null;
          const s = slots[1 + k * 2] || slots[0]; if (!s) return null;
          const px = s.x + 4, py = ay(s.x, 1) + 62, on = pin === c;
          return (
            <g key={c} onClick={(e) => { e.stopPropagation(); onPin(c); }} style={{ cursor: "pointer" }}>
              <title>{on ? `Đang ghim màu ${PAL[c].name} — bấm để thả` : `Hoa đặc biệt: ghim cây luôn nở hoa ${PAL[c].name}`}</title>
              <line x1={s.x} y1={ay(s.x, 1) + 30} x2={px} y2={py - 14} stroke="#5a3418" strokeWidth="1.1" />
              <circle cx={px} cy={py} r={on ? 20 : 18} fill="none" stroke="#ffc83d" strokeWidth={on ? 2.4 : 1.4} className={S.glow} />
              <image href={img("flower-2", c === "mai")} x={px - 14} y={py - 14} width="28" height="28" />
              {on && <text x={px} y={py + 30} textAnchor="middle" fontSize="10">🔒</text>}
            </g>
          );
        })}
      </svg>
      {wind && desktop && <Wind key={wind.id} color={wind.color} w={w} h={h} anchor={anchorFor(wind.color)} onDone={() => onWindDone(wind.color)} />}
    </>
  );
}
