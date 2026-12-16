// Round 834 — "Upload YouTube" ticket: shared pieces (fields, statuses, link reading, the YouTube check).
export const TAB_KEY = "upload_youtube";
export const VIDEO_STATUSES = [
  { key: "not_public", label: "Chưa public", color: "#8a8f98" },
  { key: "public", label: "Public", color: "#1f9d55" },
  { key: "premiere", label: "Premiere", color: "#8e44ad" },
  { key: "hidden", label: "Ẩn (unlisted)", color: "#e0a100" },
];
export const statusLabel = (k) => (VIDEO_STATUSES.find((s) => s.key === k) || { label: "—" }).label;
export const statusColor = (k) => (VIDEO_STATUSES.find((s) => s.key === k) || { color: "#8a8f98" }).color;

// the 11-character video id out of any watch / youtu.be / shorts / live / embed link
export function videoId(url) {
  const s = String(url || "").trim();
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|live|embed|v)\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/);
  return m ? m[1] : null;
}

// YouTube Data API item -> our picker value. private -> not_public, unlisted -> hidden, public -> public, announced (upcoming) -> premiere.
export function statusFromApi(item) {
  if (!item) return "not_public";   // a key-only call cannot see private videos: absent = not public (or deleted)
  const privacy = item.status?.privacyStatus;
  const live = item.snippet?.liveBroadcastContent;
  if (live === "upcoming") return "premiere";
  if (privacy === "public") return "public";
  if (privacy === "unlisted") return "hidden";
  return "not_public";
}

// batches of 50 ids -> { id: status }; null when there is no API key
export async function checkWithApi(ids) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return null;
  const out = {};
  for (let i = 0; i < ids.length; i += 50) {
    const part = ids.slice(i, i + 50);
    const u = `https://www.googleapis.com/youtube/v3/videos?part=status,snippet&id=${part.join(",")}&key=${encodeURIComponent(key)}`;
    const r = await fetch(u, { signal: AbortSignal.timeout(20000), cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`YouTube API ${r.status}: ${j?.error?.message || "lỗi"}`);
    const by = new Map((j.items || []).map((x) => [x.id, x]));
    for (const id of part) out[id] = statusFromApi(by.get(id));
  }
  return out;
}

// no key: YouTube's public oEmbed answers 200 for a public or unlisted video and 401/403/404 for private or removed ones (it cannot tell public from unlisted or see premieres)
export async function checkWithOembed(ids) {
  const out = {};
  for (const id of ids) {
    try {
      const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + id)}`, { signal: AbortSignal.timeout(10000), cache: "no-store" });
      out[id] = r.ok ? "public" : "not_public";
    } catch { /* leave unchecked */ }
  }
  return out;
}

export async function checkVideos(ids) {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return { source: "none", result: {} };
  const api = await checkWithApi(uniq);
  if (api) return { source: "youtube_api", result: api };
  return { source: "oembed", result: await checkWithOembed(uniq) };
}

export const dayStr = (v) => (/^\d{4}-\d{2}-\d{2}/.test(String(v || "")) ? String(v).slice(0, 10) : "");
export const vnDate = (iso) => { const d = dayStr(iso); return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : ""; };
