"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { staticBurst } from "./tetSound";
import S from "./TetLab.module.css";
const KEY = "tetRadio";
let apiP = null;
const loadYT = () => apiP || (apiP = new Promise((res) => {
  if (window.YT && window.YT.Player) {
    res(window.YT);
    return;
  }
  const prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    if (prev) prev();
    res(window.YT);
  };
  const s = document.createElement("script");
  s.src = "https://www.youtube.com/iframe_api";
  s.onerror = () => {
    apiP = null;
    res(null);
  };
  document.head.appendChild(s);
}));
export function parseYT(text) {
  const u = String(text || "").trim();
  if (/^[\w-]{11}$/.test(u)) return { kind: "video", id: u };
  if (/^(PL|UU|OL|FL)[\w-]{10,}$/.test(u)) return { kind: "playlist", id: u };
  try {
    const x = new URL(u), list = x.searchParams.get("list");
    const v = x.searchParams.get("v") || (x.hostname.includes("youtu.be") ? x.pathname.slice(1) : null);
    if (list && !/^RD/.test(list)) return { kind: "playlist", id: list };
    if (v && /^[\w-]{11}$/.test(v)) return { kind: "video", id: v };
  } catch (e) {
  }
  return null;
}
const load = () => {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { stations: Array.isArray(j.stations) ? j.stations : [], idx: j.idx || 0, vol: typeof j.vol === "number" ? j.vol : 60, noise: j.noise !== false };
  } catch (e) {
    return { stations: [], idx: 0, vol: 60, noise: true };
  }
};
const GARBLE = "\u2592\u2591\u2593#%&@$?!";
export default function TetRadio() {
  const [st, setSt] = useState({ stations: [], idx: 0, vol: 60, noise: true });
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [title, setTitle] = useState("");
  const [msg, setMsg] = useState("");
  const [panel, setPanel] = useState(false);
  const [big, setBig] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem("tetTvBig") === "0") setBig(false);
    } catch (e) {
    }
  }, []);
  const [live, setLive] = useState(false);
  const [glitch, setGlitch] = useState(false);
  const [form, setForm] = useState({ name: "", url: "" });
  const host = useRef(null), player = useRef(null), stRef = useRef(st), volRef = useRef(60);
  stRef.current = st;
  volRef.current = st.vol;
  useEffect(() => {
    setSt(load());
    setReady(true);
  }, []);
  const save = useCallback((patch) => setSt((o) => {
    const n2 = { ...o, ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify(n2));
    } catch (e) {
    }
    return n2;
  }), []);
  const start = useCallback(async (i) => {
    const cur2 = stRef.current.stations[i];
    if (!cur2) {
      setMsg("Ch\u01B0a c\xF3 k\xEAnh n\xE0o \u2014 b\u1EA5m \u{1F4FA} \u0111\u1EC3 th\xEAm link YouTube.");
      return;
    }
    const YT = await loadYT();
    if (!YT) {
      setMsg("Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c tr\xECnh ph\xE1t YouTube.");
      return;
    }
    setMsg("");
    save({ idx: i });
    const p2 = player.current;
    const go = (pl) => {
      if (cur2.kind === "playlist") pl.loadPlaylist({ list: cur2.id, listType: "playlist" });
      else pl.loadVideoById(cur2.id);
      pl.setVolume(volRef.current);
    };
    if (p2 && p2.loadPlaylist) {
      go(p2);
      return;
    }
    const el = document.createElement("div");
    host.current.innerHTML = "";
    host.current.appendChild(el);
    setLive(true);
    player.current = new YT.Player(el, {
      width: 320,
      height: 180,
      playerVars: { autoplay: 1, controls: 0, rel: 0, modestbranding: 1, playsinline: 1, ...cur2.kind === "playlist" ? { listType: "playlist", list: cur2.id } : {} },
      videoId: cur2.kind === "video" ? cur2.id : void 0,
      events: {
        onReady: (e) => {
          e.target.setVolume(volRef.current);
          e.target.playVideo();
        },
        onStateChange: (e) => {
          if (e.data === 1) setPlaying(true);
          else if (e.data === 2 || e.data === -1 || e.data === 5) setPlaying(false);
          else if (e.data === 0) {
            const sx = stRef.current;
            if (sx.stations[sx.idx]?.kind === "video") start((sx.idx + 1) % sx.stations.length);
          }
        },
        onError: () => {
          setMsg("K\xEAnh n\xE0y kh\xF4ng ph\xE1t \u0111\u01B0\u1EE3c (c\xF3 th\u1EC3 ch\u1EE7 video t\u1EAFt nh\xFAng) \u2014 chuy\u1EC3n k\xEAnh ti\u1EBFp theo.");
          const sx = stRef.current;
          if (sx.stations.length > 1) setTimeout(() => start((sx.idx + 1) % sx.stations.length), 1200);
          else setPlaying(false);
        }
      }
    });
  }, [save]);
  useEffect(() => () => {
    try {
      player.current?.destroy();
    } catch (e) {
    }
    player.current = null;
  }, []);
  useEffect(() => {
    const t = setInterval(() => {
      try {
        const d = player.current?.getVideoData?.();
        if (d?.title) setTitle(d.title);
      } catch (e) {
      }
    }, 2e3);
    return () => clearInterval(t);
  }, []);
  const burst = useCallback(() => {
    const d = 500 + Math.random() * 800;
    setGlitch(true);
    staticBurst(d, 0.3);
    try {
      const p2 = player.current;
      if (p2?.setVolume) {
        p2.setVolume(Math.round(volRef.current * 0.2));
        setTimeout(() => {
          try {
            p2.setVolume(volRef.current);
          } catch (e) {
          }
        }, d);
      }
    } catch (e) {
    }
    setTimeout(() => setGlitch(false), d);
  }, []);
  useEffect(() => {
    if (!st.noise || !playing) return void 0;
    let t;
    const tick = () => {
      t = setTimeout(() => {
        burst();
        tick();
      }, 25e3 + Math.random() * 45e3);
    };
    tick();
    return () => clearTimeout(t);
  }, [st.noise, playing, burst]);
  if (!ready) return null;
  const n = st.stations.length, cur = st.stations[st.idx];
  const p = () => player.current;
  const step = (dir) => {
    const pl = p();
    if (!pl || !cur) {
      start(st.idx);
      return;
    }
    if (cur.kind === "playlist" && pl.getPlaylist) {
      try {
        const list = pl.getPlaylist() || [], at = pl.getPlaylistIndex();
        if (dir > 0 && at < list.length - 1) {
          pl.nextVideo();
          return;
        }
        if (dir < 0 && at > 0) {
          pl.previousVideo();
          return;
        }
      } catch (e) {
      }
    }
    if (n > 1) start((st.idx + dir + n) % n);
  };
  const toggle = () => {
    const pl = p();
    if (!pl || !pl.playVideo) {
      start(st.idx);
      return;
    }
    if (playing) pl.pauseVideo();
    else pl.playVideo();
  };
  const stop = () => {
    try {
      p()?.stopVideo();
    } catch (e) {
    }
    setPlaying(false);
    setTitle("");
  };
  const mute = () => {
    const pl = p();
    if (!pl) return;
    if (muted) pl.unMute();
    else pl.mute();
    setMuted(!muted);
  };
  const vol = (v) => {
    save({ vol: v });
    try {
      p()?.setVolume(v);
    } catch (e) {
    }
  };
  const add = () => {
    const y = parseYT(form.url);
    if (!y) {
      setMsg("Link ch\u01B0a \u0111\xFAng \u2014 d\xE1n link video ho\u1EB7c playlist YouTube.");
      return;
    }
    const name = form.name.trim().slice(0, 40) || `K\xEAnh ${n + 1}`;
    save({ stations: [...st.stations, { name, ...y }] });
    setForm({ name: "", url: "" });
    setMsg("");
  };
  const del = (i) => {
    const next = st.stations.filter((_, k) => k !== i);
    save({ stations: next, idx: Math.min(st.idx, Math.max(0, next.length - 1)) });
  };
  const lcd = glitch ? Array.from({ length: 22 }, () => GARBLE[Math.floor(Math.random() * GARBLE.length)]).join("") : title || (cur ? `\u{1F4FA} ${cur.name}` : "Ch\u01B0a c\xF3 k\xEAnh");
  return /* @__PURE__ */ React.createElement("div", { className: S.radio, style: { "--tvw": big ? "480px" : "360px" } }, /* @__PURE__ */ React.createElement("div", { className: S.antenna, "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("i", null), /* @__PURE__ */ React.createElement("i", null)), panel && /* @__PURE__ */ React.createElement("div", { className: S.stations }, /* @__PURE__ */ React.createElement("b", null, "\u{1F4FA} K\xEAnh tivi"), n === 0 && /* @__PURE__ */ React.createElement("div", { style: { margin: "6px 0" } }, "Ch\u01B0a c\xF3 k\xEAnh. D\xE1n link m\u1ED9t video ho\u1EB7c playlist YouTube nh\u1EA1c T\u1EBFt b\xEAn d\u01B0\u1EDBi."), st.stations.map((s, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: `${S.st} ${i === st.idx ? S.cur : ""}`.trim(), style: {} }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, s.kind === "playlist" ? "\u{1F4C3}" : "\u{1F3B5}", " ", s.name), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
    start(i);
    setPanel(false);
  } }, "\u25B6"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => del(i) }, "\u2715"))), /* @__PURE__ */ React.createElement("input", { placeholder: "T\xEAn k\xEAnh (kh\xF4ng b\u1EAFt bu\u1ED9c)", value: form.name, maxLength: 40, onChange: (e) => setForm({ ...form, name: e.target.value }) }), /* @__PURE__ */ React.createElement("input", { placeholder: "Link video / playlist YouTube", value: form.url, onChange: (e) => setForm({ ...form, url: e.target.value }), onKeyDown: (e) => {
    if (e.key === "Enter") add();
  } }), /* @__PURE__ */ React.createElement("button", { type: "button", className: S.add, onClick: add }, "Th\xEAm k\xEAnh")), /* @__PURE__ */ React.createElement("div", { className: S.rBody }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: S.lcd, "data-glitch": glitch ? "1" : "0", title }, lcd), /* @__PURE__ */ React.createElement("div", { className: S.dial }, /* @__PURE__ */ React.createElement("span", { className: S.needle, "data-glitch": glitch ? "1" : "0", style: { left: `${n > 1 ? 6 + st.idx / (n - 1) * 88 : 50}%` } })), /* @__PURE__ */ React.createElement("div", { className: S.screen }, /* @__PURE__ */ React.createElement("div", { ref: host }), !live && /* @__PURE__ */ React.createElement("div", { className: S.empty }, msg || (n ? "B\u1EA5m \u25B6 \u0111\u1EC3 ph\xE1t" : "B\u1EA5m \u{1F4FA} \u0111\u1EC3 th\xEAm k\xEAnh")))), /* @__PURE__ */ React.createElement("div", { className: S.side, "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("span", { className: S.knob }), /* @__PURE__ */ React.createElement("span", { className: S.knob }), /* @__PURE__ */ React.createElement("div", { className: S.grille }))), msg && live && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, marginTop: 6, color: "#ffd9a0" } }, msg), /* @__PURE__ */ React.createElement("div", { className: S.rBtns }, /* @__PURE__ */ React.createElement("button", { type: "button", title: "B\xE0i / k\xEAnh tr\u01B0\u1EDBc", onClick: () => step(-1) }, "\u23EE"), /* @__PURE__ */ React.createElement("button", { type: "button", title: playing ? "T\u1EA1m d\u1EEBng" : "Ph\xE1t", "data-on": playing ? "1" : "0", onClick: toggle }, playing ? "\u23F8" : "\u25B6"), /* @__PURE__ */ React.createElement("button", { type: "button", title: "D\u1EEBng", onClick: stop }, "\u23F9"), /* @__PURE__ */ React.createElement("button", { type: "button", title: muted ? "B\u1EADt ti\u1EBFng" : "T\u1EAFt ti\u1EBFng", "data-on": muted ? "1" : "0", onClick: mute }, muted ? "\u{1F507}" : "\u{1F50A}"), /* @__PURE__ */ React.createElement("button", { type: "button", title: "B\xE0i / k\xEAnh sau", onClick: () => step(1) }, "\u23ED"), /* @__PURE__ */ React.createElement("input", { type: "range", min: "0", max: "100", value: st.vol, onChange: (e) => vol(Number(e.target.value)), "aria-label": "\xC2m l\u01B0\u1EE3ng" }), /* @__PURE__ */ React.createElement("button", { type: "button", title: "Danh s\xE1ch k\xEAnh / th\xEAm link", onClick: () => setPanel(!panel) }, "\u{1F4FA}"), /* @__PURE__ */ React.createElement("button", { type: "button", title: big ? "Thu nh\u1ECF m\xE0n h\xECnh (360\xD7203)" : "Ph\xF3ng to m\xE0n h\xECnh (480\xD7270)", onClick: () => {
    const v = !big;
    setBig(v);
    try {
      localStorage.setItem("tetTvBig", v ? "1" : "0");
    } catch (e) {
    }
  } }, big ? "\u{1F5D7}" : "\u{1F5D6}"), /* @__PURE__ */ React.createElement("button", { type: "button", title: st.noise ? "Nhi\u1EC5u s\xF3ng: \u0111ang b\u1EADt (b\u1EA5m \u0111\u1EC3 t\u1EAFt)" : "Nhi\u1EC5u s\xF3ng: \u0111ang t\u1EAFt", "data-on": st.noise ? "1" : "0", onClick: () => save({ noise: !st.noise }) }, "\u{1F4E1}"), /* @__PURE__ */ React.createElement("button", { type: "button", title: "Th\u1EED m\u1ED9t \u0111\u1EE3t nhi\u1EC5u ngay", onClick: burst }, "\u26A1")));
}
