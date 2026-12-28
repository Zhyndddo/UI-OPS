"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { staticBurst } from "./tetSound";
import S from "./TetLab.module.css";

// Round 897 — an old wooden TV (formerly a radio) that plays Tết music from YouTube (the official embedded player, kept visible in the "screen": YouTube's terms do not allow hiding the picture and keeping only the audio).
// Stations are YouTube video / playlist links the person pastes (stored in this browser). Buttons: previous, play/pause, stop, mute, next + volume.
// "Signal noise": now and then a burst of static is mixed in, the YouTube volume dips for a moment, the needle jitters (we cannot filter YouTube's own audio, so this is a layered effect).
const KEY = "tetRadio";
let apiP = null;
const loadYT = () => apiP || (apiP = new Promise((res) => {
  if (window.YT && window.YT.Player) { res(window.YT); return; }
  const prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => { if (prev) prev(); res(window.YT); };
  const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => { apiP = null; res(null); }; document.head.appendChild(s);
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
  } catch (e) { /* not a link */ }
  return null;
}
const load = () => { try { const j = JSON.parse(localStorage.getItem(KEY) || "{}"); return { stations: Array.isArray(j.stations) ? j.stations : [], idx: j.idx || 0, vol: typeof j.vol === "number" ? j.vol : 60, noise: j.noise !== false }; } catch (e) { return { stations: [], idx: 0, vol: 60, noise: true }; } };
const GARBLE = "▒░▓#%&@$?!";

export default function TetRadio() {
  const [st, setSt] = useState({ stations: [], idx: 0, vol: 60, noise: true });
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [title, setTitle] = useState("");
  const [msg, setMsg] = useState("");
  const [panel, setPanel] = useState(false);
  const [big, setBig] = useState(true);       // 480x270 (YouTube's recommended 16:9) or 360x203; never below 200 px tall
  useEffect(() => { try { if (localStorage.getItem("tetTvBig") === "0") setBig(false); } catch (e) { /* ignore */ } }, []);
  const [live, setLive] = useState(false);   // the YouTube player exists
  const [glitch, setGlitch] = useState(false);
  const [form, setForm] = useState({ name: "", url: "" });
  const host = useRef(null), player = useRef(null), stRef = useRef(st), volRef = useRef(60);
  stRef.current = st; volRef.current = st.vol;
  useEffect(() => { setSt(load()); setReady(true); }, []);
  const save = useCallback((patch) => setSt((o) => { const n = { ...o, ...patch }; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) { /* ignore */ } return n; }), []);

  const start = useCallback(async (i) => {
    const cur = stRef.current.stations[i];
    if (!cur) { setMsg("Chưa có kênh nào — bấm 📺 để thêm link YouTube."); return; }
    const YT = await loadYT();
    if (!YT) { setMsg("Không tải được trình phát YouTube."); return; }
    setMsg(""); save({ idx: i });
    const p = player.current;
    const go = (pl) => { if (cur.kind === "playlist") pl.loadPlaylist({ list: cur.id, listType: "playlist" }); else pl.loadVideoById(cur.id); pl.setVolume(volRef.current); };
    if (p && p.loadPlaylist) { go(p); return; }
    const el = document.createElement("div"); host.current.innerHTML = ""; host.current.appendChild(el);
    setLive(true);
    player.current = new YT.Player(el, {
      width: 320, height: 180,
      playerVars: { autoplay: 1, controls: 0, rel: 0, modestbranding: 1, playsinline: 1, ...(cur.kind === "playlist" ? { listType: "playlist", list: cur.id } : {}) },
      videoId: cur.kind === "video" ? cur.id : undefined,
      events: {
        onReady: (e) => { e.target.setVolume(volRef.current); e.target.playVideo(); },
        onStateChange: (e) => {
          if (e.data === 1) setPlaying(true);
          else if (e.data === 2 || e.data === -1 || e.data === 5) setPlaying(false);
          else if (e.data === 0) { const sx = stRef.current; if (sx.stations[sx.idx]?.kind === "video") start((sx.idx + 1) % sx.stations.length); }
        },
        onError: () => { setMsg("Kênh này không phát được (có thể chủ video tắt nhúng) — chuyển kênh tiếp theo."); const sx = stRef.current; if (sx.stations.length > 1) setTimeout(() => start((sx.idx + 1) % sx.stations.length), 1200); else setPlaying(false); },
      },
    });
  }, [save]);

  useEffect(() => () => { try { player.current?.destroy(); } catch (e) { /* ignore */ } player.current = null; }, []);
  useEffect(() => { const t = setInterval(() => { try { const d = player.current?.getVideoData?.(); if (d?.title) setTitle(d.title); } catch (e) { /* ignore */ } }, 2000); return () => clearInterval(t); }, []);

  const burst = useCallback(() => {
    const d = 500 + Math.random() * 800;
    setGlitch(true); staticBurst(d, 0.3);
    try { const p = player.current; if (p?.setVolume) { p.setVolume(Math.round(volRef.current * 0.2)); setTimeout(() => { try { p.setVolume(volRef.current); } catch (e) { /* ignore */ } }, d); } } catch (e) { /* ignore */ }
    setTimeout(() => setGlitch(false), d);
  }, []);
  useEffect(() => {
    if (!st.noise || !playing) return undefined;
    let t; const tick = () => { t = setTimeout(() => { burst(); tick(); }, 25000 + Math.random() * 45000); };
    tick();
    return () => clearTimeout(t);
  }, [st.noise, playing, burst]);

  if (!ready) return null;
  const n = st.stations.length, cur = st.stations[st.idx];
  const p = () => player.current;
  const step = (dir) => {
    const pl = p();
    if (!pl || !cur) { start(st.idx); return; }
    if (cur.kind === "playlist" && pl.getPlaylist) { try { const list = pl.getPlaylist() || [], at = pl.getPlaylistIndex(); if (dir > 0 && at < list.length - 1) { pl.nextVideo(); return; } if (dir < 0 && at > 0) { pl.previousVideo(); return; } } catch (e) { /* fall through */ } }
    if (n > 1) start((st.idx + dir + n) % n);
  };
  const toggle = () => { const pl = p(); if (!pl || !pl.playVideo) { start(st.idx); return; } if (playing) pl.pauseVideo(); else pl.playVideo(); };
  const stop = () => { try { p()?.stopVideo(); } catch (e) { /* ignore */ } setPlaying(false); setTitle(""); };
  const mute = () => { const pl = p(); if (!pl) return; if (muted) pl.unMute(); else pl.mute(); setMuted(!muted); };
  const vol = (v) => { save({ vol: v }); try { p()?.setVolume(v); } catch (e) { /* ignore */ } };
  const add = () => {
    const y = parseYT(form.url);
    if (!y) { setMsg("Link chưa đúng — dán link video hoặc playlist YouTube."); return; }
    const name = form.name.trim().slice(0, 40) || `Kênh ${n + 1}`;
    save({ stations: [...st.stations, { name, ...y }] }); setForm({ name: "", url: "" }); setMsg("");
  };
  const del = (i) => { const next = st.stations.filter((_, k) => k !== i); save({ stations: next, idx: Math.min(st.idx, Math.max(0, next.length - 1)) }); };
  const lcd = glitch ? Array.from({ length: 22 }, () => GARBLE[Math.floor(Math.random() * GARBLE.length)]).join("") : (title || (cur ? `📺 ${cur.name}` : "Chưa có kênh"));
  return (
    <div className={S.radio} style={{ "--tvw": big ? "480px" : "360px" }}>
      <div className={S.antenna} aria-hidden="true"><i /><i /></div>
      {panel && (
        <div className={S.stations}>
          <b>📺 Kênh tivi</b>
          {n === 0 && <div style={{ margin: "6px 0" }}>Chưa có kênh. Dán link một video hoặc playlist YouTube nhạc Tết bên dưới.</div>}
          {st.stations.map((s, i) => <div key={i} className={`${S.st} ${i === st.idx ? S.cur : ""}`.trim()} style={{}}><span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.kind === "playlist" ? "📃" : "🎵"} {s.name}</span><button type="button" onClick={() => { start(i); setPanel(false); }}>▶</button><button type="button" onClick={() => del(i)}>✕</button></div>)}
          <input placeholder="Tên kênh (không bắt buộc)" value={form.name} maxLength={40} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Link video / playlist YouTube" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") add(); }} />
          <button type="button" className={S.add} onClick={add}>Thêm kênh</button>
        </div>
      )}
      <div className={S.rBody}>
        <div>
          <div className={S.lcd} data-glitch={glitch ? "1" : "0"} title={title}>{lcd}</div>
          <div className={S.dial}><span className={S.needle} data-glitch={glitch ? "1" : "0"} style={{ left: `${n > 1 ? 6 + (st.idx / (n - 1)) * 88 : 50}%` }} /></div>
          <div className={S.screen}><div ref={host} />{!live && <div className={S.empty}>{msg || (n ? "Bấm ▶ để phát" : "Bấm 📺 để thêm kênh")}</div>}</div>
        </div>
        <div className={S.side} aria-hidden="true"><span className={S.knob} /><span className={S.knob} /><div className={S.grille} /></div>
      </div>
      {msg && live && <div style={{ fontSize: 11, marginTop: 6, color: "#ffd9a0" }}>{msg}</div>}
      <div className={S.rBtns}>
        <button type="button" title="Bài / kênh trước" onClick={() => step(-1)}>⏮</button>
        <button type="button" title={playing ? "Tạm dừng" : "Phát"} data-on={playing ? "1" : "0"} onClick={toggle}>{playing ? "⏸" : "▶"}</button>
        <button type="button" title="Dừng" onClick={stop}>⏹</button>
        <button type="button" title={muted ? "Bật tiếng" : "Tắt tiếng"} data-on={muted ? "1" : "0"} onClick={mute}>{muted ? "🔇" : "🔊"}</button>
        <button type="button" title="Bài / kênh sau" onClick={() => step(1)}>⏭</button>
        <input type="range" min="0" max="100" value={st.vol} onChange={(e) => vol(Number(e.target.value))} aria-label="Âm lượng" />
        <button type="button" title="Danh sách kênh / thêm link" onClick={() => setPanel(!panel)}>📺</button>
        <button type="button" title={big ? "Thu nhỏ màn hình (360×203)" : "Phóng to màn hình (480×270)"} onClick={() => { const v = !big; setBig(v); try { localStorage.setItem("tetTvBig", v ? "1" : "0"); } catch (e) { /* ignore */ } }}>{big ? "🗗" : "🗖"}</button>
        <button type="button" title={st.noise ? "Nhiễu sóng: đang bật (bấm để tắt)" : "Nhiễu sóng: đang tắt"} data-on={st.noise ? "1" : "0"} onClick={() => save({ noise: !st.noise })}>📡</button>
        <button type="button" title="Thử một đợt nhiễu ngay" onClick={burst}>⚡</button>
      </div>
    </div>
  );
}
